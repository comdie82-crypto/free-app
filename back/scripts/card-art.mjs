// 근접 사진 카드 그림 (WU-17). 사건 JSON의 variants[].cards를 SVG로 그린다.
// kind: paper(문서) · note(손글씨 쪽지) · screen(화면) · object(물건 그림 + 설명)
// 줄 앞의 '!'는 조금 굵고 크게 그리라는 표시다.

const W = 800;
const H = 600;
const INK = '#10161b';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 글자 폭 어림: 한글 1, 그 밖 0.56 (글자 크기 기준) */
const widthOf = (s) => [...s].reduce((n, c) => n + (/[\u1100-\u11ff\u3000-\u9fff\uac00-\ud7af]/.test(c) ? 1 : c === ' ' ? 0.3 : 0.58), 0);
const fit = (s, size, max) => Math.min(size, Math.floor(max / Math.max(1, widthOf(s))));

function lines(list, { x, y, max, size, gap, fill, strong, anchor = 'start' }) {
  return list.map((raw, i) => {
    const hot = raw.startsWith('!');
    const text = hot ? raw.slice(1) : raw;
    const s = fit(text, hot ? size + 3 : size, max);
    return `<text x="${x}" y="${y + i * gap}" font-size="${s}" text-anchor="${anchor}" fill="${hot ? strong : fill}"${hot ? ' font-weight="700"' : ''} xml:space="preserve">${esc(text)}</text>`;
  }).join('\n    ');
}

const S = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
const line = (d, c = INK, w = 5) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}" ${S}/>`;

/** 물건 그림. 가운데 (400, 215), 대략 폭 420 · 높이 300 안에 그린다 */
const ICONS = {
  trophy: () => `${shape('M300 300 h200 v44 h-200z', '#4a3526')}${shape('M372 232 h56 l14 68 h-84z', '#b98a2e')}${shape('M318 76 h164 q2 128 -82 160 q-84 -32 -82 -160z', '#d9ab45')}${line('M318 100 q-64 -6 -56 48 q8 44 78 46 M482 100 q64 -6 56 48 q-8 44 -78 46', '#b98a2e', 12)}${line('M346 98 q0 74 34 106', '#f3d88c', 7)}<path d="M306 318 q26 -18 50 -2 q18 14 -4 22 h-44z" fill="#8c2b2b"/>`,
  umbrella: () => `<g transform="rotate(24 400 215)">${line('M400 60 V20', INK, 9)}${shape('M400 60 Q446 150 420 300 L400 336 L380 300 Q354 150 400 60z', '#2c343b')}${line('M400 70 V320 M386 110 Q374 200 388 290 M414 110 Q426 200 412 290', '#5d6a73', 4)}${line('M400 336 V372 q0 24 -24 24 q-22 0 -22 -22', '#7a5233', 12)}<rect x="366" y="206" width="68" height="22" rx="5" fill="#8b98a1" ${S}/></g>`,
  bin: () => `${shape('M310 150 h180 l-14 184 h-152z', '#8d989d')}${shape('M298 150 q0 -74 102 -74 q102 0 102 74z', '#6c777d')}<path d="M340 140 q0 -34 60 -34 q60 0 60 34z" fill="#1b2125" ${S}/>${line('M346 176 l8 136 M400 176 v136 M454 176 l-8 136', '#6c777d', 5)}${shape('M378 118 l30 -34 l34 18 l-12 34z', '#ece5d3')}`,
  badge: () => `${line('M352 150 Q250 40 400 36 Q550 40 448 150', '#3f6fae', 15)}<rect x="376" y="132" width="48" height="26" rx="6" fill="#9aa5ab" ${S}/>${shape('M290 158 h220 q12 0 12 12 v158 q0 12 -12 12 h-220 q-12 0 -12 -12 v-158 q0 -12 12 -12z', '#f1ecdf')}<rect x="300" y="184" width="76" height="98" fill="#b9c6cc" ${S}/><circle cx="338" cy="220" r="17" fill="#5d6a73"/><path d="M308 280 q30 -56 60 0z" fill="#5d6a73"/>${line('M398 200 h98 M398 228 h98 M398 256 h64 M300 312 h196', '#8a8375', 6)}`,
  cups: () => [230, 440].map((x, i) => `
    <ellipse cx="${x + 65}" cy="318" rx="110" ry="20" fill="#c9c2b2" ${S}/>
    ${shape(`M${x} 180 Q${x + 4} 306 ${x + 65} 306 Q${x + 126} 306 ${x + 130} 180 Z`, '#e9e3d5')}
    <ellipse cx="${x + 65}" cy="180" rx="65" ry="17" fill="${i ? '#6d4a33' : '#8a6547'}" ${S}/>
    ${line(`M${x + 128} 205 q48 4 34 44 q-10 24 -44 20`)}`).join(''),
  mug: () => `<ellipse cx="400" cy="326" rx="120" ry="16" fill="#8a6a48" ${S}/>${shape('M325 130 h150 v176 q0 16 -16 16 h-118 q-16 0 -16 -16z', '#5d86a3')}<ellipse cx="400" cy="130" rx="75" ry="18" fill="#9c6f3c" ${S}/>${line('M475 170 q58 0 56 50 q-2 48 -56 46', INK, 16)}${line('M345 200 v80', '#9fc0d4', 6)}`,
  tool: () => `<rect x="190" y="230" width="420" height="96" rx="10" fill="#3b444b" ${S}/><circle cx="330" cy="278" r="34" fill="#161c20" ${S}/><circle cx="480" cy="278" r="34" fill="#161c20" ${S}/>
    ${shape('M382 92 h36 q12 0 12 14 l-8 70 h-44 l-8 -70 q0 -14 12 -14z', '#6b4a30')}${shape('M346 176 h108 v26 h-108z', '#b9c0c4')}`,
  bag: () => `${shape('M285 96 L515 96 L540 330 L262 330 Z', '#b89263')}${shape('M285 96 L515 96 L508 66 L294 66 Z', '#9c7a50')}
    <rect x="330" y="160" width="140" height="78" fill="#f2ead8" ${S}/><rect x="344" y="172" width="140" height="78" fill="#fffaf0" ${S} transform="rotate(4 410 210)"/>
    ${[[250, 338], [300, 350], [520, 346], [560, 332], [590, 350]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="10" fill="#4a2c1b" stroke="${INK}" stroke-width="3"/>`).join('')}`,
  glove: () => `<g transform="rotate(-14 400 215)">${shape('M330 330 L322 210 Q286 176 300 160 Q316 150 344 188 L342 96 Q344 78 360 80 Q374 82 374 98 L378 164 L384 74 Q388 58 402 60 Q416 62 416 78 L414 164 L426 84 Q432 68 446 72 Q458 76 456 92 L446 172 L464 118 Q472 104 484 110 Q494 116 490 130 L468 226 L464 330 Z', '#e6e2d6')}
    <path d="M326 296 h140" stroke="${INK}" stroke-width="4"/><path d="M345 200 q50 -30 96 4 q-8 44 -50 40 q-40 0 -46 -44z" fill="#2f63a8" opacity="0.75"/></g>`,
  torch: () => `<g transform="rotate(-12 400 215)"><path d="M560 150 L760 90 L760 330 L560 270 Z" fill="#ffe7a6" opacity="0.28"/>${shape('M210 182 h230 v66 h-230 q-16 0 -16 -16 v-34 q0 -16 16 -16z', '#38434a')}${shape('M440 182 L520 150 h42 v130 h-42 L440 248z', '#4c5960')}<ellipse cx="562" cy="215" rx="15" ry="65" fill="#ffefc0" ${S}/><rect x="316" y="172" width="52" height="16" rx="6" fill="#c6922f" ${S}/></g>`,
  bottle: () => `${shape('M330 140 h140 q16 0 16 18 v160 q0 16 -16 16 h-140 q-16 0 -16 -16 v-160 q0 -18 16 -18z', '#c97a2b')}<rect x="322" y="82" width="156" height="54" rx="8" fill="#ece7db" ${S}/><rect x="314" y="188" width="172" height="96" fill="#fbf6ea" ${S}/>${line('M332 214 h130 M332 236 h110 M332 258 h124', '#8a8375', 4)}`,
  button: () => `<circle cx="400" cy="210" r="112" fill="#c9962e" ${S}/><circle cx="400" cy="210" r="84" fill="#dcae4a" ${S}/>${[[372, 184], [428, 184], [372, 238], [428, 238]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="${INK}"/>`).join('')}${line('M428 238 q70 40 92 92 M372 238 q-30 60 -84 84', '#8f9aa6', 4)}`,
  glasses: () => `<g fill="#bcd3dc" fill-opacity="0.35" ${S}><circle cx="310" cy="220" r="74"/><circle cx="490" cy="220" r="74"/></g>${line('M384 210 q16 -18 32 0 M238 200 L190 130 M562 200 L612 130')}${line('M276 188 l34 -20 M456 188 l34 -20', '#eef6f8', 5)}`,
  clock: () => `<circle cx="400" cy="210" r="132" fill="#5a3b26" ${S}/><circle cx="400" cy="210" r="106" fill="#efe6d0" ${S}/>${Array.from({ length: 12 }, (_, i) => `<path d="M400 112 v14" stroke="${INK}" stroke-width="5" transform="rotate(${i * 30} 400 210)"/>`).join('')}<path d="M400 210 v-54" stroke="${INK}" stroke-width="9" stroke-linecap="round" transform="rotate(250 400 210)"/><path d="M400 210 v-80" stroke="${INK}" stroke-width="6" stroke-linecap="round" transform="rotate(120 400 210)"/><circle cx="400" cy="210" r="8" fill="${INK}"/>`,
  ladder: () => `<g transform="rotate(-10 400 215)">${line('M170 160 H640 M170 280 H640', INK, 28)}${line('M170 160 H640 M170 280 H640', '#9a6b3f', 18)}${[230, 320, 410, 500, 590].map((x) => line(`M${x} 160 V280`, INK, 24) + line(`M${x} 160 V280`, '#b07f4d', 14)).join('')}<circle cx="590" cy="160" r="8" fill="${INK}"/><circle cx="590" cy="280" r="8" fill="${INK}"/></g>`,
  book: () => `${shape('M210 110 Q310 78 400 116 Q490 78 590 110 V318 Q490 288 400 326 Q310 288 210 318 Z', '#efe4c6')}${line('M400 116 V326')}${line('M244 150 q70 -18 124 4 M244 184 q70 -18 124 4 M244 218 q70 -18 124 4 M432 154 q60 -22 124 -4 M432 188 q60 -22 124 -4 M432 222 q60 -22 124 -4', '#8a7d62', 4)}`,
  coat: () => `${line('M400 64 q0 -26 20 -22')}${shape('M330 92 Q400 60 470 92 L560 170 L520 224 L488 196 L500 336 H300 L312 196 L280 224 L240 170 Z', '#d3a52c')}${line('M400 92 V334 M350 96 Q400 140 450 96')}${[160, 210, 260].map((y) => `<circle cx="416" cy="${y}" r="7" fill="${INK}"/>`).join('')}`,
  stove: () => `${shape('M384 40 h38 v92 h-38z', '#4a5358')}${shape('M290 132 h226 l14 160 h-254z', '#2f383d')}<rect x="338" y="176" width="130" height="80" rx="8" fill="#15191c" ${S}/>${line('M360 176 v80 M386 176 v80 M412 176 v80 M438 176 v80', '#5c676d', 5)}${line('M296 292 l-14 44 M510 292 l14 44', INK, 14)}`,
  choco: () => `${shape('M220 130 h360 v190 h-360z', '#5a2230')}${shape('M242 150 h316 v150 h-316z', '#e9dcc0')}${[0, 1, 2, 3].flatMap((c) => [0, 1].map((r) => (c === 2 && r === 1 ? '' : `<rect x="${258 + c * 76}" y="${162 + r * 70}" width="56" height="54" rx="${c % 2 ? 27 : 8}" fill="${(c + r) % 2 ? '#5b3520' : '#7a4a2b'}" stroke="${INK}" stroke-width="4"/>`))).join('')}`,
  scarf: () => `${shape('M210 190 Q270 90 390 150 Q500 200 590 120 L610 180 Q520 280 390 220 Q300 180 250 240 Q290 300 420 280 L540 330 L500 350 Q300 350 220 290 Q180 250 210 190Z', '#a3252f')}${line('M250 180 Q300 130 380 178 M430 196 Q510 214 580 158 M270 280 Q340 316 470 312', '#d5606a', 4)}${line('M604 126 l24 -14 M610 146 l26 -6 M612 170 l26 4', '#a3252f', 5)}`,
  flower: () => `${line('M400 330 Q392 250 404 180', '#4d7a48', 9)}${shape('M400 300 Q330 280 318 226 Q376 236 400 300z', '#5c8f55')}<g ${S}>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="404" cy="104" rx="34" ry="52" fill="#4a7fd0" transform="rotate(${a} 404 158)"/>`).join('')}<circle cx="404" cy="158" r="21" fill="#e7d58a"/></g><rect x="470" y="252" width="150" height="58" fill="#f5efdf" ${S}/>${line('M486 272 h118 M486 290 h90', '#8a8375', 4)}`,
  can: () => `${shape('M290 160 h190 l14 170 h-218z', '#54656b')}${line('M310 160 q74 -110 150 0', INK, 14)}${shape('M488 250 L604 130 L622 146 L494 300z', '#54656b')}${shape('M590 112 l48 46 l-10 12 l-50 -46z', '#6c7f86')}${line('M286 200 h202', '#8ba0a8', 4)}`,
  shelf: () => `<g transform="rotate(14 400 215)">${shape('M230 70 h22 v270 h-22z M548 70 h22 v270 h-22z', '#7b583a')}${[110, 200, 290].map((y) => shape(`M230 ${y} h340 v18 h-340z`, '#94693f')).join('')}${shape('M290 66 h64 l-10 44 h-44z', '#b4643c')}${shape('M430 156 h64 l-10 44 h-44z', '#b4643c')}</g>${shape('M170 330 l30 -34 l26 22 l24 -14 l12 30z', '#b4643c')}`,
  cord: () => `${line('M400 40 V96', INK, 8)}${shape('M340 96 h120 l34 56 h-188z', '#3e4a50')}<rect x="330" y="152" width="140" height="20" fill="#d9c98a" ${S}/>${line('M460 110 Q590 130 560 230 Q540 310 420 300 Q330 292 300 326', INK, 13)}${line('M460 110 Q590 130 560 230 Q540 310 420 300 Q340 294 316 312', '#59666d', 6)}${line('M300 326 l-34 -8 M300 326 l-32 12 M300 326 l-22 26', '#d08a3a', 6)}`,
  shoes: () => [[0, 0], [120, 76]].map(([x, y]) => `<g transform="translate(${x} ${y})">${shape('M196 196 L210 112 Q250 132 288 112 L322 156 Q360 184 420 190 Q452 196 452 224 H196z', '#ece8dd')}${shape('M190 224 h266 q2 26 -18 26 h-230 q-18 0 -18 -26z', '#b9b4a6')}${line('M292 128 l-26 22 M308 148 l-26 22 M328 166 l-24 20', '#5d6a73', 6)}${line('M216 178 q34 10 60 40', '#8a8375', 4)}</g>`).join(''),
  vest: () => `${shape('M318 60 L362 60 L400 168 L438 60 L482 60 Q484 124 528 156 L520 336 H280 L272 156 Q316 124 318 60z', '#37474f')}${line('M400 168 V334')}${[200, 244, 288].map((y) => `<circle cx="418" cy="${y}" r="8" fill="#d9ab45" ${S}/>`).join('')}${line('M304 262 h62 M434 262 h62', '#90a4ae', 6)}`,
  overcoat: () => `${shape('M330 62 Q400 36 470 62 L556 128 L586 300 L532 310 L510 200 L522 346 H278 L290 200 L268 310 L214 300 L244 128z', '#2f4260')}${shape('M344 60 L400 172 L336 146 L318 74z M456 60 L400 172 L464 146 L482 74z', '#42597c')}${line('M400 172 V344')}${[[376, 210], [424, 210], [376, 258], [424, 258]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="8" fill="#c9a24a" stroke="${INK}" stroke-width="3"/>`).join('')}${line('M310 290 h52 M438 290 h52', '#8ea3c2', 6)}`,
  basket: () => `${shape('M246 158 q30 -72 96 -46 q50 -54 104 -6 q74 -20 108 52z', '#e7d9c0')}${line('M330 116 q24 26 10 42 M446 108 q-22 26 -6 50', '#8a8375', 5)}${shape('M236 176 h328 l-34 154 h-260z', '#5b9bc4')}${shape('M222 152 h356 v28 h-356z', '#7db4d6')}${[210, 250, 290].map((y) => line(`M${280 + (y - 210) / 5} ${y} H${520 - (y - 210) / 5}`, '#2f6487', 12)).join('')}`,
  parcel: () => `${shape('M220 150 L400 96 L580 150 L400 208z', '#c79a62')}${shape('M220 150 L400 208 V344 L220 280z', '#b08450')}${shape('M580 150 L400 208 V344 L580 280z', '#96693b')}${line('M310 123 L490 179 V312 M490 123 L310 179 V312', '#efe3c4', 7)}${line('M400 150 q-52 -58 -64 -16 q0 24 64 16 q52 -58 64 -16 q0 24 -64 16', '#efe3c4', 7)}`,
  stamp: () => `${shape('M376 60 q24 -20 48 0 q18 24 -6 56 v58 h-36 v-58 q-24 -32 -6 -56z', '#8a4f2b')}${shape('M330 174 h140 v46 h-140z', '#4c5960')}${shape('M314 220 h172 v24 h-172z', '#2c343b')}<ellipse cx="400" cy="304" rx="118" ry="36" fill="none" stroke="#a3392f" stroke-width="8"/><ellipse cx="400" cy="304" rx="88" ry="22" fill="none" stroke="#a3392f" stroke-width="4"/>${line('M340 304 h120', '#a3392f', 7)}`,
  letter: () => `<g transform="rotate(-6 400 215)">${shape('M230 100 h340 v220 h-340z', '#f1e8d2')}${line('M230 100 L400 226 L570 100 M230 320 L352 192 M570 320 L448 192', '#8a7d62', 5)}</g><g transform="rotate(5 470 270)">${shape('M390 216 h200 v116 h-200z', '#cfe0e6')}<rect x="548" y="228" width="30" height="36" fill="#b4643c" stroke="${INK}" stroke-width="3"/>${line('M410 256 h104 M410 280 h104 M410 304 h72', '#5d6a73', 4)}</g>`,
  syringe: () => `<g transform="rotate(-18 400 180)">${line('M560 170 H650', '#8f9aa6', 6)}${shape('M300 142 h240 v56 h-240z', '#dcecf1')}${shape('M540 156 h24 v28 h-24z', '#8f9aa6')}${shape('M290 122 h14 v96 h-14z M226 162 h64 v16 h-64z M210 136 h16 v68 h-16z', '#8f9aa6')}${line('M340 142 v20 M380 142 v20 M420 142 v20 M460 142 v20 M500 142 v20', '#5d6a73', 4)}</g>${shape('M470 246 h84 v96 h-84z', '#e8efe9')}${shape('M482 222 h60 v24 h-60z', '#5d86a3')}${line('M486 280 h52 M486 302 h40', '#8a8375', 5)}`,
  key: () => `<g transform="rotate(-14 400 215)"><circle cx="270" cy="190" r="62" fill="#80633f" ${S}/><circle cx="270" cy="190" r="32" fill="#efe6d0" ${S}/>${shape('M330 174 H600 V262 h-26 v-32 h-22 v46 h-28 v-46 h-22 v-24 H330z', '#80633f')}</g>${line('M260 262 Q250 290 300 296', '#c9b48a', 6)}${shape('M300 270 l28 -20 h120 v88 h-120 l-28 -20z', '#e8d8b0')}${line('M346 284 h80 M346 306 h58', '#8a7d62', 5)}`,
  suitcase: () => `${line('M340 122 v-34 q0 -18 18 -18 h84 q18 0 18 18 v34', INK, 18)}${shape('M220 122 h360 q14 0 14 14 v186 q0 14 -14 14 h-360 q-14 0 -14 -14 v-186 q0 -14 14 -14z', '#8a5a34')}${shape('M276 122 h32 v214 h-32z M492 122 h32 v214 h-32z', '#5f3b20')}<rect x="372" y="146" width="56" height="34" rx="5" fill="#d9ab45" ${S}/>${line('M226 196 h44 M314 196 h172 M530 196 h44', '#5f3b20', 5)}`,
  letteropener: () => `${shape('M290 200 h270 v130 h-270z', '#e9e1cc')}${line('M290 200 L425 282 L560 200', '#8a7d62', 5)}<g transform="rotate(-20 400 190)">${shape('M330 170 H560 L624 186 L560 202 H330z', '#c3ccd1')}${line('M344 186 H580', '#7f8b92', 4)}${shape('M210 166 h110 v40 h-110 q-22 -20 0 -40z', '#6b2f36')}${shape('M316 150 h16 v72 h-16z', '#d9ab45')}<path d="M584 176 L624 186 L584 197z" fill="#8c2b2b"/></g>`,
};

const FONT = `font-family="'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif"`;

/** 배경(어두운 책상) + 비네트 */
function frame(label, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(label)}">
  <defs><radialGradient id="light" cx="0.5" cy="0.4" r="0.8"><stop offset="0" stop-color="#ffe2b8" stop-opacity="0.1"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="#26313a"/>
  <path d="M0 90 H800 M0 230 H800 M0 390 H800 M0 520 H800" stroke="#1b242b" stroke-width="4"/>
  ${body}
  <rect width="${W}" height="${H}" fill="url(#light)" pointer-events="none"/>
</svg>
`;
}

const DRAW = {
  paper(c) {
    const gap = Math.min(66, 330 / c.lines.length);
    return `<g transform="rotate(-2 400 300)" ${FONT}>
    <rect x="124" y="54" width="572" height="506" fill="#000" opacity="0.35"/>
    <rect x="114" y="44" width="572" height="506" fill="#f5f0e2" ${S}/>
    <text x="400" y="112" font-size="${fit(c.title, 34, 500)}" text-anchor="middle" font-weight="700" fill="#2b2b2b">${esc(c.title)}</text>
    <path d="M150 140 H650" stroke="#9a927e" stroke-width="3" stroke-dasharray="8 7"/>
    ${lines(c.lines, { x: 154, y: 200, max: 494, size: 30, gap, fill: '#3a3833', strong: '#141210' })}
    </g>`;
  },
  note(c) {
    const gap = Math.min(76, 300 / c.lines.length);
    return `<g transform="rotate(3 400 300)" ${FONT}>
    <rect x="146" y="86" width="524" height="440" fill="#000" opacity="0.35"/>
    <path d="M136 76 H660 V470 L614 516 H136 Z" fill="#ecd683" ${S}/><path d="M660 470 H614 V516 Z" fill="#c9b060" ${S}/>
    <text x="172" y="140" font-size="${fit(c.title, 26, 440)}" fill="#7a6521" font-weight="700">${esc(c.title)}</text>
    ${lines(c.lines, { x: 172, y: 212, max: 450, size: 34, gap, fill: '#40361a', strong: '#1d1606' })}
    </g>`;
  },
  screen(c) {
    const gap = Math.min(74, 270 / c.lines.length);
    return `<g ${FONT}><rect x="84" y="64" width="632" height="452" rx="26" fill="#39454c" ${S}/>
    <rect x="118" y="98" width="564" height="384" rx="10" fill="#0d1f1c" ${S}/>
    <text x="146" y="152" font-size="${fit(c.title, 30, 500)}" fill="#8fe0b4" font-weight="700">${esc(c.title)}</text>
    <path d="M146 176 H654" stroke="#2f5a4a" stroke-width="3"/>
    ${lines(c.lines, { x: 146, y: 236, max: 506, size: 30, gap, fill: '#a7cdb9', strong: '#e8fff2' })}
    <circle cx="672" cy="500" r="6" fill="#e0a13a"/></g>`;
  },
  object(c) {
    const gap = 46;
    const top = 600 - 34 - gap * c.lines.length;
    return `<ellipse cx="400" cy="340" rx="290" ry="26" fill="#000" opacity="0.35"/>
    <g>${ICONS[c.icon]()}</g>
    <g ${FONT}><rect x="40" y="${top - 66}" width="720" height="${gap * c.lines.length + 76}" rx="12" fill="#121a20" opacity="0.9" stroke="#51626d" stroke-width="3"/>
    <text x="400" y="${top - 28}" font-size="24" text-anchor="middle" fill="#e8b95c" font-weight="700">${esc(c.title)}</text>
    ${lines(c.lines, { x: 400, y: top + 14, max: 670, size: 27, gap, fill: '#d5dde2', strong: '#ffffff', anchor: 'middle' })}</g>`;
  },
};

export const CARD_KINDS = Object.keys(DRAW);
export const CARD_ICONS = Object.keys(ICONS);

/** 카드 하나 → SVG 문자열. 형식이 틀리면 오류 */
export function drawCard(card) {
  if (!DRAW[card?.kind]) throw new Error(`cards.kind는 ${CARD_KINDS.join('/')} 중 하나여야 합니다 (${card?.kind})`);
  if (card.kind === 'object' && !ICONS[card.icon]) throw new Error(`cards.icon은 ${CARD_ICONS.join('/')} 중 하나여야 합니다 (${card.icon})`);
  if (typeof card.title !== 'string' || !Array.isArray(card.lines) || card.lines.length < 1 || card.lines.length > 5) throw new Error('카드에는 title과 lines(1~5줄)가 있어야 합니다');
  const label = `${card.title}: ${card.lines.map((l) => l.replace(/^!/, '')).join(', ')}`;
  return frame(label, DRAW[card.kind](card));
}
