// 장면 그림에 글자·흔적을 그려 넣는 도구 (사진 좌표 1344×756). scene-detail.mjs가 쓴다.
// CSP 때문에 style 속성은 쓰지 않는다.
import { createHash } from 'node:crypto';

/** 그림 원본의 짧은 지문 (원본을 고치고 그림을 다시 만들지 않으면 테스트가 알아챈다) */
export const artHash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
export const INK = '#17120f';
const n1 = (v) => +v.toFixed(2);
const HAND = 1.17; // 손글씨 글꼴은 글자가 작아서 키운다
export const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export const t = (x, y, size, text, { fill = INK, a = 'middle', w = 500, rot = 0, o = 0.88 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${n1(size * HAND)}" fill="${fill}" fill-opacity="${o}" text-anchor="${a}" font-weight="${w}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${esc(text)}</text>`;


const em = (s) => [...s.replace(/~/g, '')].reduce((n, c) => n + (c === ' ' ? 0.36 : c === '█' ? 1 : c.charCodeAt(0) < 0x2000 ? 0.61 : c === '·' ? 0.4 : 1), 0);
/** `~글자~`는 줄을 그어 지운 글자 */
const spans = (s) => s.split('~').map((x, i) => (i % 2 ? `<tspan text-decoration="line-through">${esc(x)}</tspan>` : esc(x))).join('');

/**
 * 종이·화면·명찰: 세 꼭짓점(왼쪽 위 p0, 오른쪽 위 p1, 왼쪽 아래 p2)에 맞춘 기울기로 줄글을 넣는다.
 * 글자 크기는 칸에 맞게 저절로 정한다. `*`로 시작하는 줄은 제목(굵게).
 * fill이 'none'이면 바탕 없이 글자만 쓴다 (원래 그림의 종이·화면 위).
 */
export function sheet(p0, p1, p2, lines, {
  fill = '#ece6d3', stroke = INK, sw = 1.1, ink = INK, max = 12, o = 0.88, a = 'start', pad = 0.05, torn = false, shadow = fill !== 'none', w: weight = 500, r = 0,
} = {}) {
  const w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  const h = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]);
  const m = [(p1[0] - p0[0]) / w, (p1[1] - p0[1]) / w, (p2[0] - p0[0]) / h, (p2[1] - p0[1]) / h, p0[0], p0[1]].map((v) => +v.toFixed(4));
  const p = w * pad + 0.6;
  const size = Math.min(max, (w - 2 * p) / Math.max(1, ...lines.map((l) => em(l.replace(/^\*/, '')) * (l.startsWith('*') ? 1.05 : 1))), h / (lines.length * 1.28 + 0.35));
  const gap = Math.min(size * 1.75, (h - size * 0.35) / Math.max(1, lines.length));
  const top = (h - gap * lines.length) / 2;
  const d = torn
    ? `M0 0H${n1(w)}V${n1(h * 0.62)}L${n1(w * 0.86)} ${n1(h * 0.7)}L${n1(w * 0.74)} ${n1(h * 0.66)}L${n1(w * 0.58)} ${n1(h * 0.83)}L${n1(w * 0.42)} ${n1(h * 0.8)}L${n1(w * 0.3)} ${n1(h)}H0Z`
    : `M${r} 0H${n1(w - r)}Q${n1(w)} 0 ${n1(w)} ${r}V${n1(h - r)}Q${n1(w)} ${n1(h)} ${n1(w - r)} ${n1(h)}H${r}Q0 ${n1(h)} 0 ${n1(h - r)}V${r}Q0 0 ${r} 0Z`;
  const text = lines.map((l, i) => {
    const bold = l.startsWith('*');
    const x = a === 'middle' ? w / 2 : p;
    return `<text data-w="${n1(w - 2 * p + 0.6)}" x="${n1(x)}" y="${n1(top + gap * (i + 0.5) + size * 0.36)}" font-size="${n1(size * HAND)}" text-anchor="${a}" fill="${ink}" fill-opacity="${o}" font-weight="${bold ? 700 : weight}">${spans(bold ? l.slice(1) : l)}</text>`;
  }).join('');
  if (size < 2.7) console.warn(`  글자가 작음 ${n1(size)}: ${lines.join(' / ')}`);
  return `<g transform="matrix(${m.join(' ')})">`
    + (shadow ? `<path d="${d}" transform="translate(1.4 1.8)" fill="${INK}" fill-opacity=".3"/>` : '')
    + (fill === 'none' ? '' : `<path${stroke ? '' : ' data-flat="1"'} d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ''}/>`)
    + `${text}</g>`;
}

/** 바탕 없이 글자만 */
export const words = (p0, p1, p2, lines, opt = {}) => sheet(p0, p1, p2, lines, { fill: 'none', ...opt });
/** 똑바로 놓인 네모 (x, y, 너비, 높이, 기울기) */
export function card(x, y, w, h, rot, lines, opt) {
  const r = (rot * Math.PI) / 180;
  return sheet([x, y], [x + w * Math.cos(r), y + w * Math.sin(r)], [x - h * Math.sin(r), y + h * Math.cos(r)], lines, opt);
}
/** 끈 달린 꼬리표. (sx, sy)는 끈을 묶은 곳 */
export const tag = (sx, sy, x, y, w, h, rot, lines, opt) =>
  `<path d="M${sx} ${sy}Q${(sx + x) / 2 + 2} ${(sy + y) / 2 - 2} ${x + 2} ${y + 2}" fill="none" stroke="${INK}" stroke-width=".8"/>${card(x, y, w, h, rot, lines, { fill: '#d9c79b', a: 'middle', ...opt })}<circle cx="${x + 2.2}" cy="${y + 2}" r=".8" fill="${INK}"/>`;
/** 얼룩 */
export const stain = (x, y, rx, ry, rot = 0, fill = '#8c1f1b', o = 0.75) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})" fill="${fill}" fill-opacity="${o}"><path d="M${-rx} 0C${-rx} ${-ry * 1.2} ${-rx * 0.2} ${-ry * 0.8} ${rx * 0.2} ${-ry}S${rx} ${-ry * 0.5} ${rx} ${ry * 0.2}S${rx * 0.3} ${ry * 0.7} 0 ${ry}S${-rx} ${ry} ${-rx} 0Z"/><circle cx="${rx * 1.35}" cy="${ry * 0.4}" r="${Math.min(rx, ry) * 0.22}"/><circle cx="${rx * 0.9}" cy="${ry * 1.3}" r="${Math.min(rx, ry) * 0.16}"/></g>`;
/** 흩어진 가루·먼지·서리 (난수 대신 정해진 자리) */
export function specks(x, y, rx, ry, count, fill, { r = 0.6, o = 0.8 } = {}) {
  let out = '';
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt((i + 0.5) / count);
    out += `<circle cx="${n1(x + rx * d * Math.cos(a))}" cy="${n1(y + ry * d * Math.sin(a))}" r="${n1(r * (0.6 + ((i * 7) % 5) / 6))}"/>`;
  }
  return `<g fill="${fill}" fill-opacity="${o}">${out}</g>`;
}
export const path = (d, { fill = 'none', stroke = INK, sw = 1, o = 1 } = {}) =>
  `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"` : ''}${o < 1 ? ` opacity="${o}"` : ''}/>`;
/** 물에 젖은 자리 */
export const puddle = (x, y, rx, ry, fill = '#b9d0dc') =>
  `<path d="M${x - rx} ${y}C${x - rx} ${y - ry} ${x - rx * 0.3} ${y - ry * 0.7} ${x} ${y - ry}S${x + rx} ${y - ry * 0.6} ${x + rx} ${y}S${x + rx * 0.4} ${y + ry * 0.8} ${x} ${y + ry}S${x - rx} ${y + ry * 0.8} ${x - rx} ${y}Z" fill="${fill}" fill-opacity=".34" stroke="#e8f3f8" stroke-opacity=".6" stroke-width="1"/>`;
/** 물풀 한 가닥 */
export const weed = (x, y, s = 1, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${path('M0 0C4 -5 8 3 14 -2S22 -3 25 1', { stroke: '#2f5a2c', sw: 1.6 })}${path('M5 -1.500L8 -5M11 0L14 4M17 -2L20 -6', { stroke: '#3d7136', sw: 1.2 })}</g>`;
