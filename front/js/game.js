// 게임 화면 (PRD 4.9): 전체 화면 현장 사진 + 진행자 하린 + 수첩 → 최종 추리 → 결과.
// 규칙 판단(답, 턴, 힌트, 강한 힌트 가능 여부, 판정)은 모두 서버(목업 포함)가 하고,
// 이 파일은 서버가 준 공개 상태를 그리기만 한다. 사용자 입력은 textContent로만 넣는다.
import { USE_MOCK } from './config.js';
import { requireLogin, signOut, goToLogin } from './auth.js';
import { isGuestGame, markGuestDone, forgetGuest } from './guest.js';
import { shareResult } from './share.js';
import {
  getGame,
  askQuestion,
  useStrongHint,
  finalizeGame,
  submitAccusation,
  ANSWER_LABEL,
  VERDICT_LABEL,
  DIFFICULTY_LABEL,
} from './api.js';
import { createCloseupZoom } from './closeupZoom.js';
import { $, el, showOnly } from './ui.js';
import { WAKE_EVENT, WAKE_TEXT } from './wake.js';
import { createScene } from './scene.js';
import * as sound from './sound.js';
import * as host from './host.js';

const DEFAULT_HINT_TURNS = [5, 10, 14, 17]; // 노멀 (서버가 hintTurns를 주지 않는 옛 응답용)
const hintTurns = () => (Array.isArray(state.hintTurns) ? state.hintTurns : DEFAULT_HINT_TURNS); // 난이도별 공개 규칙
const hintsTotal = () => state.hintsTotal ?? hintTurns().length;
const MAX_LEN = 200;
const FINAL_FALLBACK = [ // finalQuestions를 주지 않는 옛 서버용
  { key: 'culprit', label: '범인', question: '범인' },
  { key: 'method', label: '범행 방식', question: '범행 방식' },
  { key: 'contradiction', label: '결정적 모순', question: '결정적 모순' },
];
const finalQuestions = () => (Array.isArray(state.finalQuestions) ? state.finalQuestions : FINAL_FALLBACK);
const HOST_ANSWER_MS = 3600; // 답만 말하고 들어가기까지
const HOST_HINT_MS = 9000; // 자동 힌트까지 말했을 때

const gameId = new URLSearchParams(location.search).get('id') || '';
const mainSections = [$('#loading'), $('#notFound'), $('#game')];
let state = null;
let busy = false; // 요청 하나가 끝나기 전에는 다음 요청을 보내지 않는다 (연타 방지)
let sheetHidden = false; // 최종 추리·결과 시트를 잠깐 내리고 현장을 다시 보는 중
let hostTimer = 0;
let toastTimer = 0;
let closeupZoom = null; // 근접 사진 확대 보기 (WU-14)
let seenNotes = 0; // 수첩에서 이미 본 힌트 수

const scene = createScene({
  viewport: $('#viewport'),
  canvas: $('#canvas'),
  image: $('#sceneImg'),
  markLayer: $('#marks'),
  onExamine: (id) => (id ? openCloseup(id) : toast(nothingLine(), 'info', 1800)),
  onScaleChange: (s) => {
    $('#zoomLevel').textContent = `${s.toFixed(1)}x`;
    $('#zoomResetBtn').disabled = s < 1.01;
    if (s >= 1.5) $('#zoomTip').classList.add('gone');
  },
  onPeek: showPeek,
});

const guest = isGuestGame(gameId); // 맛보기 판은 로그인 없이 연다
if (guest || (await requireLogin())) {
  $('header').hidden = false;
  $('main').hidden = false;
  $('#mockBadge').hidden = !USE_MOCK;
  if (guest) $('#logoutBtn').textContent = '가입·로그인';
  $('#logoutBtn').addEventListener('click', guest ? () => { location.href = 'login.html'; } : signOut);
  $('#shareBtn').addEventListener('click', async () => {
    const text = await shareResult(state);
    if (text) toast(text);
  });
  sound.unlockOnFirstGesture();
  bindEvents();
  window.addEventListener(WAKE_EVENT, () => { if (state) toast(WAKE_TEXT, 'info', 75000); }); // 게임 중에 서버가 잠들었을 때
  await load();
}

// ---------------------------------------------------------------- 불러오기·오류

async function load(infoText = '') {
  if (!gameId) return showOnly(mainSections, $('#notFound')); // X-16 (id=)
  // X-29: 무료 백엔드가 잠들어 있으면 첫 응답이 30~60초 걸린다 → 3초가 넘으면 안내
  const slow = setTimeout(() => { $('#loading').textContent = WAKE_TEXT; }, 3000);
  try {
    render(await getGame(gameId));
    if (infoText) toast(infoText);
    maybeBrief();
  } catch (err) {
    handleError(err);
  } finally {
    clearTimeout(slow);
  }
}

function handleError(err) {
  if (err.status === 401) return goToLogin();
  if (err.status === 404 && guest) {
    forgetGuest(); // 서버가 쉬었다 켜지면 맛보기 판이 사라진다 → 처음부터 다시 할 수 있게
    $('#notFound p').textContent = '맛보기 판이 오래되어 사라졌습니다. 첫 화면에서 다시 시작할 수 있습니다.';
  }
  if (err.status === 404) return showOnly(mainSections, $('#notFound'));
  if (err.status === 409) {
    closeHost();
    return load(err.message); // 다른 탭 등으로 단계가 바뀜 → 최신 상태로
  }
  toast(err.message || '잠시 후 다시 시도하세요.', 'error');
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
    if (state) renderControls();
    else button.disabled = false;
  }
}

// ---------------------------------------------------------------- 이벤트

function bindEvents() {
  // 소리
  const soundBtn = $('#soundBtn');
  const showSound = (muted) => {
    soundBtn.textContent = muted ? '소리 꺼짐' : '소리 켜짐';
    soundBtn.setAttribute('aria-pressed', String(!muted));
  };
  showSound(sound.isMuted());
  sound.onMuteChange(showSound);
  soundBtn.addEventListener('click', () => sound.toggleMuted());

  // 버튼을 누를 때마다 작은 효과음
  document.addEventListener('click', (e) => {
    if (e.target.closest('button') && !e.target.closest('#soundBtn')) sound.play('click');
  });

  // 확대 버튼
  $('#zoomInBtn').addEventListener('click', () => scene.zoomBy(1.6));
  $('#zoomOutBtn').addEventListener('click', () => scene.zoomBy(1 / 1.6));
  $('#zoomResetBtn').addEventListener('click', () => scene.reset());

  // 시작 안내
  $('#briefStart').addEventListener('click', () => {
    $('#briefing').hidden = true;
    sessionStorage.setItem(briefKey(), '1');
    sound.unlock();
  });

  // 질문하기
  $('#askOpenBtn').addEventListener('click', () => {
    if (!state || state.phase !== 'asking') return;
    closeNotebook();
    openHost({ line: host.greeting(state.remaining), form: true });
  });
  $('#hostClose').addEventListener('click', closeHost);

  const question = $('#question');
  question.addEventListener('input', () => {
    $('#counter').textContent = `${question.value.length}/${MAX_LEN}`;
    clearTimeout(hostTimer); // 입력 중에는 들어가지 않는다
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
    if (text.trim() === '') return toast('질문을 입력하세요', 'error'); // X-20
    if (text.length > MAX_LEN) return toast(`질문은 ${MAX_LEN}자까지 쓸 수 있습니다`, 'error'); // X-21
    run($('#askBtn'), async () => {
      setHostLine('…', null);
      const res = await askQuestion(gameId, text);
      // 못 알아들은 질문은 횟수를 쓰지 않았다. 쓴 글을 남겨 고쳐 물을 수 있게 한다 (R2)
      if (res.answer !== 'irrelevant') question.value = '';
      $('#counter').textContent = `${question.value.length}/${MAX_LEN}`;
      render(res.state);
      sayAnswer(res.answer, res.newHint ? [res.newHint] : []);
    });
  });

  // 강한 힌트
  $('#strongBtn').addEventListener('click', async () => {
    if (busy || !canUseStrongHint()) return;
    const ok = await confirmBox(
      `강한 힌트를 들으면 질문 ${state.strongHintCost}번이 줄어듭니다.\n(남은 질문 ${state.remaining} → ${state.remaining - state.strongHintCost}, 남은 강한 힌트 ${state.strongHintsLeft}개)`,
      '듣기',
    );
    if (!ok) return;
    run($('#strongBtn'), async () => {
      const res = await useStrongHint(gameId);
      render(res.state);
      closeNotebook();
      openHost({
        line: host.STRONG_HINT_INTRO,
        extra: { intro: `강한 힌트 ${res.strongHint.no}`, text: res.strongHint.text },
      });
      sound.play('hint');
      const newHints = res.newHints || [];
      if (newHints.length) toast(`힌트 ${newHints.map((h) => h.no).join(', ')}/${hintsTotal()}도 열렸습니다. 수첩에서 확인하세요.`);
      if (res.state.phase === 'accusing') afterOutOfQuestions(HOST_HINT_MS);
    });
  });

  // 수첩
  $('#notebookBtn').addEventListener('click', () => {
    if ($('#notebook').classList.contains('open')) return closeNotebook();
    closeHost();
    openNotebook();
  });
  $('#notebookClose').addEventListener('click', closeNotebook);

  // 최종 추리로
  $('#finalizeBtn').addEventListener('click', async () => {
    if (busy || !state || state.phase !== 'asking') return;
    const ok = await confirmBox('최종 추리로 넘어가면 다시 질문할 수 없습니다. 넘어갈까요?', '넘어가기');
    if (!ok) return;
    run($('#finalizeBtn'), async () => {
      closeHost();
      sheetHidden = false;
      render(await finalizeGame(gameId));
    });
  });

  // 시트 내리기/올리기
  for (const btn of document.querySelectorAll('.sheet-hide')) {
    btn.addEventListener('click', () => {
      sheetHidden = true;
      renderSheets();
    });
  }
  for (const id of ['#accuseOpenBtn', '#resultOpenBtn']) {
    $(id).addEventListener('click', () => {
      sheetHidden = false;
      closeNotebook();
      renderSheets();
    });
  }

  $('#accuseForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const values = Object.fromEntries(finalQuestions().map(({ key }) => [key, $(`#final-${key}`).value]));
    if (Object.values(values).some((v) => v.length > MAX_LEN)) {
      return toast(`각 칸은 ${MAX_LEN}자까지 쓸 수 있습니다`, 'error');
    }
    // K5: 빈 칸은 확인 후 미충족으로 판정
    if (Object.values(values).some((v) => v.trim() === '')) {
      const ok = await confirmBox('빈 칸이 있습니다. 그대로 제출할까요?', '제출');
      if (!ok) return;
    }
    run($('#accuseBtn'), async () => {
      sheetHidden = false;
      render(await submitAccusation(gameId, values));
      sound.play('verdict');
      $('#resultSection').scrollTop = 0;
    });
  });

  // 근접 사진
  const closeup = $('#closeupDialog');
  $('#closeupClose').addEventListener('click', () => closeup.close());
  closeup.addEventListener('click', (e) => {
    if (e.target === closeup) closeup.close(); // 바깥(배경) 누르면 닫기
  });
  closeup.addEventListener('close', () => sound.play('close'));
  closeupZoom = createCloseupZoom({
    stage: $('#closeupStage'),
    image: $('#closeupImg'),
    zoomIn: $('#closeupZoomIn'),
    zoomOut: $('#closeupZoomOut'),
    zoomReset: $('#closeupZoomReset'),
  });

  // Esc: 열린 패널 닫기 (대화 상자는 브라우저가 닫는다)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if ($('#host').classList.contains('open')) closeHost();
    else if ($('#notebook').classList.contains('open')) closeNotebook();
  });
}

// ---------------------------------------------------------------- 그리기

function render(next) {
  const prevPhase = state && state.phase;
  if (!state) seenNotes = next.hints.length + (next.strongHints || []).length; // 처음 불러온 것은 '새 것'이 아님
  state = next;
  showOnly(mainSections, $('#game'));
  document.title = `${state.scenario.title} — 그림 추리 게임`;
  if (prevPhase && prevPhase !== state.phase) sheetHidden = false;

  $('#caseTitle').textContent = state.scenario.title;
  scene.setDetail(state.scenario.detail || ''); // 글자가 그려진 사건이면 사진 그대로 확대
  scene.setImage(state.scenario.imageHd || state.scenario.image, state.scenario.sceneText || '사건 현장 사진');
  scene.setSpots(state.scenario.closeups, { show: state.scenario.closeupSpots === true }); // 이지만 위치 표시
  $('#difficultyBadge').textContent = levelText();
  $('#viewport').setAttribute('aria-label', `사건 현장 사진. ${state.scenario.sceneText || ''}`);
  const character = state.scenario.character || { name: '진행자', image: '' };
  $('#hostName').textContent = character.name;
  if ($('#hostImg').getAttribute('src') !== character.image) $('#hostImg').src = character.image;
  $('#hostImg').alt = character.name;

  $('#remainingText').textContent = String(state.remaining);
  $('#remainingBox').classList.toggle('low', state.phase === 'asking' && state.remaining <= 5);

  renderNotebook();
  renderControls();
  if (state.phase === 'accusing') renderAccuseFields();
  renderSheets();
  if (state.phase === 'done') renderResult();
}

function canUseStrongHint() {
  // 화면에서 버튼을 끄는 조건. 실제 판단은 서버가 다시 한다.
  return Boolean(
    state && state.phase === 'asking' && state.strongHintsLeft > 0 && state.remaining >= state.strongHintCost,
  );
}

function renderControls() {
  const phase = state.phase;
  $('#askOpenBtn').hidden = phase !== 'asking';
  $('#strongBtn').hidden = phase !== 'asking';
  $('#finalizeBtn').hidden = phase !== 'asking';
  $('#accuseOpenBtn').hidden = phase !== 'accusing' || !sheetHidden;
  $('#resultOpenBtn').hidden = phase !== 'done' || !sheetHidden;

  $('#askOpenBtn').disabled = busy;
  $('#askBtn').disabled = busy || phase !== 'asking';
  $('#question').disabled = phase !== 'asking';
  $('#finalizeBtn').disabled = busy;
  $('#strongBtn').disabled = busy || !canUseStrongHint();
  $('#strongLeft').textContent = String(state.strongHintsLeft ?? 0);
  $('#strongBtn').title = canUseStrongHint()
    ? `질문 ${state.strongHintCost}번을 쓰고 강한 힌트를 듣습니다`
    : state.strongHintsLeft > 0
      ? `남은 질문이 ${state.strongHintCost}번보다 적어 쓸 수 없습니다`
      : '강한 힌트를 모두 썼습니다';
  $('#accuseBtn').disabled = busy;
}

function renderSheets() {
  $('#accuseSection').hidden = state.phase !== 'accusing' || sheetHidden;
  $('#resultSection').hidden = state.phase !== 'done' || sheetHidden;
  renderControls();
}

function renderNotebook() {
  $('#intro').textContent = state.scenario.intro;

  const open = new Map(state.hints.map((h) => [h.no, h]));
  $('#hintList').replaceChildren(
    ...hintTurns().map((turn, i) => {
      const no = i + 1;
      const h = open.get(no);
      if (h) return el('li', {}, [el('span', { text: `${no}`, className: 'no' }), el('span', { text: h.text })]);
      const note = state.phase === 'asking' ? `${turn}번째 질문 뒤에 열립니다` : '열리지 않았습니다';
      return el('li', { className: 'locked', text: `힌트 ${no} — ${note}` });
    }),
  );

  const strong = state.strongHints || [];
  $('#strongHintList').replaceChildren(
    ...strong.map((h) =>
      el('li', { className: 'strong' }, [el('span', { text: `${h.no}`, className: 'no' }), el('span', { text: h.text })]),
    ),
  );
  $('#noStrongHints').hidden = strong.length > 0;
  $('#strongCostNote').textContent = String(state.strongHintCost ?? 2);

  $('#historyList').replaceChildren(
    ...[...state.history].reverse().map((h) =>
      el('li', {}, [
        el('span', { text: `${h.turn}`, className: 'turn' }),
        el('span', { text: h.question, className: 'q' }), // 사용자 입력 → textContent
        el('strong', { text: ANSWER_LABEL[h.answer] || h.answer, className: `answer a-${h.answer}` }),
      ]),
    ),
  );
  $('#noHistory').hidden = state.history.length > 0;

  const notes = state.hints.length + strong.length;
  const unseen = notes - seenNotes;
  if ($('#notebook').classList.contains('open')) seenNotes = notes;
  $('#notebookCount').hidden = !(unseen > 0) || $('#notebook').classList.contains('open');
  $('#notebookCount').textContent = `+${unseen}`;
}

/** 난이도와 단계 (예: '이지 2단계'), 재수사면 '재수사' */
function levelText() {
  if (state.mode === 'cold') return '재수사';
  const label = DIFFICULTY_LABEL[state.difficulty] || '';
  return label && state.stage > 1 ? `${label} ${state.stage}단계` : label;
}

/** 최종 추리 칸: 서버가 준 질문으로 만든다. 이미 만들었으면 쓰던 글을 지우지 않게 그대로 둔다 */
function renderAccuseFields() {
  const box = $('#accuseFields');
  const key = finalQuestions().map((q) => q.key).join();
  if (box.dataset.keys === key) return;
  box.dataset.keys = key;
  box.replaceChildren(
    ...finalQuestions().flatMap((q, i) => [
      el('label', { text: `${i + 1}. ${q.question}`, attrs: { for: `final-${q.key}` } }),
      el('textarea', { attrs: { id: `final-${q.key}`, rows: '1', maxlength: String(MAX_LEN) } }),
    ]),
  );
}

function renderProgress() {
  const p = state.progress;
  const box = $('#resultProgress');
  box.hidden = !p || guest;
  if (box.hidden) return;
  const parts = [`이 사건 ${p.variantsSolved}/${p.variantsTotal} 해결`];
  const best = state.mode === 'cold' ? p.coldBest : p.best;
  if (best) parts.push(`최고 기록 질문 ${best.turns}번 · 힌트 ${best.hints}개`);
  if (p.master) parts.push(p.coldCleared ? '재수사 완료' : '마스터 — 콜드케이스 재수사가 열렸습니다');
  else parts.push('다시 하면 진실이 달라집니다');
  box.textContent = parts.join(' · ');
}

function renderResult() {
  if (guest) {
    markGuestDone();
    $('#guestInvite').hidden = false;
    $('#nextLink').textContent = '가입하고 다음 사건 풀기';
    $('#nextLink').href = 'login.html';
  }
  renderProgress();
  $('#verdictText').textContent = VERDICT_LABEL[state.verdict] || state.verdict;
  $('#verdictText').className = `verdict v-${state.verdict}`;
  $('#resultDifficulty').textContent = state.mode === 'cold' ? '콜드케이스 재수사' : levelText() ? `난이도 ${levelText()}` : '';
  $('#itemResults').replaceChildren(
    ...finalQuestions().map(({ key, label }) => {
      const met = Boolean(state.itemResults && state.itemResults[key]);
      const mine = state.accusation ? state.accusation[key] : '';
      return el('li', {}, [
        el('strong', { text: `${label}: ${met ? '충족' : '미충족'}`, className: met ? 'ok' : 'ng' }),
        el('div', { text: `내 답: ${mine && mine.trim() ? mine : '(빈 칸)'}`, className: 'mine' }),
      ]);
    }),
  );
  $('#truthText').textContent = state.truth;
  const explain = (list) =>
    (list || []).map((c) => el('li', {}, [el('strong', { text: c.name }), el('span', { text: ` — ${c.explanation}` })]));
  $('#clueList').replaceChildren(...explain(state.clueExplanations));
  $('#decoyList').replaceChildren(...explain(state.decoyExplanations));
}

// ---------------------------------------------------------------- 진행자

function setHostLine(line, answer) {
  $('#hostLine').textContent = line;
  const tag = $('#hostAnswer');
  tag.hidden = !answer;
  if (answer) {
    tag.textContent = ANSWER_LABEL[answer] || answer;
    tag.className = `host-answer a-${answer}`;
  }
}

/**
 * 진행자를 불러 대사를 보여 준다.
 * @param {{ line: string, answer?: string, extra?: {intro: string, text: string}, form?: boolean, closeAfter?: number }} o
 */
function openHost({ line, answer = null, extra = null, form = false, closeAfter = 0 }) {
  clearTimeout(hostTimer);
  const panel = $('#host');
  if (!panel.classList.contains('open')) sound.play('host');
  panel.classList.add('open');
  panel.setAttribute('aria-hidden', 'false');

  setHostLine(line, answer);
  $('#hostExtra').hidden = !extra;
  if (extra) {
    $('#hostExtraIntro').textContent = extra.intro;
    $('#hostExtraText').textContent = extra.text;
  }
  const showForm = form && state && state.phase === 'asking';
  $('#askForm').hidden = !showForm;
  if (showForm) setTimeout(() => $('#question').focus({ preventScroll: true }), 300);
  if (closeAfter) hostTimer = setTimeout(closeHost, closeAfter);
}

function closeHost() {
  clearTimeout(hostTimer);
  const panel = $('#host');
  if (!panel.classList.contains('open')) return;
  if (panel.contains(document.activeElement)) document.activeElement.blur();
  panel.classList.remove('open');
  panel.setAttribute('aria-hidden', 'true');
}

function sayAnswer(answer, newHints) {
  sound.play(ANSWER_LABEL[answer] ? answer : 'irrelevant');
  const hint = newHints[0];
  const retry = answer === 'irrelevant';
  openHost({
    line: host.answerLine(answer),
    answer,
    extra: hint ? { intro: `${host.AUTO_HINT_INTRO} (힌트 ${hint.no}/${hintsTotal()})`, text: hint.text } : null,
    form: retry, // 바로 다시 묻게 입력 칸을 열어 둔다
    closeAfter: state.phase === 'asking' && !retry ? (hint ? HOST_HINT_MS : HOST_ANSWER_MS) : 0,
  });
  if (hint) setTimeout(() => sound.play('hint'), 450);
  if (state.phase === 'accusing') afterOutOfQuestions(hint ? HOST_HINT_MS : 2600);
}

/** 질문을 다 쓰면: 진행자가 마무리 대사 → 최종 추리 시트 */
function afterOutOfQuestions(delay) {
  sheetHidden = true; // 진행자 말을 다 볼 때까지 시트를 띄우지 않는다
  renderSheets();
  clearTimeout(hostTimer);
  hostTimer = setTimeout(() => {
    openHost({ line: host.OUT_OF_QUESTIONS, closeAfter: 2600 });
    setTimeout(() => {
      sheetHidden = false;
      if (state.phase === 'accusing') renderSheets();
    }, 2600);
  }, delay);
}

// ---------------------------------------------------------------- 수첩·근접 사진·안내

function openNotebook() {
  const nb = $('#notebook');
  nb.classList.add('open');
  nb.setAttribute('aria-hidden', 'false');
  sound.play('open');
  seenNotes = state.hints.length + (state.strongHints || []).length;
  $('#notebookCount').hidden = true;
  $('#notebookClose').focus({ preventScroll: true });
}

function closeNotebook() {
  const nb = $('#notebook');
  if (!nb.classList.contains('open')) return;
  if (nb.contains(document.activeElement)) document.activeElement.blur();
  nb.classList.remove('open');
  nb.setAttribute('aria-hidden', 'true');
}

/** 이어서 확대하면 근접 사진이 서서히 떠오른다 (amount 0~1). 배율이 줄면 서서히 사라진다 */
function showPeek(id, amount) {
  const box = $('#peek');
  const c = id && state && (state.scenario.closeups || []).find((x) => x.id === id);
  box.hidden = !c;
  if (!c) return;
  if ($('#peekImg').getAttribute('src') !== c.image) $('#peekImg').src = c.image;
  $('#peekLabel').textContent = c.label;
  box.style.opacity = String(amount);
  box.style.transform = `translate(-50%, -50%) scale(${0.6 + 0.4 * amount})`;
}

function openCloseup(id) {
  const c = state && (state.scenario.closeups || []).find((x) => x.id === id);
  if (!c) return;
  const dialog = $('#closeupDialog');
  $('#closeupImg').src = c.image;
  $('#closeupImg').alt = `${c.label} 근접 사진`;
  $('#closeupLabel').textContent = c.label;
  if (!dialog.open) dialog.showModal();
  closeupZoom?.reset(); // 열 때마다 원래 크기로 (크기를 안 뒤에 계산)
  $('#closeupStage').focus();
  sound.play('open');
}

// 아래 함수들은 모듈 맨 위의 await 동안에도 불릴 수 있으므로 const/let을 바깥에 두지 않는다.
function nothingLine() {
  const lines = ['특이한 점은 보이지 않는다.', '눈에 띄는 것은 없다.', '평범해 보인다.', '이곳에는 별다른 흔적이 없다.'];
  let i = Math.floor(Math.random() * lines.length);
  if (i === nothingLine.last) i = (i + 1) % lines.length;
  nothingLine.last = i;
  return lines[i];
}

function briefKey() {
  return `briefed_${gameId}`;
}

function maybeBrief() {
  if (!state || state.phase !== 'asking' || sessionStorage.getItem(briefKey())) return;
  $('#briefTitle').textContent = state.scenario.title;
  $('#briefIntro').textContent = state.scenario.intro;
  $('#briefing').hidden = false;
  $('#briefStart').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- 작은 도우미

function toast(text, kind = 'info', ms = 3800) {
  const t = $('#toast');
  clearTimeout(toastTimer);
  t.textContent = text || '';
  t.className = `toast ${kind}${text ? ' show' : ''}`;
  if (text) toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/** confirm() 대신 쓰는 확인 상자. 확인이면 true. */
function confirmBox(text, okLabel = '확인') {
  const dialog = $('#confirmDialog');
  $('#confirmText').textContent = text;
  $('#confirmOk').textContent = okLabel;
  return new Promise((resolve) => {
    const onOk = () => dialog.close('ok');
    const onCancel = () => dialog.close('cancel');
    dialog.addEventListener(
      'close',
      () => {
        $('#confirmOk').removeEventListener('click', onOk);
        $('#confirmCancel').removeEventListener('click', onCancel);
        resolve(dialog.returnValue === 'ok');
      },
      { once: true },
    );
    $('#confirmOk').addEventListener('click', onOk);
    $('#confirmCancel').addEventListener('click', onCancel);
    dialog.returnValue = '';
    dialog.showModal();
    $('#confirmCancel').focus();
  });
}
