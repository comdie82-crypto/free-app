// 브라우저로 보내는 '공개 상태' (TECH_SPEC 7장).
// 시나리오 객체에서 화면에 필요한 값만 골라 새 객체로 만든다.
// answerRules(답 종류·키워드), final(판정 키워드), 잠긴 힌트 문장은 절대 넣지 않는다.
// truth·clues·decoys는 phase가 done일 때만 넣는다.

import { FINAL_ITEMS } from '../engine/judgeFinal.js';

/** DB phase → API phase. 프론트엔드는 최종 추리 단계를 'accusing'으로 쓴다 (WU-04). */
const PHASE_OUT = { asking: 'asking', final: 'accusing', done: 'done' };

/** 열린 힌트만 { no, text }로 */
export function openHints(scenario, revealed) {
  const open = new Set(revealed ?? []);
  return scenario.hints.filter((h) => open.has(h.no)).map((h) => ({ no: h.no, text: h.text }));
}

/**
 * @param {object} scenario  loadAllScenarios()가 돌려준 시나리오
 * @param {object} game      games 행
 * @param {{ turn: number, question: string, answer: string }[]} questions
 */
export function publicState(scenario, game, questions) {
  const state = {
    id: game.id,
    phase: PHASE_OUT[game.phase] ?? 'asking',
    turn: game.turn,
    maxTurns: scenario.maxTurns,
    remaining: Math.max(0, scenario.maxTurns - game.turn),
    scenario: {
      title: scenario.title,
      intro: scenario.intro,
      image: scenario.image,
      sceneText: scenario.sceneText,
    },
    history: questions.map((q) => ({ turn: q.turn, question: q.question, answer: q.answer })),
    hints: openHints(scenario, game.revealed_hints),
  };

  if (game.phase === 'done') {
    const items = game.item_results ?? {};
    const input = game.final_input ?? {};
    state.verdict = game.verdict;
    state.itemResults = Object.fromEntries(FINAL_ITEMS.map((k) => [k, items[k] === true]));
    state.accusation = Object.fromEntries(FINAL_ITEMS.map((k) => [k, typeof input[k] === 'string' ? input[k] : '']));
    state.truth = scenario.truth;
    state.clueExplanations = scenario.clues.map((c) => ({ name: c.name, explanation: c.explanation }));
    state.decoyExplanations = scenario.decoys.map((d) => ({ name: d.name, explanation: d.explanation }));
  }
  return state;
}
