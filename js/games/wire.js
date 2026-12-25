// ⚡ הקיר החשמלי: מעבירים כדור במסדרון שנהיה צר. נגעת בקיר? רטט, שלוק, וחזרה לנקודת הביקורת
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, canvasLoop, wait } from './kit.js';

const LIMIT = 60;
const R = 8;
const N = 420;

// מסלול מתפתל ביחידות 0..1, מלמטה למעלה
export function makePath(rnd = Math.random) {
  const pts = [[0.5, 1]]; let s = rnd() < 0.5 ? 0 : 1; const rows = 6;
  for (let i = 1; i < rows; i++) { pts.push([s ? 0.8 + rnd() * 0.12 : 0.08 + rnd() * 0.12, 1 - i / rows]); s = 1 - s; }
  pts.push([0.5, 0]);
  const at = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))]; const out = [];
  for (let k = 0; k <= N; k++) { const u = (k / N) * (pts.length - 1); const i = Math.min(pts.length - 2, Math.floor(u)); const t = u - i; const p = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((d) => 0.5 * (2 * p[1][d] + (p[2][d] - p[0][d]) * t + (2 * p[0][d] - 5 * p[1][d] + 4 * p[2][d] - p[3][d]) * t * t + (3 * p[1][d] - p[0][d] - 3 * p[2][d] + p[3][d]) * t * t * t))); }
  return out;
}
export const halfWidth = (k) => 27 - 12 * (k / N);
export function wireResult(hits, time) {
  const w = hits[0] !== hits[1] ? (hits[0] < hits[1] ? 0 : 1) : Math.abs(time[0] - time[1]) < 0.05 ? null : time[0] < time[1] ? 0 : 1;
  const entries = [0, 1].filter((p) => hits[p]).map((p) => ({ p, sips: Math.min(6, hits[p]), reason: `${hits[p]} נגיעות בקיר` }));
  if (w != null) entries.push({ p: 1 - w, sips: 2, alt: true, reason: hits[0] === hits[1] ? 'אותן נגיעות, אבל לאט יותר' : 'יותר נגיעות' });
  return { winner: w, entries };
}

export default {
  id: 'wire',
  emoji: '⚡',
  title: 'הקיר החשמלי',
  desc: 'מעבירים כדור במסדרון שנהיה צר יותר. כל נגיעה בקיר: רטט ושלוק',
  start(ctx) {
    const root = ctx.root;
    const path = makePath();
    const first = ctx.starter();
    const hits = [0, 0]; const time = [0, 0];

    async function turn(k) {
      if (k === 2) { const r = wireResult(hits, time); ctx.finish({ title: `${name(0)}: ${hits[0]} נגיעות, ${time[0].toFixed(1)} שנ׳ · ${name(1)}: ${hits[1]} נגיעות, ${time[1].toFixed(1)} שנ׳`, winner: r.winner, entries: r.entries }); return; }
      const p = k ? 1 - first : first;
      await passPhone(root, p, 'גוררים אצבע בכל מקום על המסך, והכדור זז איתה. אפשר להרים ולהמשיך.');
      if (!ctx.alive) return;
      clear(root);
      const info = h('div', { class: 'kit-score' }, h('span', { class: `who${p}` }, name(p)), h('span', null, '⚡ 0'), h('span', null, '0.0'));
      const wrap = h('div', { class: 'canvas-wrap wire' });
      root.append(info, wrap);
      let W = 0; let H = 0; let P = []; let k0 = 0; let cp = 0; let ball = null; let t0 = null; let flash = 0; let over = false; let pid = null; let lx = 0; let ly = 0;
      const lay = (w, hh) => { if (w === W && hh === H) return; W = w; H = hh; P = path.map(([x, y]) => [34 + x * (W - 68), 40 + y * (H - 80)]); ball = [...P[k0]]; ctx.dbg = { P, wrap, get k() { return k0; }, get ball() { return ball; } }; };
      const zap = () => { hits[p] += 1; flash = 1; buzz(HAPTIC.bad); info.children[1].textContent = `⚡ ${hits[p]}`; k0 = cp; ball = [...P[k0]]; pid = null; };
      const nudge = (dx, dy) => {
        const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
        for (let i = 0; i < n; i++) {
          ball[0] += dx / n; ball[1] += dy / n;
          let bd = 1e9; let bk = k0; for (let q = Math.max(0, k0 - 14); q <= Math.min(N, k0 + 14); q++) { const d = Math.hypot(P[q][0] - ball[0], P[q][1] - ball[1]); if (d < bd) { bd = d; bk = q; } }
          if (bd > halfWidth(bk) - R) { zap(); return; }
          k0 = bk; const c = Math.floor(k0 / (N / 5)) * (N / 5); if (c > cp && c < N) { cp = c; buzz(HAPTIC.tap); }
          if (k0 >= N - 3) { finish(); return; }
        }
      };
      ctx.on(wrap, 'pointerdown', (e) => { e.preventDefault(); if (over) return; pid = e.pointerId; try { wrap.setPointerCapture(pid); } catch { /* */ } lx = e.clientX; ly = e.clientY; if (t0 == null) { t0 = performance.now(); buzz(HAPTIC.start); } });
      ctx.on(wrap, 'pointermove', (e) => { if (e.pointerId !== pid || over || !ball) return; const dx = e.clientX - lx; const dy = e.clientY - ly; lx = e.clientX; ly = e.clientY; nudge(dx, dy); });
      ['pointerup', 'pointercancel'].forEach((ev) => ctx.on(wrap, ev, (e) => { if (e.pointerId === pid) pid = null; }));
      const loop = canvasLoop(ctx, wrap, (c, w, hh, t) => {
        lay(w, hh);
        const el = t0 == null ? 0 : (performance.now() - t0) / 1000;
        if (!over) info.children[2].textContent = el.toFixed(1);
        if (el >= LIMIT && !over) { hits[p] += 2; finish(true); }
        flash = Math.max(0, flash - 0.05);
        paint(c, w, hh, t, P, k0, cp, ball, flash);
      });
      async function finish(late) { if (over) return; over = true; time[p] = Math.min(LIMIT, (performance.now() - t0) / 1000); info.children[2].textContent = late ? 'נגמר הזמן' : `✔ ${time[p].toFixed(1)}`; buzz(late ? HAPTIC.bad : HAPTIC.ok); await wait(ctx, 1200); loop.stop(); if (k === 0) { clear(root); root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, `⚡ ${hits[p]}`), h('h2', null, `${name(p)} ${g(p, 'סיים', 'סיימה')} תוך ${time[p].toFixed(1)} שניות`), h('p', { class: 'muted' }, `עכשיו ${name(1 - p)}, באותו מסלול בדיוק.`)), btn('ממשיכים ⚡', () => turn(1), 'primary huge block')); } else turn(2); }
    }

    intro(ctx, '⚡', ['כל אחד בתורו מעביר את הכדור מלמטה עד למעלה, בלי לגעת בקירות. המסדרון נהיה צר יותר ויותר.', 'נגיעה בקיר: רטט, שלוק, וחזרה לנקודת הביקורת האחרונה.'], 'אותו מסלול לשניכם. פחות נגיעות מנצח, ובתיקו מי שמהיר יותר.', 'מתחשמלים ⚡', () => turn(0));
  },
};

function paint(c, W, H, t, P, k0, cp, ball, flash) {
  if (!P.length) return;
  c.fillStyle = `rgb(${14 + flash * 120},${11 + flash * 6},${34 + flash * 10})`; c.fillRect(0, 0, W, H);
  const tube = (extra, style) => { c.strokeStyle = style; c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i < N; i += 14) { c.lineWidth = halfWidth(i + 7) * 2 + extra; c.beginPath(); c.moveTo(P[i][0], P[i][1]); for (let q = i + 1; q <= Math.min(N, i + 15); q++) c.lineTo(P[q][0], P[q][1]); c.stroke(); } };
  tube(16, `rgba(90,190,255,${0.16 + 0.06 * Math.sin(t * 9)})`); tube(6, flash > 0.1 ? '#ff4f6e' : '#6fd2ff'); tube(0, '#171238');
  // ניצוצות על הקיר
  for (let i = 0; i < 7; i++) { const q = Math.floor((Math.sin(t * 1.7 + i * 9.1) * 0.5 + 0.5) * (N - 8)) + 3; const a = P[q]; const b = P[q + 3]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const s = i % 2 ? 1 : -1; const hw = halfWidth(q) + 2; const x = a[0] - ((b[1] - a[1]) / l) * hw * s; const y = a[1] + ((b[0] - a[0]) / l) * hw * s; c.strokeStyle = '#e9fbff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); for (let z = 0; z < 3; z++) c.lineTo(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18); c.stroke(); }
  for (let i = 1; i < 5; i++) { const q = P[(i * N) / 5]; c.fillStyle = (i * N) / 5 <= cp ? '#5df0a5' : 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(q[0], q[1], 4.5, 0, 7); c.fill(); }
  c.font = '24px "Noto Color Emoji",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('🏁', P[N][0], P[N][1]);
  const gr = c.createRadialGradient(ball[0], ball[1], 1, ball[0], ball[1], 22); gr.addColorStop(0, 'rgba(255,230,150,.9)'); gr.addColorStop(1, 'rgba(255,180,60,0)'); c.fillStyle = gr; c.beginPath(); c.arc(ball[0], ball[1], 22, 0, 7); c.fill(); c.fillStyle = '#fff2c4'; c.beginPath(); c.arc(ball[0], ball[1], R, 0, 7); c.fill();
}
