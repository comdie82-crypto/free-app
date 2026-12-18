// 목업 전용 가짜 시나리오. 진짜 시나리오(back/scenarios/)의 내용은 하나도 쓰지 않는다.
// 답·힌트·정답·해설은 모두 화면 확인용으로 지어낸 것이다.
export const MOCK_SCENARIOS = [
  {
    id: 'mock-missing-cake',
    title: '연습 사건: 사라진 생일 케이크 (목업)',
    intro: '파티 직전, 냉장고에 넣어 둔 생일 케이크가 사라졌다.\n누가, 어떻게 가져갔을까?',
    image: 'assets/scenarios/placeholder.svg',
    sceneText: '그림 준비 중',
    maxTurns: 10,
    // 앞에서부터 처음 맞는 규칙의 답을 쓴다. 맞는 게 없으면 irrelevant.
    rules: [
      { words: ['고양이', '동물'], answer: 'no' },
      { words: ['동생', '가족'], answer: 'yes' },
      { words: ['냉장고', '부엌'], answer: 'partial' },
    ],
    hints: [
      { no: 1, afterTurn: 3, text: '(가짜 힌트) 냉장고 문에 작은 손자국이 있다.' },
      { no: 2, afterTurn: 5, text: '(가짜 힌트) 쓰레기통에 케이크 상자 끈이 버려져 있다.' },
      { no: 3, afterTurn: 7, text: '(가짜 힌트) 동생 방에서 생크림 냄새가 난다.' },
      { no: 4, afterTurn: 9, text: '(가짜 힌트) 의자 하나가 냉장고 앞으로 옮겨져 있다.' },
    ],
    final: {
      culprit: ['동생'],
      method: ['의자'],
      contradiction: ['손자국', '생크림'],
    },
    truth: '(가짜 진실) 동생이 의자를 밟고 올라가 케이크를 꺼내 방에서 먹었다.',
    clues: [
      { name: '손자국', explanation: '(가짜 해설) 어른 손보다 작은 자국이다.' },
      { name: '옮겨진 의자', explanation: '(가짜 해설) 키가 닿지 않아 의자를 썼다.' },
    ],
    decoys: [
      { name: '열린 창문', explanation: '(가짜 해설) 환기를 위해 열어 둔 것일 뿐이다.' },
    ],
  },
  {
    id: 'mock-cafe-picture',
    title: '그림 확인용 사건 (목업 — 답은 가짜)',
    intro: '목업 화면 확인용 사건입니다. 그림만 실제 그림이고,\n도입부·답·힌트·정답·해설은 모두 가짜입니다.',
    image: 'assets/scenarios/cafe-after-hours.svg',
    sceneText: '목업 장면 설명',
    maxTurns: 10,
    rules: [
      { words: ['외계인', '유령'], answer: 'no' },
      { words: ['목업', '가짜'], answer: 'yes' },
      { words: ['그림'], answer: 'partial' },
    ],
    hints: [
      { no: 1, afterTurn: 3, text: '(가짜 힌트 1) 이 힌트는 화면 확인용입니다.' },
      { no: 2, afterTurn: 5, text: '(가짜 힌트 2) 이 힌트는 화면 확인용입니다.' },
      { no: 3, afterTurn: 7, text: '(가짜 힌트 3) 이 힌트는 화면 확인용입니다.' },
      { no: 4, afterTurn: 9, text: '(가짜 힌트 4) 이 힌트는 화면 확인용입니다.' },
    ],
    final: {
      culprit: ['테스트'],
      method: ['목업'],
      contradiction: ['가짜'],
    },
    truth: '(가짜 진실) 목업 화면에는 진짜 정답이 없습니다. 실제 판정은 백엔드 연결(WU-07) 뒤에 확인하세요.',
    clues: [{ name: '(가짜 단서)', explanation: '(가짜 해설) 화면 확인용입니다.' }],
    decoys: [{ name: '(가짜 미끼)', explanation: '(가짜 해설) 화면 확인용입니다.' }],
  },
];
