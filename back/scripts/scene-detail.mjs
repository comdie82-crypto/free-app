// 장면 그림 위에 얹는 글자·흔적 (사진 좌표 1344×756의 투명 SVG). 처음부터 사진의 일부처럼 보이고, 확대하면 읽힌다.
// 단서·미끼·배경 물건에 똑같이 글자를 넣어, 글자가 있다는 것만으로 단서인지 알 수 없게 한다.
// 자리(closeups id)별로 적은 그림을 모아 details/<사건>-<변형>.svg를 만들고,
// 하드(근접 사진이 몇 곳뿐인 난이도)는 그 자리의 글자만 담은 -hard.svg를 따로 만든다.
// 쓰는 법: cd back && npm run detail
import { mkdirSync, writeFileSync } from 'node:fs';
import { loadAllScenarios } from '../src/scenarios.js';
import { levelScenario } from '../src/engine/difficulty.js';
import * as cafe from './detail-cafe.mjs';
import { CASES } from './detail-cases.mjs';

const OUT = new URL('../../front/assets/scenarios/details/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const DEFS = '<defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbc8ba"/><stop offset=".6" stop-color="#c0bfb4"/><stop offset="1" stop-color="#969a97"/></linearGradient><linearGradient id="note" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c0ad4a"/><stop offset="1" stop-color="#cdbb5a"/></linearGradient><radialGradient id="powder"><stop offset="0" stop-color="#eeece4" stop-opacity=".85"/><stop offset=".6" stop-color="#e4e2da" stop-opacity=".5"/><stop offset="1" stop-color="#e4e2da" stop-opacity="0"/></radialGradient></defs>';
const save = (name, body) => writeFileSync(new URL(`${name}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1344 756" font-family="'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif">${DEFS}${body}</svg>\n`);

const ALL = { 'cafe-after-hours': cafe, ...CASES };
for (const s of loadAllScenarios().values()) {
  if (s.detail !== true) continue;
  const art = ALL[s.id];
  if (!art) throw new Error(`${s.id}: 글자 그림이 없습니다`);
  for (const v of s.variants) {
    const spots = art.variants[v.variantId];
    if (!spots) throw new Error(`${s.id} ${v.variantId}: 글자 그림이 없습니다`);
    for (const id of Object.keys(spots)) if (!v.closeups.some((c) => c.id === id)) throw new Error(`${s.id} ${v.variantId}: 없는 자리 ${id}`);
    const draw = (ids) => art.everywhere + Object.entries(spots).filter(([id]) => ids.includes(id)).map(([, x]) => x).join('');
    save(`${s.id}-${v.variantId}`, draw(v.closeups.map((c) => c.id)));
    save(`${s.id}-${v.variantId}-hard`, draw(levelScenario(v, 'hard').closeups.map((c) => c.id)));
  }
  console.log(s.id, s.variants.map((v) => v.variantId).join(' '));
}
