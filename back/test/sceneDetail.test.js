// WU-19: 사진 그대로 확대 — 사건마다 선명한 사진과 글자 그림이 있고, 난이도 규칙이 그림에도 지켜지는지 확인한다.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { loadAllScenarios, validateScenario } from '../src/scenarios.js';
import { levelScenario } from '../src/engine/difficulty.js';
import { sceneDetail } from '../src/routes/publicState.js';
import { artHash } from '../scripts/detail-kit.mjs';
import * as cafe from '../scripts/detail-cafe.mjs';
import { CASES } from '../scripts/detail-cases.mjs';

const FRONT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'front');
const ART = { 'cafe-after-hours': cafe, ...CASES };
const all = loadAllScenarios();
const read = (p) => readFileSync(join(FRONT, p), 'utf8');

for (const s of all.values()) {
  describe(s.id, () => {
    for (const v of s.variants) {
      for (const difficulty of ['easy', 'normal', 'hard']) {
        test(`${v.variantId} ${difficulty}: 사진과 글자 그림이 있고, 볼 수 있는 자리의 글자만 들어 있다`, () => {
          const level = levelScenario(v, difficulty);
          const { imageHd, detail } = sceneDetail({ ...level, difficulty });
          assert.ok(existsSync(join(FRONT, imageHd)), imageHd);
          const svg = read(detail);
          const open = level.closeups.map((c) => c.id);
          for (const [id, art] of Object.entries(ART[s.id].variants[v.variantId])) {
            if (art) assert.equal(svg.includes(`data-art="${id}:${artHash(art)}"`), open.includes(id), `${detail}: ${id} (다르면 npm run detail을 다시 실행)`);
          }
          // 볼 수 없는 자리는 이름도 그림도 남지 않는다
          for (const [, id] of svg.matchAll(/data-art="([^:"]+):/g)) assert.ok(id === 'everywhere' || open.includes(id), `${detail}: ${id}`);
        });
      }

      test(`${v.variantId}: 보안 규칙(CSP)에 막히는 속성·스크립트가 없다`, () => {
        for (const level of ['', '-hard']) {
          const svg = read(`assets/scenarios/details/${s.id}-${v.variantId}${level}.svg`);
          assert.doesNotMatch(svg.replace(/href="data:image\/webp;base64,[\w+/=]+"/g, ''), /\sstyle=|<style|<script|\son\w+=|href=/i);
          assert.doesNotMatch(svg, /<text/, '단서 글이 파일에 글자로 남아 있으면 안 된다 (그림으로만)');
        }
      });
    }
  });
}

test('쓰지 않는 글자 그림·사진이 남아 있지 않다', () => {
  const details = [...all.values()].flatMap((s) => s.variants.flatMap((v) => [`${s.id}-${v.variantId}.svg`, `${s.id}-${v.variantId}-hard.svg`]));
  assert.deepEqual(readdirSync(join(FRONT, 'assets/scenarios/details')).sort(), details.sort());
  assert.deepEqual(readdirSync(join(FRONT, 'assets/scenarios/hd')).sort(), [...all.keys()].map((id) => `${id}.webp`).sort());
});

test('detail이 없는 사건은 근접 사진 방식(null), 형식이 틀리면 오류', () => {
  assert.deepEqual(sceneDetail({ id: 'x', variantId: 'a' }), { imageHd: null, detail: null });
  const errors = (detail) => validateScenario({ ...all.get('old-bookshop').variants[0], detail }).filter((e) => e.startsWith('detail'));
  assert.equal(errors('yes').length, 1);
  assert.equal(errors(true).length, 0);
});
