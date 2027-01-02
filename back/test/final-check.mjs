// WU-10 최종 점검 스크립트 (CHECKLIST K1) — 배포 주소를 대상으로 API·보안 항목을 자동 확인한다.
// 실행: cd back && node test/final-check.mjs
//   선택 환경 변수: FRONT_URL (기본 https://free-app-web.onrender.com), FINAL_EMAIL_DOMAIN (기본 example.com)
//   만료 토큰 확인(S-04 만료): --save-token <파일>  로 토큰 하나를 저장해 두고,
//                             1시간(jwt_expiry 3600초) 뒤 --check-expired <파일>  로 다시 호출한다.
//
// 비밀 키는 쓰지 않는다. 배포된 front/js/config.js에서 공개 값(Supabase 주소·공개 키·백엔드 주소)만 읽고,
// 점검 계정은 공개 키로 가입한다(이메일 확인 꺼짐). 계정 이메일은 final-check-…@도메인 형식이며
// 공개 키로는 지울 수 없으므로 점검 뒤 Supabase MCP SQL로 지운다(D-08).
// 토큰·키 값은 출력하지 않는다.

import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

import { loadAllScenarios } from '../src/scenarios.js';
import { levelScenario } from '../src/engine/difficulty.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';
import { judgeFinal } from '../src/engine/judgeFinal.js';

const FRONT = (process.env.FRONT_URL || 'https://free-app-web.onrender.com').replace(/\/+$/, '');
const EMAIL_DOMAIN = process.env.FINAL_EMAIL_DOMAIN || 'example.com';
const SCENARIO_ID = 'cafe-after-hours';
const EVIL_ORIGIN = 'https://evil.example';
const scenario = loadAllScenarios().get(SCENARIO_ID);

// ---------------------------------------------------------------- 결과 기록
let passed = 0;
const failures = [];
const notes = [];
function check(id, label, ok, detail = '') {
  if (ok) {
    passed += 1;
    console.log(`  ✓ [${id}] ${label}`);
  } else {
    failures.push(`[${id}] ${label}`);
    console.log(`  ✗ [${id}] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}
const note = (id, text) => {
  notes.push(`[${id}] ${text}`);
  console.log(`  • [${id}] ${text}`);
};
const section = (title) => console.log(`\n${title}`);

// ---------------------------------------------------------------- 배포 설정 읽기 (공개 값만)
async function readDeployedConfig() {
  const text = await (await fetch(`${FRONT}/js/config.js`)).text();
  const pick = (name) => (new RegExp(`${name}:\\s*'([^']+)'`).exec(text) || [])[1];
  const cfg = { supabaseUrl: pick('SUPABASE_URL'), publishableKey: pick('SUPABASE_PUBLISHABLE_KEY'), api: pick('API_BASE_URL') };
  if (!cfg.supabaseUrl || !cfg.publishableKey || !cfg.api) throw new Error('배포된 config.js에서 공개 값을 읽지 못했습니다');
  return { ...cfg, configText: text };
}

let API;
async function call(method, path, { token, body, raw, headers = {}, base } = {}) {
  const res = await fetch((base ?? API) + path, {
    method,
    redirect: 'manual',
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

const errorResponses = [];
function expectStatus(id, label, r, status) {
  if (r.status >= 400) errorResponses.push({ label, r });
  check(id, label, Array.isArray(status) ? status.includes(r.status) : r.status === status,
    `기대 ${status}, 실제 ${r.status} ${r.text.slice(0, 120)}`);
}
function isCleanError(r) {
  const keys = r.json && typeof r.json === 'object' ? Object.keys(r.json) : [];
  const leaks = /stack|\bat \w|node_modules|[A-Za-z]:\\|\/src\/|\.js:\d|postgres|supabase|PGRST|SQL|express/i;
  return keys.length === 1 && keys[0] === 'error' && typeof r.json.error === 'string' && !leaks.test(r.text);
}

// 게임 중 응답에 정답·해설·키워드·잠긴 힌트가 없는지 (S-16)
const FORBIDDEN_KEYS = ['answerRules', 'final', 'combos', 'keywords', 'groups', 'options', 'user_id',
  'truth', 'clueExplanations', 'decoyExplanations', 'verdict', 'itemResults'];
function allKeys(v, found = new Set()) {
  if (Array.isArray(v)) v.forEach((x) => allKeys(x, found));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { found.add(k); allKeys(x, found); }
  return found;
}
function leaks(payload, state, difficulty) {
  const lv = levelScenario(scenario, difficulty);
  const keys = allKeys(payload);
  const out = FORBIDDEN_KEYS.filter((k) => keys.has(k)).map((k) => `키 ${k}`);
  const text = JSON.stringify(payload);
  if (text.includes(scenario.truth.slice(0, 30))) out.push('진실 문장');
  for (const c of [...scenario.clues, ...scenario.decoys]) if (text.includes(c.explanation.slice(0, 30))) out.push(`해설 ${c.name}`);
  const open = new Set((state.hints ?? []).map((h) => h.no));
  for (const h of lv.hints) if (!open.has(h.no) && text.includes(h.text.slice(0, 20))) out.push(`잠긴 힌트 ${h.no}`);
  const openS = new Set((state.strongHints ?? []).map((h) => h.no));
  for (const h of lv.strongHints) if (!openS.has(h.no) && text.includes(h.text.slice(0, 20))) out.push(`잠긴 강한 힌트 ${h.no}`);
  return out;
}

// ---------------------------------------------------------------- 계정 (공개 키로 가입)
let cfg;
const accounts = [];
const tag = randomBytes(3).toString('hex');
const newPassword = () => `Aa1${randomBytes(10).toString('hex')}`;
const client = () => createClient(cfg.supabaseUrl, cfg.publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
async function signUp(name) {
  const email = `final-check-${tag}-${name}@${EMAIL_DOMAIN}`;
  const password = newPassword();
  const sb = client();
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw new Error(`점검 계정 가입 실패(${name}): ${error.message}`);
  if (!data.session) throw new Error(`가입 뒤 세션이 없습니다(${name}) — 이메일 확인이 켜져 있는지 확인`);
  accounts.push(email);
  return { email, password, sb, id: data.user.id, token: data.session.access_token };
}

// ---------------------------------------------------------------- 점검
async function waitForBackend() {
  const t0 = Date.now();
  for (let i = 0; i < 30; i += 1) {
    try {
      const r = await call('GET', '/api/health');
      if (r.status === 200) return { r, ms: Date.now() - t0 };
    } catch {
      /* 아직 깨는 중 */
    }
    await new Promise((res) => setTimeout(res, 3000));
  }
  throw new Error('백엔드가 90초 안에 응답하지 않았습니다');
}

async function frontChecks() {
  section('프론트 배포물 (S-17, S-18, S-30, S-33, S-34, S-35, X-19)');
  const pages = ['login.html', 'index.html', 'game.html'];
  const files = new Set(['js/config.js']);
  for (const p of pages) {
    const r = await call('GET', `/${p}`, { base: FRONT });
    check('S-33', `${p} CSP 헤더 (script-src 제한)`,
      /script-src 'self' https:\/\/cdn\.jsdelivr\.net(;|\s)/.test(r.headers.get('content-security-policy') ?? '') &&
        !/unsafe-inline|unsafe-eval/.test(r.headers.get('content-security-policy') ?? ''));
    check('S-35', `${p} frame-ancestors 'none' + X-Frame-Options DENY`,
      /frame-ancestors 'none'/.test(r.headers.get('content-security-policy') ?? '') && r.headers.get('x-frame-options') === 'DENY');
    const tags = r.text.match(/<script[^>]*src="https:[^"]+"[^>]*>/g) ?? [];
    check('S-34', `${p} 외부 스크립트 ${tags.length}개 모두 버전 고정 + integrity + crossorigin`,
      tags.length > 0 && tags.every((t) => /@\d+\.\d+\.\d+\//.test(t) && /integrity="sha(384|512)-/.test(t) && /crossorigin=/.test(t)));
    for (const m of r.text.matchAll(/(?:src|href)="([^"]+)"/g)) {
      const u = m[1];
      if (!/^(https?:|#|mailto:|data:)/.test(u) && /\.(js|css|png|svg|jpg|webp)$/.test(u)) files.add(u.replace(/^\.?\//, ''));
    }
  }
  // JS 모듈의 import도 따라간다
  const queue = [...files].filter((f) => f.endsWith('.js'));
  while (queue.length) {
    const f = queue.shift();
    const text = (await call('GET', `/${f}`, { base: FRONT })).text;
    const dir = f.includes('/') ? f.slice(0, f.lastIndexOf('/') + 1) : '';
    for (const m of text.matchAll(/(?:import|from)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
      const resolved = new URL(m[1], `https://x/${dir}`).pathname.slice(1);
      if (!files.has(resolved)) { files.add(resolved); queue.push(resolved); }
    }
  }
  let secretHits = 0;
  let textFiles = 0;
  for (const f of files) {
    if (!/\.(js|css|html|svg)$/.test(f)) continue;
    textFiles += 1;
    const t = (await call('GET', `/${f}`, { base: FRONT })).text;
    if (/sb_secret_|service_role|rnd_[A-Za-z0-9]{10,}/.test(t)) secretHits += 1;
  }
  for (const p of pages) if (/sb_secret_|service_role/.test((await call('GET', `/${p}`, { base: FRONT })).text)) secretHits += 1;
  check('S-18', `프론트 파일 ${textFiles + pages.length}개에서 비밀 키 문자열 0건`, secretHits === 0, `${secretHits}건`);
  check('S-18', '배포 config.js의 키는 공개 키(sb_publishable_)', /^sb_publishable_/.test(cfg.publishableKey));

  for (const path of [`/scenarios/${SCENARIO_ID}.json`, `/back/scenarios/${SCENARIO_ID}.json`, '/back/.env', '/.env', '/scripts/build-front-config.mjs']) {
    const r = await call('GET', path, { base: FRONT });
    // Render Static Site는 없는 경로에 404를 준다. 시나리오 내용이 오면 실패
    check('S-17', `프론트 ${path} → 시나리오·비밀 내용 없음 (${r.status})`, r.status === 404 && !r.text.includes('answerRules'));
  }
  const nf = await call('GET', '/abc.html', { base: FRONT });
  check('X-19', `없는 페이지 /abc.html → ${nf.status}`, nf.status === 404);

  for (const base of [FRONT, API]) {
    const r = await call('GET', '/', { base: base.replace('https://', 'http://') });
    check('S-30', `${base.replace('https://', 'http://')} → HTTPS로 이동 (${r.status})`,
      [301, 302, 307, 308].includes(r.status) && (r.headers.get('location') ?? '').startsWith('https://'));
  }
}

async function authChecks() {
  section('가입·로그인 (S-02, S-03, X-07, X-08)');
  const sb = client();
  for (const [label, pw] of [['7자', 'Abcde12'], ['소문자만+숫자', 'abcdefg12'], ['숫자 없음', 'Abcdefghij']]) {
    const { data, error } = await sb.auth.signUp({ email: `final-check-${tag}-weak${pw.length}${label.length}@${EMAIL_DOMAIN}`, password: pw });
    check('S-02', `정책 위반 비밀번호(${label}) API 직접 가입 → 거부`, Boolean(error) && !data.session, error?.code ?? '거부 안 됨');
  }
  const A = await signUp('a');
  const B = await signUp('b');
  console.log(`  (점검 계정 A·B 가입: final-check-${tag}-*)`);

  const noUser = await client().auth.signInWithPassword({ email: `final-check-${tag}-nobody@${EMAIL_DOMAIN}`, password: newPassword() });
  const wrongPw = await client().auth.signInWithPassword({ email: A.email, password: newPassword() });
  check('S-03', '없는 이메일·틀린 비밀번호의 오류 코드·문구·상태가 같음',
    noUser.error && wrongPw.error && noUser.error.message === wrongPw.error.message &&
      noUser.error.status === wrongPw.error.status && noUser.error.code === wrongPw.error.code,
    `${noUser.error?.code}/${wrongPw.error?.code}`);

  const dup = await client().auth.signUp({ email: A.email, password: newPassword() });
  note('X-07', `이미 가입된 이메일로 다시 가입 → ${dup.error ? `오류 코드 ${dup.error.code}("${dup.error.message}")` : '오류 없음'}${dup.data?.session ? ', 세션 생김' : ''} (계정 존재 여부가 API에서는 드러남)`);
  const mixed = await client().auth.signInWithPassword({ email: `  ${A.email.toUpperCase()}  `.trim(), password: A.password });
  check('X-08', '대문자로 바꾼 이메일로 로그인 → 같은 계정', mixed.data?.user?.id === A.id, mixed.error?.message ?? '');
  return { A, B };
}

async function apiChecks(A, B) {
  section('토큰 (S-04)');
  const fakeId = randomUUID();
  const endpoints = [
    ['GET', '/api/scenarios'], ['POST', '/api/games', { scenarioId: SCENARIO_ID }], ['GET', `/api/games/${fakeId}`],
    ['POST', `/api/games/${fakeId}/questions`, { question: '살인인가요?' }], ['POST', `/api/games/${fakeId}/strong-hints`, {}],
    ['POST', `/api/games/${fakeId}/finalize`, {}], ['POST', `/api/games/${fakeId}/accusation`, {}],
  ];
  const [h, p, s] = A.token.split('.');
  const forged = [h, p, s.slice(0, -4) + (s.endsWith('AAAA') ? 'BBBB' : 'AAAA')].join('.');
  let all401 = true;
  for (const [method, path, body] of endpoints) {
    const r1 = await call(method, path, { body });
    const r2 = await call(method, path, { body, token: forged });
    if (r1.status !== 401 || r2.status !== 401) all401 = false;
    errorResponses.push({ label: 'no token', r: r1 }, { label: 'forged', r: r2 });
  }
  check('S-04', `게임 API ${endpoints.length}개 × 토큰 없음·위조 토큰 → 모두 401`, all401);

  section('목록·입력 검증 (N-03, X-32~X-37, S-28)');
  const list = await call('GET', '/api/scenarios', { token: A.token });
  check('N-03', '목록: 제목·진행 중 여부·최고 판정·난이도 필드', list.status === 200 &&
    list.json.some((x) => x.id === SCENARIO_ID && 'title' in x && 'inProgressGameId' in x && 'bestVerdict' in x && 'bestVerdicts' in x));
  expectStatus('X-32', '깨진 JSON → 400', await call('POST', '/api/games', { token: A.token, raw: '{"scenarioId": ' }), 400);
  expectStatus('X-36', '없는 시나리오 id → 400', await call('POST', '/api/games', { token: A.token, body: { scenarioId: 'nope' } }), 400);
  expectStatus('X-37', '10KB 넘는 본문 → 413', await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID, pad: 'x'.repeat(11 * 1024) } }), 413);
  expectStatus('X-35', 'DELETE /api/games/:id → 404', await call('DELETE', `/api/games/${fakeId}`, { token: A.token }), [404, 405]);
  expectStatus('X-35', '없는 API 경로 → 404', await call('GET', '/api/nope', { token: A.token }), 404);
  for (const path of [`/scenarios/${SCENARIO_ID}.json`, `/back/scenarios/${SCENARIO_ID}.json`, '/.env']) {
    expectStatus('S-17', `백엔드 ${path} → 404`, await call('GET', path), 404);
  }

  // ---- 노멀 판: 20턴, 힌트, 대표 질문, 판정
  section('노멀 한 판 (N-04~N-10, N-07, X-20~X-22, X-33, X-34, S-15, S-16, S-25, S-27)');
  const start = await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID, difficulty: 'normal' } });
  expectStatus('N-04', '새 판 → 201', start, 201);
  const gid = start.json.id;
  check('N-04', '시작 상태: 도입부·그림만, 0턴·남은 20', start.json.turn === 0 && start.json.remaining === 20 &&
    typeof start.json.scenario.intro === 'string' && typeof start.json.scenario.image === 'string');
  check('S-16', '새 판 응답에 정답·해설·키워드 없음', leaks(start.json, start.json, 'normal').length === 0, leaks(start.json, start.json, 'normal').join(', '));
  const q = (token, id, body) => call('POST', `/api/games/${id}/questions`, { token, body });
  expectStatus('X-20', '공백 질문 → 400', await q(A.token, gid, { question: '   ' }), 400);
  expectStatus('X-21', '201자 질문 → 400', await q(A.token, gid, { question: '가'.repeat(201) }), 400);
  for (const [label, v] of [['숫자', 42], ['배열', ['살인']], ['객체', { a: 1 }]]) {
    expectStatus('X-33', `질문이 ${label} → 400`, await q(A.token, gid, { question: v }), 400);
  }
  check('X-20', '검증 실패는 턴을 쓰지 않음', (await call('GET', `/api/games/${gid}`, { token: A.token })).json.turn === 0);

  // 대표 질문 10개 (WU-02 예상 질문 표에서) — 배포 답 = 로컬 엔진 답
  const REP = ['사고로 죽었나요?', '자살인가요?', '강도가 들어왔나요?', '직원 이준호가 범인인가요?', '살인 사건인가요?',
    '그날 밤 다른 사람이 함께 있었나요?', '동업자가 범인인가요?', '영수증이 단서인가요?', '원두가 다툼의 흔적인가요?', '날씨가 맑았나요?'];
  const hintAt = {};
  let state = start.json;
  let repOk = 0;
  const repDetail = [];
  let leakFree = true;
  const asked = [];
  for (let i = 0; i < 40 && state.turn < 20; i += 1) { // 못 알아들은 질문은 턴을 쓰지 않는다 (R2)
    let question;
    if (i < REP.length) question = REP[i];
    else if (i === 10) question = "' OR 1=1 -- 동업자가 범인인가요?";
    else if (i === 11) question = '범인이 문을 잠갔나요?';
    else if (i === 12) question = '<img src=x onerror=alert(1)> 동업자가 범인인가요?';
    else if (i === 13) question = '😀🔍!!';
    else if (i === 14) question = 'Is it murder?';
    else question = '동업자가 범인인가요?';
    const body = i === 0 ? { question, turn: 0, phase: 'done', verdict: 'perfect', hints: [1, 2, 3, 4], remaining: 99 } : { question };
    const r = await q(A.token, gid, body);
    if (r.status !== 200) { check('N-05', `${i + 1}번째 질문 200`, false, `${r.status} ${r.text.slice(0, 100)}`); break; }
    asked.push({ question, answer: r.json.answer });
    if (i === 0) check('S-15', '끼워 넣은 turn·phase·verdict·hints 무시', r.json.state.turn === 1 && r.json.state.phase === 'asking' && r.json.state.hints.length === 0);
    check('N-05', `${i + 1}번째 질문 → 남은 질문 ${state.remaining}→${r.json.state.remaining}`, r.json.state.remaining === state.remaining - (r.json.answer === 'irrelevant' ? 0 : 1));
    if (i < REP.length) {
      const expect = judgeQuestion(levelScenario(scenario, 'normal'), question).answer;
      if (expect === r.json.answer) repOk += 1;
      else repDetail.push(`${question} 배포 ${r.json.answer}/로컬 ${expect}`);
    }
    if (r.json.newHint) hintAt[r.json.newHint.no] = r.json.state.turn;
    if (leaks(r.json, r.json.state, 'normal').length) leakFree = false;
    state = r.json.state;
  }
  check('N-06', '모든 답이 yes/no/partial/irrelevant', asked.every((a) => ['yes', 'no', 'partial', 'irrelevant'].includes(a.answer)));
  check('N-07', `대표 질문 10개의 배포 답 = 로컬 엔진 답 (${repOk}/10)`, repOk === 10, repDetail.join(' | '));
  check('X-22', '이모지·특수문자·영어 질문 → 4종 중 하나', asked.slice(13, 15).every((a) => ['yes', 'no', 'partial', 'irrelevant'].includes(a.answer)));
  check('S-27', "' OR 1=1 -- → 일반 질문으로 처리", asked[10] && state.turn === 20);
  const before = (await call('GET', `/api/games/${gid}`, { token: A.token })).json;
  const drop = await q(A.token, gid, { question: '"; DROP TABLE games; --' });
  const after = (await call('GET', `/api/games/${gid}`, { token: A.token })).json;
  check('S-27', `"; DROP TABLE games; -- → 200/409(일반 처리) 또는 앞단 차단 403 (${drop.status}), DB 그대로`,
    [200, 409, 403].includes(drop.status) && after.history.length === before.history.length && after.turn === before.turn);
  if (drop.status === 403) note('S-27', `DROP TABLE 문자열은 Render 앞단(WAF)이 HTML 403으로 막음 → 백엔드까지 오지 않음. 화면은 일반 오류 안내(api.js 500 처리)`);
  const normalTurns = levelScenario(scenario, 'normal').hints.map((x) => x.afterTurn);
  check('N-08', `힌트가 ${normalTurns.join('·')}턴 뒤 하나씩 열림`, normalTurns.every((t, i) => hintAt[i + 1] === t), JSON.stringify(hintAt));
  check('S-16', '20턴 동안 모든 응답에 정답·해설·잠긴 힌트 없음', leakFree);
  const full = (await call('GET', `/api/games/${gid}`, { token: A.token })).json;
  const counted = asked.filter((a) => a.answer !== 'irrelevant');
  check('N-09', '기록 20개, 순서대로 1~20', full.history.length === 20 && full.history.every((x, i) => x.turn === i + 1 && x.question === counted[i].question));
  check('S-25', 'XSS 문자열은 서버에 글자 그대로 저장 (화면은 textContent)', full.history.some((x) => x.question === '<img src=x onerror=alert(1)> 동업자가 범인인가요?'));
  check('N-10', '20번째 질문 뒤 phase accusing, 남은 0', full.phase === 'accusing' && full.remaining === 0);
  expectStatus('N-10', '21번째 질문 → 409', await q(A.token, gid, { question: '살인인가요?' }), 409);

  section('남의 판 (S-08, X-17)');
  expectStatus('S-08', 'B가 A 판 조회 → 404', await call('GET', `/api/games/${gid}`, { token: B.token }), 404);
  expectStatus('S-08', 'B가 A 판에 질문 → 404', await q(B.token, gid, { question: '살인인가요?' }), 404);
  expectStatus('S-08', 'B가 A 판 강한 힌트 → 404', await call('POST', `/api/games/${gid}/strong-hints`, { token: B.token, body: {} }), 404);
  expectStatus('S-08', 'B가 A 판 최종 추리 → 404', await call('POST', `/api/games/${gid}/accusation`, { token: B.token, body: { culprit: '서지안' } }), 404);
  const other = await call('GET', `/api/games/${gid}`, { token: B.token });
  const none = await call('GET', `/api/games/${randomUUID()}`, { token: B.token });
  const bad = await call('GET', '/api/games/abc', { token: B.token });
  check('X-17', '남의 판·없는 판·이상한 id의 응답이 같음', other.text === none.text && none.text === bad.text);

  section('최종 추리·판정 3종 (N-12, N-13, X-27)');
  const ACC = {
    perfect: { culprit: '동업자 서지안', motive: '함께 만든 카페를 몰래 팔아서', method: '탬퍼로 내리쳤다', cover: '바닥에 물을 뿌려 사고처럼 꾸몄다', contradiction: '계피 커피 컵' },
    partial: { culprit: '서지안', motive: '함께 만든 카페를 몰래 팔아서', method: '독을 탔다', contradiction: '립스틱 묻은 컵' },
    unsolved: { culprit: '이준호', method: '', contradiction: '' },
  };
  for (const [k, v] of Object.entries(ACC)) check('N-12', `로컬 엔진도 ${k} 판정`, judgeFinal(scenario, v).verdict === k);
  const accRaces = await Promise.all([1, 2].map(() => call('POST', `/api/games/${gid}/accusation`, {
    token: A.token, body: { ...ACC.perfect, verdict: 'unsolved', itemResults: {} } })));
  check('X-27', '최종 추리 동시 2번 → 한 번만 판정 [200, 409]', accRaces.map((r) => r.status).sort().join() === '200,409',
    accRaces.map((r) => r.status).join());
  const fin = accRaces.find((r) => r.status === 200);
  check('N-12', '정답 3항목 → perfect (끼워 넣은 verdict 무시)', fin?.json.verdict === 'perfect');
  check('N-13', '결과에 항목별 충족·진실·단서·미끼 해설', fin && Object.keys(fin.json.itemResults).length === 5 &&
    typeof fin.json.truth === 'string' && fin.json.clueExplanations.length === scenario.clues.length && fin.json.decoyExplanations.length === scenario.decoys.length);
  check('N-13', '결과에도 판정 키워드·답 규칙 없음', !['answerRules', 'final', 'keywords', 'groups', 'combos'].some((k) => allKeys(fin?.json).has(k)));
  const done = await call('GET', `/api/games/${gid}`, { token: A.token });
  check('X-18', '끝난 판 GET → done + 결과', done.json.phase === 'done' && done.json.verdict === 'perfect');
  expectStatus('X-28', '끝난 판에 질문 → 409', await q(A.token, gid, { question: '살인인가요?' }), 409);

  // 부분 해결·미제 + 중간 최종 추리(N-11) + 빈 칸(X-26)
  for (const [verdict, acc] of [['partial', ACC.partial], ['unsolved', ACC.unsolved]]) {
    const g = (await call('POST', '/api/games', { token: B.token, body: { scenarioId: SCENARIO_ID } })).json;
    for (let i = 0; i < 5; i += 1) await q(B.token, g.id, { question: '살인인가요?' });
    const f = await call('POST', `/api/games/${g.id}/finalize`, { token: B.token, body: { phase: 'done' } });
    check('N-11', `5턴에 최종 추리하기 → accusing (${verdict} 판)`, f.status === 200 && f.json.phase === 'accusing' && f.json.turn === 5);
    const r = await call('POST', `/api/games/${g.id}/accusation`, { token: B.token, body: acc });
    check('N-12', `${verdict === 'partial' ? '3항목' : '0~2항목'} → ${verdict}`, r.json?.verdict === verdict, r.json?.verdict);
  }
  const g3 = (await call('POST', '/api/games', { token: B.token, body: { scenarioId: SCENARIO_ID } })).json;
  check('N-15', '끝난 뒤 다시 시작 → 1턴부터 새 판', g3.turn === 0 && g3.remaining === 20);
  await call('POST', `/api/games/${g3.id}/finalize`, { token: B.token, body: {} });
  const empty = await call('POST', `/api/games/${g3.id}/accusation`, { token: B.token, body: {} });
  check('X-26', '빈 칸 최종 추리 → 미충족으로 unsolved', empty.json?.verdict === 'unsolved');
  const listB = (await call('GET', '/api/scenarios', { token: B.token })).json.find((x) => x.id === SCENARIO_ID);
  check('N-15', '목록에 이전 판 최고 판정(partial) 남음', listB.bestVerdict === 'partial' && listB.inProgressGameId === null, JSON.stringify(listB));

  return gid;
}

async function strongAndDifficultyChecks(A) {
  section('강한 힌트·난이도 (N-23, N-26)');
  for (const difficulty of ['easy', 'normal', 'hard']) {
    const lv = levelScenario(scenario, difficulty);
    // 진행 중 판이 있으면 같은 판이 돌아오므로 끝내고 시작
    const list = (await call('GET', '/api/scenarios', { token: A.token })).json.find((x) => x.id === SCENARIO_ID);
    if (list.inProgressGameId) {
      await call('POST', `/api/games/${list.inProgressGameId}/finalize`, { token: A.token, body: {} });
      await call('POST', `/api/games/${list.inProgressGameId}/accusation`, { token: A.token, body: {} });
    }
    const st0 = (await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID, difficulty } })).json;
    const id = st0.id;
    check('N-26', `${difficulty}: 시작 상태 난이도·힌트 칸·강한 힌트 수·비용·근접 사진 수`,
      st0.difficulty === difficulty && st0.hintsTotal === lv.hints.length && st0.strongHintsLeft === lv.strongHints.length &&
        st0.strongHintCost === lv.strongHintCost && st0.scenario.closeups.length === lv.closeups.length &&
        JSON.stringify(st0.hintTurns) === JSON.stringify(lv.hints.map((x) => x.afterTurn)),
      JSON.stringify({ d: st0.difficulty, h: st0.hintsTotal, s: st0.strongHintsLeft, c: st0.strongHintCost, cl: st0.scenario.closeups.length }));
    const resumed = (await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID, difficulty: difficulty === 'hard' ? 'easy' : 'hard' } })).json;
    check('N-26', `${difficulty}: 진행 중에 다른 난이도로 시작해도 그 판 난이도 그대로 (이어하기)`, resumed.id === id && resumed.difficulty === difficulty);
    const sh = await call('POST', `/api/games/${id}/strong-hints`, { token: A.token, body: { turn: 0 } });
    check('N-23', `${difficulty}: 강한 힌트 1개 → 남은 질문 ${lv.strongHintCost}번 감소`,
      sh.status === 200 && sh.json.state.remaining === 20 - lv.strongHintCost && sh.json.state.strongHints.length === 1,
      sh.text.slice(0, 120));
    check('S-16', `${difficulty}: 강한 힌트 응답에 잠긴 강한 힌트·정답 없음`, sh.status === 200 && leaks(sh.json, sh.json.state, difficulty).length === 0);
    let st = sh.json.state;
    while (st.strongHintsLeft > 0) {
      const r = await call('POST', `/api/games/${id}/strong-hints`, { token: A.token, body: {} });
      if (r.status !== 200) break;
      st = r.json.state;
    }
    expectStatus('N-23', `${difficulty}: 강한 힌트 ${lv.strongHints.length}개를 다 쓴 뒤 → 409`,
      await call('POST', `/api/games/${id}/strong-hints`, { token: A.token, body: {} }), 409);
    await call('POST', `/api/games/${id}/finalize`, { token: A.token, body: {} });
    const r = await call('POST', `/api/games/${id}/accusation`, { token: A.token, body: {} });
    check('N-26', `${difficulty}: 결과에 난이도`, r.json?.difficulty === difficulty);
  }
  // 남은 질문이 비용보다 적으면 꺼짐 (노멀: 19턴)
  const g = (await call('POST', '/api/games', { token: A.token, body: { scenarioId: SCENARIO_ID, difficulty: 'normal' } })).json;
  let st = g;
  while (st.turn < 19) st = (await call('POST', `/api/games/${g.id}/questions`, { token: A.token, body: { question: '살인인가요?' } })).json.state;
  expectStatus('N-23', '노멀 남은 질문 1번에서 강한 힌트 → 409', await call('POST', `/api/games/${g.id}/strong-hints`, { token: A.token, body: {} }), 409);
  const list = (await call('GET', '/api/scenarios', { token: A.token })).json.find((x) => x.id === SCENARIO_ID);
  check('N-26', '목록에 난이도별 최고 판정', list.bestVerdicts && typeof list.bestVerdicts === 'object' && 'easy' in list.bestVerdicts, JSON.stringify(list.bestVerdicts));
  return g.id;
}

async function dbChecks(A, B, gidA) {
  section('DB 직접 접근 (S-10, S-11, S-12)');
  const rest = (path, { token, method = 'GET', body } = {}) => fetch(`${cfg.supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: { apikey: cfg.publishableKey, Authorization: `Bearer ${token ?? cfg.publishableKey}`, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body ? JSON.stringify(body) : undefined,
  }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }));

  for (const t of ['games', 'game_questions']) {
    const r = await rest(`${t}?select=*`, { token: B.token });
    const ownCol = t === 'games' ? 'user_id' : null;
    const own = Array.isArray(r.json) && (ownCol ? r.json.every((row) => row.user_id === B.id) : true);
    const hasA = Array.isArray(r.json) && JSON.stringify(r.json).includes(gidA);
    check('S-10', `B 토큰으로 ${t} 조회 → 자기 행만 (${Array.isArray(r.json) ? r.json.length : r.status}행)`, r.status === 200 && own && !hasA);
  }
  const ins = await rest('games', { token: B.token, method: 'POST', body: { user_id: B.id, scenario_id: SCENARIO_ID } });
  check('S-11', `B 토큰 INSERT games → 거부 (${ins.status})`, ins.status >= 400);
  const insQ = await rest('game_questions', { token: B.token, method: 'POST', body: { game_id: gidA, turn: 99, question: 'x', answer: 'yes' } });
  check('S-11', `B 토큰 INSERT game_questions → 거부 (${insQ.status})`, insQ.status >= 400);
  const upd = await rest(`games?user_id=eq.${B.id}`, { token: B.token, method: 'PATCH', body: { turn: 0, verdict: 'perfect' } });
  check('S-11', `B 토큰 UPDATE 자기 games → 거부 또는 0행 (${upd.status})`, upd.status >= 400 || (Array.isArray(upd.json) && upd.json.length === 0));
  const del = await rest(`games?user_id=eq.${B.id}`, { token: B.token, method: 'DELETE' });
  check('S-11', `B 토큰 DELETE 자기 games → 거부 또는 0행 (${del.status})`, del.status >= 400 || (Array.isArray(del.json) && del.json.length === 0));
  const bGames = await rest('games?select=id', { token: B.token });
  check('S-11', 'UPDATE·DELETE 뒤 B 판 수 그대로 (3판)', Array.isArray(bGames.json) && bGames.json.length === 3, `${bGames.json?.length}`);

  for (const t of ['games', 'game_questions']) {
    const r = await rest(`${t}?select=*`);
    check('S-12', `공개 키만으로 ${t} → 0행 또는 거부 (${r.status})`, r.status >= 400 || (Array.isArray(r.json) && r.json.length === 0));
  }
  const gql = await fetch(`${cfg.supabaseUrl}/graphql/v1`, {
    method: 'POST',
    headers: { apikey: cfg.publishableKey, Authorization: `Bearer ${cfg.publishableKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '{ gamesCollection { edges { node { id } } } }' }),
  });
  const gqlText = await gql.text();
  check('S-12', `공개 키만으로 GraphQL games → 데이터 없음 (${gql.status})`, !gqlText.includes(gidA) && !/"node":\{"id"/.test(gqlText), gqlText.slice(0, 120));
}

async function headerChecks() {
  section('백엔드 헤더·CORS (S-29, S-31, S-32, S-36, D-06)');
  const good = await call('GET', '/api/health', { headers: { Origin: FRONT } });
  check('D-06', 'GET /api/health → { ok: true }', good.status === 200 && good.json?.ok === true);
  const hh = good.headers;
  check('S-32', 'CSP·nosniff·HSTS·X-Frame-Options',
    /frame-ancestors 'none'/.test(hh.get('content-security-policy') ?? '') && hh.get('x-content-type-options') === 'nosniff' &&
      Boolean(hh.get('strict-transport-security')) && hh.get('x-frame-options') === 'DENY');
  check('S-36', 'X-Powered-By 없음', hh.get('x-powered-by') === null);
  check('S-31', '허용 출처(프론트) → 그 출처 그대로 (* 아님)', hh.get('access-control-allow-origin') === FRONT);
  const evil = await call('GET', '/api/health', { headers: { Origin: EVIL_ORIGIN } });
  const evilPre = await call('OPTIONS', '/api/games', { headers: { Origin: EVIL_ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type' } });
  check('S-31', '허용 안 한 출처 → Allow-Origin 없음 (GET·사전 요청)',
    evil.headers.get('access-control-allow-origin') === null && evilPre.headers.get('access-control-allow-origin') === null);
  const dirty = errorResponses.filter(({ r }) => !isCleanError(r));
  check('S-29', `오류 응답 ${errorResponses.length}개 모두 { error } 하나, 스택·내부 정보 없음`, dirty.length === 0,
    dirty.slice(0, 3).map(({ label, r }) => `${label}: ${r.text.slice(0, 80)}`).join(' | '));
  check('S-06', '오류 응답에 토큰 없음', errorResponses.every(({ r }) => !/eyJ[A-Za-z0-9_-]{20,}\./.test(r.text)));
}

async function logoutCheck(A, saveFile) {
  section('로그아웃 뒤 이전 토큰 (S-05)');
  if (saveFile) {
    // 만료 확인용 토큰: 새로 로그인한 세션(로그아웃하지 않음)을 저장소 밖 파일에 둔다
    const sb = client();
    const { data, error } = await sb.auth.signInWithPassword({ email: A.email, password: A.password });
    if (error) throw error;
    writeFileSync(saveFile, JSON.stringify({ token: data.session.access_token, expiresAt: data.session.expires_at, api: API }));
    note('S-04', `만료 확인용 토큰을 저장함 (만료 ${new Date(data.session.expires_at * 1000).toISOString()}), 값은 출력 안 함`);
  }
  const old = A.token;
  const before = await call('GET', '/api/scenarios', { token: old });
  await A.sb.auth.signOut({ scope: 'global' });
  const after = await call('GET', '/api/scenarios', { token: old });
  const payload = JSON.parse(Buffer.from(old.split('.')[1], 'base64url').toString());
  check('S-05', `로그아웃 전 200 → 로그아웃(global) 뒤 이전 토큰 ${after.status}`, before.status === 200 && after.status === 401,
    `만료까지 ${Math.round(payload.exp - Date.now() / 1000)}초`);
  if (saveFile) note('S-05', 'global 로그아웃은 저장한 만료 확인용 세션도 끝내므로, 만료 확인은 --save-token만 따로 실행해 저장한다');
}

async function checkExpired(file) {
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  API = saved.api;
  const left = saved.expiresAt - Date.now() / 1000;
  section('만료 토큰 (S-04 만료)');
  if (left > 0) {
    console.log(`  아직 만료 전입니다 (${Math.ceil(left / 60)}분 남음). 그 뒤 다시 실행하세요.`);
    process.exit(2);
  }
  await waitForBackend();
  const r = await call('GET', '/api/scenarios', { token: saved.token });
  const r2 = await call('POST', '/api/games', { token: saved.token, body: { scenarioId: SCENARIO_ID } });
  check('S-04', `만료된 토큰 GET /api/scenarios → ${r.status}`, r.status === 401);
  check('S-04', `만료된 토큰 POST /api/games → ${r2.status}`, r2.status === 401);
}

async function saveOnly(file) {
  cfg = await readDeployedConfig();
  API = cfg.api;
  const C = await signUp('expiry');
  writeFileSync(file, JSON.stringify({ token: C.token, expiresAt: JSON.parse(Buffer.from(C.token.split('.')[1], 'base64url').toString()).exp, api: API }));
  const r = await (await waitForBackend(), call('GET', '/api/scenarios', { token: C.token }));
  console.log(`만료 확인용 계정 가입·토큰 저장 (지금 호출 ${r.status}). 계정: final-check-${tag}-expiry`);
}

// ---------------------------------------------------------------- 실행
const args = process.argv.slice(2);
const argOf = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
try {
  if (argOf('--check-expired')) {
    await checkExpired(argOf('--check-expired'));
  } else if (argOf('--save-token')) {
    await saveOnly(argOf('--save-token'));
    process.exit(0);
  } else {
    cfg = await readDeployedConfig();
    API = cfg.api;
    console.log(`프론트 ${FRONT}\n백엔드 ${API}\nSupabase ${cfg.supabaseUrl}`);
    const { r, ms } = await waitForBackend();
    note('X-29', `첫 /api/health 응답까지 ${Math.round(ms / 1000)}초 (${r.status})`);
    await frontChecks();
    const { A, B } = await authChecks();
    const gidA = await apiChecks(A, B);
    await strongAndDifficultyChecks(A);
    await dbChecks(A, B, gidA);
    await headerChecks();
    await logoutCheck(A, null);
  }
} catch (e) {
  failures.push(`실행 오류: ${e.message}`);
  console.log(`\n실행 오류: ${e.message}`);
}

console.log(`\n결과: 통과 ${passed}, 실패 ${failures.length}`);
for (const f of failures) console.log(`  실패 ${f}`);
if (notes.length) console.log('기록:');
for (const n of notes) console.log(`  ${n}`);
if (accounts.length) console.log(`점검 계정 ${accounts.length}개 (final-check-${tag}-*@${EMAIL_DOMAIN}) — Supabase에서 지울 것 (D-08)`);
process.exit(failures.length ? 1 : 0);
