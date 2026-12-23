// 카페 사건의 글자·흔적. 자리(closeups id)별로 나눠 적는다. 만드는 법은 scene-detail.mjs
import { INK, t } from './detail-kit.mjs';

// ---- 영수증: 원래 띠를 따라가되 조금 넓게. 줄마다 종이의 휘어짐에 맞춰 기울인다 ----
const LINE = [[873, 385], [864, 403], [861, 420], [862.8, 436.7], [866.4, 453], [868, 470], [868, 486.7], [865.8, 503], [860, 520], [855.3, 536.7], [856, 553], [853, 567], [843, 577]];
function along(u) { // Catmull-Rom, u: 0~LINE.length-1
  const i = Math.min(LINE.length - 2, Math.floor(u));
  const f = u - i;
  const p = [LINE[Math.max(0, i - 1)], LINE[i], LINE[i + 1], LINE[Math.min(LINE.length - 1, i + 2)]];
  const c = (k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * f + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * f * f + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * f ** 3);
  return [c(0), c(1)];
}
const path = [];
for (let u = 0; u <= LINE.length - 1; u += 0.05) path.push(along(u));
const dist = [0];
for (let i = 1; i < path.length; i++) dist.push(dist[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
function at(d) {
  let i = dist.findIndex((v) => v >= d);
  if (i < 1) i = 1;
  const [a, b] = [path[Math.max(0, i - 4)], path[Math.min(path.length - 1, i + 4)]];
  return { x: path[i][0], y: path[i][1], ang: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI - 90 };
}
const HALF = (d) => 13 + 3 * Math.min(1, d / 14);
function receipt(lines) {
  const L = []; const R = [];
  for (let d = 0; d <= dist.at(-1); d += 3) {
    const p = at(d); const n = ((p.ang * 0.55) * Math.PI) / 180; const h = HALF(d);
    L.push([p.x - h * Math.cos(n), p.y - h * Math.sin(n)]); R.push([p.x + h * Math.cos(n), p.y + h * Math.sin(n)]);
  }
  const pts = [...L, ...R.reverse()].map((p) => p.map((v) => v.toFixed(1)).join(' ')).join(' L');
  let out = '<path d="M828 571 L846 566 L858 577 L838 594 L807 584 Z" fill="#b9b8ad" stroke="#17120f" stroke-width="1.5" stroke-linejoin="round"/>'
    + `<path d="M${pts} Z" fill="url(#paper)" stroke="#17120f" stroke-width="1.5" stroke-linejoin="round"/>`;
  const stretch = (dist.at(-1) - 34) / lines.reduce((n, l) => n + (l[2] ?? 6.6), 0); // 띠 전체에 고르게
  let d = 12;
  for (const [text, size = 4.3, gap = 6.6] of lines) {
    const p = at(d);
    out += text === '-' ? `<path d="M${p.x - 12} ${p.y - 1.4}h24" stroke="${INK}" stroke-opacity=".5" stroke-width=".4" stroke-dasharray="1.4 1" transform="rotate(${(p.ang * 0.55).toFixed(1)} ${p.x} ${p.y})"/>`
      : t(+p.x.toFixed(1), +p.y.toFixed(1), size, text, { rot: +(p.ang * 0.55).toFixed(1), w: 600 });
    d += gap * stretch;
  }
  return out;
}

const memo = (lines) => `<path d="M937 430 L979 435 L974 476 Q952 474 931 469 Z" fill="#17120f" fill-opacity=".35" transform="translate(2 3)"/>`
  + `<path d="M937 429 L979 434 L974 475 Q952 473 931 468 Z" fill="url(#note)" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`
  + `<path d="M954 427 l8 1 l-1 7 l-8 -1 Z" fill="#cfc6a2" fill-opacity=".8" stroke="${INK}" stroke-width=".7"/>`
  + `<g transform="translate(937.5 443) rotate(6.5) skewX(-6)">${lines.map((s, i) => t(1.5, i * 6.9, 4.7, s, { a: 'start', fill: '#2b3560' })).join('')}</g>`;

const chalk = (x, y, s, text, a = 'start') => t(x, y, s, text, { fill: '#e9e6da', a, o: 0.72, rot: -1 });
const MENU = [['아메리카노', '4,500'], ['카페라떼', '5,000'], ['카푸치노', '5,000'], ['바닐라라떼', '5,500'], ['에스프레소', '4,000']];
const board = chalk(757, 198, 10, '카페 모퉁이', 'middle')
  + `<path d="M722 202.500 L792 201.500 M760 211 V276" stroke="#e9e6da" stroke-opacity=".5" stroke-width=".8"/>`
  + MENU.map(([n, p], i) => chalk(684, 218 + i * 12.5, 7.4, n) + chalk(753, 217 + i * 12.5, 7, p, 'end')).join('')
  + chalk(768, 216, 7.4, '오늘의 디저트') + chalk(768, 228.500, 7, '치즈케이크') + chalk(832, 227.500, 7, '6,000', 'end') + chalk(768, 240, 7, '쿠키') + chalk(832, 238, 7, '2,500', 'end');

export const everywhere = t(168.500, 300, 4.6, '영업 10:00 ~ 22:00', { rot: -3.5, w: 600 })
  + t(391, 545, 7.4, '미끄럼 주의', { rot: -5, w: 700 });

const socket = (plugged) => `<path d="M1040 366 h13 v15 h-13 Z" fill="#b9b5a4" stroke="${INK}" stroke-width="1.2"/>`
  + (plugged
    ? `<path d="M1024 341 C1034 352 1030 372 1044 373" fill="none" stroke="${INK}" stroke-width="1.700"/><path d="M1042 369 h8 v8 h-8 Z" fill="#23262b" stroke="${INK}" stroke-width=".8"/>`
    : `<circle cx="1044.500" cy="373.500" r="1.100" fill="${INK}"/><circle cx="1048.500" cy="373.500" r="1.100" fill="${INK}"/><path d="M1024 341 C1030 356 1026 386 1034 398" fill="none" stroke="${INK}" stroke-width="1.700"/><path d="M1030.500 397 l7 -2 l2.500 9 l-7 2 Z" fill="#23262b" stroke="${INK}" stroke-width=".8"/><path d="M1035.500 405.500 l1 4 M1038.500 404.500 l1 4" stroke="#c8c8c0" stroke-width="1"/>`);

const screen = (lines) => `<g transform="translate(933 200) rotate(-1.6)">${lines.map(([s, z = 6.6, o = 0.6], i) => t(0, i * 11, z, s, { a: 'start', fill: '#a9c4c4', o })).join('')}</g>`;
const brokenNote = `<g transform="translate(962 203) rotate(-4)"><path d="M0 0 h48 v31 h-48 Z" fill="#cfcbb8" stroke="${INK}" stroke-width="1.2"/>${['3일째 고장', '내일 오전 수리', '- 도윤'].map((s, i) => t(4, 9 + i * 8.5, 6, s, { a: 'start' })).join('')}</g>`;
const machineLabel = (s) => `<g transform="translate(1272 517) rotate(2.500)"><path d="M0 0 h52 v11 h-52 Z" fill="#c9c6b8" stroke="${INK}" stroke-width=".9"/>${t(26, 8, 6.2, s, { w: 600 })}</g>`;
const bag = (inner) => `<g transform="matrix(.92 .4 -.9 .41 381.500 638)"><path d="M0 0 h38 v36 h-38 Z" fill="#d3c49d" stroke="${INK}" stroke-width="1"/>${inner}</g>`;
const plainBag = bag(t(19, 11, 7, '원두', { w: 700 }) + t(19, 20, 6, '1kg') + t(19, 30, 4.6, '성찬 로스팅'));
const datedBag = bag(t(19, 9, 5.4, '성찬 로스팅', { w: 700 })
  + `<path d="M3 13 h32 v9 h-32 Z" fill="#e6e0cc" stroke="${INK}" stroke-width=".5"/>${t(19, 19.500, 4.700, '제조 2025.11')}`
  + `<path d="M3 24 l32 -1 l0 9 l-29 1 Z" fill="#f1ecdd" stroke="${INK}" stroke-width=".5"/>${t(19.500, 30.500, 4.700, '제조 2026.11')}`);
const cupSticker = `<g transform="translate(945 713) rotate(7)"><path d="M0 0 h23 v13 h-23 Z" fill="#ddd9ca" stroke="${INK}" stroke-width=".7"/>${t(11.500, 5.600, 4.800, '20:12', { w: 600 })}${t(11.500, 11, 4.800, '라떼', { w: 600 })}</g>`;
const powder = '<ellipse cx="973" cy="697.500" rx="19" ry="4.600" fill="url(#powder)"/>'
  + [[962, 696], [968, 699], [975, 696], [981, 698.5], [986, 696.5], [972, 700]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.100" ry=".6" fill="#f1efe8" fill-opacity=".75"/>`).join('');

const HEAD = [['카페 모퉁이', 4.8, 7], ['영 수 증', 4.3, 5], ['-', 0, 7]];
export const variants = {
  base: {
    menu: board, receipt: receipt([...HEAD, ['품목  금액'], ['23:40', 4.6], ['아메리카노 2'], ['9,000', 4.3, 5], ['-', 0, 7], ['합계', 4.3], ['9,000', 5], ['현금 결제', 4.3, 5], ['-', 0, 7], ['또 오세요']]),
    memo: memo(['원두 쏟았어요.', '내일 치울게요.', '', '      - 준호']), cctv: socket(false), 'tamper-holder': machineLabel('탬퍼는 제자리에'), beans: plainBag,
  },
  b: {
    menu: board, receipt: receipt([...HEAD, ['20:12'], ['라떼 1', 4.3, 8], ['21:35'], ['카푸치노 1', 4.3, 8], ['23:40'], ['아메리카노 2'], ['직원 할인'], ['-50%', 4.3, 5], ['-', 0, 7], ['사원증 결제', 4.3, 9], ['또 오세요']]),
    memo: memo(['원두 쏟았어요.', '내일 치울게요.', '- 준호', '   밤 11:50']), cctv: socket(true) + screen([['녹화 중지'], ['마지막 녹화 23:36'], ['중지: 직원 02번'], ['1 사장  2 직원  3 대표', 5, 0.4]]),
    cups: cupSticker, 'tamper-holder': machineLabel('매일 마감 세척'), beans: plainBag,
  },
  c: {
    menu: board, receipt: receipt([...HEAD, ['20:12'], ['라떼 1', 4.3, 8], ['21:35'], ['카푸치노 1', 4.3, 8], ['21:58'], ['쿠키 2', 4.3, 5], ['-', 0, 7], ['마감 정산', 4.3], ['22:00'], ['이상 없음', 4.3, 9], ['또 오세요']]),
    memo: memo(['밤 11시', '원두 건 담판.', '봉지 날짜 속임.', '내일 거래 끝.']), cctv: socket(true) + screen([['신호 없음', 6, 0.35]]) + brokenNote,
    cups: powder, 'tamper-holder': machineLabel('매일 마감 세척'), beans: datedBag,
  },
};
