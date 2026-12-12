// צלילים קצרים שנוצרים בדפדפן (Web Audio) — בלי קבצים. כבוי כברירת מחדל.
import { state } from './store.js';

let ac = null;
let hold = 0;

function ctx() {
  if (!state.sound) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ac || ac.state === 'closed') {
    try { ac = new AC(); } catch { return null; }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

// משחק ההקלטה ההפוכה משתיק את הצלילים כדי שלא ייכנסו להקלטה
export function holdSfx(on) {
  hold = Math.max(0, hold + (on ? 1 : -1));
}

// tone: [freq, startSec, durSec, type, gain, freqEnd?]
function tones(list) {
  const a = ctx();
  if (!a || hold) return;
  const t0 = a.currentTime + 0.01;
  for (const [f, s, d, type = 'sine', g = 0.18, f2] of list) {
    const o = a.createOscillator();
    const v = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t0 + s);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + s + d);
    v.gain.setValueAtTime(0.0001, t0 + s);
    v.gain.exponentialRampToValueAtTime(g, t0 + s + 0.012);
    v.gain.exponentialRampToValueAtTime(0.0001, t0 + s + d);
    o.connect(v).connect(a.destination);
    o.start(t0 + s);
    o.stop(t0 + s + d + 0.05);
  }
}

const RING = [];
for (let i = 0; i < 3; i++) {
  RING.push([1320, i * 0.32, 0.14, 'square', 0.08], [990, i * 0.32 + 0.15, 0.14, 'square', 0.08]);
}

const SOUNDS = {
  tap: [[1700, 0, 0.03, 'triangle', 0.08]],
  tick: [[1000, 0, 0.06, 'sine', 0.14]],
  ok: [[660, 0, 0.1, 'triangle', 0.16], [990, 0.09, 0.16, 'triangle', 0.16]],
  bad: [[220, 0, 0.32, 'sawtooth', 0.12, 110]],
  start: [[880, 0, 0.12, 'sine', 0.16], [1320, 0.1, 0.25, 'sine', 0.14]],
  shot: [[900, 0, 0.25, 'sine', 0.14, 160], [1568, 0.26, 0.4, 'triangle', 0.14]],
  timerEnd: RING,
};

export function sfx(name) {
  const s = SOUNDS[name];
  if (s) tones(s);
}

// הדלקה ראשונה של ההקשר נעשית מתוך לחיצה (דרישת דפדפן)
document.addEventListener('pointerdown', () => { if (state.sound) ctx(); }, { passive: true });

// צליל בודד (סיימון, פצצה וכו')
export function tone(freq, dur = 0.25, type = 'sine', gain = 0.16) {
  tones([[freq, 0, dur, type, gain]]);
}
