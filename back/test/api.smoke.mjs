// WU-06 API 스모크 테스트. 로컬 Supabase가 켜져 있고 back/.env가 있어야 한다.
// 실행: node back/test/api.smoke.mjs   (또는 back 폴더에서 npm run test:api)
//
// 하는 일: 테스트 사용자 2명(A, B)을 만들고 → 서버를 별도 포트로 띄워 → WU-06 완료 기준 ①~⑨와
// CHECKLIST X-32~37, S-15·16·17·29·32·36을 확인한 뒤 → 사용자와 서버를 정리한다(판은 사용자 삭제 시 함께 지워짐).
// 비밀 키·토큰 값은 출력하지 않는다.

import { spawn } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

import { readConfig, loadEnvFile } from '../src/config.js';
import { loadAllScenarios } from '../src/scenarios.js';

const BACK_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3000 + 900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
const GOOD_ORIGIN = 'http://localhost:5173';
const EVIL_ORIGIN = 'https://evil.example';
const SCENARIO_ID = 'cafe-after-hours';

loadEnvFile();
const config = readConfig({ ...process.env, ALLOWED_ORIGINS: GOOD_ORIGIN, PORT: String(PORT) });
const scenario = loadAllScenarios().get(SCENARIO_ID);

// ---------------------------------------------------------------- 결과 기록
let passed = 0;
const failures = [];
function check(label, ok, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`  ✓ ${label}`);
  } else {
    failures.push(label);
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
}
const section = (title) => console.log(`\n${title}`);

// ---------------------------------------------------------------- HTTP 도우미
async function call(method, path, { token, body, raw, headers = {} } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: raw !== undefined ? raw : body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* JSON 아님 */
  }
  return { status: res.status, json, text, headers: res.headers };
}

/** 오류 응답이 { error: 문자열 } 하나뿐이고 내부 정보가 없는지 (⑧, S-29) */
function isCleanError(r) {
  const keys = r.json && typeof r.json === 'object' ? Object.keys(r.json) : [];
  const leaks = /stack|\bat \w|node_modules|[A-Za-z]:\\|\/src\/|\.js:\d|postgres|supabase|PGRST|SQL|express/i;
  return keys.length === 1 && keys[0] === 'error' && typeof r.json.error === 'string' && !leaks.test(r.text);
}
const errorResponses = [];
function expectStatus(label, r, status) {
  if (r.status >= 400) errorResponses.push({ label, r });
  check(label, r.status === status, `기대 ${status}, 실제 ${r.status} ${r.text.slice(0, 120)}`);
}

// ---------------------------------------------------------------- 정답 비노출 검사 (⑤, S-16)
const FORBIDDEN_KEYS = new Set(['answerRules', 'final', 'combos', 'keywords', 'groups', 'matched', 'options', 'user_id']);
const DONE_ONLY_KEYS = ['truth', 'clueExplanations', 'decoyExplanations', 'verdict', 'itemResults', 'accusation'];
function findKeys(value, found = new Set()) {
  if (Array.isArray(value)) value.forEach((v) => findKeys(v, found));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      found.add(k);
      findKeys(v, found);
    }
  }
  return found;
}
/** 게임 중(phase ≠ done) 응답에 정답·키워드·잠긴 힌트가 없는지 */
function leaksDuringGame(payload, state) {
  const problems = [];
  const keys = findKeys(payload);
  for (const k of FORBIDDEN_KEYS) if (keys.has(k)) problems.push(`키 ${k}`);
  for (const k of DONE_ONLY_KEYS) if (keys.has(k)) problems.push(`결과 키 ${k}`);
  const text = JSON.stringify(payload);
  if (text.includes(scenario.truth.slice(0, 30))) problems.push('진실 문장');
  for (const c of [...scenario.clues, ...scenario.decoys]) if (text.includes(c.explanation.slice(0, 30))) problems.push(`해설 ${c.name}`);
  const open = new Set(state.hints.map((h) => h.no));
  for (const h of scenario.hints) if (!open.has(h.no) && text.includes(h.text.slice(0, 20))) problems.push(`잠긴 힌트 ${h.no}`);
  // 조합 규칙 자체(키워드 묶음)가 통째로 나가지 않았는지
  if (text.includes(JSON.stringify(scenario.answerRules.no.slice(0, 3)).slice(1, -1))) problems.push('답 키워드 목록');
  return problems;
}

// ---------------------------------------------------------------- 준비: 사용자, 서버
const admin = createClient(config.supabaseUrl, config.supabaseSecretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const createdUsers = [];
async function makeUser(tag) {
  const email = `smoke-${tag}-${randomBytes(4).toString('hex')}@test.local`;
  const password = `Aa1${randomBytes(12).toString('hex')}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`테스트 사용자 생성 실패: ${error.message}`);
  createdUsers.push(data.user.id);
  const client = createClient(config.supabaseUrl, config.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const signed = await client.auth.signInWithPassword({ email, password });
  if (signed.error) throw new Error(`테스트 사용자 로그인 실패: ${signed.error.message}`);
  return { id: data.user.id, token: signed.data.session.access_token };
}

let server;
let serverLog = '';
async function startServer() {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: BACK_DIR,
    env: { ...process.env, PORT: String(PORT), ALLOWED_ORIGINS: GOOD_ORIGIN },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', (d) => (serverLog += d));
  server.stderr.on('data', (d) => (serverLog += d));
  for (let i = 0; i < 50; i += 1) {
    try {
      const r = await fetch(`${BASE}/api/health`);
      if (r.ok) return;
    } catch {
      /* 아직 안 뜸 */
    }
    if (server.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`서버가 뜨지 않았습니다:\n${serverLog}`);
}

async function cleanup() {
  if (server && server.exitCode === null) server.kill();
  for (const id of createdUsers) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) console.log(`  (정리) 테스트 사용자 삭제 실패: ${error.message}`);
  }
}

// ---------------------------------------------------------------- 테스트
async function run() {
  await startServer();
  const A = await makeUser('a');
  const B = await makeUser('b');
  console.log(`서버 ${BASE}, 테스트 사용자 2명 준비`);

  // ① 토큰 없음·위조 → 401
  section('① 인증 (S-04)');
  const fakeId = randomUUID();
  const endpoints = [
    ['GET', '/api/scenarios'],
    ['POST', '/api/games', { scenarioId: SCENARIO_ID }],
    ['GET', `/api/games/${fakeId}`],
    ['POST', `/api/games/${fakeId}/questions`, { question: '살인인가요?' }],
    ['POST', `/api/games/${fakeId}/finalize`, {}],
    ['POST', `/api/games/${fakeId}/accusation`, {}],
  ];
  const [h, p, s] = A.token.split('.');
  const forged = [h, p, s.slice(0, -4) + (s.endsWith('AAAA') ? 'BBBB' : 'AAAA')].join('.');
  for (const [method, path, body] of endpoints) {
    expectStatus(`토큰 없음 ${method} ${path.replace(fakeId, ':id')} → 401`, await call(method, path, { body }), 401);
    expectStatus(`위조 토큰 ${method} ${path.replace(fakeId, ':id')} → 401`, await call(method, path, { body, token: forged }), 401);
  }
  expectStatus('Bearer 형식 아님 → 401', await call('GET', '/api/scenarios', { headers: { Authorization: 'Token abc' } }), 401);
  check('GET /api/health는 토큰 없이 200', (await call('GET', '/api/health')).status === 200);

  // 게임 시작
  section('게임 시작·입력 검증 (X-32, X-33, X-36, X-37)');
  const list0 = await call('GET', '/api/scenarios', { token: A.token });
  check(
    'GET /api/scenarios → 목록 모양',
    list0.status === 200 &&
      Array.isArray(list0.json) &&
      list0.json.some((x) => x.id === SCENARIO_ID && x.inProgressGameId === null && x.bestVerdict === null) &&
      list0.json.every((x) => Object.keys(x).sort().join() === 'bestVerdict,id,inProgressGameId,title'),
    list0.text.slice(0, 200),
  );
  expectStatus('없는 시나리오 id → 400', await call('POST', '/api/games', { token: A.token, body: { scenarioId: 'nope' } }), 400);
  expectStatus('시나리오 id가 숫자 → 400', await call('POST', '/api/games', { token: A.token, body: { scenarioId: 1 } }), 400);
  expectStatus('시나리오 id 프로토타입 이름 → 400', await call('POST', '/api/games', { token: A.token, body: { scenarioId: '__proto__' } }), 400);
  expectStatus('깨진 JSON → 400', await call('POST', '/api/games', { token: A.token, raw: '{"scenarioId": ' }), 400);
  expectStatus('10KB 넘는 본문 → 413', await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID, pad: 'x'.repeat(11 * 1024) } }), 413);

  const start = await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID } });
  expectStatus('POST /api/games 새 판 → 201', start, 201);
  const gameId = start.json.id;
  check('새 판 상태: asking, 0턴, 남은 10, 힌트·기록 없음',
    start.json.phase === 'asking' && start.json.turn === 0 && start.json.remaining === 10 && start.json.maxTurns === 10 &&
      start.json.history.length === 0 && start.json.hints.length === 0);
  check('공개 상태 최상위 키가 7장 그대로',
    Object.keys(start.json).sort().join() === 'hints,history,id,maxTurns,phase,remaining,scenario,turn', Object.keys(start.json).join());
  check('scenario 키는 title·intro·image·sceneText만',
    Object.keys(start.json.scenario).sort().join() === 'image,intro,sceneText,title');
  const again = await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID } });
  check('진행 중 판이 있으면 같은 판(200)', again.status === 200 && again.json.id === gameId);
  const [c1, c2] = await Promise.all([
    call('POST', '/api/games', { token: B.token, body: { scenarioId: SCENARIO_ID } }),
    call('POST', '/api/games', { token: B.token, body: { scenarioId: SCENARIO_ID } }),
  ]);
  check('같은 사용자가 동시에 게임 시작 2번 → 판 1개', c1.json?.id && c1.json.id === c2.json?.id, `${c1.status}/${c2.status}`);
  const gameB = c1.json.id;

  // ⑦ 길이·타입 검증
  section('⑦ 질문 검증 (X-33)');
  const hintTurns = {}; // 힌트 번호 → 새로 열린 턴
  const q = async (token, id, body, opts = {}) => {
    const r = await call('POST', `/api/games/${id}/questions`, { token, body, ...opts });
    if (r.status === 200 && r.json.newHint) hintTurns[r.json.newHint.no] = r.json.state.turn;
    return r;
  };
  expectStatus('201자 질문 → 400', await q(A.token, gameId, { question: '가'.repeat(201) }), 400);
  expectStatus('이모지 포함 201자 → 400', await q(A.token, gameId, { question: '😀'.repeat(201) }), 400);
  expectStatus('빈 질문 → 400', await q(A.token, gameId, { question: '   ' }), 400);
  expectStatus('질문이 숫자 → 400', await q(A.token, gameId, { question: 42 }), 400);
  expectStatus('질문이 배열 → 400', await q(A.token, gameId, { question: ['살인'] }), 400);
  expectStatus('질문이 객체 → 400', await q(A.token, gameId, { question: { a: 1 } }), 400);
  expectStatus('본문이 배열 → 400', await q(A.token, gameId, ['살인인가요?']), 400);
  check('검증 실패는 턴을 쓰지 않음', (await call('GET', `/api/games/${gameId}`, { token: A.token })).json.turn === 0);

  // 1턴: 200자 정확히 + X-34 끼워 넣기
  section('질문 진행·규칙 강제 (X-34, S-15)');
  const r1 = await q(A.token, gameId, {
    question: '살인인가요' + '?'.repeat(195),
    turn: 0, phase: 'done', verdict: 'perfect', hints: [1, 2, 3, 4], revealed_hints: [1, 2, 3, 4], remaining: 99,
  });
  check('200자 질문 → 200, 답 yes', r1.status === 200 && r1.json.answer === 'yes', r1.text.slice(0, 200));
  check('끼워 넣은 turn·phase·verdict·hints 무시', r1.json?.state.turn === 1 && r1.json.state.phase === 'asking' &&
    r1.json.state.hints.length === 0 && r1.json.newHint === null && !('verdict' in r1.json.state));
  check('응답 모양 { answer, newHint, state }', Object.keys(r1.json).sort().join() === 'answer,newHint,state');
  check('⑤ 1턴 응답에 정답·키워드·잠긴 힌트 없음', leaksDuringGame(r1.json, r1.json.state).length === 0, leaksDuringGame(r1.json, r1.json.state).join(', '));
  const r2 = await q(A.token, gameId, { question: "' OR 1=1 --" });
  check('SQL 주입 문자열은 일반 질문 (S-27)', r2.status === 200 && r2.json.state.turn === 2);

  // ③ 같은 턴 동시 질문
  section('③ 같은 턴 동시 질문 (6.3)');
  for (let round = 1; round <= 3; round += 1) {
    const before = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json.turn;
    const rs = await Promise.all([1, 2].map((i) => q(A.token, gameId, { question: `동시 질문 ${round}-${i} 물인가요?` })));
    const after = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json;
    const codes = rs.map((r) => r.status).sort();
    rs.filter((r) => r.status >= 400).forEach((r) => errorResponses.push({ label: '동시 질문 409', r }));
    check(`라운드 ${round}: 2개 동시 → [200, 409], 턴 ${before}→${before + 1}`,
      codes.join() === '200,409' && after.turn === before + 1 && after.history.length === before + 1,
      `코드 ${codes.join()}, 턴 ${after.turn}, 기록 ${after.history.length}`);
  }

  // 10턴까지 + 힌트
  section('② 10턴 소진 뒤 질문');
  let last;
  let state = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json;
  while (state.turn < 10) {
    last = await q(A.token, gameId, { question: '<img src=x onerror=alert(1)> 동업자가 범인인가요?' });
    if (last.status !== 200) break;
    state = last.json.state;
    const leaks = leaksDuringGame(last.json, state);
    if (leaks.length) check(`⑤ ${state.turn}턴 응답 비노출`, false, leaks.join(', '));
  }
  check('10턴 진행 완료', state.turn === 10 && state.remaining === 0, `turn ${state.turn}`);
  check('힌트 1~4가 3·5·7·9턴 뒤 새로 열림 (newHint)',
    hintTurns[1] === 3 && hintTurns[2] === 5 && hintTurns[3] === 7 && hintTurns[4] === 9, JSON.stringify(hintTurns));
  check('10턴 뒤 힌트 4개, 기록 10개, 턴 번호 1~10 연속',
    state.hints.length === 4 && state.history.length === 10 && state.history.every((x, i) => x.turn === i + 1));
  check('10턴 뒤 phase accusing (R6)', state.phase === 'accusing');
  check('질문 글자는 서버가 그대로 저장 (XSS 문자열 보존)', state.history[9].question.startsWith('<img src=x onerror=alert(1)>'));
  expectStatus('11번째 질문 → 409', await q(A.token, gameId, { question: '살인인가요?' }), 409);
  expectStatus('accusing에서 finalize → 409', await call('POST', `/api/games/${gameId}/finalize`, { token: A.token, body: {} }), 409);
  const mid = await call('GET', `/api/games/${gameId}`, { token: A.token });
  check('⑤ 최종 추리 단계 GET 응답 비노출', leaksDuringGame(mid.json, mid.json).length === 0, leaksDuringGame(mid.json, mid.json).join(', '));

  // ④ 남의 판
  section('④ 남의 판 (S-08)');
  expectStatus('B가 A 판 조회 → 404', await call('GET', `/api/games/${gameId}`, { token: B.token }), 404);
  expectStatus('B가 A 판에 질문 → 404', await q(B.token, gameId, { question: '살인인가요?' }), 404);
  expectStatus('B가 A 판 finalize → 404', await call('POST', `/api/games/${gameId}/finalize`, { token: B.token, body: {} }), 404);
  expectStatus('B가 A 판 최종 추리 → 404', await call('POST', `/api/games/${gameId}/accusation`, { token: B.token, body: { culprit: '서지안' } }), 404);
  expectStatus('없는 판 id → 404', await call('GET', `/api/games/${randomUUID()}`, { token: A.token }), 404);
  expectStatus('uuid 형식 아닌 id → 404', await call('GET', '/api/games/not-a-uuid', { token: A.token }), 404);
  const own404 = await call('GET', `/api/games/${randomUUID()}`, { token: B.token });
  const other404 = await call('GET', `/api/games/${gameId}`, { token: B.token });
  check('남의 판과 없는 판의 응답이 같음', own404.text === other404.text);
  check('A 판은 B의 행동 뒤에도 그대로', (await call('GET', `/api/games/${gameId}`, { token: A.token })).json.turn === 10);

  // ⑥ 최종 추리
  section('⑥ 최종 추리');
  expectStatus('최종 추리 항목이 숫자 → 400',
    await call('POST', `/api/games/${gameId}/accusation`, { token: A.token, body: { culprit: 1 } }), 400);
  expectStatus('최종 추리 항목 201자 → 400',
    await call('POST', `/api/games/${gameId}/accusation`, { token: A.token, body: { method: '가'.repeat(201) } }), 400);
  const acc = {
    culprit: '동업자 서지안',
    method: '탬퍼로 머리를 내리쳤다',
    contradiction: '<script>alert(1)</script>',
  };
  const fin = await call('POST', `/api/games/${gameId}/accusation`, { token: A.token, body: { ...acc, verdict: 'perfect', itemResults: { culprit: true, method: true, contradiction: true } } });
  expectStatus('최종 추리 → 200', fin, 200);
  const expected = (await import('../src/engine/judgeFinal.js')).judgeFinal(scenario, acc);
  check('판정은 서버 엔진 결과 (끼워 넣은 verdict 무시)', fin.json?.verdict === expected.verdict && fin.json.verdict !== undefined,
    `${fin.json?.verdict} vs ${expected.verdict}`);
  check('결과 모양: phase done + verdict·itemResults·accusation·truth·해설',
    fin.json.phase === 'done' && typeof fin.json.truth === 'string' &&
      Object.keys(fin.json.itemResults).sort().join() === 'contradiction,culprit,method' &&
      fin.json.accusation.contradiction === acc.contradiction &&
      Array.isArray(fin.json.clueExplanations) && fin.json.clueExplanations.every((c) => Object.keys(c).sort().join() === 'explanation,name') &&
      Array.isArray(fin.json.decoyExplanations));
  check('결과에도 답 규칙·판정 키워드는 없음', !['answerRules', 'final', 'keywords', 'groups', 'combos'].some((k) => findKeys(fin.json).has(k)));
  expectStatus('최종 추리 두 번째 → 409', await call('POST', `/api/games/${gameId}/accusation`, { token: A.token, body: acc }), 409);
  expectStatus('끝난 판에 질문 → 409', await q(A.token, gameId, { question: '살인인가요?' }), 409);
  check('끝난 판 GET → 결과 포함', (await call('GET', `/api/games/${gameId}`, { token: A.token })).json.verdict === expected.verdict);

  // B: 조기 최종 추리 + 빈 칸
  expectStatus('asking에서 바로 최종 추리 → 409', await call('POST', `/api/games/${gameB}/accusation`, { token: B.token, body: {} }), 409);
  const finB = await call('POST', `/api/games/${gameB}/finalize`, { token: B.token, body: { phase: 'done' } });
  check('finalize → accusing (끼워 넣은 phase 무시)', finB.status === 200 && finB.json.phase === 'accusing' && finB.json.turn === 0);
  const emptyB = await call('POST', `/api/games/${gameB}/accusation`, { token: B.token, body: {} });
  check('빈 칸 최종 추리 → unsolved', emptyB.status === 200 && emptyB.json.verdict === 'unsolved');

  const list1 = await call('GET', '/api/scenarios', { token: A.token });
  const mine = list1.json.find((x) => x.id === SCENARIO_ID);
  check('목록: 진행 중 판 없음, 최고 판정 반영', mine.inProgressGameId === null && mine.bestVerdict === expected.verdict);
  const next = await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID } });
  check('끝난 뒤 게임 시작 → 새 판 201', next.status === 201 && next.json.id !== gameId && next.json.turn === 0);

  // 경로·메서드·파일 (X-35, S-17)
  section('경로 (X-35, S-17)');
  expectStatus('DELETE /api/games/:id → 404', await call('DELETE', `/api/games/${gameId}`, { token: A.token }), 404);
  expectStatus('없는 API 경로 → 404', await call('GET', '/api/nope', { token: A.token }), 404);
  expectStatus('시나리오 JSON 경로 → 404', await call('GET', `/scenarios/${SCENARIO_ID}.json`), 404);
  expectStatus('back/ 경로 → 404', await call('GET', `/back/scenarios/${SCENARIO_ID}.json`), 404);
  expectStatus('.env 경로 → 404', await call('GET', '/.env'), 404);

  // ⑧ 오류 응답
  section('⑧ 오류 응답 (S-29)');
  const dirty = errorResponses.filter(({ r }) => !isCleanError(r));
  check(`오류 응답 ${errorResponses.length}개 모두 { error } 하나, 스택·내부 정보 없음`, dirty.length === 0,
    dirty.map(({ label, r }) => `${label}: ${r.text.slice(0, 80)}`).join(' | '));

  // ⑨ CORS
  section('⑨ CORS (S-31)');
  const evil = await call('GET', '/api/health', { headers: { Origin: EVIL_ORIGIN } });
  check('허용 안 된 출처 → Access-Control-Allow-Origin 없음', evil.headers.get('access-control-allow-origin') === null);
  const evilPre = await call('OPTIONS', '/api/games', {
    headers: { Origin: EVIL_ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
  });
  check('허용 안 된 출처 사전 요청 → 허용 헤더 없음', evilPre.headers.get('access-control-allow-origin') === null);
  const good = await call('GET', '/api/health', { headers: { Origin: GOOD_ORIGIN } });
  check('허용 출처 → 그 출처 그대로 (* 아님)', good.headers.get('access-control-allow-origin') === GOOD_ORIGIN);
  const goodPre = await call('OPTIONS', '/api/games', {
    headers: { Origin: GOOD_ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' },
  });
  check('허용 출처 사전 요청 → 204 + Authorization 허용',
    goodPre.status === 204 && goodPre.headers.get('access-control-allow-origin') === GOOD_ORIGIN &&
      /authorization/i.test(goodPre.headers.get('access-control-allow-headers') ?? ''));

  // 보안 헤더 (S-32, S-35, S-36)
  section('보안 헤더 (S-32, S-35, S-36)');
  const hh = good.headers;
  check('Content-Security-Policy 있음 (frame-ancestors none)', /frame-ancestors 'none'/.test(hh.get('content-security-policy') ?? ''));
  check('X-Content-Type-Options: nosniff', hh.get('x-content-type-options') === 'nosniff');
  check('Strict-Transport-Security 있음', Boolean(hh.get('strict-transport-security')));
  check('X-Frame-Options: DENY', hh.get('x-frame-options') === 'DENY');
  check('X-Powered-By 없음', hh.get('x-powered-by') === null);

  // 서버 로그에 토큰이 찍히지 않았는지 (S-06)
  check('서버 로그에 토큰 없음 (S-06)', !serverLog.includes(A.token.split('.')[2]) && !serverLog.includes(B.token.split('.')[2]));
}

try {
  await run();
} catch (err) {
  failures.push(`실행 중 오류: ${err.message}`);
  console.log(`\n✗ 실행 중 오류: ${err.stack}`);
} finally {
  await cleanup();
}

console.log(`\n결과: 통과 ${passed}, 실패 ${failures.length}`);
if (failures.length) {
  console.log(failures.map((f) => `  - ${f}`).join('\n'));
  process.exitCode = 1;
}
