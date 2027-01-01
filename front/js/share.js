// 결과 공유. 사건 제목·범인·단서는 넣지 않는다 (받는 사람도 풀 수 있게).
import { VERDICT_LABEL, DIFFICULTY_LABEL } from './api.js';

export function shareText(state) {
  const results = Object.values(state.itemResults || {});
  const level = state.mode === 'cold' ? '재수사' : DIFFICULTY_LABEL[state.difficulty] || '';
  return [
    `그림 추리 게임 · ${VERDICT_LABEL[state.verdict] || state.verdict}${level ? ` (${level})` : ''}`,
    `${results.map((ok) => (ok ? '🟩' : '⬛')).join('')} ${results.length}문제 중 ${results.filter(Boolean).length}개 정답 · 질문 ${state.turn}번 사용`,
    '사진 한 장으로 범인을 찾을 수 있을까요? 로그인 없이 한 판 해 보세요.',
  ].join('\n');
}

/** 휴대폰은 공유 창, 컴퓨터는 복사. 화면에 보여 줄 안내를 돌려준다 (없으면 빈 글자) */
export async function shareResult(state) {
  const url = new URL('login.html?from=share', location.href).href;
  const text = shareText(state);
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.share) {
    try {
      await navigator.share({ text, url });
      return '';
    } catch (err) {
      if (err.name === 'AbortError') return ''; // 사용자가 닫음
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return '결과를 복사했습니다. 원하는 곳에 붙여 넣으세요.';
  } catch {
    return '복사하지 못했습니다. 브라우저의 복사 권한을 확인해 주세요.';
  }
}
