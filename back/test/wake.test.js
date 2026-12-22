// 잠든 서버 깨우기 (front/js/wake.js, X-29)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// front/에는 package.json이 없어 .js를 ESM으로 바로 불러올 수 없으므로 원문을 읽어 불러온다
const source = readFileSync(new URL('../../front/js/wake.js', import.meta.url), 'utf8');
const { wakeServer } = await import('data:text/javascript,' + encodeURIComponent(source));

function world(answers) {
  let t = 0;
  const calls = [];
  return {
    calls,
    opts: {
      now: () => t,
      sleep: async (ms) => { t += ms; },
      fetchFn: async (url) => {
        calls.push(url);
        const a = answers[Math.min(calls.length, answers.length) - 1];
        if (a === 'down') throw new TypeError('Failed to fetch');
        return { ok: a === 'ok' };
      },
    },
  };
}

test('깨어 있으면 바로 true', async () => {
  const w = world(['ok']);
  assert.equal(await wakeServer('http://x', w.opts), true);
  assert.deepEqual(w.calls, ['http://x/api/health']);
});
test('실패·503이 이어져도 답할 때까지 부른다', async () => {
  const w = world(['down', '503', 'down', 'ok']);
  assert.equal(await wakeServer('http://x', w.opts), true);
  assert.equal(w.calls.length, 4);
});
test('끝내 답이 없으면 75초 뒤 false (무한 로딩 없음)', async () => {
  const w = world(['down']);
  assert.equal(await wakeServer('http://x', w.opts), false);
  assert.ok(w.calls.length <= 38);
});
