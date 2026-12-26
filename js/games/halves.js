// ✂️ חצי־חצי: חותכים צורה בקו אחד לשני חלקים שווים
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, wait, canvasLoop, endBy, shuffle, dragOnly } from './kit.js';

const curve = (f, n = 72) => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
const pts = (s) => s.split(' ').map((q) => q.split(',').map(Number));
export const SHAPES = {
  egg: () => curve((a) => [Math.cos(a) * 34, Math.sin(a) * (Math.sin(a) > 0 ? 34 : 46)]),
  heart: () => curve((a) => [2.6 * 16 * Math.sin(a) ** 3, -2.6 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]),
  drop: () => curve((a) => [Math.sin(a) * Math.sin(a / 2) * 40, -Math.cos(a) * 44]),
  ell: () => pts('-36,-42 -4,-42 -4,8 38,8 38,42 -36,42'),
  arrow: () => pts('0,-46 40,-4 16,-4 16,44 -16,44 -16,-4 -40,-4'),
  bottle: () => pts('-9,-48 9,-48 9,-18 22,-4 22,46 -22,46 -22,-4 -9,-18'),
  fish: () => curve((a) => [Math.cos(a) * 34 - 8, Math.sin(a) * 24]).slice(4, 69).concat([[44, -26], [36, 0], [44, 26]]),
  pizza: () => [[0, 48], ...curve((a) => a, 1).flatMap(() => Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 - 0.55 + (i / 12) * 1.1; return [Math.cos(a) * 88, 48 + Math.sin(a) * 88]; }))],
  boot: () => pts('-28,-46 6,-46 6,10 38,22 42,44 -28,44'),
  mug: () => pts('-34,-36 16,-36 16,-22 42,-22 42,22 16,22 16,40 -34,40'),
  blob: (rnd = Math.random) => { const k = [2, 3, 4].map((n) => [n, 0.08 + rnd() * 0.13, rnd() * 6]); return curve((a) => { const r = 36 * (1 + k.reduce((s, [n, m, ph]) => s + m * Math.sin(n * a + ph), 0)); return [Math.cos(a) * r, Math.sin(a) * r]; }); },
  star: () => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 20 : 47; return [Math.cos(a) * r, Math.sin(a) * r]; }),
};
export const area = (P) => Math.abs(P.reduce((s, [x, y], i) => { const [a, b] = P[(i + 1) % P.length]; return s + x * b - a * y; }, 0) / 2);
// החלק של הצורה בצד אחד של הקו, באחוזים (0–100). עובד גם לצורות קעורות
export function share(P, a, b) {
  const nx = b[1] - a[1]; const ny = a[0] - b[0]; const side = (q) => (q[0] - a[0]) * nx + (q[1] - a[1]) * ny; const out = [];
  P.forEach((p, i) => { const q = P[(i + 1) % P.length]; const s = side(p); const t = side(q); if (s >= 0) out.push(p); if ((s > 0 && t < 0) || (s < 0 && t > 0)) { const u = s / (s - t); out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } });
  return out.length < 3 ? 0 : (area(out) / area(P)) * 100;
}
const rot = (P, a) => P.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
const fmt = (n) => (Math.round(n * 10) / 10).toFixed(1);

export default {
  id: 'halves',
  emoji: '✂️',
  title: 'חצי־חצי',
  desc: 'חותכים צורה בקו אחד לשני חלקים שווים. מי שפחות מדויק שותה',
  start(ctx) {
    const root = ctx.root; const score = [0, 0]; const first = ctx.starter(); const order = ['blob', ...shuffle(Object.keys(SHAPES).filter((k) => k !== 'blob')).slice(0, 3), 'blob'];
    function round(k) {
      const P = (() => { const a = rot(SHAPES[order[k]](), Math.random() * Math.PI * 2); const c = a.reduce((s, p) => [s[0] + p[0] / a.length, s[1] + p[1] / a.length], [0, 0]); return a.map(([x, y]) => [x - c[0], y - c[1]]); })();
      const turns = k % 2 ? [1 - first, first] : [first, 1 - first]; const cuts = [null, null]; let i = 0; let drag = null; let show = 0; let S = 3; let cx = 0; let cy = 0; let lock = false; clear(root);
      const who = h('h2', { class: 'center' }); const wrap = h('div', { class: 'canvas-wrap cut' }); const foot = h('p', { class: 'center small muted' }, 'קו אחד, מצד לצד. אין תיקונים.'); root.append(scoreLine(score, 3), who, wrap, foot);
      const paintWho = () => { const p = turns[i]; clear(who); who.append(h('span', { class: `who${p}` }, name(p)), g(p, ', חתוך לשניים', ', חתכי לשניים')); }; paintWho();
      ctx.dbg = { P, cuts, get S() { return S; }, get c() { return [cx, cy]; }, get turn() { return turns[i]; } };
      const at = (e) => { const r = wrap.getBoundingClientRect(); return [(e.clientX - r.left - cx) / S, (e.clientY - r.top - cy) / S]; };
      dragOnly(ctx, wrap);
      ctx.on(wrap, 'pointerdown', (e) => { e.preventDefault(); if (lock || drag) return; try { wrap.setPointerCapture(e.pointerId); } catch { /* */ } drag = { id: e.pointerId, a: at(e), b: at(e) }; });
      ctx.on(wrap, 'pointermove', (e) => { if (drag && e.pointerId === drag.id) drag.b = at(e); });
      ctx.on(wrap, 'pointercancel', () => { drag = null; });
      ctx.on(wrap, 'pointerup', async (e) => {
        if (!drag || e.pointerId !== drag.id) return; const { a, b } = drag; drag = null; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 14) { foot.textContent = 'קו קצר מדי, עוד פעם'; return; } const s = share(P, a, b); if (s < 2 || s > 98) { foot.textContent = 'הקו לא עבר בצורה, עוד פעם'; buzz(HAPTIC.bad); return; }
        const p = turns[i]; cuts[p] = { a, b, s: Math.max(s, 100 - s) }; buzz(HAPTIC.ok); if (i === 0) { i = 1; lock = true; clear(who); who.append('נשמר. התוצאה בסוף 🤫'); await wait(ctx, 700); lock = false; foot.textContent = 'קו אחד, מצד לצד. אין תיקונים.'; paintWho(); return; }
        lock = true; const e0 = cuts[0].s - 50; const e1 = cuts[1].s - 50; const w = Math.abs(e0 - e1) < 0.05 ? null : e0 < e1 ? 0 : 1; show = 1; clear(who); who.append(w == null ? 'תיקו מושלם!' : `${name(w)} ${g(w, 'דייק', 'דייקה')} יותר`);
        clear(foot); [0, 1].forEach((q) => foot.append(h('div', { class: `who${q}`, style: { fontSize: '17px' } }, `${name(q)}: ${fmt(cuts[q].s)} / ${fmt(100 - cuts[q].s)}`))); await wait(ctx, 2300); if (w != null) score[w] += 1;
        const gap = Math.abs(e0 - e1); const l = 1 - w; await ctx.drink({ title: w == null ? 'אותו דיוק בדיוק' : `✂️ ${name(w)} ${g(w, 'חתך', 'חתכה')} מדויק יותר`, winner: w, entries: w == null ? [0, 1].map((q) => ({ p: q, sips: 1, reason: 'תיקו' })) : [{ p: l, sips: gap < 2 ? 1 : gap < 6 ? 2 : gap < 12 ? 3 : 4, alt: gap >= 6, reason: `פער של ${fmt(gap)} אחוז` }] });
        if (!ctx.alive) return; loop.stop(); if (score[0] === 3 || score[1] === 3 || k === 4) endBy(ctx, 'חצי־חצי', score, 2); else round(k + 1);
      });
      const loop = canvasLoop(ctx, wrap, (c, W, H) => {
        S = Math.min(W, H) / 124; cx = W / 2; cy = H / 2; c.save(); c.translate(cx, cy); c.scale(S, S); const gr = c.createLinearGradient(-40, -40, 40, 40); gr.addColorStop(0, '#ffd46b'); gr.addColorStop(1, '#ff8a5c'); c.fillStyle = gr; c.beginPath(); P.forEach(([x, y], q) => (q ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1; c.stroke();
        const line = (a, b, col, far) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const ux = (b[0] - a[0]) / d; const uy = (b[1] - a[1]) / d; const L = far ? 140 : 0; c.strokeStyle = col; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(a[0] - ux * L, a[1] - uy * L); c.lineTo(b[0] + ux * L, b[1] + uy * L); c.stroke(); };
        if (drag) { c.setLineDash([3, 3]); line(drag.a, drag.b, 'rgba(255,255,255,.45)', true); c.setLineDash([]); line(drag.a, drag.b, '#fff', false); } if (show) { line(cuts[0].a, cuts[0].b, '#1f7fd0', true); line(cuts[1].a, cuts[1].b, '#c2286a', true); } c.restore();
      });
    }
    intro(ctx, '✂️', ['על המסך צורה. כל אחד בתורו חותך אותה בקו ישר אחד, הכי קרוב לחצי־חצי.', 'התוצאות נחשפות רק אחרי ששניכם חתכתם.'], 'ראשון לשלושה. ככל שהפער גדול יותר, שותים יותר.', 'חותכים ✂️', () => round(0));
  },
};
