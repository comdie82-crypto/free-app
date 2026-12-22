// WU-15 추가 시나리오 '폐관 후 미술관'·'야간 열차' — 실제 시나리오 + 엔진으로 확인한다.
// 질문이 기대와 다르게 나오면 엔진이 아니라 시나리오 키워드·조합 규칙을 보강한다.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SCENARIO_DIR, loadScenarioFile, loadAllScenarios } from '../src/scenarios.js';
import { judgeQuestion, ANSWERS } from '../src/engine/judgeQuestion.js';
import { judgeFinal } from '../src/engine/judgeFinal.js';
import { levelScenario } from '../src/engine/difficulty.js';

const FRONT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'front');

const CASES = [
  {
    id: 'museum-after-close',
    title: '폐관 후 미술관',
    // 근접 사진: 단서 4곳 + 미끼 2곳 (PRD 4.6 — 미끼에도 근접 사진을 둔다)
    clueCloseups: ['logbook', 'painting-corner', 'glove', 'sensor'],
    decoyCloseups: ['statue-note', 'flashlight'],
    hardCloseups: ['logbook', 'statue-note'],
    questions: [
      // 아니요 — 사고·혼자·자살·강도·다른 관계자·미끼
      ['계단에서 헛디뎌 떨어졌나요?', 'no'],
      ['사고로 죽었나요?', 'no'],
      ['어두워서 넘어졌나요?', 'no'],
      ['큐레이터는 그날 밤 혼자 있었나요?', 'no'],
      ['자살인가요?', 'no'],
      ['강도가 들었나요?', 'no'],
      ['관장이 범인인가요?', 'no'],
      ['경비원 오만석이 범인인가요?', 'no'],
      ['관장이 그림을 바꿔치기했나요?', 'no'],
      ['걸린 그림이 진품인가요?', 'no'],
      ['센서가 켜져 있었나요?', 'no'],
      ['그 장갑은 큐레이터의 것인가요?', 'no'],
      ['물감이 오래된 건가요?', 'no'],
      ['깨진 조각상이 다툼의 흔적인가요?', 'no'],
      ['손전등이 단서인가요?', 'no'],
      ['칼에 찔렸나요?', 'no'],
      ['공범이 있나요?', 'no'],
      // 예 — 살인·밀침·복원가·위작·단서
      ['살인 사건인가요?', 'yes'],
      ['사고가 아니라 살인인가요?', 'yes'],
      ['누군가 큐레이터를 밀었나요?', 'yes'],
      ['계단에서 밀려 떨어졌나요?', 'yes'],
      ['복원가 강도현이 범인인가요?', 'yes'],
      ['강도현이 관련되어 있나요?', 'yes'],
      ['걸린 그림이 위작인가요?', 'yes'],
      ['누가 그림을 바꿔치기했나요?', 'yes'],
      ['진품을 몰래 팔았나요?', 'yes'],
      ['액자의 물감이 덜 말랐나요?', 'yes'],
      ['계단참에 장갑이 떨어져 있나요?', 'yes'],
      ['누가 센서를 일부러 껐나요?', 'yes'],
      ['센서가 작동하지 않았나요?', 'yes'],
      ['출입 기록에 복원실이 찍혀 있나요?', 'yes'],
      ['퇴근한 사람이 밤에 다시 왔나요?', 'yes'],
      ['돈 문제 때문인가요?', 'yes'],
      ['큐레이터가 위작을 알아챘나요?', 'yes'],
      ['사고처럼 보이게 꾸몄나요?', 'yes'],
      ['조각상은 낮에 관람객이 깨뜨렸나요?', 'yes'],
      ['손전등은 경비원이 떨어뜨린 건가요?', 'yes'],
      ['경비원이 시신을 처음 발견했나요?', 'yes'],
      ['범인이 미술관 직원인가요?', 'yes'],
      // 일부 맞음 — 떨어짐(밀려서), 머리 부상, 둘 중 하나, 퇴근(돌아옴)
      ['계단에서 떨어졌나요?', 'partial'],
      ['머리를 다쳤나요?', 'partial'],
      ['복원가와 관장이 관련 있나요?', 'partial'],
      ['복원가는 저녁에 퇴근했나요?', 'partial'],
      // 무관함
      ['미술관 입장료는 얼마인가요?', 'irrelevant'],
      ['오늘 날씨가 어땠나요?', 'irrelevant'],
      ['창으로 달빛이 들어오나요?', 'irrelevant'],
      ['전시 제목이 무엇인가요?', 'irrelevant'],
    ],
    perfect: [
      { culprit: '복원가 강도현', motive: '위작을 들켜서', method: '위작으로 바꿔치기하다 들키자 계단에서 밀었다', cover: '센서를 끄고 사고처럼 꾸몄다', contradiction: '액자의 덜 마른 물감과 21:05 복원실 출입 기록' },
      { culprit: '강도현', motive: '위작을 들켜서', method: '가짜 그림이 발각되자 계단 위에서 밀쳤다', cover: '센서를 끄고 사고처럼 꾸몄다', contradiction: '계단참의 물감 묻은 면장갑' },
      { culprit: '복원가', motive: '위작을 들켜서', method: '진품을 바꿔 걸다 들켜서 떠밀었다', cover: '센서를 끄고 사고처럼 꾸몄다', contradiction: '꺼진 동작 감지 센서' },
    ],
    partialCulpritOnly: { culprit: '강도현', method: '계단에서 헛디뎌 넘어졌다', contradiction: '깨진 조각상' },
    partial: { culprit: '복원가 강도현', motive: '위작을 들켜서', method: '계단에서 헛디뎌 넘어졌다', contradiction: '출입 기록 21:05' },
    partialWrongCulprit: { culprit: '관장 백인호', motive: '위작을 들켜서', method: '위작이 들키자 밀었다', cover: '센서를 끄고 사고처럼 꾸몄다', contradiction: '센서' },
    unsolved: { culprit: '경비원', method: '사고', contradiction: '손전등' },
  },
  {
    id: 'night-train',
    title: '야간 열차',
    clueCloseups: ['door-log', 'cups', 'pills', 'cufflink'],
    decoyCloseups: ['note', 'glasses'],
    hardCloseups: ['door-log', 'note'],
    questions: [
      // 아니요 — 지병·사고·혼자·다른 관계자·미끼
      ['지병 발작으로 죽었나요?', 'no'],
      ['심장마비인가요?', 'no'],
      ['자연사인가요?', 'no'],
      ['자살인가요?', 'no'],
      ['회장은 밤 11시 이후 혼자 있었나요?', 'no'],
      ['비서가 범인인가요?', 'no'],
      ['승무원이 약을 탔나요?', 'no'],
      ['약을 스스로 먹었나요?', 'no'],
      ['그 커프스단추는 피해자 것인가요?', 'no'],
      ['동생은 22시 30분에 잠들었나요?', 'no'],
      ['다른 승객이 침입했나요?', 'no'],
      ['안경이 단서인가요?', 'no'],
      ['칼에 찔렸나요?', 'no'],
      ['공범이 있나요?', 'no'],
      // 예 — 살인·약·동생·단서
      ['살인 사건인가요?', 'yes'],
      ['독살인가요?', 'yes'],
      ['발작이 아니라 살해인가요?', 'yes'],
      ['누군가 객실에 들어왔나요?', 'yes'],
      ['동생 최명수가 범인인가요?', 'yes'],
      ['찻잔에 약을 탔나요?', 'yes'],
      ['찻잔이 두 개 있나요?', 'yes'],
      ['함께 차를 마셨나요?', 'yes'],
      ['약통이 비어 있나요?', 'yes'],
      ['심장약을 한꺼번에 먹었나요?', 'yes'],
      ['출입 기록에 23시 12분이 찍혀 있나요?', 'yes'],
      ['커프스단추가 단서인가요?', 'yes'],
      ['돈 문제 때문인가요?', 'yes'],
      ['발작처럼 보이게 꾸몄나요?', 'yes'],
      ['비서는 쪽지만 두고 갔나요?', 'yes'],
      ['승무원이 처음 발견했나요?', 'yes'],
      ['피해자에게 지병이 있었나요?', 'yes'],
      ['가족이 관련되어 있나요?', 'yes'],
      // 일부 맞음 — 둘 중 하나, 독약·수면제(약은 맞지만 심장약), 심장 멎음(발작 아님)
      ['동생과 비서가 관련 있나요?', 'partial'],
      ['독약을 탔나요?', 'partial'],
      ['수면제를 먹었나요?', 'partial'],
      ['심장이 멈춰서 죽었나요?', 'partial'],
      // 무관함
      ['열차 이름이 은하 23호인가요?', 'irrelevant'],
      ['창밖에 무슨 역이 보이나요?', 'irrelevant'],
      ['부산에 몇 시에 도착하나요?', 'irrelevant'],
      ['오늘 날씨가 어땠나요?', 'irrelevant'],
    ],
    perfect: [
      { culprit: '동생 최명수', motive: '회사에서 쫓겨날 처지라', method: '심장약을 빻아 찻잔에 탔다', cover: '빈 약통을 두고 발작처럼 꾸몄다', contradiction: '찻잔 두 개와 빈 약통' },
      { culprit: '최명수', motive: '회사에서 쫓겨날 처지라', method: '약을 한꺼번에 차에 넣어 마시게 했다', cover: '빈 약통을 두고 발작처럼 꾸몄다', contradiction: '카드 단말 23:12 출입 기록' },
      { culprit: '동생', motive: '회사에서 쫓겨날 처지라', method: '약 가루를 섞었다', cover: '빈 약통을 두고 발작처럼 꾸몄다', contradiction: 'C.M.S 커프스단추' },
    ],
    partialCulpritOnly: { culprit: '최명수', method: '칼로 찔렀다', contradiction: '안경' },
    partial: { culprit: '동생 최명수', motive: '회사에서 쫓겨날 처지라', method: '목을 졸랐다', contradiction: '약통이 비어 있음' },
    partialWrongCulprit: { culprit: '비서 유다인', motive: '회사에서 쫓겨날 처지라', method: '심장약을 찻잔에 탔다', cover: '빈 약통을 두고 발작처럼 꾸몄다', contradiction: '커프스단추' },
    unsolved: { culprit: '승무원', method: '지병 발작', contradiction: '대전역 표지판' },
  },
];

describe('추가 시나리오가 모두 불러와짐 (①)', () => {
  test('cafe-after-hours, museum-after-close, night-train', () => {
    const ids = loadAllScenarios();
    for (const id of ['cafe-after-hours', 'museum-after-close', 'night-train']) assert.ok(ids.has(id), id);
  });
});

for (const c of CASES) {
  const s = loadScenarioFile(join(SCENARIO_DIR, `${c.id}.json`));

  describe(`${c.id} 구성 (②·③)`, () => {
    test('제목·규칙은 카페와 같은 값', () => {
      assert.equal(s.title, c.title);
      assert.equal(s.maxTurns, 20);
      assert.equal(s.strongHintCost, 2);
      assert.deepEqual(s.hints.map((h) => h.afterTurn), [5, 10, 14, 17]);
      assert.equal(s.strongHints.length, 2);
      assert.equal(s.character.name, '진행자 하린');
    });

    test('답 판정 키워드 4종 (조합 규칙 + no/partial/yes, 나머지는 무관함)', () => {
      for (const key of ['no', 'partial', 'yes']) assert.ok(s.answerRules[key].length > 0, key);
      assert.ok(s.answerRules.combos.length > 0);
    });

    test('진실·단서 4개·미끼 3개·최종 판정 세 항목', () => {
      assert.ok(s.truth.length > 100);
      assert.equal(s.clues.length, 4);
      assert.equal(s.decoys.length, 3);
      for (const k of ['culprit', 'motive', 'method', 'cover', 'contradiction']) assert.ok(s.final[k], k);
    });

    test('현장 그림(Gemini PNG)이 있고, 장면 설명이 있음', () => {
      assert.equal(s.image, `assets/scenarios/${c.id}.png`);
      assert.ok(existsSync(join(FRONT_DIR, s.image)), s.image);
      assert.ok(s.sceneText.length > 200);
    });

    test('근접 사진에 단서와 미끼가 모두 있고 파일이 있음', () => {
      const ids = s.closeups.map((x) => x.id);
      assert.deepEqual([...ids].sort(), [...c.clueCloseups, ...c.decoyCloseups].sort());
      for (const x of s.closeups) {
        assert.ok(x.image.startsWith(`assets/scenarios/closeups/${c.id}-`), x.image);
        assert.ok(existsSync(join(FRONT_DIR, x.image)), x.image);
      }
    });

    test('난이도 3종: 이지 3·6·9·12턴·강한 힌트 3개/1번·위치 표시, 하드 10·15턴·강한 힌트 1개/3번·근접 사진 2곳', () => {
      const easy = levelScenario(s, 'easy');
      assert.deepEqual(easy.hints.map((h) => h.afterTurn), [3, 6, 9, 12]);
      assert.equal(easy.strongHints.length, 3);
      assert.equal(easy.strongHintCost, 1);
      assert.equal(easy.closeupSpots, true);
      assert.equal(easy.closeups.length, 6);

      const normal = levelScenario(s, 'normal');
      assert.deepEqual(normal.hints.map((h) => h.afterTurn), [5, 10, 14, 17]);
      assert.equal(normal.strongHintCost, 2);
      assert.equal(normal.closeups.length, 6);

      const hard = levelScenario(s, 'hard');
      assert.deepEqual(hard.hints.map((h) => h.afterTurn), [10, 15]);
      assert.equal(hard.strongHints.length, 1);
      assert.equal(hard.strongHintCost, 3);
      assert.deepEqual(hard.closeups.map((x) => x.id), c.hardCloseups);
    });
  });

  describe(`${c.id} 예상 질문 표 (④)`, () => {
    test('20개 이상, 4종 답이 모두 나옴', () => {
      assert.ok(c.questions.length >= 20, `현재 ${c.questions.length}개`);
      for (const a of ANSWERS) assert.ok(c.questions.some(([, e]) => e === a), a);
    });

    for (const [question, expected] of c.questions) {
      test(`${JSON.stringify(question)} → ${expected}`, () => {
        const { answer, matched } = judgeQuestion(s, question);
        assert.equal(answer, expected, `matched=${JSON.stringify(matched)}`);
      });
    }
  });

  describe(`${c.id} 최종 판정 (⑤)`, () => {
    for (const input of c.perfect) {
      test(`정답 입력 → 해결(perfect): ${input.method}`, () => {
        const r = judgeFinal(s, input);
        assert.equal(r.verdict, 'perfect', JSON.stringify(r.items));
      });
    }

    test('범인 + 두 항목 (3/5) → 부분 해결(partial)', () => {
      const r = judgeFinal(s, c.partial);
      assert.equal(r.verdict, 'partial', JSON.stringify(r.items));
      assert.equal(r.items.culprit.met, true);
      assert.equal(r.items.method.met, false);
    });

    test('범인을 틀리고 나머지 맞음 → 부분 해결(partial)', () => {
      const r = judgeFinal(s, c.partialWrongCulprit);
      assert.equal(r.verdict, 'partial', JSON.stringify(r.items));
      assert.equal(r.items.culprit.met, false);
    });

    test('범인 하나만 맞힘 → 미제(R9: 2개 이하)', () => {
      const r = judgeFinal(s, c.partialCulpritOnly);
      assert.equal(r.items.culprit.met, true);
      assert.equal(r.metCount, 1);
      assert.equal(r.verdict, 'unsolved');
    });

    test('엉뚱한 입력·빈 입력 → 미제', () => {
      assert.equal(judgeFinal(s, c.unsolved).metCount, 0);
      assert.equal(judgeFinal(s, {}).verdict, 'unsolved');
    });
  });
}
