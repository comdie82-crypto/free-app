// WU-17: 변형 풀·단계 상승·재수사·진행도 — 실제 사건 파일 전체와 순수 함수를 확인한다.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SCENARIO_DIR, compileScenario, loadAllScenarios } from '../src/scenarios.js';
import { pickVariant, variantOf, modelAnswer, compileVariant } from '../src/engine/variants.js';
import { judgeFinal, FINAL_ITEMS } from '../src/engine/judgeFinal.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';
import { DIFFICULTIES, levelScenario } from '../src/engine/difficulty.js';
import {
  gameScenario, recommendedDifficulty, recommendScenario, scenarioProgress, stageFor, stagedSummary,
} from '../src/engine/progress.js';
import { allCards } from '../scripts/build-case-art.mjs';

const FRONT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'front');
const raw = (id) => JSON.parse(readFileSync(join(SCENARIO_DIR, `${id}.json`), 'utf8'));
const all = loadAllScenarios();
const NEW_CASES = ['animal-clinic', 'corner-store', 'dawn-bakery', 'photo-studio', 'old-bookshop', 'last-subway', 'last-encore', 'rooftop-greenhouse', 'night-laundry', 'small-post-office', 'hotel-lobby'];

describe('실제 사건 파일', () => {
  test('사건 14개, 사건마다 변형 2개 이상, 모두 32개', () => {
    assert.equal(all.size, readdirSync(SCENARIO_DIR).filter((f) => f.endsWith('.json')).length);
    assert.equal(all.size, 14);
    for (const id of NEW_CASES) assert.ok(all.has(id), id);
    for (const s of all.values()) assert.ok(s.variants.length >= 2, s.id);
    assert.equal([...all.values()].reduce((n, s) => n + s.variants.length, 0), 32);
  });

  for (const s of all.values()) {
    test(`${s.id}: 그림·근접 사진 파일이 있고 최종 질문이 5개`, () => {
      for (const v of s.variants) {
        assert.ok(existsSync(join(FRONT, v.image)), v.image);
        for (const c of v.closeups) assert.ok(existsSync(join(FRONT, c.image)), `${v.variantId}: ${c.image}`);
        assert.deepEqual(Object.keys(v.final).sort(), [...FINAL_ITEMS].sort());
        assert.equal(new Set(Object.values(v.finalQuestions)).size, 5);
      }
    });

    test(`${s.id}: 최종 질문은 피해자 이름을 1번에만 쓰고 말을 인용하지 않는다`, () => {
      for (const v of s.variants) {
        const { culprit, ...rest } = v.finalQuestions;
        // 살인이 아닌 사건은 없어지거나 망가진 것을 1번에만 쓴다 (예: 요리 공책을 훔친 사람은)
        const victim = culprit.match(raw(s.id).crime ? /^(.+)[을를] \S+ 사람은/ : /^(\S+)[을를] 죽인 사람은/)?.[1];
        assert.ok(victim, culprit);
        for (const q of Object.values(rest)) {
          assert.ok(!/[“”"]/.test(q), q);
          assert.ok(!q.includes(victim), q);
        }
      }
    });

    test(`${s.id}: 변형마다 진실이 다르다`, () => {
      assert.equal(new Set(s.variants.map((v) => v.truth)).size, s.variants.length);
    });

    test(`${s.id}: 다른 용의자의 이름으로 물으면 '아니요', 범인이면 '예'`, () => {
      const file = raw(s.id);
      for (const v of file.variants) {
        const compiled = variantOf(s, v.id);
        for (const p of v.people ?? file.people) {
          assert.equal(judgeQuestion(compiled, `${p.name} 씨가 ${file.crime?.past ?? '죽였'}나요?`).answer, p.id === v.culprit ? 'yes' : 'no', `${v.id} ${p.name}`);
        }
      }
    });

    test(`${s.id}: 하드에서 글자가 보이는 곳은 서로 다른 4곳`, () => {
      for (const v of raw(s.id).variants) assert.equal(new Set(v.hardCloseups).size, 4, v.id);
    });

    test(`${s.id}: 첫 변형(base)의 정답과 간단 양식 변형의 정답이 서로 통하지 않는다`, () => {
      const file = raw(s.id);
      for (const v of file.variants) {
        for (const other of s.variants) {
          const verdict = judgeFinal(other, modelAnswer(file, v)).verdict;
          assert.equal(verdict === 'perfect', other.variantId === v.id, `${v.id} 답 → ${other.variantId}: ${verdict}`);
        }
      }
    });
  }

  test('카드 그림이 사건 파일과 같다 (다르면 npm run art)', () => {
    for (const c of allCards()) assert.equal(readFileSync(c.path, 'utf8').replace(/\r\n/g, '\n'), c.svg, c.path);
  });
});

describe('데이터 검증: 어긋난 변형은 거부한다', () => {
  const broken = [
    ['용의자에 없는 범인', (v) => { v.culprit = 'nobody'; }, /people에 없는/],
    ['모범 답안에 정답 낱말이 없음', (v) => { v.method.answer = '알 수 없다'; }, /모범 답안이 완벽 해결이 아닙니다/],
    ['힌트가 범인 이름을 말함', (v, file) => { v.hints[0] = `${file.people.find((p) => p.id === v.culprit).name} 씨를 의심하세요.`; }, /힌트에 범인 이름/],
    ['힌트가 3개뿐', (v) => { v.hints.pop(); }, /문장 4개/],
    ['진실인 말을 아니요로 답함', (v) => { v.answers.combos.unshift({ all: [[v.motive.answer]], answer: 'no' }); }, /진실\(motive\)/],
    ['근접 사진이 없는 자리의 카드', (v) => { v.cards.nowhere = v.cards.cup; }, /closeups에 없는/],
    ['모르는 항목', (v) => { v.killer = '문기준'; }, /알 수 없는 항목/],
    ['그림이 없는 근접 사진 (카드를 빼먹음)', (v) => { delete v.cards.cup; }, /image/],
  ];
  for (const [name, mutate, message] of broken) {
    test(name, () => {
      const s = raw('old-bookshop');
      mutate(s.variants[0], s);
      const { scenario, errors } = compileScenario(s);
      assert.equal(scenario, null);
      assert.match(errors.join('\n'), message);
    });
  }

  test('두 변형의 정답이 같으면 거부', () => {
    const s = raw('old-bookshop');
    s.variants[1] = { ...structuredClone(s.variants[0]), id: 'b' };
    assert.match(compileScenario(s).errors.join('\n'), /정답이 달라야/);
  });
  test('변형 id가 겹치면 거부', () => {
    const s = raw('old-bookshop');
    s.variants[1].id = 'a';
    assert.match(compileScenario(s).errors.join('\n'), /중복/);
  });
  test('summary가 없으면 거부', () => {
    const s = raw('old-bookshop');
    delete s.summary;
    assert.match(compileScenario(s).errors.join('\n'), /summary/);
  });
  test('변형이 없는 사건은 거부', () => {
    const s = raw('old-bookshop');
    s.variants = [];
    assert.match(compileScenario(s).errors.join('\n'), /1개 이상/);
  });
  test('간단 양식의 변형이 난이도 3개로 펼쳐진다', () => {
    const file = raw('old-bookshop');
    const s = compileVariant({ options: {}, character: {}, ...file }, file.variants[0]);
    assert.deepEqual(DIFFICULTIES.map((d) => levelScenario(s, d).hints.map((h) => h.afterTurn)), [[3, 6, 9, 12], [5, 10, 14, 17], [10, 15]]);
    assert.deepEqual(DIFFICULTIES.map((d) => levelScenario(s, d).strongHints.length), [3, 2, 1]);
  });
});

describe('변형 고르기', () => {
  const ids = ['a', 'b', 'c'];
  const play = (variant, solved, at) => ({ variant, solved, at });
  test('처음이면 아무 변형이나', () => {
    assert.deepEqual([0, 0.4, 0.9].map((r) => pickVariant(ids, [], () => r)), ['a', 'b', 'c']);
  });
  test('해결한 변형은 피한다', () => {
    for (const r of [0, 0.5, 0.99]) assert.notEqual(pickVariant(ids, [play('a', true, '1')], () => r), 'a');
  });
  test('못 풀었어도 방금 한 변형은 피한다', () => {
    for (const r of [0, 0.5, 0.99]) assert.notEqual(pickVariant(ids, [play('b', false, '2')], () => r), 'b');
  });
  test('남은 변형이 하나면 방금 했어도 그 변형', () => {
    assert.equal(pickVariant(ids, [play('a', true, '1'), play('b', true, '2'), play('c', false, '3')]), 'c');
  });
  test('모두 해결했으면 가장 오래전에 한 변형', () => {
    assert.equal(pickVariant(ids, [play('a', true, '3'), play('b', true, '1'), play('c', true, '2')]), 'b');
  });
});

describe('단계 상승·진행도·추천', () => {
  const [s1, s2] = [all.get('last-subway'), all.get('last-encore')];
  let clock = 0;
  const game = (o) => ({
    scenario_id: s1.id, phase: 'done', verdict: 'perfect', difficulty: 'easy', mode: 'normal', variant_id: 'a', stage: 1,
    turn: 10, revealed_hints: [1], strong_hints: [], finished_at: String((clock += 1)).padStart(4, '0'), ...o,
  });

  test('이지로 해결할 때마다 단계가 올라가고 3에서 멈춘다', () => {
    assert.deepEqual([0, 1, 2, 5].map((n) => stageFor(Array.from({ length: n }, () => game()), 'easy')), [1, 2, 3, 3]);
    assert.equal(stageFor([game()], 'normal'), 1);
    assert.equal(stageFor([game({ verdict: 'partial' }), game({ mode: 'cold' })], 'easy'), 1);
  });

  test('단계가 오르면 힌트가 늦어지고 줄어든다', () => {
    const at = (difficulty, stage) => gameScenario(s1, { variant_id: 'a', difficulty, stage });
    for (const d of DIFFICULTIES) {
      const turns = [1, 2, 3].map((n) => at(d, n).hints[0].afterTurn);
      assert.ok(turns[0] < turns[1] && turns[1] < turns[2], `${d} ${turns}`);
    }
    assert.equal(at('easy', 1).closeupSpots, true);
    assert.equal(at('easy', 2).closeupSpots, false);
    assert.equal(at('easy', 3).strongHints.length, 2);
    assert.equal(at('normal', 3).hints.length, 3);
  });

  test('이지를 3번 해결하면 노멀을 추천한다', () => {
    assert.equal(recommendedDifficulty([]), 'easy');
    assert.equal(recommendedDifficulty([game(), game()]), 'easy');
    assert.equal(recommendedDifficulty([game(), game(), game()]), 'normal');
    assert.equal(recommendedDifficulty([game({ difficulty: 'hard' })]), 'hard');
    assert.equal(stagedSummary(s1, [game()]).find((d) => d.id === 'easy').stage, 2);
  });

  test('재수사: 질문 12번, 힌트 1개, 강한 힌트 없음', () => {
    const s = gameScenario(s1, { variant_id: 'b', difficulty: 'normal', mode: 'cold', stage: 1 });
    assert.deepEqual([s.maxTurns, s.hints.length, s.strongHints.length, s.mode], [12, 1, 0, 'cold']);
  });

  test('수집률·마스터·최고 기록', () => {
    const one = scenarioProgress(s1, [game({ turn: 15 }), game({ turn: 9, revealed_hints: [1, 2], strong_hints: [1] }), game({ variant_id: 'b', verdict: 'partial' })]);
    assert.deepEqual([one.variantsSolved, one.variantsTotal, one.master], [1, 2, false]);
    assert.deepEqual(one.best, { turns: 9, hints: 3 });
    const two = scenarioProgress(s1, [game(), game({ variant_id: 'b' }), game({ mode: 'cold', turn: 6 })]);
    assert.deepEqual([two.master, two.coldUnlocked, two.coldCleared], [true, true, true]);
    assert.deepEqual(two.coldBest, { turns: 6, hints: 1 });
    assert.ok(!JSON.stringify(two).includes('"a"'), '변형 id를 내보내지 않는다');
  });

  test('추천: 덜 푼 사건 먼저, 진행 중인 사건 제외, 모두 풀면 재수사', () => {
    assert.deepEqual(recommendScenario([s1, s2], [game()]), { id: s2.id, mode: 'normal' });
    assert.deepEqual(recommendScenario([s1, s2], [game({ scenario_id: s2.id, phase: 'asking', verdict: null })]), { id: s1.id, mode: 'normal' });
    const mastered = [s1, s2].flatMap((s) => ['a', 'b'].map((variant_id) => game({ scenario_id: s.id, variant_id })));
    assert.equal(recommendScenario([s1, s2], mastered).mode, 'cold');
    assert.deepEqual(recommendScenario([s1, s2], [...mastered, game({ mode: 'cold' })]), { id: s2.id, mode: 'cold' });
    assert.equal(recommendScenario([s1], [game({ phase: 'asking', verdict: null })]), null);
  });

  test('옛 판(variant_id·mode·stage 없음)은 첫 변형·일반·1단계로 본다', () => {
    const cafe = all.get('cafe-after-hours');
    const old = { scenario_id: cafe.id, phase: 'done', verdict: 'perfect', difficulty: 'normal', turn: 12, revealed_hints: [1, 2], strong_hints: [], updated_at: '1' };
    assert.equal(gameScenario(cafe, old).variantId, 'base');
    assert.equal(gameScenario(cafe, old).maxTurns, 20);
    const p = scenarioProgress(cafe, [old]);
    assert.deepEqual([p.variantsSolved, p.best], [1, { turns: 12, hints: 2 }]);
    assert.equal(variantOf(cafe, 'removed-variant').variantId, 'base');
  });
});
