// 진행자 하린의 대사 (TECH_SPEC 9장: 대사는 화면 코드에 둔다).
// 답의 뜻은 서버가 준 코드(yes/no/partial/irrelevant)로만 정하고, 대사는 그 뜻을 바꾸지 않는다.
// 설명이나 단서를 덧붙이지 않는다 (N-06).

const LINES = {
  yes: ['네, 맞아요.', '맞아요.', '네, 그렇습니다.'],
  no: ['아니요, 그건 아니에요.', '아니요.', '그렇지 않아요.'],
  partial: ['일부는 맞아요.', '반은 맞아요.', '맞는 부분도 있어요.'],
  irrelevant: ['그건 사건과 관계없어요.', '사건과는 상관없는 이야기예요.', '그건 이번 일과 무관해요.'],
};

const GREETINGS = [
  '무엇이 궁금하세요? 예, 아니요로 답해 드릴게요.',
  '질문을 들려주세요. 예, 아니요로만 답할게요.',
  '다음 질문은요?',
];

let last = {};

function pick(list, key) {
  // 같은 대사가 연달아 나오지 않게
  let i = Math.floor(Math.random() * list.length);
  if (list.length > 1 && i === last[key]) i = (i + 1) % list.length;
  last[key] = i;
  return list[i];
}

export const answerLine = (answer) => pick(LINES[answer] || LINES.irrelevant, answer);

export const greeting = (remaining) => `${pick(GREETINGS, 'greet')} 남은 질문은 ${remaining}번이에요.`;

export const STRONG_HINT_INTRO = '특별히 하나 알려 드릴게요.';
export const AUTO_HINT_INTRO = '그리고 힌트가 하나 열렸어요.';
export const OUT_OF_QUESTIONS = '질문은 여기까지예요. 이제 당신의 추리를 들려주세요.';
