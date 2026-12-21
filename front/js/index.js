// 시나리오 목록 (홈)
import { USE_MOCK } from './config.js';
import { requireLogin, signOut, goToLogin } from './auth.js';
import { listScenarios, startGame, VERDICT_LABEL, DIFFICULTY_LABEL } from './api.js';
import { $, el, showMessage } from './ui.js';

// 난이도 (WU-13, PRD 4.10). 숫자는 서버가 준 요약(difficulties)으로 쓰고, 한 줄 설명만 화면에 둔다.
const DIFFICULTY_BLURB = {
  easy: '힌트가 일찍 열리고, 확대하면 단서 위치가 은은히 보입니다.',
  normal: '기본 규칙입니다.',
  hard: '힌트가 적고 모호합니다. 단서는 사진을 직접 확대해 찾아야 합니다.',
};
const DIFFICULTY_FALLBACK = [{ id: 'normal', label: '노멀' }]; // 난이도를 모르는 옛 서버
// 아래 최상위 await render()가 쓰므로 상수·상태는 그보다 먼저 선언한다 (const는 선언 전에 못 씀)
const labelOf = (id) => DIFFICULTY_LABEL[id] || id;
const levelsOf = (s) => (Array.isArray(s.difficulties) && s.difficulties.length ? s.difficulties : DIFFICULTY_FALLBACK);
const isSolved = (s) => s.bestVerdict === 'perfect' || Object.values(s.bestVerdicts || {}).includes('perfect');
let busy = false;
const allButtons = () => [...document.querySelectorAll('main button')];

const session = await requireLogin();
if (session) {
  $('header').hidden = false;
  $('main').hidden = false;
  $('#mockBadge').hidden = !USE_MOCK;
  $('#userEmail').textContent = session.user.email;
  $('#logoutBtn').addEventListener('click', signOut);
  await render();
}

async function render() {
  const message = $('#listMessage');
  showMessage(message, '불러오는 중…', 'info');
  // X-29: 무료 백엔드가 잠들어 있으면 첫 응답이 30~60초 걸린다 → 3초가 넘으면 안내
  const slow = setTimeout(
    () => showMessage(message, '서버를 깨우는 중입니다… 처음 접속하면 최대 1분쯤 걸릴 수 있어요.', 'info'),
    3000,
  );
  let scenarios;
  try {
    scenarios = await listScenarios();
  } catch (err) {
    if (err.status === 401) return goToLogin();
    showMessage(message, err.message);
    return;
  } finally {
    clearTimeout(slow);
  }
  showMessage(message, scenarios.length ? '' : '아직 사건이 없습니다.');
  if (!scenarios.length) return;
  renderStart(scenarios);
  renderResume(scenarios);
  renderRecords(scenarios);
}

/**
 * 새 판으로 뽑을 사건 후보 (PRD 4.10, 2026-12-21 사용자 결정)
 * 진행 중인 판이 없는 사건 가운데 아직 '완벽 해결'하지 못한 사건. 모두 해결했으면 진행 중이 아닌 사건 전체.
 */
function drawPool(scenarios) {
  const free = scenarios.filter((s) => !s.inProgressGameId);
  const unsolved = free.filter((s) => !isSolved(s));
  return unsolved.length ? unsolved : free;
}

function pickRandom(list) {
  const r = new Uint32Array(1);
  crypto.getRandomValues(r);
  return list[r[0] % list.length];
}

function difficultyDetail(d) {
  if (!Number.isInteger(d.hintCount)) return '';
  const strong = d.strongHintCount > 0 ? `강한 힌트 ${d.strongHintCount}개(하나에 질문 ${d.strongHintCost}번)` : '강한 힌트 없음';
  // 사건마다 근접 사진 개수가 달라서 개수 대신 방식만 적는다 (사건은 시작 뒤에 정해짐)
  const closeups = d.closeupCount > 0 ? ` · 근접 사진${d.closeupSpots ? ', 위치 표시' : ''}` : '';
  return `질문 20번 · 자동 힌트 ${d.hintCount}개 · ${strong}${closeups}`;
}

function lock(on) {
  busy = on;
  allButtons().forEach((b) => { b.disabled = on; });
}

async function go(scenarioId, difficulty, errorBox) {
  if (busy) return; // 연타 방지
  lock(true);
  showMessage(errorBox, '');
  try {
    const state = await startGame(scenarioId, difficulty);
    location.href = 'game.html?id=' + encodeURIComponent(state.id);
  } catch (err) {
    if (err.status === 401) return goToLogin();
    showMessage(errorBox, err.message);
    lock(false);
  }
}

function renderStart(scenarios) {
  const pool = drawPool(scenarios);
  const card = $('#startCard');
  const open = $('#startBtn');
  const choices = $('#difficultyChoices');
  const error = $('#startMessage');
  card.hidden = false;
  if (!pool.length) {
    // 모든 사건에 진행 중인 판이 있다 (사건마다 진행 중인 판은 하나, R11)
    open.hidden = true;
    showMessage(error, '모든 사건이 진행 중입니다. 아래에서 이어서 해 주세요.', 'info');
    return;
  }
  // 난이도 설명은 후보 중 첫 사건 기준 (규칙은 사건마다 같다, PRD 4.11)
  for (const d of levelsOf(pool[0])) {
    const b = el('button', { className: `difficulty-choice d-${d.id}`, attrs: { type: 'button' } }, [
      el('strong', { text: d.label || labelOf(d.id) }),
      el('span', { text: DIFFICULTY_BLURB[d.id] || '', className: 'blurb' }),
      el('span', { text: difficultyDetail(d), className: 'detail' }),
    ]);
    b.addEventListener('click', () => go(pickRandom(drawPool(scenarios)).id, d.id, error));
    choices.append(b);
  }
  open.addEventListener('click', () => {
    choices.hidden = !choices.hidden;
    open.setAttribute('aria-expanded', String(!choices.hidden));
    open.textContent = choices.hidden ? '게임 시작' : '난이도를 고르세요';
  });
}

function renderResume(scenarios) {
  const playing = scenarios.filter((s) => s.inProgressGameId);
  if (!playing.length) return;
  const list = $('#resumeList');
  const error = el('p', { className: 'message', attrs: { role: 'alert' } });
  for (const s of playing) {
    // 진행 중인 판은 난이도를 고르지 않고 바로 이어서 한다 (R11, R15)
    const text = `이어하기 · ${s.title}${s.inProgressDifficulty ? ` (${labelOf(s.inProgressDifficulty)})` : ''}`;
    const b = el('button', { text, attrs: { type: 'button' } });
    b.addEventListener('click', () => go(s.id, undefined, error));
    list.append(b);
  }
  list.append(error);
  $('#resumeCard').hidden = false;
}

function renderRecords(scenarios) {
  const items = scenarios.map((s) => {
    const bests = s.bestVerdicts || {};
    const line = levelsOf(s)
      .filter((d) => bests[d.id])
      .map((d) => `${labelOf(d.id)} ${VERDICT_LABEL[bests[d.id]] || bests[d.id]}`)
      .join(' · ');
    const record = line || (s.bestVerdict ? VERDICT_LABEL[s.bestVerdict] || s.bestVerdict : '아직 해 보지 않았습니다');
    return el('li', {}, [el('span', { text: s.title, className: 'record-title' }), el('span', { text: record, className: 'muted' })]);
  });
  $('#recordList').replaceChildren(...items);
  $('#recordCard').hidden = false;
}
