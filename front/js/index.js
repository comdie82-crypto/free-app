// 시나리오 목록 (홈)
import { USE_MOCK } from './config.js';
import { requireLogin, signOut, goToLogin } from './auth.js';
import { listScenarios, startGame, VERDICT_LABEL } from './api.js';
import { $, el, showMessage } from './ui.js';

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
  let scenarios;
  try {
    scenarios = await listScenarios();
  } catch (err) {
    if (err.status === 401) return goToLogin();
    showMessage(message, err.message);
    return;
  }
  showMessage(message, scenarios.length ? '' : '아직 사건이 없습니다.');
  list.replaceChildren(...scenarios.map(card));
}

function card(s) {
  const status = s.inProgressGameId
    ? '진행 중인 판이 있습니다'
    : s.bestVerdict
      ? `최고 판정: ${VERDICT_LABEL[s.bestVerdict] || s.bestVerdict}`
      : '아직 해 보지 않았습니다';
  const button = el('button', { text: s.inProgressGameId ? '이어하기' : s.bestVerdict ? '새 판 시작' : '시작하기' });
  const error = el('p', { className: 'message', attrs: { role: 'alert' } });
  button.addEventListener('click', async () => {
    if (button.disabled) return; // 연타 방지
    button.disabled = true;
    showMessage(error, '');
    try {
      const state = await startGame(s.id);
      location.href = 'game.html?id=' + encodeURIComponent(state.id);
    } catch (err) {
      if (err.status === 401) return goToLogin();
      showMessage(error, err.message);
      button.disabled = false;
    }
  });
  return el('li', { className: 'card' }, [
    el('h2', { text: s.title }),
    el('p', { text: status, className: 'muted' }),
    button,
    error,
  ]);
}
