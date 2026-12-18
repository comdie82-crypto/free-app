// 턴 수에 따라 열려 있어야 할 힌트 번호 (PRD R5, TECH_SPEC 8).

/**
 * @param {object} scenario  hints: [{ no, afterTurn, text }]
 * @param {number} turn      지금까지 처리한 질문 수 (0~maxTurns)
 * @returns {number[]} afterTurn <= turn 인 힌트의 no, 오름차순
 */
export function hintsToReveal(scenario, turn) {
  if (!Number.isFinite(turn)) return [];
  return (scenario?.hints ?? [])
    .filter((h) => h.afterTurn <= turn)
    .map((h) => h.no)
    .sort((a, b) => a - b);
}
