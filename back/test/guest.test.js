// 맛보기(로그인 없이 한 판) API
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { createApp } from '../src/server.js';
import { createGuestStore, TRIAL } from '../src/guest.js';
import { SCENARIO_DIR, loadAllScenarios } from '../src/scenarios.js';
import { modelAnswer } from '../src/engine/variants.js';
import { memoryDb } from '../scripts/memory-db.mjs';

const file = JSON.parse(readFileSync(join(SCENARIO_DIR, `${TRIAL.scenarioId}.json`), 'utf8'));
const variant = file.variants.find((v) => v.id === TRIAL.variantId);
const db = memoryDb();
let server;
let base;
before(async () => {
  server = createApp({ allowedOrigins: [], scenarios: loadAllScenarios(), db, guests: createGuestStore({ perHour: 6 }) }).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

const call = async (auth, method, path, body) => {
  const res = await fetch(base + path, {
    method, headers: { ...(auth ? { Authorization: auth } : {}), 'Content-Type': 'application/json' }, body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};
const begin = async () => {
  const { status, body } = await call(null, 'POST', '/guest', {});
  assert.equal(status, 201);
  return { auth: `Guest ${body.token}`, path: `/games/${body.gameId}` };
};

test('로그인 없이 한 판을 끝까지 하고, 진행 중에는 정답이 나오지 않으며, 실제 DB에는 쓰지 않는다', async () => {
  const g = await begin();
  const open = await call(g.auth, 'GET', g.path);
  assert.deepEqual([open.status, open.body.difficulty, open.body.phase], [200, TRIAL.difficulty, 'asking']);
  for (const secret of [variant.truth, variant.motive.answer, variant.proof.answer, ...variant.hints, ...variant.strongHints]) {
    assert.ok(!JSON.stringify(open.body).includes(secret));
  }
  const asked = await call(g.auth, 'POST', `${g.path}/questions`, { question: '사람이 죽었나요?' });
  assert.deepEqual([asked.body.answer, asked.body.state.turn, asked.body.state.history.length], ['no', 1, 1]);
  // 못 알아들은 질문은 턴도 기록도 쓰지 않는다 (R2, WU-24)
  const lost = await call(g.auth, 'POST', `${g.path}/questions`, { question: '입장료는 얼마인가요?' });
  assert.deepEqual([lost.status, lost.body.answer, lost.body.newHint, lost.body.state.turn, lost.body.state.history.length], [200, 'irrelevant', null, 1, 1]);
  const strong = await call(g.auth, 'POST', `${g.path}/strong-hints`);
  assert.deepEqual([strong.status, strong.body.state.strongHints.length], [200, 1]);
  assert.equal((await call(g.auth, 'POST', `${g.path}/finalize`)).body.phase, 'accusing');
  const end = await call(g.auth, 'POST', `${g.path}/accusation`, modelAnswer(file, variant));
  assert.deepEqual([end.body.phase, end.body.verdict], ['done', 'perfect']);
  assert.equal((await call(g.auth, 'POST', `${g.path}/questions`, { question: '또 물어봐도 되나요?' })).status, 409);
  assert.equal(db.games.length, 0);
});

test('손님은 목록과 새 판을 쓸 수 없고, 남의 판을 볼 수 없다', async () => {
  const [a, b] = [await begin(), await begin()];
  assert.equal((await call(a.auth, 'GET', '/scenarios')).status, 401);
  assert.equal((await call(a.auth, 'POST', '/games', { scenarioId: 'last-subway' })).status, 401);
  assert.equal((await call(a.auth, 'GET', b.path)).status, 404);
  assert.equal((await call('Bearer u.u.u', 'GET', a.path)).status, 404);
  const mine = (await call('Bearer u.u.u', 'POST', '/games', { scenarioId: 'last-subway', afterGuest: 1 })).body;
  assert.equal((await call(a.auth, 'GET', `/games/${mine.id}`)).status, 404);
  for (const auth of [null, 'Guest abc', 'Bearer abc']) assert.equal((await call(auth, 'GET', a.path)).status, 401);
});

test('같은 곳에서 너무 많이 시작하면 429', async () => {
  let last;
  for (let i = 0; i < 7; i += 1) last = await call(null, 'POST', '/guest', {});
  assert.equal(last.status, 429);
});

test('하루가 지난 판은 사라지고, 가득 차면 오래된 판부터 비운다', async () => {
  let time = 0;
  const store = createGuestStore({ maxGames: 2, now: () => time });
  const one = store.start();
  store.start();
  store.start();
  assert.equal(store.size(), 2);
  assert.equal(await store.getGame(one.token, one.game.id), null);
  const last = store.start();
  time = 25 * 60 * 60 * 1000;
  assert.equal(await store.getGame(last.token, last.game.id), null);
});
