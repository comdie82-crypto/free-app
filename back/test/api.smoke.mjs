// WU-06 API 스모크 테스트 (WU-11: 질문 20번, 힌트 5·10·14·17턴, 강한 힌트 추가. WU-13: 난이도). 로컬 Supabase가 켜져 있고 back/.env가 있어야 한다.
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
import { levelScenario } from '../src/engine/difficulty.js';

const BACK_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3000 + 900 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
const GOOD_ORIGIN = 'http://localhost:5173';
const EVIL_ORIGIN = 'https://evil.example';
const SCENARIO_ID = 'cafe-after-hours';

loadEnvFile();
const config = readConfig({ ...process.env, ALLOWED_ORIGINS: GOOD_ORIGIN, PORT: String(PORT) });
const scenario = loadAllScenarios().get(SCENARIO_ID);
const HARD_IDS = levelScenario(scenario, 'hard').closeups.map((c) => c.id);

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
async function rawCall(method, path, { token, body, raw, headers = {} } = {}) {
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

/** WU-17: 이 스크립트는 첫 변형(base)·1단계의 내용을 확인한다 → 새 판을 만들면 DB에서 고정하고 상태를 다시 읽는다 */
async function call(method, path, opts = {}) {
  const res = await rawCall(method, path, opts);
  if (method !== 'POST' || path !== '/api/games' || res.status !== 201) return res;
  const { error } = await admin.from('games').update({ variant_id: 'base', stage: 1 }).eq('id', res.json.id);
  if (error) throw new Error(`첫 변형 고정 실패: ${error.message}`);
  return { ...(await rawCall('GET', `/api/games/${res.json.id}`, { token: opts.token })), status: 201 };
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
const FORBIDDEN_KEYS = new Set(['answerRules', 'final', 'combos', 'keywords', 'groups', 'matched', 'options', 'user_id', 'kind', 'strong_hints']);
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
  const openStrong = new Set((state.strongHints ?? []).map((h) => h.no));
  for (const h of scenario.strongHints) {
    if (!openStrong.has(h.no) && text.includes(h.text.slice(0, 20))) problems.push(`잠긴 강한 힌트 ${h.no}`);
  }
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
    ['POST', `/api/games/${fakeId}/strong-hints`, {}],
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
      list0.json.every((x) => Object.keys(x).sort().join() ===
        'bestVerdict,bestVerdicts,difficulties,id,inProgressDifficulty,inProgressGameId,inProgressMode,inProgressUpdatedAt,progress,recommended,summary,title'),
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
  check('새 판 상태: asking, 0턴, 남은 20, 힌트·기록 없음',
    start.json.phase === 'asking' && start.json.turn === 0 && start.json.remaining === 20 && start.json.maxTurns === 20 &&
      start.json.history.length === 0 && start.json.hints.length === 0);
  check('새 판 강한 힌트: 열린 것 없음, 남은 2개, 1개당 2번',
    Array.isArray(start.json.strongHints) && start.json.strongHints.length === 0 &&
      start.json.strongHintsLeft === 2 && start.json.strongHintCost === 2);
  check('공개 상태 최상위 키가 7장 그대로',
    Object.keys(start.json).sort().join() ===
      'difficulty,finalQuestions,hintTurns,hints,hintsTotal,history,id,maxTurns,mode,phase,remaining,scenario,stage,strongHintCost,strongHints,strongHintsLeft,turn',
    Object.keys(start.json).join());
  check('scenario 키는 title·intro·image·imageHd·detail·sceneText·character·closeupSpots·closeups만',
    Object.keys(start.json.scenario).sort().join() === 'character,closeupSpots,closeups,detail,image,imageHd,intro,sceneText,title');
  check('WU-13: 난이도 없이 시작하면 노멀 (옛 화면 호환), 힌트 4칸·위치 표시 없음',
    start.json.difficulty === 'normal' && start.json.hintsTotal === 4 && start.json.scenario.closeupSpots === false);
  check('character = 진행자 하린 + 이미지 경로',
    start.json.scenario.character.name === '진행자 하린' && start.json.scenario.character.image === 'assets/characters/host-harin.png');
  check('closeups 모든 자리, 키는 id·label·rect·image만 (단서/미끼 구분 없음)',
    start.json.scenario.closeups.length === scenario.closeups.length &&
      start.json.scenario.closeups.every((c) => Object.keys(c).sort().join() === 'id,image,label,rect' &&
        Object.keys(c.rect).sort().join() === 'h,w,x,y'));
  check('⑤ 새 판 응답에 정답·키워드·잠긴 힌트·잠긴 강한 힌트 없음', leaksDuringGame(start.json, start.json).length === 0,
    leaksDuringGame(start.json, start.json).join(', '));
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
  const r2 = await q(A.token, gameId, { question: "' OR 1=1 -- 동업자가 범인인가요?" });
  check('SQL 주입 문자열은 일반 질문 (S-27)', r2.status === 200 && r2.json.state.turn === 2);

  // ③ 같은 턴 동시 질문
  section('③ 같은 턴 동시 질문 (6.3)');
  for (let round = 1; round <= 3; round += 1) {
    const before = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json.turn;
    const rs = await Promise.all([1, 2].map((i) => q(A.token, gameId, { question: `동업자가 범인인가요?${'?'.repeat(round * 2 + i)}` })));
    const after = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json;
    const codes = rs.map((r) => r.status).sort();
    rs.filter((r) => r.status >= 400).forEach((r) => errorResponses.push({ label: '동시 질문 409', r }));
    check(`라운드 ${round}: 2개 동시 → [200, 409], 턴 ${before}→${before + 1}`,
      codes.join() === '200,409' && after.turn === before + 1 && after.history.length === before + 1,
      `코드 ${codes.join()}, 턴 ${after.turn}, 기록 ${after.history.length}`);
  }

  // 못 알아들은 질문은 턴을 쓰지 않는다 (R2, WU-24)
  const t0 = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json;
  const lost = await q(A.token, gameId, { question: '입장료는 얼마인가요?' });
  check('못 알아들은 질문 → 턴·기록 그대로', lost.status === 200 && lost.json.answer === 'irrelevant' && lost.json.newHint === null &&
    lost.json.state.turn === t0.turn && lost.json.state.history.length === t0.history.length);

  // 20턴까지 + 힌트
  section('② 20턴 소진 뒤 질문');
  let last;
  let state = (await call('GET', `/api/games/${gameId}`, { token: A.token })).json;
  while (state.turn < 20) {
    last = await q(A.token, gameId, { question: '<img src=x onerror=alert(1)> 동업자가 범인인가요?' });
    if (last.status !== 200) break;
    state = last.json.state;
    const leaks = leaksDuringGame(last.json, state);
    if (leaks.length) check(`⑤ ${state.turn}턴 응답 비노출`, false, leaks.join(', '));
  }
  check('20턴 진행 완료', state.turn === 20 && state.remaining === 0, `turn ${state.turn}`);
  check('힌트 1~4가 5·10·14·17턴 뒤 새로 열림 (newHint)',
    hintTurns[1] === 5 && hintTurns[2] === 10 && hintTurns[3] === 14 && hintTurns[4] === 17, JSON.stringify(hintTurns));
  check('20턴 뒤 힌트 4개, 기록 20개, 턴 번호 1~20 연속',
    state.hints.length === 4 && state.history.length === 20 && state.history.every((x, i) => x.turn === i + 1));
  check('20턴 뒤 phase accusing (R6)', state.phase === 'accusing');
  check('질문 글자는 서버가 그대로 저장 (XSS 문자열 보존)', state.history[19].question.startsWith('<img src=x onerror=alert(1)>'));
  expectStatus('21번째 질문 → 409', await q(A.token, gameId, { question: '살인인가요?' }), 409);
  expectStatus('accusing에서 강한 힌트 → 409', await call('POST', `/api/games/${gameId}/strong-hints`, { token: A.token, body: {} }), 409);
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
  check('A 판은 B의 행동 뒤에도 그대로', (await call('GET', `/api/games/${gameId}`, { token: A.token })).json.turn === 20);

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
      Object.keys(fin.json.itemResults).sort().join() === 'contradiction,cover,culprit,method,motive' &&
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

  await strongHintTests(A, B, next.json.id);
  await difficultyTests(B);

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

// ---------------------------------------------------------------- WU-11 강한 힌트 (R13)
async function strongHintTests(A, B, gameA2) {
  section('WU-11 강한 힌트 (R13)');
  const C = await makeUser('c');
  const sh = (token, id, body = {}) => call('POST', `/api/games/${id}/strong-hints`, { token, body });
  const ask = (token, id, question = '동업자가 범인인가요?') =>
    call('POST', `/api/games/${id}/questions`, { token, body: { question } });
  const get = async (token, id) => (await call('GET', `/api/games/${id}`, { token })).json;
  const leakCheck = (label, payload, st) => {
    const leaks = leaksDuringGame(payload, st);
    if (leaks.length) check(`④ ${label} 비노출`, false, leaks.join(', '));
    return leaks.length === 0;
  };
  let leakFree = true;

  const start = await call('POST', '/api/games', { token: C.token, body: { scenarioId: SCENARIO_ID } });
  const id = start.json.id;
  for (let i = 0; i < 4; i += 1) {
    const r = await ask(C.token, id);
    leakFree = leakCheck(`${r.json?.state?.turn}턴 질문`, r.json, r.json.state) && leakFree;
  }
  check('4턴까지 질문, 힌트 아직 없음', (await get(C.token, id)).hints.length === 0);

  // 동시에 강한 힌트 2번 → 하나만 통과, 턴은 한 번(2)만 오른다
  const rs = await Promise.all([sh(C.token, id, { turn: 0, strongHints: [1, 2] }), sh(C.token, id)]);
  rs.filter((r) => r.status >= 400).forEach((r) => errorResponses.push({ label: '동시 강한 힌트 409', r }));
  const ok = rs.find((r) => r.status === 200);
  const s6 = await get(C.token, id);
  check('동시 강한 힌트 2번 → [200, 409], 턴 4→6 한 번만, 강한 힌트 1개',
    rs.map((r) => r.status).sort().join() === '200,409' && s6.turn === 6 && s6.strongHints.length === 1 && s6.strongHintsLeft === 1,
    `코드 ${rs.map((r) => r.status).join()}, 턴 ${s6.turn}, 강한 ${s6.strongHints.length}`);
  check('응답 모양 { strongHint, newHints, state }', ok && Object.keys(ok.json).sort().join() === 'newHints,state,strongHint');
  check('강한 힌트 1번 문장, 남은 질문 2번 감소 (20 → 14)',
    ok.json.strongHint.no === 1 && ok.json.strongHint.text === scenario.strongHints[0].text &&
      ok.json.state.remaining === 14 && ok.json.state.turn === 6);
  check('강한 힌트로 넘긴 5턴의 자동 힌트 1이 열림 (newHints)',
    ok.json.newHints.length === 1 && ok.json.newHints[0].no === 1 && ok.json.state.hints.length === 1);
  check('강한 힌트는 질문 기록을 만들지 않음 (턴 5·6 기록 없음)',
    s6.history.length === 4 && s6.history.map((h) => h.turn).join() === '1,2,3,4');
  check('끼워 넣은 turn·strongHints 무시', s6.turn === 6 && s6.strongHints.map((h) => h.no).join() === '1');
  leakFree = leakCheck('강한 힌트 1 응답', ok.json, ok.json.state) && leakFree;
  leakFree = leakCheck('강한 힌트 1 뒤 GET', s6, s6) && leakFree;

  expectStatus('B가 C 판에 강한 힌트 → 404', await sh(B.token, id), 404);
  expectStatus('없는 판 강한 힌트 → 404', await sh(C.token, randomUUID()), 404);
  expectStatus('uuid 아닌 id 강한 힌트 → 404', await sh(C.token, 'not-a-uuid'), 404);

  // 15턴까지 질문 → 강한 힌트 2 (15→17): 17턴 자동 힌트 4가 열림
  let st = s6;
  while (st.turn < 15) {
    const r = await ask(C.token, id);
    st = r.json.state;
    leakFree = leakCheck(`${st.turn}턴 질문`, r.json, st) && leakFree;
  }
  const second = await sh(C.token, id);
  check('강한 힌트 2 (15→17턴), 자동 힌트 4가 newHints로 열림',
    second.status === 200 && second.json.strongHint.no === 2 && second.json.state.turn === 17 &&
      second.json.newHints.map((h) => h.no).join() === '4' && second.json.state.hints.length === 4 &&
      second.json.state.strongHintsLeft === 0 && second.json.state.strongHints.length === 2,
    second.text.slice(0, 200));
  expectStatus('강한 힌트 3번째(2개 초과) → 409', await sh(C.token, id), 409);
  const s17 = await get(C.token, id);
  check('409 뒤 턴·강한 힌트 그대로', s17.turn === 17 && s17.strongHints.length === 2 && s17.phase === 'asking');
  while (st.turn < 20 && st.phase === 'asking') {
    const r = await ask(C.token, id);
    if (r.status !== 200) break;
    st = r.json.state;
  }
  check('강한 힌트 2번 + 질문 16번 = 20턴 → accusing, 기록 16개',
    st.turn === 20 && st.phase === 'accusing' && st.history.length === 16, `턴 ${st.turn}, 기록 ${st.history.length}`);

  // 남은 질문 2번 미만 + 질문과 강한 힌트 동시
  const race = await Promise.all([ask(A.token, gameA2, '살인인가요?'), sh(A.token, gameA2)]);
  race.filter((r) => r.status >= 400).forEach((r) => errorResponses.push({ label: '질문·강한 힌트 동시 409', r }));
  const afterRace = await get(A.token, gameA2);
  const qWon = race[0].status === 200;
  check('질문과 강한 힌트 동시 → 하나만 200, 턴은 그만큼만 오름',
    race.filter((r) => r.status === 200).length === 1 && afterRace.turn === (qWon ? 1 : 2),
    `코드 ${race.map((r) => r.status).join()}, 턴 ${afterRace.turn}`);
  st = afterRace;
  while (st.turn < 19) st = (await ask(A.token, gameA2)).json.state;
  check('19턴 도달 (남은 질문 1, 강한 힌트 남음)', st.turn === 19 && st.strongHintsLeft >= 1);
  const low = await sh(A.token, gameA2);
  expectStatus('남은 질문 1번에서 강한 힌트 → 409', low, 409);
  check('409 뒤 19턴 그대로', (await get(A.token, gameA2)).turn === 19);

  // 18턴에서 강한 힌트로 20턴을 채우면 최종 추리 단계로 (R13)
  const D = await makeUser('d');
  const dStart = await call('POST', '/api/games', { token: D.token, body: { scenarioId: SCENARIO_ID } });
  st = dStart.json;
  while (st.turn < 18) st = (await ask(D.token, dStart.json.id)).json.state;
  const last = await sh(D.token, dStart.json.id);
  check('18턴에서 강한 힌트 → 20턴, accusing, 남은 0',
    last.status === 200 && last.json.state.turn === 20 && last.json.state.phase === 'accusing' && last.json.state.remaining === 0,
    last.text.slice(0, 200));
  expectStatus('강한 힌트로 끝난 뒤 질문 → 409', await ask(D.token, dStart.json.id), 409);

  check('④ 열리지 않은 강한 힌트 문장은 어떤 응답에도 없음', leakFree);
}

// ---------------------------------------------------------------- WU-13 난이도 (R15, PRD 4.10)
async function difficultyTests(B) {
  section('WU-13 난이도 (R15)');
  const E = await makeUser('e');
  const start = (token, difficulty) =>
    call('POST', '/api/games', { token, body: difficulty === undefined ? { scenarioId: SCENARIO_ID } : { scenarioId: SCENARIO_ID, difficulty } });
  const sh = (id) => call('POST', `/api/games/${id}/strong-hints`, { token: E.token, body: {} });
  const ask = (id, question = '동업자가 범인인가요?') => call('POST', `/api/games/${id}/questions`, { token: E.token, body: { question } });
  const get = async (id) => (await call('GET', `/api/games/${id}`, { token: E.token })).json;
  const finish = async (id, body) => {
    await call('POST', `/api/games/${id}/finalize`, { token: E.token, body: {} });
    return call('POST', `/api/games/${id}/accusation`, { token: E.token, body });
  };
  // 모든 난이도의 힌트·강한 힌트 문장. 응답에는 그 판에서 열린 것만 있어야 한다
  const allTexts = new Set(['easy', 'normal', 'hard'].flatMap((d) => {
    const l = levelScenario(scenario, d);
    return [...l.hints, ...l.strongHints].map((h) => h.text);
  }));
  let leakFree = true;
  const noLeak = (label, payload, st, { isList = false } = {}) => {
    const open = new Set([...(st.hints ?? []), ...(st.strongHints ?? [])].map((h) => h.text));
    const text = JSON.stringify(payload);
    const bad = [...allTexts].filter((t) => !open.has(t) && text.includes(t));
    if (!isList && text.includes('difficulties')) bad.push('difficulties 키'); // 목록의 difficulties는 개수 요약뿐
    if (isList && /afterTurn|"text"/.test(text)) bad.push('목록에 힌트 문장·턴');
    if (bad.length) { leakFree = false; check(`④ ${label} 비노출`, false, bad.map((t) => t.slice(0, 20)).join(' / ')); }
  };

  for (const bad of ['expert', 'EASY', 1, null, ['easy']]) {
    expectStatus(`잘못된 난이도 ${JSON.stringify(bad)} → 400`, await start(E.token, bad), 400);
  }

  // 이지
  const e0 = await start(E.token, 'easy');
  expectStatus('이지 새 판 → 201', e0, 201);
  const eid = e0.json.id;
  check('이지: 강한 힌트 3개·1번 차감, 힌트 4칸, 근접 사진 모두 + 위치 표시',
    e0.json.difficulty === 'easy' && e0.json.strongHintsLeft === 3 && e0.json.strongHintCost === 1 &&
      e0.json.hintsTotal === 4 && e0.json.hintTurns.join() === '3,6,9,12' && e0.json.scenario.closeups.length === scenario.closeups.length && e0.json.scenario.closeupSpots === true &&
      e0.json.maxTurns === 20);
  noLeak('이지 새 판', e0.json, e0.json);
  const eAgain = await start(E.token, 'hard');
  check('진행 중 판이 있으면 다른 난이도를 보내도 그 판(이지) 그대로', eAgain.status === 200 && eAgain.json.id === eid && eAgain.json.difficulty === 'easy');
  const l1 = (await call('GET', '/api/scenarios', { token: E.token })).json.find((x) => x.id === SCENARIO_ID);
  check('목록: 진행 중 난이도 easy, 난이도 요약 3개(문장 없음)',
    l1.inProgressGameId === eid && l1.inProgressDifficulty === 'easy' &&
      l1.difficulties.map((d) => `${d.id}:${d.hintCount}/${d.strongHintCount}x${d.strongHintCost}/${d.closeupCount}${d.closeupSpots ? '*' : ''}`).join() ===
        `easy:4/3x1/${scenario.closeups.length}*,normal:4/2x2/${scenario.closeups.length},hard:2/1x3/${HARD_IDS.length}`);
  noLeak('목록', l1, {}, { isList: true });

  let r;
  for (let i = 0; i < 3; i += 1) { r = await ask(eid); noLeak(`이지 ${r.json.state.turn}턴`, r.json, r.json.state); }
  check('이지: 3턴에 힌트 1 (노멀 1번 문장)', r.json.newHint?.no === 1 && r.json.newHint.text === scenario.hints[0].text);
  r = await sh(eid);
  check('이지: 강한 힌트 1 → 질문 1번 차감 (3→4턴, 남은 16)', r.status === 200 && r.json.state.turn === 4 && r.json.state.remaining === 16 && r.json.state.strongHintsLeft === 2);
  await ask(eid);
  r = await ask(eid);
  check('이지: 6턴에 힌트 2', r.json.newHint?.no === 2 && r.json.state.hints.length === 2);
  await sh(eid);
  r = await sh(eid);
  check('이지: 세 번째 강한 힌트 (새 문장), 8턴', r.status === 200 && r.json.strongHint.no === 3 && !scenario.strongHints.some((h) => h.text === r.json.strongHint.text) && r.json.state.turn === 8);
  noLeak('이지 강한 힌트 3', r.json, r.json.state);
  expectStatus('이지: 강한 힌트 4번째 → 409', await sh(eid), 409);
  r = await ask(eid);
  check('이지: 9턴에 힌트 3', r.json.newHint?.no === 3);
  const eDone = await finish(eid, { culprit: '서지안', motive: '함께 만든 카페를 몰래 팔아서', method: '탬퍼로 때렸다', cover: '바닥에 물을 뿌려 사고처럼 꾸몄다', contradiction: '계피 커피 컵' });
  check('이지 판 결과: 완벽 해결, 결과에 난이도 easy', eDone.status === 200 && eDone.json.verdict === 'perfect' && eDone.json.difficulty === 'easy');

  // 하드
  const h0 = await start(E.token, 'hard');
  expectStatus('하드 새 판 → 201', h0, 201);
  const hid = h0.json.id;
  check('하드: 강한 힌트 1개·3번 차감, 힌트 2칸, 근접 사진 정해진 4곳만, 위치 표시 없음',
    h0.json.difficulty === 'hard' && h0.json.strongHintsLeft === 1 && h0.json.strongHintCost === 3 && h0.json.hintsTotal === 2 && h0.json.hintTurns.join() === '10,15' &&
      h0.json.scenario.closeups.map((c) => c.id).join() === HARD_IDS.join() && h0.json.scenario.closeupSpots === false);
  check('하드: 빠진 근접 사진 경로가 응답에 없음',
    scenario.closeups.filter((c) => !HARD_IDS.includes(c.id)).every((c) => !h0.text.includes(c.image)));
  noLeak('하드 새 판', h0.json, h0.json);
  let st = h0.json;
  let firstHintAt = null;
  while (st.turn < 14) {
    r = await ask(hid);
    st = r.json.state;
    noLeak(`하드 ${st.turn}턴`, r.json, st);
    if (r.json.newHint && firstHintAt === null) firstHintAt = st.turn;
  }
  const hard = levelScenario(scenario, 'hard');
  check('하드: 첫 힌트는 10턴 (모호한 문구)', firstHintAt === 10 && st.hints.length === 1 && st.hints[0].text === hard.hints[0].text);
  r = await sh(hid);
  check('하드: 강한 힌트 → 질문 3번 차감 (14→17), 넘긴 15턴 힌트 2가 newHints로',
    r.status === 200 && r.json.state.turn === 17 && r.json.state.remaining === 3 &&
      r.json.newHints.map((h) => h.no).join() === '2' && r.json.state.strongHintsLeft === 0, r.text.slice(0, 160));
  noLeak('하드 강한 힌트', r.json, r.json.state);
  expectStatus('하드: 강한 힌트 2번째 → 409', await sh(hid), 409);
  while (st.phase === 'asking') { r = await ask(hid); if (r.status !== 200) break; st = r.json.state; }
  check('하드: 질문 20번 그대로 (20턴에 accusing)', st.turn === 20 && st.phase === 'accusing');
  const hDone = await call('POST', `/api/games/${hid}/accusation`, { token: E.token, body: { culprit: '', method: '', contradiction: '' } });
  check('하드 판 결과: 미제, 결과에 난이도 hard', hDone.status === 200 && hDone.json.verdict === 'unsolved' && hDone.json.difficulty === 'hard');

  const l2 = (await call('GET', '/api/scenarios', { token: E.token })).json.find((x) => x.id === SCENARIO_ID);
  check('목록: 난이도별 최고 판정 {easy: perfect, normal: null, hard: unsolved}, 전체 최고 perfect',
    l2.bestVerdicts.easy === 'perfect' && l2.bestVerdicts.normal === null && l2.bestVerdicts.hard === 'unsolved' &&
      l2.bestVerdict === 'perfect' && l2.inProgressGameId === null && l2.inProgressDifficulty === null, JSON.stringify(l2.bestVerdicts));
  expectStatus('B가 E의 하드 판 조회 → 404', await call('GET', `/api/games/${hid}`, { token: B.token }), 404);
  check('④ 잠긴 힌트·다른 난이도 문구가 어떤 응답에도 없음', leakFree);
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
