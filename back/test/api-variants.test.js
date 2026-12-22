// WU-17: 메모리 DB로 API 전체 흐름을 확인한다 (Supabase 없이). 진짜 DB로 하는 확인은 api.smoke.mjs.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createApp } from '../src/server.js';
import { SCENARIO_DIR, loadAllScenarios } from '../src/scenarios.js';
import { modelAnswer } from '../src/engine/variants.js';

const scenarios = loadAllScenarios();
const ID = 'old-bookshop';
const file = JSON.parse(readFileSync(join(SCENARIO_DIR, `${ID}.json`), 'utf8'));

/** db.js와 같은 모양의 메모리 DB. 사용자 id = 토큰 */
function memoryDb() {
  const games = [];
  const questions = [];
  let n = 0;
  const find = (u, id) => games.find((g) => g.user_id === u && g.id === id) ?? null;
  const update = (u, id, ok, patch) => {
    const g = find(u, id);
    if (!g || !ok(g)) return null;
    return { ...Object.assign(g, patch) };
  };
  return {
    games,
    getUserFromToken: async (t) => ({ id: t }),
    listGames: async (u) => games.filter((g) => g.user_id === u),
    getGame: async (u, id) => find(u, id),
    getActiveGame: async (u, s) => games.find((g) => g.user_id === u && g.scenario_id === s && g.phase !== 'done') ?? null,
    createGame: async (u, s, { difficulty, variantId, mode, stage }) => {
      n += 1;
      const g = {
        id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, user_id: u, scenario_id: s, difficulty, variant_id: variantId, mode, stage,
        phase: 'asking', turn: 0, revealed_hints: [], strong_hints: [], verdict: null, final_input: null, item_results: null, updated_at: String(n),
      };
      games.push(g);
      return g;
    },
    listQuestions: async (_u, id) => questions.filter((q) => q.game_id === id),
    insertQuestion: async (_u, id, q) => { questions.push({ game_id: id, ...q }); },
    advanceTurn: async (u, id, { fromTurn, toTurn, revealedHints, phase }) =>
      update(u, id, (g) => g.phase === 'asking' && g.turn === fromTurn, { turn: toTurn, revealed_hints: revealedHints, phase }),
    finalizeGame: async (u, id) => update(u, id, (g) => g.phase === 'asking', { phase: 'final' }),
    finishGame: async (u, id, { finalInput, itemResults, verdict }) =>
      update(u, id, (g) => g.phase === 'final', { phase: 'done', final_input: finalInput, item_results: itemResults, verdict, finished_at: String((n += 1)) }),
  };
}

let server;
let base;
const db = memoryDb();
before(async () => {
  server = createApp({ allowedOrigins: [], scenarios, db }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const call = async (user, method, path, body) => {
  const res = await fetch(base + path, {
    method, headers: { Authorization: `Bearer ${user}`, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const variantIn = (gameId) => db.games.find((g) => g.id === gameId).variant_id;

/** 질문 하나 하고 정답을 써서 끝낸다 */
async function solve(user, opts) {
  const start = await call(user, 'POST', '/games', { scenarioId: ID, ...opts });
  assert.equal(start.status, 201, JSON.stringify(start.body));
  const id = start.body.id;
  const v = file.variants.find((x) => x.id === variantIn(id));
  await call(user, 'POST', `/games/${id}/questions`, { question: '사고로 죽었나요?' });
  await call(user, 'POST', `/games/${id}/finalize`);
  const end = await call(user, 'POST', `/games/${id}/accusation`, modelAnswer(file, v));
  return { start: start.body, end: end.body, variant: v.id };
}

describe('변형·단계·재수사 API', () => {
  test('두 번 하면 다른 변형, 이지 단계가 오르고, 다 풀면 재수사가 열린다', async () => {
    const u = 'a.a.a';
    const early = await call(u, 'POST', '/games', { scenarioId: ID, mode: 'cold' });
    assert.equal(early.status, 400);

    const one = await solve(u, { difficulty: 'easy' });
    assert.equal(one.start.stage, 1);
    assert.equal(one.start.finalQuestions.length, 5);
    assert.equal(one.end.verdict, 'perfect');
    assert.equal(one.end.progress.variantsSolved, 1);

    const two = await solve(u, { difficulty: 'easy' });
    assert.notEqual(two.variant, one.variant);
    assert.equal(two.start.stage, 2);
    assert.ok(two.start.hintTurns[0] > one.start.hintTurns[0]);
    assert.notEqual(two.end.truth, one.end.truth);
    assert.equal(two.end.progress.master, true);

    const cold = await solve(u, { mode: 'cold' });
    assert.deepEqual([cold.start.mode, cold.start.maxTurns, cold.start.strongHintsLeft], ['cold', 12, 0]);
    assert.equal(cold.end.progress.coldCleared, true);

    const list = (await call(u, 'GET', '/scenarios')).body;
    const row = list.find((s) => s.id === ID);
    assert.deepEqual([row.progress.variantsSolved, row.progress.variantsTotal, row.recommended], [2, 2, null]);
    assert.equal(list.filter((s) => s.recommended).length, 1);
    assert.equal(row.difficulties.find((d) => d.id === 'easy').stage, 3);
  });

  test('진행 중 응답과 목록에 정답·범인·잠긴 힌트가 없다', async () => {
    const u = 'b.b.b';
    const { body } = await call(u, 'POST', '/games', { scenarioId: ID, difficulty: 'easy' });
    const v = file.variants.find((x) => x.id === variantIn(body.id));
    const text = JSON.stringify(body) + JSON.stringify((await call(u, 'GET', '/scenarios')).body);
    for (const secret of [v.truth, v.motive.answer, v.proof.answer, ...v.hints, ...v.strongHints]) assert.ok(!text.includes(secret), secret);
    for (const key of ['answerRules', 'keywords', 'variant_id', 'variantId', 'aliases']) {
      assert.ok(!text.includes(key), key);
    }
  });

  test('클라이언트가 보낸 variant·stage는 무시한다, 모르는 mode는 400', async () => {
    const u = 'c.c.c';
    const { body } = await call(u, 'POST', '/games', { scenarioId: ID, difficulty: 'hard', stage: 3, variantId: 'zzz' });
    assert.equal(body.stage, 1);
    assert.ok(['a', 'b'].includes(variantIn(body.id)));
    assert.equal((await call(u, 'POST', '/games', { scenarioId: 'last-encore', mode: 'x' })).status, 400);
  });

  test('WU-17 전에 끝난 3항목 판도 그대로 열리고 수집률에 들어간다', async () => {
    const u = 'd.d.d';
    db.games.push({
      id: '00000000-0000-4000-8000-aaaaaaaaaaaa', user_id: u, scenario_id: 'cafe-after-hours', difficulty: 'normal', variant_id: null, mode: 'normal', stage: 1,
      phase: 'done', turn: 14, revealed_hints: [1, 2, 3], strong_hints: [], verdict: 'perfect', finished_at: '1', updated_at: '1',
      final_input: { culprit: '서지안', method: '탬퍼', contradiction: '영수증' }, item_results: { culprit: true, method: true, contradiction: true },
    });
    const { status, body } = await call(u, 'GET', '/games/00000000-0000-4000-8000-aaaaaaaaaaaa');
    assert.equal(status, 200);
    assert.deepEqual(body.finalQuestions.map((q) => q.key), ['culprit', 'method', 'contradiction']);
    assert.deepEqual(body.itemResults, { culprit: true, method: true, contradiction: true });
    assert.deepEqual([body.progress.variantsSolved, body.progress.variantsTotal], [1, 3]);
    const next = await call(u, 'POST', '/games', { scenarioId: 'cafe-after-hours', difficulty: 'normal' });
    assert.notEqual(variantIn(next.body.id), 'base');
    assert.equal(next.body.stage, 2);
  });
});
