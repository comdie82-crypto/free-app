// 근접 사진 확대 보기 (WU-14, 사용자 요청): 영수증 같은 근접 사진을 크게 들여다본다.
// - 마우스 휠·트랙패드 핀치(ctrl+휠): 커서 위치를 중심으로 1~5배
// - 터치 두 손가락 핀치, 끌기로 이동, 두 번 누르기(더블클릭)로 2.5배 ↔ 원래대로
// - 버튼(확대·축소·원래 크기)과 키보드(+ / - / 0, 방향키)
// 스타일은 element.style(CSSOM)로만 바꾼다 (CSP style-src 'self'에서 허용).

const MIN = 1;
const MAX = 5;
const STEP = 1.5;
const DOUBLE = 2.5;

export function createCloseupZoom({ stage, image, zoomIn, zoomOut, zoomReset }) {
  const z = { s: 1, x: 0, y: 0 };
  const pointers = new Map();
  let gesture = null;
  let lastTap = 0;

  function clamp() {
    z.s = Math.min(MAX, Math.max(MIN, z.s));
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    // 확대된 그림이 칸 밖으로 빠져 빈 곳이 생기지 않게
    z.x = Math.min(0, Math.max(W - W * z.s, z.x));
    z.y = Math.min(0, Math.max(H - H * z.s, z.y));
  }

  function apply() {
    clamp();
    image.style.transform = `translate(${z.x}px, ${z.y}px) scale(${z.s})`;
    stage.classList.toggle('zoomed', z.s > 1.01);
    zoomOut.disabled = z.s <= MIN + 0.01;
    zoomIn.disabled = z.s >= MAX - 0.01;
    zoomReset.disabled = z.s <= MIN + 0.01;
  }

  /** 칸 안의 점 (px, py)를 고정한 채로 배율을 s로 */
  function zoomAt(px, py, s) {
    const ns = Math.min(MAX, Math.max(MIN, s));
    z.x = px - ((px - z.x) / z.s) * ns;
    z.y = py - ((py - z.y) / z.s) * ns;
    z.s = ns;
    apply();
  }

  function local(e) {
    const r = stage.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  const center = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });

  function reset() {
    z.s = 1; z.x = 0; z.y = 0;
    pointers.clear();
    gesture = null;
    apply();
  }

  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = local(e);
    // ctrl+휠(트랙패드 핀치)은 delta가 작아서 더 민감하게
    const k = e.ctrlKey ? 0.01 : 0.001;
    zoomAt(p.x, p.y, z.s * Math.exp(-e.deltaY * k));
  }, { passive: false });

  stage.addEventListener('pointerdown', (e) => {
    try { stage.setPointerCapture(e.pointerId); } catch { /* 캡처가 안 돼도 끌기는 된다 */ }
    pointers.set(e.pointerId, local(e));
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      gesture = { kind: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y), s: z.s, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    } else if (pointers.size === 1) {
      const p = local(e);
      gesture = { kind: 'pan', start: p, x: z.x, y: z.y, moved: false };
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, local(e));
    if (gesture?.kind === 'pinch' && pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      z.x += mid.x - gesture.mid.x;
      z.y += mid.y - gesture.mid.y;
      gesture.mid = mid;
      zoomAt(mid.x, mid.y, gesture.s * (d / gesture.d));
    } else if (gesture?.kind === 'pan') {
      const p = local(e);
      const dx = p.x - gesture.start.x;
      const dy = p.y - gesture.start.y;
      if (Math.hypot(dx, dy) > 6) gesture.moved = true;
      z.x = gesture.x + dx;
      z.y = gesture.y + dy;
      apply();
    }
  });

  function end(e) {
    if (!pointers.has(e.pointerId)) return;
    const wasTap = gesture?.kind === 'pan' && !gesture.moved && pointers.size === 1;
    pointers.delete(e.pointerId);
    if (wasTap && e.type === 'pointerup') {
      const now = performance.now();
      if (now - lastTap < 320) {
        lastTap = 0;
        const p = local(e);
        if (z.s > 1.05) reset();
        else zoomAt(p.x, p.y, DOUBLE);
      } else lastTap = now;
    }
    if (pointers.size === 1) {
      const [p] = [...pointers.values()];
      gesture = { kind: 'pan', start: p, x: z.x, y: z.y, moved: true };
    } else if (pointers.size === 0) gesture = null;
  }
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  stage.addEventListener('dblclick', (e) => e.preventDefault());

  stage.addEventListener('keydown', (e) => {
    const c = center();
    const move = 40;
    if (e.key === '+' || e.key === '=') zoomAt(c.x, c.y, z.s * STEP);
    else if (e.key === '-' || e.key === '_') zoomAt(c.x, c.y, z.s / STEP);
    else if (e.key === '0') reset();
    else if (e.key === 'ArrowLeft') { z.x += move; apply(); }
    else if (e.key === 'ArrowRight') { z.x -= move; apply(); }
    else if (e.key === 'ArrowUp') { z.y += move; apply(); }
    else if (e.key === 'ArrowDown') { z.y -= move; apply(); }
    else return;
    e.preventDefault();
  });

  zoomIn.addEventListener('click', () => { const c = center(); zoomAt(c.x, c.y, z.s * STEP); });
  zoomOut.addEventListener('click', () => { const c = center(); zoomAt(c.x, c.y, z.s / STEP); });
  zoomReset.addEventListener('click', reset);

  apply();
  return { reset };
}
