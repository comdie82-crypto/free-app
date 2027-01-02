// 진행자 하린의 대사 (TECH_SPEC 9장: 대사는 화면 코드에 둔다).
// 답의 뜻은 서버가 준 코드(yes/no/partial/irrelevant)로만 정하고, 대사는 그 뜻을 바꾸지 않는다.
// irrelevant는 '걸린 규칙이 없음'이다. 못 알아들은 질문일 수 있으므로 사건과 관계없다고 단정하지 않는다 (PRD 4.3).
// 설명이나 단서를 덧붙이지 않는다 (N-06).

const LINES = {
  yes: ['네, 그렇습니다.', '맞습니다.', '네, 사실입니다.'],
  no: ['아니요, 그렇지 않습니다.', '아닙니다.', '아니요, 사실이 아닙니다.'],
  partial: ['일부는 맞습니다.', '절반은 사실입니다.', '맞는 부분도 있습니다.'],
  irrelevant: [
    '그 말만으로는 답하기 어렵습니다. 질문 횟수는 그대로이니 다르게 물어봐 주십시오.',
    '예, 아니요로 답하기 어려운 질문입니다. 횟수는 줄지 않았으니 다른 말로 물어봐 주십시오.',
    '조금 더 구체적으로 물어봐 주십시오. 이번 질문은 횟수에 넣지 않겠습니다.',
  ],
};

const GREETINGS = [
  '무엇을 확인하시겠습니까? 예, 아니요로 답해 드리겠습니다.',
  '말씀하십시오. 예, 아니요로만 답해 드리겠습니다.',
  '다음 질문을 듣겠습니다.',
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

export const greeting = (remaining) => `${pick(GREETINGS, 'greet')} 남은 질문은 ${remaining}번입니다.`;

export const STRONG_HINT_INTRO = '한 가지만 더 말씀드리겠습니다.';
export const AUTO_HINT_INTRO = '새로운 힌트가 하나 열렸습니다.';
export const OUT_OF_QUESTIONS = '질문은 여기까지입니다. 이제 탐정님의 추리를 들려주십시오.';
