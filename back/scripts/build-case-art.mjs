// 사건 JSON의 카드 → front/assets/scenarios/closeups/<사건>-<변형>-<위치>.svg
// 실행: cd back && npm run art       (사건·변형의 cards를 고친 뒤마다)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { cardImage } from '../src/engine/variants.js';
import { drawCard } from './card-art.mjs';

const BACK = join(dirname(fileURLToPath(import.meta.url)), '..');
const FRONT = join(BACK, '..', 'front');

/** 모든 사건의 카드 그림 [{ path, svg }] */
export function allCards() {
  const out = [];
  for (const file of readdirSync(join(BACK, 'scenarios')).filter((f) => f.endsWith('.json'))) {
    const s = JSON.parse(readFileSync(join(BACK, 'scenarios', file), 'utf8'));
    for (const v of s.variants ?? []) {
      for (const [id, card] of Object.entries(v.cards ?? {})) {
        try {
          out.push({ path: join(FRONT, cardImage(s.id, v.id, id)), svg: drawCard(card) });
        } catch (e) {
          throw new Error(`${file} variants.${v.id}.cards.${id}: ${e.message}`);
        }
      }
    }
  }
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const cards = allCards();
  for (const c of cards) writeFileSync(c.path, c.svg, 'utf8');
  console.log(`카드 그림 ${cards.length}개를 만들었습니다.`);
}
