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
  const oldKey = path('M286 281a3.200 3.200 0 1 1 .1 0M286 281V293M286 290h3M286 293h3.500', { stroke: '#2b1c10', sw: 2.6 }) + path('M286 281a3.200 3.200 0 1 1 .1 0M286 281V293M286 290h3M286 293h3.500', { stroke: '#a57b45', sw: 1.4 });
  const phone = (lines) => sheet([1064, 306], [1112, 320], [1064, 337], lines, { fill: '#efe7d0' });
  const paper = (lines, extra = '') => sheet([924, 650], [1003, 622], [998, 684], lines, { fill: '#eeeadd', shadow: false, sw: 0.4 }) + extra;
  const claim = (lines) => tag(1206, 333, 1196, 345, 31, 19, 3, lines, { fill: '#e8dcb8' });
  return {
    everywhere: t(294, 158, 6.5, '객실 열쇠', { fill: '#ecd9a8', w: 600, rot: 3 }) + rooms
      + card(424, 352, 30, 11, -4, ['프런트'], { fill: '#d8bd76', a: 'middle' })
      + words([352, 367], [378, 367], [361, 377], ['조식 7시', '2층 식당'], { ink: BLUE }),
    variants: {
      a: {
        keys: oldKey + tag(286, 293, 279, 292, 20, 9, 4, ['저장고'], { fill: '#c9a86a' }) + board(['*열쇠 맡기는 곳', '나가실 때 열쇠를', '꼭 맡겨 주세요']),
        register: words([298, 373], [348, 370], [305, 390], ['204호 ~홍시우~ 방시우', '301호 채윤경', '305호 엄태섭'], { ink: BLUE }),
        luggage: tag(158, 520, 136, 536, 38, 26, -4, ['*305호', '저녁 8:00 맡김', '자물쇠 이상 없음']),
        phone: phone(['*프런트에서 건 전화', '21:55 305호, 6분', '22:05 204호, 안 받음', '22:20 204호, 안 받음']),
        coat: claim(['*외투 보관', '23:10']) + specks(1200, 412, 13, 9, 34, '#f4fbff', { r: 0.9 }) + specks(1151, 403, 8, 9, 20, '#f4fbff', { r: 0.8 })
          + path('M1158 379c-1-6 1-10 3-9l1 5 1-7c1-2 3-1 3 1l0 6 2-5c2-1 3 0 2 2l-1 8Z', { fill: '#7a5b3c', sw: 0.9 }) + specks(1165, 373, 6, 5, 14, '#f4fbff', { r: 0.7 }),
        newspaper: paper(['*항구 일보', '내일 포도주 경매 열려', '낱말 맞히기: 가로 1번 ㅍㄷㅈ', '세로 2번 □□□']),
      },
      b: {
        keys: board(['*열쇠 맡긴 시각', '204호 맡긴 적 없음', '301호 21:40 / 찾음 22:35', '305호 맡긴 적 없음']),
        register: words([298, 373], [348, 370], [305, 390], ['204호 방시우, 모레', '301호 채윤경 ~모레~ 새벽5시', '305호 엄태섭, 모레'], { ink: BLUE }),
        luggage: tag(158, 520, 136, 536, 36, 22, -4, ['*새벽 첫차 짐', '22:40 맡김'])
          + `<g transform="translate(140 598) rotate(-31)">${path('M0 0L40 -3L46 0L40 3Z', { fill: '#cfd3d6', sw: 1.1 })}${path('M-17 -3.500H0V3.500H-17Q-21 0 -17 -3.500Z', { fill: '#b18a3e', sw: 1.1 })}${t(-8.5, 1.8, 5, '홍기표', { w: 700 })}</g>` + stain(178, 575, 4.5, 2.4, -31),
        phone: phone(['*프런트 전화 기록', '20:30 아침 식사 문의', '21:00 이후 없음']),
        coat: claim(['*외투 보관', '19:00']),
        newspaper: paper(['*항구 일보', '내일 포도주 경매 열려', '', '', '', ''], sheet([969, 666], [1044, 641], [996, 682], ["'7번과 12번은 같은 사람.", "값을 올리려고 세운 가짜 손님'", '- 홍기표'], { fill: 'none', ink: '#1f3f9a', w: 600 })),
      },
    },
  };
})();

// ---------------------------------------------------------------- 공연장 대기실
const encore = (() => {
  const P = '#cfc9b4';
  const card1 = sheet([187, 575], [232, 562], [200, 613], ['독주회를', '축하합니다', '- 조율사 노태식', '오후 4시 배달'], { fill: P });
  const lid = (lines) => sheet([804, 363], [846, 365], [795, 385], lines, { fill: '#d8cba6', a: 'middle' });
  const note = (lines) => sheet([775, 200], [821, 203], [768, 246], lines, { fill: '#cdbb68' }) + path('M795 194l7 0-1 9-7-1Z', { fill: '#b9b4a4', sw: 0.7 });
  const music = (lines) => sheet([938, 290], [981, 291], [918, 357], [...lines, '', ''], { fill: P, shadow: false, sw: 0.5 })
    + many([336, 345], (y) => path(`M${925 - (y - 336) * 0.3} ${y}h38M${925 - (y - 336) * 0.3} ${y + 1.8}h38M${924 - (y - 336) * 0.3} ${y + 3.600}h38`, { sw: 0.35, o: 0.6 }));
  const list = (lines) => sheet([1117, 230], [1159, 224], [1109, 313], ['*출입 명단', ...lines], { fill: P, shadow: false });
  const prop = tag(812, 706, 800, 711, 32, 13, 6, ['의상 소품'], { fill: '#bba878' });
  const flowers = card1;
  return {
    everywhere: card(1262, 108, 44, 17, 1, ['대기실'], { fill: '#8c7440', ink: '#171008', a: 'middle' }) + tag(203, 258, 206, 262, 30, 13, 5, ['2부 의상'], { fill: '#bba878' }),
    variants: {
      a: {
        flowers,
        chocolates: lid(['선생님, 오늘 곡', '잘 들었어요']) + specks(806, 400, 34, 5, 60, '#d9b777', { r: 0.8 }) + specks(780, 402, 14, 3.5, 24, '#e8cb92', { r: 0.7 })
          + `<g transform="translate(826 406) rotate(-14)">${path('M-5 0C-5 -3 -1 -2.500 0 -1.500S5 -3 5 0 1 2.500 0 1.500-5 3-5 0Z', { fill: '#cfa05c', sw: 0.7 })}</g>`,
        mirror: note(['*땅콩 절대 금지!', '응급 주사는', '화장대 서랍에']) + path('M762 441L842 440L842 446L762 447Z', { fill: '#0c0a09', sw: 1 }) + card(766, 451, 34, 10, -1, ['응급 주사'], { fill: '#b9b4a4', a: 'middle' }),
        scarf: prop,
        sheet: music(["*'겨울 창'", '작곡: 류세진', '~임ㅎ~', '작년 6월 습작 노트']),
        passlist: list(['18:30 조율사', '19:00 매니저', '21:50 공연 끝', '22:10 제자,', '        간식 전달']),
      },
      b: {
        flowers,
        chocolates: lid(['관객 선물', '20알, 새것']),
        mirror: note(['오늘이 마지막 무대.', '밤 10시, 5년 치', '출연료 정산.', '통장이랑 숫자가', '다르다']),
        scarf: prop + many([0, 1, 2, 3, 4, 5, 6, 7], (i) => path(`M${886 + i * 8} ${649 + i * 0.8}q7 9 3 ${22 + i * 0.4}`, { stroke: '#4a0d0b', sw: 1.5, o: 0.85 }))
          + many([0, 1, 2, 3, 4, 5, 6, 7, 8], (i) => path(`M${890 + i * 7} ${649 + i * 0.8}l${i % 2 ? 3 : -2} -${4 + (i * 3) % 5}`, { stroke: '#e2564b', sw: 0.8 }))
          + path('M1012 652C1032 645 1056 648 1074 660', { stroke: '#e2c3a4', sw: 4, o: 0.75 }),
        sheet: music(["*'겨울 창'", '작곡: 류세진', '모든 관객에게', "끝 장: '안녕'"]),
        passlist: list(['18:30 조율사', '19:00 제자', '21:50 공연 끝', '22:00 █████', '관리: 기획사']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 지하철역
const subway = (() => {
  const door = (lines) => sheet([1044, 336], [1075, 341], [1044, 361], lines, { fill: '#e9e5d6' });
  const kiosk = (lines) => sheet([414, 338], [446, 340], [419, 380], lines, { fill: '#f0d99f', shadow: false });
  const led = (lines) => sheet([366, 105], [557, 125], [366, 175], lines, { fill: '#2b333d', stroke: null, ink: '#ffdf9c', o: 1, shadow: false, pad: 0.03, max: 13 });
  const slip = (lines) => sheet([757, 672], [815, 681], [742, 707], lines);
  const id = (lines) => sheet([687, 668], [722, 676], [672, 693], lines, { fill: '#f1efe6', stroke: null, shadow: false });
  const plates = many([['1', 1105, 258.5, -1], ['2', 1175.5, 255.5, 2], ['7', 1106.5, 413, 5], ['6', 1045.5, 408.7, 5], ['8', 1174, 337, 6]], ([n, x, y, r]) => t(x, y + 1.5, 6, `0${n}`, { rot: r, w: 700 }));
  return {
    everywhere: plates + sheet([703, 243], [795, 233], [703, 258], ['나가는 곳  1  2'], { fill: '#3a3e44', stroke: null, shadow: false, ink: '#ffdf9c', a: 'middle' }) + card(418, 306, 40, 11, 2, ['교통카드 조회'], { fill: '#f0d99f', a: 'middle', shadow: false }),
    variants: {
      a: {
        locker: door(['*맡긴 시각', '23:20']) + `<g transform="translate(1110 393)">${path('M-14 0h28v-12h-28Z', { fill: '#5b3a22' })}${path('M-3 -12h6v-6h-6ZM-10 -42h20c0 14-4 24-10 24s-10-10-10-24Z', { fill: '#d6ab45' })}${path('M-10 -38c-8 0-6 12 2 12M10 -38c8 0 6 12-2 12', { stroke: '#d6ab45', sw: 1.8 })}${card(-12, -10, 24, 8, 0, ['올해의 사원'], { fill: '#e2c56d', shadow: false, sw: 0.5, a: 'middle' })}</g>` + stain(1121, 392, 4.5, 2.6, 10),
        kiosk: kiosk(['*마지막 조회', '법인 카드', '21:51 들어감', '21:58 나감', '같은 역, 0원']),
        umbrella: tag(268, 446, 271, 452, 25, 12, 8, ['영업부'], { fill: '#e7d489' }) + puddle(322, 575, 24, 7) + many([[292, 500], [300, 524], [309, 548], [286, 480]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="1.300" ry="2.200" fill="#dff1fa" fill-opacity=".9"/>`),
        bin: path('M330 431L338 409L362 404L366 430Z', { fill: '#e4dfcf' }) + words([340, 411], [360, 407], [337, 427], ['*신문', '지난주'], {}) + path('M362 432L368 411L383 415L381 432Z', { fill: '#c76a3a' }) + t(374, 424, 5, '과자', { fill: '#fff3d8', w: 700, rot: 8 }),
        board: led(['21:45 - 22:40  고장으로 운행 멈춤', '22:41  운행 다시 시작', '00:05  막차', '날씨  23:00부터 비']),
        badge: id(['*한들물산', '사원증']) + slip(['*분실물 접수', '한들물산 사원증', '오늘 아침 신고']),
      },
      b: {
        locker: door(['*맡긴 시각', '23:25']) + sheet([1087, 352], [1133, 349], [1090, 389], ['*새 제품 기획안 원본', '받는 곳: 다온전자', '내일 아침 찾아감'], { fill: '#d7bd83' }),
        kiosk: kiosk(['*판매 기록', '22:20 카드 조회', '23:28 승차권 1장', '현금', '이후 없음']),
        umbrella: tag(268, 446, 271, 452, 33, 14, 8, ['역무실', '대여용'], { fill: '#e7d489' }) + specks(292, 505, 7, 26, 26, '#d9d2c2', { r: 0.5, o: 0.6 }),
        bin: path('M326 433L331 410H346L349 433Z', { fill: '#efe9dc' }) + path('M330 410h17v-3h-17Z', { fill: '#7b4a2b', sw: 0.8 }) + t(338.5, 422, 5, '카페', { w: 700 }) + path('M346 434L352 414H366L367 434Z', { fill: '#efe9dc' }) + path('M351 414h16v-3h-16Z', { fill: '#7b4a2b', sw: 0.8 }) + t(359, 426, 5, '카페', { w: 700 })
          + sheet([370, 407], [390, 412], [366, 430], ['*심장약', '○ ○ ○', '○ ○ ○'], { fill: '#cbd3d8', a: 'middle' }),
        board: led(['오늘  정상 운행', '다음 열차  6분 뒤', '00:05  막차']),
        badge: id(['*오현석', '사원증']) + slip(['*카드 사용 알림', '15:00 분실 신고', '22:41 회사 문 열림']),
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
  const cuff = (s, z = 4.6) => t(762.5, 495.5, z, s, { rot: 27, w: 700, fill: '#7a2320' });
  const torch = (s) => `<g transform="translate(737 650.500) rotate(18)">${path('M0 0h24v7h-24Z', { fill: '#d6cf9a', sw: 0.7 })}${t(12, 5.4, 5, s, { w: 700 })}</g>`;
  return {
    everywhere: card(932, 493, 40, 10, 0, ['관람 방향'], { fill: '#a9aba8', a: 'middle', sw: 0.9 }) + sheet([566, 688], [614, 679.5], [582, 708], ['*시설 점검표', '전등 이상 없음', '난방 이상 없음'], { fill: '#bdb8a4', stroke: null, shadow: false }) + card(1286, 474, 40, 13, 0, ['성녀, 유화'], { fill: '#8f8f88' }),
    variants: {
      base: {
        logbook: log(['*출입 기록 12/20', '18:10 복원실 문 잠김', '19:02 정문 잠김', '21:05 복원실 문 열림', '22:20 직원 출입문 열림']),
        'painting-corner': label(['*푸른 저수지', '유화, 19세기']) + path('M735.500 285V312M723 272v11M743 270v10', { stroke: '#a9cdf2', sw: 1, o: 0.9 }) + `<ellipse cx="736" cy="321" rx="7" ry="2.200" fill="#23508f"/><ellipse cx="734" cy="320.300" rx="2.500" ry=".7" fill="#b9d8f5"/>`,
        glove: cuff('면장갑', 3.8),
        sensor: box(['*2층 감지', '○ 켬', '● 끔']) + `<circle cx="829" cy="90" r="2.500" fill="#1a1a1a" stroke="#777" stroke-width=".7"/>`,
        'statue-note': memo(['오후 3시', '관람객 부딪힘', '내일 수리', '- 경비 오만석']),
        flashlight: torch('경비'),
      },
      b: {
        logbook: log(['*출입 기록 12/20', '18:10 퇴근  복원 03번', '19:02 퇴근  관장 01번', '21:30 입장  관장 01번', '22:05 정문 잠김']),
        'painting-corner': label(['*푸른 저수지 (진품)', '보험 30억, 지난주 증액', '신청: 관장실']),
        glove: cuff('B.I.H'),
        sensor: box(['*계단 조명', '21:58', '수동 끔', '정전 없음']),
        'statue-note': memo(['오후 3시', '관람객 부딪힘', '내일 수리', '- 경비 오만석']),
        flashlight: torch('경비실'),
      },
      c: {
        logbook: log(['*출입·순찰 기록', '18:10 복원실 잠김', '19:02 관장 퇴근', '21:40 지하 수장고 열림', '21:40 순찰: 2층 이상 없음']),
        'painting-corner': label(['*액자 보수 중', '낮에 칠한 물감 흐름', '- 복원실, 오후 5시']),
        glove: cuff('복원실', 3.8),
        sensor: box(['*보수 작업', '하루 꺼 둠', '승인 문세라', '17:20']),
        'statue-note': memo(['오후 3시 부딪힘', '수장고 1점 없음,', '확인 요청', '- 문세라']),
        flashlight: torch('경비실') + stain(793, 664, 3.6, 5, -10) + path('M780 657l4 3-2 5 5 3', { sw: 1.3 }) + path('M744 662L763 668', { stroke: '#eef3f5', sw: 1.2, o: 0.8 }),
      },
    },
  };
})();

// ---------------------------------------------------------------- 빨래방
const laundry = (() => {
  const lcd = (lines) => sheet([198, 376], [226, 370], [201, 399], lines, { fill: '#cfe8f7', shadow: false, ink: '#12324a' });
  const pay = (lines) => sheet([429, 311], [466, 310], [437, 343], lines, { fill: '#d9eef8', shadow: false, ink: '#12324a' });
  const taped = (lines) => sheet([163, 411], [193, 404], [164, 434], lines, { fill: '#f5edc2' });
  const pin = (x, y) => `<circle cx="${x}" cy="${y}" r="1.500" fill="#b3362e" stroke="${INK}" stroke-width=".5"/>`;
  const small = sheet([361, 284], [383, 288], [361, 311], ['*피아노', '과외'], { shadow: false, a: 'middle' }) + pin(372, 288);
  return {
    everywhere: sheet([82, 197], [127, 204], [82, 286], ['*이용 안내', '세탁 5,000', '건조 3,000', '카드·현금', '24시간'], { fill: '#f2efe0', shadow: false }) + words([426, 279], [459, 279], [426, 296], ['결제기'], { a: 'middle', ink: '#12324a' })
      + words([62, 397], [99, 392], [62, 420], ['대기 중'], { a: 'middle', ink: '#12324a' }),
    variants: {
      a: {
        washer: lcd(['지금 00:50', '진흙 제거 60분', '남은 22분']) + taped(['문이 잠겨', '있습니다']),
        dryer: path('M1144 320L1143 292Q1150 280 1147 264L1157 260L1164 279L1171 260L1181 264Q1178 280 1186 292L1184 320Z', { fill: '#3f6470' }) + path('M1164 279V319', { sw: 0.9 }) + many([288, 298, 308], (y) => `<circle cx="1166.500" cy="${y}" r=".9" fill="#d9d2b8"/>`) + card(1167, 284, 15, 12, 0, ['물안개', '홀'], { fill: '#f0ead6', a: 'middle', shadow: false, sw: 0.6 }) + path('M1146 299h12v11h-12Z', { fill: '#375762', sw: 0.8 }) + weed(1150, 301, 0.75, 74),
        kiosk: pay(['*결제 기록', '23:10 건조 카드', '00:12 세탁 현금', '00:14 건조 현금']),
        basket: tag(930, 527, 938, 532, 34, 14, 4, ['수건, 아이 옷']),
        shoes: t(303, 676, 5.4, '물안개 홀', { rot: 13, w: 700, fill: BLUE }) + path('M283 682C296 691 318 694.500 346 690', { stroke: '#6d5231', sw: 3.2, o: 0.85 }) + specks(316, 690, 28, 3, 22, '#5a4226', { r: 1 }) + weed(312, 691, 0.9, 4) + weed(350, 662, 0.7, -10) + puddle(318, 700, 44, 6),
        board: sheet([326, 230], [360, 238], [326, 300], ['*목격자를', '찾습니다', '저수지 앞길', '3년 전 가을', '뺑소니', ''], { torn: true, fill: '#f3ead2' }) + pin(343, 236) + small,
      },
      b: {
        washer: lcd(['지금 00:50', '이불 코스 50분', '남은 5분']) + taped(['*넣은 것', '차 짐칸 덮개', '걸레']),
        dryer: path('M1144 326L1143 292L1137 300L1132 288Q1140 268 1155 261L1173 261Q1188 268 1194 286L1189 298L1185 292L1184 326Z', { fill: '#f1efe6' }) + path('M1155 261L1164 272L1173 261M1160 272V324M1168 272V324', { sw: 0.8 }) + sheet([1140, 279], [1187, 276], [1141, 312], ['*한성호텔 인사과', '문의하신 분은', '근무한 기록이', '없습니다'], { fill: '#fbf7e8', shadow: false }),
        kiosk: pay(['*결제 기록', '23:10 건조 현금', '00:03 세탁·건조', '카드: 물안개', '배달용']),
        basket: path('M842 512C838 500 848 494 853 503L856 495C859 489 865 492 864 498L867 495C871 491 876 495 874 501L878 501C882 501 883 507 880 510L868 532L847 530Z', { fill: '#b98b4a' }) + path('M848 527L869 529', { sw: 1.6, stroke: '#7a5526' }) + many([[856, 509], [861, 514], [866, 508], [858, 519], [869, 515]], ([x, y]) => path(`M${x} ${y}l3 -2 1 3Z`, { fill: '#eafaff', sw: 0.5 })) + tag(930, 527, 938, 532, 34, 14, 4, ['작업용 장갑']),
        shoes: tag(322, 662, 330, 668, 34, 17, 6, ['세탁 끝', '빨래방 주인']),
        board: sheet([326, 231], [356, 239], [326, 278], ['*고양이를', '찾습니다', '지난달부터'], { fill: '#f3ead2', shadow: false }) + pin(341, 237) + sheet([328, 282], [356, 286], [328, 312], ['*벼룩시장', '지난달 말'], { fill: '#eef0e2', shadow: false }) + pin(342, 286) + small,
      },
    },
  };
})();

// ---------------------------------------------------------------- 야간 열차
const train = (() => {
  const P = '#bfbba9';
  const lcd = (lines) => sheet([141, 250], [175, 250], [138, 281], ['*3호실', ...lines], { fill: '#a5e3b6', shadow: false, ink: '#0d3a22', sw: 0.6 });
  const slip = (lines) => sheet([462, 481], [517, 485], [449, 524], lines, { fill: P });
  const envelope = (lines) => words([407, 510], [462, 516], [405, 536], lines, { ink: '#2a1d10' });
  const pill = (lines) => sheet([731, 411], [757, 405], [735, 432], lines, { fill: P, shadow: false, sw: 0.6 });
  const mouth = '<ellipse cx="724.500" cy="423" rx="5.500" ry="8.500" fill="#2a1408" transform="rotate(-12 724.500 423)"/>';
  const button = (s, z = 3.1) => t(819.4, 719.6, z, s, { w: 700, fill: '#3a2406', rot: -6 });
  const pills = (list) => many(list, ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.600" ry="1.700" fill="#ece8dd" stroke="${INK}" stroke-width=".6"/>`);
  const glass = t(583, 698, 5, '+2.5', { fill: '#dce9f2', rot: -12, o: 0.6 });
  return {
    everywhere: words([568, 239], [659, 239], [568, 256], ['대전'], { a: 'middle', ink: '#26303a', max: 13 }) + tag(398, 66, 402, 72, 32, 13, 6, ['최명근'], { fill: '#a58f5f' }),
    variants: {
      base: {
        'door-log': lcd(['23:12 열림', '23:40 열림']),
        note: slip(['*밤 10:10', '내일 9시 회의 자료', '두고 갑니다', '- 유다인']) + envelope(['회의', '자료']),
        cups: `<ellipse cx="616" cy="398.500" rx="13" ry="2.600" fill="#e9e6dc"/>` + specks(616, 398.5, 12, 2.2, 26, '#ffffff', { r: 0.8 }) + specks(640, 424, 9, 2.5, 14, '#f1efe8', { r: 0.6 }),
        pills: mouth + pill(['*최명근 심장약', '조제 12/20, 30정', '1일 1정']),
        cufflink: button('C.M.S'),
        glasses: glass,
      },
      b: {
        'door-log': lcd(['23:12 안에서 엶', '23:40 열림', '카드 기록 없음']),
        note: slip(['내일 9시 회의 자료입니다.', '밤 11:12 다녀갑니다', '- 유다인']) + envelope(['*정산서', '차액 2억']),
        cups: path('M606 400C611 403 619 403 624 400', { stroke: '#c9626e', sw: 2.2, o: 0.8 }) + path('M607 403l3 3M613 405l1 3', { stroke: '#c9626e', sw: 1.2, o: 0.6 }) + specks(674, 421, 24, 3, 40, '#f4f2ea', { r: 0.8 }),
        pills: mouth + pill(['*최명근', '조제 11/20', '30정']) + specks(746, 409, 12, 5, 34, '#b7ab93', { r: 0.6, o: 0.75 }),
        cufflink: button('C.M.G') + path('M838 720c6 2 5 7 11 6', { stroke: '#d8d2c0', sw: 0.8 }),
        glasses: glass,
      },
      c: {
        'door-log': lcd(['22:40 손님 카드 잠금', '23:12 만능 카드 열림', '23:40 만능 카드 잠금']),
        note: slip(['*명근산업 공장 사고', '1명 숨져', '숨진 직원 박태진 씨', '3년 전 12월']),
        cups: sheet([646, 421], [700, 421], [643, 436], ['*특실 기본 차림', '2인'], { fill: P, a: 'middle' }),
        pills: pills([[722, 418], [726, 421], [721, 423], [726, 426], [723, 428]]) + pill(['*최명근', '조제 12/20', '30정']),
        cufflink: t(819.2, 717.2, 3.3, '은하', { w: 700, fill: '#3a2406', rot: -6 }) + t(819.6, 721.4, 3.3, '23호', { w: 700, fill: '#3a2406', rot: -6 }) + path('M838 719c5 -5 8 3 12 -2M838 721c6 1 6 6 11 5', { stroke: '#5571c4', sw: 1 }),
        glasses: glass,
      },
    },
  };
})();

// ---------------------------------------------------------------- 헌책방
const bookshop = (() => {
  const P = '#cfc6a8';
  const page = (lines) => words([279, 471], [346, 478], [264, 490], lines, { ink: BLUE });
  const call = (lines) => sheet([318, 446], [378, 443], [310, 471], ['*통화 기록', ...lines], { fill: P });
  const dict = words([815, 645], [859, 653], [806, 665], ['*국어 대사전'], { ink: '#e4cd86', a: 'middle' });
  const title = sheet([1092, 492], [1163, 490], [1090, 512], ["1920년대 초판 시집"], { fill: '#d8c27c', a: 'middle' });
  const leaves = (fill, o) => `<path d="M1012 478L1058 456Q1085 450 1107 461L1047 494Q1030 484 1012 478ZM1047 494L1107 461Q1135 462 1156 477L1092 511Q1070 498 1047 494Z" fill="${fill}" fill-opacity="${o}"/>`;
  return {
    everywhere: sheet([1033, 263], [1066, 264], [1032, 312], ['*영업 시간', '10:00', '- 20:00', '책 삽니다'], { fill: P, shadow: false, a: 'middle' }) + t(904, 600, 5.5, '세계 여행기', { fill: '#e0c07c', rot: 9, w: 600 }),
    variants: {
      a: {
        ledger: page(['16:20 소설 3권 12,000', '18:45 지도책 30,000', '20:00 영업 끝', '21:00 책 다시 감정, M.G.J']),
        phone: call(['17:30 조카, 안부 3분', '19:10 점원, 퇴근', '이후 없음']),
        cup: `<g transform="translate(424 463) rotate(24)">${path('M8 0H24', { sw: 4.6 })}${path('M9 0H23', { stroke: '#8a5a2c', sw: 2.8 })}<circle r="8" fill="#cfe3ea" fill-opacity=".55" stroke="${INK}" stroke-width="3"/><circle r="8" fill="none" stroke="#c39a45" stroke-width="1.500"/>${t(16.5, 1.4, 4, 'M', { fill: '#f3dfab', w: 700 })}</g>`,
        clock: card(653, 179, 38, 18, 3, ['건전지 없음', '내일 갈 것'], { fill: P }),
        ladder: many([[636, 625], [688, 604], [737, 583], [776, 566], [821, 548], [859, 534]], ([x, y]) => `<g transform="translate(${x} ${y}) rotate(23)">${specks(0, 0, 25, 2.2, 34, '#d6cdb9', { r: 0.8, o: 0.8 })}</g>`) + dict + path('M838 683l6 -7 4 4 5 -7 5 3', { stroke: '#d8c9a4', sw: 1.6 }) + path('M840 686l8 -5 9 -6', { sw: 1.8 }),
        case: leaves('#ffffff', 0.62) + words([1046, 464], [1094, 461], [1034, 481], ['봄밤의 항구에 서서', '나는 등불을 센다'], { o: 1 }) + title,
      },
      b: {
        ledger: sheet([279, 466], [352, 474], [254, 503], ['*건물 매매 계약서', '파는 사람: 윤석호 (서명      )', '받아 온 사람: 가족 대리인', "'절대 안 판다'"], { fill: P }),
        phone: call(['19:10 점원, 퇴근', '21:20 건 전화, 2분', '     사다리 수리점']),
        cup: `<ellipse cx="398.500" cy="432.500" rx="11" ry="2.600" fill="#5b3519"/>` + many([[394, 432, 20], [402, 433, -30]], ([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${path('M-3.500 0H3', { stroke: '#dfe4e6', sw: 1.7 })}${path('M-3.500 -1.800V1.800', { stroke: '#f4f7f8', sw: 1.6 })}${path('M-1.500 -.8V.8M0 -.8V.8M1.500 -.8V.8', { sw: 0.35 })}</g>`) + specks(408, 453, 11, 3, 16, '#b98a4e', { r: 0.7 }),
        clock: `<g fill="#f0f4f6" fill-opacity=".34" transform="translate(686 160) rotate(14)"><ellipse rx="6" ry="7"/><ellipse cx="-6" cy="-10" rx="1.600" ry="5"/><ellipse cx="-2" cy="-13" rx="1.600" ry="6"/><ellipse cx="2.500" cy="-12.500" rx="1.600" ry="6"/><ellipse cx="6.500" cy="-9" rx="1.500" ry="5"/><ellipse cx="9" cy="1" rx="4" ry="1.700"/></g>` + `<g transform="translate(676 283)">${path('M0 0h16v5h-16Z', { fill: '#b98a2e', sw: 0.8 })}${path('M16 1.500h2v2h-2Z', { fill: '#ccc', sw: 0.5 })}${t(7.500, 4, 3.6, '건전지', { w: 700 })}</g>`,
        ladder: many([[829, 529], [805, 539], [885, 553], [863, 564]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3.200" ry="2.600" fill="#060404" stroke="#c49a63" stroke-width="1.100"/>`) + many([[688, 604], [637, 625]], ([x, y]) => `<g transform="translate(${x} ${y}) rotate(24)" fill="#c9bda6" fill-opacity=".6"><ellipse rx="9" ry="3"/><ellipse cx="14" rx="3.500" ry="2.600"/></g>`) + dict,
        case: leaves('#b98f45', 0.38) + words([1046, 464], [1094, 461], [1034, 481], ['봄밤의 항구에 서서', '나는 등불을 센다'], { o: 0.6 }) + title + `<g transform="translate(1130 536)">${path('M-4 0v-4a4 4 0 0 1 8 0v4', { sw: 1.6, stroke: '#d9c37c' })}${path('M-6 0h12v9h-12Z', { fill: '#b8923d', sw: 1 })}<circle cy="4" r="1.300" fill="${INK}"/></g>`,
      },
    },
  };
})();

// ---------------------------------------------------------------- 옥상 온실
const greenhouse = (() => {
  const P = '#cfc7ad';
  const lcd = (lines) => sheet([179, 255], [210, 259], [180, 290], lines, { fill: '#a9ecc6', shadow: false, ink: '#0d3a22', sw: 0.8 });
  const plaque = sheet([376, 486], [440, 489], [376, 514], ['*푸른 새벽', '세계에 하나뿐인 난초'], { fill: '#a89a68', a: 'middle' });
  const size = words([528, 640], [590, 643], [528, 660], ['무쇠 10L'], { ink: '#c7cfd2', a: 'middle', o: 0.7 });
  const page = (lines) => sheet([1170, 426], [1252, 434], [1152, 466], ['*연구 노트', ...lines], { fill: P });
  const bolts = many([[694, 243], [806, 252], [666, 300], [790, 325], [640, 365], [775, 392]], ([x, y]) => `<circle cx="${x}" cy="${y}" r="2.400" fill="#a9adad" stroke="${INK}" stroke-width=".8"/><path d="M${x - 1.4} ${y}h2.800" stroke="${INK}" stroke-width=".6"/>`);
  return {
    everywhere: t(212, 252, 5.2, '온실 제어', { rot: 6, w: 700 }) + t(188, 366, 4.2, '전등', { w: 600 }) + t(204, 367, 4.2, '환기', { w: 600 }) + tag(728, 235, 733, 240, 25, 11, 6, ['고사리'], { fill: '#b3a679' }) + tag(1125, 398, 1112, 402, 25, 11, 3, ['난초과'], { fill: '#b3a679' }),
    variants: {
      a: {
        panel: lcd(['*온도·문', '21:00 24도 잠김', '22:05 17도 열림', '22:40 23도 닫힘']),
        orchid: plaque + many([[398, 292], [424, 284], [418, 303], [432, 262], [452, 252], [474, 268]], ([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="5.500" fill="#eef1f4" fill-opacity=".85"/>`) + many([[404, 308, 9], [428, 306, 14], [446, 292, 11]], ([x, y, h]) => path(`M${x} ${y}v${h}`, { stroke: '#2f66c4', sw: 2 }) + `<circle cx="${x}" cy="${y + h + 1}" r="1.900" fill="#2f66c4"/>`) + stain(402, 424, 5, 3, 20, '#2f66c4', 0.85) + stain(436, 376, 6, 2.4, -24, '#2f66c4', 0.8),
        can: size + stain(536, 688, 9, 5, 12) + path('M553 551C565 545 577 556 581 572', { stroke: '#eef4f6', sw: 2, o: 0.8 }),
        shelf: bolts + `<g fill="#5a3a20" fill-opacity=".92" stroke="#1b0f07" stroke-width=".5" transform="translate(822 338) rotate(24)"><ellipse rx="5.500" ry="6.500"/><ellipse cx="-5" cy="-9" rx="1.600" ry="4.500"/><ellipse cx="-1.500" cy="-11.500" rx="1.600" ry="5"/><ellipse cx="2" cy="-11.500" rx="1.600" ry="5"/><ellipse cx="5.500" cy="-9" rx="1.500" ry="4.500"/><ellipse cx="8" cy="0" rx="3.500" ry="1.600"/></g>`,
        cord: tag(973, 592, 984, 588, 44, 20, 5, ['교체 예정', '전원 끊음'], { fill: '#d6c477' }),
        notebook: page(['밤 10시, 투자 건 마지막 면담', '특허는 넘기지 않는다', '꽃은 식물원에 기증']),
      },
      b: {
        panel: lcd(['*전기 기록', '21:42 마스터 열쇠', '21:50 누전, 차단', '21:58 손으로 올림']),
        orchid: plaque,
        can: size + puddle(566, 723, 125, 20, '#a9c6d8') + puddle(702, 684, 62, 12, '#a9c6d8'),
        shelf: bolts + puddle(716, 584, 38, 8, '#a9c6d8') + many([[596, 528, 14], [737, 558, 12], [612, 533, 9]], ([x, y, h]) => path(`M${x} ${y}l${h} -${h / 3}M${x} ${y}l-${h} -${h / 4}M${x} ${y}l${h / 2} -${h * 0.8}`, { stroke: '#dcecf5', sw: 1.2 })),
        cord: puddle(910, 700, 80, 14, '#a9c6d8') + path('M893 696.500C908 694 922 690 934 684', { stroke: INK, sw: 6 }) + path('M893 696.500C908 694 922 690 934 684', { stroke: '#e09046', sw: 4.4 }) + path('M896 694.500C909 692 921 688 931 683', { stroke: '#ffd9a0', sw: 1 }) + path('M891 691l3 11M932 679l5 9', { stroke: '#d8d8d2', sw: 1.2 }),
        notebook: page(['옥상 안테나 계약서 봄', '관리실이 뒷돈을 받았다', '내일 건물주에게 알릴 것']),
      },
    },
  };
})();

// ---------------------------------------------------------------- 우체국
const post = (() => {
  const label = (lines) => sheet([1197, 611], [1256, 588], [1197, 641], lines, { fill: '#f4efdf', shadow: false });
  const book = (lines) => sheet([970, 535], [1038, 540], [978, 567], ['*접수 장부', ...lines]);
  const envelope = (lines) => sheet([501, 286], [540, 288], [501, 313], lines, { fill: '#ead9ab' });
  const screen = (lines) => sheet([360, 296], [385, 294], [365, 318], lines, { fill: '#cfe3ea', shadow: false, a: 'middle' });
  const form = (lines) => sheet([208, 438], [266, 441], [193, 466], lines);
  return {
    everywhere: sheet([107, 285], [148, 291], [107, 379], ['*우편 요금', '엽서 400', '편지 430', '소포 4,000부터'], { fill: '#f3eee0', shadow: false }) + sheet([141, 519], [166, 505], [141, 531], ['수거 17:00'], { fill: '#efe9da', shadow: false, sw: 0.6 }),
    variants: {
      a: {
        parcel: label(['*반송 (없는 주소)', '보낸 사람', '임정호']) + path('M1126 590L1140 583L1152 592L1168 590L1172 607L1160 616L1163 626L1143 622L1128 612L1132 600Z', { fill: '#1d1510' }) + path('M1134 612C1132 602 1137 599 1140 604L1142 597C1144 594 1148 596 1147 600L1150 597C1153 595 1156 598 1154 602L1153 614L1140 617Z', { fill: '#8b8376', sw: 0.8 }) + specks(1144, 607, 10, 8, 26, '#15110f', { r: 1 }) + path('M1155 602l12 -4 3 9 -10 6Z', { fill: '#a99d8a', sw: 0.8 }) + specks(1162, 604, 6, 5, 10, '#15110f', { r: 0.9 }),
        stamp: book(['어제 마감 18:00', '오늘 첫 소인 09:12', '임정호의 소포']),
        boxes: envelope(['*신문사 앞', '임정호, 어제 17:40', "'새벽 항구' 원본 필름", '이 장면은 꾸민 것']),
        ticket: screen(['*고장', '어제 오후부터', '종이 걸림']),
        desk: form(['임정호  임정호  임정호', '임정호  임정호', '임정ㅎ  임정호  임정호', '임정호']),
        postbox: sheet([140, 482], [171, 465], [140, 501], ['*생일 축하해!'], { fill: '#f2e6c4' }) + sheet([145, 474], [173, 459], [145, 485], ['바다에서'], { fill: '#cfe0e4', shadow: false }),
      },
      b: {
        parcel: label(['*받는 곳: 변호사', '임정호, 어제 17:50', '내용: 새로 쓴 유언장']),
        stamp: book(['시각 이상 없음', '도장은 직원만']),
        boxes: envelope(['*전기 요금', '고지서 2장']),
        ticket: screen(['업무 시작', '09:00']) + sheet([375, 318], [391, 320], [379, 340], ['*1번', '08:58', '소포'], { fill: '#fbf8ee', shadow: false, a: 'middle', sw: 0.8 }),
        desk: form(['*소포 회수 신청서', '오늘 09:05', '신청: 가족', '까닭: 보낸 사람 사망']),
        postbox: sheet([133, 480], [173, 459], [133, 503], ['*(주소 없음)'], { fill: '#efe8d4' }) + `<g transform="translate(124 517) rotate(-26) scale(1.3)">${path('M0 0h19v5h-19Z', { fill: '#e6f2f5', sw: 0.8 })}${path('M19 2.500h9M-6 2.500h6M-6 0v5M5 0v2M9 0v2M13 0v2', { sw: 0.8 })}</g>` + card(146, 509, 25, 13, -26, ['당뇨 약'], { fill: '#dfe9ea', a: 'middle' }),
      },
    },
  };
})();

export const CASES = {
  'hotel-lobby': hotel,
  'last-encore': encore,
  'last-subway': subway,
  'museum-after-close': museum,
  'night-laundry': laundry,
  'night-train': train,
  'old-bookshop': bookshop,
  'rooftop-greenhouse': greenhouse,
  'small-post-office': post,
};
