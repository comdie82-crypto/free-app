// WU-15 추가 시나리오 API 스모크 — 로컬 Supabase가 켜져 있고 back/.env가 있어야 한다.
// 실행: node back/test/extra-scenarios.smoke.mjs
//
// 하는 일: 테스트 사용자 1명을 만들고 서버를 별도 포트로 띄워 → 사건 목록에 3개가 보이는지,
// 사건마다 새 판 시작·질문·이어하기(GET·다시 POST)·정답 비노출, 미술관·열차는 노멀 한 판을 해결(perfect)까지,
// 하드 판은 근접 사진 4곳·부분 해결(partial)을 확인한 뒤 → 사용자와 서버를 정리한다. 비밀 키·토큰 값은 출력하지 않는다.

import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

import { readConfig, loadEnvFile } from '../src/config.js';
import { loadAllScenarios } from '../src/scenarios.js';

const BACK_DIR = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 3000 + 800 + Math.floor(Math.random() * 90);
const BASE = `http://127.0.0.1:${PORT}`;
const ORIGIN = 'http://localhost:5173';

loadEnvFile();
const config = readConfig({ ...process.env, ALLOWED_ORIGINS: ORIGIN, PORT: String(PORT) });
const scenarios = loadAllScenarios();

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

async function rawCall(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* JSON 아님 */
  }
  return { status: res.status, json, text };
}

/** WU-17: 이 스크립트는 첫 변형(base)·1단계의 내용을 확인한다 → 새 판을 만들면 DB에서 고정하고 상태를 다시 읽는다 */
async function call(method, path, opts = {}) {
  const res = await rawCall(method, path, opts);
  if (method !== 'POST' || path !== '/api/games' || res.status !== 201) return res;
  const { error } = await admin.from('games').update({ variant_id: 'base', stage: 1 }).eq('id', res.json.id);
  if (error) throw new Error(`첫 변형 고정 실패: ${error.message}`);
  return { ...(await rawCall('GET', `/api/games/${res.json.id}`, { token: opts.token })), status: 201 };
}

/** 게임 중 응답에 정답·해설·키워드가 들어 있지 않은지 */
function leaks(payload, s) {
  const text = JSON.stringify(payload);
  const problems = [];
  for (const k of ['answerRules', 'final', 'truth', 'clueExplanations', 'decoyExplanations', 'verdict']) {
    if (text.includes(`"${k}"`)) problems.push(k);
  }
  if (text.includes(s.truth.slice(0, 30))) problems.push('진실 문장');
  for (const c of [...s.clues, ...s.decoys]) if (text.includes(c.explanation.slice(0, 30))) problems.push(`해설 ${c.name}`);
  return problems;
}

const admin = createClient(config.supabaseUrl, config.supabaseSecretKey, { auth: { persistSession: false, autoRefreshToken: false } });
const createdUsers = [];
async function makeUser() {
  const email = `smoke-wu15-${randomBytes(4).toString('hex')}@test.local`;
  const password = `Aa1${randomBytes(12).toString('hex')}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`테스트 사용자 생성 실패: ${error.message}`);
  createdUsers.push(data.user.id);
  const client = createClient(config.supabaseUrl, config.supabaseSecretKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const signed = await client.auth.signInWithPassword({ email, password });
  if (signed.error) throw new Error(`테스트 사용자 로그인 실패: ${signed.error.message}`);
  return signed.data.session.access_token;
}

let server;
let serverLog = '';
async function startServer() {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: BACK_DIR,
    env: { ...process.env, PORT: String(PORT), ALLOWED_ORIGINS: ORIGIN },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  server.stdout.on('data', (d) => (serverLog += d));
  server.stderr.on('data', (d) => (serverLog += d));
  for (let i = 0; i < 150; i += 1) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return;
    } catch {
      /* 아직 안 뜸 */
    }
    if (server.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`서버가 뜨지 않았습니다:\n${serverLog}`);
}

const PLAYS = {
  'cafe-after-hours': {
    questions: [['살인인가요?', 'yes']],
  },
  'museum-after-close': {
    questions: [['혼자 헛디뎠나요?', 'no'], ['그림이 가짜인가요?', 'yes'], ['계단에서 떨어졌나요?', 'partial'], ['입장료는 얼마인가요?', 'irrelevant']],
    perfect: { culprit: '복원가 강도현', motive: '가짜 그림을 들켜서', method: '계단에서 밀었다', cover: '불을 꺼서 사고처럼 꾸몄다', contradiction: '물감 묻은 복원실 장갑' },
    partial: { culprit: '강도현', motive: '가짜 그림을 들켜서', method: '모르겠다', contradiction: '장갑' },
  },
  'night-train': {
    questions: [['심장병으로 죽었나요?', 'no'], ['단추가 단서인가요?', 'yes'], ['회사와 관계가 있나요?', 'partial'], ['창밖에 산이 보이나요?', 'irrelevant']],
    perfect: { culprit: '동생 최명수', motive: '형 대신 감옥에 갔는데 약속을 안 지켜서', method: '쿠션으로 숨을 막았다', cover: '약통을 엎어 놓았다', contradiction: '이름이 새겨진 단추' },
    partial: { culprit: '최명수', motive: '형 대신 감옥에 갔는데 약속을 안 지켜서', method: '모르겠다', contradiction: '단추' },
  },
};

async function run() {
  await startServer();
  const token = await makeUser();
  console.log(`서버 ${BASE}, 테스트 사용자 1명 준비`);

  console.log('\n⑥ 사건 목록');
  const list = await call('GET', '/api/scenarios', { token });
  const ids = (list.json ?? []).map((x) => x.id).sort();
  check('목록에 모든 사건', list.status === 200 && ids.join() === [...scenarios.keys()].sort().join(), ids.join());
  check('목록에 제목이 보임', ['마감 후 카페', '폐관 후 미술관', '야간 열차'].every((t) => list.text.includes(t)));

  for (const [id, play] of Object.entries(PLAYS)) {
    const s = scenarios.get(id);
    console.log(`\n[${id}] 시작·질문·이어하기`);
    const start = await call('POST', '/api/games', { token, body: { scenarioId: id, difficulty: 'normal' } });
    check('새 판 → 201', start.status === 201, start.text.slice(0, 120));
    const gameId = start.json?.id;
    check('그림 경로·장면 설명·근접 사진', start.json?.scenario?.image === s.image && start.json.scenario.sceneText === s.sceneText && start.json.scenario.closeups.length === s.closeups.length);
    check('새 판 응답에 정답·해설 없음', leaks(start.json, s).length === 0, leaks(start.json, s).join(', '));

    for (const [q, expected] of play.questions) {
      const r = await call('POST', `/api/games/${gameId}/questions`, { token, body: { question: q } });
      check(`질문 "${q}" → ${expected}`, r.status === 200 && r.json?.answer === expected, `${r.status} ${r.json?.answer}`);
      if (r.json) check('  질문 응답에 정답·해설 없음', leaks(r.json, s).length === 0, leaks(r.json, s).join(', '));
    }

    const listMid = await call('GET', '/api/scenarios', { token });
    const row = listMid.json?.find((x) => x.id === id);
    check('목록에 진행 중인 판(이어하기)과 난이도', row?.inProgressGameId === gameId && row?.inProgressDifficulty === 'normal');
    const counted = play.questions.filter(([, a]) => a !== 'irrelevant').length; // 못 알아들은 질문은 세지 않는다 (R2)
    const resumed = await call('GET', `/api/games/${gameId}`, { token });
    check('이어하기 GET → 같은 판, 턴·기록 그대로', resumed.status === 200 && resumed.json.turn === counted && resumed.json.history.length === counted);
    const again = await call('POST', '/api/games', { token, body: { scenarioId: id, difficulty: 'hard' } });
    check('같은 사건 다시 시작 → 진행 중인 판(200, 노멀 그대로)', again.status === 200 && again.json.id === gameId && again.json.difficulty === 'normal');

    if (!play.perfect) continue;
    const fin = await call('POST', `/api/games/${gameId}/finalize`, { token, body: {} });
    check('최종 추리 단계로', fin.status === 200 && fin.json.phase === 'accusing', `${fin.status} ${fin.json?.phase}`);
    const acc = await call('POST', `/api/games/${gameId}/accusation`, { token, body: play.perfect });
    check('정답 입력 → 해결(perfect)', acc.status === 200 && acc.json.verdict === 'perfect', `${acc.status} ${acc.json?.verdict}`);
    check('결과에 진실·단서 4개·미끼 3개 해설', acc.json?.truth === s.truth && acc.json.clueExplanations.length === 4 && acc.json.decoyExplanations.length === 3);

    console.log(`[${id}] 하드 판`);
    const hard = await call('POST', '/api/games', { token, body: { scenarioId: id, difficulty: 'hard' } });
    check('하드 새 판 → 201, 근접 사진 4곳·강한 힌트 비용 3', hard.status === 201 && hard.json.difficulty === 'hard' && hard.json.scenario.closeups.length === 4 && hard.json.strongHintCost === 3,
      `${hard.status} ${hard.json?.scenario?.closeups?.length}`);
    const sh = await call('POST', `/api/games/${hard.json.id}/strong-hints`, { token, body: {} });
    check('하드 강한 힌트 1개 → 질문 3번 차감', sh.status === 200 && sh.json.state?.turn === 3 && sh.json.state?.strongHints.length === 1, `${sh.status} ${sh.text.slice(0, 120)}`);
    await call('POST', `/api/games/${hard.json.id}/finalize`, { token, body: {} });
    const accP = await call('POST', `/api/games/${hard.json.id}/accusation`, { token, body: play.partial });
    check('범인 + 한 항목 → 부분 해결(partial)', accP.status === 200 && accP.json.verdict === 'partial', `${accP.status} ${accP.json?.verdict}`);

    const listEnd = await call('GET', '/api/scenarios', { token });
    const rowEnd = listEnd.json?.find((x) => x.id === id);
    check('난이도별 최고 판정 기록 (노멀 perfect, 하드 partial)', rowEnd?.bestVerdicts?.normal === 'perfect' && rowEnd?.bestVerdicts?.hard === 'partial', JSON.stringify(rowEnd?.bestVerdicts));
  }
}

try {
  await run();
} catch (err) {
  failures.push(err.message);
  console.log(`\n실행 오류: ${err.message}`);
} finally {
  if (server && server.exitCode === null) server.kill();
  for (const id of createdUsers) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) console.log(`  (정리) 테스트 사용자 삭제 실패: ${error.message}`);
  }
}
console.log(`\n통과 ${passed}, 실패 ${failures.length}`);
process.exit(failures.length ? 1 : 0);
