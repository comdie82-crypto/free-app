// 게임 화면: 질문 → 최종 추리 → 결과. 규칙 판단은 모두 서버(목업 포함)가 하고,
// 이 파일은 서버가 준 공개 상태를 그리기만 한다.
import { USE_MOCK } from './config.js';
import { requireLogin, signOut, goToLogin } from './auth.js';
import { getGame, askQuestion, finalizeGame, submitAccusation, ANSWER_LABEL, VERDICT_LABEL } from './api.js';
import { $, el, showMessage, showOnly } from './ui.js';

const HINT_TURNS = [3, 5, 7, 9]; // PRD R5 (공개 규칙)
const MAX_LEN = 200;
const ITEM_LABEL = { culprit: '범인', method: '범행 방식', contradiction: '결정적 모순' };
const PHASE_LABEL = { asking: '질문 중', accusing: '최종 추리', done: '종료' };

const gameId = new URLSearchParams(location.search).get('id') || '';
const message = $('#gameMessage');
const mainSections = [$('#loading'), $('#notFound'), $('#game')];
let state = null;
let busy = false; // 요청 하나가 끝나기 전에는 다음 요청을 보내지 않는다 (연타 방지)

const session = await requireLogin();
if (session) {
  $('header').hidden = false;
  $('main').hidden = false;
  $('#mockBadge').hidden = !USE_MOCK;
  $('#logoutBtn').addEventListener('click', signOut);
  bindEvents();
  await load();
}

async function load(infoText = '') {
  if (!gameId) return showOnly(mainSections, $('#notFound')); // X-16 (id=)
  try {
    render(await getGame(gameId));
    showMessage(message, infoText, 'info');
  } catch (err) {
    handleError(err);
  }
}

function handleError(err) {
  if (err.status === 401) return goToLogin();
  if (err.status === 404) return showOnly(mainSections, $('#notFound'));
  if (err.status === 409) return load(err.message); // 다른 탭 등으로 단계가 바뀜 → 최신 상태로
  showMessage(message, err.message || '잠시 후 다시 시도하세요.');
}

/** 요청 하나를 잠금 상태로 실행한다. */
async function run(button, task) {
  if (busy) return;
  busy = true;
  button.disabled = true;
  try {
    await task();
  } catch (err) {
    handleError(err);
  } finally {
    busy = false;
    button.disabled = false;
  }
}

function bindEvents() {
  const question = $('#question');
  question.addEventListener('input', () => {
    $('#counter').textContent = `${question.value.length}/${MAX_LEN}`;
  });
  // Enter로 보내기, Shift+Enter는 줄바꿈 (한글 조합 중 Enter는 무시)
  question.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      $('#askForm').requestSubmit();
    }
  });

  $('#askForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    const text = question.value;
    if (text.trim() === '') return showMessage(message, '질문을 입력하세요'); // X-20
    if (text.length > MAX_LEN) return showMessage(message, `질문은 ${MAX_LEN}자까지 쓸 수 있습니다`); // X-21
    run($('#askBtn'), async () => {
      const res = await askQuestion(gameId, text);
      question.value = '';
      $('#counter').textContent = `0/${MAX_LEN}`;
      $('#lastQuestion').textContent = text;
      $('#lastAnswerText').textContent = ANSWER_LABEL[res.answer] || res.answer;
      $('#lastAnswer').hidden = false;
      render(res.state);
      const notes = [];
      if (res.newHint) notes.push(`힌트 ${res.newHint.no}/4가 열렸습니다.`);
      if (res.state.phase === 'accusing') notes.push('질문 10번을 모두 썼습니다. 최종 추리를 입력하세요.');
      showMessage(message, notes.join(' '), 'info');
    });
  });

  $('#finalizeBtn').addEventListener('click', () => {
    if (busy) return;
    if (!confirm('최종 추리로 넘어가면 다시 질문할 수 없습니다. 넘어갈까요?')) return;
    run($('#finalizeBtn'), async () => {
      render(await finalizeGame(gameId));
      showMessage(message, '');
    });
  });

  $('#accuseForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (busy) return;
    const values = {
      culprit: $('#culprit').value,
      method: $('#method').value,
      contradiction: $('#contradiction').value,
    };
    if (Object.values(values).some((v) => v.length > MAX_LEN)) {
      return showMessage(message, `각 칸은 ${MAX_LEN}자까지 쓸 수 있습니다`);
    }
    // K5: 빈 칸은 확인 후 미충족으로 판정
    if (Object.values(values).some((v) => v.trim() === '') && !confirm('빈 칸이 있습니다. 그대로 제출할까요?')) return;
    run($('#accuseBtn'), async () => {
      render(await submitAccusation(gameId, values));
      showMessage(message, '');
      $('#resultSection').scrollIntoView({ block: 'start' });
    });
  });

  const dialog = $('#zoomDialog');
  $('#zoomBtn').addEventListener('click', () => dialog.showModal());
  $('#zoomClose').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // 바깥(배경) 누르면 닫기
  });
}

function render(next) {
  state = next;
  showOnly(mainSections, $('#game'));
  document.title = `${state.scenario.title} — 그림 추리 게임`;

  $('#turnText').textContent = `${state.turn}/${state.maxTurns}`;
  $('#remainingText').textContent = String(state.remaining);
  $('#phaseText').textContent = PHASE_LABEL[state.phase] || '';
  $('#title').textContent = state.scenario.title;
  $('#intro').textContent = state.scenario.intro;
  for (const img of [$('#sceneImg'), $('#zoomImg')]) {
    if (img.getAttribute('src') !== state.scenario.image) img.src = state.scenario.image;
    img.alt = state.scenario.sceneText || '사건 그림';
  }

  $('#askSection').hidden = state.phase !== 'asking';
  $('#accuseSection').hidden = state.phase !== 'accusing';
  $('#resultSection').hidden = state.phase !== 'done';
  $('#question').disabled = state.phase !== 'asking';

  const upcoming = HINT_TURNS.find((t) => t > state.turn);
  $('#nextHint').textContent = upcoming ? `다음 힌트는 ${upcoming}번째 질문 뒤에 열립니다.` : '';

  $('#hintList').replaceChildren(
    ...state.hints.map((h) =>
      el('li', { className: 'hint' }, [el('strong', { text: `힌트 ${h.no}/4 ` }), el('span', { text: h.text })]),
    ),
  );
  $('#noHints').hidden = state.hints.length > 0;
  $('#noHints').textContent =
    state.phase === 'asking'
      ? '아직 열린 힌트가 없습니다. 3·5·7·9번째 질문 뒤에 자동으로 열립니다.'
      : '열린 힌트가 없습니다.';

  $('#historyList').replaceChildren(
    ...[...state.history].reverse().map((h) =>
      el('li', {}, [
        el('span', { text: `${h.turn}턴`, className: 'turn' }),
        el('span', { text: h.question, className: 'q' }), // 사용자 입력 → textContent
        el('strong', { text: ANSWER_LABEL[h.answer] || h.answer, className: `answer a-${h.answer}` }),
      ]),
    ),
  );
  $('#noHistory').hidden = state.history.length > 0;

  if (state.phase === 'done') renderResult();
}

function renderResult() {
  $('#verdictText').textContent = VERDICT_LABEL[state.verdict] || state.verdict;
  $('#verdictText').className = `verdict v-${state.verdict}`;
  $('#itemResults').replaceChildren(
    ...Object.keys(ITEM_LABEL).map((key) => {
      const met = Boolean(state.itemResults && state.itemResults[key]);
      const mine = state.accusation ? state.accusation[key] : '';
      return el('li', {}, [
        el('strong', { text: `${ITEM_LABEL[key]}: ${met ? '충족' : '미충족'}`, className: met ? 'ok' : 'ng' }),
        el('div', { text: `내 답: ${mine && mine.trim() ? mine : '(빈 칸)'}`, className: 'muted' }),
      ]);
    }),
  );
  $('#truthText').textContent = state.truth;
  const explain = (list) =>
    (list || []).map((c) => el('li', {}, [el('strong', { text: c.name }), el('span', { text: ` — ${c.explanation}` })]));
  $('#clueList').replaceChildren(...explain(state.clueExplanations));
  $('#decoyList').replaceChildren(...explain(state.decoyExplanations));
}
