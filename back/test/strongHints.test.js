// 강한 힌트 규칙 단위 테스트 (PRD R13, TECH_SPEC 8) — 가짜 시나리오와 실제 시나리오.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import { loadScenarioFile } from '../src/scenarios.js';
import { canUseStrongHint, nextStrongHint, strongHintsLeft } from '../src/engine/strongHints.js';
import { hintsToReveal } from '../src/engine/hints.js';

const fake = {
  maxTurns: 20,
  strongHintCost: 2,
  strongHints: [
    { no: 2, text: '강한2' },
    { no: 1, text: '강한1' },
  ],
};
const game = (over = {}) => ({ phase: 'asking', turn: 0, strong_hints: [], ...over });

describe('nextStrongHint · strongHintsLeft', () => {
  test('번호 순서대로 열린다', () => {
    assert.equal(nextStrongHint(fake, []), 1);
    assert.equal(nextStrongHint(fake, [1]), 2);
    assert.equal(nextStrongHint(fake, [1, 2]), null);
  });
  test('null·undefined 목록은 빈 목록', () => {
    assert.equal(nextStrongHint(fake, null), 1);
    assert.equal(strongHintsLeft(fake, undefined), 2);
  });
  test('남은 개수', () => {
    assert.equal(strongHintsLeft(fake, []), 2);
    assert.equal(strongHintsLeft(fake, [1]), 1);
    assert.equal(strongHintsLeft(fake, [1, 2]), 0);
  });
  test('강한 힌트가 없는 시나리오', () => {
    const none = { ...fake, strongHints: [] };
    assert.equal(nextStrongHint(none, []), null);
    assert.equal(canUseStrongHint(none, game()), false);
  });
});

describe('canUseStrongHint', () => {
  const cases = [
    ['처음(0턴) → 가능', game(), true],
    ['18턴(남은 질문 2) → 가능', game({ turn: 18 }), true],
    ['19턴(남은 질문 1) → 불가', game({ turn: 19 }), false],
    ['20턴 → 불가', game({ turn: 20 }), false],
    ['1개 쓴 뒤 → 가능', game({ turn: 2, strong_hints: [1] }), true],
    ['2개 다 씀 → 불가', game({ turn: 4, strong_hints: [1, 2] }), false],
    ['최종 추리 단계 → 불가', game({ phase: 'final' }), false],
    ['끝난 판 → 불가', game({ phase: 'done' }), false],
    ['strong_hints 없음(옛 행) → 빈 목록으로 취급', { phase: 'asking', turn: 0 }, true],
    ['game 없음 → 불가', null, false],
    ['turn이 숫자가 아님 → 불가', game({ turn: '0' }), false],
  ];
  for (const [name, g, expected] of cases) {
    test(name, () => assert.equal(canUseStrongHint(fake, g), expected));
  }
  test('strongHintCost가 3이면 남은 질문 3부터 가능', () => {
    const s3 = { ...fake, strongHintCost: 3 };
    assert.equal(canUseStrongHint(s3, game({ turn: 17 })), true);
    assert.equal(canUseStrongHint(s3, game({ turn: 18 })), false);
  });
});

describe('엔진 형식 견본 cafe-after-hours', () => {
  const s = loadScenarioFile(fileURLToPath(new URL('./fixtures/cafe-after-hours.json', import.meta.url)));
  test('강한 힌트로 4→6턴 넘기면 5턴 힌트가 열린다', () => {
    assert.deepEqual(hintsToReveal(s, 4), []);
    assert.deepEqual(hintsToReveal(s, 4 + s.strongHintCost), [1]);
  });
  test('강한 힌트로 16→18턴 넘기면 17턴 힌트까지 열린다', () => {
    assert.deepEqual(hintsToReveal(s, 16 + s.strongHintCost), [1, 2, 3, 4]);
  });
  test('18턴에서 강한 힌트 → 20턴(남은 0)', () => {
    assert.equal(canUseStrongHint(s, game({ turn: 18 })), true);
    assert.equal(s.maxTurns - (18 + s.strongHintCost), 0);
  });
});
