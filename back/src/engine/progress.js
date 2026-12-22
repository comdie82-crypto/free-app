// 단계 상승·재수사·진행도 (WU-17, PRD 4.13~4.14). DB와 상관없는 순수 함수.
// 진행도는 따로 저장하지 않고 끝난 판(games 행)에서 계산한다. 그래서 옛 기록도 그대로 반영된다.

import { DIFFICULTIES, DEFAULT_DIFFICULTY, isDifficulty, levelScenario, difficultySummary } from './difficulty.js';
import { variantOf } from './variants.js';

export const MAX_STAGE = 3;
export const COLD_TURNS = 12;
const COLD_HINT_TURN = 7;

/** 단계별로 바꿀 값. 적지 않은 값은 그 난이도 기본값 */
const STAGE_RULES = {
  easy: { 2: { turns: [4, 7, 11, 14], spots: false }, 3: { turns: [5, 9, 13, 16], spots: false, strong: 2 } },
  normal: { 2: { turns: [6, 11, 15, 18] }, 3: { turns: [7, 12, 16], strong: 1 } },
  hard: { 2: { turns: [12, 17] }, 3: { turns: [14] } },
};

const levelOf = (g) => (isDifficulty(g.difficulty) ? g.difficulty : DEFAULT_DIFFICULTY);
const isCold = (g) => g.mode === 'cold';
const isPerfect = (g) => g.phase === 'done' && g.verdict === 'perfect';
const hintsUsed = (g) => (g.revealed_hints?.length ?? 0) + (g.strong_hints?.length ?? 0);
const timeOf = (g) => g.finished_at ?? g.updated_at ?? '';

/** 난이도를 적용한 시나리오에 단계를 더한다 */
export function applyStage(s, stage) {
  const rule = STAGE_RULES[s.difficulty]?.[stage];
  if (!rule) return { ...s, stage: 1 };
  return {
    ...s,
    stage,
    hints: s.hints.slice(0, rule.turns.length).map((h, i) => ({ ...h, afterTurn: Math.min(rule.turns[i], s.maxTurns) })),
    strongHints: rule.strong === undefined ? s.strongHints : s.strongHints.slice(0, rule.strong),
    closeupSpots: rule.spots ?? s.closeupSpots,
  };
}

/** 콜드케이스 재수사: 질문 12번, 자동 힌트 1개, 강한 힌트 없음 */
export function applyCold(s) {
  return {
    ...s,
    mode: 'cold',
    maxTurns: Math.min(COLD_TURNS, s.maxTurns),
    hints: s.hints.slice(0, 1).map((h) => ({ ...h, afterTurn: COLD_HINT_TURN })),
    strongHints: [],
    closeupSpots: false,
  };
}

/** 판 하나에 적용되는 규칙: 변형 → 난이도 → 단계 → 재수사 */
export function gameScenario(scenario, game) {
  const s = levelScenario(variantOf(scenario, game.variant_id), game.difficulty);
  return isCold(game) ? applyCold(s) : { ...applyStage(s, game.stage ?? 1), mode: 'normal' };
}

/** 난이도별 완벽 해결 수 (재수사 제외) */
function perfectCounts(games) {
  const n = Object.fromEntries(DIFFICULTIES.map((d) => [d, 0]));
  for (const g of games) if (isPerfect(g) && !isCold(g)) n[levelOf(g)] += 1;
  return n;
}

/** 다음 판의 단계: 완벽 해결할 때마다 1씩, 최대 3 */
export function stageFor(games, difficulty) {
  return Math.min(MAX_STAGE, 1 + perfectCounts(games)[difficulty]);
}

/** 추천 난이도: 해결해 본 가장 높은 난이도, 그 난이도를 3번 해결했으면 한 칸 위 */
export function recommendedDifficulty(games) {
  const n = perfectCounts(games);
  let i = 0;
  DIFFICULTIES.forEach((d, k) => { if (n[d] > 0) i = k; });
  if (n[DIFFICULTIES[i]] >= MAX_STAGE && i < DIFFICULTIES.length - 1) i += 1;
  return DIFFICULTIES[i];
}

/** 변형 고르기에 쓰는 끝낸 판 목록 */
export function playsOf(scenario, games) {
  return games
    .filter((g) => g.scenario_id === scenario.id && g.phase === 'done')
    .map((g) => ({ variant: variantOf(scenario, g.variant_id).variantId, solved: isPerfect(g), at: timeOf(g) }));
}

const best = (games) => {
  const list = games.filter(isPerfect).map((g) => ({ turns: g.turn, hints: hintsUsed(g) }));
  return list.length ? list.sort((a, b) => a.turns - b.turns || a.hints - b.hints)[0] : null;
};

/** 사건 하나의 진행도 (정답과 이어지는 변형 id는 넣지 않는다) */
export function scenarioProgress(scenario, games) {
  const mine = games.filter((g) => g.scenario_id === scenario.id);
  const solved = new Set(playsOf(scenario, games).filter((p) => p.solved).map((p) => p.variant));
  const total = scenario.variants.length;
  const cold = mine.filter(isCold);
  return {
    variantsTotal: total,
    variantsSolved: solved.size,
    master: solved.size >= total,
    best: best(mine.filter((g) => !isCold(g))),
    coldUnlocked: solved.size >= total,
    coldCleared: cold.some(isPerfect),
    coldBest: best(cold),
  };
}

/**
 * 추천 사건: 진행 중인 판이 없는 사건 가운데 미해결 변형이 있는 사건 → 덜 푼 사건 → 오래전에 한 사건.
 * 모두 풀었으면 아직 재수사를 끝내지 않은 사건.
 * @returns {{ id: string, mode: 'normal'|'cold' } | null}
 */
export function recommendScenario(scenarios, games) {
  const free = scenarios.filter((s) => !games.some((g) => g.scenario_id === s.id && g.phase !== 'done'));
  const rows = free.map((s) => {
    const p = scenarioProgress(s, games);
    const lastAt = playsOf(s, games).map((x) => x.at).sort().at(-1) ?? '';
    return { id: s.id, p, lastAt };
  });
  const older = (a, b) => (a.lastAt < b.lastAt ? -1 : a.lastAt > b.lastAt ? 1 : 0);
  const open = rows.filter((r) => !r.p.master).sort((a, b) => a.p.variantsSolved - b.p.variantsSolved || older(a, b))[0];
  if (open) return { id: open.id, mode: 'normal' };
  const cold = rows.sort((a, b) => Number(a.p.coldCleared) - Number(b.p.coldCleared) || older(a, b))[0];
  return cold ? { id: cold.id, mode: 'cold' } : null;
}

/** 목록 화면의 난이도 요약 + 지금 단계 */
export function stagedSummary(scenario, games) {
  const pick = recommendedDifficulty(games);
  return difficultySummary(scenario).map((d) => {
    const s = applyStage(levelScenario(variantOf(scenario), d.id), stageFor(games, d.id));
    return {
      ...d,
      stage: s.stage,
      hintCount: s.hints.length,
      strongHintCount: s.strongHints.length,
      closeupSpots: s.closeupSpots,
      recommended: d.id === pick,
    };
  });
}
