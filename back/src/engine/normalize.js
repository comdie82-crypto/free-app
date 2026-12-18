// 질문·최종 추리 입력과 키워드를 같은 방식으로 정리한다 (PRD 4.3-1).
// 공백·문장부호·기호 제거, 영문 소문자, 유니코드 NFC 정규화.

const STRIP = /[\s\p{P}\p{S}]/gu;

/**
 * @param {unknown} text
 * @returns {string} 정리된 문자열. 문자열이 아니면 빈 문자열.
 */
export function normalize(text) {
  if (typeof text !== 'string') return '';
  return text.normalize('NFC').replace(STRIP, '').toLowerCase();
}

/**
 * 정리된 문장에 포함된 키워드 목록을 돌려준다 (부분 문자열 비교, 원래 키워드 그대로).
 * @param {string} normalizedText normalize()를 거친 문장
 * @param {string[]} keywords
 * @returns {string[]}
 */
export function findKeywords(normalizedText, keywords = []) {
  if (!normalizedText) return [];
  return keywords.filter((kw) => {
    const k = normalize(kw);
    return k.length > 0 && normalizedText.includes(k);
  });
}
