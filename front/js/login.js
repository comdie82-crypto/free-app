// 로그인·가입 화면
import { CONFIG, USE_MOCK } from './config.js';
import {
  getSession, signIn, signUp, normalizeEmail, validateEmail, validatePassword, safeNext,
} from './auth.js';
import { $, showMessage } from './ui.js';
import { wakeServer } from './wake.js';

const form = $('#authForm');
const message = $('#authMessage');
const buttons = [$('#loginBtn'), $('#signupBtn')];
const next = safeNext(new URLSearchParams(location.search).get('next'));
let busy = false;

$('#mockBadge').hidden = !USE_MOCK;

if (!USE_MOCK) wakeServer(CONFIG.API_BASE_URL); // 로그인하는 동안 백엔드를 미리 깨운다 (기다리지 않음)

// 이미 로그인했으면 목록(또는 가려던 곳)으로 (X-10)
if (await getSession()) location.replace(next);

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
