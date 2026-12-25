// 장면 그림 위에 얹는 글자·흔적 (사진 좌표 1344×756의 투명 SVG). 처음부터 사진의 일부처럼 보이고, 확대하면 읽힌다.
// 단서·미끼·배경 물건에 똑같이 글자를 넣어, 글자가 있다는 것만으로 단서인지 알 수 없게 한다.
// 자리(closeups id)별로 적은 그림을 모아 details/<사건>-<변형>.svg를 만들고,
// 하드(근접 사진이 몇 곳뿐인 난이도)는 그 자리의 글자만 담은 -hard.svg를 따로 만든다.
// 도형으로 그린 것을 paint-page.js가 장면 그림과 같은 그림체(펜 선·수채화·손글씨)의 작은 그림으로 바꿔 SVG 안에 넣는다.
// 쓰는 법: cd back && npm run detail [사건 id…]   (Windows의 Edge나 Chrome, '휴먼편지체' 글꼴이 필요)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadAllScenarios } from '../src/scenarios.js';
import { levelScenario } from '../src/engine/difficulty.js';
import * as cafe from './detail-cafe.mjs';
import { CASES } from './detail-cases.mjs';
import { artHash } from './detail-kit.mjs';
import { openBrowser } from './paint-browser.mjs';

const OUT = new URL('../../front/assets/scenarios/details/', import.meta.url);
const HD = new URL('../../front/assets/scenarios/hd/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const DEFS = '<defs><linearGradient id="paper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cbc8ba"/><stop offset=".6" stop-color="#c0bfb4"/><stop offset="1" stop-color="#969a97"/></linearGradient><linearGradient id="note" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c0ad4a"/><stop offset="1" stop-color="#cdbb5a"/></linearGradient><radialGradient id="powder"><stop offset="0" stop-color="#eeece4" stop-opacity=".85"/><stop offset=".6" stop-color="#e4e2da" stop-opacity=".5"/><stop offset="1" stop-color="#e4e2da" stop-opacity="0"/></radialGradient></defs>';
const ALL = { 'cafe-after-hours': cafe, ...CASES };
const only = process.argv.slice(2);
const cases = [...loadAllScenarios().values()].filter((s) => s.detail === true && (!only.length || only.includes(s.id)));

const browser = await openBrowser();
async function draw(s) {
  const art = ALL[s.id];
  if (!art) throw new Error(`${s.id}: 글자 그림이 없습니다`);
  const page = await browser.page();
  await page.run(readFileSync(new URL('paint-page.js', import.meta.url), 'utf8'));
  await page.call('setPhoto', `data:image/webp;base64,${readFileSync(new URL(`${s.id}.webp`, HD)).toString('base64')}`);
  const paint = async (id, src) => {
    if (!src) return '';
    const tiles = await page.call('paint', DEFS, src);
    return `<g data-art="${id}:${artHash(src)}">${tiles.map((k) => `<image x="${k.x}" y="${k.y}" width="${k.w}" height="${k.h}" href="${k.url}"/>`).join('')}</g>`;
  };
  const everywhere = await paint('everywhere', art.everywhere);
  for (const v of s.variants) {
    const spots = art.variants[v.variantId];
    if (!spots) throw new Error(`${s.id} ${v.variantId}: 글자 그림이 없습니다`);
    const done = {};
    for (const [id, src] of Object.entries(spots)) {
      if (!v.closeups.some((c) => c.id === id)) throw new Error(`${s.id} ${v.variantId}: 없는 자리 ${id}`);
      done[id] = await paint(id, src);
    }
    const save = (name, ids) => writeFileSync(new URL(`${name}.svg`, OUT), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1344 756">${everywhere}${Object.entries(done).filter(([id]) => ids.includes(id)).map(([, x]) => x).join('')}</svg>\n`);
    save(`${s.id}-${v.variantId}`, v.closeups.map((c) => c.id));
    save(`${s.id}-${v.variantId}-hard`, levelScenario(v, 'hard').closeups.map((c) => c.id));
  }
  console.log(s.id, s.variants.map((v) => v.variantId).join(' '));
}
try {
  for (let i = 0; i < cases.length; i += 3) await Promise.all(cases.slice(i, i + 3).map(draw));
} finally { browser.close(); }
