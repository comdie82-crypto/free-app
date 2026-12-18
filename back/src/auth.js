// 토큰 검증 미들웨어 (TECH_SPEC 10장 SEC-03). /api/health를 뺀 모든 /api/*에 건다.
// Authorization: Bearer <Supabase 액세스 토큰> → req.user = { id }
// 토큰 값은 로그·응답에 남기지 않는다.

import { HttpError } from './routes/errors.js';

const BEARER = /^Bearer ([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/;

/** @param {{ getUserFromToken(token: string): Promise<{ id: string } | null> }} db */
export function requireAuth(db) {
  return async function auth(req, _res, next) {
    const m = BEARER.exec(req.get('authorization') ?? '');
    if (!m) return next(new HttpError(401, '로그인이 필요합니다.'));
    const user = await db.getUserFromToken(m[1]);
    if (!user) return next(new HttpError(401, '로그인이 필요합니다.'));
    req.user = user;
    next();
  };
}
