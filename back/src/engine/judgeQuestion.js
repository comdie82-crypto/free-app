// 질문 한 개에 대한 답을 키워드 규칙으로 고른다 (PRD 4.3, TECH_SPEC 8).
// 순서: ① 조합 규칙(combos) → ② no → partial → yes → ③ 없으면 irrelevant

import { normalize, findKeywords } from './normalize.js';

export const ANSWERS = Object.freeze(['yes', 'no', 'partial', 'irrelevant']);
const PRIORITY = ['no', 'partial', 'yes'];

/**
 * @param {object} scenario  answerRules: { combos?, no?, partial?, yes? }
 * @param {string} question
 * @returns {{ answer: 'yes'|'no'|'partial'|'irrelevant', matched: string[] }}
 *   matched: 답을 결정한 키워드 (조합 규칙이면 그룹마다 걸린 키워드, 무관함이면 빈 배열)
 */
export function judgeQuestion(scenario, question) {
  const rules = scenario?.answerRules ?? {};
  const text = normalize(question);
  if (!text) return { answer: 'irrelevant', matched: [] };

  // ① 조합 규칙: all의 모든 그룹에서 키워드가 1개 이상 걸려야 한다. 먼저 적힌 규칙이 우선.
  for (const combo of rules.combos ?? []) {
    const groups = combo.all ?? [];
    if (groups.length === 0) continue;
    const hits = groups.map((group) => findKeywords(text, group));
    if (hits.every((h) => h.length > 0)) {
      return { answer: combo.answer, matched: hits.flat() };
    }
  }

  // ② 단일 키워드: no → partial → yes
  for (const answer of PRIORITY) {
    const hits = findKeywords(text, rules[answer]);
    if (hits.length > 0) return { answer, matched: hits };
  }

  // ③ 아무것도 안 걸림
  return { answer: 'irrelevant', matched: [] };
}
