// 시나리오 목록 (홈)
import { USE_MOCK } from './config.js';
import { requireLogin, signOut, goToLogin } from './auth.js';
import { listScenarios, startGame, DIFFICULTY_LABEL } from './api.js';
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

// 첫 화면 (2026-12-21 사용자 결정): [게임 시작]·[이어하기]를 한 줄에 나란히.
// [게임 시작]을 누르면 그 줄을 숨기고 난이도 고르기(이지·노멀·하드)만 보여 준다. 이어하기는 이때 보이지 않는다.
function renderStart(scenarios) {
  const pool = drawPool(scenarios);
  const card = $('#actionCard');
  const open = $('#startBtn');
  const panel = $('#difficultyPanel');
  const choices = $('#difficultyChoices');
  card.hidden = false;
  if (!pool.length) {
    // 모든 사건에 진행 중인 판이 있다 (사건마다 진행 중인 판은 하나, R11).
    // 버튼은 늘 보이고, 누를 때 안내만 한다 (2026-12-21 사용자 요청)
    open.addEventListener('click', () =>
      showMessage($('#startMessage'), '진행 중인 사건을 먼저 끝내 주세요. [이어하기]로 이어서 할 수 있습니다.', 'info'));
    return;
  }
  // 난이도 설명은 후보 중 첫 사건 기준 (규칙은 사건마다 같다, PRD 4.11)
  for (const d of levelsOf(pool[0])) {
    const b = el('button', { className: `difficulty-choice d-${d.id}`, attrs: { type: 'button' } }, [
      el('strong', { text: d.label || labelOf(d.id) }),
      el('span', { text: DIFFICULTY_BLURB[d.id] || '', className: 'blurb' }),
      el('span', { text: difficultyDetail(d), className: 'detail' }),
    ]);
    b.addEventListener('click', () => go(pickRandom(drawPool(scenarios)).id, d.id, $('#difficultyMessage')));
    choices.append(b);
  }
  const showChoices = (on) => {
    card.hidden = on;
    $('#startMessage').hidden = on;
    $('.howto').hidden = on; // 난이도를 고르는 동안 아래 게임 설명('이렇게 풀어요')은 숨긴다 (사용자 요청)
    panel.hidden = !on;
    (on ? choices.querySelector('button') : open).focus();
  };
  open.addEventListener('click', () => showChoices(true));
  $('#difficultyBack').addEventListener('click', () => showChoices(false));
}

function renderResume(scenarios) {
  // 진행 중인 판은 난이도를 고르지 않고 바로 이어서 한다 (R11, R15).
  // 여러 판이면 마지막에 한 판으로 간다. 사건 제목·난이도는 보이지 않는다 (2026-12-21 사용자 결정)
  // 버튼은 진행 중인 판이 없어도 늘 보인다 (2026-12-21 사용자 요청). 없으면 누를 때 안내만 한다
  const playing = scenarios.filter((s) => s.inProgressGameId);
  const resume = $('#resumeBtn');
  if (!playing.length) {
    resume.addEventListener('click', () =>
      showMessage($('#startMessage'), '이어할 게임이 없습니다. [게임 시작]을 눌러 새 사건을 시작하세요.', 'info'));
    return;
  }
  const time = (s) => Date.parse(s.inProgressUpdatedAt || '') || 0;
  const last = playing.reduce((a, b) => (time(b) > time(a) ? b : a));
  resume.addEventListener('click', () => go(last.id, undefined, $('#startMessage')));
}
