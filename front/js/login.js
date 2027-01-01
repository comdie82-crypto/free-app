// 로그인·가입 화면
import { CONFIG, USE_MOCK } from './config.js';
import {
  getSession, signIn, signUp, normalizeEmail, validateEmail, validatePassword, safeNext,
} from './auth.js';
import { $, showMessage } from './ui.js';
import { wakeServer, WAKE_EVENT, WAKE_TEXT } from './wake.js';
import { startGuest } from './api.js';
import { guestInfo } from './guest.js';

const form = $('#authForm');
const message = $('#authMessage');
const buttons = [$('#loginBtn'), $('#signupBtn')];
const next = safeNext(new URLSearchParams(location.search).get('next'));
let busy = false;

$('#mockBadge').hidden = !USE_MOCK;

if (!USE_MOCK) wakeServer(CONFIG.API_BASE_URL); // 로그인하는 동안 백엔드를 미리 깨운다 (기다리지 않음)

// 이미 로그인했으면 목록(또는 가려던 곳)으로 (X-10)
if (await getSession()) location.replace(next);

// 맛보기: 로그인 없이 한 판 (PRD 4.16)
const trialBtn = $('#trialBtn');
const trialMessage = $('#trialMessage');
$('#trial').hidden = USE_MOCK;
const trial = guestInfo();
if (trial) trialBtn.textContent = trial.done ? '맛보기 결과 다시 보기' : '하던 맛보기 이어서 하기';
trialBtn.addEventListener('click', async () => {
  if (busy) return;
  busy = true;
  trialBtn.disabled = true;
  showMessage(trialMessage, '사건을 준비하는 중…', 'info');
  const waking = () => showMessage(trialMessage, WAKE_TEXT, 'info');
  window.addEventListener(WAKE_EVENT, waking);
  const slow = setTimeout(waking, 3000);
  try {
    const from = new URLSearchParams(location.search).get('from') === 'share' ? 'share' : undefined;
    location.href = 'game.html?id=' + encodeURIComponent(await startGuest(from));
  } catch (err) {
    showMessage(trialMessage, err.message || '잠시 후 다시 시도하세요.');
  } finally {
    clearTimeout(slow);
    window.removeEventListener(WAKE_EVENT, waking);
    busy = false;
    trialBtn.disabled = false;
  }
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (busy) return; // 연타 방지 (X-09)
  const action = e.submitter && e.submitter.dataset.action === 'signup' ? 'signup' : 'login';
  const email = normalizeEmail($('#email').value); // 앞뒤 공백·대문자 정리 (X-08)
  const password = $('#password').value;

  const problem = validateEmail(email) || validatePassword(password, { signUp: action === 'signup' });
  if (problem) {
    showMessage(message, problem);
    return;
  }

  busy = true;
  buttons.forEach((b) => (b.disabled = true));
  showMessage(message, action === 'signup' ? '가입하는 중…' : '로그인하는 중…', 'info');
  try {
    const { error } = action === 'signup' ? await signUp(email, password) : await signIn(email, password);
    if (error) {
      showMessage(message, error);
      return;
    }
    location.replace(next);
  } catch {
    showMessage(message, '잠시 후 다시 시도하세요.');
  } finally {
    busy = false;
    buttons.forEach((b) => (b.disabled = false));
  }
});
