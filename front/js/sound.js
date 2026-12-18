// 효과음: 외부 음원 파일 없이 Web Audio로 만든다 (PRD 4.9). 배경음은 넣지 않는다 (2026-12-18 사용자 결정).
// 브라우저 자동 재생 제한 때문에 첫 클릭·키 입력 뒤에 시작한다.
// 끄고 켠 설정은 localStorage에 기억한다.

const MUTE_KEY = 'sound_muted_v1';
const MASTER_VOLUME = 0.8;

let ctx = null;
let master = null;
let muted = readMuted();
const listeners = new Set();

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export const isMuted = () => muted;

/** 소리 켜짐/꺼짐이 바뀌면 부른다 (버튼 글자 갱신용). */
export function onMuteChange(fn) {
  listeners.add(fn);
}

export function setMuted(value) {
  muted = Boolean(value);
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    /* 저장할 수 없어도 이번 화면에서는 동작 */
  }
  if (muted) {
    if (master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    if (ctx) setTimeout(() => muted && ctx.state === 'running' && ctx.suspend(), 200);
  } else {
    unlock();
  }
  for (const fn of listeners) fn(muted);
}

export const toggleMuted = () => setMuted(!muted);

/** 사용자 동작(클릭 등) 안에서 불러야 소리가 난다. 여러 번 불러도 된다. */
export function unlock() {
  if (muted) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  master.gain.setTargetAtTime(MASTER_VOLUME, ctx.currentTime, 0.05);
}

/** 문서의 첫 사용자 동작에서 자동으로 소리를 연다. */
export function unlockOnFirstGesture() {
  const once = () => {
    unlock();
    window.removeEventListener('pointerdown', once, true);
    window.removeEventListener('keydown', once, true);
  };
  window.addEventListener('pointerdown', once, true);
  window.addEventListener('keydown', once, true);
}

// ---- 효과음 재료 ----

function noiseBuffer(seconds) {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // 핑크 노이즈 근사 (Paul Kellet 방식 단순형)
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + white * 0.099046;
    b1 = 0.963 * b1 + white * 0.2965164;
    b2 = 0.57 * b2 + white * 1.0526913;
    data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.2;
  }
  return buffer;
}

// ---- 효과음 ----

function tone(freq, start, duration, { type = 'sine', volume = 0.12, glideTo } = {}) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function whoosh(duration = 0.35, volume = 0.12) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(duration + 0.1);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(500, t);
  bp.frequency.exponentialRampToValueAtTime(2600, t + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + duration * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  src.connect(bp).connect(g).connect(master);
  src.start(t);
  src.stop(t + duration + 0.1);
}

const EFFECTS = {
  click: () => tone(1800, 0, 0.05, { type: 'triangle', volume: 0.05 }),
  host: () => {
    whoosh(0.4, 0.08);
    tone(659, 0.05, 0.35, { volume: 0.07 });
    tone(988, 0.16, 0.45, { volume: 0.06 });
  },
  yes: () => {
    tone(523, 0, 0.25, { type: 'triangle', volume: 0.09 });
    tone(784, 0.12, 0.4, { type: 'triangle', volume: 0.09 });
  },
  no: () => {
    tone(392, 0, 0.28, { type: 'triangle', volume: 0.09 });
    tone(262, 0.14, 0.42, { type: 'triangle', volume: 0.09 });
  },
  partial: () => {
    tone(523, 0, 0.25, { type: 'triangle', volume: 0.08 });
    tone(587, 0.14, 0.4, { type: 'triangle', volume: 0.08 });
  },
  irrelevant: () => tone(330, 0, 0.35, { type: 'sine', volume: 0.07, glideTo: 300 }),
  hint: () => {
    [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.9, { volume: 0.05 }));
  },
  open: () => whoosh(0.3, 0.1),
  close: () => tone(700, 0, 0.12, { type: 'sine', volume: 0.04, glideTo: 450 }),
  verdict: () => {
    [262, 330, 392, 523].forEach((f, i) => tone(f, i * 0.14, 1.2, { type: 'triangle', volume: 0.06 }));
  },
};

/** 효과음 재생. 꺼져 있거나 아직 열리지 않았으면 조용히 넘어간다. */
export function play(name) {
  if (muted || !ctx || ctx.state !== 'running') return;
  const fx = EFFECTS[name];
  if (fx) fx();
}
