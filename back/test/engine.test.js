// 게임 엔진 단위 테스트 — 테스트용 가짜 시나리오만 사용한다 (실제 시나리오는 WU-02).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { normalize, findKeywords } from '../src/engine/normalize.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';
import { hintsToReveal } from '../src/engine/hints.js';
import { judgeFinal } from '../src/engine/judgeFinal.js';

const fake = {
  id: 'test-fake',
  maxTurns: 10,
  answerRules: {
    combos: [{ all: [['사고', '미끄러'], ['꾸미', '꾸민', '위장', '조작']], answer: 'yes' }],
    no: ['사고', '미끄러', '자살', '강도'],
    partial: ['물', '머리'],
    yes: ['살인', '타살', '동업자', 'Tamper'],
  },
  hints: [
    { no: 3, afterTurn: 7, text: '힌트3' },
    { no: 1, afterTurn: 3, text: '힌트1' },
    { no: 2, afterTurn: 5, text: '힌트2' },
    { no: 4, afterTurn: 9, text: '힌트4' },
  ],
  final: {
    culprit: { type: 'any', keywords: ['가짜범인', '동업자'] },
    method: { type: 'allGroups', groups: [['망치', '둔기'], ['위장', '사고처럼']] },
    contradiction: { type: 'any', keywords: ['영수증', '립스틱'] },
  },
};

describe('① normalize', () => {
  test('공백 제거', () => assert.equal(normalize('  누가 \t범인\n인가요 '), '누가범인인가요'));
  test('문장부호·기호 제거', () => assert.equal(normalize('살인인가요?!..,"(정말)"~'), '살인인가요정말'));
  test('영문 소문자', () => assert.equal(normalize('TAMPER Tool'), 'tampertool'));
  test('한글·숫자는 유지', () => assert.equal(normalize('3시 영수증'), '3시영수증'));
  test('문자열이 아니면 빈 문자열', () => {
    assert.equal(normalize(undefined), '');
    assert.equal(normalize(null), '');
    assert.equal(normalize(42), '');
  });
  test('findKeywords는 키워드도 정리해 부분 문자열로 비교', () => {
    assert.deepEqual(findKeywords(normalize('사고 처럼 보였나요'), ['사고처럼', '살인']), ['사고처럼']);
  });
});

describe('② judgeQuestion', () => {
  const j = (q) => judgeQuestion(fake, q);

  test('조합 규칙이 단일 키워드(no)보다 먼저', () => {
    assert.deepEqual(j('누군가 사고로 꾸민 건가요?'), { answer: 'yes', matched: ['사고', '꾸민'] });
    assert.equal(j('미끄러진 걸로 위장했나요').answer, 'yes');
  });
  test('조합 규칙은 모든 그룹이 걸려야 적용', () => {
    assert.deepEqual(j('사고였나요?'), { answer: 'no', matched: ['사고'] });
  });
  test('no가 partial·yes보다 우선', () => {
    assert.deepEqual(j('강도가 머리를 쳐서 살인했나요?'), { answer: 'no', matched: ['강도'] });
  });
  test('partial이 yes보다 우선', () => {
    assert.deepEqual(j('머리를 맞은 살인인가요'), { answer: 'partial', matched: ['머리'] });
  });
  test('yes', () => {
    assert.deepEqual(j('동업자가 범인인가요?'), { answer: 'yes', matched: ['동업자'] });
  });
  test('조사가 붙어도 부분 문자열로 잡힘, 영문 대소문자 무시', () => {
    assert.equal(j('타살이에요?').answer, 'yes');
    assert.deepEqual(j('tamper를 썼나요'), { answer: 'yes', matched: ['Tamper'] });
  });
  test('같은 답 종류의 키워드가 여러 개면 모두 matched', () => {
    assert.deepEqual(j('동업자의 타살?'), { answer: 'yes', matched: ['타살', '동업자'] });
  });
  test('아무것도 안 걸리면 irrelevant, matched 빈 배열', () => {
    assert.deepEqual(j('날씨가 맑았나요?'), { answer: 'irrelevant', matched: [] });
  });
  test('빈 질문·공백·문장부호만 있으면 irrelevant', () => {
    assert.deepEqual(j(''), { answer: 'irrelevant', matched: [] });
    assert.deepEqual(j('  ?! '), { answer: 'irrelevant', matched: [] });
    assert.deepEqual(j(undefined), { answer: 'irrelevant', matched: [] });
  });
  test('combos가 없는 시나리오도 동작', () => {
    const s = { answerRules: { no: ['사고'], yes: ['살인'] } };
    assert.equal(judgeQuestion(s, '사고인가요').answer, 'no');
    assert.equal(judgeQuestion(s, '살인인가요').answer, 'yes');
  });
});

describe('③ hintsToReveal (3·5·7·9턴 경계값)', () => {
  const cases = [
    [0, []], [1, []], [2, []],
    [3, [1]], [4, [1]],
    [5, [1, 2]], [6, [1, 2]],
    [7, [1, 2, 3]], [8, [1, 2, 3]],
    [9, [1, 2, 3, 4]], [10, [1, 2, 3, 4]],
  ];
  for (const [turn, expected] of cases) {
    test(`${turn}턴 → [${expected.join(', ')}]`, () => assert.deepEqual(hintsToReveal(fake, turn), expected));
  }
  test('turn이 숫자가 아니면 빈 배열', () => assert.deepEqual(hintsToReveal(fake, undefined), []));
});

describe('④ judgeFinal', () => {
  const full = {
    culprit: '가짜범인이 범인',
    method: '둔기로 때리고 사고처럼 보이게 함',
    contradiction: '영수증 시간이 안 맞음',
  };

  test('3개 충족 → perfect', () => {
    const r = judgeFinal(fake, full);
    assert.equal(r.verdict, 'perfect');
    assert.equal(r.metCount, 3);
    assert.deepEqual(r.items.culprit, { met: true, matched: ['가짜범인'] });
    assert.deepEqual(r.items.method, { met: true, matched: ['둔기', '사고처럼'] });
    assert.deepEqual(r.items.contradiction, { met: true, matched: ['영수증'] });
  });
  test('2개 충족 → partial', () => {
    const r = judgeFinal(fake, { ...full, contradiction: '모르겠음' });
    assert.equal(r.verdict, 'partial');
    assert.equal(r.metCount, 2);
    assert.equal(r.items.contradiction.met, false);
  });
  test('1개 충족 → unsolved', () => {
    const r = judgeFinal(fake, { culprit: '동업자', method: '모름', contradiction: '모름' });
    assert.equal(r.verdict, 'unsolved');
    assert.equal(r.metCount, 1);
  });
  test('0개 충족 → unsolved', () => {
    const r = judgeFinal(fake, { culprit: '모름', method: '모름', contradiction: '모름' });
    assert.equal(r.verdict, 'unsolved');
    assert.equal(r.metCount, 0);
  });
  test('any: 키워드 중 하나만 있어도 충족', () => {
    assert.equal(judgeFinal(fake, { contradiction: '립스틱 자국' }).items.contradiction.met, true);
  });
  test('allGroups: 한 그룹만 걸리면 미충족', () => {
    const r = judgeFinal(fake, { method: '망치로 때림' });
    assert.equal(r.items.method.met, false);
    assert.deepEqual(r.items.method.matched, ['망치']);
  });
  test('allGroups: 입력의 공백·부호를 정리한 뒤 비교', () => {
    assert.equal(judgeFinal(fake, { method: '둔기, 사고 처럼!' }).items.method.met, true);
  });
  test('빈 칸·누락·공백만 → 미충족', () => {
    const r = judgeFinal(fake, { culprit: '', method: '   ' });
    assert.equal(r.metCount, 0);
    assert.equal(r.verdict, 'unsolved');
    for (const k of ['culprit', 'method', 'contradiction']) assert.deepEqual(r.items[k], { met: false, matched: [] });
    assert.equal(judgeFinal(fake).verdict, 'unsolved');
  });
  test('알 수 없는 조건 type이면 오류', () => {
    const bad = { final: { ...fake.final, culprit: { type: 'regex', keywords: ['x'] } } };
    assert.throws(() => judgeFinal(bad, { culprit: 'x' }), /type/);
  });
});
