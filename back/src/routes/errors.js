// 오류 응답 (TECH_SPEC 7장). 본문은 항상 { error: "한국어 안내" } 하나뿐이다.
// 스택·내부 경로·SQL·라이브러리 정보는 응답에 넣지 않는다 (CHECKLIST S-29).

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export const badRequest = (message) => new HttpError(400, message);
export const notFound = () => new HttpError(404, '게임을 찾을 수 없습니다.');
export const conflict = (message) => new HttpError(409, message);

/** 없는 경로 */
export function notFoundHandler(_req, _res, next) {
  next(new HttpError(404, '찾을 수 없습니다.'));
}

/** 마지막 오류 처리기. 예상한 오류는 그 코드로, 나머지는 500으로 답한다. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  let status = 500;
  let message = '서버에 문제가 생겼습니다. 잠시 후 다시 시도하세요.';

  if (err instanceof HttpError) {
    ({ status, message } = err);
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = '요청 본문이 올바른 JSON이 아닙니다.';
  } else if (err?.type === 'entity.too.large') {
    status = 413;
    message = '요청 본문이 너무 큽니다.';
  } else if (err?.type === 'encoding.unsupported' || err?.type === 'charset.unsupported') {
    status = 415;
    message = '지원하지 않는 요청 형식입니다.';
  } else if (typeof err?.status === 'number' && err.status >= 400 && err.status < 500) {
    status = err.status;
    message = '잘못된 요청입니다.';
  }

  if (status >= 500) {
    // 서버 로그에는 원인만 남긴다 (요청 헤더·토큰은 남기지 않음)
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.path} → 500: ${err?.name ?? 'Error'}: ${err?.message ?? ''}`);
  }
  if (res.headersSent) return;
  res.status(status).json({ error: message });
}
