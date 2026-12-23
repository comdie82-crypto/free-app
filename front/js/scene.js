// 현장 사진 보기: 화면 전체에 사진을 두고 부드럽게 확대(1~4배)·이동한다. (WU-17: 연속 줌이 기본, 누르기는 보조)
// - 이어서 확대: 근접 사진이 있는 곳을 REVEAL_SCALE보다 크게 확대하면 onPeek(id, 0~1)로 근접 사진이 서서히 떠오른다.
//   축소하면 서서히 사라진다. 누르지 않아도 된다.
// - 페이지 스크롤과 섞이지 않게: 휠·iOS 제스처는 이 요소에서만 passive: false로 막고, 터치는 CSS touch-action: none.
//   시트·수첩은 다른 스크롤 상자라 영향을 받지 않는다.
// - 마우스 휠·트랙패드(ctrl+휠 핀치 포함): 커서 위치를 중심으로 확대/축소
// - 터치 두 손가락 핀치: 손가락 가운데를 중심으로 확대/축소, 함께 이동
// - 끌기: 이동
// - 두 번 누르기: 그 자리 2.5배 확대, 확대된 상태면 원래대로
// - 살펴보기: 1.5배 이상 확대한 상태에서 한 번 누르면 그 자리를 살펴본다.
//   근접 사진이 있는 곳이면 onExamine(id), 없으면 onExamine(null). 어디에 근접 사진이 있는지는
//   화면에 표시하지 않는다(단서 위치가 티 나지 않게, 2026-12-18 사용자 결정).
//   두 번 누르기와 겹치지 않게 한 번 누르기는 DOUBLE_TAP_MS만큼 기다렸다가 처리한다.
// - 난이도 이지(WU-13): setSpots(closeups, { show: true })면 1.5배 이상 확대했을 때 근접 사진 위치가 은은히 빛난다.
//   빛나는 표시는 누를 수 없고(pointer-events 없음), 여는 방법은 똑같이 살펴보기다.
// - 키보드: 사진에 포커스가 있을 때 + / - / 0 확대·축소·원래대로, 방향키 이동, Enter는 화면 가운데를 살펴보기
// - 사진 그대로 확대(setDetail): 글자·흔적이 처음부터 사진의 일부로 그려진 사건. 확대해도 떠오르거나 바뀌는 것이 없고
//   누르기로 살펴보기도 없다. 글자(SVG)는 보이는 부분만 화면 해상도로 그려서 얼마나 확대해도 또렷하다.
import { el } from './ui.js';

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DETAIL_ZOOM = 5.5; // 사진 그대로 확대: 사진 1픽셀이 화면 5.5px이 될 때까지 (작은 글자도 읽히게)
const REVEAL_SCALE = 2.2; // 이 배율부터 근접 사진이 떠오르기 시작
const REVEAL_FULL = 3.2; // 이 배율이면 완전히 보인다
const DOUBLE_TAP_SCALE = 2.5;
const EXAMINE_SCALE = 1.5;
const TAP_MOVE = 8; // px: 이보다 덜 움직이면 '누르기'
const DOUBLE_TAP_MS = 320;
const HIT_SLOP = 16; // px: 작은 단서(메모 등)도 누르기 쉽게 화면 기준으로 이만큼 여유를 둔다 (WU-14)

export function createScene({ viewport, canvas, image, markLayer, onExamine, onScaleChange, onPeek }) {
  let natural = { w: 16, h: 9 };
  let base = { w: 0, h: 0 }; // 1배일 때 사진 크기 (화면에 꽉 차게, 비율 유지)
  const cur = { s: 1, x: 0, y: 0 };
  const target = { s: 1, x: 0, y: 0 };
  let raf = 0;

  const pointers = new Map();
  let gesture = null; // { kind: 'pan'|'pinch', ... }
  let lastTap = null;
  let tapTimer = 0;
  let spots = []; // [{ id, rect: {x,y,w,h} (%) }]
  let focus = null; // 지금 들여다보는 곳 (사진 기준 %). 확대·축소의 중심점
  let peekKey = '';
  let detail = null; // 사진 위에 얹은 글자 SVG (있으면 '사진 그대로 확대')
  let detailSrc = '';
  const maxScale = () => (detailSrc ? Math.max(6, (DETAIL_ZOOM * 1344) / (base.w || 1344)) : MAX_SCALE);

  // ---- 배치 계산 ----

  function layout() {
    const W = viewport.clientWidth;
    const H = viewport.clientHeight;
    const k = Math.min(W / natural.w, H / natural.h);
    base = { w: natural.w * k, h: natural.h * k };
    canvas.style.width = `${base.w}px`;
    canvas.style.height = `${base.h}px`;
    Object.assign(target, clamp(target.s, target.x, target.y));
    Object.assign(cur, clamp(cur.s, cur.x, cur.y));
    apply();
  }

  function clamp(s, x, y) {
    const W = viewport.clientWidth;
    const H = viewport.clientHeight;
    s = Math.min(maxScale(), Math.max(MIN_SCALE, s));
    const w = base.w * s;
    const h = base.h * s;
    // 사진 그대로 확대에서는 가장자리 물건도 위·아래 버튼에 가리지 않는 곳까지 끌어올 수 있게 여유를 둔다
    const room = (size, extra) => (detailSrc ? Math.min(size, Math.max(0, extra)) : 0);
    x = w <= W ? (W - w) / 2 : Math.min(room(24, w - W), Math.max(W - w - room(64, w - W), x));
    y = h <= H ? (H - h) / 2 : Math.min(room(90, h - H), Math.max(H - h - room(150, h - H), y));
    return { s, x, y };
  }

  function apply() {
    if (detailSrc) {
      // 크기를 실제로 키워 그려야 확대해도 사진이 뭉개지지 않는다
      canvas.style.width = `${base.w * cur.s}px`;
      canvas.style.height = `${base.h * cur.s}px`;
      canvas.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
      if (detail && base.w) {
        const k = detail.unit / (base.w * cur.s); // 화면 1px이 사진 좌표로 얼마인지
        detail.svg.setAttribute('viewBox', `${-cur.x * k} ${-cur.y * k} ${viewport.clientWidth * k} ${viewport.clientHeight * k}`);
      }
    } else canvas.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0) scale(${cur.s})`;
    // 확대가 커져도 살펴보기 표시 크기가 그대로이게 (사진 그대로 확대는 canvas에 scale이 없다)
    canvas.style.setProperty('--inv-scale', String(detailSrc ? 1 : 1 / cur.s));
    markLayer.classList.toggle('spots-visible', cur.s >= EXAMINE_SCALE);
    if (onScaleChange) onScaleChange(cur.s);
    updatePeek();
  }

  // ---- 이어서 확대하면 떠오르는 근접 사진 ----

  /** 화면 좌표 → 사진 기준 % */
  function toPercent(p) {
    return { x: ((p.x - cur.x) / cur.s / base.w) * 100, y: ((p.y - cur.y) / cur.s / base.h) * 100 };
  }

  function updatePeek() {
    if (!onPeek || detailSrc) return;
    const hit = focus && cur.s > REVEAL_SCALE ? spotAt(focus.x, focus.y) : null;
    const amount = hit ? Math.min(1, (cur.s - REVEAL_SCALE) / (REVEAL_FULL - REVEAL_SCALE)) : 0;
    const key = hit ? `${hit.id}:${amount.toFixed(3)}` : '';
    if (key === peekKey) return;
    peekKey = key;
    onPeek(hit ? hit.id : null, amount);
  }

  const viewCenter = () => ({ x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 });

  /** 즉시 이동 (끌기·핀치) */
  function setNow(s, x, y) {
    cancelAnimationFrame(raf);
    raf = 0;
    const c = clamp(s, x, y);
    Object.assign(cur, c);
    Object.assign(target, c);
    apply();
  }

  /** 부드럽게 이동 (휠·두 번 누르기·버튼) */
  function animateTo(s, x, y) {
    Object.assign(target, clamp(s, x, y));
    if (!raf) raf = requestAnimationFrame(step);
  }

  function step() {
    const ease = 0.22;
    cur.s += (target.s - cur.s) * ease;
    cur.x += (target.x - cur.x) * ease;
    cur.y += (target.y - cur.y) * ease;
    const done =
      Math.abs(target.s - cur.s) < 0.001 && Math.abs(target.x - cur.x) < 0.3 && Math.abs(target.y - cur.y) < 0.3;
    if (done) Object.assign(cur, target);
    apply();
    raf = done ? 0 : requestAnimationFrame(step);
  }

  /** 화면 좌표 (px, py)를 중심으로 배율 newS가 되도록 (목표값 기준) */
  function zoomAround(px, py, newS, from = target) {
    const cx = (px - from.x) / from.s;
    const cy = (py - from.y) / from.s;
    const s = Math.min(maxScale(), Math.max(MIN_SCALE, newS));
    return { s, x: px - s * cx, y: py - s * cy };
  }

  function localPoint(e) {
    const r = viewport.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  // ---- 휠 ----

  viewport.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= viewport.clientHeight;
      const speed = e.ctrlKey ? 0.01 : 0.0018; // ctrl+휠 = 트랙패드 핀치
      const factor = Math.exp(-dy * speed);
      const p = localPoint(e);
      focus = toPercent(p);
      const z = zoomAround(p.x, p.y, target.s * factor);
      animateTo(z.s, z.x, z.y);
    },
    { passive: false },
  );
  // iOS 사파리의 페이지 확대 제스처가 핀치와 겹치지 않게
  for (const type of ['gesturestart', 'gesturechange']) viewport.addEventListener(type, (e) => e.preventDefault(), { passive: false });

  // ---- 포인터 (마우스·터치·펜) ----

  viewport.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    viewport.setPointerCapture(e.pointerId);
    const p = localPoint(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      gesture = { kind: 'pan', start: p, from: { ...cur }, moved: 0 };
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = {
        kind: 'pinch',
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        from: { ...cur },
      };
      focus = toPercent(gesture.mid);
    }
    viewport.classList.add('grabbing');
  });

  viewport.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    const p = localPoint(e);
    pointers.set(e.pointerId, p);
    if (gesture.kind === 'pan' && pointers.size === 1) {
      const dx = p.x - gesture.start.x;
      const dy = p.y - gesture.start.y;
      gesture.moved = Math.max(gesture.moved, Math.hypot(dx, dy));
      if (gesture.moved > TAP_MOVE) focus = null; // 옮겨 다니는 동안에는 접는다
      if (gesture.moved > TAP_MOVE) setNow(gesture.from.s, gesture.from.x + dx, gesture.from.y + dy);
    } else if (gesture.kind === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const z = zoomAround(gesture.mid.x, gesture.mid.y, gesture.from.s * (dist / gesture.dist), gesture.from);
      setNow(z.s, z.x + (mid.x - gesture.mid.x), z.y + (mid.y - gesture.mid.y));
    }
  });

  function endPointer(e) {
    if (!pointers.has(e.pointerId)) return;
    const p = localPoint(e);
    pointers.delete(e.pointerId);
    if (gesture && gesture.kind === 'pan' && pointers.size === 0 && e.type === 'pointerup') {
      if (gesture.moved <= TAP_MOVE) handleTap(p);
      else {
        focus = toPercent(viewCenter()); // 옮긴 뒤에는 화면 가운데를 들여다본다
        updatePeek();
      }
    }
    if (pointers.size === 0) {
      gesture = null;
      viewport.classList.remove('grabbing');
    } else if (pointers.size === 1) {
      // 핀치 중 한 손가락을 떼면 남은 손가락으로 이어서 이동
      const [rest] = [...pointers.values()];
      gesture = { kind: 'pan', start: rest, from: { ...cur }, moved: TAP_MOVE + 1 };
    }
  }
  viewport.addEventListener('pointerup', endPointer);
  viewport.addEventListener('pointercancel', endPointer);

  function handleTap(p) {
    const now = performance.now();
    if (lastTap && now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30) {
      // 두 번 누르기: 기다리던 살펴보기는 취소
      clearTimeout(tapTimer);
      lastTap = null;
      if (target.s > 1.05) reset();
      else {
        focus = toPercent(p);
        const z = zoomAround(p.x, p.y, DOUBLE_TAP_SCALE);
        animateTo(z.s, z.x, z.y);
      }
      return;
    }
    lastTap = { t: now, x: p.x, y: p.y };
    clearTimeout(tapTimer);
    if (!detailSrc && cur.s >= EXAMINE_SCALE) tapTimer = setTimeout(() => examine(p), DOUBLE_TAP_MS);
  }

  /** 화면 좌표 p를 사진 기준 %로 바꿔 그 자리를 살펴본다. */
  function examine(p) {
    const { x: px, y: py } = toPercent(p);
    if (px < 0 || px > 100 || py < 0 || py > 100) return;
    showMark(px, py);
    const hit = spotAt(px, py);
    onExamine(hit ? hit.id : null);
  }

  /** 사진 기준 % 위치에 있는 근접 사진 자리 (없으면 undefined) */
  function spotAt(px, py) {
    // 손가락·커서가 살짝 빗나가도 열리게 화면 기준 HIT_SLOP만큼 넓혀 판정한다
    const sx = (HIT_SLOP / cur.s / base.w) * 100;
    const sy = (HIT_SLOP / cur.s / base.h) * 100;
    const inside = (c, mx, my) => px >= c.rect.x - mx && px <= c.rect.x + c.rect.w + mx && py >= c.rect.y - my && py <= c.rect.y + c.rect.h + my;
    const bySize = (a, b) => a.rect.w * a.rect.h - b.rect.w * b.rect.h;
    // 정확히 누른 곳이 먼저, 없으면 여유 안의 곳. 여러 곳이 겹치면 가장 작은(더 구체적인) 곳
    return spots.filter((c) => inside(c, 0, 0)).sort(bySize)[0]
      || spots.filter((c) => inside(c, sx, sy)).sort(bySize)[0];
  }

  /** 누른 자리에 잠깐 퍼지는 고리 (어디를 살펴봤는지 보여 줄 뿐, 근접 사진 여부와 상관없이 같다) */
  function showMark(px, py) {
    const mark = el('span', { className: 'examine-mark', attrs: { 'aria-hidden': 'true' } });
    mark.style.left = `${px}%`;
    mark.style.top = `${py}%`;
    markLayer.append(mark);
    setTimeout(() => mark.remove(), 900);
  }

  viewport.addEventListener('dblclick', (e) => e.preventDefault());

  viewport.addEventListener('keydown', (e) => {
    const step = 60;
    const W = viewport.clientWidth;
    const H = viewport.clientHeight;
    if (e.key === '+' || e.key === '=') zoomBy(1.6);
    else if (e.key === '-') zoomBy(1 / 1.6);
    else if (e.key === '0') reset();
    else if (e.key === 'ArrowLeft') animateTo(target.s, target.x + step, target.y);
    else if (e.key === 'ArrowRight') animateTo(target.s, target.x - step, target.y);
    else if (e.key === 'ArrowUp') animateTo(target.s, target.x, target.y + step);
    else if (e.key === 'ArrowDown') animateTo(target.s, target.x, target.y - step);
    else if (e.key === 'Enter' || e.key === ' ') {
      if (!detailSrc && cur.s >= EXAMINE_SCALE) examine({ x: W / 2, y: H / 2 });
    } else return;
    e.preventDefault();
  });

  // ---- 공개 함수 ----

  function reset() {
    animateTo(1, 0, 0);
  }

  function zoomBy(factor) {
    // 버튼·키보드는 화면 가운데를 중심으로
    focus = toPercent(viewCenter());
    const z = zoomAround(viewport.clientWidth / 2, viewport.clientHeight / 2, target.s * factor);
    animateTo(z.s, z.x, z.y);
  }

  function setImage(src, alt) {
    if (image.getAttribute('src') !== src) {
      image.addEventListener(
        'load',
        () => {
          natural = { w: image.naturalWidth || 16, h: image.naturalHeight || 9 };
          layout();
        },
        { once: true },
      );
      image.src = src;
    }
    image.alt = alt;
  }

  /**
   * closeups: [{ id, rect: {x,y,w,h} (%) }] — 살펴보기 판정에 쓴다.
   * show가 false(노멀·하드)면 화면에 그리지 않고, true(이지)면 확대했을 때 위치를 은은히 보인다.
   */
  function setSpots(closeups, { show = false } = {}) {
    spots = (closeups || []).map((c) => ({ id: c.id, rect: { ...c.rect } }));
    const key = show ? spots.map((s) => `${s.id}:${s.rect.x},${s.rect.y},${s.rect.w},${s.rect.h}`).join('|') : '';
    if (markLayer.dataset.spots === key) return; // 같은 표시면 다시 그리지 않는다 (살펴보기 고리 보존)
    markLayer.dataset.spots = key;
    markLayer.querySelectorAll('.spot-glow').forEach((n) => n.remove());
    if (!show) return;
    for (const s of spots) {
      const glow = el('span', { className: 'spot-glow', attrs: { 'aria-hidden': 'true' } });
      Object.assign(glow.style, { left: `${s.rect.x}%`, top: `${s.rect.y}%`, width: `${s.rect.w}%`, height: `${s.rect.h}%` });
      markLayer.append(glow);
    }
  }

  /** 사진에 그려 넣은 글자·흔적 (사진 좌표의 SVG). 없으면 원래 방식(근접 사진)으로 돌아간다 */
  async function setDetail(src = '') {
    if (src === detailSrc) return;
    detailSrc = src;
    detail?.svg.remove();
    detail = null;
    canvas.classList.toggle('true-zoom', Boolean(src));
    layout();
    if (!src) return;
    let doc = null;
    try {
      const res = await fetch(src);
      if (res.ok) doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
    } catch { /* 아래에서 근접 사진 방식으로 */ }
    if (src !== detailSrc) return;
    if (doc?.documentElement.nodeName !== 'svg') { setDetail(''); return; } // 못 받으면 근접 사진 방식으로 단서를 볼 수 있게 (다음 화면 갱신 때 다시 받는다)
    const svg = document.importNode(doc.documentElement, true);
    svg.setAttribute('class', 'scene-detail');
    svg.setAttribute('aria-hidden', 'true');
    detail = { svg, unit: svg.viewBox.baseVal.width };
    viewport.append(svg);
    apply();
  }

  new ResizeObserver(() => layout()).observe(viewport);

  return { setImage, setDetail, setSpots, reset, zoomBy, getScale: () => cur.s };
}
