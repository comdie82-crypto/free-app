// 테스트와 내 컴퓨터 미리보기(preview-server.mjs)에서만 쓰는 메모리 DB. 배포되는 서버는 쓰지 않는다.
/** db.js와 같은 모양의 메모리 DB. 사용자 id = 토큰 */
export function memoryDb() {
  const games = [];
  const questions = [];
  let n = 0;
  const find = (u, id) => games.find((g) => g.user_id === u && g.id === id) ?? null;
  const update = (u, id, ok, patch) => {
    const g = find(u, id);
    if (!g || !ok(g)) return null;
    return { ...Object.assign(g, patch) };
  };
  return {
    games,
    getUserFromToken: async (t) => ({ id: t }),
    listGames: async (u) => games.filter((g) => g.user_id === u),
    getGame: async (u, id) => find(u, id),
    getActiveGame: async (u, s) => games.find((g) => g.user_id === u && g.scenario_id === s && g.phase !== 'done') ?? null,
    createGame: async (u, s, { difficulty, variantId, mode, stage }) => {
      n += 1;
      const g = {
        id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`, user_id: u, scenario_id: s, difficulty, variant_id: variantId, mode, stage,
        phase: 'asking', turn: 0, revealed_hints: [], strong_hints: [], verdict: null, final_input: null, item_results: null, updated_at: String(n),
      };
      games.push(g);
      return g;
    },
    listQuestions: async (_u, id) => questions.filter((q) => q.game_id === id),
    insertQuestion: async (_u, id, q) => { questions.push({ game_id: id, ...q }); },
    advanceTurn: async (u, id, { fromTurn, toTurn, revealedHints, phase }) =>
      update(u, id, (g) => g.phase === 'asking' && g.turn === fromTurn, { turn: toTurn, revealed_hints: revealedHints, phase }),
    finalizeGame: async (u, id) => update(u, id, (g) => g.phase === 'asking', { phase: 'final' }),
    finishGame: async (u, id, { finalInput, itemResults, verdict }) =>
      update(u, id, (g) => g.phase === 'final', { phase: 'done', final_input: finalInput, item_results: itemResults, verdict, finished_at: String((n += 1)) }),
  };
}
