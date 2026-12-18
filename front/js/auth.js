// 로그인·세션·로그인 필요 페이지 가드.
// 지금은 목업만 동작한다. WU-07에서 '실제' 부분을 supabase-js로 채운다.
import { USE_MOCK } from './config.js';
import { mockSignIn, mockSignUp, mockGetSession, mockSignOut } from './mock/mockAuth.js';

export const LOGIN_FAILED = '이메일 또는 비밀번호가 올바르지 않습니다'; // X-01·X-02 같은 문구
export const REAL_NOT_READY = '실제 로그인은 아직 연결되지 않았습니다. 주소 끝에 ?mock=1 을 붙여 목업으로 여세요.';

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/** 이메일 검사. 문제가 있으면 안내 문구, 없으면 null. */
export function validateEmail(email) {
  if (email === '') return '이메일을 입력하세요';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return '이메일 형식이 올바르지 않습니다 (예: name@example.com)';
  return null;
}

/** 비밀번호 검사. 가입이면 정책(SEC-02: 8자 이상, 대문자·소문자·숫자)까지 본다. */
export function validatePassword(password, { signUp = false } = {}) {
  if (password === '') return '비밀번호를 입력하세요';
  if (!signUp) return null;
  const missing = [];
  if (password.length < 8) missing.push('8자 이상');
  if (!/[a-z]/.test(password)) missing.push('영문 소문자');
  if (!/[A-Z]/.test(password)) missing.push('영문 대문자');
  if (!/[0-9]/.test(password)) missing.push('숫자');
  return missing.length ? `비밀번호에 필요한 것: ${missing.join(', ')}` : null;
}

/** @returns {Promise<{ error?: string }>} */
export async function signIn(email, password) {
  if (!USE_MOCK) return { error: REAL_NOT_READY };
  const { error } = await mockSignIn(email, password);
  return error ? { error: LOGIN_FAILED } : {};
}

/** @returns {Promise<{ error?: string }>} */
export async function signUp(email, password) {
  if (!USE_MOCK) return { error: REAL_NOT_READY };
  const { error } = await mockSignUp(email, password);
  if (!error) return {};
  if (error.code === 'user_already_exists') return { error: '이미 가입된 이메일입니다. 로그인하세요.' };
  return { error: '가입하지 못했습니다. 잠시 후 다시 시도하세요.' };
}

/** @returns {Promise<{ user: { email: string }, access_token: string } | null>} */
export async function getSession() {
  if (!USE_MOCK) return null;
  return mockGetSession();
}

export async function getAccessToken() {
  const session = await getSession();
  return session ? session.access_token : null;
}

export async function signOut() {
  if (USE_MOCK) mockSignOut();
  location.replace('login.html');
}

/** 로그인 뒤 돌아갈 주소는 우리 페이지만 허용한다 (다른 사이트로 보내지 않음). */
export function safeNext(next) {
  return typeof next === 'string' && /^(index|game)\.html(\?[A-Za-z0-9=&_%-]*)?$/.test(next) ? next : 'index.html';
}

export function goToLogin() {
  const here = location.pathname.split('/').pop() + location.search;
  location.replace('login.html?next=' + encodeURIComponent(safeNext(here)));
}

/**
 * 로그인이 필요한 페이지 맨 앞에서 부른다. 세션이 없으면 로그인 화면으로 보내고 null.
 * 뒤로 가기로 캐시된 페이지가 다시 보일 때도 세션을 다시 확인한다 (X-13).
 */
export async function requireLogin() {
  window.addEventListener('pageshow', async (e) => {
    if (e.persisted && !(await getSession())) goToLogin();
  });
  const session = await getSession();
  if (!session) {
    goToLogin();
    return null;
  }
  return session;
}
