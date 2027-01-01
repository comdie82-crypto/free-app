// 내 컴퓨터에서만 쓰는 미리보기: 진짜 사건과 진짜 엔진으로 로그인·Supabase 없이 한 판을 해 본다.
// 기록은 메모리에만 있고 끄면 사라진다. 배포에는 쓰지 않는다. 127.0.0.1에서만 열린다.
// 실행: cd back && npm run preview → http://localhost:5180/play
//   /play                        아무 사건이나 무작위로 시작
//   /play?case=<사건>&v=<변형>&d=<easy|normal|hard>   그 사건을 바로 시작
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';

import { createApp } from '../src/server.js';
import { loadAllScenarios } from '../src/scenarios.js';
import { memoryDb } from './memory-db.mjs';

const PORT = Number(process.env.PREVIEW_PORT) || 5180;
const FRONT = fileURLToPath(new URL('../../front/', import.meta.url));
const GUEST = process.env.PREVIEW_GUEST === '1'; // 로그인 안 한 상태로 보기: 맛보기 화면 확인용 (/login.html)
const USER = 'preview.preview.preview'; // 메모리 DB는 토큰을 사용자 id로 쓴다
const scenarios = loadAllScenarios();
const db = memoryDb();
const js = (res, text) => res.type('text/javascript').set('Cache-Control', 'no-store').send(text);

const app = express();
app.get('/play', async (req, res) => {
  const ids = [...scenarios.keys()];
  const s = scenarios.get(req.query.case ?? ids[Math.floor(Math.random() * ids.length)]);
  const v = s && (req.query.v ? s.variants.find((x) => x.variantId === req.query.v) : s.variants[Math.floor(Math.random() * s.variants.length)]);
  if (!v) return res.status(404).type('text').send('그런 사건이나 변형이 없습니다.');
  const difficulty = ['easy', 'normal', 'hard'].includes(req.query.d) ? req.query.d : 'normal';
  const game = await db.createGame(USER, s.id, { difficulty, variantId: v.variantId, mode: 'normal', stage: 1 });
  return res.redirect(`/game.html?id=${game.id}&mock=0`);
});
// 화면 코드는 그대로 쓰고, 서버 주소와 로그인만 미리보기용으로 바꿔 준다
app.get('/js/config.js', (_req, res) => js(res, readFileSync(`${FRONT}js/config.js`, 'utf8').replace(/API_BASE_URL: '[^']*'/, "API_BASE_URL: ''")));
app.get('/js/auth.js', (_req, res) => js(res, readFileSync(`${FRONT}js/auth.js`, 'utf8')
  .replace(/export async function getSession\(\) \{/, `export async function getSession() {\n  return ${GUEST ? 'null' : `{ user: { email: '미리보기' }, access_token: '${USER}' }`};`)));
app.use(express.static(FRONT, { etag: false, setHeaders: (res) => res.set('Cache-Control', 'no-store') }));
app.use(createApp({ allowedOrigins: [`http://localhost:${PORT}`, `http://127.0.0.1:${PORT}`], scenarios, db }));
app.listen(PORT, '127.0.0.1', () => console.log(`미리보기: http://localhost:${PORT}/play`));
