// 최종 추리 판정 (PRD 4.4, R8~R9, TECH_SPEC 8).
// 항목: culprit(범인), method(범행 방식), contradiction(결정적 모순)
// 조건: any = 키워드 1개 이상 포함 / allGroups = 그룹마다 1개 이상 포함
// 충족 3 = perfect, 2 = partial, 1 이하 = unsolved. 빈 칸은 미충족.

import { normalize, findKeywords } from './normalize.js';

export const FINAL_ITEMS = Object.freeze(['culprit', 'method', 'contradiction']);

function checkCondition(cond, text) {
  if (!cond) throw new Error('final 조건이 없습니다');
  if (cond.type === 'any') {
    const matched = findKeywords(text, cond.keywords);
    return { met: matched.length > 0, matched };
  }
  if (cond.type === 'allGroups') {
    const groups = cond.groups ?? [];
    const hits = groups.map((g) => findKeywords(text, g));
    const met = groups.length > 0 && hits.every((h) => h.length > 0);
    return { met, matched: hits.flat() };
  }
  throw new Error(`알 수 없는 final 조건 type: ${cond.type}`);
}

/**
 * @param {object} scenario  final: { culprit, method, contradiction }
 * @param {{ culprit?: string, method?: string, contradiction?: string }} input
 * @returns {{
 *   items: Record<'culprit'|'method'|'contradiction', { met: boolean, matched: string[] }>,
 *   metCount: number,
 *   verdict: 'perfect'|'partial'|'unsolved'
 * }}
 */
export function judgeFinal(scenario, input = {}) {
  const items = {};
  let metCount = 0;
  for (const key of FINAL_ITEMS) {
    const text = normalize(input?.[key]);
    const result = text
      ? checkCondition(scenario?.final?.[key], text)
      : { met: false, matched: [] };
    items[key] = result;
    if (result.met) metCount += 1;
  }
  const verdict = metCount === 3 ? 'perfect' : metCount === 2 ? 'partial' : 'unsolved';
  return { items, metCount, verdict };
}
