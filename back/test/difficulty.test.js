// 난이도 테스트 (WU-13, PRD R15·4.10, TECH_SPEC 8·9)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { validateScenario, loadScenarioFile } from '../src/scenarios.js';
import { levelScenario, difficultySummary, isDifficulty, DIFFICULTIES } from '../src/engine/difficulty.js';
import { hintsToReveal } from '../src/engine/hints.js';
import { canUseStrongHint, nextStrongHint, strongHintsLeft } from '../src/engine/strongHints.js';
import { publicState } from '../src/routes/publicState.js';

// 엔진 형식 견본: WU-21 전의 카페 사건 파일. 게임에는 쓰지 않는다
const CAFE_PATH = fileURLToPath(new URL('./fixtures/cafe-after-hours.json', import.meta.url));
const cafe = loadScenarioFile(CAFE_PATH);
const raw = () => JSON.parse(readFileSync(CAFE_PATH, 'utf8'));
const game = (over = {}) => ({
  id: 'g', phase: 'asking', turn: 0, revealed_hints: [], strong_hints: [], ...over,
});

describe('난이도 값', () => {
  test('세 난이도 이름', () => {
    assert.deepEqual([...DIFFICULTIES], ['easy', 'normal', 'hard']);
    assert.ok(isDifficulty('easy') && isDifficulty('hard'));
    for (const bad of ['', 'Easy', 'expert', null, undefined, 1, ['easy']]) assert.equal(isDifficulty(bad), false);
  });

  test('노멀은 위쪽 값 그대로', () => {
    const s = levelScenario(cafe, 'normal');
    assert.equal(s.hints, cafe.hints);
    assert.equal(s.strongHints, cafe.strongHints);
    assert.equal(s.strongHintCost, 2);
    assert.equal(s.closeups.length, 7);
    assert.equal(s.closeupSpots, false);
    assert.equal(s.difficultyLabel, '노멀');
  });

  test('모르는 난이도·없는 값은 노멀 (옛 판)', () => {
    for (const d of [undefined, null, 'expert']) {
      const s = levelScenario(cafe, d);
      assert.equal(s.difficulty, 'normal');
      assert.equal(s.strongHintCost, 2);
    }
  });

  test('이지: 힌트 3·6·9·12턴, 노멀과 같은 문장', () => {
    const s = levelScenario(cafe, 'easy');
    assert.deepEqual(s.hints.map((h) => h.afterTurn), [3, 6, 9, 12]);
    assert.deepEqual(s.hints.map((h) => h.text), cafe.hints.map((h) => h.text));
    assert.deepEqual(hintsToReveal(s, 2), []);
    assert.deepEqual(hintsToReveal(s, 3), [1]);
    assert.deepEqual(hintsToReveal(s, 8), [1, 2]);
    assert.deepEqual(hintsToReveal(s, 12), [1, 2, 3, 4]);
  });

  test('이지: 강한 힌트 3개, 1번 차감, 1·2는 노멀과 같고 3은 새 문장', () => {
    const s = levelScenario(cafe, 'easy');
    assert.equal(s.strongHintCost, 1);
    assert.deepEqual(s.strongHints.map((h) => h.no), [1, 2, 3]);
    assert.equal(s.strongHints[0].text, cafe.strongHints[0].text);
    assert.equal(s.strongHints[1].text, cafe.strongHints[1].text);
    assert.match(s.strongHints[2].text, /23:40/);
    assert.equal(nextStrongHint(s, [1, 2]), 3);
    assert.equal(strongHintsLeft(s, [1, 2]), 1);
    assert.equal(canUseStrongHint(s, game({ turn: 19, strong_hints: [1, 2] })), true); // 남은 질문 1 ≥ 비용 1
    assert.equal(canUseStrongHint(s, game({ turn: 20 })), false);
    assert.equal(canUseStrongHint(s, game({ strong_hints: [1, 2, 3] })), false);
  });

  test('이지: 근접 사진 7곳 + 위치 표시', () => {
    const s = levelScenario(cafe, 'easy');
    assert.equal(s.closeups.length, 7);
    assert.equal(s.closeupSpots, true);
  });

  test('하드: 힌트 2개 10·15턴, 모호한 문구', () => {
    const s = levelScenario(cafe, 'hard');
    assert.deepEqual(s.hints.map((h) => h.afterTurn), [10, 15]);
    assert.deepEqual(hintsToReveal(s, 9), []);
    assert.deepEqual(hintsToReveal(s, 10), [1]);
    assert.deepEqual(hintsToReveal(s, 20), [1, 2]);
    for (const h of s.hints) assert.ok(!cafe.hints.some((n) => n.text === h.text), '노멀 문구와 달라야 한다');
  });

  test('하드: 강한 힌트 1개, 3번 차감', () => {
    const s = levelScenario(cafe, 'hard');
    assert.equal(s.strongHintCost, 3);
    assert.equal(s.strongHints.length, 1);
    assert.equal(canUseStrongHint(s, game({ turn: 17 })), true); // 남은 3
    assert.equal(canUseStrongHint(s, game({ turn: 18 })), false); // 남은 2
    assert.equal(canUseStrongHint(s, game({ strong_hints: [1] })), false);
  });

  test('하드: 근접 사진은 영수증·메모 2곳만, 위치 표시 없음', () => {
    const s = levelScenario(cafe, 'hard');
    assert.deepEqual(s.closeups.map((c) => c.id), ['receipt', 'memo']);
    assert.equal(s.closeupSpots, false);
  });

  test('목록용 요약 (문장 없음)', () => {
    const sum = difficultySummary(cafe);
    assert.deepEqual(sum, [
      { id: 'easy', label: '이지', hintCount: 4, strongHintCount: 3, strongHintCost: 1, closeupCount: 7, closeupSpots: true },
      { id: 'normal', label: '노멀', hintCount: 4, strongHintCount: 2, strongHintCost: 2, closeupCount: 7, closeupSpots: false },
      { id: 'hard', label: '하드', hintCount: 2, strongHintCount: 1, strongHintCost: 3, closeupCount: 2, closeupSpots: false },
    ]);
  });
});

describe('공개 상태에 다른 난이도 정보가 없다', () => {
  const allTexts = (s) => [
    ...s.hints.map((h) => h.text), ...s.strongHints.map((h) => h.text),
    ...Object.values(s.difficulties).flatMap((l) => [...(l.hints ?? []), ...(l.strongHints ?? [])].map((h) => h.text)),
  ];

  for (const d of DIFFICULTIES) {
    test(`${d}: 잠긴 힌트·다른 난이도 문구·빠진 근접 사진 없음`, () => {
      const s = levelScenario(cafe, d);
      const st = publicState(s, game({ turn: 20, phase: 'final', revealed_hints: [1], strong_hints: [1] }), []);
      const json = JSON.stringify(st);
      assert.equal(st.difficulty, d);
      assert.equal(st.hintsTotal, s.hints.length);
      assert.deepEqual(st.hintTurns, s.hints.map((h) => h.afterTurn));
      assert.equal(st.scenario.closeupSpots, s.closeupSpots);
      assert.deepEqual(st.scenario.closeups.map((c) => c.id), s.closeups.map((c) => c.id));
      assert.ok(!json.includes('difficulties'));
      const allowed = new Set([...st.hints.map((h) => h.text), ...st.strongHints.map((h) => h.text)]);
      for (const t of new Set(allTexts(cafe))) if (!allowed.has(t)) assert.ok(!json.includes(t), `새어 나감: ${t}`);
      if (d === 'hard') {
        for (const id of ['cups', 'cctv', 'tamper-holder', 'beans', 'menu']) assert.ok(!json.includes(`closeups/${id}.svg`));
      }
    });
  }
});

describe('difficulties 형식 검사', () => {
  const bad = (mutate) => {
    const s = raw();
    mutate(s);
    return validateScenario(s);
  };

  test('실제 시나리오는 통과', () => assert.deepEqual(validateScenario(raw()), []));
  test('없으면 거부', () => assert.ok(bad((s) => delete s.difficulties).some((e) => e.startsWith('difficulties'))));
  test('난이도 하나가 빠지면 거부', () => assert.ok(bad((s) => delete s.difficulties.hard).some((e) => e.startsWith('difficulties.hard'))));
  test('모르는 난이도 거부', () => assert.ok(bad((s) => { s.difficulties.expert = { label: 'x' }; }).some((e) => e.includes('difficulties.expert'))));
  test('모르는 항목 거부', () => assert.ok(bad((s) => { s.difficulties.easy.maxTurns = 30; }).some((e) => e.includes('easy.maxTurns'))));
  test('label 없음 거부', () => assert.ok(bad((s) => delete s.difficulties.normal.label).some((e) => e.includes('normal.label'))));
  test('closeupSpots가 boolean 아님', () => assert.ok(bad((s) => { s.difficulties.easy.closeupSpots = 'yes'; }).some((e) => e.includes('closeupSpots'))));
  test('없는 근접 사진 id', () => assert.ok(bad((s) => { s.difficulties.hard.closeups = ['receipt', 'nope']; }).some((e) => e.includes('hard.closeups[1]'))));
  test('근접 사진 id 중복', () => assert.ok(bad((s) => { s.difficulties.hard.closeups = ['receipt', 'receipt']; }).some((e) => e.includes('중복'))));
  test('힌트 턴이 maxTurns를 넘음', () => assert.ok(bad((s) => { s.difficulties.easy.hints[0].afterTurn = 21; }).some((e) => e.includes('easy.hints[0].afterTurn'))));
  test('강한 힌트 번호 중복', () => assert.ok(bad((s) => { s.difficulties.easy.strongHints[2].no = 1; }).some((e) => e.includes('easy.strongHints[2].no'))));
  test('강한 힌트 비용 0', () => assert.ok(bad((s) => { s.difficulties.hard.strongHintCost = 0; }).some((e) => e.includes('hard.strongHintCost'))));
  test('빈 힌트 목록', () => assert.ok(bad((s) => { s.difficulties.hard.hints = []; }).some((e) => e.includes('hard.hints'))));
});
