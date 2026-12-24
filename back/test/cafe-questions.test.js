// 엔진 형식 견본(WU-21 전의 카페 사건)으로 보는 질문 판정과 최종 판정. 게임에 쓰는 이야기는 case-questions.test.js
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

import { loadScenarioFile } from '../src/scenarios.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';
import { judgeFinal } from '../src/engine/judgeFinal.js';

const cafe = loadScenarioFile(fileURLToPath(new URL('./fixtures/cafe-after-hours.json', import.meta.url)));

// [질문, 기대 답]
const QUESTIONS = [
  // 아니요 — 사고·혼자·자살·강도·직원·원두
  ['사고로 죽었나요?', 'no'],
  ['젖은 바닥에 미끄러져서 죽었나요?', 'no'],
  ['청소하다가 실수로 넘어졌나요?', 'no'],
  ['사장이 그날 밤 혼자 있었나요?', 'no'],
  ['자살인가요?', 'no'],
  ['강도가 들어왔나요?', 'no'],
  ['외부인이 침입했나요?', 'no'],
  ['직원 이준호가 범인인가요?', 'no'],
  ['쏟아진 원두 때문에 미끄러졌나요?', 'no'],
  ['원두가 다툼의 흔적인가요?', 'no'],
  ['미끄럼 주의 표지판이 단서인가요?', 'no'],
  ['칼에 찔렸나요?', 'no'],
  ['독살인가요?', 'no'],
  ['CCTV가 켜져 있었나요?', 'no'],
  ['대걸레가 젖어 있나요?', 'no'],
  ['대걸레로 바닥을 청소했나요?', 'no'],
  ['사장의 장우산이 젖어 있나요?', 'no'],
  ['사장이 립스틱을 발랐나요?', 'no'],
  ['넘어지면서 머리를 부딪쳤나요?', 'no'],
  ['탬퍼가 제자리에 있나요?', 'no'],
  // 예 — 살인·다른 사람·동업자·둔기·돈·단서·위장
  ['살인 사건인가요?', 'yes'],
  ['타살인가요?', 'yes'],
  ['그날 밤 다른 사람이 함께 있었나요?', 'yes'],
  ['누군가 사장을 죽였나요?', 'yes'],
  ['동업자 서지안이 관련되어 있나요?', 'yes'],
  ['서지안이 범인인가요?', 'yes'],
  ['둔기로 맞았나요?', 'yes'],
  ['탬퍼가 흉기인가요?', 'yes'],
  ['머리를 맞았나요?', 'yes'],
  ['뒤통수를 맞았나요?', 'yes'],
  ['돈 문제 때문인가요?', 'yes'],
  ['장부와 관련이 있나요?', 'yes'],
  ['영수증이 중요한 단서인가요?', 'yes'],
  ['마감 후에 아메리카노 두 잔을 샀나요?', 'yes'],
  ['컵에 립스틱 자국이 있나요?', 'yes'],
  ['싱크대에 컵이 두 개 있나요?', 'yes'],
  ['내려진 의자 두 개가 단서인가요?', 'yes'],
  ['대걸레가 말라 있나요?', 'yes'],
  ['CCTV를 누가 일부러 껐나요?', 'yes'],
  ['녹화기 플러그가 뽑혀 있나요?', 'yes'],
  ['우산꽂이의 젖은 우산이 범인 것인가요?', 'yes'],
  ['탬퍼를 씻어 두었나요?', 'yes'],
  ['누군가 사고로 꾸몄나요?', 'yes'],
  ['사고처럼 보이게 위장했나요?', 'yes'],
  ['바닥의 물을 누가 일부러 뿌렸나요?', 'yes'],
  ['사고가 아니라 살인인가요?', 'yes'],
  ['직원은 저녁 7시에 퇴근했나요?', 'yes'],
  ['원두는 낮에 직원이 쏟았나요?', 'yes'],
  ['두 사람이 다퉜나요?', 'yes'],
  // 2026-12-18 실제 플레이 질문 + 비슷한 표현 (사건에 없는 이야기·공범은 아니요)
  ['서지안이 한도윤의 애인과 바람을 피웠나요?', 'no'],
  ['그럼 한도윤의 애인과 서지안이 같이 죽였나요?', 'no'],
  ['연인과 다퉜나요?', 'no'],
  ['연인이 바람을 피웠나요?', 'no'],
  ['연인과 같이 차를 마셨나요?', 'no'],
  ['범인이 여자친구인가요?', 'no'],
  ['서지안이 사장의 애인인가요?', 'no'],
  ['사장의 아내가 범인인가요?', 'no'],
  ['치정 사건인가요?', 'no'],
  ['공범이 있나요?', 'no'],
  ['범인이 두 명인가요?', 'no'],
  ['서지안과 이준호가 같이 죽였나요?', 'no'],
  ['둘이 함께 사장을 죽였나요?', 'no'],
  ['사고가 아니라 둘이 함께 죽였나요?', 'no'],
  ['실족사인가요?', 'no'],
  ['자연사인가요?', 'no'],
  ['서지안와 이준호가 관련이 있나요?', 'partial'],
  ['서지안이나 이준호가 범인인가요?', 'partial'],
  ['범인이 관계자인가요?', 'yes'],
  ['범인은 사장과 아는 사람인가요?', 'yes'],
  ['범인이 지인인가요?', 'yes'],
  ['마감 후 누군가 찾아왔나요?', 'yes'],
  ['영업마감후 누군가 왔었나요?', 'yes'],
  ['이 사건과 서지안이 관련이 있나요?', 'yes'],
  ['서지안과 몸싸움이 있었나요?', 'yes'],
  ['죽은 뒤에 주방으로 옮긴 건가요?', 'yes'],
  ['죽음에 우산이 관련이 있나요?', 'yes'],
  ['무거운 도구로 맞았나요?', 'yes'],
  // 일부 맞음 — 바닥의 물, 머리 부상
  ['바닥의 물이 죽음과 관련 있나요?', 'partial'],
  ['물웅덩이가 사망 원인인가요?', 'partial'],
  ['머리를 다쳤나요?', 'partial'],
  ['사장이 크게 다쳤나요?', 'partial'],
  // 무관함 — 메뉴, 원두 종류, 화분, 날씨
  ['메뉴판에 적힌 메뉴가 중요한가요?', 'irrelevant'],
  ['원두 종류가 무엇인가요?', 'irrelevant'],
  ['창가 화분이 무슨 꽃인가요?', 'irrelevant'],
  ['오늘 날씨가 어땠나요?', 'irrelevant'],
  ['카페 이름이 모퉁이인가요?', 'irrelevant'],
  ['', 'irrelevant'],
  ['?!...', 'irrelevant'],
];

describe('예상 질문 표 (질문 → 기대 답)', () => {
  test('30개 이상', () => assert.ok(QUESTIONS.length >= 30, `현재 ${QUESTIONS.length}개`));

  for (const [question, expected] of QUESTIONS) {
    test(`${JSON.stringify(question)} → ${expected}`, () => {
      const { answer, matched } = judgeQuestion(cafe, question);
      assert.equal(answer, expected, `matched=${JSON.stringify(matched)}`);
    });
  }
});

describe('최종 판정 예시', () => {
  const answerExamples = [
    {
      culprit: '동업자 서지안',
      motive: '장부로 횡령이 들켜서',
      method: '탬퍼로 뒤통수를 내리쳤다',
      cover: '바닥에 물을 뿌려 사고처럼 꾸몄다',
      contradiction: '마감 후 23:40 아메리카노 2잔 영수증과 립스틱 묻은 컵',
    },
    {
      culprit: '서지안',
      motive: '카페 돈을 빼돌린 걸 신고당할까 봐',
      method: '둔기로 때려 죽였다',
      cover: '미끄러진 사고로 위장',
      contradiction: '대걸레가 바싹 말라 있다',
    },
    {
      culprit: '공동대표',
      motive: '공금 횡령',
      method: '탬퍼로 쳤다',
      cover: '녹화기 플러그를 뽑고 도구를 씻었다',
      contradiction: 'CCTV 녹화기 플러그가 뽑혀 있음',
    },
  ];

  for (const input of answerExamples) {
    test(`정답 입력 → perfect: ${input.culprit}`, () => {
      const r = judgeFinal(cafe, input);
      assert.equal(r.verdict, 'perfect', JSON.stringify(r.items));
      assert.equal(r.metCount, 5);
    });
  }

  test('범인·동기·단서만 맞힘 (3/5) → partial', () => {
    const r = judgeFinal(cafe, {
      culprit: '서지안',
      motive: '장부로 횡령이 들켜서',
      method: '독을 탔다',
      contradiction: '우산꽂이의 젖은 우산',
    });
    assert.equal(r.verdict, 'partial');
    assert.equal(r.items.method.met, false);
  });

  test('은폐를 못 쓰면 은폐만 미충족 (4/5) → partial', () => {
    const r = judgeFinal(cafe, {
      culprit: '동업자',
      motive: '장부로 횡령이 들켜서',
      method: '탬퍼로 때렸다',
      cover: '모르겠다',
      contradiction: '의자 두 개가 내려져 있음',
    });
    assert.equal(r.verdict, 'partial');
    assert.equal(r.metCount, 4);
    assert.equal(r.items.cover.met, false);
  });

  test('범인을 틀림 → partial', () => {
    const r = judgeFinal(cafe, {
      culprit: '직원 이준호',
      motive: '장부로 횡령이 들켜서',
      method: '탬퍼로 때렸다',
      cover: '바닥에 물을 뿌려 사고처럼 꾸몄다',
      contradiction: '영수증',
    });
    assert.equal(r.verdict, 'partial');
    assert.equal(r.items.culprit.met, false);
  });

  test('엉뚱한 입력 → unsolved', () => {
    const r = judgeFinal(cafe, {
      culprit: '강도',
      method: '미끄러져 넘어짐',
      contradiction: '쏟아진 원두',
    });
    assert.equal(r.verdict, 'unsolved');
    assert.equal(r.metCount, 0);
  });

  test('빈 입력 → unsolved', () => {
    assert.equal(judgeFinal(cafe, {}).verdict, 'unsolved');
  });
});
