// 최종 추리 판정 (PRD 4.4, R8~R9, TECH_SPEC 8).
// 항목: culprit(범인), motive(동기), method(범행 방법), cover(은폐), contradiction(결정적 단서) — WU-17에서 5개로 늘림
// 조건: any = 키워드 1개 이상 포함 / allGroups = 그룹마다 1개 이상 포함
// 모두 충족 = perfect, 60% 이상(5개 중 3개) = partial, 나머지 = unsolved. 빈 칸은 미충족.

import { normalize, findKeywords } from './normalize.js';

export const FINAL_ITEMS = Object.freeze(['culprit', 'motive', 'method', 'cover', 'contradiction']);

/** 이 시나리오가 묻는 항목 */
export const finalKeys = (scenario) => FINAL_ITEMS.filter((k) => scenario?.final?.[k]);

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
 * @param {object} scenario  final: { culprit, motive, method, cover, contradiction }
 * @param {Record<string, string>} input
 * @returns {{
 *   items: Record<string, { met: boolean, matched: string[] }>,
 *   metCount: number,
 *   verdict: 'perfect'|'partial'|'unsolved'
 * }}
 */
export function judgeFinal(scenario, input = {}) {
  const items = {};
  let metCount = 0;
  const keys = finalKeys(scenario);
  for (const key of keys) {
    const text = normalize(input?.[key]);
    const result = text
      ? checkCondition(scenario?.final?.[key], text)
      : { met: false, matched: [] };
    items[key] = result;
    if (result.met) metCount += 1;
  }
  const verdict = keys.length > 0 && metCount === keys.length ? 'perfect' : metCount >= Math.ceil(keys.length * 0.6) && metCount > 0 ? 'partial' : 'unsolved';
  return { items, metCount, verdict };
}
