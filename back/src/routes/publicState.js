// 브라우저로 보내는 '공개 상태' (TECH_SPEC 7장).
// 시나리오 객체에서 화면에 필요한 값만 골라 새 객체로 만든다.
// answerRules(답 종류·키워드), final(판정 키워드), 잠긴 힌트·잠긴 강한 힌트 문장은 절대 넣지 않는다.
// character·closeups는 그림에 보이는 것만 담으므로 처음부터 넣는다 (closeups에 단서/미끼 구분은 없다).
// scenario는 판의 변형·난이도·단계·재수사를 적용한 사본(gameScenario)이다: 힌트·강한 힌트·근접 사진은 그 난이도 것만 들어간다.
// truth·clues·decoys는 phase가 done일 때만 넣는다.

import { FINAL_ITEMS, finalKeys } from '../engine/judgeFinal.js';
import { strongHintsLeft } from '../engine/strongHints.js';

/** DB phase → API phase. 프론트엔드는 최종 추리 단계를 'accusing'으로 쓴다 (WU-04). */
const PHASE_OUT = { asking: 'asking', final: 'accusing', done: 'done' };

/** 최종 추리 항목의 짧은 이름 (결과 화면·안내 문구) */
export const FINAL_LABEL = Object.freeze({
  culprit: '범인', motive: '동기', method: '범행 방법', cover: '은폐', contradiction: '결정적 단서',
});

/** 열린 힌트만 { no, text }로 */
export function openHints(scenario, revealed) {
  const open = new Set(revealed ?? []);
  return scenario.hints.filter((h) => open.has(h.no)).map((h) => ({ no: h.no, text: h.text }));
}

/** 열린 강한 힌트만 { no, text }로 (번호 순) */
export function openStrongHints(scenario, opened) {
  const open = new Set(opened ?? []);
  return scenario.strongHints
    .filter((h) => open.has(h.no))
    .sort((a, b) => a.no - b.no)
    .map((h) => ({ no: h.no, text: h.text }));
}

/**
 * '사진 그대로 확대'에 쓰는 파일: 선명한 사진과 그 위에 그려 넣은 글자·흔적 (WU-19).
 * 하드는 글자가 보이는 자리가 적은 그림(-hard)을 쓴다. detail이 없는 사건은 근접 사진 방식으로 보인다.
 */
export function sceneDetail(scenario) {
  if (scenario.detail !== true) return { imageHd: null, detail: null };
  const level = scenario.difficulty === 'hard' ? '-hard' : '';
  return {
    imageHd: `assets/scenarios/hd/${scenario.id}.webp`,
    detail: `assets/scenarios/details/${scenario.id}-${scenario.variantId}${level}.svg`,
  };
}

/**
 * @param {object} scenario  loadAllScenarios()가 돌려준 시나리오
 * @param {object} game      games 행
 * @param {{ turn: number, question: string, answer: string }[]} questions
 * @param {object|null} [progress] 끝난 판일 때 이 사건의 진행도 (scenarioProgress)
 */
export function publicState(scenario, game, questions, progress = null) {
  const state = {
    id: game.id,
    phase: PHASE_OUT[game.phase] ?? 'asking',
    difficulty: scenario.difficulty ?? 'normal',
    mode: scenario.mode ?? 'normal',
    stage: scenario.stage ?? 1,
    turn: game.turn,
    maxTurns: scenario.maxTurns,
    remaining: Math.max(0, scenario.maxTurns - game.turn),
    hintsTotal: scenario.hints.length,
    hintTurns: scenario.hints.map((h) => h.afterTurn).sort((a, b) => a - b), // 공개 규칙 (몇 번째 질문 뒤에 열리는지)
    scenario: {
      title: scenario.title,
      intro: scenario.intro,
      image: scenario.image,
      ...sceneDetail(scenario),
      sceneText: scenario.sceneText,
      character: { name: scenario.character.name, image: scenario.character.image },
      closeupSpots: scenario.closeupSpots === true,
      closeups: scenario.closeups.map((c) => ({
        id: c.id,
        label: c.label,
        rect: { x: c.rect.x, y: c.rect.y, w: c.rect.w, h: c.rect.h },
        image: c.image,
      })),
    },
    // 최종 추리 질문 (답 키워드는 넣지 않는다)
    finalQuestions: finalKeys(scenario).map((key) => ({
      key, label: FINAL_LABEL[key], question: scenario.finalQuestions?.[key] ?? FINAL_LABEL[key],
    })),
    history: questions.map((q) => ({ turn: q.turn, question: q.question, answer: q.answer })),
    hints: openHints(scenario, game.revealed_hints),
    strongHints: openStrongHints(scenario, game.strong_hints),
    strongHintsLeft: strongHintsLeft(scenario, game.strong_hints),
    strongHintCost: scenario.strongHintCost,
  };

  if (game.phase === 'done') {
    const items = game.item_results ?? {};
    const input = game.final_input ?? {};
    state.verdict = game.verdict;
    // WU-17 이전에 끝난 판은 3항목만 저장돼 있다 → 그때 물은 항목만 돌려준다
    const asked = FINAL_ITEMS.filter((k) => typeof items[k] === 'boolean');
    state.finalQuestions = state.finalQuestions.filter((q) => asked.includes(q.key));
    state.itemResults = Object.fromEntries(asked.map((k) => [k, items[k] === true]));
    state.accusation = Object.fromEntries(asked.map((k) => [k, typeof input[k] === 'string' ? input[k] : '']));
    state.truth = scenario.truth;
    state.clueExplanations = scenario.clues.map((c) => ({ name: c.name, explanation: c.explanation }));
    state.decoyExplanations = scenario.decoys.map((d) => ({ name: d.name, explanation: d.explanation }));
    state.progress = progress;
  }
  return state;
}
