// 질문 한 개에 대한 답을 키워드 규칙으로 고른다 (PRD 4.3, TECH_SPEC 8).
// 순서: ⓪ 어느 사건에나 하는 공통 질문(commonQuestions) → ① 조합 규칙(combos) → ② no → partial → yes → ③ 다른 변형의 방법·이유면 no → ④ 없으면 irrelevant
// 사람 이름·물건 이름(weak)은 그것만으로 답을 정하지 않는다. "외투가 빨간색인가요?"처럼 모르는 말이 남으면 irrelevant.

import { normalize, findKeywords } from './normalize.js';
import { judgeCommon } from './commonQuestions.js';

export const ANSWERS = Object.freeze(['yes', 'no', 'partial', 'irrelevant']);
const PRIORITY = ['no', 'partial', 'yes'];

// 이름 말고 이 말들만 남으면 '그 사람·물건인가요?'라고 물은 것으로 본다. 긴 것부터 지운다
const PLAIN = [
  '무엇', '뭔가', '때문', '단서', '중요', '수상', '의심', '스러운', '스럽', '이상', '관련', '누구', '사람', '물건', '정답', '혹시', '그러면', '그럼', '정말', '진짜로', '사건', '이번', '여기', '바로',
  '인가요', '인가', '입니까', '인지요', '인지', '이에요', '예요', '일까요', '일까', '이죠', '이지요', '맞나요', '맞습니까', '맞죠', '아닌가요', '아닌가', '아닙니까', '아니냐', '이냐', '인거죠',
  '사용했', '사용한', '사용', '이용했', '이용한', '썼', '쓴', '했', '한', '나요', '습니까', '을까요', '어요', '냐', '것',
  '거야', '거예요', '건가', '거냐', '거임', '거지', '이야', '이었어', '였어', '인거', '그런거', '그래서', '그랬', '그런', '이지', '이니', '임', '야', '니', '지', '거', '건', '어', '땜에', '땜', '씨가', '아저씨',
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
  const common = commonAnswer(scenario?.answerRules ?? {}, normalize(question));
  if (common) {
    const flip = !common.settled && isNegative(question);
    return { answer: flip ? FLIP[common.answer] : common.answer, matched: common.matched };
  }
  const result = judgePlain(scenario, question);
  // "관련이 없나요?"는 "관련이 있나요?"와 답이 반대다. 규칙이 이미 '없다'까지 보고 정한 답은 뒤집지 않는다
  if (!isNegative(question) || result.matched.some((w) => NEGATIVE_WORD.test(normalize(w)))) return result;
  return { ...result, answer: FLIP[result.answer] ?? result.answer };
}

/** 꾸미는 말이 아니라 까닭이나 대상을 말한 것: '포도밭 때문에 …' */
const PHRASE = /때문|려고|해서|아서|어서|니까|[을를에]$|(으로|이|가)$/;

/** 이름 뒤에 이 말만 오면 '그 사람이 했느냐'는 질문이다 */
const DID_IT = /^(.+?)(?:이|가|은|는|의)?(?:그랬|그런(?:거|것|건)|한(?:거|것|건|짓|일)|했(?:어|나|지|죠|냐|니|을까|습니까|을)|짓|소행|범행|저질|저지른)(?:이|인|일|입)?(?:야|지|죠|냐|니|니까|가|가요|까|까요|에요|예요|어|어요|나|나요|습니까|임|맞(?:아|아요|지|죠|나요)|아|요|네)*$/;

/** 공통 질문의 답. 용의자 이름이 나오면 그 사람에 대한 질문이므로 '혼자 했는지'만 본다 */
function commonAnswer(rules, text) {
  const who = rules.names;
  if (!who || !text) return null;
  const others = findKeywords(text, who.others);
  const culprit = findKeywords(text, who.culprit);
  if (others.length + culprit.length === 0) return judgeCommon(text, { planned: who.planned });
  // '비서가 그랬어?', '경비원 짓이지', '이장님이 한 거야?'처럼 누가 했는지만 짧게 묻는 말
  const did = DID_IT.exec(text);
  if (did && others.length * culprit.length === 0) {
    const names = culprit.length ? who.culprit : who.others;
    const list = [...names].map(normalize).sort((a, b) => b.length - a.length);
    // '단골 수집가 짓이야?', '같이 일하던 조수가 그랬어?': 이름 앞에 꾸미는 말이 붙어도 된다
    const at = Math.max(...list.map((w) => (did[1].includes(w) ? did[1].lastIndexOf(w) + w.length : -1)));
    const start = Math.min(...list.filter((w) => did[1].slice(0, at).endsWith(w)).map((w) => at - w.length));
    let rest = PHRASE.test(did[1].slice(0, start)) ? did[1] : did[1].slice(start);
    for (const w of list) rest = rest.split(w).join('');
    if (/^(혹시|설마|그럼|결국|역시|이거|이건|그거|아무래도)?(아저씨|아줌마|사장님|선생님|여자분|남자분|이라는사람|이라는애|씨|님|놈|분|그사람)?$/.test(rest)) return { answer: culprit.length ? 'yes' : 'no', matched: [did[0]], settled: false };
  }
  const alone = /(혼자서?|단독으로|단독)(한|했|저지|벌인|범행|꾸민)/.exec(text);
  if (!alone || (others.length && culprit.length)) return null;
  return { answer: culprit.length ? 'yes' : 'no', matched: [alone[0]], settled: false };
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
  if (all.length > 0 && all.every(isName) && !isPlain(text, weak)) return foreignAnswer(rules, text);
  for (const { answer, hits } of found) if (hits.length > 0) return { answer, matched: hits };

  // ③ 같은 그림의 다른 이야기에서만 사실인 방법·이유를 물었다
  return foreignAnswer(rules, text);
}

/** 방법이나 이유를 묻는 말 */
const CAUSE = /때문|땜|이유|동기|원인|복수|흉기|무기|그런(거|것|건)|그랬|(으로|로|에)(머리|이마|얼굴|뒤통수)?(를|을)?(때|쳤|친|맞|내리|찍|죽|졸|눌)/;

/** 같은 그림의 다른 이야기에서만 사실인 말이면 '아니요', 아니면 못 알아들은 질문이다 */
function foreignAnswer(rules, text) {
  const hits = CAUSE.test(text) ? findKeywords(text, rules.foreign) : [];
  for (const groups of rules.foreignPairs ?? []) {
    const pair = groups.map((g) => findKeywords(text, g));
    if (pair.every((h) => h.length > 0)) return { answer: 'no', matched: pair.flat() };
  }
  return hits.length > 0 ? { answer: 'no', matched: hits } : { answer: 'irrelevant', matched: [] };
}
