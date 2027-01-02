// 변형 풀 (WU-17, PRD 4.12 · TECH_SPEC 9.1). DB와 상관없는 순수 함수.
// 사건 파일 하나에 '진실'이 다른 변형을 여러 개 둔다. 간단 양식(culprit·motive·method·cover·proof)으로 적으면
// 여기서 엔진이 쓰는 형식(answerRules·hints·difficulties·final)으로 펼친다.
// 외부 AI 호출 없이, 서버가 켜질 때 모든 변형의 앞뒤가 맞는지 검사한다(checkVariantLogic).

import { normalize } from './normalize.js';
import { judgeQuestion } from './judgeQuestion.js';
import { judgeFinal, FINAL_ITEMS } from './judgeFinal.js';

export const BASE_VARIANT = 'base';

/** 자동 힌트가 열리는 턴 (PRD 4.10) */
export const HINT_TURNS = Object.freeze({ easy: [3, 6, 9, 12], normal: [5, 10, 14, 17], hard: [10, 15] });

const CRIME = ['범인', '죽였', '죽인', '죽이', '살해', '숨지게', '범행', '해쳤', '해친', '저질렀', '가해자'];
const MURDER = ['살인', '타살', '살해', '죽였', '죽인', '범행', '범인이있', '누군가', '다른사람', '관계자', '아는사람', '지인', '면식', '내부인', '찾아왔', '찾아온', '함께있', '같이있'];
const STAGED = ['꾸민', '꾸며', '꾸몄', '꾸밈', '위장', '조작', '연출', '처럼보이', '것처럼'];
const ACCIDENT = ['사고', '실수', '넘어져', '넘어졌', '넘어진', '미끄러', '헛디', '실족'];
const NOT_MURDER = [
  ...ACCIDENT, '자살', '스스로', '극단적', '자연사', '과로사', '지병', '병으로', '심장마비',
  '강도가', '강도의', '강도짓', '도둑이들', '외부인', '침입', '낯선사람', '모르는사람', '혼자', '홀로',
  '애인', '연인', '불륜', '치정', '삼각관계', '공범', '귀신', '유령',
];
/** 흔히 묻는 범행 방법. 그 변형의 방법이 아니면 '아니요' */
const METHODS = [
  '칼로', '칼에', '독탄', '독을탔', '독탔', '독묻', '독발', '찔려', '찔렸', '찔러', '총으로', '총에', '총상', '목졸', '목을졸', '질식', '숨을막',
  '독살', '독극물', '독약', '독을', '수면제', '약을', '둔기', '흉기', '때려', '때렸', '내리쳤', '맞아',
  '밀쳤', '밀었', '떠밀', '감전', '가스', '일산화탄소', '불을', '익사', '얼려', '동사',
];

/** 사건이 난 밤에 피해자를 만났는지 묻는 말 */
const NIGHT = ['그날', '밤에', '어젯밤', '사건날', '죽기전', '사건당일'];
const CASE = ['죽음', '사건', '살인', '사망', '범행'];
const INVOLVED = ['무관', '연루', '연관', '상관'];
const RELATED = ['관련', '관계', '연관', '상관', '연루', '무관'];
const MET = ['만났', '만난', '찾아갔', '찾아간', '싸웠', '싸운', '다퉜', '다툰', '말다툼'];

/** 무엇을 '했는지' 묻는 말끝 (입었나요, 때렸나요, 옮겼나요) */
const DID = '었았했렸쳤썼졌겼꿨뒀놨냈췄껐섰됐뺐봤줬갔왔샀탔켰폈혔웠맸뗐깼댔셨랐웠몄'.split('').concat('사람', '게한', '범인');
/** 이름이 '한 사람' 자리에 있는 말: 채윤경이, 채윤경은, 채윤경인가요. '채윤경의 가방'은 아니다 */
const doer = (p) => p.aliases.flatMap((a) => ['이', '가', '은', '는', '인', '도', '맞', '씨가', '씨는'].map((x) => a + x));
const withs = (p) => p.aliases.flatMap((a) => ['과', '와', '랑', '이랑', '하고'].map((x) => a + x));

/**
 * 살인이 아닌 사건 (사건 파일의 crime). 예: { "noun": "도난", "deeds": ["훔쳤", "훔친"], "past": "훔쳤" }
 * noun 사건을 부르는 말, deeds 범인이 한 일을 묻는 말, past '누가 ○○나요?'에 넣을 말.
 * 아무도 죽지 않았으므로 죽음을 묻는 말에는 늘 '아니요'라고 답한다.
 */
const DEATH = ['살인', '타살', '살해', '죽였', '죽인', '죽이', '죽었', '죽은', '죽음', '숨졌', '숨진', '숨지', '사망', '시신', '시체', '자살'];
const KILL = new Set(['살인', '타살', '살해', '죽였', '죽인', '죽이', '숨지게']);
const HAPPENED = ['일부러', '고의', '누가', '계획'];
const crimeWords = (crime) => (crime
  ? {
    crime: [...CRIME.filter((w) => !KILL.has(w)), ...crime.deeds, ...DEATH],
    murder: [...MURDER.filter((w) => !KILL.has(w)), ...crime.deeds, crime.noun, ...HAPPENED],
    cases: [...CASE.filter((w) => !DEATH.includes(w)), crime.noun, '이일'],
    together: ['범행', '범인', ...crime.deeds],
    death: [{ all: [DEATH], answer: 'no' }],
  }
  : { crime: CRIME, murder: MURDER, cases: CASE, together: ['죽였', '죽인', '살해', '범행', '범인'], death: [] });

const uniq = (list) => [...new Set(list)];
const wordsOf = (cond) => (cond.all ? cond.all.flat() : cond.any);
const toFinal = (cond) => (cond.all ? { type: 'allGroups', groups: cond.all } : { type: 'any', keywords: cond.any });

/** 간단 양식으로 적은 변형인가 (엔진 형식이면 answerRules가 있다) */
export const isCompact = (v) => v && typeof v === 'object' && v.answerRules === undefined;

export function peopleOf(shared, variant) {
  return variant.people ?? shared.people ?? [];
}

/** 간단 양식 → answerRules */
export function buildAnswerRules(people, v, crime, siblings = []) {
  const W = crimeWords(crime);
  const culprit = people.find((p) => p.id === v.culprit);
  const others = people.filter((p) => p.id !== v.culprit);
  const extra = v.answers ?? {};
  const yesFacts = uniq([
    ...wordsOf(v.motive), ...wordsOf(v.method), ...wordsOf(v.cover), ...v.proof.any, ...(extra.yes ?? []),
  ]);
  const yes = uniq([...yesFacts, ...W.murder, ...STAGED, ...culprit.aliases]);
  const partial = extra.partial ?? ['관련', '관계'];
  const norm = yesFacts.map(normalize);
  // 이 변형에서 사실인 말은 공통 '아니요' 목록에서 뺀다 (예: 약을 탄 변형에서 '약을'). 사고·자살 같은 말은 늘 '아니요'
  const lexicon = [
    ...(crime ? NOT_MURDER.filter((w) => !norm.some((y) => y.includes(normalize(w)))) : NOT_MURDER),
    ...METHODS.filter((w) => {
      const n = normalize(w);
      return !norm.some((y) => y.includes(n) || n.includes(y));
    }),
  ];
  const otherNames = others.flatMap((p) => p.aliases);
  const no = uniq([...(extra.no ?? []), ...lexicon, ...otherNames]);
  // 사실 낱말 안에 '아니요' 낱말이 들어 있으면(예: '경비일지' 속 '경비') 사실 낱말이 이기게 한다
  const guarded = yesFacts.filter((y) => no.some((n) => normalize(y).includes(normalize(n))));

  const deeds = uniq([...wordsOf(v.method), ...wordsOf(v.cover)]);
  const allNames = people.flatMap((p) => p.aliases);
  // 사람 이름까지 보고 정한 규칙은 사건 파일에 적은 것이 우선이다
  const named = (c) => c.all.some((group) => group.some((w) => allNames.some((n) => w === n || (n.length > 2 && w.includes(n)))));

  const combos = [
    ...W.death,
    ...(extra.combos ?? []).filter(named),
    // 물건만 보고 답하기 전에 '누가 했는지'를 먼저 본다. 범인이 한 일을 다른 용의자가 했느냐고 물으면 '아니요'
    ...others.map((p) => ({ all: [doer(culprit), withs(p), deeds, DID], answer: 'partial' })),
    ...others.map((p) => ({ all: [doer(p), withs(culprit), deeds, DID], answer: 'partial' })),
    { all: [doer(culprit), wordsOf(v.cover), DID], answer: 'yes' },
    ...others.map((p) => ({ all: [doer(p), deeds, DID], answer: 'no' })),
    ...(extra.combos ?? []).filter((c) => !named(c)),
    { all: [['둘이', '두사람', '두명', '공범', '같이', '함께'], W.together], answer: 'no' },
    ...others.map((p) => ({ all: [culprit.aliases, p.aliases], answer: 'partial' })),
    ...others.map((p) => ({ all: [p.aliases, W.crime], answer: 'no' })),
    { all: [culprit.aliases, W.crime], answer: 'yes' },
    ...others.map((p) => ({ all: [p.aliases, NIGHT, MET], answer: 'no' })),
    { all: [culprit.aliases, MET], answer: 'yes' },
    ...others.map((p) => ({ all: [p.aliases, W.cases, RELATED], answer: 'no' })),
    { all: [culprit.aliases, W.cases, RELATED], answer: 'yes' },
    ...others.map((p) => ({ all: [p.aliases, INVOLVED], answer: 'no' })),
    { all: [culprit.aliases, INVOLVED], answer: 'yes' },
    { all: [[...ACCIDENT, '자살', '지병', '자연사'], STAGED], answer: 'yes' },
    { all: [[...ACCIDENT, '자살', '지병', '자연사'], ['아니라', '아니고'], [...W.murder, ...W.crime]], answer: 'yes' },
    ...(guarded.length ? [{ all: [guarded], answer: 'yes' }] : []),
  ];
  // 사람 이름과 단서 물건 이름. 이것만 걸리고 모르는 말이 남은 질문에는 '예'·'아니요'로 답하지 않는다
  const objects = (extra.combos ?? []).filter((c) => c.all[1]?.includes('단서')).flatMap((c) => c.all[0]);
  const weak = uniq([...culprit.aliases, ...otherNames, ...v.proof.any, ...objects]);
  // 공통 질문(commonQuestions.js)에서 쓰는 사람 이름과 계획 여부
  const names = { culprit: culprit.aliases, others: otherNames, planned: yes.includes('계획') && !(extra.no ?? []).includes('계획') };
  // 같은 그림의 다른 이야기에서만 사실인 말. 방법·이유를 묻는데 이 말뿐이면 '아니요' (judgeQuestion ④)
  const known = [...yes, ...partial, ...(extra.combos ?? []).filter((c) => c.answer !== 'no').flatMap((c) => c.all.flat())].map(normalize);
  const foreign = uniq(siblings.filter((o) => o.id !== v.id && isCompact(o)).flatMap((o) => [...wordsOf(o.motive), ...wordsOf(o.method), ...o.proof.any]))
    .filter((w) => { const n = normalize(w); return n.length > 1 && !known.some((k) => k.includes(n) || n.includes(k)); });
  // 다른 이야기에서 '예'인 말의 짝. 이 이야기의 사람이나 '예'인 말이 섞인 짝은 쓰지 않는다
  const mineToo = (w) => { const n = normalize(w); return known.some((k) => k === n || (n.length > 1 && k.length > 1 && (k.includes(n) || n.includes(k)))); };
  const foreignPairs = siblings.filter((o) => o.id !== v.id && isCompact(o)).flatMap((o) => o.answers?.combos ?? [])
    .filter((c) => c.answer === 'yes' && c.all.length > 1 && !c.all[1].includes('단서'))
    .map((c) => c.all.map((g) => g.filter((w) => normalize(w).length > 1)))
    .filter((groups) => groups.every((g) => g.length > 0) && groups.some((g) => !g.some(mineToo)));
  return { combos, no, partial, yes, weak, names, foreign, foreignPairs };
}

/** 간단 양식의 힌트 문장 → hints·strongHints·difficulties */
export function buildLevels(v) {
  const at = (texts, turns) => texts.map((text, i) => ({ no: i + 1, afterTurn: turns[i], text }));
  const strong = (texts) => texts.map((text, i) => ({ no: i + 1, text }));
  return {
    hints: at(v.hints, HINT_TURNS.normal),
    strongHints: strong(v.strongHints.slice(0, 2)),
    strongHintCost: 2,
    difficulties: {
      easy: {
        label: '이지', hints: at(v.hints, HINT_TURNS.easy), strongHints: strong(v.strongHints), strongHintCost: 1, closeupSpots: true,
      },
      normal: { label: '노멀' },
      hard: {
        label: '하드', hints: at(v.hardHints, HINT_TURNS.hard), strongHints: strong([v.hardStrongHint]), strongHintCost: 3, closeups: v.hardCloseups,
      },
    },
  };
}

/** 근접 사진: 공통 위치(rect)에 변형의 카드 그림을 입힌다 */
export function buildCloseups(shared, v) {
  return shared.closeups.map((c) => {
    const card = v.cards?.[c.id];
    return {
      id: c.id,
      label: card?.label ?? c.label,
      rect: c.rect,
      image: card ? cardImage(shared.id, v.id, c.id) : c.image,
    };
  });
}

/** 카드 그림 파일 경로. scripts/build-case-art.mjs가 이 이름으로 만든다 */
export const cardImage = (scenarioId, variantId, closeupId) =>
  `assets/scenarios/closeups/${scenarioId}-${variantId}-${closeupId}.svg`;

const SHARED_KEYS = ['id', 'title', 'summary', 'intro', 'image', 'detail', 'sceneText', 'maxTurns', 'options', 'character', 'finalQuestions'];

/** 간단 양식 변형 하나를 엔진이 쓰는 시나리오로 펼친다 */
export function compileVariant(shared, v) {
  const people = peopleOf(shared, v);
  const culprit = people.find((p) => p.id === v.culprit);
  const base = Object.fromEntries(SHARED_KEYS.map((k) => [k, v[k] ?? shared[k]]));
  if (base.detail === undefined) delete base.detail;
  return {
    ...base,
    id: shared.id,
    variantId: v.id,
    closeups: buildCloseups(shared, v),
    answerRules: buildAnswerRules(people, v, shared.crime, shared.variants),
    ...buildLevels(v),
    final: {
      // culpritWords: 이름·직업 말고 관계로 부르는 말(예: '수아 아빠'). 최종 추리에서만 쓴다
      culprit: { type: 'any', keywords: uniq([...culprit.aliases, ...(v.culpritWords ?? [])]) },
      motive: toFinal(v.motive),
      method: toFinal(v.method),
      cover: toFinal(v.cover),
      contradiction: { type: 'any', keywords: v.proof.any },
    },
    truth: v.truth,
    clues: v.clues.map(({ name, explanation }) => ({ name, explanation })),
    decoys: v.decoys.map(({ name, explanation }) => ({ name, explanation })),
  };
}

/** 모범 답안 (검사와 테스트에만 쓴다. 브라우저로 보내지 않는다) */
export function modelAnswer(shared, v) {
  const culprit = peopleOf(shared, v).find((p) => p.id === v.culprit);
  return {
    culprit: culprit.name,
    motive: v.motive.answer,
    method: v.method.answer,
    cover: v.cover.answer,
    contradiction: v.proof.answer,
  };
}

const isText = (x) => typeof x === 'string' && x.trim() !== '';
const isWords = (x) => Array.isArray(x) && x.length > 0 && x.every((w) => typeof w === 'string' && normalize(w) !== '');

/** crime 항목의 형식 검사 */
export function checkCrime(crime) {
  if (crime === undefined) return [];
  if (!isText(crime?.noun) || !isText(crime?.past) || !isWords(crime?.deeds)) return ['crime: noun, past, deeds가 있어야 합니다'];
  return Object.keys(crime).filter((k) => !['noun', 'past', 'deeds'].includes(k)).map((k) => `crime.${k}: 알 수 없는 항목입니다`);
}

/** 간단 양식의 형식 검사. 통과해야 compileVariant를 부를 수 있다 */
export function checkCompactShape(shared, v) {
  const e = [];
  if (!isText(v?.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.id)) return ['id: 영문 소문자·숫자·하이픈만 쓴 문자열이어야 합니다'];
  const allowed = [
    'id', 'title', 'summary', 'intro', 'image', 'sceneText', 'people', 'culprit', 'culpritWords', 'motive', 'method', 'cover', 'proof', 'answers',
    'hints', 'hardHints', 'strongHints', 'hardStrongHint', 'hardCloseups', 'cards', 'truth', 'clues', 'decoys', 'finalQuestions',
  ];
  for (const k of Object.keys(v)) if (!allowed.includes(k)) e.push(`${k}: 알 수 없는 항목입니다`);

  const people = peopleOf(shared, v);
  if (!Array.isArray(people) || people.length < 2) e.push('people: 용의자가 2명 이상 있어야 합니다');
  else {
    people.forEach((p, i) => {
      if (!isText(p?.id) || !isText(p?.name) || !isWords(p?.aliases)) e.push(`people[${i}]: id, name, aliases가 있어야 합니다`);
    });
    if (!people.some((p) => p?.id === v.culprit)) e.push(`culprit: people에 없는 id입니다 (${v.culprit})`);
  }
  if (v.culpritWords !== undefined && !isWords(v.culpritWords)) e.push('culpritWords: 낱말 목록이어야 합니다');
  for (const k of ['motive', 'method', 'cover']) {
    const c = v[k];
    if (!isText(c?.answer)) e.push(`${k}.answer: 모범 답안 문장이 있어야 합니다`);
    const okAll = Array.isArray(c?.all) && c.all.length > 0 && c.all.every(isWords);
    if (!okAll && !isWords(c?.any)) e.push(`${k}: any(낱말 목록) 또는 all(낱말 묶음 목록)이 있어야 합니다`);
  }
  if (!isText(v.proof?.answer) || !isWords(v.proof?.any)) e.push('proof: answer와 any가 있어야 합니다');
  const texts = (k, n) => {
    if (!Array.isArray(v[k]) || v[k].length !== n || !v[k].every(isText)) e.push(`${k}: 문장 ${n}개여야 합니다`);
  };
  texts('hints', 4);
  texts('hardHints', 2);
  texts('strongHints', 3);
  for (const k of ['hardStrongHint', 'truth']) if (!isText(v[k])) e.push(`${k}: 비어 있지 않은 문자열이어야 합니다`);
  const ids = new Set((shared.closeups ?? []).map((c) => c.id));
  if (!Array.isArray(v.hardCloseups) || !v.hardCloseups.every((id) => ids.has(id))) e.push('hardCloseups: closeups에 있는 id 배열이어야 합니다');
  for (const id of Object.keys(v.cards ?? {})) if (!ids.has(id)) e.push(`cards.${id}: closeups에 없는 id입니다`);
  for (const k of ['clues', 'decoys']) {
    if (!Array.isArray(v[k]) || v[k].length === 0) e.push(`${k}: 1개 이상 있어야 합니다`);
    else v[k].forEach((c, i) => {
      if (!isText(c?.name) || !isText(c?.explanation)) e.push(`${k}[${i}]: name과 explanation이 있어야 합니다`);
      if (c?.closeup !== undefined && !ids.has(c.closeup)) e.push(`${k}[${i}].closeup: closeups에 없는 id입니다`);
    });
  }
  if (e.length === 0 && !v.clues.some((c) => c.closeup)) e.push('clues: 근접 사진(closeup)으로 볼 수 있는 단서가 1개 이상 있어야 합니다');
  return e;
}

/**
 * 단서와 정답이 어긋나지 않는지 실제 엔진으로 검사한다.
 * - 모범 답안이 '완벽 해결'인가, 다른 변형의 모범 답안으로는 완벽 해결이 안 되는가
 * - 범인 이름을 물으면 '예', 다른 용의자는 '아니요'인가, 사고인지 물으면 '아니요'인가
 * - 힌트가 범인 이름을 말해 버리지 않는가
 * @param {object} shared 사건 파일
 * @param {{ raw: object, compiled: object }[]} list 간단 양식 변형들
 */
export function checkVariantLogic(shared, list) {
  const e = [];
  for (const { raw: v, compiled: s } of list) {
    const p = `variants.${v.id}`;
    const people = peopleOf(shared, v);
    const mine = judgeFinal(s, modelAnswer(shared, v));
    if (mine.verdict !== 'perfect') {
      const miss = FINAL_ITEMS.filter((k) => !mine.items[k]?.met);
      e.push(`${p}: 모범 답안이 완벽 해결이 아닙니다 (${miss.join(', ')})`);
    }
    for (const person of people) {
      const want = person.id === v.culprit ? 'yes' : 'no';
      for (const name of [person.name, person.aliases.at(-1)]) {
        const got = judgeQuestion(s, `범인은 ${name}인가요?`).answer;
        if (got !== want) e.push(`${p}: "범인은 ${name}인가요?" → ${got} (기대 ${want})`);
      }
      if (want === 'no' && judgeFinal(s, { culprit: person.name }).items.culprit.met) e.push(`${p}: ${person.name}도 범인으로 판정됩니다`);
    }
    const basics = shared.crime
      ? [['그냥 사고인가요?', 'no'], ['누군가 일부러 한 일인가요?', 'yes'], ['살인 사건인가요?', 'no'], ['누가 죽었나요?', 'no'], [`누군가 ${shared.crime.past}나요?`, 'yes']]
      : [['사고로 죽었나요?', 'no'], ['누군가 사고처럼 꾸몄나요?', 'yes'], ['살인 사건인가요?', 'yes']];
    for (const [q, want] of basics) {
      const got = judgeQuestion(s, q).answer;
      if (got !== want) e.push(`${p}: "${q}" → ${got} (기대 ${want})`);
    }
    for (const [key, cond] of [['motive', v.motive], ['method', v.method], ['cover', v.cover], ['proof', v.proof]]) {
      const got = judgeQuestion(s, cond.answer).answer;
      // 결정적 단서는 물건 이름뿐이라 예·아니요로 답하지 않을 수 있다
      if (got === 'no' || (got === 'irrelevant' && key !== 'proof')) e.push(`${p}: 진실(${key})을 그대로 물었는데 '${got}'가 나옵니다: ${cond.answer}`);
    }
    const culprit = people.find((x) => x.id === v.culprit);
    [...v.hints, ...v.hardHints, ...v.strongHints, v.hardStrongHint].forEach((text) => {
      if (normalize(text).includes(normalize(culprit.name))) e.push(`${p}: 힌트에 범인 이름이 그대로 있습니다: ${text}`);
    });
    for (const other of list) {
      if (other.raw.id !== v.id && judgeFinal(s, modelAnswer(shared, other.raw)).verdict === 'perfect') {
        e.push(`${p}: 변형 ${other.raw.id}의 답으로도 완벽 해결이 됩니다 (정답이 달라야 합니다)`);
      }
    }
  }
  return e;
}

/** 판의 변형. 없거나 지워진 변형이면(옛 판 포함) 첫 변형 */
export function variantOf(scenario, variantId) {
  const list = scenario?.variants ?? [];
  return list.find((v) => v.variantId === variantId) ?? list[0] ?? scenario;
}

/**
 * 새 판의 변형을 고른다: ① 아직 해결 못 한 변형 → ② 그중 최근에 한 변형은 피함 → ③ 남은 것 중 무작위.
 * 모두 해결했으면 가장 오래전에 한 변형.
 * @param {string[]} ids 사건의 변형 id
 * @param {{ variant: string, solved: boolean, at: string }[]} plays 이 사건에서 끝낸 판
 * @param {() => number} [random]
 */
export function pickVariant(ids, plays, random = Math.random) {
  const last = new Map();
  const solved = new Set();
  for (const g of plays) {
    if (!last.has(g.variant) || last.get(g.variant) < g.at) last.set(g.variant, g.at);
    if (g.solved) solved.add(g.variant);
  }
  const unsolved = ids.filter((id) => !solved.has(id));
  if (unsolved.length === 0) return [...ids].sort((a, b) => (last.get(a) < last.get(b) ? -1 : 1))[0];
  const recent = [...last].sort((a, b) => (a[1] < b[1] ? 1 : -1))[0]?.[0];
  const pool = unsolved.length > 1 ? unsolved.filter((id) => id !== recent) : unsolved;
  return pool[Math.floor(random() * pool.length) % pool.length];
}
