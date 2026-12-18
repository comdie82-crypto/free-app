// 로그인·세션·로그인 필요 페이지 가드 (TECH_SPEC 5.1).
// 실제: supabase-js(각 HTML이 CDN에서 버전 고정 + SRI로 불러와 window.supabase로 둠).
// 목업: 주소에 ?mock=1 (WU-04의 mockAuth).
import { CONFIG, USE_MOCK } from './config.js';
import { mockSignIn, mockSignUp, mockGetSession, mockSignOut } from './mock/mockAuth.js';

export const LOGIN_FAILED = '이메일 또는 비밀번호가 올바르지 않습니다'; // X-01·X-02 같은 문구
const NETWORK_FAILED = '로그인 서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.';
const TOO_MANY = '요청이 너무 많습니다. 잠시 후 다시 시도하세요.';
const SIGNUP_FAILED = '가입하지 못했습니다. 잠시 후 다시 시도하세요.';

let client = null;

/** supabase-js 클라이언트 (실제 모드에서만). 세션은 localStorage에 두고 자동 갱신한다. */
function getClient() {
  if (client) return client;
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    throw new Error('supabase-js를 불러오지 못했습니다');
  }
  client = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}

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

/** Supabase Auth 오류를 사용자 안내로 바꾼다. 서버 원문은 보여 주지 않는다. */
function isNetworkError(error) {
  return !error.status || error.name === 'AuthRetryableFetchError';
}

/** @returns {Promise<{ error?: string }>} */
export async function signIn(email, password) {
  if (USE_MOCK) {
    const { error } = await mockSignIn(email, password);
    return error ? { error: LOGIN_FAILED } : {};
  }
  const { error } = await getClient().auth.signInWithPassword({ email, password });
  if (!error) return {};
  if (isNetworkError(error)) return { error: NETWORK_FAILED };
  if (error.status === 429) return { error: TOO_MANY };
  return { error: LOGIN_FAILED }; // 없는 계정·틀린 비밀번호 구별 안 함
}

/** @returns {Promise<{ error?: string }>} */
export async function signUp(email, password) {
  if (USE_MOCK) {
    const { error } = await mockSignUp(email, password);
    if (!error) return {};
    if (error.code === 'user_already_exists') return { error: '이미 가입된 이메일입니다. 로그인하세요.' };
    return { error: SIGNUP_FAILED };
  }
  const { data, error } = await getClient().auth.signUp({ email, password });
  if (error) {
    if (isNetworkError(error)) return { error: NETWORK_FAILED };
    if (error.code === 'user_already_exists' || error.code === 'email_exists') {
      return { error: '이미 가입된 이메일입니다. 로그인하세요.' };
    }
    if (error.code === 'weak_password') {
      return { error: '비밀번호가 규칙에 맞지 않습니다. 8자 이상, 영문 대문자·소문자·숫자를 모두 넣으세요.' };
    }
    if (error.code === 'email_address_invalid') return { error: '이메일 형식이 올바르지 않습니다 (예: name@example.com)' };
    if (error.status === 429) return { error: TOO_MANY };
    return { error: SIGNUP_FAILED };
  }
  // 이메일 확인이 켜져 있으면 세션이 없다 (MVP는 꺼 둠, 실사용 전 켬).
  if (!data.session) return { error: '가입 확인 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인하세요.' };
  return {};
}

/** @returns {Promise<{ user: { email: string }, access_token: string } | null>} */
export async function getSession() {
  if (USE_MOCK) return mockGetSession();
  try {
    // 만료가 가까우면 supabase-js가 갱신 토큰으로 새 토큰을 받아 온다 (X-15).
    const { data, error } = await getClient().auth.getSession();
    if (error || !data.session) return null;
    return data.session;
  } catch {
    return null;
  }
}

export async function getAccessToken() {
  const session = await getSession();
  return session ? session.access_token : null;
}

export async function signOut() {
  if (USE_MOCK) {
    mockSignOut();
  } else {
    try {
      const { error } = await getClient().auth.signOut(); // 서버 세션도 끊는다
      if (error) await getClient().auth.signOut({ scope: 'local' }); // 서버에 못 닿아도 이 브라우저에선 지운다
    } catch {
      /* 무시: 아래에서 로그인 화면으로 보낸다 */
    }
  }
  location.replace('login.html');
}

/**
 * 백엔드가 401을 주면(토큰이 서버에서 끊김 등) 이 브라우저의 세션도 지운다.
 * 지우지 않으면 로그인 화면이 '로그인 상태'로 보고 되돌려 보내 왕복이 생긴다.
 */
export async function clearLocalSession() {
  if (USE_MOCK) return mockSignOut();
  try {
    await getClient().auth.signOut({ scope: 'local' });
  } catch {
    /* 무시 */
  }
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
 * 다른 탭에서 로그아웃하면 이 탭도 로그인 화면으로 보낸다 (X-14).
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
  if (!USE_MOCK) {
    getClient().auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') goToLogin();
    });
    // 다른 탭이 localStorage의 세션을 지우면 storage 이벤트로 알 수 있다.
    window.addEventListener('storage', async (e) => {
      if (e.key && e.key.includes('auth-token') && !(await getSession())) goToLogin();
    });
  }
  return session;
}
