// 목업 전용 가짜 시나리오. 진짜 시나리오(back/scenarios/)의 내용은 하나도 쓰지 않는다.
// 답·힌트·정답·해설은 모두 화면 확인용으로 지어낸 것이다.
// 캐릭터·근접 사진 위치는 그림에 보이는 것만 담은 공개 정보라 실제 화면과 같게 둔다 (WU-11 메모 표).
const CHARACTER = { name: '진행자 하린', image: 'assets/characters/host-harin.png' };
const VIEW = new URLSearchParams(location.search);
const CAFE_CLOSEUPS = [
  ['receipt', '영수증', 60.5, 49.5, 5.4, 28.5],
  ['memo', '계산대 메모', 69.3, 56, 3.2, 5.4],
  ['cups', '싱크대 컵', 68, 85.5, 15.5, 13.5],
  ['cctv', 'CCTV 선반', 67, 22, 11.5, 22],
  ['tamper-holder', '에스프레소 머신 옆', 93.3, 47, 6.7, 23],
  ['beans', '쏟아진 원두', 23.3, 82.5, 15.8, 13.5],
  ['menu', '메뉴판', 49.4, 22, 13.9, 17.5],
].map(([id, label, x, y, w, h]) => ({ id, label, rect: { x, y, w, h }, image: `assets/scenarios/closeups/${id}.svg` }));

export const MOCK_SCENARIOS = [
  {
    id: 'mock-missing-cake',
    title: '연습 사건: 사라진 생일 케이크 (목업)',
    intro: '파티 직전, 냉장고에 넣어 둔 생일 케이크가 사라졌다.\n누가, 어떻게 가져갔을까?',
    image: 'assets/scenarios/placeholder.svg',
    sceneText: '그림 준비 중',
    maxTurns: 20,
    strongHintCost: 2,
    character: CHARACTER,
    // 앞에서부터 처음 맞는 규칙의 답을 쓴다. 맞는 게 없으면 irrelevant.
    rules: [
      { words: ['고양이', '동물'], answer: 'no' },
      { words: ['동생', '가족'], answer: 'yes' },
      { words: ['냉장고', '부엌'], answer: 'partial' },
    ],
    hints: [
      { no: 1, afterTurn: 5, text: '(가짜 힌트) 냉장고 문에 작은 손자국이 있다.' },
      { no: 2, afterTurn: 10, text: '(가짜 힌트) 쓰레기통에 케이크 상자 끈이 버려져 있다.' },
      { no: 3, afterTurn: 14, text: '(가짜 힌트) 동생 방에서 생크림 냄새가 난다.' },
      { no: 4, afterTurn: 17, text: '(가짜 힌트) 의자 하나가 냉장고 앞으로 옮겨져 있다.' },
    ],
    strongHints: [
      { no: 1, text: '(가짜 강한 힌트 1) 냉장고 앞 의자를 보세요.' },
      { no: 2, text: '(가짜 강한 힌트 2) 생크림 냄새가 나는 방을 떠올리세요.' },
    ],
    closeups: [],
    summary: '(목업) 냉장고 속 생일 케이크가 사라졌다.',
    final: { culprit: ['동생'], motive: ['배고'], method: ['의자'], cover: ['상자'], contradiction: ['손자국', '생크림'] },
    variants: [
      { id: 'a' },
      {
        id: 'b',
        final: { culprit: ['아빠'], motive: ['깜짝'], method: ['자동차'], cover: ['메모'], contradiction: ['영수증'] },
        truth: '(가짜 진실 — 변형 b) 아빠가 더 큰 케이크로 바꾸려고 자동차에 실어 갔다.',
      },
    ],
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
    image: 'assets/scenarios/cafe-after-hours.png',
    imageHd: `assets/scenarios/hd/${VIEW.get('case') || 'cafe-after-hours'}.webp`,
    detail: `assets/scenarios/details/${VIEW.get('case') || 'cafe-after-hours'}-${VIEW.get('v') || 'base'}.svg`, // 확인용: ?case=사건&v=변형
    sceneText: '목업 장면 설명',
    maxTurns: 20,
    strongHintCost: 2,
    character: CHARACTER,
    rules: [
      { words: ['외계인', '유령'], answer: 'no' },
      { words: ['목업', '가짜'], answer: 'yes' },
      { words: ['그림'], answer: 'partial' },
    ],
    hints: [
      { no: 1, afterTurn: 5, text: '(가짜 힌트 1) 이 힌트는 화면 확인용입니다.' },
      { no: 2, afterTurn: 10, text: '(가짜 힌트 2) 이 힌트는 화면 확인용입니다.' },
      { no: 3, afterTurn: 14, text: '(가짜 힌트 3) 이 힌트는 화면 확인용입니다.' },
      { no: 4, afterTurn: 17, text: '(가짜 힌트 4) 이 힌트는 화면 확인용입니다.' },
    ],
    strongHints: [
      { no: 1, text: '(가짜 강한 힌트 1) 이 강한 힌트는 화면 확인용입니다.' },
      { no: 2, text: '(가짜 강한 힌트 2) 이 강한 힌트는 화면 확인용입니다.' },
    ],
    closeups: CAFE_CLOSEUPS,
    summary: '(목업) 그림과 근접 사진을 확인하는 사건.',
    final: { culprit: ['테스트'], motive: ['확인'], method: ['목업'], cover: ['화면'], contradiction: ['가짜'] },
    variants: [
      { id: 'a' },
      { id: 'b', final: { culprit: ['연습'], motive: ['확인'], method: ['목업'], cover: ['화면'], contradiction: ['가짜'] }, truth: '(가짜 진실 — 변형 b)' },
    ],
    truth: '(가짜 진실) 목업 화면에는 진짜 정답이 없습니다. 실제 판정은 백엔드 연결(WU-07) 뒤에 확인하세요.',
    clues: [{ name: '(가짜 단서)', explanation: '(가짜 해설) 화면 확인용입니다.' }],
    decoys: [{ name: '(가짜 미끼)', explanation: '(가짜 해설) 화면 확인용입니다.' }],
  },
];

// 난이도 (WU-13, PRD 4.10). 목업은 시나리오마다 따로 적지 않고 같은 규칙으로 만든다 (문구는 모두 가짜).
export const MOCK_DIFFICULTIES = ['easy', 'normal', 'hard'];
export const MOCK_DIFFICULTY_LABEL = { easy: '이지', normal: '노멀', hard: '하드' };

/** 최종 추리 질문 5개 (WU-17, 문구는 가짜) */
export const MOCK_FINAL = [
  { key: 'culprit', label: '범인', question: '(목업) 이 일을 벌인 사람은 누구인가요?' },
  { key: 'motive', label: '동기', question: '(목업) 그 사람은 왜 그랬나요?' },
  { key: 'method', label: '범행 방법', question: '(목업) 무엇을 써서 어떻게 했나요?' },
  { key: 'cover', label: '은폐', question: '(목업) 들키지 않으려고 무엇을 했나요?' },
  { key: 'contradiction', label: '결정적 단서', question: '(목업) 거짓말을 보여 주는 단서는 무엇인가요?' },
];

/** 난이도를 적용한 목업 시나리오 사본 */
export function mockLevel(s, difficulty) {
  if (difficulty === 'easy') {
    const turns = [3, 6, 9, 12];
    return {
      ...s,
      hints: s.hints.map((h, i) => ({ ...h, afterTurn: turns[i] ?? h.afterTurn })),
      strongHints: [...s.strongHints, { no: s.strongHints.length + 1, text: '(가짜 강한 힌트 — 이지 전용) 결정적 모순은 그림 속에 있습니다.' }],
      strongHintCost: 1,
      closeupSpots: true,
    };
  }
  if (difficulty === 'hard') {
    return {
      ...s,
      hints: [
        { no: 1, afterTurn: 10, text: '(가짜 힌트 — 하드) 처음 판단을 의심하세요.' },
        { no: 2, afterTurn: 15, text: '(가짜 힌트 — 하드) 흔적은 남습니다.' },
      ],
      strongHints: [{ no: 1, text: '(가짜 강한 힌트 — 하드) 화면 확인용입니다.' }],
      strongHintCost: 3,
      closeups: s.closeups.filter((c) => c.id === 'receipt' || c.id === 'memo'),
      closeupSpots: false,
    };
  }
  return { ...s, closeupSpots: false };
}
