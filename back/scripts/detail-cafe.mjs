// 카페 사건의 글자·흔적. 자리(closeups id)별로 나눠 적는다. 만드는 법은 scene-detail.mjs
import { INK, card, sheet, specks, stain, t, tag } from './detail-kit.mjs';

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
const MENU = [['커피', '4,500'], ['라떼', '5,000'], ['바닐라 라떼', '5,500'], ['코코아', '5,000'], ['유자차', '4,800']];
// 칠판 오른쪽 칸은 사건마다 다르게 쓴다
const board = (side) => chalk(757, 198, 10, '카페 모퉁이', 'middle')
  + `<path d="M722 202.500 L792 201.500 M760 211 V276" stroke="#e9e6da" stroke-opacity=".5" stroke-width=".8"/>`
  + MENU.map(([n, p], i) => chalk(684, 218 + i * 12.5, 7.4, n) + chalk(753, 217 + i * 12.5, 7, p, 'end')).join('')
  + side.map((s, i) => chalk(767, 217 + i * 11.5, i ? 7.6 : 7.8, s)).join('');

export const everywhere = t(968, 726, 7, '모퉁이', { fill: '#4a3a30', w: 700, o: 0.7 }) + t(1066, 714, 7, '모퉁이', { fill: '#4a3a30', w: 700, o: 0.7 })
  + t(168.500, 300, 4.6, '영업 10:00 ~ 22:00', { rot: -3.5, w: 600 })
  + t(391, 545, 7.4, '미끄럼 주의', { rot: -5, w: 700 })
  + `<g transform="translate(938 206) rotate(-1.6)">${card(0, 0, 40, 24, 0, ['*고장', '모레 고침'], { a: 'middle' })}</g>`;

const label = (x, y, w, h, rot, lines, o) => card(x, y, w, h, rot, lines, { fill: '#d8d2ba', a: 'middle', sw: 1, ...o });
const bag = (inner) => `<g transform="matrix(.92 .4 -.9 .41 381.500 638)"><path d="M0 0 h38 v36 h-38 Z" fill="#d3c49d" stroke="${INK}" stroke-width="1"/>${inner}</g>`;
const beans = (weight) => bag(t(19, 11, 7, '원두', { w: 700 }) + t(19, 21, weight === '20kg' ? 9 : 6, weight, { w: 700 }) + t(19, 31, 4.6, '배성찬 원두'));
const drops = [[60, 520], [72, 548], [86, 575], [97, 603], [64, 560], [92, 632]].map(([x, y]) => `<path d="M${x} ${y}c-2.500 4 -2.500 7 0 7s2.500 -3 0 -7Z" fill="#a9d3ea" stroke="${INK}" stroke-width=".5"/>`).join('');
const shopUmbrella = tag(38, 445, 46, 452, 42, 15, 3, ['가게 우산'], { a: 'middle' });
const mopTag = (lines) => tag(1239, 360, 1218, 372, 40, 20, -5, lines, { a: 'middle' });
const cupNote = '<ellipse cx="975" cy="695" rx="22" ry="3" fill="#5a3822" fill-opacity=".85"/>'; // 바닥에 남은 커피
const washed = label(1272, 517, 58, 12, 2.5, ['탬퍼는 씻어서 말리기']);
const HEAD = [['카페 모퉁이', 4.8, 7], ['영 수 증', 4.3, 5], ['-', 0, 7]];
const mopWet = mopTag(['*바닥 청소용']);

// 테이블 위에 놓인, 구급대원이 쓴 글
const report = (lines) => sheet([592, 471], [672, 480], [556, 499], ['*구급 기록', ...lines], { fill: '#d3cfbf' });

export const variants = {
  base: {
    report: report(['사장님 머리에 상처', '동그랗고 깊음', '동전보다 조금 큼']),
    menu: board(['계피 커피', '팔지 않아요', '지안 전용']),
    receipt: receipt([...HEAD, ['커피 2'], ['9,000', 4.3, 8], ['-', 0, 7], ['받은 돈', 4.8, 6], ['가게 계약금', 4.3, 6], ['3천만 원', 5, 8], ['-', 0, 7], ['지안에게는', 4.6, 6], ['나중에', 4.6, 6], ['말하기', 4.6, 8], ['한도윤', 4.8, 8]]),
    memo: memo(['원두 쏟았어요.', '내일 치울게요.', '', '      - 준호']),
    cups: `<ellipse cx="975" cy="691" rx="25" ry="5" fill="#6b3f1f"/>` + specks(975, 691, 20, 3.4, 60, '#c8742c', { r: 1 }),
    'tamper-holder': label(1272, 517, 52, 12, 2.5, ['탬퍼 꽂는 곳']) + `<path d="M1258 566l3 6M1264 560l0 7M1271 565l-3 6" stroke="#eaf6fb" stroke-width="1.300" fill="none"/>`,
    beans: beans('1kg'), umbrella: shopUmbrella, mop: mopTag(['*바닥 청소용']) + `<path d="M1188 507l-6 14M1200 510l-3 16M1214 510l1 17M1226 507l7 13" stroke="#efe6cd" stroke-width="1" fill="none"/>`,
    sign: '',
  },
  b: {
    report: report(['뒷머리를 부딪힘', '싱크대 모서리에 피', '앞가슴 옷이 구겨짐']),
    menu: board(['오늘 날씨', '밤 11시부터', '비 온대요']),
    receipt: receipt([...HEAD, ['라떼 2'], ['10,000', 4.3, 8], ['-', 0, 7], ['갚을 돈', 4.8, 6], ['5천만 원', 5, 9], ['빌린 사람', 4.3, 6], ['이준호', 5, 8], ['-', 0, 7], ['또 오세요']]),
    memo: memo(['준호야, 네', '이름을 몰래', '썼다. 미안해.', '      - 도윤']),
    cups: cupNote, 'tamper-holder': washed, beans: beans('1kg'), umbrella: tag(38, 445, 46, 452, 34, 15, 3, ['*이준호'], { a: 'middle' }) + drops, mop: mopWet,
    sign: label(372, 551, 40, 16, -5, ['*주방 앞에', '세워 둘 것'], { fill: '#f3dc6a' }),
  },
  c: {
    report: report(['머리 위를 맞음', '크고 무거운 것', '머리카락에 원두 조각']),
    menu: board(['오늘', '쉬는 사람', '준호']),
    receipt: receipt([...HEAD, ['원두값 외상', 4.6, 7], ['24번', 5.2, 9], ['-', 0, 7], ['다음 달부터', 4.3, 6], ['원두는', 4.3, 6], ['다른 데서', 4.8, 9], ['-', 0, 7], ['한도윤', 4.3, 8], ['또 오세요']]),
    memo: memo(['원두 쏟았어요.', '내일 치울게요.', '', '      - 준호']),
    cups: cupNote, 'tamper-holder': washed, beans: beans('20kg') + stain(330, 668, 5, 3, 25), umbrella: shopUmbrella, mop: mopWet, sign: '',
  },
};
