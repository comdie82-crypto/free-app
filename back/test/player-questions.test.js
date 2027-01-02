// 처음 하는 사람이 할 만한 질문과 어느 사건에서나 하는 공통 질문에 맞게 답하는지 확인한다 (WU-23).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { loadAllScenarios } from '../src/scenarios.js';
import { judgeQuestion } from '../src/engine/judgeQuestion.js';

const variants = [...loadAllScenarios().values()].flatMap((s) => s.variants.map((v) => [`${s.id} ${v.variantId}`, v]));
const lines = (name) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l && !/^# /.test(l));
const wrong = (v, list) => list.flatMap((l) => {
  const [q, want] = l.split(' | ');
  const got = judgeQuestion(v, q);
  return got.answer === want ? [] : [`${q} → ${got.answer} (기대 ${want}, 걸린 낱말: ${got.matched.join(', ')})`];
});

const own = new Map();
let key;
for (const l of lines('player-questions.txt')) {
  if (l.startsWith('## ')) own.set((key = l.slice(3)), []);
  else own.get(key).push(l);
}
const common = lines('common-questions.txt');

for (const [id, v] of variants) {
  test(`처음 하는 사람의 질문: ${id}`, () => assert.deepEqual(wrong(v, own.get(id)), []));
  test(`공통 질문: ${id}`, () => assert.deepEqual(wrong(v, common), []));
}

test('이름이 나온 질문은 공통 질문으로 답하지 않는다', () => {
  for (const [id, v] of variants) {
    const { culprit, others } = v.answerRules.names;
    assert.equal(judgeQuestion(v, `${culprit[0]}이 그랬어?`).answer, 'yes', id);
    assert.equal(judgeQuestion(v, `${others[0]} 짓이야?`).answer, 'no', id);
    assert.equal(judgeQuestion(v, `${others[0]} 혼자 한 일인가요?`).answer, 'no', id);
  }
});
