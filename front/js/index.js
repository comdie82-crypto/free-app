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
  renderCases(scenarios);
}

/** [게임 시작]이 고를 사건: 서버 추천(미해결 변형 우선). 추천이 없는 옛 서버면 진행 중이 아닌 첫 사건 */
function recommendedCase(scenarios) {
  return scenarios.find((s) => s.recommended) || scenarios.find((s) => !s.inProgressGameId) || null;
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

async function go(scenarioId, difficulty, errorBox, mode) {
  if (busy) return; // 연타 방지
  lock(true);
  showMessage(errorBox, '');
  try {
    const state = await startGame(scenarioId, difficulty, mode);
    location.href = 'game.html?id=' + encodeURIComponent(state.id);
  } catch (err) {
    if (err.status === 401) return goToLogin();
    showMessage(errorBox, err.message);
    lock(false);
  }
}

/** 난이도 고르기를 연다. 모든 변형을 해결한 사건이면 콜드케이스 재수사도 고를 수 있다 */
function openPanel(s, from) {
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
  if (s.progress?.coldUnlocked) {
    list.unshift(choice('cold', '콜드케이스 재수사', '모두 해결한 사건을 더 적은 질문으로 다시 풉니다.',
      '질문 12번 · 자동 힌트 1개 · 강한 힌트 없음', () => go(s.id, undefined, errorBox, 'cold')));
  }
  $('#difficultyTitle').textContent = `${s.title} — 난이도를 고르세요`;
  $('#difficultyChoices').replaceChildren(...list);
  showMessage(errorBox, '');
  returnFocus = from;
  showPanel(true);
}

function showPanel(on) {
  $('#actionCard').hidden = on;
  $('#startMessage').hidden = on;
  $('#caseFiles').hidden = on;
  $('.howto').hidden = on; // 난이도를 고르는 동안 아래 내용은 숨긴다 (사용자 요청)
  $('#difficultyPanel').hidden = !on;
  (on ? $('#difficultyChoices button') : returnFocus)?.focus();
}

function renderStart(scenarios) {
  const open = $('#startBtn');
  $('#actionCard').hidden = false;
  open.addEventListener('click', () => {
    const next = recommendedCase(scenarios);
    if (next) return openPanel(next, open);
    // 모든 사건에 진행 중인 판이 있다 (사건마다 진행 중인 판은 하나, R11)
    showMessage($('#startMessage'), '진행 중인 사건을 먼저 끝내 주세요. [이어하기]로 이어서 할 수 있습니다.', 'info');
  });
  $('#difficultyBack').addEventListener('click', () => showPanel(false));
}

// 사건 파일: 카드 하나가 버튼 하나. 진행 중이면 이어서, 아니면 난이도 고르기로 간다
function renderCases(scenarios) {
  const solved = scenarios.reduce((n, s) => n + (s.progress?.variantsSolved || 0), 0);
  const total = scenarios.reduce((n, s) => n + (s.progress?.variantsTotal || 0), 0);
  $('#caseTotal').textContent = total ? `${solved}/${total} 해결` : '';
  $('#caseList').replaceChildren(...scenarios.map((s) => el('li', {}, [caseCard(s)])));
  $('#caseFiles').hidden = false;
}

function caseCard(s) {
  const p = s.progress;
  const badge = (text, kind) => el('span', { text, className: `case-badge b-${kind}` });
  const badges = [];
  if (s.inProgressGameId) badges.push(badge(s.inProgressMode === 'cold' ? '재수사 중' : '진행 중', 'playing'));
  else if (s.recommended) badges.push(badge('추천', 'next'));
  if (p) {
    badges.push(badge(`${p.variantsSolved}/${p.variantsTotal} 해결`, p.variantsSolved ? 'some' : 'none'));
    if (p.master) badges.push(badge('마스터', 'master'));
    if (p.coldCleared) badges.push(badge('재수사 완료', 'cold'));
    if (p.best) badges.push(badge(`최고 질문 ${p.best.turns} · 힌트 ${p.best.hints}`, 'best'));
  }
  const card = el('button', { className: 'case-card', attrs: { type: 'button' } }, [
    el('strong', { text: s.title }),
    ...(s.summary ? [el('span', { text: s.summary, className: 'case-summary' })] : []),
    el('span', { className: 'case-badges' }, badges),
  ]);
  card.addEventListener('click', () => (s.inProgressGameId ? go(s.id, undefined, $('#startMessage')) : openPanel(s, card)));
  return card;
}

function renderResume(scenarios) {
  // 진행 중인 판은 난이도를 고르지 않고 바로 이어서 한다 (R11, R15).
  // 여러 판이면 마지막에 한 판으로 간다. 다른 판은 아래 사건 파일에서 이어 간다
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
