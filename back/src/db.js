// Supabase 연결 (비밀 키, 서버 전용). 비밀 키를 쓰는 코드는 이 파일 한 곳뿐이다 (CHECKLIST S-13).
// 비밀 키는 RLS를 건너뛰므로 이 파일의 모든 games·game_questions 쿼리에 user_id 조건을 직접 붙인다.

import { createClient } from '@supabase/supabase-js';

const GAME_COLUMNS =
  'id, user_id, scenario_id, phase, turn, revealed_hints, strong_hints, difficulty, variant_id, mode, stage, final_input, item_results, verdict, created_at, finished_at';

/** DB 오류. code는 Postgres 오류 코드(예: 23505). 메시지는 응답에 넣지 않는다. */
export class DbError extends Error {
  constructor(op, error) {
    super(`DB 오류 (${op}): ${error?.code ?? ''} ${error?.message ?? ''}`.trim());
    this.name = 'DbError';
    this.code = error?.code;
  }
}

function check(op, { data, error }) {
  if (error) throw new DbError(op, error);
  return data;
}

/**
 * @param {{ supabaseUrl: string, supabaseSecretKey: string }} config
 */
export function createDb({ supabaseUrl, supabaseSecretKey }) {
  const sb = createClient(supabaseUrl, supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  return {
    /**
     * 액세스 토큰을 Supabase Auth로 확인한다. 유효하지 않으면 null.
     * @returns {Promise<{ id: string } | null>}
     */
    async getUserFromToken(token) {
      const { data, error } = await sb.auth.getUser(token);
      if (error) {
        // 4xx는 토큰 문제(없음·만료·위조), 그 밖은 서버 문제
        if (error.status && error.status >= 400 && error.status < 500) return null;
        throw new DbError('auth.getUser', error);
      }
      return data?.user?.id ? { id: data.user.id } : null;
    },

    /** 내 판 목록 (시나리오 목록 화면과 진행도 계산용) */
    async listGames(userId) {
      return check(
        'listGames',
        await sb
          .from('games')
          .select('id, scenario_id, phase, verdict, difficulty, variant_id, mode, stage, turn, revealed_hints, strong_hints, finished_at, updated_at')
          .eq('user_id', userId),
      );
    },

    /** 내 판 하나. 없거나 남의 판이면 null */
    async getGame(userId, gameId) {
      return check(
        'getGame',
        await sb.from('games').select(GAME_COLUMNS).eq('id', gameId).eq('user_id', userId).maybeSingle(),
      );
    },

    /** 시나리오의 진행 중인 판 (phase <> done). 없으면 null */
    async getActiveGame(userId, scenarioId) {
      return check(
        'getActiveGame',
        await sb
          .from('games')
          .select(GAME_COLUMNS)
          .eq('user_id', userId)
          .eq('scenario_id', scenarioId)
          .neq('phase', 'done')
          .maybeSingle(),
      );
    },

    /**
     * 새 판. 진행 중 판이 이미 있으면 DbError(code 23505)
     * @param {{ difficulty: string, variantId: string, mode: 'normal'|'cold', stage: number }} opts
     */
    async createGame(userId, scenarioId, { difficulty, variantId, mode, stage }) {
      return check(
        'createGame',
        await sb
          .from('games')
          .insert({ user_id: userId, scenario_id: scenarioId, difficulty, variant_id: variantId, mode, stage })
          .select(GAME_COLUMNS)
          .single(),
      );
    },

    /** 판의 질문 기록 (턴 순서) */
    async listQuestions(userId, gameId) {
      return check(
        'listQuestions',
        await sb
          .from('game_questions')
          .select('turn, question, answer')
          .eq('game_id', gameId)
          .eq('user_id', userId)
          .order('turn', { ascending: true }),
      );
    },

    /**
     * 현재 턴을 조건으로 턴을 올린다 (TECH_SPEC 6.3). 조건이 안 맞으면(동시 요청·단계 변경) null.
     * @param {{ fromTurn: number, toTurn: number, revealedHints: number[], phase: 'asking'|'final' }} next
     */
    async advanceTurn(userId, gameId, { fromTurn, toTurn, revealedHints, phase }) {
      const rows = check(
        'advanceTurn',
        await sb
          .from('games')
          .update({ turn: toTurn, revealed_hints: revealedHints, phase })
          .eq('id', gameId)
          .eq('user_id', userId)
          .eq('phase', 'asking')
          .eq('turn', fromTurn)
          .select(GAME_COLUMNS),
      );
      return rows[0] ?? null;
    },

    /**
     * 강한 힌트 1개: 현재 턴을 조건으로 턴을 cost만큼 올리고 강한 힌트·자동 힌트를 함께 저장한다 (한 UPDATE).
     * 질문·다른 강한 힌트와 동시에 와도 turn 조건 때문에 하나만 통과한다. 조건이 안 맞으면 null.
     * @param {{ fromTurn: number, toTurn: number, strongHints: number[], revealedHints: number[], phase: 'asking'|'final' }} next
     */
    async useStrongHint(userId, gameId, { fromTurn, toTurn, strongHints, revealedHints, phase }) {
      const rows = check(
        'useStrongHint',
        await sb
          .from('games')
          .update({ turn: toTurn, strong_hints: strongHints, revealed_hints: revealedHints, phase })
          .eq('id', gameId)
          .eq('user_id', userId)
          .eq('phase', 'asking')
          .eq('turn', fromTurn)
          .select(GAME_COLUMNS),
      );
      return rows[0] ?? null;
    },

    /** advanceTurn 뒤 질문 저장이 실패했을 때 턴을 되돌린다 (그 사이 바뀌었으면 건드리지 않음) */
    async revertTurn(userId, gameId, { fromTurn, toTurn, revealedHints }) {
      check(
        'revertTurn',
        await sb
          .from('games')
          .update({ turn: toTurn, revealed_hints: revealedHints, phase: 'asking' })
          .eq('id', gameId)
          .eq('user_id', userId)
          .eq('turn', fromTurn)
          .neq('phase', 'done'),
      );
    },

    /** 질문 기록 저장. (game_id, turn)이 이미 있으면 DbError(code 23505) */
    async insertQuestion(userId, gameId, { turn, question, answer, matched }) {
      check(
        'insertQuestion',
        await sb.from('game_questions').insert({ game_id: gameId, user_id: userId, turn, question, answer, matched }),
      );
    },

    /** asking → final. 조건이 안 맞으면 null */
    async finalizeGame(userId, gameId) {
      const rows = check(
        'finalizeGame',
        await sb
          .from('games')
          .update({ phase: 'final' })
          .eq('id', gameId)
          .eq('user_id', userId)
          .eq('phase', 'asking')
          .select(GAME_COLUMNS),
      );
      return rows[0] ?? null;
    },

    /** final → done. phase와 verdict를 한 UPDATE에서 함께 쓴다 (DB 검사 제약). 조건이 안 맞으면 null */
    async finishGame(userId, gameId, { finalInput, itemResults, verdict }) {
      const rows = check(
        'finishGame',
        await sb
          .from('games')
          .update({
            phase: 'done',
            final_input: finalInput,
            item_results: itemResults,
            verdict,
            finished_at: new Date().toISOString(),
          })
          .eq('id', gameId)
          .eq('user_id', userId)
          .eq('phase', 'final')
          .select(GAME_COLUMNS),
      );
      return rows[0] ?? null;
    },
  };
}
