// 시나리오 목록과 게임 API (TECH_SPEC 7장).
// 규칙 판단(턴·힌트·판정)은 모두 여기와 engine/에서 한다. 요청 본문의 turn·hints·phase·verdict 같은 값은 읽지 않는다.

import { Router } from 'express';

import { judgeQuestion } from '../engine/judgeQuestion.js';
import { hintsToReveal } from '../engine/hints.js';
import { canUseStrongHint, nextStrongHint, strongHintsLeft } from '../engine/strongHints.js';
import { judgeFinal, FINAL_ITEMS } from '../engine/judgeFinal.js';
import { DIFFICULTIES, DEFAULT_DIFFICULTY, isDifficulty } from '../engine/difficulty.js';
import { pickVariant } from '../engine/variants.js';
import {
  gameScenario, playsOf, recommendScenario, scenarioProgress, stageFor, stagedSummary,
} from '../engine/progress.js';
import { publicState, openHints, openStrongHints, FINAL_LABEL } from './publicState.js';
import { logAfterGuest } from '../guest.js';
import { badRequest, notFound, conflict } from './errors.js';

const MAX_LEN = 200;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VERDICT_RANK = { perfect: 3, partial: 2, unsolved: 1 };
const MODES = ['normal', 'cold'];

/** 글자 수 (DB char_length와 같게 코드 포인트로 센다) */
const charCount = (s) => Array.from(s).length;

/** 본문을 객체로만 받는다 (없거나 배열이면 빈 객체) */
const bodyOf = (req) =>
  req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};

/**
 * @param {{ scenarios: Map<string, object>, db: ReturnType<import('../db.js').createDb> }} deps
 */
export function gamesRouter({ scenarios, db }) {
  const router = Router();

  /**
   * 내 판을 불러온다. 형식이 틀린 id, 없는 판, 남의 판은 모두 같은 404.
   * scenario는 그 판의 변형·난이도·단계·재수사를 적용한 사본이다.
   */
  async function loadGame(userId, rawId) {
    if (typeof rawId !== 'string' || !UUID.test(rawId)) throw notFound();
    const game = await db.getGame(userId, rawId.toLowerCase());
    if (!game) throw notFound();
    const base = scenarios.get(game.scenario_id);
    if (!base) throw notFound(); // 나중에 뺀 사건의 옛 판 (기록은 DB에 남는다)
    return { game, scenario: gameScenario(base, game) };
  }

  async function stateOf(userId, scenario, game) {
    const done = game.phase === 'done';
    const [questions, games] = await Promise.all([
      db.listQuestions(userId, game.id),
      done ? db.listGames(userId) : null,
    ]);
    const progress = done ? scenarioProgress(scenarios.get(game.scenario_id), games) : null;
    return publicState(scenario, game, questions, progress);
  }

  // GET /api/scenarios — 시나리오 목록 + 내 진행 중 판·최고 판정·변형 수집률·추천
  router.get('/scenarios', async (req, res) => {
    const games = await db.listGames(req.user.id);
    const next = recommendScenario([...scenarios.values()], games);
    const list = [...scenarios.values()].map((s) => {
      const mine = games.filter((g) => g.scenario_id === s.id);
      const active = mine.find((g) => g.phase !== 'done');
      const bestOf = (list) =>
        list
          .filter((g) => g.phase === 'done' && VERDICT_RANK[g.verdict])
          .map((g) => g.verdict)
          .sort((a, b) => VERDICT_RANK[b] - VERDICT_RANK[a])[0] ?? null;
      const levelOf = (g) => (isDifficulty(g.difficulty) ? g.difficulty : DEFAULT_DIFFICULTY);
      return {
        id: s.id,
        title: s.title,
        summary: s.summary,
        progress: scenarioProgress(s, games),
        recommended: next?.id === s.id ? next.mode : null, // 다음 판 추천: 'normal' | 'cold' | null
        inProgressGameId: active ? active.id : null,
        inProgressMode: active ? active.mode ?? 'normal' : null,
        inProgressDifficulty: active ? levelOf(active) : null,
        // 첫 화면 [이어하기] 하나가 마지막에 한 판으로 가도록 (2026-12-21 사용자 결정)
        inProgressUpdatedAt: active ? active.updated_at ?? null : null,
        bestVerdict: bestOf(mine),
        bestVerdicts: Object.fromEntries(DIFFICULTIES.map((d) => [d, bestOf(mine.filter((g) => levelOf(g) === d))])),
        difficulties: stagedSummary(s, games),
      };
    });
    res.json(list);
  });

  // POST /api/games { scenarioId, difficulty, mode } — 진행 중 판이 있으면 그 판(난이도·모드 무시), 없으면 고른 난이도로 새 판.
  // 변형과 단계는 서버가 끝난 판을 보고 정한다 (요청에서 읽지 않는다). mode 'cold'는 모든 변형을 해결한 사건만.
  // difficulty가 없으면 normal (난이도를 모르는 옛 화면 호환)
  router.post('/games', async (req, res) => {
    const { scenarioId, difficulty = DEFAULT_DIFFICULTY, mode = 'normal' } = bodyOf(req);
    if (typeof scenarioId !== 'string' || !scenarios.has(scenarioId)) {
      throw badRequest('알 수 없는 시나리오입니다.');
    }
    if (!isDifficulty(difficulty)) throw badRequest('난이도는 이지·노멀·하드 중 하나를 고르세요.');
    if (!MODES.includes(mode)) throw badRequest('알 수 없는 수사 방식입니다.');
    const base = scenarios.get(scenarioId);
    const userId = req.user.id;

    let game = await db.getActiveGame(userId, scenarioId);
    let created = false;
    if (!game) {
      try {
        const games = await db.listGames(userId);
        const cold = mode === 'cold';
        if (cold && !scenarioProgress(base, games).coldUnlocked) {
          throw badRequest('이 사건의 변형을 모두 해결하면 재수사할 수 있습니다.');
        }
        const level = cold ? DEFAULT_DIFFICULTY : difficulty;
        game = await db.createGame(userId, scenarioId, {
          difficulty: level,
          variantId: pickVariant(base.variants.map((v) => v.variantId), playsOf(base, games)),
          mode,
          stage: cold ? 1 : stageFor(games, level),
        });
        created = true;
        logAfterGuest(req.body);
      } catch (err) {
        // 같은 순간 다른 요청이 먼저 만들었다 (부분 유니크 인덱스) → 그 판을 돌려준다
        if (err.code !== '23505') throw err;
        game = await db.getActiveGame(userId, scenarioId);
        if (!game) throw err;
      }
    }
    res.status(created ? 201 : 200).json(await stateOf(userId, gameScenario(base, game), game));
  });

  // GET /api/games/:id — 판 상태 (끝난 판이면 결과 포함)
  router.get('/games/:id', async (req, res) => {
    const { game, scenario } = await loadGame(req.user.id, req.params.id);
    res.json(await stateOf(req.user.id, scenario, game));
  });

  // POST /api/games/:id/questions { question } — 질문 1개
  router.post('/games/:id/questions', async (req, res) => {
    const userId = req.user.id;
    const { question } = bodyOf(req);
    if (typeof question !== 'string') throw badRequest('질문은 글자로 입력하세요.');
    const text = question.trim();
    if (text === '') throw badRequest('질문을 입력하세요.');
    if (charCount(text) > MAX_LEN) throw badRequest(`질문은 ${MAX_LEN}자까지 입력할 수 있습니다.`);

    const { game, scenario } = await loadGame(userId, req.params.id);
    if (game.phase !== 'asking' || game.turn >= scenario.maxTurns) {
      throw conflict('지금은 질문할 수 없는 단계입니다.');
    }

    const { answer, matched } = judgeQuestion(scenario, text);
    if (answer === 'irrelevant') {
      // 못 알아들은 질문은 턴을 쓰지 않고 기록에도 남기지 않는다 (R2, WU-24)
      // 키워드 보강용 기록 (WU-02 메모 P1). 질문 글만 남기고 사용자 정보는 남기지 않는다
      console.info(`[irrelevant] ${scenario.id}: ${JSON.stringify(text)}`);
      return res.json({ answer, newHint: null, state: await stateOf(userId, scenario, game) });
    }

    const fromTurn = game.turn;
    const toTurn = fromTurn + 1;
    const before = new Set(game.revealed_hints ?? []);
    const revealedHints = hintsToReveal(scenario, toTurn);

    // 현재 턴을 조건으로 올린다. 동시에 온 같은 턴 질문은 하나만 통과한다 (TECH_SPEC 6.3)
    const updated = await db.advanceTurn(userId, game.id, {
      fromTurn,
      toTurn,
      revealedHints,
      phase: toTurn >= scenario.maxTurns ? 'final' : 'asking', // 마지막(maxTurns번째) 질문 뒤 최종 추리로 (R6)
    });
    if (!updated) throw conflict('지금은 질문할 수 없는 단계입니다.');

    try {
      await db.insertQuestion(userId, game.id, { turn: toTurn, question: text, answer, matched: matched.length > 0 });
    } catch (err) {
      await db.revertTurn(userId, game.id, { fromTurn: toTurn, toTurn: fromTurn, revealedHints: [...before] }).catch(() => {});
      if (err.code === '23505') throw conflict('지금은 질문할 수 없는 단계입니다.');
      throw err;
    }

    const newHint = openHints(scenario, revealedHints.filter((no) => !before.has(no)))[0] ?? null;
    return res.json({ answer, newHint, state: await stateOf(userId, scenario, updated) });
  });

  // POST /api/games/:id/strong-hints — 강한 힌트 1개 (R13). 본문은 읽지 않는다
  router.post('/games/:id/strong-hints', async (req, res) => {
    const userId = req.user.id;
    const { game, scenario } = await loadGame(userId, req.params.id);
    if (!canUseStrongHint(scenario, game)) {
      if (game.phase !== 'asking') throw conflict('지금은 강한 힌트를 쓸 수 없는 단계입니다.');
      if (strongHintsLeft(scenario, game.strong_hints) < 1) throw conflict('강한 힌트를 모두 썼습니다.');
      throw conflict(`남은 질문이 ${scenario.strongHintCost}번보다 적어 강한 힌트를 쓸 수 없습니다.`);
    }

    const no = nextStrongHint(scenario, game.strong_hints);
    const fromTurn = game.turn;
    const toTurn = fromTurn + scenario.strongHintCost;
    const before = new Set(game.revealed_hints ?? []);
    const revealedHints = hintsToReveal(scenario, toTurn); // 강한 힌트로 넘긴 턴에도 자동 힌트는 열린다

    const updated = await db.useStrongHint(userId, game.id, {
      fromTurn,
      toTurn,
      strongHints: [...(game.strong_hints ?? []), no],
      revealedHints,
      phase: toTurn >= scenario.maxTurns ? 'final' : 'asking', // 턴이 끝나면 최종 추리로
    });
    if (!updated) throw conflict('지금은 강한 힌트를 쓸 수 없는 단계입니다.');

    const strongHint = openStrongHints(scenario, [no])[0];
    const newHints = openHints(scenario, revealedHints.filter((n) => !before.has(n)));
    res.json({ strongHint, newHints, state: await stateOf(userId, scenario, updated) });
  });

  // POST /api/games/:id/finalize — 질문을 끝내고 최종 추리 단계로
  router.post('/games/:id/finalize', async (req, res) => {
    const userId = req.user.id;
    const { game, scenario } = await loadGame(userId, req.params.id);
    if (game.phase !== 'asking') throw conflict('이미 최종 추리 단계입니다.');
    const updated = await db.finalizeGame(userId, game.id);
    if (!updated) throw conflict('이미 최종 추리 단계입니다.');
    res.json(await stateOf(userId, scenario, updated));
  });

  // POST /api/games/:id/accusation { culprit, motive, method, cover, contradiction } — 최종 추리 (한 번만)
  router.post('/games/:id/accusation', async (req, res) => {
    const userId = req.user.id;
    const body = bodyOf(req);
    const finalInput = {};
    for (const key of FINAL_ITEMS) {
      const value = body[key] ?? '';
      if (typeof value !== 'string') throw badRequest(`${FINAL_LABEL[key]}은(는) 글자로 입력하세요.`);
      const text = value.trim();
      if (charCount(text) > MAX_LEN) throw badRequest(`${FINAL_LABEL[key]}은(는) ${MAX_LEN}자까지 입력할 수 있습니다.`);
      finalInput[key] = text;
    }

    const { game, scenario } = await loadGame(userId, req.params.id);
    if (game.phase !== 'final') throw conflict('지금은 최종 추리를 제출할 수 없는 단계입니다.');

    const { items, verdict } = judgeFinal(scenario, finalInput);
    const itemResults = Object.fromEntries(Object.keys(items).map((k) => [k, items[k].met]));
    const updated = await db.finishGame(userId, game.id, { finalInput, itemResults, verdict });
    if (!updated) throw conflict('지금은 최종 추리를 제출할 수 없는 단계입니다.');
    res.json(await stateOf(userId, scenario, updated));
  });

  return router;
}
