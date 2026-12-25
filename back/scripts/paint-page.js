// scene-detail.mjs가 브라우저 안에서 돌리는 코드. 도형으로 그린 글자·흔적을 장면 그림과 같은 그림체(흔들리는 펜 선 + 수채화)로 바꾼다.
/* global document, Image, DOMParser */
(() => {
  const K = 5; // 사진 1픽셀 = 그림 5픽셀 (가장 크게 확대한 배율과 비슷하게)
  const FONT = "'휴먼편지체','Pyunji R','Malgun Gothic',sans-serif";
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const hash = (x, y, s) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2147483647); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const smooth = (v) => v * v * (3 - 2 * v);
  function noise(x, y, s) { // 부드러운 잡음 0~1
    const i = Math.floor(x), j = Math.floor(y), a = smooth(x - i), b = smooth(y - j);
    return (hash(i, j, s) * (1 - a) + hash(i + 1, j, s) * a) * (1 - b) + (hash(i, j + 1, s) * (1 - a) + hash(i + 1, j + 1, s) * a) * b;
  }
  let photo; // 장면 사진의 자리별 빛 (1/8 크기로 흐리게)
  window.setPhoto = async (url) => {
    const img = await load(url); const [, g] = canvas(168, 95);
    g.filter = 'blur(3px)'; g.drawImage(img, 0, 0, 168, 95); photo = g.getImageData(0, 0, 168, 95).data;
  };
  const light = (x, y) => { const i = (Math.min(94, Math.max(0, Math.round(y / 8))) * 168 + Math.min(167, Math.max(0, Math.round(x / 8)))) * 4; return [photo[i], photo[i + 1], photo[i + 2]]; };

  /** svg 조각 → 가까운 것끼리 묶은 그림 조각들 [{x, y, w, h, url}] */
  window.paint = async (defs, art) => {
    const wrap = (inner, box, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}" font-family="${FONT}">${defs}<defs>`
      + '<filter id="hand" filterUnits="userSpaceOnUse" x="-50" y="-50" width="1500" height="900"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" xChannelSelector="R" yChannelSelector="G"/></filter></defs>'
      + `<g filter="url(#hand)">${inner}</g></svg>`;
    const host = document.createElement('div'); document.body.append(host);
    host.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="1344" height="756" viewBox="0 0 1344 756" font-family="${FONT}">${defs}<g id="art">${art}</g></svg>`;
    const root = host.querySelector('svg').getBoundingClientRect();
    for (const e of host.querySelectorAll('text')) {
      // 손글씨 글꼴의 1은 '/'처럼 보여서 숫자만 다른 손글씨 글꼴로 쓴다
      for (const node of [...e.childNodes].flatMap((n) => (n.nodeType === 3 ? [n] : [...n.childNodes]))) {
        if (!/\d/.test(node.data || '')) continue;
        node.replaceWith(...node.data.split(/(\d[\d:,]*)/).filter(Boolean).map((part) => {
          if (!/^\d/.test(part)) return document.createTextNode(part);
          const n = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
          n.setAttribute('font-family', "'Segoe Print','Malgun Gothic'"); n.setAttribute('font-size', (e.getAttribute('font-size') * 0.76).toFixed(2)); n.textContent = part; return n;
        }));
      }
      const max = +e.getAttribute('data-w'); // 칸을 넘는 줄은 폭에 맞춰 좁힌다
      if (max && e.getComputedTextLength() > max) { e.setAttribute('textLength', max); e.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    }
    let groups = [...host.querySelector('#art').children].map((n) => {
      const r = n.getBoundingClientRect();
      return { html: n.outerHTML, a: r.left - root.left - 4, b: r.top - root.top - 4, c: r.right - root.left + 4, d: r.bottom - root.top + 4 };
    });
    host.remove();
    for (let again = true; again;) { // 겹치는 것은 한 조각으로 (그린 순서 그대로)
      again = false;
      for (let i = 0; i < groups.length && !again; i++) for (let j = i + 1; j < groups.length; j++) {
        const p = groups[i], q = groups[j];
        if (p.a < q.c && q.a < p.c && p.b < q.d && q.b < p.d) {
          groups[i] = { html: p.html + q.html, a: Math.min(p.a, q.a), b: Math.min(p.b, q.b), c: Math.max(p.c, q.c), d: Math.max(p.d, q.d) };
          groups.splice(j, 1); again = true; break;
        }
      }
    }
    const out = [];
    for (const g of groups) {
      const x0 = Math.max(0, Math.floor(g.a)), y0 = Math.max(0, Math.floor(g.b));
      const w = Math.min(1344, Math.ceil(g.c)) - x0, h = Math.min(756, Math.ceil(g.d)) - y0;
      if (w <= 0 || h <= 0) continue;
      const W = w * K, H = h * K;
      const img = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(wrap(g.html, `${x0} ${y0} ${w} ${h}`, W, H))}`);
      const [c, ctx] = canvas(W, H); ctx.filter = 'blur(.7px)'; ctx.drawImage(img, 0, 0, W, H);
      const [, bx] = canvas(W, H); bx.filter = 'blur(9px)'; bx.drawImage(img, 0, 0, W, H);
      // 테두리 없는 바탕(원래 종이·화면 위에 덧칠한 곳)은 이음매가 안 보이게 가장자리를 흐린다
      const flats = [...new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${g.html}</svg>`, 'image/svg+xml').querySelectorAll('[data-flat]')];
      let flat = null;
      if (flats.length) {
        const only = flats.map((n) => `<g transform="${n.parentNode.getAttribute('transform') || ''}">${n.outerHTML}</g>`).join('');
        const fi = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(wrap(only, `${x0} ${y0} ${w} ${h}`, W, H))}`);
        const [, f1] = canvas(W, H); f1.drawImage(fi, 0, 0, W, H); const [, f2] = canvas(W, H); f2.filter = 'blur(7px)'; f2.drawImage(fi, 0, 0, W, H);
        flat = [f1.getImageData(0, 0, W, H).data, f2.getImageData(0, 0, W, H).data];
      }
      const data = ctx.getImageData(0, 0, W, H), px = data.data, soft = bx.getImageData(0, 0, W, H).data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4; const A = px[i + 3]; if (!A) continue;
        const u = x0 + x / K, v = y0 + y / K;
        let r = px[i], gr = px[i + 1], b = px[i + 2];
        const lum = 0.3 * r + 0.59 * gr + 0.11 * b;
        const wash = noise(u / 9, v / 7, 1) * 0.6 + noise(u / 2.6, v / 2.2, 2) * 0.4 - 0.5; // 물감이 고인 얼룩
        const grain = (hash(Math.floor(u * 1.6), Math.floor(v * 1.6), 3) - 0.5) * 0.6 + (hash(x, y, 4) - 0.5) * 0.4;
        if (lum < 62) { // 펜 선·글씨: 진하기가 고르지 않은 갈색 잉크
          const dry = noise(u / 1.4, v / 1.4, 5);
          r = r * 0.7 + 12; gr = gr * 0.7 + 8; b = b * 0.7 + 7;
          px[i + 3] = A * (0.8 + 0.2 * dry);
        } else {
          const [lr, lg, lb] = light(u, v); const ll = Math.max(24, (lr + lg + lb) / 3); const mix = 0.3;
          // 채도를 조금 낮추고, 그 자리의 빛 색을 입힌다
          const vivid = (Math.max(r, gr, b) - Math.min(r, gr, b)) / 255; const s = 0.14 + vivid * 0.3; // 원색일수록 더 가라앉힌다
          r = (r * (1 - s) + lum * s) * (1 - mix + (mix * lr) / ll);
          gr = (gr * (1 - s) + lum * s) * (1 - mix + (mix * lg) / ll);
          b = (b * (1 - s) + lum * s) * (1 - mix + (mix * lb) / ll);
          const onFlat = flat && flat[0][i + 3] > 0;
          if (onFlat) px[i + 3] = A * Math.min(1, Math.max(0, (flat[1][i + 3] / 255 - 0.5) * 2.4));
          const edge = onFlat ? 0 : Math.max(0, 1 - soft[i + 3] / (A * 0.92)); // 가장자리에 물감이 몰려 진해짐
          // 왼쪽 위에서 빛이 오는 것처럼 물건 가장자리에 밝고 어두운 면을 준다
          const at = (dx, dy) => soft[(Math.min(H - 1, Math.max(0, y + dy)) * W + Math.min(W - 1, Math.max(0, x + dx))) * 4 + 3];
          const turn = onFlat || A < 200 ? 0 : (at(9, 9) - at(-9, -9)) / 255;
          let k = 1 + wash * 0.22 + turn * 0.3 - edge * 0.3 + grain * 0.1;
          const line = Math.abs((((u + v * 0.75 + noise(u / 6, v / 6, 7) * 1.2) / 1.9) % 1) - 0.5); // 가장자리 그늘의 빗금
          if (A > 215 && edge > 0.16 && soft[i + 3] > 120 && line < 0.13 && noise(u / 5, v / 5, 8) > 0.42) k *= 0.74;
          r *= k; gr *= k; b *= k;
        }
        px[i] = r; px[i + 1] = gr; px[i + 2] = b;
      }
      ctx.filter = 'none'; ctx.putImageData(data, 0, 0);
      out.push({ x: x0, y: y0, w, h, url: c.toDataURL('image/webp', 0.86) });
    }
    return out;
  };
})();
