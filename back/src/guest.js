// 맛보기: 로그인 없이 정해진 사건 한 판만 해 본다 (PRD 4.16).
// 손님 판은 이 서버의 메모리에만 둔다. Supabase에는 아무것도 쓰지 않고, 서버가 꺼지거나 하루가 지나면 사라진다.
// 로그: [guest] 줄에는 횟수·판정만 남긴다 (손님 표·IP·답은 남기지 않음).

import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { HttpError } from './routes/errors.js';

export const TRIAL = Object.freeze({ scenarioId: 'animal-clinic', variantId: 'a', difficulty: 'easy' });
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const GUEST = /^Guest ([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

/** db.js와 같은 모양의 메모리 저장소. 손님 표 하나에 판 하나 */
export function createGuestStore({ maxGames = 1000, perHour = 200, now = Date.now } = {}) {
  const games = new Map(); // 손님 표 → { game, questions, at }
  const starts = new Map(); // IP → 최근 한 시간에 시작한 시각들

  const find = (token, id) => {
    const row = games.get(token);
    if (!row || now() - row.at > DAY || (id && row.game.id !== id)) return null;
    return row;
  };
  const update = (token, id, ok, patch) => {
    const row = find(token, id);
    if (!row || !ok(row.game)) return null;
    Object.assign(row.game, patch, { updated_at: new Date(now()).toISOString() });
    return { ...row.game };
  };
  const atTurn = (turn) => (g) => g.phase === 'asking' && g.turn === turn;

  return {
    size: () => games.size,
    /** 같은 곳에서 너무 많이 시작하면 false. Render 앞단 때문에 여러 사람이 같은 IP로 보일 수 있어 넉넉히 둔다 */
    allow(ip) {
      for (const [key, list] of starts) if (now() - list.at(-1) > HOUR) starts.delete(key);
      const recent = (starts.get(ip) ?? []).filter((at) => now() - at <= HOUR);
      if (recent.length >= perHour) return false;
      starts.set(ip, [...recent, now()]);
      return true;
    },
    start() {
      for (const [token, row] of games) if (now() - row.at > DAY) games.delete(token);
      while (games.size >= maxGames) games.delete(games.keys().next().value); // 가장 오래된 판부터 비운다
      const token = randomUUID();
      const time = new Date(now()).toISOString();
      const game = {
        id: randomUUID(), user_id: token, scenario_id: TRIAL.scenarioId, variant_id: TRIAL.variantId, difficulty: TRIAL.difficulty,
        mode: 'normal', stage: 1, phase: 'asking', turn: 0, revealed_hints: [], strong_hints: [],
        final_input: null, item_results: null, verdict: null, created_at: time, updated_at: time, finished_at: null,
      };
      games.set(token, { game, questions: [], at: now() });
      return { token, game: { ...game } };
    },
    async getGame(token, id) { const row = find(token, id); return row ? { ...row.game } : null; },
    async listGames(token) { const row = find(token); return row ? [{ ...row.game }] : []; },
    async listQuestions(token, id) { return [...(find(token, id)?.questions ?? [])]; },
    async insertQuestion(token, id, { turn, question, answer }) { find(token, id)?.questions.push({ turn, question, answer }); },
    async advanceTurn(token, id, { fromTurn, toTurn, revealedHints, phase }) {
      return update(token, id, atTurn(fromTurn), { turn: toTurn, revealed_hints: revealedHints, phase });
    },
    async useStrongHint(token, id, { fromTurn, toTurn, strongHints, revealedHints, phase }) {
      return update(token, id, atTurn(fromTurn), { turn: toTurn, strong_hints: strongHints, revealed_hints: revealedHints, phase });
    },
    async revertTurn(token, id, { fromTurn, toTurn, revealedHints }) {
      update(token, id, (g) => g.turn === fromTurn && g.phase !== 'done', { turn: toTurn, revealed_hints: revealedHints, phase: 'asking' });
    },
    async finalizeGame(token, id) { return update(token, id, (g) => g.phase === 'asking', { phase: 'final' }); },
    async finishGame(token, id, { finalInput, itemResults, verdict }) {
      const done = update(token, id, (g) => g.phase === 'final', {
        phase: 'done', final_input: finalInput, item_results: itemResults, verdict, finished_at: new Date(now()).toISOString(),
      });
      if (done) console.info(`[guest] 끝냄 판정=${verdict} 질문=${done.turn}`);
      return done;
    },
  };
}

/**
 * POST /api/guest → { token, gameId, scenarioId } 새 맛보기 판.
 * Authorization: Guest <표> 로 온 /api/games/:id… 요청은 손님 저장소로 처리한다. 목록과 새 판은 로그인해야 한다.
 * @param {{ store: ReturnType<typeof createGuestStore>, games: import('express').Router }} deps games는 손님 저장소로 만든 gamesRouter
 */
export function guestRouter({ store, games }) {
  const router = Router();
  router.post('/guest', (req, res) => {
    if (!store.allow(req.ip)) throw new HttpError(429, '맛보기를 너무 많이 시작했습니다. 잠시 후 다시 시도하거나 가입해 주세요.');
    const { token, game } = store.start();
    console.info(`[guest] 시작 ${req.body?.from === 'share' ? '공유 링크' : '직접'}`);
    res.status(201).json({ token, gameId: game.id, scenarioId: game.scenario_id });
  });
  router.use((req, res, next) => {
    const m = GUEST.exec(req.get('authorization') ?? '');
    if (!m) return next();
    if (!/^\/games\/[^/]+/.test(req.path)) return next(new HttpError(401, '로그인이 필요합니다.'));
    req.user = { id: m[1] };
    return games(req, res, next);
  });
  return router;
}

/** 맛보기를 해 본 브라우저가 로그인한 뒤 새 판을 몇 번째 시작했는지 로그에 남긴다 (화면이 afterGuest로 알려 줌) */
export function logAfterGuest(body) {
  const n = body?.afterGuest;
  if (Number.isInteger(n) && n >= 1 && n <= 999) console.info(`[guest] 로그인 뒤 ${n}번째 판 시작`);
}
