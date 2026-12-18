// 강한 힌트 규칙 (PRD R13, TECH_SPEC 8). DB와 상관없는 순수 함수.
// 강한 힌트 1개 = 질문 기회 strongHintCost(기본 2)번. 시나리오의 strongHints 순서(no 오름차순)대로 열린다.

/** 시나리오의 강한 힌트 번호, 오름차순 */
function strongHintNumbers(scenario) {
  return (scenario?.strongHints ?? []).map((h) => h.no).sort((a, b) => a - b);
}

/**
 * 다음에 열 강한 힌트 번호. 다 열었으면 null.
 * @param {object} scenario  strongHints: [{ no, text }]
 * @param {number[]} opened  이미 열린 번호 (games.strong_hints)
 */
export function nextStrongHint(scenario, opened) {
  const open = new Set(opened ?? []);
  return strongHintNumbers(scenario).find((no) => !open.has(no)) ?? null;
}

/** 남은 강한 힌트 개수 */
export function strongHintsLeft(scenario, opened) {
  const open = new Set(opened ?? []);
  return strongHintNumbers(scenario).filter((no) => !open.has(no)).length;
}

/**
 * 강한 힌트를 쓸 수 있는가: 질문 단계, 남은 강한 힌트 ≥ 1, 남은 질문(maxTurns - turn) ≥ strongHintCost.
 * @param {object} scenario
 * @param {{ phase: string, turn: number, strong_hints?: number[] }} game  games 행
 */
export function canUseStrongHint(scenario, game) {
  if (!game || game.phase !== 'asking') return false;
  if (!Number.isInteger(game.turn) || !Number.isInteger(scenario?.maxTurns)) return false;
  const cost = scenario.strongHintCost;
  if (!Number.isInteger(cost) || cost < 1) return false;
  if (strongHintsLeft(scenario, game.strong_hints) < 1) return false;
  return scenario.maxTurns - game.turn >= cost;
}
