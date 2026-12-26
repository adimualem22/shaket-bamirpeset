// 🟡 כדור על מגש: שניכם מחזיקים את הטלפון ומגלגלים כדור למטרה בלי ליפול לחורים
import { h, clear, buzz, HAPTIC, btn } from '../core/ui.js';
import { intro, wait, canvasLoop, between, dragOnly } from './kit.js';

export const FW = 100;
export const FH = 130;
export const HOLE = 7.5;
export const BALL = 4.6;
const LIMIT = 45;
const MAX_FALLS = 3;
// שלושה מגשים, מהקל לקשה: s = התחלה, g = מטרה, o = חורים
export const TRAYS = [
  { s: [50, 118], g: [50, 14], o: [[50, 78], [22, 50], [78, 50], [50, 40]] },
  { s: [14, 118], g: [86, 14], o: [[38, 100], [14, 78], [62, 84], [40, 58], [86, 62], [62, 36], [18, 36], [40, 14]] },
  { s: [86, 118], g: [14, 14], o: [[60, 116], [86, 90], [38, 94], [64, 72], [14, 74], [40, 52], [88, 48], [64, 28], [18, 40], [40, 20]] },
];

export default {
  id: 'tray',
  emoji: '🟡',
  title: 'כדור על מגש',
  desc: 'שניכם מחזיקים את הטלפון ומטים ביחד. הכדור נפל לחור? שניכם שותים',
  start(ctx) {
    const root = ctx.root; let tilt = null; let falls = 0; let clean = 0;
    ctx.on(window, 'deviceorientation', (e) => { if (e.beta != null && e.gamma != null) tilt = { b: e.beta, g: e.gamma }; });
    function level(k) {
      if (k === TRAYS.length) { end(); return; }
      clear(root); const L = TRAYS[k]; const useTilt = !!tilt; let base = null; let over = false; let fell = 0; let t0 = null; const v = { x: 0, y: 0 }; const pos = { x: L.s[0], y: L.s[1] }; const inp = { x: 0, y: 0 }; let sink = null;
      ctx.dbg = { L, pos, inp, k, get useTilt() { return useTilt; }, get falls() { return falls; } };
      const say = h('div', { class: 'kit-score' }, h('span', null, `מגש ${k + 1} מתוך ${TRAYS.length}`), h('span', null, '🕳️ 0'), h('span', null, `⏱️ ${LIMIT}`)); const wrap = h('div', { class: 'canvas-wrap tray-c' });
      const go = btn(useTilt ? 'מחזיקים ישר? מתחילים 🟡' : 'מתחילים 🟡', () => { if (tilt) base = { ...tilt }; t0 = performance.now(); buzz(HAPTIC.start); go.remove(); }, 'primary huge block');
      root.append(say, wrap); if (!useTilt) root.append(h('div', { class: 'row' }, slider('x', 0, '↔'), slider('y', 1, '↕')), h('p', { class: 'center small muted' }, 'אין חיישן הטיה, אז מתחלקים: אחד מטה לצדדים, השני קדימה ואחורה.')); else root.append(h('p', { class: 'center small muted' }, 'כל אחד מחזיק בצד שלו. מטים בעדינות.')); root.append(go);
      function slider(axis, p, icon) { const dot = h('i'); const el = h('div', { class: `tilt p${p}` }, h('span', null, icon), dot); const mv = (e) => { const r = el.getBoundingClientRect(); const q = axis === 'x' ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height; inp[axis] = Math.max(-1, Math.min(1, q * 2 - 1)); dot.style.transform = axis === 'x' ? `translateX(${inp.x * r.width * 0.36}px)` : `translateY(${inp.y * r.height * 0.34}px)`; }; dragOnly(ctx, el); ctx.on(el, 'pointerdown', (e) => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch { /* */ } mv(e); }); ctx.on(el, 'pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') mv(e); }); ['pointerup', 'pointercancel'].forEach((t) => ctx.on(el, t, () => { inp[axis] = 0; dot.style.transform = ''; })); return el; }
      let last = 0;
      const loop = canvasLoop(ctx, wrap, (c, W, H, t) => {
        const dt = Math.min(0.04, last ? t - last : 0.016); last = t; const s = Math.min((W - 16) / FW, (H - 16) / FH);
        if (t0 != null && !over && !sink) {
          const el = (performance.now() - t0) / 1000; say.children[2].textContent = `⏱️ ${Math.max(0, Math.ceil(LIMIT - el))}`; if (el >= LIMIT) { finish(false); }
          const cl = (n) => Math.max(-1, Math.min(1, n)); const ax = base ? cl((tilt.g - base.g) / 14) : inp.x; const ay = base ? cl((tilt.b - base.b) / 14) : inp.y;
          v.x = (v.x + ax * 130 * dt) * (1 - 1.1 * dt); v.y = (v.y + ay * 130 * dt) * (1 - 1.1 * dt); pos.x += v.x * dt; pos.y += v.y * dt;
          ['x', 'y'].forEach((q) => { const m = q === 'x' ? FW : FH; if (pos[q] < BALL) { pos[q] = BALL; if (v[q] < -25) buzz(8); v[q] *= -0.35; } if (pos[q] > m - BALL) { pos[q] = m - BALL; if (v[q] > 25) buzz(8); v[q] *= -0.35; } });
          const o = L.o.find(([x, y]) => Math.hypot(pos.x - x, pos.y - y) < HOLE - 1); if (o) fall(o); else if (Math.hypot(pos.x - L.g[0], pos.y - L.g[1]) < HOLE) { sink = { x: L.g[0], y: L.g[1], t }; finish(true); }
        }
        paintTray(c, W, H, s, L, pos, sink, t);
      });
      async function fall(o) { sink = { x: o[0], y: o[1], t: performance.now() / 1000 }; fell += 1; falls += 1; say.children[1].textContent = `🕳️ ${fell}`; buzz(HAPTIC.bad); await wait(ctx, 750); if (over || !ctx.alive) return; if (fell >= MAX_FALLS) { finish(false); return; } pos.x = L.s[0]; pos.y = L.s[1]; v.x = 0; v.y = 0; sink = null; }
      async function finish(ok) { if (over) return; over = true; if (ok && !fell) clean += 1; buzz(ok ? HAPTIC.ok : HAPTIC.bad); say.children[2].textContent = ok ? '🎯 הגעתם!' : 'לא הפעם'; await wait(ctx, 1100); const n = fell + (ok ? 0 : 2); if (n) await ctx.drink({ title: ok ? 'הגעתם, אבל...' : '🕳️ המגש ניצח', winner: null, entries: [0, 1].map((p) => ({ p, sips: Math.min(5, n), reason: fell ? `נפלתם ${fell === 1 ? 'פעם אחת' : `${fell} פעמים`}` : 'נגמר הזמן' })) }); if (!ctx.alive) return; loop.stop(); if (k < TRAYS.length - 1) between(ctx, [h('div', { class: 'bigword' }, ok ? '👏' : '🟡'), h('h2', null, 'המגש הבא קשה יותר')], 'למגש הבא 🟡', () => level(k + 1)); else level(k + 1); }
    }
    function end() { ctx.finish({ title: falls ? `נפלתם ביחד ${falls === 1 ? 'פעם אחת' : `${falls} פעמים`}` : 'ידיים של מנתחים, בלי נפילה אחת', winner: null, entries: clean === 3 ? [] : [0, 1].map((p) => ({ p, sips: 1, reason: 'לחיים על שיתוף הפעולה' })) }); }
    intro(ctx, '🟡', ['מחזיקים את הטלפון ביחד, שטוח כמו מגש: אחד מכל צד.', 'מטים בעדינות ומגלגלים את הכדור אל הדגל. נפל לחור? שניכם שותים.'], 'שלושה מגשים. כאן אתם צוות אחד.', 'מרימים מגש 🟡', () => level(0));
  },
};
function paintTray(c, W, H, s, L, pos, sink, t) {
  c.save(); c.translate((W - FW * s) / 2, (H - FH * s) / 2); c.scale(s, s); const w = c.createLinearGradient(0, 0, FW, FH); w.addColorStop(0, '#8a5a34'); w.addColorStop(1, '#5a3820'); c.fillStyle = w; c.beginPath(); c.roundRect(0, 0, FW, FH, 6); c.fill(); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = 0.6; for (let i = 6; i < FW; i += 9) { c.beginPath(); c.moveTo(i, 1); c.bezierCurveTo(i + 3, 40, i - 3, 90, i + 1, FH - 1); c.stroke(); } c.strokeStyle = '#d9a441'; c.lineWidth = 2; c.beginPath(); c.roundRect(0, 0, FW, FH, 6); c.stroke();
  L.o.forEach(([x, y]) => { const q = c.createRadialGradient(x, y - 1.5, 1, x, y, HOLE); q.addColorStop(0, '#000'); q.addColorStop(0.85, '#0c0714'); q.addColorStop(1, '#3b2414'); c.fillStyle = q; c.beginPath(); c.arc(x, y, HOLE, 0, 7); c.fill(); });
  c.fillStyle = 'rgba(63,224,168,.28)'; c.beginPath(); c.arc(L.g[0], L.g[1], HOLE + 1 + Math.sin(t * 4), 0, 7); c.fill(); c.strokeStyle = '#3fe0a8'; c.lineWidth = 1; c.stroke(); c.font = '9px "Noto Color Emoji",system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🏁', L.g[0], L.g[1]);
  let r = BALL; let { x, y } = pos; if (sink) { const a = Math.min(1, Math.max(0, (t - sink.t) / 0.4)); x += (sink.x - x) * a; y += (sink.y - y) * a; r *= 1 - a * 0.75; } else { c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 1.5, y + 2.2, r, r * 0.9, 0, 0, 7); c.fill(); } const b = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); b.addColorStop(0, '#fff8d8'); b.addColorStop(0.4, '#ffd46b'); b.addColorStop(1, '#b07a12'); c.fillStyle = b; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore();
}
