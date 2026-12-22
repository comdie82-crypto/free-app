// 잠든 백엔드 깨우기 (X-29). 무료 서버는 15분쯤 쉬면 잠들고, 그때 온 사전 요청(preflight)은 Render가 거절해
// 브라우저에서는 네트워크 오류로 보인다. 사전 요청이 필요 없는 /api/health를 서버가 답할 때까지 불러 본다.

export const WAKE_TEXT = '서버를 깨우는 중입니다… 처음 접속하면 최대 1분쯤 걸릴 수 있어요.';
export const WAKE_EVENT = 'server-waking'; // api.js가 깨우기 시작할 때 window에 알린다

/** 서버가 답하면 true, limitMs 안에 답이 없으면 false */
export async function wakeServer(baseUrl, {
  fetchFn = (...a) => fetch(...a), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), now = Date.now, limitMs = 75000, tryMs = 25000, gapMs = 2000,
} = {}) {
  const end = now() + limitMs;
  while (now() < end) {
    try {
      const signal = AbortSignal.timeout(Math.max(1, Math.min(tryMs, end - now())));
      if ((await fetchFn(baseUrl + '/api/health', { cache: 'no-store', signal })).ok) return true;
    } catch {
      /* 아직 잠들어 있음 */
    }
    await sleep(gapMs);
  }
  return false;
}
