// 힌트나 단서를 본 사람이 할 만한 질문에 '무관함'이나 이야기와 다른 답이 나오지 않는지 확인한다.
// 질문은 fixtures/hint-questions.txt에 적는다. 모든 변형에 질문이 있어야 한다.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { loadScenarioFile } from '../src/scenarios.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';

const IDS = [
  'animal-clinic', 'dawn-bakery', 'photo-studio',
  'cafe-after-hours', 'corner-store', 'hotel-lobby', 'last-encore', 'last-subway', 'museum-after-close',
  'night-laundry', 'night-train', 'old-bookshop', 'rooftop-greenhouse', 'small-post-office',
];
const table = new Map();
let current;
for (const line of readFileSync(new URL('./fixtures/hint-questions.txt', import.meta.url), 'utf8').split(/\r?\n/)) {
  if (line.startsWith('## ')) table.set(line.slice(3).trim(), (current = []));
  else if (line && !line.startsWith('#')) current.push(line.split(' | '));
}

for (const id of IDS) {
  const scenario = loadScenarioFile(fileURLToPath(new URL(`../scenarios/${id}.json`, import.meta.url)));
  // 용의자 이름은 서버가 펼친 시나리오에 없어서 원본 파일에서 읽는다
  const file = JSON.parse(readFileSync(new URL(`../scenarios/${id}.json`, import.meta.url), 'utf8'));
  const what = file.crime ? '이 일' : '죽음';
  for (const v of scenario.variants) {
    // 등장인물이 따로 있는 변형은 그 사람들로 검사한다
    const people = file.variants.find((x) => x.id === v.variantId).people ?? file.people;
    const names = people.map((p) => p.name);
    describe(`힌트를 보고 하는 질문: ${id} ${v.variantId}`, () => {
      // 이름만 보고 답하면 "외투가 빨간색인가요?"에도 '예'가 나오고, 범인 이름에만 '예'가 나와 범인이 드러난다
      test('사람·물건 이름 뒤에 모르는 말이 오면 예·아니요로 답하지 않는다', () => {
        for (const name of v.answerRules.weak.filter((w) => !w.includes('없'))) {
          for (const rest of ['노래를 불렀나요?', '어제 태어났나요?', '아주 커다란가요?']) {
            const got = judgeQuestion(v, `${name}은 ${rest}`);
            assert.equal(got.answer, 'irrelevant', `${name}은 ${rest} (${got.matched.join(', ')})`);
          }
        }
      });
      test('긍정으로 물은 답과 부정으로 물은 답이 서로 반대다', () => {
        const opposite = { yes: 'no', no: 'yes', partial: 'partial' };
        const pairs = names.flatMap((name) => [
          [`${name}은 이 사건과 관련이 있나요?`, `${name}은 이 사건과 관련이 없나요?`],
          [`${name}은 이 사건과 관련이 있나요?`, `${name}은 이 사건과 관련 없는 사람인가요?`],
          [`${name}이 ${what}에 관련이 있냐?`, `${name}이 ${what}에 관련이 없냐?`],
          [`${name}은 관련이 있나요?`, `${name}은 관련이 없나요?`],
          [`${name}은 이 사건과 관계가 있습니까?`, `${name}은 이 사건과 무관한가요?`],
          [`${name}은 범인인가요?`, `${name}은 범인이 아니죠?`],
          [`${name}은 범인인가요?`, `${name}은 범인이 아닌가요?`],
          [`${name}이 죽였나요?`, `${name}이 죽이지 않았나요?`],
        ]).concat([
          ['사고인가요?', '사고가 아니죠?'],
          ['범인이 두 명인가요?', '범인이 두 명은 아니죠?'],
        ]);
        for (const [plain, negative] of pairs) {
          const a = judgeQuestion(v, plain).answer;
          assert.notEqual(a, 'irrelevant', plain);
          assert.equal(judgeQuestion(v, negative).answer, opposite[a], `${plain} ${a} / ${negative}`);
        }
      });
      test('범인이 한 일은 범인에게만 예, 다른 용의자에게는 아니요', () => {
        const raw = file.variants.find((x) => x.id === v.variantId);
        for (const key of ['method', 'cover']) {
          const deed = raw[key].answer.replace(/다$/, '');
          for (const person of people) {
            if (deed.includes(person.name)) continue;
            const last = (person.name.charCodeAt(person.name.length - 1) - 0xac00) % 28;
            const want = person.id === raw.culprit ? 'yes' : 'no';
            for (const q of [
              `${person.name}${last ? '이' : '가'} ${deed}나요?`,
              `${person.name}${last ? '은' : '는'} ${deed}습니까?`,
              `${deed}던 사람은 ${person.name}인가요?`,
            ]) assert.equal(judgeQuestion(v, q).answer, want, q);
          }
        }
      });
      test('두 사람을 묶어 물은 답과 따로 물은 답이 맞는다', () => {
        const [x, y, z] = names;
        for (const [p, q] of [[x, y], [y, z], [x, z]]) {
          const each = [p, q].map((n) => judgeQuestion(v, `${n}이 ${what}에 관련이 있냐?`).answer);
          const both = judgeQuestion(v, `${p}과 ${q}이 ${what}에 관련이 있냐?`).answer;
          const none = judgeQuestion(v, `${p}과 ${q}이 ${what}에 관련이 없냐?`).answer;
          if (each.every((n) => n === 'no')) assert.deepEqual([both, none], ['no', 'yes'], `${p}, ${q}`);
          else assert.deepEqual([both, none], ['partial', 'partial'], `${p}, ${q}`);
        }
      });
      const list = table.get(`${id} ${v.variantId}`);
      test('질문 표가 있다', () => assert.ok(list?.length >= 8));
      for (const [question, want] of list ?? []) {
        test(`${question} → ${want}`, () => {
          const got = judgeQuestion(v, question);
          assert.equal(got.answer, want, `걸린 낱말: ${got.matched.join(', ')}`);
        });
      }
    });
  }
}
