// 새 사건 4개의 장면 그림 원본 (WU-17). 실행하면 back/art/<사건>.svg를 만든다.
// 게임은 이 SVG를 2배 크기로 찍은 WebP(front/assets/scenarios/<사건>.webp)를 쓴다. 다른 그림으로 바꿔도 되지만
// 단서가 놓인 자리(사건 JSON의 closeups[].rect)는 맞춰야 한다.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 1344;
const H = 756;
const INK = '#0b1116';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'art');

const S = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const P = (d, fill, w = 3, extra = '') => `<path d="${d}" fill="${fill}" ${S(w)} ${extra}/>`;
const L = (d, c = INK, w = 3, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const R = (x, y, w, h, fill, sw = 3, rx = 2, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${S(sw)} ${extra}/>`;
const E = (x, y, rx, ry, fill, sw = 3, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${S(sw)} ${extra}/>`;
const G = (t, body) => `<g transform="${t}">${body}</g>`;
const shadow = (x, y, rx, ry, o = 0.45) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity="${o}" filter="url(#blur)"/>`;
const glow = (x, y, r, c = '#ffc66b', o = 0.5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#g${c.slice(1)})" opacity="${o}" style="mix-blend-mode:screen"/>`;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const range = (n) => Array.from({ length: n }, (_, i) => i);

/** 빗금(펜 그림 느낌) */
const hatch = (x, y, w, h, n, c = INK, o = 0.35) =>
  `<g opacity="${o}">${range(n).map(() => { const a = x + rnd() * w; const b = y + rnd() * h; const l = 14 + rnd() * 26; return L(`M${a} ${b} l${l * 0.6} ${-l}`, c, 1.4); }).join('')}</g>`;

/** 누운 사람의 다리와 구두: (x,y)는 가려진 쪽 끝, 오른쪽으로 뻗는다 */
const legs = (x, y, len, c = '#27303a') => `${shadow(x + len / 2, y + 48, len / 2 + 40, 16)}
  ${P(`M${x} ${y} Q${x + len * 0.5} ${y - 12} ${x + len} ${y - 2} L${x + len} ${y + 26} Q${x + len * 0.5} ${y + 24} ${x} ${y + 30}Z`, c)}
  ${P(`M${x} ${y + 24} Q${x + len * 0.5} ${y + 16} ${x + len - 18} ${y + 22} L${x + len - 18} ${y + 50} Q${x + len * 0.5} ${y + 48} ${x} ${y + 56}Z`, c)}
  ${L(`M${x + 20} ${y + 8} q${len * 0.3} -10 ${len * 0.6} -2 M${x + 14} ${y + 36} q${len * 0.3} -8 ${len * 0.6} -2`, '#46535f', 2)}
  ${P(`M${x + len - 4} ${y - 6} q20 -30 34 -34 q14 0 12 16 q-2 30 -18 50 q-20 8 -30 0z`, '#17120f')}
  ${P(`M${x + len - 22} ${y + 20} q24 -24 38 -26 q14 2 10 18 q-6 26 -24 40 q-18 6 -26 0z`, '#1d1713')}`;

const cup = (x, y, k = 1, c = '#e6e0d2') => G(`translate(${x} ${y}) scale(${k})`, `${E(0, 26, 30, 7, '#c8c1b1', 2.5)}${P('M-20 -12 Q-18 24 0 24 Q18 24 20 -12Z', c, 2.5)}${E(0, -12, 20, 5.5, '#6b4a34', 2.5)}${L('M19 -4 q16 2 10 14 q-4 7 -14 6', INK, 3)}`);

/** 갓등 + 빛 */
const pendant = (x, y, k = 1) => `${L(`M${x} 0 V${y - 40 * k}`, INK, 4)}${P(`M${x - 46 * k} ${y} Q${x - 42 * k} ${y - 42 * k} ${x} ${y - 44 * k} Q${x + 42 * k} ${y - 42 * k} ${x + 46 * k} ${y}Z`, '#b8792f')}${E(x, y, 46 * k, 9 * k, '#ffe3a1')}${glow(x, y + 20, 300 * k)}`;
const cone = (x, y, w, h, o = 0.2) => `<path d="M${x - 40} ${y} L${x - w} ${y + h} H${x + w} L${x + 40} ${y}Z" fill="url(#cone)" opacity="${o}" style="mix-blend-mode:screen"/>`;

function floorTiles(y, c1, vx = 672) {
  const rows = [0, 40, 92, 160, 246].filter((d) => y + d < H);
  return `<g opacity="0.55">${rows.map((d) => L(`M0 ${y + d} H${W}`, c1, 2)).join('')}${range(23).map((i) => { const b = -900 + i * 150; return L(`M${vx + (b - 100) * 0.42} ${y} L${b + 100} ${H}`, c1, 2); }).join('')}</g>`;
}

function page(body, { tint = '#0e2536', warm = [672, 300, 700] } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
  <filter id="ink" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="3" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>
  <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="wash" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="5" seed="11"/><feColorMatrix values="0 0 0 0 0.05  0 0 0 0 0.09  0 0 0 0 0.13  1.9 0 0 0 -0.62"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.8  0 0.55 0 0 -0.22"/></filter>
  ${[['ffc66b'], ['7fd6a8'], ['a9cdf5'], ['ff8a3d']].map(([c]) => `<radialGradient id="g${c}"><stop offset="0" stop-color="#${c}" stop-opacity="0.95"/><stop offset="0.35" stop-color="#${c}" stop-opacity="0.35"/><stop offset="1" stop-color="#${c}" stop-opacity="0"/></radialGradient>`).join('')}
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd48a"/><stop offset="1" stop-color="#ffd48a" stop-opacity="0"/></linearGradient>
  <radialGradient id="vig" gradientUnits="userSpaceOnUse" cx="${warm[0]}" cy="${warm[1]}" r="${warm[2]}"><stop offset="0.25" stop-color="${tint}" stop-opacity="0"/><stop offset="1" stop-color="#02060a" stop-opacity="0.78"/></radialGradient>
</defs>
<rect width="${W}" height="${H}" fill="${tint}"/>
<g filter="url(#ink)">${body}</g>
<rect width="${W}" height="${H}" filter="url(#wash)" opacity="0.5"/>
<rect width="${W}" height="${H}" fill="${tint}" opacity="0.18"/>
<rect width="${W}" height="${H}" fill="url(#vig)"/>
<rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.13"/>
</svg>
`;
}

// ── 헌책방 ─────────────────────────────────────────────
const BOOKS = ['#7a3b34', '#35596b', '#8b6a34', '#4d5f3f', '#5b3f5e', '#a2874f', '#2f4450', '#94523a', '#6d6a5b'];
function bookcase(x, y, w, h, rows) {
  const rh = (h - 14) / rows;
  let s = R(x, y, w, h, '#3b2a1f', 4) + R(x + 12, y + 12, w - 24, h - 20, '#17120f', 2);
  for (let r = 0; r < rows; r += 1) {
    const by = y + 12 + (r + 1) * rh - 8;
    let bx = x + 16;
    while (bx < x + w - 30) {
      const bw = 9 + rnd() * 13; const bh = rh * (0.58 + rnd() * 0.27);
      if (rnd() < 0.06) { bx += 18; continue; }
      const lean = rnd() < 0.08 ? 8 : 0;
      s += `<g transform="rotate(${lean} ${bx} ${by})">${R(bx, by - bh, bw, bh, pick(BOOKS), 1.8, 1)}${L(`M${bx + 2} ${by - bh * 0.78} h${bw - 4} M${bx + 2} ${by - bh * 0.22} h${bw - 4}`, '#d9c48c', 1.4, 'opacity="0.6"')}</g>`;
      bx += bw + 1.5 + (lean ? 9 : 0);
    }
    s += R(x + 10, by, w - 20, 9, '#5a3f2b', 2);
  }
  return s;
}
function bookshop() {
  seed = 21;
  const b = [];
  b.push(R(0, 0, W, 520, '#2c3f45', 0), R(0, 505, W, 260, '#4a3a2f', 0));
  b.push(`<g opacity="0.6">${range(9).map((i) => L(`M0 ${520 + i * i * 4.2} H${W}`, '#2a1f18', 2.5)).join('')}${range(16).map(() => { const y = 520 + rnd() * 220; const x = rnd() * W; return L(`M${x} ${y} v14`, '#2a1f18', 2); }).join('')}</g>`);
  b.push(bookcase(-30, 40, 300, 480, 5), bookcase(280, 40, 330, 480, 5), bookcase(780, 40, 330, 480, 5), bookcase(1120, 40, 260, 480, 5));
  // 책장 사이 벽과 시계
  b.push(R(610, 30, 170, 490, '#34494e', 3), hatch(620, 200, 150, 280, 30));
  b.push(R(656, 265, 78, 170, '#8f7a52', 3), R(664, 273, 62, 154, '#d8c79d', 2), L('M676 300 h38 M676 318 h38 M676 336 h26 M676 366 h38 M676 384 h30', '#6c5a36', 2.5));
  b.push(E(692, 141, 54, 54, '#5a3b26', 4), E(692, 141, 42, 42, '#e9dfc6', 3), range(12).map((i) => L('M692 104 v6', INK, 2.5, `transform="rotate(${i * 30} 692 141)"`)).join(''), L('M692 141 L672 149', INK, 4.5), L('M692 141 L718 157', INK, 3));
  b.push(pendant(560, 96, 1), cone(560, 96, 330, 560, 0.35));
  // 유리 진열장
  b.push(shadow(1150, 660, 160, 20), R(1030, 505, 240, 150, '#5c412c', 4), R(1050, 530, 90, 100, '#4b3422', 2), R(1158, 530, 90, 100, '#4b3422', 2), E(1132, 580, 4, 4, '#c9a24a', 2), E(1168, 580, 4, 4, '#c9a24a', 2));
  b.push(R(1036, 330, 228, 178, '#22363d', 4), P('M1070 492 L1110 420 H1192 L1232 492Z', '#6e2030'), G('translate(1151 440) rotate(-3)', `${P('M-46 -26 Q-22 -36 0 -24 Q22 -36 46 -26 V22 Q22 12 0 24 Q-22 12 -46 22Z', '#e8dab4')}${L('M0 -24 V24 M-36 -14 h26 M-36 -4 h26 M-36 6 h22 M10 -14 h26 M10 -4 h26', '#7d6c48', 2)}`), R(1110, 478, 84, 16, '#efe5cd', 2));
  b.push(`<path d="M1040 334 h220 v170 h-220z" fill="#bfe3ee" opacity="0.13"/>`, L('M1060 480 L1130 346 M1080 490 L1156 346', '#dff3f8', 4, 'opacity="0.45"'), L('M1150 332 V506', INK, 2.5, 'opacity="0.5"'), glow(1150, 420, 130, '#ffc66b', 0.32));
  // 쓰러진 사람 + 책상
  b.push(legs(520, 606, 160, '#3a3632'));
  b.push(shadow(310, 742, 330, 22), P('M50 500 H570 L590 536 H30Z', '#7c5636', 4), R(52, 536, 516, 210, '#573a25', 4), R(80, 562, 210, 80, '#4a301e', 3), R(320, 562, 220, 80, '#4a301e', 3), E(185, 602, 7, 7, '#c9a24a', 2), E(430, 602, 7, 7, '#c9a24a', 2), hatch(70, 650, 480, 90, 40));
  b.push(G('translate(218 474)', `${P('M-72 18 L-56 -26 Q-24 -36 0 -24 Q26 -36 58 -26 L74 18 Q30 8 0 22 Q-34 8 -72 18Z', '#ede3ca')}${L('M0 -24 V22 M-52 -14 h40 M-56 -4 h44 M-58 6 h44 M12 -14 h40 M12 -4 h44 M14 6 h46', '#77694a', 2)}`), L('M296 486 l30 -30', '#c9a24a', 4));
  b.push(G('translate(376 462)', `${P('M-44 34 L-34 0 H34 L44 34Z', '#20262b')}${E(0, 16, 17, 12, '#cfc6b0', 2.5)}${E(0, 16, 6, 4, '#20262b', 2)}${P('M-48 -8 Q-50 -28 -30 -28 H30 Q50 -28 48 -8 L30 -6 Q30 -14 20 -14 H-20 Q-30 -14 -30 -6Z', '#2b3339')}${L('M44 24 q26 8 18 22', INK, 3)}`));
  b.push(cup(500, 474, 0.95), cup(462, 482, 0.8, '#d8d2c2'));
  // 사다리와 흩어진 책
  b.push(shadow(840, 672, 230, 24));
  b.push(G('rotate(-4 840 622)', `${L('M640 588 H1040 M640 662 H1040', INK, 19)}${L('M640 588 H1040 M640 662 H1040', '#9b6d41', 12)}${range(7).map((i) => L(`M${668 + i * 58} 588 V662`, INK, 15) + L(`M${668 + i * 58} 588 V662`, '#b98650', 9)).join('')}`));
  [[700, 712, -12, '#7a3b34'], [812, 730, 8, '#35596b'], [960, 706, -20, '#8b6a34'], [1080, 716, 14, '#4d5f3f']].forEach(([x, y, a, c]) => b.push(G(`translate(${x} ${y}) rotate(${a})`, `${shadow(0, 14, 46, 8)}${P('M-40 -12 H34 L42 8 H-34Z', c)}${P('M-34 8 H42 V16 H-34Z', '#e6dcc4', 2)}`)));
  b.push(glow(330, 430, 330, '#ffc66b', 0.35));
  return page(b.join(''), { tint: '#13262c', warm: [600, 400, 830] });
}

// ── 등대 ───────────────────────────────────────────────
function lighthouse() {
  seed = 33;
  const b = [];
  b.push(R(0, 0, W, 560, '#4a5a60', 0));
  range(9).forEach((r) => range(12).forEach((c) => { const x = c * 124 - (r % 2) * 62; b.push(R(x, r * 63, 122, 61, pick(['#4b5c62', '#46565c', '#516268', '#42525a']), 1.6, 5)); }));
  b.push(hatch(0, 0, W, 540, 130));
  b.push(R(0, 548, W, 220, '#3a3029', 0), `<g opacity="0.6">${range(8).map((i) => L(`M0 ${560 + i * i * 5} H${W}`, '#211a15', 3)).join('')}</g>`, L(`M0 548 H${W}`, INK, 5));
  // 둥근 창: 번개와 파도
  b.push(E(612, 205, 142, 142, '#6b5136', 5), E(612, 205, 118, 118, '#122433', 4));
  b.push(`<clipPath id="win"><circle cx="612" cy="205" r="115"/></clipPath><g clip-path="url(#win)">${P('M490 90 q60 26 110 6 q70 -20 130 14 v70 q-60 -20 -110 -2 q-70 18 -130 -8z', '#243c50', 0)}${P('M480 262 q30 -34 62 -8 q30 -40 66 -4 q34 -34 64 2 q30 -20 64 4 v100 h-256z', '#2c5364', 2)}${P('M480 290 q40 -26 80 0 q40 -26 80 0 q40 -26 100 0 v60 h-260z', '#1d3e4e', 2)}${L('M500 262 q16 -14 34 -2 M600 256 q18 -16 36 0', '#cfe4ea', 3)}${L('M648 92 L622 150 L646 154 L610 226', '#f4f7ff', 6)}${glow(630, 150, 130, '#a9cdf5', 0.7)}${range(26).map(() => { const x = 490 + rnd() * 250; const y = 90 + rnd() * 220; return L(`M${x} ${y} l-9 26`, '#a8c6d6', 1.6, 'opacity="0.7"'); }).join('')}</g>`);
  b.push(L('M612 88 V322 M495 205 H729', INK, 9), L('M612 88 V322 M495 205 H729', '#7d6140', 4));
  // 비옷
  b.push(R(76, 226, 164, 14, '#6b4c30', 3), L('M158 240 v14', '#c9a24a', 6), shadow(160, 532, 60, 10));
  b.push(P('M158 250 Q126 258 112 280 L92 392 L118 400 L124 356 L116 506 Q160 520 206 504 L196 356 L204 400 L228 390 L206 280 Q190 258 158 250Z', '#d1a22c'), P('M128 262 Q158 226 190 262 Q180 296 158 298 Q136 296 128 262Z', '#a97e1d'), L('M158 298 V510', INK, 3), range(4).map((i) => E(166, 330 + i * 40, 4, 4, INK, 1)).join(''), L('M134 340 Q138 420 130 496 M186 330 Q182 420 190 494', '#8c6917', 3), L('M118 520 v12 M150 522 v16 M190 520 v10', '#9cc4d4', 3));
  // 난로
  b.push(shadow(362, 636, 120, 18), R(340, -10, 40, 370, '#3a444a', 4), R(332, 150, 56, 16, '#2c353a', 3), R(332, 330, 56, 16, '#2c353a', 3));
  b.push(P('M286 360 H436 L448 600 H274Z', '#273036', 4), R(272, 346, 178, 20, '#323d43', 4), R(312, 420, 98, 92, '#0d1114', 4, 8), range(4).map((i) => L(`M${330 + i * 21} 424 v84`, '#56636a', 5)).join(''), R(318, 536, 86, 26, '#1a2126', 3), L('M290 600 l-12 26 M432 600 l12 26', INK, 13), glow(362, 474, 90, '#ff8a3d', 0.25));
  // 책상
  b.push(shadow(706, 700, 240, 22), P('M500 482 H912 L934 512 H478Z', '#7b5a3c', 4), R(500, 512, 412, 22, '#5f432c', 3), R(512, 534, 26, 160, '#5f432c', 4), R(874, 534, 26, 160, '#5f432c', 4), R(690, 534, 180, 66, '#543a26', 3), E(780, 566, 6, 6, '#c9a24a', 2));
  b.push(G('translate(604 458)', `${P('M-66 24 L-54 -16 Q-24 -24 0 -14 Q24 -24 54 -16 L66 24 Q26 14 0 26 Q-28 14 -66 24Z', '#ebe1c8')}${L('M0 -14 V26 M-48 -6 h36 M-50 3 h38 M-52 12 h38 M12 -6 h36 M12 3 h40', '#6e6146', 2)}`));
  b.push(G('translate(706 462)', `${P('M-19 -30 H19 V14 Q19 22 10 22 H-10 Q-19 22 -19 14Z', '#5a83a0')}${E(0, -30, 19, 5, '#7c5630', 2.5)}${L('M19 -20 q18 2 14 18 q-4 10 -14 8', INK, 4)}`));
  b.push(R(760, 386, 124, 96, '#333f3b', 4, 6), R(774, 400, 56, 28, '#16382c', 3), L('M780 416 h12 l5 -8 l6 14 l5 -6 h14', '#8be0b0', 2.5), E(858, 414, 13, 13, '#8f8468', 3), range(4).map((i) => E(782 + i * 17, 446, 5, 5, '#c0b28c', 2)).join(''), L('M838 440 h34 M838 450 h34 M838 460 h34', '#6b7a75', 3), L('M874 386 L896 306', INK, 4), glow(802, 414, 70, '#7fd6a8', 0.45));
  // 스위치함
  b.push(R(888, 196, 88, 116, '#6a767b', 4, 4), R(898, 206, 68, 96, '#4d585d', 3), L('M932 226 v52', INK, 12), L('M932 278 l12 -4', '#b03a2e', 12), E(912, 220, 5, 5, '#c0392b', 2), L('M932 196 V60', INK, 6));
  // 나선 계단
  b.push(R(1128, -10, 26, 700, '#2c363b', 4));
  range(11).forEach((i) => {
    const y = 640 - i * 62; const a = i * 0.62; const dx = Math.cos(a) * 190; const w = 26 + Math.abs(Math.sin(a)) * 22;
    b.push(P(`M1141 ${y - 8} L${1141 + dx} ${y - w / 2} L${1141 + dx * 0.96} ${y + w / 2 + 8} L1141 ${y + 14}Z`, i % 2 ? '#56646a' : '#4a575d', 3.5));
    b.push(L(`M${1141 + dx} ${y - w / 2} v-84`, INK, 5));
  });
  b.push(L(range(11).map((i) => { const y = 640 - i * 62; const a = i * 0.62; return `${i ? 'L' : 'M'}${1141 + Math.cos(a) * 190} ${y - 98}`; }).join(' '), INK, 8), L(range(11).map((i) => { const y = 640 - i * 62; const a = i * 0.62; return `${i ? 'L' : 'M'}${1141 + Math.cos(a) * 190} ${y - 98}`; }).join(' '), '#7b8a90', 3));
  b.push(G('translate(2070 0) scale(-1 1)', legs(960, 640, 170, '#2d3a48')));
  b.push(P('M1108 624 q52 -22 104 6 l12 74 q-70 18 -128 0z', '#38485a', 3), shadow(1160, 712, 90, 14));
  b.push(L('M240 700 q50 -14 110 0 q30 14 -30 18 q-80 4 -80 -18z', '#7fa3b3', 3, 'opacity="0.6"'));
  // 매달린 등
  b.push(L('M470 0 V74', INK, 4), P('M446 74 h48 l10 60 h-68z', '#e9b85a'), R(442, 66, 56, 12, '#4a3a28', 3), R(434, 132, 72, 12, '#4a3a28', 3), L('M470 76 V132', INK, 3), glow(470, 110, 330, '#ffc66b', 0.62));
  return page(b.join(''), { tint: '#10222d', warm: [600, 370, 850] });
}

// ── 대기실 ─────────────────────────────────────────────
function dressing() {
  seed = 45;
  const b = [];
  b.push(R(0, 0, W, 560, '#4a3440', 0), range(28).map((i) => R(i * 48, 0, 24, 560, '#523a47', 0)).join(''), hatch(0, 0, W, 520, 110));
  b.push(R(0, 470, W, 90, '#3a2630', 3), range(12).map((i) => R(i * 116 + 8, 484, 98, 58, '#44303a', 2)).join(''));
  b.push(R(0, 556, W, 210, '#4b3529', 0), `<g opacity="0.55">${range(8).map((i) => L(`M0 ${566 + i * i * 4.6} H${W}`, '#261a14', 2.6)).join('')}</g>`, L(`M0 556 H${W}`, INK, 5));
  b.push(E(600, 702, 420, 50, '#6d2a36', 3), E(600, 702, 380, 40, '#7d3440', 2));
  // 옷걸이의 의상
  b.push(L('M40 150 H290 M52 150 V560 M278 150 V560', INK, 8), [[80, '#2c3646'], [130, '#7b2f3c'], [180, '#d0c7b2'], [232, '#26242c']].map(([x, c]) => `${L(`M${x} 150 v16`, '#b9a67a', 3)}${P(`M${x} 164 L${x - 28} 184 L${x - 32} 340 H${x + 32} L${x + 28} 184Z`, c)}${L(`M${x - 10} 200 V334 M${x + 12} 200 V334`, INK, 1.6, 'opacity="0.5"')}`).join(''));
  // 거울
  b.push(R(400, 70, 450, 330, '#8a5f36', 5, 8), R(434, 102, 382, 270, '#33434f', 4), P('M434 372 L560 102 H650 L520 372Z', '#5b7180', 0, 'opacity="0.35"'), P('M690 372 L780 102 H806 L716 372Z', '#5b7180', 0, 'opacity="0.3"'));
  b.push(range(8).map((i) => [E(446 + i * 51, 86, 11, 11, '#fff0c4', 2.5), glow(446 + i * 51, 86, 62, '#ffc66b', 0.5)].join('')).join(''), range(5).map((i) => [417, 833].map((x) => E(x, 128 + i * 56, 11, 11, '#fff0c4', 2.5) + glow(x, 128 + i * 56, 62, '#ffc66b', 0.45)).join('')).join(''));
  b.push(G('translate(782 222) rotate(5)', `${R(-34, -34, 68, 66, '#ecd273', 2.5)}${L('M-24 -16 h46 M-24 -4 h48 M-24 8 h38 M-24 20 h42', '#5e4d1c', 2.5)}${E(0, -32, 5, 5, '#b03a2e', 2)}`));
  // 화장대
  b.push(shadow(620, 690, 330, 24), P('M330 452 H920 L946 486 H304Z', '#9a6d44', 4), R(318, 486, 614, 22, '#74502f', 3), R(330, 508, 150, 160, '#674529', 4), R(770, 508, 150, 160, '#674529', 4), [530, 590].map((y) => R(344, y, 122, 48, '#5a3b22', 3) + E(405, y + 24, 6, 6, '#c9a24a', 2) + R(784, y, 122, 48, '#5a3b22', 3) + E(845, y + 24, 6, 6, '#c9a24a', 2)).join(''));
  // 초콜릿 상자, 화장품
  b.push(G('translate(444 440)', `${P('M-62 22 L-48 -16 H52 L64 22Z', '#5d1f2e')}${P('M-50 16 L-39 -10 H43 L53 16Z', '#ead9b8', 2)}${range(5).map((i) => R(-34 + i * 16, -6, 11, 7, '#5b3520', 1.5) + R(-40 + i * 18, 5, 12, 8, '#6e4227', 1.5)).join('')}`));
  b.push(R(842, 412, 22, 42, '#c9b48a', 3, 4), R(870, 424, 28, 30, '#7e4a5a', 3, 5), P('M814 454 l6 -46 l8 0 l6 46z', '#d0d6d8', 2.5));
  // 엎드린 사람 (뒷모습)과 의자
  b.push(shadow(650, 716, 130, 18), L('M582 620 L566 716 M718 620 L734 716', INK, 13), L('M582 620 L566 716 M718 620 L734 716', '#6e4a2c', 6));
  b.push(P('M508 474 Q520 432 584 436 Q612 400 654 402 Q700 400 716 436 Q776 430 792 474 L778 490 Q740 474 722 486 L738 624 H566 L580 486 Q556 474 522 490Z', '#1a1d25', 4));
  b.push(E(650, 416, 42, 36, '#2a1f1a', 3.5), L('M620 402 q30 -22 62 0 M616 418 q34 -20 70 2 M626 436 q24 -12 50 0', '#4b382d', 2.5), P('M612 446 Q650 464 690 446 L694 462 Q650 480 608 462Z', '#e4dfd2', 2.5));
  b.push(L('M650 474 V612 M600 500 Q596 560 588 616 M702 500 Q706 560 716 616', '#3a4150', 3), P('M494 470 q14 -12 30 -2 l-2 20 q-20 6 -30 -2z', '#d8b89a', 2.5), P('M806 470 q-14 -12 -30 -2 l2 20 q20 6 30 -2z', '#d8b89a', 2.5));
  b.push(R(556, 604, 190, 32, '#8c2f3c', 4, 12), L('M570 640 v0', INK, 1));
  // 꽃바구니
  b.push(shadow(180, 584, 130, 18));
  b.push(P('M112 470 H250 L232 574 H130Z', '#9a7140', 4), range(4).map((i) => L(`M${118 + i} ${490 + i * 22} H${244 - i * 4}`, '#5e4322', 3)).join(''), range(8).map((i) => L(`M${128 + i * 15} 472 l3 100`, '#5e4322', 2)).join(''));
  range(16).forEach(() => { const x = 108 + rnd() * 146; const y = 350 + rnd() * 106; b.push(P(`M${x} ${y} q-26 14 -30 36 q26 0 30 -36z`, '#3f6a45', 2)); });
  [[130, 420], [176, 390], [226, 416], [150, 366], [204, 360], [182, 440], [110, 446], [248, 448], [226, 380]].forEach(([x, y], i) => b.push(range(5).map((k) => E(x, y - 11, 9, 13, ['#c8505a', '#e4d8c4', '#cf8a9a'][i % 3], 2, `transform="rotate(${k * 72} ${x} ${y})"`)).join('') + E(x, y, 6, 6, '#d9b04a', 2)));
  b.push(G('translate(226 480) rotate(-6)', `${R(-30, -18, 60, 38, '#f3ecda', 2.5)}${L('M-20 -6 h40 M-20 4 h40 M-20 12 h24', '#7a6d52', 2)}`));
  // 보면대
  b.push(shadow(1014, 690, 80, 14), L('M1014 446 V640 M1014 640 L964 690 M1014 640 L1064 690 M1014 640 V694', INK, 9), L('M1014 446 V640 M1014 640 L964 690 M1014 640 L1064 690 M1014 640 V694', '#5d676e', 4), P('M944 440 L952 324 H1078 L1086 440Z', '#2c3439', 4), P('M954 432 L962 330 L1013 336 L1014 434Z', '#f0e9d6', 2.5), P('M1076 432 L1068 330 L1015 336 L1014 434Z', '#e8e0ca', 2.5));
  b.push([350, 372, 394, 416].map((y) => L(`M966 ${y} h42 M966 ${y + 4} h42 M966 ${y + 8} h42 M1022 ${y} h44 M1022 ${y + 4} h44 M1022 ${y + 8} h44`, '#4a463c', 1.2) + [974, 988, 1000, 1030, 1044, 1058].map((x) => E(x, y + 4 + rnd() * 5, 2.8, 2.2, INK, 0.6)).join('')).join(''));
  // 문과 출입 명단
  b.push(R(1256, 130, 130, 428, '#6e4c32', 5), R(1276, 160, 90, 150, '#5d3f28', 3), R(1276, 336, 90, 180, '#5d3f28', 3), E(1272, 356, 9, 9, '#c9a24a', 3));
  b.push(R(1144, 244, 98, 134, '#7c5a38', 4), R(1152, 256, 82, 114, '#f0ead9', 2.5), R(1176, 236, 34, 16, '#9aa4a8', 3), L('M1162 278 h62 M1162 296 h62 M1162 314 h62 M1162 332 h62 M1162 350 h40', '#6a6250', 2.5));
  // 스카프
  b.push(shadow(888, 694, 90, 10), P('M800 668 Q822 626 868 650 Q912 676 958 640 L972 660 Q930 704 872 682 Q836 666 824 688 Q850 706 904 690 L934 698 L916 710 Q846 716 806 694 Q792 684 800 668Z', '#b3263a', 3), L('M822 660 q20 -16 44 2 M884 680 q36 12 66 -14 M828 694 q36 10 74 4', '#e06a78', 2.5), L('M960 638 l12 -8 M966 646 l14 -4 M972 656 l14 0', '#b3263a', 3.5));
  return page(b.join(''), { tint: '#1f1a28', warm: [640, 330, 840] });
}

// ── 온실 ───────────────────────────────────────────────
const pot = (x, y, k = 1, leaf = '#3f7550', kind = 0) => G(`translate(${x} ${y}) scale(${k})`, `${range(7).map((i) => { const a = -78 + i * 26; return kind ? P('M0 0 Q-9 -40 0 -74 Q9 -40 0 0Z', leaf, 2, `transform="rotate(${a})"`) : P('M0 0 Q-20 -30 -6 -58 Q16 -34 0 0Z', leaf, 2, `transform="rotate(${a})"`); }).join('')}${P('M-24 0 H24 L17 38 H-17Z', '#a9583a', 2.5)}${R(-28, -6, 56, 11, '#bd6a47', 2.5)}`);
function greenhouse() {
  seed = 61;
  const b = [];
  b.push(R(0, 0, W, 540, '#173049', 0), `<circle cx="1040" cy="120" r="46" fill="#eef2e2"/>`, glow(1040, 120, 300, '#a9cdf5', 0.75));
  range(20).forEach((i) => { const x = i * 70 - 10; const h = 90 + rnd() * 190; b.push(R(x, 520 - h, 66, h, pick(['#0f2131', '#13283a', '#102637']), 2)); range(Math.floor(h / 22)).forEach((r) => range(4).forEach((c) => { if (rnd() < 0.34) b.push(`<rect x="${x + 9 + c * 14}" y="${520 - h + 12 + r * 20}" width="7" height="9" fill="${pick(['#f0c670', '#e6ad54', '#9fc3dc'])}" opacity="0.8"/>`); })); });
  // 유리 틀
  b.push(`<rect width="${W}" height="520" fill="#9fd0dc" opacity="0.09"/>`, range(8).map((i) => L(`M${i * 192} 140 V524`, INK, 13) + L(`M${i * 192} 140 V524`, '#5d7a78', 6)).join(''), [140, 330, 520].map((y) => L(`M0 ${y} H${W}`, INK, 13) + L(`M0 ${y} H${W}`, '#5d7a78', 6)).join(''), range(9).map((i) => L(`M${i * 168} 140 L${672 + (i * 168 - 672) * 0.35} -10`, INK, 11) + L(`M${i * 168} 140 L${672 + (i * 168 - 672) * 0.35} -10`, '#5d7a78', 5)).join(''));
  b.push(L('M220 320 L300 170 M250 326 L330 176 M980 510 L1080 350 M600 310 L680 160', '#dff3f8', 5, 'opacity="0.25"'));
  b.push(R(0, 526, W, 240, '#4c5550', 0), floorTiles(526, '#28302d'), hatch(0, 540, W, 200, 70));
  // 뒤쪽 화분들
  [30, 92, 152, 214, 460, 530, 900, 960, 1220, 1284, 1330].forEach((x, i) => b.push(pot(x, 500, 0.9 + rnd() * 0.45, pick(['#35664a', '#467a4c', '#2d5a4a', '#5b8448']), i % 2)));
  range(9).forEach((i) => { const x = 60 + i * 150; b.push(L(`M${x} 0 q${20 - rnd() * 40} 60 ${rnd() * 20} ${70 + rnd() * 60}`, '#2f5a3e', 4), range(5).map((k) => P(`M${x + 4} ${16 + k * 20} q${k % 2 ? 24 : -24} 4 ${k % 2 ? 26 : -26} 20 q-14 4 ${k % 2 ? -26 : 26} -20z`, '#3d7049', 1.8)).join('')); });
  // 제어판
  b.push(R(98, 210, 136, 390, '#3d4a4a', 4), R(108, 262, 116, 140, '#77858a', 4, 6), R(120, 276, 92, 52, '#0e2a22', 3), L('M126 316 l16 -14 l14 4 l14 -20 l16 22 l20 -6', '#8be0b0', 3), glow(166, 302, 90, '#7fd6a8', 0.5), range(3).map((i) => R(122 + i * 32, 342, 22, 40, '#38444a', 2.5) + R(127 + i * 32, i === 1 ? 362 : 346, 12, 14, '#c0392b', 2)).join(''), L('M166 402 V600', INK, 6));
  // 난초와 받침대
  b.push(shadow(384, 652, 80, 14), R(336, 478, 96, 170, '#8a8f86', 4), R(326, 464, 116, 20, '#a3a89e', 4), R(326, 636, 116, 18, '#a3a89e', 4), hatch(340, 490, 86, 140, 14));
  b.push(P('M358 420 H410 L402 464 H366Z', '#d9d4c4', 3), P('M384 424 Q340 414 332 388 Q370 388 384 424Z', '#4c8150', 2.5), P('M384 424 Q430 416 438 394 Q398 392 384 424Z', '#4c8150', 2.5), L('M384 424 Q376 350 396 306', '#4c8150', 5), L('M384 392 Q400 360 424 348', '#4c8150', 4));
  [[396, 312, 1], [372, 344, 0.8], [426, 346, 0.85]].forEach(([x, y, k]) => b.push(glow(x, y, 60, '#a9cdf5', 0.5), G(`translate(${x} ${y}) scale(${k})`, `${range(5).map((i) => E(0, -15, 10, 16, '#3f78d8', 2.2, `transform="rotate(${i * 72})"`)).join('')}${E(0, 0, 6, 6, '#f0dc8a', 2)}`)));
  b.push(R(360, 486, 48, 22, '#efe6cf', 2.5), L('M368 494 h32 M368 501 h22', '#6b6048', 2));
  // 쓰러진 선반 뒤 사람 + 선반
  b.push(shadow(730, 580, 220, 24), legs(800, 548, 150, '#3f4a3a'));
  b.push(G('rotate(-24 740 470)', `${R(630, 330, 16, 250, '#6b7478', 4)}${R(834, 330, 16, 250, '#6b7478', 4)}${[350, 424, 498, 562].map((y) => R(626, y, 228, 13, '#87918f', 3.5)).join('')}${pot(676, 312, 0.8, '#467a4c')}${pot(780, 386, 0.7, '#35664a', 1)}${pot(690, 460, 0.7, '#5b8448')}`));
  [[650, 590, 20], [706, 610, -30], [772, 604, 60], [836, 614, 10], [900, 622, -16]].forEach(([x, y, a]) => b.push(G(`translate(${x} ${y}) rotate(${a})`, `${P('M-22 0 L-12 -20 L10 -14 L22 4 L0 12Z', '#b4623f', 2.8)}`), P(`M${x - 18} ${y + 14} q18 -16 42 0 q-20 12 -42 0z`, '#3a2a1e', 2)));
  b.push(pot(706, 604, 0.6, '#467a4c', 1));
  // 물웅덩이, 물뿌리개
  b.push(`<path d="M470 690 Q520 654 640 664 Q760 654 900 640 Q1040 634 1062 662 Q1040 694 900 690 Q760 716 640 712 Q520 724 470 690Z" fill="#8fb9c4" opacity="0.32" stroke="${INK}" stroke-width="2.5"/>`, L('M540 688 q60 -12 120 0 M860 668 q60 -12 130 -2', '#e0f1f5', 3, 'opacity="0.6"'));
  b.push(shadow(570, 696, 86, 12), P('M524 618 H602 L610 692 H516Z', '#4f6168', 4), L('M530 618 Q562 566 598 616', INK, 9), L('M530 618 Q562 566 598 616', '#6e838b', 4), P('M604 660 L648 604 L656 612 L610 682Z', '#4f6168', 3.5), P('M640 596 l24 22 l-7 8 l-25 -23z', '#6e838b', 3), L('M522 636 h82', '#8ba0a8', 3));
  // 조명과 전선
  b.push(L('M960 0 V150 M1010 0 V150', INK, 4), P('M920 150 H1050 L1072 184 H898Z', '#3a454b', 4), R(906, 184, 158, 12, '#e9dcff', 3), glow(985, 200, 220, '#ffc66b', 0.4));
  b.push(L('M1050 168 Q1110 240 1072 360 Q1046 470 1032 560 Q1022 616 960 622 Q916 624 922 604 Q936 588 972 600 Q1010 616 966 634', INK, 9), L('M1050 168 Q1110 240 1072 360 Q1046 470 1032 560 Q1022 616 960 622 Q916 624 922 604 Q936 588 972 600 Q1010 616 966 634', '#59666d', 4), L('M966 634 l-18 4 M966 634 l-14 12', '#e09a48', 4));
  // 작업대와 노트
  b.push(shadow(1190, 716, 190, 18), P('M1040 480 H1344 V510 H1020Z', '#8a6a48', 4), R(1026, 510, 330, 20, '#6a4e33', 3), R(1050, 530, 22, 180, '#6a4e33', 4), R(1290, 530, 22, 180, '#6a4e33', 4), R(1060, 630, 250, 14, '#5a4129', 3));
  b.push(G('translate(1130 462)', `${P('M-70 24 L-58 -18 Q-26 -26 0 -16 Q26 -26 58 -18 L70 24 Q28 14 0 26 Q-30 14 -70 24Z', '#eae2c9')}${L('M0 -16 V26 M-52 -8 h38 M-54 2 h40 M-56 11 h40 M12 -8 h20 M12 2 h42', '#6e6146', 2)}${E(38, -4, 9, 7, '#7fa3d8', 1.8)}`));
  b.push(R(1232, 420, 34, 62, '#9cc3b8', 3, 6), L('M1249 420 q-4 -40 14 -66', '#4c8150', 4), pot(1310, 446, 0.75, '#467a4c'), pot(1110, 602, 0.7, '#35664a', 1), pot(1220, 602, 0.8, '#5b8448'));
  return page(b.join(''), { tint: '#10252c', warm: [700, 390, 860] });
}

export const SCENES = { 'old-bookshop': bookshop, 'storm-lighthouse': lighthouse, 'last-encore': dressing, 'rooftop-greenhouse': greenhouse };
for (const [name, draw] of Object.entries(SCENES)) writeFileSync(join(OUT, `${name}.svg`), draw(), 'utf8');
console.log(`장면 ${Object.keys(SCENES).length}개를 ${OUT}에 만들었습니다.`);
