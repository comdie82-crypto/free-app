// Express 시작과 보안 미들웨어 (TECH_SPEC 7장, 10장).
// 실행: node back/src/server.js (back/.env 또는 환경 변수 필요)
// 시작할 때 시나리오를 모두 검사하고, 하나라도 틀리거나 환경 변수가 없으면 서버를 띄우지 않는다.

import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';

import { readConfig, loadEnvFile } from './config.js';
import { createDb } from './db.js';
import { requireAuth } from './auth.js';
import { loadAllScenarios } from './scenarios.js';
import { gamesRouter } from './routes/games.js';
import { createGuestStore, guestRouter, TRIAL } from './guest.js';
import { notFoundHandler, errorHandler } from './routes/errors.js';

/**
 * @param {{ allowedOrigins: string[], scenarios: Map<string, object>, db: object }} deps
 */
export function createApp({ allowedOrigins, scenarios, db, guests = createGuestStore() }) {
  if (!scenarios.get(TRIAL.scenarioId)?.variants.some((v) => v.variantId === TRIAL.variantId)) {
    throw new Error(`맛보기 사건이 없습니다: ${TRIAL.scenarioId} ${TRIAL.variantId}`);
  }
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1); // Render 프록시 뒤 (HTTPS 판단용)

  // 보안 헤더: CSP, nosniff, HSTS, frame-ancestors 등. API는 JSON만 내보내므로 CSP를 가장 좁게 둔다.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] },
      },
      crossOriginResourcePolicy: { policy: 'same-site' },
      frameguard: { action: 'deny' },
    }),
  );

  // CORS: 허용 목록에 있는 출처에만 Access-Control-Allow-Origin을 준다 (* 금지)
  const allowed = new Set(allowedOrigins);
  app.use(
    cors({
      origin: (origin, cb) => cb(null, Boolean(origin) && allowed.has(origin)),
      methods: ['GET', 'POST'],
      allowedHeaders: ['Authorization', 'Content-Type'],
      maxAge: 600,
    }),
  );

  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  // 맛보기 (로그인 없이 한 판). 손님 표가 없는 요청은 그대로 아래 로그인 확인으로 간다
  app.use('/api', guestRouter({ store: guests, games: gamesRouter({ scenarios, db: guests }) }));
  app.use('/api', requireAuth(db), gamesRouter({ scenarios, db }));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

function main() {
  loadEnvFile();
  const config = readConfig();
  const scenarios = loadAllScenarios();
  const db = createDb(config);
  const app = createApp({ allowedOrigins: config.allowedOrigins, scenarios, db });
  const server = app.listen(config.port, () => {
    console.log(`그림 추리 게임 백엔드: http://localhost:${config.port} (시나리오 ${scenarios.size}개)`);
  });
  const stop = () => server.close(() => process.exit(0));
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

const isMain =
  Boolean(process.argv[1]) &&
  resolve(fileURLToPath(import.meta.url)).toLowerCase() === resolve(process.argv[1]).toLowerCase();
if (isMain) {
  try {
    main();
  } catch (err) {
    console.error(`서버를 시작하지 않았습니다: ${err.message}`);
    process.exit(1);
  }
}
