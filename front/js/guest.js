// 맛보기 한 판 (PRD 4.16): 이 브라우저가 시작한 손님 판의 표를 기억한다. 표는 그 판에만 쓸 수 있다.
const KEY = 'guestGame';

function read() {
  try {
    const g = JSON.parse(localStorage.getItem(KEY));
    return g && typeof g === 'object' ? g : null;
  } catch {
    return null;
  }
}
function write(g) {
  try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* 저장이 막힌 브라우저: 판을 열 수 없을 뿐이다 */ }
}

/** @returns {{ token: string, gameId: string, scenarioId: string, done?: boolean, later?: number } | null} */
export function guestInfo() {
  const g = read();
  return g && typeof g.token === 'string' && typeof g.gameId === 'string' ? g : null;
}
export const saveGuest = ({ token, gameId, scenarioId }) => write({ token, gameId, scenarioId, later: read()?.later || 0 });
export const isGuestGame = (id) => Boolean(id) && guestInfo()?.gameId === id;
export const markGuestDone = () => { const g = guestInfo(); if (g && !g.done) write({ ...g, done: true }); };
/** 서버에서 사라진 판을 지운다 (로그인 뒤 센 판 수는 남긴다) */
export const forgetGuest = () => { const g = read(); if (g) write({ later: g.later || 0 }); };

/** 요청 주소가 손님 판이면 그 표, 아니면 null */
export function guestTokenFor(path) {
  const g = guestInfo();
  return g && path.startsWith(`/api/games/${encodeURIComponent(g.gameId)}`) ? g.token : null;
}

// 맛보기를 한 뒤 로그인해서 몇 판을 더 하는지 센다. 서버에는 숫자만 보낸다
export function nextAfterGuest() {
  const g = read();
  return g ? { afterGuest: (g.later || 0) + 1 } : {};
}
export const countAfterGuest = () => { const g = read(); if (g) write({ ...g, later: (g.later || 0) + 1 }); };
