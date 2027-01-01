// 백엔드 API 호출 (TECH_SPEC 7장). 모든 요청에 로그인 토큰을 붙인다.
// USE_MOCK이면 브라우저 안의 목업 백엔드로, 아니면 CONFIG.API_BASE_URL로 보낸다.
// 실패하면 ApiError(status, message)를 던진다. status: 400 / 401 / 404 / 409 / 500, 네트워크 오류는 0.
import { CONFIG, USE_MOCK } from './config.js';
import { getSession, clearLocalSession } from './auth.js';
import { guestTokenFor, guestInfo, saveGuest, nextAfterGuest } from './guest.js';
import { mockRequest } from './mock/mockApi.js';
import { wakeServer, WAKE_EVENT } from './wake.js';

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

const DEFAULT_MESSAGE = {
  0: '서버에 연결할 수 없습니다. 인터넷 연결을 확인하고 다시 시도하세요.',
  400: '입력값을 확인하세요.',
  401: '로그인이 필요합니다.',
  404: '게임을 찾을 수 없습니다.',
  429: '요청이 너무 많습니다. 잠시 후 다시 시도하세요.',
  409: '게임 진행 단계가 바뀌었습니다. 화면을 새로 불러옵니다.',
  500: '서버에 문제가 생겼습니다. 잠시 후 다시 시도하세요.',
};

const BACK_TEXT = '연결이 잠시 끊겼다가 돌아왔습니다. 한 번 더 눌러 주세요.';

/**
 * 보내고, 네트워크 오류면 서버를 깨운 뒤 repeatable일 때만 다시 보낸다.
 * 질문·강한 힌트·최종 추리는 두 번 처리되면 안 되므로 자동으로 다시 보내지 않는다.
 */
async function sendAwake(send, repeatable) {
  try {
    return await send();
  } catch {
    if (navigator.onLine === false) throw new ApiError(0, DEFAULT_MESSAGE[0]);
    window.dispatchEvent(new Event(WAKE_EVENT));
    if (!(await wakeServer(CONFIG.API_BASE_URL))) throw new ApiError(0, DEFAULT_MESSAGE[0]);
    if (!repeatable) throw new ApiError(0, BACK_TEXT);
    return send().catch(() => { throw new ApiError(0, DEFAULT_MESSAGE[0]); });
  }
}

async function request(method, path, body, { repeatable = method === 'GET' } = {}) {
  const guest = guestTokenFor(path); // 맛보기 판이면 로그인 대신 손님 표를 보낸다
  const session = guest ? null : await getSession();
  let status;
  let data;
  if (USE_MOCK) {
    ({ status, body: data } = await mockRequest(session ? session.user.email : null, method, path, body));
  } else {
    const res = await sendAwake(() => fetch(CONFIG.API_BASE_URL + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(guest ? { Authorization: `Guest ${guest}` } : {}),
        ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }), repeatable);
    status = res.status;
    data = await res.json().catch(() => null);
  }
  if (status >= 200 && status < 300) return data;
  if (status === 401) await clearLocalSession();
  const known = status in DEFAULT_MESSAGE ? status : 500;
  // 400은 서버 안내 문구를 보여 주고, 나머지는 정해 둔 문구를 쓴다.
  const message = known === 400 && data && typeof data.error === 'string' ? data.error : DEFAULT_MESSAGE[known];
  throw new ApiError(known, message);
}

/** POST /api/guest → 로그인 없이 맛보기 한 판. 이미 한 판이 있으면 그 판. 돌려주는 값은 판 id */
export async function startGuest(from) {
  const mine = guestInfo();
  if (mine) return mine.gameId;
  const made = await request('POST', '/api/guest', from ? { from } : {}, { repeatable: true });
  saveGuest(made);
  return made.gameId;
}

const gamePath = (id) => '/api/games/' + encodeURIComponent(id);

/** GET /api/scenarios → [{ id, title, summary, progress, recommended, inProgressGameId, inProgressDifficulty, bestVerdict, bestVerdicts, difficulties }] */
export const listScenarios = () => request('GET', '/api/scenarios');

/** POST /api/games → 공개 상태 (진행 중 판이 있으면 그 판, 난이도는 무시). difficulty: easy/normal/hard, mode: 'cold'면 재수사 (WU-17) */
export const startGame = (scenarioId, difficulty, mode) =>
  request('POST', '/api/games', { scenarioId, ...(difficulty ? { difficulty } : {}), ...(mode ? { mode } : {}), ...nextAfterGuest() },
    { repeatable: true }); // 사건마다 진행 중인 판은 하나라서 다시 보내도 같은 판이 온다 (R11)

/** GET /api/games/:id → 공개 상태 (끝난 판이면 결과 포함) */
export const getGame = (id) => request('GET', gamePath(id));

/** POST /api/games/:id/questions → { answer, newHint, state } */
export const askQuestion = (id, question) => request('POST', gamePath(id) + '/questions', { question });

/** POST /api/games/:id/strong-hints (본문 없음) → { strongHint, newHints, state }. 질문 strongHintCost번 차감 (R13, 난이도별) */
export const useStrongHint = (id) => request('POST', gamePath(id) + '/strong-hints');

/** POST /api/games/:id/finalize → 공개 상태 (phase: accusing) */
export const finalizeGame = (id) => request('POST', gamePath(id) + '/finalize', {});

/** POST /api/games/:id/accusation → 공개 상태 (phase: done, 결과 포함). answers: { culprit, motive, method, cover, contradiction } */
export const submitAccusation = (id, answers) => request('POST', gamePath(id) + '/accusation', answers);

export const ANSWER_LABEL = { yes: '예', no: '아니요', partial: '일부 맞음', irrelevant: '답하기 어려움' };
export const DIFFICULTY_LABEL = { easy: '이지', normal: '노멀', hard: '하드' };
export const VERDICT_LABEL = { perfect: '완벽 해결', partial: '부분 해결', unsolved: '미제 사건' };
