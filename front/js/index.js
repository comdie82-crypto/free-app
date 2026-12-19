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
  const list = $('#scenarioList');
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
  list.replaceChildren(...scenarios.map(card));
}

function difficultyDetail(d) {
  if (!Number.isInteger(d.hintCount)) return '';
  const strong = d.strongHintCount > 0 ? `강한 힌트 ${d.strongHintCount}개(하나에 질문 ${d.strongHintCost}번)` : '강한 힌트 없음';
  const closeups = d.closeupCount > 0 ? ` · 근접 사진 ${d.closeupCount}곳${d.closeupSpots ? ', 위치 표시' : ''}` : '';
  return `질문 20번 · 자동 힌트 ${d.hintCount}개 · ${strong}${closeups}`;
}

function card(s) {
  const levels = Array.isArray(s.difficulties) && s.difficulties.length ? s.difficulties : DIFFICULTY_FALLBACK;
  const labelOf = (id) => DIFFICULTY_LABEL[id] || id;
  const bests = s.bestVerdicts || {};
  const bestLine = levels
    .filter((d) => bests[d.id])
    .map((d) => `${labelOf(d.id)} ${VERDICT_LABEL[bests[d.id]] || bests[d.id]}`)
    .join(' · ');
  const status = s.inProgressGameId
    ? `진행 중인 판이 있습니다${s.inProgressDifficulty ? ` (난이도 ${labelOf(s.inProgressDifficulty)})` : ''}${bestLine ? ` · 최고 판정: ${bestLine}` : ''}`
    : bestLine
      ? `최고 판정: ${bestLine}`
      : s.bestVerdict
        ? `최고 판정: ${VERDICT_LABEL[s.bestVerdict] || s.bestVerdict}`
        : '아직 해 보지 않았습니다';
  const error = el('p', { className: 'message', attrs: { role: 'alert' } });
  const buttons = [];

  async function go(difficulty) {
    if (buttons.some((b) => b.disabled)) return; // 연타 방지
    buttons.forEach((b) => { b.disabled = true; });
    showMessage(error, '');
    try {
      const state = await startGame(s.id, difficulty);
      location.href = 'game.html?id=' + encodeURIComponent(state.id);
    } catch (err) {
      if (err.status === 401) return goToLogin();
      showMessage(error, err.message);
      buttons.forEach((b) => { b.disabled = false; });
    }
  }

  const children = [el('h2', { text: s.title }), el('p', { text: status, className: 'muted' })];
  if (s.inProgressGameId) {
    // 진행 중인 판은 난이도를 고르지 않고 바로 이어서 한다 (R11, R15)
    const resume = el('button', { text: '이어하기' });
    resume.addEventListener('click', () => go());
    buttons.push(resume);
    children.push(resume);
  } else {
    const choices = el('div', { className: 'difficulty-choices', attrs: { role: 'group', 'aria-label': '난이도 고르기' } });
    for (const d of levels) {
      const b = el('button', { className: `difficulty-choice d-${d.id}`, attrs: { type: 'button' } }, [
        el('strong', { text: d.label || labelOf(d.id) }),
        el('span', { text: DIFFICULTY_BLURB[d.id] || '', className: 'blurb' }),
        el('span', { text: difficultyDetail(d), className: 'detail' }),
      ]);
      b.addEventListener('click', () => go(d.id));
      buttons.push(b);
      choices.append(b);
    }
    choices.hidden = true;
    const open = el('button', { text: s.bestVerdict ? '새 판 시작' : '시작하기', attrs: { 'aria-expanded': 'false' } });
    open.addEventListener('click', () => {
      choices.hidden = !choices.hidden;
      open.setAttribute('aria-expanded', String(!choices.hidden));
      open.textContent = choices.hidden ? (s.bestVerdict ? '새 판 시작' : '시작하기') : '난이도를 고르세요';
    });
    children.push(open, choices);
  }
  children.push(error);
  return el('li', { className: 'card' }, children);
}
