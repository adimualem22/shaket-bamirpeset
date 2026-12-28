// 🤼 סומו: לחיצה ארוכה טוענת, שחרור הודף. מי שיוצא מהזירה שותה
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, canvasLoop, wait, endBy, dragOnly } from './kit.js';

export const R = 0.17; const LIMIT = 30; const FULL = 0.9; const TIRED = 1.7;
// ציר אחד: 1 = קצה הזירה של שחקן 0 (למטה), 1- = הקצה של שחקן 1. w = [{y, v, c}]; c = טעינה (0 = לא לוחץ)
export function stepSumo(w, dt) {
  w.forEach((s, p) => { const d = p ? 1 : -1; if (!s.c && s.rest <= 0) s.y += d * 0.1 * dt; s.y += s.v * dt; s.v *= Math.exp(-3.4 * dt); if (s.rest > 0) s.rest -= dt; });
  const gap = w[0].y - w[1].y - 2 * R; if (gap >= 0) return false;
  w[0].y -= gap / 2; w[1].y += gap / 2; const rel = w[1].v - w[0].v; if (rel < 0.05) return false; // rel > 0 = מתקרבים
  const f = [Math.max(0, -w[0].v), Math.max(0, w[1].v)]; const soft = (s) => (s.c ? 1.45 : 1); const a = f[1] * soft(w[0]); const b = f[0] * soft(w[1]); const net = a - b * 1; // מי שטוען באמצע פחות יציב
  w[0].v = net * 0.95 + rel * 0.06; w[1].v = net * 0.95 - rel * 0.06; return rel > 0.5;
}
export const power = (held) => (held >= TIRED ? 0 : 0.55 + Math.min(1, held / FULL) * 1.45);

export default {
  id: 'sumo', emoji: '🤼', title: 'סומו', desc: 'כפתור אחד לכל אחד: מחזיקים, משחררים, הודפים מהזירה', full: true,
  start(ctx) {
    const pts = [0, 0]; let rounds = 0;
    function round() {
      ctx.setFull(true); clear(ctx.root); let st = 'ready'; let last = 0; let t0 = 0; let shake = 0; let msg = '3'; const w = [{ y: 0.42, v: 0, c: 0, rest: 0 }, { y: -0.42, v: 0, c: 0, rest: 0 }]; const ids = [null, null];
      const area = h('div', { class: 'sumo-ring' }); const hint = [0, 1].map((p) => h('div', { class: 'sumo-say' }, 'להחזיק = כוח')); const pad = [0, 1].map((p) => h('div', { class: `sumo-pad h${p} ${p ? 'flip' : ''}` }, h('div', { class: `who${p}` }, h('b', null, name(p))), h('div', { class: 'sumo-bar' }, h('i')), hint[p])); const box = h('div', { class: 'sumo' }, pad[1], area, pad[0]); ctx.root.append(box); dragOnly(ctx, box); ctx.dbg = { w, get st() { return st; } };
      const release = (p) => { const held = w[p].c; w[p].c = 0; pad[p].classList.remove('hold'); if (st !== 'run' || !held) return; const f = power(held); if (!f) { hint[p].textContent = 'החזקת יותר מדי 😮‍💨'; w[p].rest = 0.5; buzz(20); return; } w[p].v += (p ? 1 : -1) * f; w[p].rest = 0.25; hint[p].textContent = held > FULL * 0.9 ? 'מכה מלאה! 💥' : 'דחיפה'; };
      [0, 1].forEach((p) => { ctx.on(pad[p], 'pointerdown', (e) => { e.preventDefault(); if (st !== 'run' || ids[p] != null || w[p].rest > 0) return; ids[p] = e.pointerId; w[p].c = 0.0001; pad[p].classList.add('hold'); try { pad[p].setPointerCapture(e.pointerId); } catch { /* */ } }); ['pointerup', 'pointercancel'].forEach((t) => ctx.on(pad[p], t, (e) => { if (ids[p] === e.pointerId) { ids[p] = null; release(p); } })); ctx.on(pad[p], 'contextmenu', (e) => e.preventDefault()); });
      const loop = canvasLoop(ctx, area, (c, W, H, t) => {
        const dt = Math.min(0.04, last ? t - last : 0.016); last = t; if (st === 'run') { if (!t0) t0 = t; [0, 1].forEach((p) => { if (w[p].c) w[p].c += dt; }); for (let i = 0; i < 4; i++) if (stepSumo(w, dt / 4)) { shake = 1; buzz(35); } if (w[0].y > 1) done(1); else if (w[1].y < -1) done(0); else if (t - t0 > LIMIT) done(Math.abs(w[0].y + w[1].y) < 0.04 ? null : w[0].y + w[1].y < 0 ? 0 : 1); }
        [0, 1].forEach((p) => { const k = w[p].c >= TIRED ? 0.1 : Math.min(1, w[p].c / FULL); pad[p].querySelector('.sumo-bar i').style.width = `${k * 100}%`; pad[p].classList.toggle('tired', w[p].c > TIRED * 0.8); }); shake *= 0.86; paint(c, W, H, t, w, shake, msg);
      });
      async function done(p) { if (st === 'done') return; st = 'done'; rounds += 1; if (p != null) { pts[p] += 1; w[1 - p].out = true; } msg = p == null ? 'תיקו' : 'בחוץ!'; buzz(HAPTIC.timerEnd); await wait(ctx, 1300); await ctx.drink({ title: p == null ? '🤼 אף אחד לא נפל' : `🤼 ${name(p)} ${g(p, 'הדף', 'הדפה')} החוצה`, winner: p, entries: p == null ? [0, 1].map((q) => ({ p: q, sips: 2, reason: 'תיקו בזירה' })) : [{ p: 1 - p, sips: 3, alt: true, reason: 'יצאת מהזירה' }] }); if (!ctx.alive) return; loop.stop(); if (pts[0] === 2 || pts[1] === 2 || rounds >= 5) endBy(ctx, 'סומו', pts, 2); else round(); }
      (async () => { for (const s of ['3', '2', '1']) { msg = s; buzz(20); await wait(ctx, 650); if (!ctx.alive) return; } msg = ''; buzz(HAPTIC.start); st = 'run'; })();
    }
    intro(ctx, '🤼', ['הטלפון על השולחן ביניכם, משטח אחד לכל אחד. מחזיקים כדי לצבור כוח, ומשחררים כדי להסתער.', 'בזמן שטוענים פחות יציבים, אז מי שמכה ברגע הנכון הודף חזק יותר. להחזיק יותר מדי? הכוח נגמר.'], 'ראשון לשתי הפלות מהזירה.', 'לזירה 🤼', round);
  },
};
function paint(c, W, H, t, w, shake, msg) {
  const S = Math.min(W * 0.46, H * 0.47); const cx = W / 2 + Math.sin(t * 90) * shake * 5; const cy = H / 2; c.fillStyle = '#5b3a22'; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < H; y += 26) c.fillRect(0, y, W, 2);
  c.fillStyle = '#e9c48c'; c.beginPath(); c.arc(cx, cy, S, 0, 7); c.fill(); c.strokeStyle = '#fff4dc'; c.lineWidth = 9; c.stroke(); c.strokeStyle = '#a5794a'; c.lineWidth = 2; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5; [-0.12, 0.12].forEach((k) => { c.beginPath(); c.moveTo(cx - S * 0.14, cy + S * k); c.lineTo(cx + S * 0.14, cy + S * k); c.stroke(); });
  w.forEach((s, p) => { const d = p ? 1 : -1; const y = cy + s.y * S; const r = S * R * (s.out ? 0.85 : 1); const sq = s.c ? Math.min(1, s.c / FULL) : 0; const jit = sq > 0.9 ? Math.sin(t * 60) * 2 : 0; c.save(); c.translate(cx + jit, y - d * sq * r * 0.25); if (p) c.rotate(Math.PI); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(4, 6, r * 1.15, r, 0, 0, 7); c.fill();
    c.fillStyle = '#e8ab7f'; [-1, 1].forEach((k) => { c.beginPath(); c.ellipse(k * r * 0.95, -r * (0.55 - sq * 0.5), r * 0.28, r * 0.42, k * 0.35, 0, 7); c.fill(); }); c.fillStyle = '#f3bd92'; c.beginPath(); c.ellipse(0, 0, r * (1.12 + sq * 0.08), r * (1 - sq * 0.12), 0, 0, 7); c.fill(); c.strokeStyle = p ? '#ff3f7d' : '#1f9cf0'; c.lineWidth = r * 0.26; c.beginPath(); c.arc(0, 0, r * 0.86, 0.35, Math.PI - 0.35); c.stroke(); c.fillStyle = '#f3bd92'; c.beginPath(); c.arc(0, -r * 0.12, r * 0.52, 0, 7); c.fill(); c.fillStyle = '#231815'; c.beginPath(); c.arc(0, -r * 0.05, r * 0.46, 0, 7); c.fill(); c.beginPath(); c.arc(0, r * 0.18, r * 0.2, 0, 7); c.fill(); c.fillStyle = p ? '#ff3f7d' : '#1f9cf0'; c.beginPath(); c.arc(0, r * 0.18, r * 0.09, 0, 7); c.fill(); c.restore(); });
  if (msg) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${msg.length > 2 ? 38 : 62}px system-ui`; [1, -1].forEach((k) => { c.save(); c.translate(W / 2 + k * W * (msg.length > 2 ? 0 : 0.3), cy + k * (msg.length > 2 ? S * 0.32 : 0)); if (k < 0) c.rotate(Math.PI); c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.65)'; c.strokeText(msg, 0, 0); c.fillStyle = '#ffd46b'; c.fillText(msg, 0, 0); c.restore(); }); }
}
