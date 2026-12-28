// 🍹 הברמן: רואים צבע של קוקטייל 3 שניות, וכל אחד מוזג אותו מהזיכרון. הרחוק יותר שותה
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, wait, endBy, between } from './kit.js';

const ROUNDS = 3; const LOOK = 3;
const BOTTLES = [['גרנדין', '#e3203b'], ['אננס', '#ffd21f'], ['קוראסאו', '#1f6fe0'], ['קוקוס', '#ffffff']];
// ערבוב כמו בצבעי מים: אדום־צהוב־כחול, ולבן מבהיר
const CUBE = [[1, 1, 1], [0.163, 0.373, 0.76], [1, 0.9, 0.08], [0.05, 0.62, 0.24], [0.92, 0.1, 0.18], [0.48, 0.08, 0.55], [1, 0.48, 0.05], [0.24, 0.13, 0.07]]; // אינדקס: אדום*4 + צהוב*2 + כחול
export function mix(v) {
  const s = v[0] + v[1] + v[2] + v[3]; if (!s) return [1, 1, 1]; const m = Math.max(v[0], v[1], v[2]) || 1; const k = (v[0] + v[1] + v[2]) / s; const q = v.slice(0, 3).map((x) => x / m); const out = [0, 0, 0];
  for (let i = 0; i < 8; i++) { const w = ((i & 4) ? q[0] : 1 - q[0]) * ((i & 2) ? q[1] : 1 - q[1]) * ((i & 1) ? q[2] : 1 - q[2]); CUBE[i].forEach((c, j) => { out[j] += c * w; }); }
  return out.map((c) => c * k + (1 - k));
}
export const rgb = (c) => `rgb(${c.map((x) => Math.round(x * 255)).join(',')})`;
function lab(c) { const [r, gr, b] = c.map((x) => (x > 0.04045 ? ((x + 0.055) / 1.055) ** 2.4 : x / 12.92)); const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116); const X = f((0.4124 * r + 0.3576 * gr + 0.1805 * b) / 0.95047); const Y = f(0.2126 * r + 0.7152 * gr + 0.0722 * b); const Z = f((0.0193 * r + 0.1192 * gr + 0.9505 * b) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }
export function match(a, b) { const p = lab(a); const q = lab(b); return Math.max(0, Math.round(100 - Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 0.85)); }
// מתכון: שני צבעים או שלושה, בחלקים שונים, ותמיד קצת קוקוס או בלי
function recipe(last) {
  for (;;) { const v = [0, 0, 0, 0]; const a = Math.floor(Math.random() * 3); const b = (a + 1 + Math.floor(Math.random() * 2)) % 3; v[a] = 2 + Math.floor(Math.random() * 5); v[b] = 1 + Math.floor(Math.random() * 4); v[3] = Math.floor(Math.random() * 5); if (!last || match(mix(v), mix(last)) < 70) return v; }
}
const glass = (cls = '') => { const liq = h('i'); const el = h('div', { class: `bar-glass ${cls}` }, liq); return { el, set(v, full) { liq.style.height = `${Math.round(full * 100)}%`; liq.style.background = rgb(mix(v)); } }; };

export default {
  id: 'barman', emoji: '🍹', title: 'הברמן', desc: 'רואים צבע של קוקטייל 3 שניות, ומוזגים אותו מהזיכרון',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const pts = [0, 0]; let last = null;
    async function round(i) {
      const goal = recipe(last); last = goal; const made = [null, null]; const order = i % 2 ? [1 - first, first] : [first, 1 - first]; ctx.dbg = { goal };
      clear(root); const gl = glass('big'); gl.set(goal, 1); const cnt = h('div', { class: 'bigword' }, '👀'); root.append(scoreLine(pts, 2), h('div', { class: 'card stack center' }, h('b', null, `קוקטייל ${i + 1} מתוך ${ROUNDS}`), gl.el, cnt));
      for (let s = LOOK; s > 0; s--) { cnt.textContent = String(s); buzz(12); await wait(ctx, 1000); if (!ctx.alive) return; }
      for (const p of order) { await passPhone(root, p, 'מוזגים את אותו צבע מהזיכרון. השני לא מציץ!'); if (!ctx.alive) return; made[p] = await pour(p); if (!ctx.alive) return; }
      const sc = made.map((v) => match(mix(v), mix(goal))); const w = sc[0] === sc[1] ? null : sc[0] > sc[1] ? 0 : 1; if (w != null) pts[w] += 1; buzz(HAPTIC.timerEnd);
      const cell = (title, v, foot, cls) => { const x = glass(); x.set(v, 1); return h('div', { class: `bar-cell ${cls}` }, h('b', null, title), x.el, h('span', null, foot)); };
      between(ctx, [h('h2', null, w == null ? 'תיקו מדויק!' : `${name(w)} ${g(w, 'קרוב', 'קרובה')} יותר 🍹`), h('div', { class: 'bar-row' }, cell(name(0), made[0], `${sc[0]}%`, 'who0'), cell('המקור', goal, '🎯', ''), cell(name(1), made[1], `${sc[1]}%`, 'who1'))], 'ממשיכים', async () => {
        await ctx.drink({ title: `🍹 ${name(0)} ${sc[0]}% · ${name(1)} ${sc[1]}%`, winner: w, entries: w == null ? [0, 1].map((p) => ({ p, sips: 1, reason: 'אותו דיוק בדיוק' })) : [{ p: 1 - w, sips: sc[w] - sc[1 - w] > 25 ? 3 : 2, alt: true, reason: sc[w] - sc[1 - w] > 25 ? 'רחוק מאוד מהצבע' : 'פחות מדויק' }] }); if (!ctx.alive) return; if (i + 1 < ROUNDS) round(i + 1); else endBy(ctx, 'הברמן', pts, 2);
      });
    }
    function pour(p) {
      return new Promise((res) => {
        clear(root); let v = [0, 0, 0, 0]; let hold = -1; let lastT = 0; const gl = glass('big'); const sum = () => v.reduce((a, b) => a + b, 0); const MAX = 14; const ok = btn('זה הצבע ✋', () => { hold = -1; on = false; res(v); }, 'primary huge block'); ok.disabled = true; let on = true;
        const draw = () => { gl.set(v, sum() / MAX); ok.disabled = sum() < 1; }; const row = h('div', { class: 'bar-bottles' });
        BOTTLES.forEach(([n, col], k) => { const b = h('button', { type: 'button', class: 'bar-bottle' }, h('i'), n); b.style.setProperty('--c', col); ctx.on(b, 'pointerdown', (e) => { e.preventDefault(); hold = k; lastT = 0; try { b.setPointerCapture(e.pointerId); } catch { /* */ } buzz(12); }); ['pointerup', 'pointercancel'].forEach((t) => ctx.on(b, t, () => { hold = -1; })); ctx.on(b, 'contextmenu', (e) => e.preventDefault()); row.append(b); });
        root.append(h('div', { class: `center who${p}` }, h('b', null, `${name(p)}, ${g(p, 'מזוג', 'מזגי')} את הצבע שראית`)), gl.el, row, h('p', { class: 'small muted center' }, 'לוחצים ומחזיקים על בקבוק כדי למזוג'), h('div', { class: 'row' }, btn('🚰 לשפוך ולהתחיל שוב', () => { v = [0, 0, 0, 0]; draw(); buzz(HAPTIC.tap); }, 'ghost')), ok); draw();
        const loop = (t) => { if (!on) return; if (hold >= 0 && sum() < MAX) { const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0; v[hold] = Math.min(MAX, v[hold] + dt * 3.4); lastT = t; draw(); } ctx.raf(loop); }; ctx.raf(loop); ctx.dbg = { ...ctx.dbg, set(x) { v = x; draw(); } };
      });
    }
    intro(ctx, '🍹', ['שניכם מסתכלים על קוקטייל שלוש שניות. אחר כך הוא נעלם.', 'כל אחד בתורו מוזג את אותו צבע מהזיכרון. מי שרחוק יותר מהמקור שותה.'], `${ROUNDS} קוקטיילים. טיפ: אדום וצהוב עושים כתום, קוקוס מבהיר.`, 'לבר 🍹', () => round(0));
  },
};
