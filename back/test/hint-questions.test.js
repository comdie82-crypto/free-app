// 힌트나 단서를 본 사람이 할 만한 질문에 '무관함'이나 이야기와 다른 답이 나오지 않는지 확인한다.
// 질문은 fixtures/hint-questions.txt에 적는다. 모든 변형에 질문이 있어야 한다.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { loadScenarioFile } from '../src/scenarios.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';

const IDS = [
  'cafe-after-hours', 'hotel-lobby', 'last-encore', 'last-subway', 'museum-after-close',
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
  for (const v of scenario.variants) {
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
