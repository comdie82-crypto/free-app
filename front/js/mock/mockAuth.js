// 목업 로그인. supabase-js의 signUp / signInWithPassword / signOut / getSession 흉내.
// 비밀번호 원문은 저장하지 않고 SHA-256 값만 localStorage에 둔다 (목업 전용).
const USERS_KEY = 'mock_users_v1';
const SESSION_KEY = 'mock_session_v1';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}
function loadUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY)) || {};
  } catch {
    return {};
  }
}

export async function mockSignUp(email, password) {
  await sleep(300);
  const users = loadUsers();
  if (users[email]) return { error: { code: 'user_already_exists' } };
  users[email] = await sha256(password);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  return mockSignIn(email, password, 0);
}

export async function mockSignIn(email, password, delay = 300) {
  await sleep(delay);
  const users = loadUsers();
  if (!users[email] || users[email] !== (await sha256(password))) {
    return { error: { code: 'invalid_credentials' } };
  }
  const session = { user: { email }, access_token: 'mock-token-' + email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return { session };
}

export function mockGetSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function mockSignOut() {
  localStorage.removeItem(SESSION_KEY);
}
