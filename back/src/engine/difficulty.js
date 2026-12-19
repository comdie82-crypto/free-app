// 난이도 (PRD R15, 4.10 · TECH_SPEC 8, 9). DB와 상관없는 순수 함수.
// 시나리오의 difficulties[난이도]에 적힌 값으로 hints·strongHints·strongHintCost·closeups·closeupSpots를 바꾼 사본을 만든다.
// 적지 않은 값은 위쪽 값(= 노멀). 다른 엔진 함수는 이 사본을 받으므로 난이도를 몰라도 된다.

export const DIFFICULTIES = Object.freeze(['easy', 'normal', 'hard']);
export const DEFAULT_DIFFICULTY = 'normal';

/** 난이도로 쓸 수 있는 값인가 */
export const isDifficulty = (v) => typeof v === 'string' && DIFFICULTIES.includes(v);

/**
 * @param {object} scenario   시나리오 (difficulties 포함)
 * @param {string} difficulty easy / normal / hard. 모르는 값이면 normal
 * @returns {object} 난이도를 적용한 시나리오 사본 (difficulty, difficultyLabel, closeupSpots 추가)
 */
export function levelScenario(scenario, difficulty) {
  const id = isDifficulty(difficulty) ? difficulty : DEFAULT_DIFFICULTY;
  const level = scenario?.difficulties?.[id] ?? {};
  const all = Array.isArray(scenario?.closeups) ? scenario.closeups : [];
  const closeups = Array.isArray(level.closeups)
    ? level.closeups.map((cid) => all.find((c) => c?.id === cid)).filter(Boolean)
    : scenario?.closeups;
  return {
    ...scenario,
    difficulty: id,
    difficultyLabel: level.label ?? id,
    hints: level.hints ?? scenario.hints,
    strongHints: level.strongHints ?? scenario.strongHints,
    strongHintCost: level.strongHintCost ?? scenario.strongHintCost,
    closeups,
    closeupSpots: level.closeupSpots === true,
  };
}

/** 목록 화면용 난이도 요약 (문장 없이 개수만) */
export function difficultySummary(scenario) {
  return DIFFICULTIES.map((id) => {
    const s = levelScenario(scenario, id);
    return {
      id,
      label: s.difficultyLabel,
      hintCount: s.hints.length,
      strongHintCount: s.strongHints.length,
      strongHintCost: s.strongHintCost,
      closeupCount: s.closeups.length,
      closeupSpots: s.closeupSpots,
    };
  });
}
