// 카페를 뺀 사건들의 글자·흔적. 자리(closeups id)별로 나눠 적는다. 만드는 법은 scene-detail.mjs
// 글은 시나리오 JSON의 cards·clues와 어긋나지 않게 쓴다. everywhere는 사건과 상관없는 배경 글자.
import { card, INK, path, puddle, sheet, specks, stain, t, tag, weed, words } from './detail-kit.mjs';

const BLUE = '#2b3560';
const many = (list, f) => list.map(f).join('');

// ---------------------------------------------------------------- 호텔 로비
const hotel = (() => {
  // 열쇠 보관함: 칸막이마다 방 번호
  const rails = [[5, 224, 190.5, 366, 208], [4, 224, 230.5, 366, 239], [3, 224, 269, 366, 267.5], [2, 224, 308, 366, 299.5], [1, 224, 345, 366, 332]];
  const rooms = many(rails, ([floor, x0, y0, x1, y1]) => many([...Array(8).keys()], (i) => {
    const f = (i + 0.5) / 8;
    return t(+(x0 + (x1 - x0) * f).toFixed(1), +(y0 + (y1 - y0) * f + 1.6).toFixed(1), 4.6, `${floor}0${i + 1}`, { fill: '#f0dfb4', o: 0.85, w: 600 });
  }));
  const board = (lines) => card(256, 311, 72, 28, -3, lines, { fill: '#efe7d0' });
  const phone = (lines) => sheet([1064, 306], [1112, 320], [1064, 337], lines, { fill: '#efe7d0' }) + `<circle cx="1088" cy="314.500" r="1.700" fill="#a5352c" stroke="${INK}" stroke-width=".6"/>`; // 벽에 핀으로 꽂은 전화 메모
  const paper = (lines) => sheet([924, 650], [1003, 622], [998, 684], lines, { fill: '#eeeadd', shadow: false, stroke: null });
  const claim = (lines) => tag(1206, 333, 1196, 345, 31, 19, 3, lines, { fill: '#e8dcb8' });
  const names = (lines) => words([298, 373], [348, 370], [305, 390], lines, { ink: BLUE });
  const glove = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${path('M-6 10V-2Q-6 -10 -4 -10T-2 -3V-12Q-1 -14 0 -12V-3L1 -13Q2.500 -14 3 -12L3 -3L5 -10Q6.500 -11 7 -9L6 1Q10 -4 11 -2Q11 1 5 6V10Z', { fill: '#a03a32', sw: 1.2 })}${path('M-4 -9V-3M1 -11V-4M4.500 -8L4 -2M-4 3Q0 1 3 3', { stroke: '#d0776a', sw: 0.6 })}${path('M-2 -3V0M2 -3V0M5 0L3 4M-6 7H5M-4 7V10M-1 7V10M2 7V10M2 4L5 1M0 5L4 2', { stroke: '#4f1512', sw: 0.7 })}</g>`;
  return {
    everywhere: t(294, 158, 6.5, '객실 열쇠', { fill: '#ecd9a8', w: 600, rot: 3 }) + rooms
      + card(424, 352, 30, 11, -4, ['프런트'], { fill: '#d8bd76', a: 'middle' })
      + words([352, 367], [378, 367], [361, 377], ['조식 7시', '2층 식당'], { ink: BLUE }),
    variants: {
      a: {
        keys: board(['*열쇠 맡기는 곳', '나가실 때 열쇠를', '맡겨 주세요']),
        register: names(['204호 ~홍시우~ 방시우', '301호 채윤경', '305호 엄태섭']),
        luggage: tag(158, 520, 136, 536, 38, 22, -4, ['*305호', '경매 책자']) + `<g transform="translate(66 632) rotate(-14)">${path('M0 -2.500H52L56 0L50 1L54 3H0Z', { fill: '#5b3a20', sw: 1.200 })}${path('M62 -3L58 -1L63 1L59 3H112V-2.500Z', { fill: '#5b3a20', sw: 1.200 })}${path('M0 -3.500h-16q-9 0 -9 9h6q0 -3 4 -3h15Z', { fill: '#c9a24a', sw: 1.200 })}${t(-9, 0.8, 5, '홍', { w: 700 })}</g>` + stain(50, 632, 3, 1.800, -10),
        phone: phone(['*204호 방시우 님', '어머니 전화: 아버지가', '아들로 받아 주시니?']),
        coat: card(1168, 291, 32, 13, -4, ['*홍기표'], { fill: '#efe3c0', a: 'middle', shadow: false, sw: 0.7 }) + path('M1170 293l28 -2M1171 302l28 -2', { stroke: '#8a6a3a', sw: 0.5 }) + claim(['*204호 외투', '말리는 중']) + specks(1181, 268, 8, 5, 26, '#f4fbff', { r: 1.100 }) + specks(1171, 318, 7, 5, 24, '#f4fbff', { r: 1.100 }) + specks(1204, 316, 8, 5, 26, '#f4fbff', { r: 1 }) + many([[1160, 470], [1182, 482], [1207, 476]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.400" ry="2.400" fill="#d6edf6" fill-opacity=".9"/>`),
        newspaper: paper(['*항구 일보', '내일 포도주 경매', "홍기표: '나는 평생", "가족이 없소'"]),
      },
      b: {
        keys: board(['*주운 물건', '붉은 장갑 한 짝', '길 건너 저택 앞']) + glove(340, 318, 8, 0.62),
        register: names(['204호 방시우', '301호 채윤경', '305호 엄태섭']),
        luggage: tag(158, 520, 136, 536, 32, 16, -4, ['*305호']) + path('M200 524C202 504 207 494 212 478M204 502l9 -4M208 490l-8 -5', { stroke: '#17120f', sw: 3.600 }) + path('M200 524C202 504 207 494 212 478M204 502l9 -4M208 490l-8 -5', { stroke: '#b08a52', sw: 2 }) + many([[213, 494, 0], [198, 483, -50], [213, 477, 20]], ([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M0 0C-6 -5 -3 -11 1 -9C4 -14 10 -9 7 -5C11 0 5 4 0 0Z', { fill: '#5e8a3a', sw: 0.9 })}</g>`)
          + specks(120, 612, 34, 9, 90, '#e2c68d', { r: 1, o: 0.95 }) + specks(160, 603, 16, 5, 30, '#e2c68d', { r: 0.9 }) + `<g transform="translate(46 634) rotate(-12)">${path('M0 -1.500H42V1.500H0Z', { fill: '#a5713c', sw: 1 })}${path('M42 -4L64 -8V8L42 4Z', { fill: '#d9b765', sw: 1.100 })}${path('M48 -3L62 -5M48 0H63M48 3L62 5', { sw: 0.7 })}</g>`,
        phone: phone(['*저택에서 온 전화', '계단에 모래를 뿌려', '안 미끄럽답니다']),
        coat: claim(['*외투 보관', '305호']) + glove(1166, 392, -8, 1.050) + path('M1150 398L1182 401L1180 408L1150 405Z', { fill: '#2b3a55', sw: 1 }),
        newspaper: paper(['*항구 일보', '홍기표, 맡아 둔', '엄태섭의 포도밭을', '주차장으로 만든다']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 공연장 대기실
const encore = (() => {
  const P = '#cfc9b4';
  const letter = (lines) => sheet([187, 575], [232, 562], [200, 613], lines, { fill: P });
  const lid = (lines) => sheet([804, 363], [846, 365], [795, 385], lines, { fill: '#d8cba6', a: 'middle' });
  const note = (lines) => sheet([775, 200], [821, 203], [768, 246], lines, { fill: '#cdbb68' }) + path('M795 194l7 0-1 9-7-1Z', { fill: '#b9b4a4', sw: 0.7 });
  const music = (lines) => sheet([932, 289], [986, 290], [918, 358], lines, { fill: P, shadow: false, sw: 0.5 });
  const pinned = (lines) => sheet([1117, 230], [1159, 224], [1109, 313], lines, { fill: P, shadow: false });
  // 앞으로 당겨 연 서랍. inside는 안에 든 물건
  const drawer = (lines, inside) => path('M756 436H846L853 449H749Z', { fill: '#0f0a08', sw: 1.2 }) + inside + path('M749 449H853V470H749Z', { fill: '#5b382b', sw: 1.5 }) + path('M754 453H848V466H754Z', { stroke: '#2a1710', sw: 0.8 }) + `<circle cx="801" cy="459.500" r="4" fill="#8d7562" stroke="${INK}" stroke-width="1.200"/>` + card(759, 454, 32, 11, 0, lines, { fill: '#cdb98c', a: 'middle', sw: 0.7, shadow: false });
  const prop = tag(812, 706, 800, 711, 32, 13, 6, ['의상 소품'], { fill: '#bba878' });
  const choco = (x, y, nut) => path(`M${x - 3.4} ${y - 1.6}h6.8l.8 3.200h-8.400Z`, { fill: '#3a1d10', sw: 0.6 }) + (nut ? specks(x, y - 0.4, 2.6, 1, 6, '#e8c27a', { r: 0.55, o: 1 }) : path(`M${x - 2.200} ${y - 0.6}h4.400`, { stroke: '#8a5636', sw: 0.5 }));
  const report = (lines) => sheet([330, 640], [430, 640], [306, 684], ['*구급 기록', ...lines], { fill: P });
  const poster = (lines) => sheet([424, 170], [488, 170], [424, 262], lines, { fill: P });
  const cup = (x, y) => path(`M${x - 3.4} ${y - 1.6}h6.8l.8 3.200h-8.400Z`, { fill: '#cdbfa0', sw: 0.5 });
  const row = (y, f) => many([0, 1, 2, 3, 4, 5], (i) => f(784 + i * 8.9, y + i * 0.5, i));
  const box = path('M779 390L838 392L836 402.500L771 399.500Z', { fill: '#5a3426', sw: 0.6 });
  return {
    everywhere: card(1262, 108, 44, 17, 1, ['대기실'], { fill: '#8c7440', ink: '#171008', a: 'middle' }),
    variants: {
      a: {
        report: report(['입술과 목이 부음', '숨이 막혀 숨짐', '입가에 초콜릿']),
        poster: poster(['*꼭 읽어 주세요', '새 음반에 제 이름도', '넣는다고 약속', '하셨지요', '기다리겠습니다', '- 하루']),
        flowers: letter(['*손목은 좀 어떻소?', '1년째 빠른 곡은', '못 치니 걱정이오', '- 조율사']),
        rack: tag(203, 258, 206, 262, 34, 13, 5, ['류세진 외투'], { fill: '#bba878' }) + path('M203 379L229 381', { sw: 1.6 }) + `<g transform="translate(216 380) rotate(-78)">${path('M0 -2.600h15v5.200h-15Z', { fill: '#e8c33c', sw: 0.8 })}${path('M15 -1.700h4v3.400h-4Z', { fill: '#d86a2a', sw: 0.7 })}</g>`,
        chocolates: lid(['*윗줄 땅콩', '*아랫줄 우유', '- 유정']) + box + row(393, (x, y) => choco(x, y, false)) + row(399, (x, y, i) => (i === 2 || i === 3 ? cup(x - 2, y) : choco(x - 2, y, true))),
        drawer: drawer(['응급 주사'], path('M806 437.500h30l3 9.500h-36Z', { fill: '#d9d5c6', sw: 0.9 }) + path('M811 440h20l1.500 4.500h-23Z', { fill: '#2b2420', sw: 0.6 })),
        mirror: note(['*내일 인터뷰', '하루 이야기는', '끝까지 비밀', '간식에 땅콩 금지!']),
        scarf: prop,
        sheet: music(['*음반에 실은 곡', "'겨울 폭풍'", '아주 빠르게', '녹음: 올해 봄', '연주: 류세진']),
        passlist: pinned(['*쉬는 중', '선생님', '주무십니다', '깨우지', '마세요']),
      },
      b: {
        report: report(['목에 가는 줄 자국', '깊이 파임', '숨이 막혀 숨짐']),
        poster: poster(['*오늘 독주회', '피아노 류세진', '제자 임하루', '조율 노태식', '매니저 한유정']),
        flowers: letter(['*수아는 못 갑니다', '손이 안 펴져요', '수아 아빠는 오늘', '조율하러 가셨어요']),
        rack: tag(203, 258, 206, 262, 40, 20, 5, ['연주복 깃은', '꼭 접어 입기'], { fill: '#bba878' }) + path('M631 337Q643 325 661 332L679 343Q665 347 652 350Q642 344 631 337Z', { fill: '#262c30', sw: 1.300 }) + path('M634 336Q645 328 660 334L674 342', { stroke: '#7f8a86', sw: 0.8 }),
        chocolates: lid(['*수고하셨어요', '- 유정']) + box + row(393, (x, y) => choco(x, y, true)) + row(399, (x, y) => choco(x - 2, y, false)),
        drawer: drawer(['피로 회복제'], path('M806 437.500h30l3 9.500h-36Z', { fill: '#b8652c', sw: 0.9 }) + t(821, 444.500, 4.500, '새것', { fill: '#fff1d8', w: 700 })),
        mirror: note(['*유정 씨,', '은퇴합니다', '계약금은 내가', '돌려주겠소']),
        scarf: prop + many([[884, 662, 8], [889, 662, 8], [1010, 681, 62], [1013, 676, 62]], ([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(1.15)">${path('M0 -9Q1.500 0 0 10', { stroke: '#3f0b0a', sw: 1.7 })}${path('M1.500 -8Q3 0 1.500 9', { stroke: '#f0776a', sw: 0.6 })}</g>`) + specks(887, 663, 8, 8, 16, '#cfd6da', { r: 0.5 }) + specks(1011, 678, 8, 8, 16, '#cfd6da', { r: 0.5 }),
        sheet: music(['*3년 전 연습 일지', '노수아, 열세 살', '손이 부어도', '하루 10시간', "'쉬게 해 주세요'", '- 안 됨']),
        passlist: pinned(['*오늘 조율 기록', '피아노 줄', '가져옴  3', '갈아 끼움  2', '남음  0']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 지하철역
const subway = (() => {
  const kiosk = (lines) => sheet([414, 338], [446, 340], [419, 380], lines, { fill: '#f0d99f', shadow: false });
  const led = (lines) => sheet([366, 107], [557, 126], [366, 164], lines, { fill: '#2b333d', stroke: null, ink: '#ffdf9c', o: 1, shadow: false, pad: 0.03, max: 13 });
  const slip = (lines, o) => sheet([757, 672], [815, 681], [742, 707], lines, o);
  const id = (lines) => sheet([687, 668], [722, 676], [672, 693], lines, { fill: '#f1efe6', stroke: null, shadow: false });
  const plates = many([['1', 1105, 258.5, -1], ['2', 1175.5, 255.5, 2], ['7', 1106.5, 413, 5], ['6', 1045.5, 408.7, 5], ['8', 1174, 337, 6]], ([n, x, y, r]) => t(x, y + 1.5, 6, `0${n}`, { rot: r, w: 700 }));
  return {
    everywhere: plates + sheet([703, 243], [795, 233], [703, 258], ['나가는 곳  1  2'], { fill: '#3a3e44', stroke: null, shadow: false, ink: '#ffdf9c', a: 'middle' }) + card(418, 306, 40, 11, 2, ['교통카드 조회'], { fill: '#f0d99f', a: 'middle', shadow: false })
      + sheet([1044, 336], [1075, 341], [1044, 361], ['*보관함', '하루 2,000원'], { fill: '#e9e5d6' }),
    variants: {
      a: {
        locker: `<g transform="translate(1101 362)">${path('M-9 -14Q0 -20 9 -14L11 2Q7 12 0 12T-11 2Z', { fill: '#4a5a61', sw: 1.2 })}${path('M-7 -11Q0 -15 7 -11L6 -3Q0 0 -6 -3Z', { fill: '#a9d2dc', sw: 0.9 })}${path('M-4 4h8v7h-8Z', { fill: '#2a3236', sw: 0.8 })}${path('M-9 -10C-17 -8 -16 4 -10 5M9 -10C17 -8 16 4 10 5', { sw: 1.4 })}${path('M-5 -9L-2 -11M-5 -6L0 -10', { stroke: '#e6f4f5', sw: 0.6 })}${path('M7 -2L9 3M5 3L7 8M8 -8L9 -3M-3 6h6M-3 8.500h6M-8 0L-6 6', { sw: 0.6 })}</g>`
          + sheet([1086, 373], [1117, 373], [1086, 391], ['*서버실 비치용', '가스 나올 때 착용', '안 쓰면 숨 막힘'], { fill: '#f1efe6', shadow: false }) + path('M1121 388c-4-6 0-13 6-12s7 9 2 12-7-2-3-6', { stroke: '#d9792e', sw: 2.4 }) + tag(1125, 377, 1112, 351, 23, 9, -4, ['손수레용'], { fill: '#e7d489' }),
        kiosk: kiosk(['*잃어버린 카드', '서유리 님', '어제 신고함']),
        umbrella: tag(268, 446, 271, 452, 28, 17, 8, ['영업부', '남기태'], { fill: '#e7d489' }) + specks(292, 505, 7, 30, 34, '#d9d2c2', { r: 0.5, o: 0.6 }),
        bin: sheet([366, 400], [391, 409], [357, 428], ['*없앱니다', '결재:', '배성우'], { fill: '#e6dfcf' }) + sheet([327, 411], [354, 402], [336, 432], ['*알림', '전산 담당', '자리를'], { fill: '#efe9dc' }) + path('M333 419l9 1 7 -6 9 1M337 427l12 -4 10 0M368 406l9 5 11 0M364 417l12 0 9 5', { stroke: '#8a8375', sw: 0.5 }),
        board: led(['오늘  정상 운행', '날씨  맑음', '00:05  막차']),
        badge: id(['*배성우', '회계팀장']) + slip(['*서버실 출입 카드', '들어갈 때 찍기', '나올 때도 찍기'], { fill: '#dfe9ec', r: 4 }),
      },
      b: {
        locker: path('M1088 350Q1108 343 1131 350L1133 368H1086Z', { fill: '#39465a', sw: 1.2 }) + path('M1098 348L1108 356L1119 347M1108 356V367', { stroke: '#8593a8', sw: 1 }) + path('M1092 352L1090 366M1096 354L1095 366M1125 352L1127 366M1121 356L1122 366M1100 360L1104 366M1115 358L1112 366', { sw: 0.6 }) + path('M1088 374h12M1088 387h14M1090 389h14', { sw: 0.6 }) + path('M1086 370h46v21h-46Z', { fill: '#6b4428', sw: 1.3 }) + path('M1102 370v-4h14v4M1086 378h46', { sw: 1.2 }) + tag(1112, 371, 1105, 377, 25, 11, 3, ['배성우'], { fill: '#e7d489' }),
        kiosk: kiosk(['*정기권', '서유리 님', '사용 중', '이상 없음']),
        umbrella: tag(268, 446, 271, 452, 38, 18, 8, ['한들물산 1층', '함께 쓰는 우산'], { fill: '#e7d489' }) + puddle(322, 575, 26, 7) + many([[292, 500], [300, 524], [309, 548], [286, 480], [296, 512]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.300" ry="2.200" fill="#dff1fa" fill-opacity=".9"/>`) + path('M240 409l4 -2 1 4M246 405l3 3', { stroke: '#e6e2d6', sw: 1.1 }) + stain(243, 413, 2.2, 3, 10),
        bin: sheet([356, 407], [386, 415], [351, 426], ['*남기태', '이사'], { fill: '#e9e4d4' }) + sheet([329, 417], [359, 406], [336, 434], ['*남기태', '이사'], { fill: '#f4f0e2' }) + sheet([345, 416], [379, 419], [343, 434], ['*한들물산 이사', '남기태'], { fill: '#fbf8ee' }),
        board: led(['오늘  정상 운행', '비  밤 11시부터 내림', '00:05  막차']),
        badge: id(['*배성우', '이사']) + slip(['*새 사원증', '내일부터 쓰세요', '승진 축하합니다']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 미술관
const museum = (() => {
  const P = '#cdc7b2';
  const log = (lines) => sheet([163, 556], [262, 560], [140, 601], lines, { fill: P });
  const label = (lines) => sheet([590, 274], [655, 274], [590, 304], lines, { fill: '#b9b6a6' });
  const memo = (lines) => sheet([1154, 590], [1190, 597], [1147, 628], lines, { fill: P }) + path('M1168 586l5 1-1 8-5-1Z', { fill: '#8d897b', sw: 0.6 });
  const box = (lines) => sheet([873, 150], [899, 138], [873, 199], lines, { fill: '#b4bab4', shadow: false });
  const cuff = (s, z = 3.8) => t(762.5, 495.5, z, s, { rot: 27, w: 700, fill: '#7a2320' });
  const torch = (s) => `<g transform="translate(737 650.500) rotate(18)">${path('M0 0h24v7h-24Z', { fill: '#d6cf9a', sw: 0.7 })}${t(12, 5.4, 5, s, { w: 700 })}</g>`;
  const clip = (lines) => sheet([568, 689], [614, 680.5], [586, 708], lines, { fill: '#cfcab6', stroke: null, shadow: false });
  const report = (lines) => sheet([672, 700], [762, 700], [652, 741], ['*구급 기록', ...lines], { fill: P });
  const statue = memo(['*팔이 떨어짐', '손님이 부딪힘', '내일 붙일 예정']);
  const auto = box(['*계단 불', '밤에는', '저절로 꺼짐']);
  const chips = (x, y, n = 16) => specks(x, y, 17, 4, n * 3, '#f3f1ea', { r: 0.6, o: 0.95 });
  return {
    everywhere: card(932, 493, 40, 10, 0, ['관람 방향'], { fill: '#a9aba8', a: 'middle', sw: 0.9 }) + card(1286, 474, 40, 13, 0, ['성녀, 유화'], { fill: '#8f8f88' }),
    variants: {
      base: {
        report: report(['계단 위에서 굴러 떨어짐', '등에 파란 손자국']),
        logbook: log(['*오늘 온 손님 412명', '손전등 2번 문세라', '강도현, 큰 그림 상자', '들고 나감']),
        'painting-corner': label(['*푸른 저수지, 100년 전', '저수지에 흰 배 한 척']) + path('M735.500 285V312M723 272v11M743 270v10', { stroke: '#a9cdf2', sw: 1, o: 0.9 }) + `<ellipse cx="736" cy="321" rx="7" ry="2.200" fill="#23508f"/><ellipse cx="734" cy="320.300" rx="2.500" ry=".7" fill="#b9d8f5"/>`,
        glove: cuff('복원실'), sensor: box(['*계단 불', '손으로만', '끄고 켬']), 'statue-note': statue, flashlight: torch('2번'),
        clipboard: clip(['*그림 점검: 배가 없음', '강 선생에게 물어보기', '내일 모두에게 알리기']),
      },
      b: {
        report: report(['머리 위를 맞음', '상처에 하얀 가루', '계단에는 피 없음']),
        logbook: log(['*오늘 온 손님 412명', '손전등 2번', '문세라가 빌림']),
        'painting-corner': label(['*푸른 저수지', '한씨 집안에', '있던 그림']) + sheet([700, 316], [752, 316], [700, 329], ['벽 칠 덜 마름'], { fill: '#d9d3ae' }),
        glove: cuff('백인호') + specks(745, 511, 12, 7, 60, '#fbfaf4', { r: 0.55 }), sensor: auto,
        'statue-note': memo(['*떨어진 돌 팔', '바닥에 둠', '내일 붙일 예정'])
          + `<g transform="translate(1158 690) rotate(-9)">${path('M0 -7C18 -10 32 -7 46 -4L66 -5C74 -6 80 -2 78 2L68 5L47 6C30 9 14 10 0 8L-4 3L-1 0L-5 -3Z', { fill: '#cfcabd', sw: 1.300 })}${path('M66 -4l9 3M67 0l9 1', { sw: 0.7 })}</g>` + stain(1166, 688, 6, 3, -10) + chips(1150, 700, 24) + chips(1190, 703, 20),
        flashlight: torch('2번') + many([[772, 688], [822, 690], [872, 691], [925, 692], [980, 694], [1035, 696], [1090, 698]], ([x, y]) => chips(x, y)) + chips(735, 676, 12),
        clipboard: clip(['*빼앗긴 그림 돌려주기', '서명 문세라 / 관장 (  )', '관장 의견: 손님 끊김']),
      },
      c: {
        report: report(['이마를 맞음', '상처에 유리 조각', '계단에는 유리 없음']),
        logbook: log(['*손전등 적는 종이', '1번  경비 오만석', '2번  문세라 (돌려줌)']),
        'painting-corner': label(['*푸른 저수지', '액자 고치는 중']) + sheet([700, 316], [752, 316], [700, 329], ['칠 덜 마름'], { fill: '#d9d3ae' }),
        glove: cuff('복원실'), sensor: auto, 'statue-note': statue,
        flashlight: torch('1번') + stain(793, 664, 3.6, 5, -10) + path('M780 657l4 3-2 5 5 3', { sw: 1.3 }) + path('M744 662L763 668', { stroke: '#eef3f5', sw: 1.2, o: 0.8 }),
        clipboard: clip(['*지하 창고 점검', '이불, 냄비, 경비 모자', '누가 사는 듯. 내일 비움']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 빨래방
const laundry = (() => {
  const lcd = (lines) => sheet([198, 376], [226, 370], [201, 399], lines, { fill: '#cfe8f7', shadow: false, ink: '#12324a' });
  const pay = sheet([429, 311], [466, 310], [437, 343], ['*이용 요금', '세탁 5,000', '건조 3,000', '현금·카드'], { fill: '#d9eef8', shadow: false, ink: '#12324a' });
  const taped = (lines) => sheet([163, 411], [193, 404], [164, 434], lines, { fill: '#f5edc2' });
  const pin = (x, y) => `<circle cx="${x}" cy="${y}" r="1.500" fill="#b3362e" stroke="${INK}" stroke-width=".5"/>`;
  const small = sheet([361, 284], [383, 288], [361, 311], ['*피아노', '과외'], { shadow: false, a: 'middle' }) + pin(372, 288);
  // 건조기 안의 윗옷: 단추 자리 네 개 가운데 torn에 든 것은 실밥만 남았다
  const jacket = (fill, lines, torn) => path('M1143 324L1142 292L1136 299L1131 288Q1140 268 1155 261L1173 261Q1188 268 1195 287L1190 298L1185 291L1184 324Z', { fill }) + path('M1155 261L1164 271L1173 261M1164 271V324', { sw: 0.8 }) + path('M1147 286L1144 300M1150 300L1147 316M1153 311L1150 322M1178 284L1181 298M1179 303L1182 319M1174 313L1177 322M1137 285L1141 281M1190 285L1186 280M1158 316L1160 323', { sw: 0.55 })
    + many([0, 1, 2, 3], (i) => (torn.includes(i) ? path(`M1168 ${279 + i * 12}l2 -2M1168.500 ${280 + i * 12}l3 1.500M1168 ${280 + i * 12}l-.5 3`, { stroke: '#8a1f1f', sw: 0.6 }) + `<circle cx="1168" cy="${279.500 + i * 12}" r="1.100" fill="#2a211c"/>` : `<circle cx="1168" cy="${279.500 + i * 12}" r="2" fill="#4a5a66" stroke="${INK}" stroke-width=".6"/>`))
    + card(1143, 281, 18, 13, 0, lines, { fill: '#f6e9b8', a: 'middle', shadow: false, sw: 0.6 });
  return {
    everywhere: sheet([82, 197], [127, 204], [82, 286], ['*이용 안내', '세탁 5,000', '건조 3,000', '카드·현금', '24시간'], { fill: '#f2efe0', shadow: false }) + words([426, 279], [459, 279], [426, 296], ['결제기'], { a: 'middle', ink: '#12324a' })
      + words([62, 397], [99, 392], [62, 420], ['대기 중'], { a: 'middle', ink: '#12324a' }),
    variants: {
      a: {
        washer: lcd(['수건 코스', '18분 남음']) + taped(['*물안개 홀', '고은별']),
        dryer: jacket('#f3f1ea', ['물안개', '주방'], [1, 2]),
        kiosk: pay,
        basket: sheet([853, 497], [893, 490], [860, 519], ['*분점 낼 돈: 태겸, 문식', '내가 다 썼네. 없는', '셈 치게. - 문식'], { fill: '#e3cd96' })
          + many([[905, 509, -12], [911, 516, -4]], ([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M0 0h17v5.500h-17Z', { fill: '#c98a2b', sw: 0.8 })}${path('M0 0h5v5.500h-5Z', { fill: '#26282c', sw: 0.6 })}${path('M17 1.700h1.800v2h-1.800Z', { fill: '#d5d8da', sw: 0.5 })}${t(11, 4.200, 3.300, '건전지', { w: 700 })}</g>`),
        shoes: path('M288 684C299 691 318 693.500 340 690.500', { stroke: '#4c6b2c', sw: 1.800, o: 0.8 }) + specks(306, 689, 20, 3, 26, '#6f9440', { r: 1.100 }) + specks(338, 690, 12, 2.600, 16, '#89aa55', { r: 1 }) + specks(364, 664, 12, 3, 14, '#6f9440', { r: 0.9 }) + specks(320, 701, 34, 3.500, 26, '#a39c8c', { r: 0.8 }),
        board: sheet([326, 230], [360, 238], [326, 278], ['*가게 세놓음', '물안개 2호는', '계약금이 안', '들어와 취소'], { fill: '#f3ead2' }) + pin(343, 235) + sheet([328, 283], [356, 287], [328, 312], ['*저수지', '돌계단', '이끼 조심'], { fill: '#eef0e2', shadow: false }) + pin(342, 287) + small,
      },
      b: {
        washer: lcd(['*멈춤', '너무 무거움']) + taped(['*주머니를', '비우세요', '동전, 낚시 추'])
          + path('M207 494L229 498L226 520L205 515Z', { fill: '#7d7a4c', sw: 1.2 }) + path('M207 500L228 504', { sw: 0.8 }) + many([[211, 498], [217, 496], [222, 499], [215, 503]], ([x, y]) => path(`M${x} ${y - 5}q-3.500 5 -2.500 8q2.500 3 5 0q1 -3 -2.500 -8Z`, { fill: '#6b7378', sw: 0.8 })) + stain(214, 508, 5, 3.4, 20) + stain(224, 520, 3, 2, -10),
        dryer: jacket('#b9cdd0', ['물안개', '홀'], []),
        kiosk: pay,
        basket: path('M846 503L872 496L884 520L858 526Z', { fill: '#2f3d55', sw: 1.200 }) + path('M858 500l6 9 5 -12', { stroke: '#d9dde4', sw: 1.300 }) + path('M852 506L860 522M868 504L877 519M850 511L856 522M873 502L880 514', { sw: 0.55 }) + tag(872, 512, 868, 515, 27, 11, -6, ['조문식'], { fill: '#f4e7bd' })
          + sheet([897, 498], [940, 500], [897, 519], ['*내일 첫 기차', '한 명, 가는 표', '돌아오는 표 없음'], { fill: '#f7f1dd' }),
        shoes: tag(322, 662, 330, 668, 34, 17, 6, ['세탁 끝', '빨래방 주인']),
        board: sheet([326, 230], [360, 238], [326, 300], ['*문식이 보게', '내 집 판 돈', '올해 안에', '갚는다며!', '동욱'], { torn: true, fill: '#f3ead2' }) + pin(343, 236) + small,
      },
    },
  };
})();

// ---------------------------------------------------------------- 야간 열차
const train = (() => {
  const P = '#bfbba9'; const GOLD = '#c79a3c'; const VIOLET = '#6a2c91';
  const lcd = sheet([141, 250], [175, 250], [138, 281], ['*특실 3호', '잠기지 않음', '다음 역 대전'], { fill: '#a5e3b6', shadow: false, ink: '#0d3a22', sw: 0.6 });
  const slip = (lines, o = {}) => sheet([462, 481], [517, 485], [449, 524], lines, { fill: P, ...o });
  const envelope = (lines) => sheet([396, 512], [448, 518], [394, 540], lines, { fill: '#d9cba4', ink: '#2a1d10', shadow: false });
  const pill = (lines) => sheet([731, 411], [757, 405], [735, 432], lines, { fill: P, shadow: false, sw: 0.6 });
  const heart = pill(['*최명근', '심장약']);
  const cups = t(616, 413, 6, '은하', { fill: '#4a5a86', w: 700 }) + t(720, 404, 6, '은하', { fill: '#4a5a86', w: 700 });
  const button = (a, b) => t(819.2, 717.2, 3.300, a, { w: 700, fill: '#3a2406', rot: -6 }) + t(819.6, 721.4, 3.300, b, { w: 700, fill: '#3a2406', rot: -6 });
  const glass = t(583, 698, 5, '+2.5', { fill: '#dce9f2', rot: -12, o: 0.6 });
  const hang = (lines, o = {}) => path('M165 432C160 440 158 446 158 452', { sw: 1.600 }) + sheet([136, 452], [181, 452], [136, 452 + (o.h ?? 18)], lines, { fill: '#e2dcc4', a: 'middle', ...o });
  const door = hang(['*특실 3호']);
  // 커튼을 묶는 금색 끈과 술
  const rope = (x, y, d) => path(`M${x - 17 * d} ${y - 3}C${x - 8 * d} ${y + 8} ${x + 6 * d} ${y + 8} ${x + 15 * d} ${y - 4}`, { stroke: INK, sw: 5.500 }) + path(`M${x - 17 * d} ${y - 3}C${x - 8 * d} ${y + 8} ${x + 6 * d} ${y + 8} ${x + 15 * d} ${y - 4}`, { stroke: GOLD, sw: 3.600 })
    + path(`M${x} ${y + 6}l-4 16h8Z`, { fill: GOLD, sw: 1 }) + path(`M${x - 1.500} ${y + 12}v9M${x + 1.500} ${y + 12}v9`, { sw: 0.6 });
  const right = rope(876, 298, 1);
  // 벽의 비상 망치 자리
  const holder = (full) => card(905, 172, 46, 66, 0, [], { fill: '#8f2a22' }) + t(928, 184, 8, '비상 망치', { fill: '#f7efdc', w: 700 }) + t(928, 233, 5, '유리창을 깰 때만', { fill: '#f7efdc' })
    + (full ? path('M925.500 199h5v24h-5Z', { fill: '#a87a3c', sw: 1.100 }) + path('M927.500 202V221M929 206V217', { sw: 0.4 }) + path('M914 191h28l3 4-3 4h-28Z', { fill: '#a9adac', sw: 1.200 }) + path('M916 197H939M918 195.500H935', { sw: 0.4 })
      : `<path d="M925.500 199v24h5v-24h11.500l3 -4l-3 -4h-28v8Z" fill="#4a1512" stroke="#e9c9b8" stroke-width=".9" stroke-dasharray="2.500 2"/>` + path('M919 211h6M931 211h6', { stroke: '#c9ced1', sw: 1.600 }));
  const seat = (lines) => sheet([942, 578], [980, 587], [932, 594], lines, { fill: P });
  const ticket = seat(['*부산 가는 표', '최명근']);
  const report = (lines) => sheet([508, 716], [598, 716], [490, 750], ['*의사 손님이 쓴 글', ...lines], { fill: P });
  return {
    everywhere: words([568, 239], [659, 239], [568, 256], ['대전'], { a: 'middle', ink: '#26303a', max: 13 }) + tag(398, 66, 402, 72, 32, 13, 6, ['최명근'], { fill: '#a58f5f' }) + lcd + rope(470, 298, -1),
    variants: {
      base: {
        report: report(['얼굴에 눌린 자국', '입안에 파란 실', '숨이 막혀 숨짐']),
        doortag: door, cups, curtain: right, hammer: holder(true), seat: ticket,
        note: slip(['*대신 감옥에', '가면 회사 반을', '준다며? 명수']) + envelope(['*답장', '그런 약속', '한 적 없다']),
        pills: pill(['*비타민', '하루 한 알']), cufflink: button('최명', '수'),
        glasses: glass + path('M606 676l4 8 -3 5M610 684l7 1M610 684l5 -6', { stroke: '#f2f6f8', sw: 0.8 }) + path('M596 684c6 -5 9 3 15 -1M590 690c5 -2 5 4 11 1', { stroke: '#5f86e0', sw: 1.300 }),
      },
      b: {
        doortag: hang(['*아침까지', '깨우지 마세요', '최명근'], { h: 32, ink: VIOLET }), cups, hammer: holder(true), seat: seat(['*내일 부산에서', '새 난로 판매 시작']), pills: heart,
        report: report(['목에 끈 자국', '금색 실이 묻음', '숨이 막혀 숨짐']), glasses: glass, cufflink: button('최명', '수'),
        curtain: `<circle cx="893" cy="291" r="3.500" fill="${GOLD}" stroke="${INK}" stroke-width="1"/>` + path('M893 295c-2 5 2 7 -1 12M894 295c3 4 1 6 4 10', { stroke: GOLD, sw: 1.300 }),
        note: slip(['*10번 중 3번 불', '그래도 팝니까?', '유다인'], { ink: VIOLET }) + ''
          + path('M388 527C420 534 450 540 482 545M436 497C430 515 425 535 420 557', { stroke: INK, sw: 4.200 }) + path('M388 527C420 534 450 540 482 545M436 497C430 515 425 535 420 557', { stroke: GOLD, sw: 2.600 }) + path('M428 535c-10 -8 -14 2 0 1c12 -8 14 3 0 1l-6 12M428 537l8 11', { stroke: GOLD, sw: 2 }) + tag(405, 531, 384, 508, 36, 14, 8, ['*난로 시험'], { fill: '#efe3c0', a: 'middle' }),
      },
      c: {
        doortag: door, cups, curtain: right, hammer: holder(false), pills: heart,
        report: report(['모자 속에 깊은 상처', '쇠로 된 것에', '세게 맞음']),
        seat: seat(['*모자는 가방에', '넣었습니다. 유다인']),
        note: slip(['*공장 사고로', '박태진 씨 숨져', '명근산업']) + envelope(['*최명근 귀하', '박태진 동생 드림']) + `<circle cx="437" cy="505" r="5" fill="#8f2a22" stroke="${INK}" stroke-width="1"/>` + path('M434 505q3 -3 6 0M435 507h4', { stroke: '#d98a7a', sw: 0.7 }),
        cufflink: button('은하', '23호') + path('M838 719c5 -5 8 3 12 -2M838 721c6 1 6 6 11 5', { stroke: '#5571c4', sw: 1 }),
        glasses: glass + path('M606 676l4 8 -3 5M610 684l7 1M610 684l5 -6', { stroke: '#f2f6f8', sw: 0.8 }),
      },
    },
  };
})();

// ---------------------------------------------------------------- 헌책방
const bookshop = (() => {
  const P = '#cfc6a8';
  const page = (lines) => words([279, 471], [346, 478], [264, 492], lines, { ink: BLUE });
  const call = (lines) => sheet([318, 446], [378, 443], [310, 471], lines, { fill: P });
  const title = sheet([1092, 492], [1163, 490], [1090, 512], ['1920년대 초판 시집'], { fill: '#d8c27c', a: 'middle' });
  const verse = (lines) => sheet([1050, 461], [1100, 457], [1030, 483], lines, { fill: '#e6dcb9', sw: 0.6, shadow: false });
  const wall = (lines) => sheet([1033, 263], [1066, 264], [1032, 312], lines, { fill: P, shadow: false, a: 'middle' });
  const rungs = [[636, 625], [688, 604], [737, 583], [776, 566], [821, 548], [859, 534]];
  const dust = (list) => many(list, ([x, y]) => `<g transform="translate(${x} ${y}) rotate(23)">${specks(0, 0, 25, 2.2, 34, '#d6cdb9', { r: 0.8, o: 0.8 })}</g>`);
  // 사다리 기둥에 남은 노란 분필 가루 (손 모양)
  const chalkHand = (x, y) => `<g transform="translate(${x} ${y}) rotate(-26)">${specks(0, 0, 17, 5, 46, '#f2d43c', { r: 0.8, o: 0.7 })}${many([[-10, 1], [-4, -1], [2, -1], [8, 0]], ([dx, dy]) => `<ellipse cx="${dx}" cy="${dy}" rx="2.100" ry="4.600" fill="#f2d43c" fill-opacity=".72"/>`)}</g>`;
  // 책방 이름이 적힌 찻잔 두 개. empty면 다 마신 잔
  const cups = (empty) => (empty ? many([[400, 435], [434, 420.500]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="2.800" fill="#d3cbb8" stroke="${INK}" stroke-width=".6"/><ellipse cx="${x}" cy="${y + 1.200}" rx="6" ry="1.100" fill="#7a4a26"/>`) : '') + t(399, 446, 5, '책방', { fill: '#5a4030', w: 700 }) + t(433, 431, 5, '책방', { fill: '#5a4030', w: 700 });
  const clock = card(653, 179, 38, 12, 3, ['건전지 없음'], { fill: P, a: 'middle' });
  const spine = (x, y, rot, s, z = 5) => card(x, y, s.length * z * 0.86, z * 1.700, rot, [s], { fill: '#e6dcb9', a: 'middle', sw: 0.6, shadow: false });
  return {
    everywhere: '',
    variants: {
      a: {
        ledger: page(['3월, 복순 할머니', '헌책 한 상자 5,000원', '어제, 문기준', '시집 값 8천만 원']),
        phone: call(['*소리에게 답할 것', '할머니 수술비는 딱하나', '책은 못 돌려준다']) + path('M349 395.500l2 3-1.500 2.500 2.500 3', { stroke: '#cfc9ba', sw: 0.6 }) + stain(352, 405, 3, 1.300, 14, '#8c1f1b', 0.6),
        cup: cups(true),
        clock,
        ladder: dust(rungs) + card(605, 634, 34, 9, -22, ['맨 위 칸 전용'], { fill: P, a: 'middle', sw: 0.6 }),
        books: spine(820, 647, 9, '아래 칸 7', 6) + spine(894, 611, 8, '아래 칸 3') + spine(776, 505, 5, '아래 칸 5', 4.5),
        notice: wall(['*여는 시간', '10:00', '- 20:00', '책 삽니다']),
        case: sheet([1087, 477], [1129, 464.5], [1089, 491], ['첫 손주 돌날에', '복순'], { fill: '#cfcab4', stroke: null, shadow: false, ink: BLUE }) + title,
      },
      b: {
        ledger: page(['*맨 위 칸 지도책', '내일 아침 찾아감', '처음 온 손님', '끝번호 2417']) + sheet([349, 488], [404, 474], [359, 511], ['*가람에게', '건물은 내가 죽으면 네', '것이다. 지금은 안 판다', '빚은 네가 갚아라'], { fill: '#e2d9bb' }),
        phone: call(['*가람 2417', '기준 5520', '소리 8036']),
        cup: cups(true),
        clock,
        ladder: dust(rungs.slice(0, 3)) + many(rungs.slice(3), ([x, y]) => `<g transform="translate(${x} ${y}) rotate(23)">${path('M-22 -1.500H20', { stroke: '#fff3cf', sw: 2.400, o: 0.9 })}${path('M-16 1.500H4M9 1.300H17', { stroke: '#ffe9a8', sw: 1, o: 0.8 })}</g>`),
        books: spine(820, 647, 9, '맨 위 칸 2', 6) + spine(894, 611, 8, '맨 위 칸 4') + path('M744 664l-18 5-4 9 14 6 18-3 9-8-8-8Z', { fill: '#a99a72', sw: 1.200 }) + path('M731 672l12 3M745 668l7 6', { stroke: '#f3dc92', sw: 1.500 })
          + `<g transform="translate(781 690)">${path('M-19 0v17a19 6 0 0 0 38 0v-17Z', { fill: '#a5642c', sw: 1.200 })}<ellipse rx="19" ry="6" fill="#ecd68e" stroke="${INK}" stroke-width="1.200"/>${path('M-10 0q8 4 18 -1', { stroke: '#b99a48', sw: 1.200 })}${card(-16, 8, 32, 11, 0, ['마룻바닥 왁스'], { fill: '#efe3c0', a: 'middle', sw: 0.6, shadow: false })}</g>`,
        notice: wall(['*없는 책', '지도책,', '작년에', '모두 팔림']),
        case: title + sheet([1040, 520], [1090, 527], [1040, 534], ['문기준 씨 예약'], { fill: P, a: 'middle' }) + `<g transform="translate(1130 536)">${path('M-4 0v-4a4 4 0 0 1 8 0v4', { sw: 1.6, stroke: '#d9c37c' })}${path('M-6 0h12v9h-12Z', { fill: '#b8923d', sw: 1 })}<circle cy="4" r="1.300" fill="${INK}"/></g>`,
      },
      c: {
        ledger: page(['*8시, 장부 쓰기', '5시, 미옥 씨', '앞치마 받음']) + stain(315, 490, 5.500, 2.800, 8, '#7d8a3a', 0.7) + stain(316, 490, 2.500, 1.300, 10, '#5d6a28', 0.6)
          + sheet([349, 488], [404, 474], [359, 511], ['전단 속 아이를 찾았소', '내일 본인에게 말하겠소', '그 전에 먼저 말해 주오', '- 노재만'], { fill: '#e2d9bb' }),
        phone: call(['*사장님! 장부 넘길 때', '손가락에 침 묻히지', '마세요! - 은별']),
        cup: cups(false),
        clock,
        ladder: card(605, 634, 34, 9, -22, ['맨 위 칸 전용'], { fill: P, a: 'middle', sw: 0.6 }) + chalkHand(806, 592) + chalkHand(706, 577),
        books: sheet([752, 650], [818, 657], [726, 686], ['*구급 기록', '입술과 손끝이 파랗다', '떨어져 다친 곳 없음'], { fill: '#e6dfca' })
          + sheet([902, 556], [962, 564], [872, 592], ['*아이를 찾습니다', '한봄, 세 살, 2006년', '시장에서 잃어버림', '목에 별 모양 점'], { fill: '#d8c48e' }) + spine(820, 505, 5, '여행', 4.500),
        notice: wall(['*점원 은별', '목에 있는', '별 점 때문에', '은별이래요']),
        case: verse(['옛 여행기', '팔지 않음']) + path('M1094 524l14 -3M1114 520l14 -3M1134 516l14 -2M1154 513l14 -2', { stroke: '#f2d43c', sw: 2.200 }) + sheet([1108, 496], [1158, 493], [1107, 511], ['*미옥 수선집', '방석 고침'], { fill: P, a: 'middle' }),
      },
    },
  };
})();

// ---------------------------------------------------------------- 옥상 온실
const greenhouse = (() => {
  // 물건의 상태(마름·젖음, 빈 자리, 뒤바뀐 자리)로 푸는 사건 (WU-20)
  const P = '#cfc7ad';
  const RED = '#a3322a';
  const lcd = (lines) => sheet([180, 255.5], [208.5, 258.5], [181, 286.5], lines, { fill: '#a9ecc6', shadow: false, ink: '#0d3a22', sw: 0.8 });
  const plaque = sheet([376, 486], [440, 489], [376, 514], ['*푸른 새벽', '새로 만든 난초'], { fill: '#a89a68', a: 'middle' });
  const sale = (lines) => tag(441, 417, 446, 424, 36, 17, 7, lines, { fill: P });
  // 물뿌리개 옆면의 유리 눈금. level은 0~1
  const gauge = (level) => `<rect x="543" y="630" width="6" height="42" rx="2.500" fill="#26343b" stroke="${INK}" stroke-width="1.100"/>`
    + (level ? `<rect x="544" y="${671 - 40 * level}" width="4" height="${40 * level}" rx="1.500" fill="#8ec3dc" fill-opacity=".9"/>` : '')
    + many([[10, 634], [5, 652], [0, 670]], ([n, y]) => path(`M549 ${y}h3.500`, { stroke: '#d4dcdf', sw: 0.7 }) + t(554, y + 1.8, 5, String(n), { fill: '#d4dcdf', a: 'start' }));
  // 바닥에 흥건한 물
  const wet = (d) => path(d, { fill: '#7fa6bd', stroke: '#cfe4ee', sw: 0.9, o: 0.3 });
  const glint = (d) => path(d, { stroke: '#eef8fc', sw: 1.6, o: 0.6 });
  const page = (lines) => words([1168, 423], [1202, 431], [1112, 437], ['*연구', '*노트'], { a: 'middle', max: 7 }) + words([1206, 434], [1256, 444.5], [1156, 453], lines, { pad: 0.02 });
  // 선반 판 앞에 달린 번호표
  const label = (n, x, y) => `<g transform="translate(${x} ${y}) rotate(12)">${path('M0 -3V0', { sw: 0.7 })}<rect x="-5" y="0" width="10" height="8.500" rx="1" fill="#d9c79b" stroke="${INK}" stroke-width=".8"/>${t(0, 6.5, 6.4, String(n), { w: 700 })}</g>`;
  const labels = many([[1, 742, 247], [2, 799, 259], [3, 712, 309], [4, 785, 324], [5, 686, 370], [6, 758, 386], [7, 664, 436], [8, 748, 456], [9, 637, 512], [10, 697, 527]], ([n, x, y]) => label(n, x, y));
  // 흙에 꽂는 물 표시 막대
  const probe = (x, y, wet, rot = 8) => `<g transform="translate(${x} ${y}) rotate(${rot})">${path('M0 0V13', { stroke: '#cfd3cf', sw: 1.4 })}<rect x="-7" y="-9" width="14" height="9" rx="1.500" fill="${wet ? '#5f9fc4' : '#c79a4e'}" stroke="${INK}" stroke-width=".8"/>${t(0, -2.5, 5.4, wet ? '젖음' : '마름', { w: 700 })}</g>`;
  const dry = many([[741, 214, 6], [712, 281, 10], [690, 341, 10], [770, 356, 14], [667, 400, 10], [642, 464, 14]], ([x, y, r]) => probe(x, y, false, r));
  const potName = (x, y, rot, text, size = 7) => t(x, y, size, text, { rot, w: 700, fill: '#f0dfc4', o: 0.92 });
  const discard = (x, y, rot) => card(x, y, 17, 9.5, rot, ['버림'], { fill: '#c9b9a0', ink: RED, a: 'middle', w: 700, shadow: false, sw: 0.7, max: 7 });
  const drops = (list) => many(list, ([x, y]) => `<path d="M${x} ${y - 2.6}Q${x + 2.1} ${y + 0.6} ${x} ${y + 1.7}Q${x - 2.1} ${y + 0.6} ${x} ${y - 2.6}Z" fill="#cfeaf6" stroke="#36586a" stroke-width=".4"/>`);
  // 손잡이가 빨간 원예 가위
  const shears = (dirt = '') => `<g transform="translate(1287 466) rotate(9)"><ellipse cx="-2" cy="4" rx="32" ry="5" fill="${INK}" fill-opacity=".28"/>`
    + path('M2 -1L-27 -6.500Q-31 -7 -30 -4.500L1 3Z', { fill: '#a9b1b3', sw: 1.1 }) + path('M2 1L-25 3.500Q-29 5 -26 6.500L3 4Z', { fill: '#8f989b', sw: 1.1 })
    + path('M1 0C12 -9 22 -9 32 -6', { sw: 6.4 }) + path('M1 0C12 -9 22 -9 32 -6', { stroke: '#96402f', sw: 4.4 }) + path('M1 2C12 8 22 9 31 7', { sw: 6.4 }) + path('M1 2C12 8 22 9 31 7', { stroke: '#96402f', sw: 4.4 })
    + `<circle cx="2" cy="1.300" r="2.200" fill="#5d6668" stroke="${INK}" stroke-width=".8"/>${t(20, 9.6, 4.2, '다온', { fill: '#f3e6d2', w: 700, rot: 4 })}${dirt}</g>`;
  const warn = tag(1006, 612, 1000, 588, 50, 25, 5, ['고장 난 등', '켜지 마세요', '- 관리실'], { fill: '#d6c477' });
  const deskPot = (text) => potName(1123, 398, 0, text, 8);
  const boxLabel = (lines) => card(1201, 619.5, 50, 16, 1.5, lines, { fill: '#a39470', a: 'middle', shadow: false, sw: 0.8 });
  // 상자 속 모종판: 칸마다 끊긴 뿌리만 남음
  const tray = path('M1201 611L1209 588L1259 588L1265 611Z', { fill: '#3b3029', sw: 1.2 })
    + many([0, 1, 2], (r) => many([0, 1, 2, 3], (c) => {
      const y = 592.5 + r * 7;
      const x = 1215 - r * 2.2 + c * (12.6 + r * 1.3);
      return `<ellipse cx="${x}" cy="${y}" rx="4.800" ry="2.500" fill="#17100b" stroke="#6b5642" stroke-width=".7"/>`
        + path(['M-3 .4q1 -2 2.500 -1.200t2 -1.600M.5 1q1.500 -1.500 3 -.6', 'M-2.500 1q2 -3 4 -2.600M-.5 .8l1.500 -3.400M1 1q2 .4 2.800 -.8', 'M-3.200 -.4q3 1.600 5.500 -.2t1.500 -1.600M-1 .2l-.8 -2.800'][(c * 2 + r) % 3], { stroke: '#dccfae', sw: 0.75 }).replace('<path', `<path transform="translate(${x} ${y})"`);
    }))
    + path('M1207 607l5 -2.500 2 2.500ZM1252 604l6 1 -3 2ZM1235 599l4 -2 1.500 2.500Z', { fill: '#5d8a4a', sw: 0.4 });
  const empties = many([[1218, 603, 7], [1236, 600, 8], [1254, 604, 6.5]], ([x, y, r]) => path(`M${x - r} ${y - 5}L${x - r * 0.7} ${y + 7}H${x + r * 0.7}L${x + r} ${y - 5}Z`, { fill: '#77503a', sw: 0.9 }) + `<ellipse cx="${x}" cy="${y - 5}" rx="${r}" ry="2.200" fill="#2a1c14" stroke="${INK}" stroke-width=".8"/>`)
    + path('M1208 612q5 -5 9 -1M1243 612q4 -6 10 -3', { stroke: '#8b7a45', sw: 1.4 });
  // 관리실 공구(집게)와 거미줄, 안내 쪽지는 두 변형에 똑같이 있다
  const pliers = `<g transform="translate(218 408) rotate(4)">${path('M0 -9V0', { sw: 0.8 })}${path('M-2 14C-8 22 -7 32 -5 38M2 14C8 22 7 32 5 38', { sw: 5 })}${path('M-2 14C-8 22 -7 32 -5 38M2 14C8 22 7 32 5 38', { stroke: '#4d6b86', sw: 3.2 })}${path('M-4 12L-2.500 0L0 5L2.500 0L4 12L0 17Z', { fill: '#99a2a5', sw: 1 })}</g>` + path('M201 400L217 428M201 412L216 410M201 428L217 404M201 440L214 416M205 407Q205 413 204 420T204 433M209 409Q208 413 208 418T207 427M213 408Q212 412 212 416T211 421', { stroke: '#e3eaec', sw: 0.45, o: 0.75 });
  return {
    everywhere: t(212, 252, 5.2, '온실 제어', { rot: 6, w: 700 }) + t(185, 364.5, 3.8, '전등', { w: 700, rot: 2 }) + t(203, 365, 3.8, '환기', { w: 700, rot: 2 }) + tag(1300, 402, 1303, 420, 27, 11, 3, ['올리브'], { fill: '#b3a679' }) + labels,
    variants: {
      a: {
        panel: lcd(['*마지막 알림', '전기가 새어', '모두 꺼졌음']) + card(150, 392, 52, 24, 1, ['불이 모두 꺼지면', '스위치를 손으로', '다시 올리세요'], { fill: P }) + pliers + tag(218, 446, 208, 450, 30, 11, 3, ['관리실 공구']),
        orchid: plaque + tag(441, 417, 446, 424, 50, 26, 7, ['하나뿐이면', '10억에 사겠소', '- 구본석'], { fill: P }),
        can: wet('M452 700C470 684 520 694 560 696S640 676 690 664S800 640 832 660S790 690 742 696S690 728 612 736S440 730 452 700Z') + glint('M480 712q30 8 70 6M640 706q34 -4 62 -14M716 672q36 -10 70 -6') + gauge(0),
        shelf: dry + potName(806, 575, 10, '2', 10),
        cord: wet('M826 664C846 646 868 640 862 614S884 580 912 586S930 612 958 640S1034 660 1026 688S950 722 896 718S806 694 826 664Z') + glint('M846 676q24 -12 52 -12M968 700q28 -4 42 -16M880 600q14 -7 28 -4') + warn
          + path('M888 698C905 694 922 690 940 681', { sw: 6.4 }) + path('M888 698C905 694 922 690 940 681', { stroke: '#8f5c34', sw: 4.4 }) + path('M890 696.500C906 692.500 922 688.500 938 680M890 699.500C907 696 924 691.500 941 683', { stroke: '#d9a878', sw: 0.7 })
          + path('M891 692l-6 -4 1 6 -7 0 6 5ZM937 677l8 -5 -2 6 6 2 -7 4Z', { fill: '#1d1a19', sw: 0.8 }) + path('M908 689l3 -6M918 686l5 -5M926 689l6 4', { stroke: '#b87a48', sw: 0.9 }),
        pot: deskPot('작업대') + probe(1138, 368, false),
        notebook: page(['푸른 새벽', '12포기로 늘었다', '내일 아침', '손님 12명'])
          + shears(path('M-24 -5l-4 -4M-17 -3l-2 -5M-11 -2l3 -5M-20 3l-3 4M-8 2l-1 5', { stroke: '#c98a50', sw: 0.8 }) + path('M-15 1l5 -2 1 3 -5 1ZM-27 8l5 -1 0 3 -5 0Z', { fill: '#191616', sw: 0.5 })),
        box: tray + boxLabel(['*푸른 새벽 모종 12', '내일 드릴 것']),
      },
      b: {
        panel: lcd(['*온실 상태', '모두 정상', '습도 80%']) + card(150, 392, 52, 24, 1, ['불이 모두 꺼지면', '스위치를 손으로', '다시 올리세요'], { fill: P }) + pliers + tag(218, 446, 208, 450, 30, 11, 3, ['관리실 공구']),
        orchid: plaque + sale(['*예약', '구본석']),
        can: gauge(0.9),
        shelf: dry + many([[733, 228, 8], [702, 293, 12], [781, 300, 8], [679, 346, 6], [752, 366, 10], [655, 415, 12], [631, 484, 10], [663, 494, -14]], ([x, y, r]) => discard(x, y, r)) + potName(804, 573, 10, '작업대', 7.5) + stain(812, 553, 7, 3.6, 12, '#651512', 0.85) + stain(823, 562, 2.6, 5, 8, '#651512', 0.85),
        cord: warn + many(['M889 637C889 624 925 611 963 611S1036 627 1036 642S1005 663 962 662S893 652 889 637Z', 'M891 625C893 612 925 608 955 609S1012 622 1012 635S985 650 955 651S905 646 893 632', 'M757 752C785 722 830 705 880 697S942 684 949 664', 'M985 540C982 575 970 600 945 619'], (d) => `<path d="${d}" fill="none" stroke="#cfc9b8" stroke-opacity=".42" stroke-width="2.600" stroke-linecap="round"/>`) + path('M890 640L926 640M892 626L918 650M903 616L906 660M892 634Q900 633 904 626M893 645Q901 643 905 636T918 640M905 650Q909 646 915 646', { stroke: '#e3eaec', sw: 0.5, o: 0.7 }),
        pot: potName(1124, 399, 0, '2', 11) + probe(1138, 368, true) + drops([[1093, 352], [1080, 366], [1110, 340], [1158, 344], [1146, 390], [1172, 356], [1104, 392]])
          + path('M1122 356C1120 338 1124 322 1131 312', { stroke: '#4f7a3a', sw: 2.4 }) + path('M1131 313C1125 306 1128 297 1135 294C1141 299 1140 309 1131 313Z', { fill: '#b9788a', sw: 1 }) + path('M1131 313C1130 306 1132 300 1135 294', { stroke: '#8f4658', sw: 0.8 })
          + `<g transform="translate(1116 405) rotate(3)">${path('M0 0H10L8 3L11 5L7 8H0Z', { fill: '#c9b9a0', sw: 0.7 })}${t(4, 6.2, 5.6, '버', { fill: RED, w: 700 })}</g>` + path('M1127 406h7M1128 412h6', { stroke: '#e6d6bd', sw: 0.8, o: 0.7 }),
        notebook: page(['난초만 키운다', '다온이 키운 선반', '내일 모두 버린다']) + shears(),
        box: empties + boxLabel(['*관리실에서 빌림', '내일까지 비워 주세요']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 우체국
const post = (() => {
  const label = (lines) => sheet([1197, 611], [1256, 588], [1197, 641], lines, { fill: '#f4efdf', shadow: false });
  const book = (lines) => sheet([970, 535], [1038, 540], [978, 567], lines);
  const envelope = (lines) => sheet([484, 279], [540, 282], [484, 320], lines, { fill: '#ead9ab' });
  const screen = (lines) => sheet([360, 296], [385, 294], [365, 318], lines, { fill: '#cfe3ea', shadow: false, a: 'middle' });
  const form = (lines) => sheet([208, 438], [266, 441], [193, 466], lines);
  const report = (lines) => sheet([1000, 575], [1070, 581], [1014, 612], lines, { fill: '#f6f1df' });
  const news = (lines) => sheet([234, 214], [271, 219], [234, 262], lines, { fill: '#efe9da', shadow: false, sw: 0.8 });
  const flyer = (lines) => sheet([234, 266], [271, 268], [234, 309], lines, { fill: '#f3dfae', shadow: false, sw: 0.8 });
  const hole = path('M1122 588L1140 581L1156 589L1172 588L1177 609L1165 620L1166 631L1143 627L1125 616L1128 602Z', { fill: '#1d1510' });
  return {
    everywhere: sheet([107, 285], [148, 291], [107, 379], ['*우편 요금', '엽서 400', '편지 430', '소포 4,000부터'], { fill: '#f3eee0', shadow: false }) + sheet([141, 519], [166, 505], [141, 531], ['수거 17:00'], { fill: '#efe9da', shadow: false, sw: 0.6 }),
    variants: {
      a: {
        parcel: label(['*깨진 카메라', '고쳐 주세요', '보낸 사람 임정호']) + hole
          + `<g transform="translate(1149 606) rotate(6)">${path('M-18 -11H-7L-4 -15H8L11 -11H18V12H-14L-18 7Z', { fill: '#555d63', sw: 1.200 })}${path('M-18 -5H18', { stroke: '#8f999f', sw: 1 })}${path('M-17 -1V7M-15 -1V9M-13 0V10M13 1V10M15 -1V10M-5 -13H7', { sw: 0.6 })}<circle cx="2" cy="2" r="8" fill="#20262b" stroke="${INK}" stroke-width="1.100"/><circle cx="2" cy="2" r="5.500" fill="#7fa3b1"/>${path('M-2 -2L3 2L0 6M3 2L7 -1M3 2L7 5', { stroke: '#f0fafc', sw: 0.7 })}</g>` + stain(1134, 613, 3, 2, 20),
        stamp: book(['*오늘 접수', '첫 소포', '보낸 사람 임정호']),
        boxes: envelope(['*노동 상담소', '권도윤 님께', '10년 일한 퇴직금은', '말로 한 약속이라도', '받을 수 있습니다']),
        ticket: screen(['*고장', '어제부터']),
        desk: form(['퇴직금은 줄 수 없네.', '말로만 한 약속이니', '그만 이야기하세. - 정호']),
        postbox: sheet([140, 482], [171, 465], [140, 501], ['*생일 축하해!'], { fill: '#f2e6c4' }) + sheet([145, 474], [173, 459], [145, 485], ['바다에서'], { fill: '#cfe0e4', shadow: false }),
        board: news(['*직원 구함', '다음 달부터', '임정호 사진관']) + flyer(['*새벽 항구', '사진전', '다음 주 시작', '사진 마진철']),
        report: report(['*배달 일지', '사진관 임정호 씨', '머리를 세게 맞음', '쏟아진 상자는 솜뿐', '쇠 카메라가 없어짐']),
      },
      b: {
        parcel: label(['*책 한 권', '받는 곳: 신문사', '사진부']) + hole + sheet([1127, 592], [1168, 594], [1131, 616], ['*새벽 항구', '원본 필름', '임정호 사진관'], { fill: '#d9b36c' }) + path('M1129 622C1137 618 1142 625 1149 621l2 -3M1156 624c4 -4 8 -1 11 -5', { stroke: '#efe3c4', sw: 1.600 }) + path('M1151 618l2.500 -2M1152 619.500l3 0M1156 624l-3 1.500M1156 624l-2.500 -2', { stroke: '#efe3c4', sw: 0.7 }),
        stamp: book(['*오늘 접수', '첫 소포 09:00', '내용: 책 한 권']),
        boxes: envelope(['*임정호 사진관께', '그 사진을 볼 때마다', '너무 괴롭습니다', '부디 없애 주세요', '- 사진 속 엄마가']),
        ticket: screen(['업무 시작', '09:00']),
        desk: form(['자네에게는 미안하네.', '사진 속 가족의 부탁대로', '필름은 내일 태우겠네.', '- 정호']),
        postbox: sheet([140, 482], [171, 465], [140, 501], ['*할머니께'], { fill: '#f2e6c4' }) + path('M160 484c-3 -4 2 -6 2 -2c3 -3 5 1 1 3c3 2 0 5 -2 2c-2 3 -5 0 -1 -3Z', { fill: '#d9736a', sw: 0.5 }),
        board: news(['*사진 대상 받은', '*새벽 항구', '찍은 사람 마진철', '바다 사고로 가족을', '잃고 우는 사람들']) + flyer(['*새벽 항구 사진전', '다음 주 시작', '원본 필름으로', '크게 뽑아 겁니다']),
        report: report(['*배달 일지', '임정호 씨, 뒷머리 다침', '선반 모서리에 피', '쏟아진 상자에는', '피가 없음']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 동네 편의점
const store = (() => {
  const memo = (lines, right = [1195, 541.5]) => words([1099, 529], right, [1067.5, 575], lines);
  const poster = (lines) => words([826, 380], [887, 388], [828, 463], lines, { a: 'middle' });
  const notice = (lines) => words([219, 226], [262.5, 222.5], [221.5, 288], lines);
  const second = (lines) => words([251, 287], [289, 285.5], [251, 328], lines);
  const news = (lines) => sheet([247, 292], [298, 290], [247, 346], lines, { fill: '#e9e4d4' });
  // 창가 탁자에 펼쳐 놓은 공책 두 쪽 (탁자 면을 따라 눕힌다)
  const book = (left, right) => path('M404 375L428 387.500L457 379L485 372.500L484 370L457 376L428 385Z', { fill: '#b9ae92', sw: 1 }) + sheet([404, 373], [433, 364.5], [428, 385.5], left, { fill: '#f4efdf', shadow: false }) + sheet([433, 364.5], [461, 358], [457, 377], right, { fill: '#f4efdf', shadow: false }) + path('M433 364.500L457 377', { sw: 1.2 });
  const umbrella = tag(199, 464, 184, 474, 31, 13, 7, ['*나현우']);
  const glove = `<g transform="translate(752 471) matrix(1.25 -.2 -.45 .95 0 0)">${path('M-11 17V-1Q-16 -9 -13 -11Q-10 -12 -7 -5L-7 -16Q-6 -19 -3.500 -16L-3 -7L-2 -19Q.5 -22 2 -19L2 -7L4 -17Q6.500 -20 8 -16L7 -5L10 -12Q12.500 -14 13 -10L11 17Z', { fill: '#f0b84a', sw: 1.4 })}${path('M-11 11H11M-9 14V17M-4 14V17M1 14V17M6 14V17M-6 -4H-3M3 -5H6', { stroke: '#7a3410', sw: 0.7 })}${t(0, 3, 7.500, '바다', { w: 700 })}${t(0, 10.500, 7.500, '생선', { w: 700 })}</g>`;
  return {
    everywhere: words([600, 521], [700, 535], [600, 545], ['얼음 5kg 3,500원'], { a: 'middle' }) + sheet([1238, 664], [1300, 679], [1238, 679], ['주인을 찾습니다'], { a: 'middle', fill: '#f4efdf', shadow: false, sw: 0.7 })
      + t(849, 560, 6, '복권', { fill: '#f4efdf', w: 700, rot: 7 }) + words([20, 407], [100, 393], [20, 427], ['어서 오세요'], { a: 'middle' }) + words([229, 548], [296, 541], [229, 566], ['물병·캔'], { a: 'middle' }) + words([307, 552], [358, 546], [307, 568], ['종이·쓰레기'], { a: 'middle' }),
    variants: {
      a: {
        counter: memo(['*야간 근무자에게', '경수 씨 부탁. 상도 씨가 물으면', '이번 주엔 복권 안 샀다고 해 달래요', '우유는 채워 놨어요']),
        lost: tag(1262, 590, 1226, 600, 44, 17, 9, ['털장갑 한 짝', '어제 낮에 주움']),
        lottery: poster(['*이번 주 1등', '3  8  15', '22  31  40', '우리 가게에서', '나왔어요!']),
        freezer: stain(733, 482, 8, 4.500, 12) + stain(764, 486, 5, 3, -10) + path('M722 462l5 6 -3 5 7 5 -2 7M727 468l6 -3', { stroke: '#2a4654', sw: 1.1 }) + glove + specks(757, 455, 14, 7, 20, '#f4fbff', { r: 0.8 }),
        table: book(['*우리 복권', '경수, 상도', '당첨되면 반씩'], ['10년째 이 번호', '3  8  15', '22  31  40']),
        bins: sheet([318, 584], [361, 577], [329, 613], ['*영수증 밤 10시', '생수 3병', '얼음 5kg'], { fill: '#f7f4ea' }) + path('M345 581l4 5 9 1M350 586l-2 6 16 -2M334 611l5 -4 12 1 5 -4', { stroke: '#8a8375', sw: 0.5 }),
        board: notice(['*월세 안내', '다음 달부터', '5만 원 올림', '- 나경수']) + second(['*고양이를', '찾습니다', '노란 줄무늬']),
        umbrella,
      },
      b: {
        counter: memo(['*야간 근무자에게', '우유는 채워 놨어요', '얼음은 아침에 와요'], [1158, 536.5]) + sheet([1170, 541], [1206, 546], [1153, 589], ['*영수증', '밤 11시', '물티슈', '목장갑', '적립 0417'], { fill: '#fbfaf5' }),
        lost: sheet([1270, 583], [1324, 591], [1258, 630], ['*나경수', '3층 난간 고치면', '200만 원. 비싸다', '모른 척하자'], { fill: '#f0e8cf' }),
        lottery: poster(['*이번 주 1등', '5  9  14', '27  33  41', '다음 주를', '노려 보세요']),
        freezer: sheet([600, 548], [676, 559], [600, 586], ['*매주 얼음 주문', '박상도 생선 가게', '10봉지'], { fill: '#f3e7bd' }),
        table: book(['*브레이크 고장', '타지 마시오'], ['', '']) + path('M434 365l5 1 1 4 6 0 1 4 6 0 3 4', { stroke: '#8a8375', sw: 1 }) + many([[455, 364, 60], [466, 365, 75], [463, 371, 50]], ([x, y, r]) => `<g transform="translate(${x} ${y}) scale(1 .62) rotate(${r}) scale(.8)"><ellipse rx="4.600" ry="6.400" fill="#1d1a18" fill-opacity=".78"/>${path('M-3 -3Q0 -6 3 -3M-3.500 0Q0 -3 3.500 0M-3 3Q0 0 3 3', { stroke: '#f4efdf', sw: 0.6 })}</g>`),
        bins: path('M338 462C346 472 354 482 346 490S324 494 326 483S342 478 336 493S321 500 319 517', { sw: 4.2 }) + path('M338 462C346 472 354 482 346 490S324 494 326 483S342 478 336 493S321 500 319 517', { stroke: '#4b5157', sw: 2 }) + path('M316 514.500L322.500 515.500L322 520L315.500 519Z', { fill: '#17120f', sw: 0.8 }) + path('M316.800 519.200L317.200 525M319 519.500L319.300 525.300M321 519.700L321.400 525.500', { stroke: '#d5dade', sw: 1.1 }) + path('M315.500 525.200L323 526', { sw: 0.7 }) + `<g transform="translate(341 463) rotate(24)">${path('M-6 -5h12v10h-12Z', { fill: '#3a3f44', sw: 1.2 })}${path('M5 -4C16 -6 27 -4 38 2Q41 5 37 6C27 4 16 4 5 4Z', { fill: '#b9bec2', sw: 1.2 })}${t(20, 2.600, 5, '브레이크', { w: 700 })}</g>`,
        board: notice(['*나경수 님께', '3층 난간이', '흔들려요. 3월,', '벌써 세 번째!', '미란 0417']) + news(['*4월 이웃 돕기', '3층 난간이 떨어져', '아이가 다시 걷기', '어렵습니다', '병원비를 모아요']),
        umbrella,
      },
    },
  };
})();

// ---------------------------------------------------------------- 새벽 빵집
const bakery = (() => {
  const first = (lines) => words([874, 117], [928, 109], [874, 192], lines);
  const second = (lines) => words([942, 131], [1001, 126], [938, 222], lines);
  const third = (lines) => words([1017, 106], [1083, 99], [1015, 194], lines);
  const duty = first(['*이번 주 청소', '월 태준', '화 하람', '수 태준', '목 하람']);
  // 계산대 옆에 꽂힌 장부: 앞표지 하나와 책등 넷
  const ledgers = (front, spines) => sheet([1207, 442], [1243, 449], [1206, 455], [front], { a: 'middle', fill: '#f0e6cc', shadow: false, sw: 0.7 })
    + many(spines.map((n, i) => [n, [1280, 1294.5, 1307, 1318.5][i], [464, 459, 452, 446][i]]), ([n, x, y]) => card(x - 3.6, y - 8, 7.6, 13, 4, [n], { a: 'middle', fill: '#f3ead2', shadow: false, sw: 0.7, w: 700, pad: 0 }));
  const cash = many([[1150, 577, -26, '#8fb08a'], [1172, 566, -26, '#d9a96c'], [1193, 555, -26, '#8fa9bf'], [1214, 545, -26, '#8fb08a']], ([x, y, r, fill]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M-10 -4H9L11 3H-8Z', { fill, sw: 0.9 })}${path('M-4 -1.500H4', { sw: 0.6 })}</g>`);
  const names = many([['경애', 1162, 232], ['태준', 1218, 232], ['하람', 1276, 233]], ([n, x, y]) => t(x, y, 9, n, { fill: '#7b3b2c', w: 700, rot: 2 }));
  // 앞치마 아래로 늘어진 파란 줄무늬 끈. 한 벌에 둘씩이다
  const ribbon = (x, y, h, cut) => path(`M${x - 2.5} ${y}H${x + 2.5}V${y + h}${cut ? `L${x} ${y + h - 3}` : ''}L${x - 2.5} ${y + h}Z`, { fill: '#e9eef2', sw: 0.9 }) + path(`M${x - 2.5} ${y + 6}H${x + 2.5}M${x - 2.5} ${y + 12}H${x + 2.5}M${x - 2.5} ${y + 18}H${x + 2.5}M${x - 2.5} ${y + 24}H${x + 2.5}`, { stroke: '#33557e', sw: 2 });
  const strings = (last) => many([[1150, 372], [1176, 373], [1205, 379], [1230, 381]], ([x, y]) => ribbon(x, y, 27)) + last;
  return {
    everywhere: many([[300, 190, '단팥빵'], [369, 190, '식빵'], [439, 188, '밤빵'], [300, 267, '크림빵'], [376, 265, '모카빵'], [441, 261, '호밀빵'], [376, 338, '소금빵'], [443, 332, '옥수수']], ([x, y, n]) => t(x, y, 5.2, n, { w: 600 }))
      + words([20, 646], [88, 648], [20, 676], ['밀가루', '20kg'], { a: 'middle', ink: '#5d4a35' }) + words([126, 650], [206, 648], [128, 684], ['밀가루', '20kg'], { a: 'middle', ink: '#5d4a35' }) + words([236, 606], [304, 598], [240, 634], ['밀가루', '20kg'], { a: 'middle', ink: '#5d4a35' })
      + names + t(1082, 384, 8, '0', { fill: '#bfe3b4', w: 700, rot: -12 }) + words([256, 306], [334, 320], [256, 330], ['뜨거움 주의'], { a: 'middle', ink: '#e7d6b2' }),
    variants: {
      a: {
        oven: `<g transform="translate(118 404) rotate(-7)">${path('M-34 8L-30 -12L28 -14L26 -6L32 -2L25 3L29 8L16 12L8 8L-4 13L-14 9L-24 13Z', { fill: '#8a5a3c', sw: 1.400 })}${path('M26 -6L32 -2L25 3L29 8L16 12L8 8L-4 13L-14 9L-24 13L-34 8', { stroke: '#120d0a', sw: 4 })}</g>` + card(92, 395, 48, 12, -7, ['외상 장부 3'], { fill: '#efe3c6', a: 'middle', shadow: false, sw: 0.6 }) + specks(110, 424, 46, 8, 26, '#1b1613', { r: 1.1 }),
        sacks: sheet([270, 655], [316, 648], [275, 690], ['*배달 쪽지', '세 포대 놓고 가요', '지난달 값도', '부탁드려요. 강민수'], { fill: '#f6efd9' }),
        table: many([[640, 373, 1, 10], [660, 366, 1.3, 75], [684, 371, 1.1, 140], [652, 381, 1, 200], [676, 382, 1, 320], [668, 356, 0.9, 30], [702, 380, 0.6, 90], [622, 381, 0.6, 250], [694, 361, 0.6, 15]], ([x, y, k, a]) => `<g transform="translate(${x} ${y}) scale(${k} ${k * 0.68}) rotate(${a})">${path('M-15 2L-12 -7L-6 -6L-2 -11L5 -8L11 -9L15 -1L11 4L13 9L4 8L-2 12L-8 7L-13 8Z', { fill: '#fbf3dc', sw: 1 })}${path('M-7 -1l1 1M-1 -5l1.500 .5M4 1l1 1M-3 5l1.500 0M8 -3l.5 1', { stroke: '#a98e5b', sw: 1.300 })}</g>`) + specks(664, 372, 62, 17, 40, '#fff9e8', { r: 1.400 }) + specks(660, 372, 30, 9, 16, '#b39b6c', { r: 0.7 }),
        box: path('M800 498L842 490L862 515L818 526Z', { stroke: '#3a1c0e', sw: 2 }) + path('M800 498L842 490L862 515L818 526Z', { stroke: '#f2dfb6', sw: 0.7 }) + many([[812, 493, 806, 486], [833, 489, 836, 481], [854, 502, 863, 497], [842, 521, 848, 529], [808, 512, 799, 516]], ([x0, y0, x1, y1]) => path(`M${x0} ${y0}L${x1} ${y1}`, { stroke: '#2c1a10', sw: 2.2 }) + path(`M${x0} ${y0}L${x1} ${y1}`, { stroke: '#e9cf97', sw: 1.2 })) + sheet([752, 604], [800, 627], [752, 636], ['*빵값 냄', '태준'], { fill: '#f6efd9' }),
        counter: ledgers('외상 장부 1', ['2', '4', '5', '6']) + cash,
        board: duty + second(['*상장', '빵 대회 1등', '밤빵', '만든 사람', '봉태준']) + third(['*도경애 님께', '새 요리책에', "'도경애가 만든", "밤빵'으로 싣겠습니다", '공책은 내일 아침', '받으러 갑니다', '한솔 출판사']),
      },
      b: {
        oven: specks(112, 415, 42, 12, 20, '#4a433d', { r: 1 }),
        sacks: path('M137 588C148 595 163 595 173 586L172 593C163 601 148 601 138 595Z', { fill: '#e9eef2', sw: 1.200 }) + path('M143 592L143 598M150 594L150 600M157 594.500L157 600M164 592L165 598', { stroke: '#33557e', sw: 2.200 }) + path('M160 597L176 632L183 629L168 594Z', { fill: '#e9eef2', sw: 1.100 }) + path('M164 605L171 602M168 614L175 611M172 623L179 620', { stroke: '#33557e', sw: 2.200 }) + path('M152 598L140 626L146 629L157 599Z', { fill: '#e9eef2', sw: 1.100 }) + path('M149 606L155 608M145 615L151 617', { stroke: '#33557e', sw: 2.200 })
          + path('M118 700L196 692L205 738', { stroke: '#8b8474', sw: 1.800 }) + path('M118 700L124 746', { stroke: '#8b8474', sw: 1.400 }) + path('M124 707L190 700M188 698L197 730', { stroke: '#fffdf4', sw: 1.600 }) + path('M200 700L209 697M202 708L211 704M204 717L213 713M206 727L215 723', { stroke: '#6d675b', sw: 0.9 }),
        table: sheet([610, 372], [668, 360], [642, 397], ['*태준 씨', '월요일에 우리 가게로', '면접 보러 오세요', '해솔 빵집'], { fill: '#f6efd9' }),
        box: sheet([752, 604], [800, 627], [752, 636], ['*예약 낮 12시', '할머니 생신'], { fill: '#f6efd9' }),
        counter: ledgers('외상 장부 1', ['2', '3', '4', '5']) + cash,
        board: duty + second(['*하람이에게', '네가 크면', '이 빵집은', '네 거야', '이모가']) + third(['*도경애 님께', '빵집과 요리 공책을', '함께 사겠습니다', '공책이 없으면', '계약은 없습니다', '계약일 내일', '큰솥 제과']),
        aprons: strings(`<path data-flat="1" d="M1288 388H1298V408H1288Z" fill="#efe3c8"/>` + ribbon(1263, 384, 25) + ribbon(1292, 385, 7, true)),
      },
    },
  };
})();

// ---------------------------------------------------------------- 동물병원
const clinic = (() => {
  const upper = (lines) => words([1031, 475], [1107, 462], [1069, 497], lines, { pad: 0.02 });
  const lower = (lines) => words([1091, 505], [1168, 488], [1139, 533], lines, { pad: 0.02 });
  const paw = (x, y, s, rot, fill, flat = 0.6) => `<g transform="translate(${x} ${y}) scale(${s} ${+(s * flat).toFixed(2)}) rotate(${rot})"><path d="M-5 4C-6 0 -3 -2 0 -2S6 0 5 4C4 7 2 5 0 5S-4 7 -5 4ZM-7.500 -3a2 2.600 0 1 0 .1 0ZM-3 -6.500a2 2.700 0 1 0 .1 0ZM2.900 -6.500a2 2.700 0 1 0 .1 0ZM7.400 -3a2 2.600 0 1 0 .1 0Z" fill="${fill}" stroke="${fill}" stroke-width=".5"/></g>`;
  const hairs = (x, y, n, w, h) => many([...Array(n).keys()], (i) => { const a = (i * 37) % w, b = (i * 23) % h; return path(`M${x + a} ${y + b}q${3 + (i % 3)} ${i % 2 ? -4 : 3} ${7 + (i % 4)} ${i % 2 ? 1 : -1}`, { stroke: '#b07c28', sw: 0.6 }); });
  const boardA = (lines) => words([863, 199], [903, 198], [863, 254], lines);
  const boardB = (lines) => words([919, 225], [955, 225], [919, 275], lines);
  const boardC = (lines) => words([975, 198], [1001, 199], [974, 227], lines);
  const cageTag = (lines) => sheet([484, 381], [537, 370], [484, 424], lines, { fill: '#f6efd9' });
  const film = (x0, x1, body, lines) => `<path d="M${x0} 217H${x1}V270H${x0}Z" fill="#33393b" stroke="${INK}" stroke-width="1.200"/>` + body + many(lines.map((s, i) => [s, i]), ([s, i]) => t((x0 + x1) / 2, 261 + i * 7, 6.2, s, { fill: '#eef4f4', w: 600 }));
  const bone = '#d9e4e6';
  const label = (x, y, w, h, lines) => card(x, y, w, h, 0, lines, { a: 'middle', fill: '#f8f5ea', shadow: false, sw: 0.6, pad: 0.02 });
  const leash = (x, y, n) => card(x, y, 23, 12, 2, [n], { a: 'middle', fill: '#f3ead2', sw: 0.8, pad: 0.02 });
  const basketTag = (lines) => tag(266, 492, 226, 522, 56, 36, 3, lines, { fill: '#f3ead2' });
  return {
    everywhere: leash(129, 322, '콩이') + leash(147, 346, '초코') + leash(170, 312, '두부') + leash(108, 346, '보리')
      + card(700, 347, 52, 20, 0, ['*나비', '밥 하루 두 번'], { fill: '#f6efd9' }) + card(590, 226, 32, 13, 0, ['빈 칸'], { a: 'middle', fill: '#f6efd9' }) + card(716, 226, 32, 13, 0, ['빈 칸'], { a: 'middle', fill: '#f6efd9' })
      + sheet([244, 652], [312, 674], [246, 687], ['*빌려 드립니다', '쓰고 나면', '닦아 주세요'], { fill: '#f6efd9', shadow: false })
      + film(417, 455, path('M424 228C434 224 444 232 436 240C430 246 440 250 448 246', { stroke: bone, sw: 2.4 }), ['나비 꼬리'])
      + label(1277, 213, 29, 13, ['과자']) + t(1134, 246, 6, '사료', { w: 600 }) + t(1135, 302, 6.5, '사료', { w: 600 }) + t(1167, 303, 6, '모래', { w: 600 }) + words([871, 273], [889, 273], [871, 291], ['일요일', '쉽니다'], { a: 'middle' }),
    variants: {
      a: {
        counter: upper(['*보리 진료 기록', '1월, 3월 목에 상처', '5월 목과 앞발']) + lower(['짧은 줄에 묶어 둔 탓', '주인 말: 묶어 놔야', '말을 듣죠'])
          + many([[1137, 480]], ([x, y]) => paw(x, y, 0.8, -10, '#3c4f80', 0.75)) + paw(1196, 511, 1.1, -10, '#3c4f80', 0.75)
          + path('M1201 582C1208 590 1230 591 1238 582L1238 586C1230 594 1208 594 1201 587Z', { fill: '#6b4a2b', sw: 0.8 }) + specks(1219, 594, 24, 4, 26, '#6b4a2b', { r: 1.3 }),
        cage: cageTag(['*보리', '앞발 붕대', '걷지 않게', '해 주세요']) + many([[604, 478], [580, 489], [556, 484], [532, 497], [508, 495], [484, 510], [460, 510], [436, 525], [412, 527], [390, 541]], ([x, y]) => paw(x, y, 1.15, -62, '#6b4a2b')),
        basket: path('M150 489C165 476 182 492 196 480S222 470 232 482L229 489C219 479 208 488 198 488S168 484 155 496Z', { fill: '#fbfaf4', sw: 1.300 }) + path('M163 485L166 490M178 485L180 490M193 482L195 488M208 477L209 484M222 476L221 483', { stroke: '#a9a79c', sw: 0.9 }) + stain(186, 486, 3.500, 1.800, 8, '#9c3a2c', 0.6) + hairs(166, 498, 12, 62, 12)
          + basketTag(['*담요 세탁', '어젯밤 집에서', '해 옴. 다솜']),
        hooks: path('M127 284C131 298 131 312 125 325', { stroke: '#efe2c8', sw: 3.600 }) + stain(128.5, 300, 1.800, 5, 0, '#8c1f1b', 0.95) + stain(127.500, 314, 1.700, 3.500, 8, '#8c1f1b', 0.9) + path('M119 359C117 366 122 372 119 380', { stroke: INK, sw: 4.500 }) + path('M119 359C117 366 122 372 119 380', { stroke: '#a88a58', sw: 2.600 }) + path('M115 380a4.500 4.500 0 1 0 8 0a4.500 4.500 0 1 0 -8 0Z', { fill: '#a88a58', sw: 1.100 }),
        xray: film(466, 509, path('M478 224L486 238L480 253', { stroke: bone, sw: 4 }) + path('M494 224L500 238L495 253', { stroke: bone, sw: 4 }) + path('M474 222H498', { stroke: bone, sw: 3 }), ['콩이 뒷다리', '이상 없음']),
        shelf: label(1208, 227, 15, 16, ['소독약']) + label(1230, 216, 16, 21, ['눈약']) + label(1249, 228, 11, 12, ['귀약']),
        board: boardA(['*쉼터 도우미', '버려진 개를', '돌봐 주세요', '토요일 오전', '유다솜']) + boardB(['*짖는 버릇', '고치기 모임', '일요일 공원', '하나 훈련소']) + boardC(['*강아지', '사고팔 때', '꼭 확인']),
      },
      b: {
        counter: upper(['*보리 맡김', '5월 12일', '구본희']) + lower(['*보리 데려감', '밤 8시', '구본희'])
          + path('M1116 482L1136 478L1146 487L1126 491.500Z', { sw: 0.7, o: 0.7 }) + `<ellipse cx="1131" cy="484.500" rx="9" ry="4.600" fill="#c0392b" fill-opacity=".25" stroke="#c0392b" stroke-width="1.300" transform="rotate(-10 1131 484.500)"/>` + t(1131, 486.5, 5, '본희', { fill: '#b02c20', w: 700, rot: -10 })
          + path('M1180 515L1203 509.500L1214 517L1191 523Z', { sw: 0.8, o: 0.8 }) + t(1191, 510, 5, '도장', { rot: -13, o: 0.7 }),
        cage: cageTag(['*보리', '내일 수술', '아무것도', '먹이지 마세요']) + `<g transform="translate(622 419) rotate(-12)">${path('M-13 -3C-17 -8 -9 -12 -6 -6L6 -5L8 -2L5 1L8 4L-6 5C-8 12 -17 8 -13 3C-17 1 -17 -2 -13 -3Z', { fill: '#c98f4c', sw: 1.300 })}</g>` + specks(618, 417, 11, 5, 34, '#ffffff', { r: 1.1, o: 0.95 }) + specks(622, 426, 20, 4, 24, '#ffffff', { r: 0.9, o: 0.95 }),
        carrier: sheet([398, 701], [458, 694], [413, 735], ['*금은방 예약표', '파란 돌 반지', '값 알아보기', '5월 8일', '손님 구찬희'], { fill: '#f6efd9' }) + hairs(350, 672, 12, 34, 20),
        basket: basketTag(['*담요 세탁', '금요일']),
        xray: film(466, 509, path('M472 226Q488 219 504 226M472 232Q488 225 504 232', { stroke: bone, sw: 1.800, o: 0.6 }) + `<circle cx="487" cy="244" r="5.500" fill="none" stroke="#ffffff" stroke-width="2.200"/>` + path('M483 238L487 233L491 238L487 241Z', { fill: '#ffffff', stroke: '#33393b', sw: 0.6 }), ['보리 배 속']),
        shelf: label(1208, 227, 15, 16, ['소독약']) + label(1229, 214, 18, 24, ['잠', '오는 약']) + label(1249, 228, 11, 12, ['눈약']) + path('M1235 205V196H1246V205Z', { fill: '#eef1ee', sw: 1 }) + `<ellipse cx="1240.500" cy="196" rx="5.800" ry="2.200" fill="#4b5353" stroke="${INK}" stroke-width="1"/>` + path('M1222 247V252Q1229 255 1236 252V247Z', { fill: '#dfe3e0', sw: 1 }) + `<ellipse cx="1229" cy="247" rx="7" ry="2.300" fill="#f4f5f1" stroke="${INK}" stroke-width="1"/>` + specks(1248, 246, 10, 2.500, 20, '#ffffff', { r: 1, o: 0.95 }),
        board: boardA(['*반지를 찾습니다', '파란 돌 반지', '어머니 유품', '5월 9일 없어짐', '구본희']) + boardB(['*내일 수술', '보리', '오전 10시', '배 속 물건', '꺼내기']) + boardC(['*짖는 버릇', '고치기', '모임']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 사진관
const studio = (() => {
  // 사진 속 사람: 발끝이 (x, y)
  const face = (hair, style) => path('M-5 -31C-5.500 -38 5.500 -38 5 -31C5 -26 2.500 -23.500 0 -23.500S-5 -26 -5 -31Z', { fill: '#e6c3a0', sw: 0.8 }) + path(style === 'bob' ? 'M-5 -25C-8 -40 8 -40 5 -25L4 -31C2 -34 -1 -35 -4 -32Z' : 'M-5.200 -30C-6.500 -39 6.500 -39 5.200 -30L4 -33C1 -34.500 -2 -34.500 -4 -33Z', { fill: hair, sw: 0.7 }) + path('M-3 -31.200h1.600M1.400 -31.200h1.600M-2.200 -29.800v.5M2.200 -29.800v.5M0 -29.500L-.5 -27.800H.4M-1.500 -26.400q1.500 1 3 0', { sw: 0.5 });
  const man = (x, y, s, top, { hair = '#2b211b', low = '#4b5058', style = '', extra = '' } = {}) => `<g transform="translate(${x} ${y}) scale(${s})">${path('M-3.600 0L-4 -12H4L3.600 0H.8L0 -9L-.8 0Z', { fill: low, sw: 0.7 })}${path('M-1.800 -24V-22C-5 -21.500 -6.500 -20 -7 -17L-7.500 -9L-5.300 -8.700L-4.600 -11H4.600L5.300 -8.700L7.500 -9L7 -17C6.500 -20 5 -21.500 1.800 -22V-24Z', { fill: top, sw: 0.8 })}${path('M-4.700 -17L-4.600 -11M4.700 -17L4.600 -11M-1.800 -22L0 -19.500L1.800 -22', { sw: 0.5 })}${face(hair, style)}${extra}</g>`;
  // 가슴까지 나온 사진
  const bust = (x, y, s, top, { hair = '#2b211b', style = '', extra = '' } = {}) => `<g transform="translate(${x} ${y}) scale(${s})">${path('M-2 -25V-21.500C-6 -20.500 -9 -19 -10 -15L-11 -6H11L10 -15C9 -19 6 -20.500 2 -21.500V-25Z', { fill: top, sw: 0.7 })}${path('M-2 -21.500L0 -18L2 -21.500M-7 -13L-6.500 -6M7 -13L6.500 -6', { sw: 0.5 })}${face(hair, style)}${extra}</g>`;
  const scarf = path('M-4.500 -23.500Q0 -20.500 4.500 -23.500L5.500 -19.500Q0 -16.500 -5.500 -19.500ZM1 -18.500L5 -19L5.500 -9.500L2 -9Z', { fill: '#b8322a', sw: 0.7 }) + path('M-3 -22.300L-3.300 -18.500M0 -21.500V-17.600M3 -22.300L3.300 -18.500M1.500 -15.500L5.100 -16M1.700 -12.500L5.300 -13M3.300 -18.500L3.700 -9.500', { stroke: '#ecd2c0', sw: 0.5 });
  const box = path('M4 -19H15V-10H4Z', { fill: '#f2c52c', sw: 1 }) + path('M7 -17H12', { sw: 1.100 });
  const wheel = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${path('M-7.500 -21L-6.500 -7H5L7 0', { stroke: '#3b4650', sw: 1.500 })}<circle cx="-3" cy="-6" r="6.300" fill="#d8d3c4" fill-opacity=".5" stroke="${INK}" stroke-width="1.200"/>${path('M-3 -12V0M-9 -6H3M-7 -10L1 -2M1 -10L-7 -2', { stroke: '#55585a', sw: 0.4 })}<circle cx="7" cy="-1.500" r="1.800" fill="#777" stroke="${INK}" stroke-width=".8"/>${path('M-4.500 -8L-5 -15C-4 -19 3 -19 4 -15L4 -11.500L9.500 -10.500L9 -2.500H6L6 -7H-4Z', { fill: '#6d8ea6', sw: 0.8 })}<g transform="translate(-.3 2.500) scale(.86)">${face('#2b211b', '')}</g></g>`;
  const tops = ['#7c8a6c', '#a8875a', '#85718a', '#66808f', '#b39a66'];
  // 단체 사진 한 장. 가로 100, 세로 70의 종이 좌표에 그린다
  const group = (m, { behind = '', end = '', note }) => `<g transform="matrix(${m})"><path d="M0 0H100V56H0Z" fill="#e9e2cb" stroke="${INK}" stroke-width=".8"/><path d="M0 0H100V30H0Z" fill="#cfdde0"/>${path('M4 30V12H34V30M50 30V9H80V30', { fill: '#dccfb0', sw: 0.7 })}${path('M10 17H16V23H10ZM22 17H28V23H22ZM57 14H63V20H57Z', { fill: '#a9bcc2', sw: 0.5 })}${path('M0 30H100', { sw: 0.6 })}${behind}${many(tops.map((c, i) => [c, i]), ([c, i]) => man(9 + i * 13.2, 54, 1.06 + (i % 3) * 0.05, c, { hair: i === 1 ? '#8d8a85' : '#2b211b', style: i % 2 ? 'bob' : '' }))}${end}${t(50, 66, 7.2, note, { w: 600 })}</g>`;
  const LEFT = '1.14,-.26,1.7,1.21,854,592', RIGHT = '1.05,-.24,1.76,1.02,1014,562';
  const memo = (lines) => words([1026, 562], [1118, 541], [1139, 628], lines);
  const hung = (m, body, note) => `<g transform="matrix(${m})"><path d="M5 12H59V68H5Z" fill="#e6e0cd" stroke="${INK}" stroke-width=".8"/>${body}${t(32, 79, 8, note, { w: 600 })}</g>`;
  const line = hung('1,.2,-.13,1.01,1032,281', bust(21, 75, 1.45, '#7c8a6c') + bust(43, 75, 1.4, '#a06a62', { style: 'bob' }) + bust(32, 73.5, 0.95, '#b39a66'), '가족사진')
    + hung('1.1,.13,-.07,1.08,1116,301', path('M14 66H50V54H14Z', { fill: '#9c5560', sw: 0.9 }) + man(32, 64, 1.05, '#c99b45', { extra: path('M-5.500 -33Q0 -43 5.500 -33Z', { fill: '#31466e', sw: 0.8 }) }), '돌 사진')
    + hung('1.2,-.06,.05,1.22,1204,311', bust(32, 80, 1.9, '#2f3742', { extra: path('M-8.500 -35.500L0 -38.500L8.500 -35.500L0 -32.500ZM7.500 -35.500V-29', { fill: '#1d242d', sw: 0.8 }) }), '졸업 사진')
    + hung('.84,-.15,.13,1.2,1292,305', man(16, 66, 1.25, '#66808f') + man(32, 66, 1.25, '#b39a66', { style: 'bob' }) + man(48, 66, 1.25, '#7c8a6c'), '소풍 사진');
  const frame = (x, y, body, notes) => `<g transform="translate(${x} ${y})"><path d="M0 0H58V81H0Z" fill="#cfc8b4"/>${body}<path d="M0 62H58V81H0Z" fill="#efe9d8"/>${path('M0 62H58', { sw: 0.7 })}${many(notes.map((s, i) => [s, i]), ([s, i]) => t(29, 69 + i * 8, 6.8, s, { w: 600 }))}</g>`;
  const opening = `<g transform="translate(597.500 139)"><path d="M0 0H54V74H20L18 67L12 63L4 62L0 63Z" fill="#cfc8b4"/>${path('M6 50V20H48V50Z', { fill: '#b9a27e', sw: 0.8 })}${path('M9 48V26H22V48ZM12 30H19V40H12Z', { fill: '#8fa3a3', sw: 0.6 })}${path('M4 20H50V10H4Z', { fill: '#55716b', sw: 0.8 })}${t(27, 17.500, 6, '사진관', { fill: '#fff8e6', w: 700 })}${man(37, 54, 0.95, '#8d7a5c', { hair: '#55504b' })}</g>` + t(634, 200, 5.8, '노정한', { w: 600 }) + t(634, 208, 5.6, '여는 날', { w: 600 });
  const noticeA = (lines) => words([1000, 148], [1027, 146], [997, 190], lines);
  const noticeB = (lines) => words([1043, 146], [1081, 141], [1039, 202], lines);
  const shoot = noticeA(['*단체 사진', '찍는 날', '5월 2일', '낮 2시']);
  const repair = tag(514, 357, 495, 369, 56, 36, 3, ['*수리표', '뒤 뚜껑 고리', '새것으로 바꿈', '5월 1일'], { fill: '#f3ead2' });
  const lid = (lines) => sheet([157, 572], [217, 549], [165, 595], lines, { fill: '#f3ead2', shadow: false, a: 'middle' });
  const bottle = (x, y, lines) => words([x, y], [x + 28, y], [x, y + 31], lines, { a: 'middle' });
  const name = card(815, 266, 20, 10, 3, ['세린'], { a: 'middle', fill: '#f3ead2', shadow: false, sw: 0.7, pad: 0.02 });
  return {
    everywhere: line + opening + shoot + repair + name + t(474, 375, 5.5, '노정한', { fill: '#1d1d1b', w: 700 }),
    variants: {
      a: {
        camera: `<path data-flat="1" d="M310 453H317V483H310Z" fill="#5d4738"/><path data-flat="1" d="M317 453H336V483H317Z" fill="#3d4241"/>` + path('M317 452V484', { sw: 1.600 }) + path('M319 451L331 449L332 461L328 465L325 461L321 467L318 463Z', { fill: '#c9ccc8', sw: 1.300 }) + path('M322 474L330 471L331 479L323 481Z', { fill: '#c9ccc8', sw: 1.200 }) + path('M338 456L347 450M337 463L349 457M339 470L348 466', { stroke: '#d5d8d2', sw: 1.100 })
          + path('M325 462C318 470 334 474 327 484S314 494 322 504S336 510 330 520', { stroke: '#2a0f0c', sw: 3.200 }) + path('M325 462C318 470 334 474 327 484S314 494 322 504S336 510 330 520', { stroke: '#d8342a', sw: 2 }) + path('M328 466C338 472 330 478 338 484', { stroke: '#d8342a', sw: 1.500 }),
        lamp: `<path data-flat="1" d="M196 384L248 326L336 588L140 600Z" fill="#ffe9a0" fill-opacity=".3"/>` + path('M319 580C323 600 300 606 264 612C250 622 300 630 301 650C303 672 292 684 280 680', { stroke: '#0d0b0a', sw: 10, o: 0.72 }) + lid(['*마을 단체 사진', '열지 말 것']),
        desk: group(LEFT, { behind: man(81, 46, 1, '#5c6b4f', { extra: scarf + box }), note: '5월 2일 낮 2시' }) + memo(['*마을 단체 사진', '시험으로 작게 뽑음', '축제에는', '크게 뽑을 것', '노정한']),
        bottles: bottle(1023.5, 447, ['*1번 약', '2026년', '5월']) + bottle(1066.5, 454, ['*2번 약', '2026년', '3월']) + bottle(1109.5, 464, ['*3번 약', '2026년', '4월']),
        frames: frame(504, 133.5, bust(29, 73, 1.750, '#5c6b4f', { extra: scarf }), ['이장', '표기덕']),
        board: noticeB(['*모금함을', '찾습니다', '노란 상자', '5월 2일', '낮 2시쯤', '없어짐']),
      },
      b: {
        lamp: `<g transform="translate(216 352.500) rotate(-46)"><ellipse cx="0" cy="0" rx="43" ry="17" fill="#9a9a92" stroke="${INK}" stroke-width="1.600"/><circle cx="-3" cy="-2" r="11" fill="#c8cac4" stroke="${INK}" stroke-width="1.200"/>${path('M-7 -6Q-4 -10 1 -9', { stroke: '#f4f4ef', sw: 1.500 })}</g>` + lid(['*연습용', '필름']),
        desk: group(LEFT, { end: wheel(81, 54, 1.02) + path('M67 18L97 56M96 19L68 56', { stroke: '#26262b', sw: 2 }), note: '이 아이는 빼고 다시 찍음' }) + group(RIGHT, { note: '이걸로 결정' }),
        bottles: `<path data-flat="1" d="M1036 417H1050C1051 428 1063 434 1063 446V492Q1062 499 1054 499H1032Q1023 499 1023 492V446C1023 434 1035 428 1036 417Z" fill="#dfe9e8" fill-opacity=".9"/>` + path('M1024 440Q1043 444 1062 440', { stroke: '#7e989b', sw: 1.200 }) + path('M1057 448V488M1028 486V492', { stroke: '#ffffff', sw: 2 }) + path('M1023 447H1052V479H1023Z', { fill: '#f6f2e6', sw: 1 })
          + bottle(1023.5, 447, ['*1번 약', ' ', '5월']) + many([['2', 1027.5], ['0', 1032.3], ['6', 1042.3], ['년', 1048]], ([n, x]) => t(x, 465.5, n === '년' ? 5 : 6.4, n, { w: 600 })) + t(1037.2, 465.5, 6.4, '2', { w: 600, o: 0.75 }) + path('M1036 461L1037.600 459.500V466.500', { stroke: '#1f3f9a', sw: 1 })
          + bottle(1066.5, 454, ['*2번 약', '2026년', '3월']) + bottle(1109.5, 464, ['*3번 약', '2026년', '4월'])
          + `<path data-flat="1" d="M968 470C970 462 990 458 1002 460S1018 464 1016 470S1000 477 988 478S968 477 968 470Z" fill="#6b3d17" fill-opacity=".88"/>` + specks(958, 488, 14, 5, 12, '#6b3d17', { r: 1.500 }),
        frames: frame(504, 133.5, man(17, 60, 1.35, '#a39a86', { style: 'bob' }) + wheel(38, 60, 1.12), ['세린과', '동생 세찬']),
        board: noticeB(['*약 배달표', '1번 약 새것', '2026년', '5월 1일', '한빛 약품']),
        vest: stain(801, 300, 4, 6, 12, '#6b3d17', 0.9) + stain(804, 313, 2.6, 3.600, -8, '#6b3d17', 0.9) + stain(829, 297, 3, 4, 10, '#6b3d17', 0.85) + stain(834, 311, 1.800, 2.600, 0, '#6b3d17', 0.85) + specks(812, 306, 20, 14, 16, '#6b3d17', { r: 1.1 }),
      },
    },
  };
})();

export const CASES = {
  'animal-clinic': clinic,
  'dawn-bakery': bakery,
  'corner-store': store,
  'hotel-lobby': hotel,
  'last-encore': encore,
  'last-subway': subway,
  'museum-after-close': museum,
  'night-laundry': laundry,
  'night-train': train,
  'old-bookshop': bookshop,
  'photo-studio': studio,
  'rooftop-greenhouse': greenhouse,
  'small-post-office': post,
};
