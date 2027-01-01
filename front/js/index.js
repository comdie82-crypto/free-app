// 시나리오 목록 (홈)
import { USE_MOCK } from './config.js';
import { requireLogin, signOut, goToLogin } from './auth.js';
import { listScenarios, startGame, DIFFICULTY_LABEL } from './api.js';
import { $, el, showMessage } from './ui.js';
import { guestInfo, countAfterGuest } from './guest.js';
import { WAKE_EVENT, WAKE_TEXT } from './wake.js';

// 난이도 (WU-13, PRD 4.10). 숫자는 서버가 준 요약(difficulties)으로 쓰고, 한 줄 설명만 화면에 둔다.
const DIFFICULTY_BLURB = {
  easy: '힌트가 일찍 열리고, 확대하면 단서 위치가 은은히 보입니다.',
  normal: '기본 규칙입니다.',
  hard: '힌트가 적고 모호합니다. 단서는 사진을 직접 확대해 찾아야 합니다.',
};
// 이지 2단계부터는 위치 표시가 꺼진다 (stage)
const EASY_LATER = '힌트가 일찍 열립니다. 단계가 올라 단서 위치는 표시되지 않습니다.';
const DIFFICULTY_FALLBACK = [{ id: 'normal', label: '노멀' }]; // 난이도를 모르는 옛 서버
// 아래 최상위 await render()가 쓰므로 상수·상태는 그보다 먼저 선언한다 (const는 선언 전에 못 씀)
const labelOf = (id) => DIFFICULTY_LABEL[id] || id;
const levelsOf = (s) => (Array.isArray(s.difficulties) && s.difficulties.length ? s.difficulties : DIFFICULTY_FALLBACK);
let returnFocus = null; // 난이도 고르기를 닫을 때 돌아갈 버튼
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
    () => showMessage(message, WAKE_TEXT, 'info'),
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

// 어떤 사건인지는 시작한 뒤에만 알려 준다 (2026-12-22 사용자 결정). 제목·요약은 이 화면에 쓰지 않는다
const pickOne = (list) => list[Math.floor(Math.random() * list.length)] || null;

/** [게임 시작]이 고를 사건: 진행 중이 아니고 못 푼 변형이 남은 사건 가운데 가장 덜 푼 사건에서 무작위. 다 풀었으면 아무 사건 */
function nextCase(scenarios) {
  const free = scenarios.filter((s) => !s.inProgressGameId);
  const left = free.filter((s) => !s.progress?.master);
  const fresh = left.filter((s) => s.id !== guestInfo()?.scenarioId); // 맛보기로 해 본 사건은 나중에
  const open = fresh.length ? fresh : left;
  const solved = (s) => s.progress?.variantsSolved || 0;
  const least = Math.min(...open.map(solved));
  return pickOne(open.length ? open.filter((s) => solved(s) === least) : free);
}

/** 재수사할 사건: 모든 변형을 해결한 사건 가운데 재수사를 아직 못 끝낸 사건 먼저, 무작위 */
function coldCase(scenarios) {
  const ready = scenarios.filter((s) => !s.inProgressGameId && s.progress?.coldUnlocked);
  const left = ready.filter((s) => !s.progress.coldCleared);
  return pickOne(left.length ? left : ready);
}

function difficultyDetail(d) {
  if (!Number.isInteger(d.hintCount)) return '';
  const strong = d.strongHintCount > 0 ? `강한 힌트 ${d.strongHintCount}개(하나에 질문 ${d.strongHintCost}번)` : '강한 힌트 없음';
  // 사진에서 달라지는 점만 적는다: 이지는 살펴볼 곳 표시, 하드는 글자가 보이는 곳이 적음
  const picture = d.closeupSpots ? ' · 살펴볼 곳 표시' : d.id === 'hard' ? ' · 사진 속 글자 적음' : '';
  return `질문 20번 · 자동 힌트 ${d.hintCount}개 · ${strong}${picture}`;
}

function lock(on) {
  busy = on;
  allButtons().forEach((b) => { b.disabled = on; });
}

async function go(scenarioId, difficulty, errorBox, mode) {
  if (busy) return; // 연타 방지
  lock(true);
  showMessage(errorBox, '');
  const waking = () => showMessage(errorBox, WAKE_TEXT, 'info');
  window.addEventListener(WAKE_EVENT, waking);
  try {
    const state = await startGame(scenarioId, difficulty, mode);
    if (state.turn === 0) countAfterGuest();
    location.href = 'game.html?id=' + encodeURIComponent(state.id);
  } catch (err) {
    if (err.status === 401) return goToLogin();
    showMessage(errorBox, err.message);
    lock(false);
  } finally {
    window.removeEventListener(WAKE_EVENT, waking);
  }
}

/** 난이도 고르기를 연다. 모든 변형을 해결한 사건(cold)이 있으면 콜드케이스 재수사도 고를 수 있다 */
function openPanel(s, cold, from) {
  const choice = (id, title, blurb, detail, start) => {
    const b = el('button', { className: `difficulty-choice d-${id}`, attrs: { type: 'button' } }, [
      el('strong', { text: title }),
      el('span', { text: blurb, className: 'blurb' }),
      el('span', { text: detail, className: 'detail' }),
    ]);
    b.addEventListener('click', start);
    return b;
  };
  const errorBox = $('#difficultyMessage');
  const list = levelsOf(s).map((d) => {
    const stage = d.stage > 1 ? ` ${d.stage}단계` : '';
    const mark = d.recommended ? ' · 추천' : '';
    return choice(d.id, `${d.label || labelOf(d.id)}${stage}${mark}`, (d.id === 'easy' && d.stage > 1 ? EASY_LATER : DIFFICULTY_BLURB[d.id]) || '', difficultyDetail(d),
      () => go(s.id, d.id, errorBox));
  });
  if (cold) {
    list.unshift(choice('cold', '콜드케이스 재수사', '모두 해결한 사건을 더 적은 질문으로 다시 풉니다.',
      '질문 12번 · 자동 힌트 1개 · 강한 힌트 없음', () => go(cold.id, undefined, errorBox, 'cold')));
  }
  $('#difficultyChoices').replaceChildren(...list);
  showMessage(errorBox, '');
  returnFocus = from;
  showPanel(true);
}

function showPanel(on) {
  $('#actionCard').hidden = on;
  $('#startMessage').hidden = on;
  $('.howto').hidden = on; // 난이도를 고르는 동안 아래 내용은 숨긴다 (사용자 요청)
  $('#difficultyPanel').hidden = !on;
  (on ? $('#difficultyChoices button') : returnFocus)?.focus();
}

function renderStart(scenarios) {
  const open = $('#startBtn');
  $('#actionCard').hidden = false;
  open.addEventListener('click', () => {
    const next = nextCase(scenarios);
    if (next) return openPanel(next, coldCase(scenarios), open);
    // 모든 사건에 진행 중인 판이 있다 (사건마다 진행 중인 판은 하나, R11)
    showMessage($('#startMessage'), '진행 중인 사건을 먼저 끝내 주세요. [이어하기]로 이어서 할 수 있습니다.', 'info');
  });
  $('#difficultyBack').addEventListener('click', () => showPanel(false));
}

function renderResume(scenarios) {
  // 진행 중인 판은 난이도를 고르지 않고 바로 이어서 한다 (R11, R15).
  // 여러 판이면 마지막에 한 판으로 간다. 그 판을 끝내면 다음 판이 이어진다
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
