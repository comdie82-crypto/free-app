// 질문 한 개에 대한 답을 키워드 규칙으로 고른다 (PRD 4.3, TECH_SPEC 8).
// 순서: ① 조합 규칙(combos) → ② no → partial → yes → ③ 없으면 irrelevant
// 사람 이름·물건 이름(weak)은 그것만으로 답을 정하지 않는다. "외투가 빨간색인가요?"처럼 모르는 말이 남으면 irrelevant.

import { normalize, findKeywords } from './normalize.js';

export const ANSWERS = Object.freeze(['yes', 'no', 'partial', 'irrelevant']);
const PRIORITY = ['no', 'partial', 'yes'];

// 이름 말고 이 말들만 남으면 '그 사람·물건인가요?'라고 물은 것으로 본다. 긴 것부터 지운다
const PLAIN = [
  '무엇', '뭔가', '때문', '단서', '중요', '수상', '의심', '스러운', '스럽', '이상', '관련', '누구', '사람', '물건', '정답', '혹시', '그러면', '그럼', '정말', '진짜로', '사건', '이번', '여기', '바로',
  '인가요', '인가', '입니까', '인지요', '인지', '이에요', '예요', '일까요', '일까', '이죠', '이지요', '맞나요', '맞습니까', '맞죠', '아닌가요', '아닌가', '아닙니까', '아니냐', '이냐', '인거죠',
  '사용했', '사용한', '사용', '이용했', '이용한', '썼', '쓴', '했', '한', '나요', '습니까', '을까요', '어요', '냐', '것',
  '으로', '이랑', '하고', '에게', '에서', '까지', '부터', '로', '와', '과', '랑', '이', '가', '은', '는', '을', '를', '의', '에', '도', '만', '씨', '님', '죠', '요', '그', '저',
].map(normalize).sort((a, b) => b.length - a.length);

const FLIP = { yes: 'no', no: 'yes' };
const NEGATIVE_WORD = /없|않|못|아니|안(왔|묵|나|했|하|줬|주|갚|지|밝|알|돌|써|썼|뜯|읽|되|맞)/;
const ASK = '(?:나요?|냐|니|습니까|[는은]가요?|[는은]지요?|[는은]거죠|[는은]거지요?|[는은]건가요?|[는은]거예요|을까요?|죠|지요?|어요?|아요?|다)';
const NEGATIVE_END = new RegExp(`(?:없(?:었|겠)?${ASK}|무관(?:한가요?|합니까|하나요?|하냐|하죠|하지요?)|지(?:는|도)?(?:않|못하|못했)(?:았|겠)?${ASK}|아닌(?:거죠|거지요?|건가요?)|아니(?:죠|지요?|겠죠|었죠|다))$`);
const NOT_A = /아(닌가|닌가요|닌지|닌지요|니냐|닙니까|니에요|니야|니오)$/;

/**
 * 부정으로 묻는 질문인가. "묵은 것이 아니냐?", "비서가 범인 아닌가요?"는 '그렇지 않냐'고 되묻는 말이라 부정이 아니다.
 * "비서는 범인이 아닌가요?"처럼 은/는으로 말하면 부정으로 본다.
 */
export function isNegative(question) {
  const text = normalize(question);
  if ((NOT_A.test(text) && /(것|거|건|게)(이|은|는)?아(니|닌|닙)[가-힣]*$/.test(text)) || /지않을까요?$/.test(text)) return false;
  if (/없지않|않지않/.test(text)) return false;
  if (/(관련|관계|상관|연관)(이|도)?없는(사람|인물|쪽)(인가요?|이냐|인지요?|이죠|이지요?|이에요|입니까|이야)$/.test(text)) return true;
  if (NOT_A.test(text)) return /[가-힣0-9](은|는)\s/.test(String(question).normalize('NFC'));
  return NEGATIVE_END.test(text) || /(^|\s)(안|못)\s*[가-힣]+(나요|냐|니까|죠|어요|아요|지|니)[\s?.!]*$/.test(String(question).normalize('NFC'));
}

/** 문장에서 아는 이름을 지웠을 때 뜻이 있는 말이 남지 않는가 */
function isPlain(text, names) {
  let rest = text;
  for (const w of [...names].map(normalize).sort((a, b) => b.length - a.length)) rest = rest.split(w).join(' ');
  for (const w of PLAIN) rest = rest.split(w).join(' ');
  return rest.trim() === '';
}

/**
 * @param {object} scenario  answerRules: { combos?, no?, partial?, yes?, weak? }
 * @param {string} question
 * @returns {{ answer: 'yes'|'no'|'partial'|'irrelevant', matched: string[] }}
 *   matched: 답을 결정한 키워드 (조합 규칙이면 그룹마다 걸린 키워드, 무관함이면 빈 배열)
 */
export function judgeQuestion(scenario, question) {
  const result = judgePlain(scenario, question);
  // "관련이 없나요?"는 "관련이 있나요?"와 답이 반대다. 규칙이 이미 '없다'까지 보고 정한 답은 뒤집지 않는다
  if (!isNegative(question) || result.matched.some((w) => NEGATIVE_WORD.test(normalize(w)))) return result;
  return { ...result, answer: FLIP[result.answer] ?? result.answer };
}

function judgePlain(scenario, question) {
  const rules = scenario?.answerRules ?? {};
  const text = normalize(question);
  if (!text) return { answer: 'irrelevant', matched: [] };

  // ① 조합 규칙: all의 모든 그룹에서 키워드가 1개 이상 걸려야 한다. 먼저 적힌 규칙이 우선.
  for (const combo of rules.combos ?? []) {
    const groups = combo.all ?? [];
    if (groups.length === 0) continue;
    const hits = groups.map((group) => findKeywords(text, group));
    if (hits.every((h) => h.length > 0)) {
      return { answer: combo.answer, matched: hits.flat() };
    }
  }

  // ② 단일 키워드: no → partial → yes. 걸린 말이 이름(weak)뿐이면 이름만 물은 질문일 때만 답한다
  const weak = new Set(rules.weak ?? []);
  const found = PRIORITY.map((answer) => ({ answer, hits: findKeywords(text, rules[answer]) }));
  const all = found.flatMap((f) => f.hits);
  const names = findKeywords(text, [...weak]).map(normalize);
  // '포도주'에 걸린 '포도'처럼 이름의 한 부분만 걸린 말도 이름으로 본다
  const isName = (w) => weak.has(w) || names.some((nm) => nm.includes(normalize(w)));
  if (all.length > 0 && all.every(isName) && !isPlain(text, weak)) return { answer: 'irrelevant', matched: [] };
  for (const { answer, hits } of found) if (hits.length > 0) return { answer, matched: hits };

  // ③ 아무것도 안 걸림
  return { answer: 'irrelevant', matched: [] };
}
