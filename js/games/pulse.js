// 💓 יד על הדופק: סופרים דופק, לוחשים משפט, וסופרים שוב. עלה? שותים
import { h, clear, btn, buzz, HAPTIC, passPhone, makeTimer } from '../core/ui.js';
import { name, g, say, prep } from '../core/gender.js';
import { intro, scoreLine, endBy, between } from './kit.js';
import LINES from '../data/pulse.js';

export const SEC = 15; const TURNS = 4;
export default {
  id: 'pulse', emoji: '💓', title: 'יד על הדופק', desc: 'סופרים דופק, לוחשים משפט מהמסך, וסופרים שוב',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const pts = [0, 0];
    async function turn(i) {
      if (i >= TURNS) { endBy(ctx, 'יד על הדופק', pts, 2); return; }
      const p = i % 2 ? 1 - first : first; const q = 1 - p; const line = ctx.draw('pulse', LINES); await passPhone(root, p, prep(`${g(p, 'אתה סופר', 'את סופרת')} את הדופק של ${name(q)}`)); if (!ctx.alive) return;
      const a = await count(p, q, 'קודם במנוחה'); if (!ctx.alive) return; await new Promise((res) => { clear(root); root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, '🤫'), h('p', null, prep(`להתקרב לאוזן של ${name(q)}, להשאיר את האצבעות על הדופק, וללחוש לאט:`)), h('div', { class: 'lips-say' }, say(line.t, p))), btn('לחשתי, סופרים שוב 💓', res, 'primary huge block')); }); if (!ctx.alive) return;
      const b = await count(p, q, 'ועכשיו אחרי הלחישה', a); if (!ctx.alive) return; const up = b > a; const w = up ? p : q; pts[w] += 1; buzz(up ? HAPTIC.ok : HAPTIC.bad);
      between(ctx, [h('div', { class: 'pulse-heart beat' }, '💓'), h('div', { class: 'pulse-nums' }, h('span', null, `${a * 4}`), '←', h('b', null, `${b * 4}`)), h('small', { class: 'muted' }, 'פעימות בדקה'), h('h2', null, up ? prep(`הדופק של ${name(q)} עלה!`) : b < a ? `${name(q)} ${g(q, 'נרגע', 'נרגעה')} לגמרי 😎` : `${name(q)} לא ${g(q, 'זז', 'זזה')} 😎`)], 'ממשיכים', async () => { await ctx.drink({ title: `💓 ${a * 4} לפני, ${b * 4} אחרי`, winner: w, entries: [up ? { p: q, sips: Math.min(4, 2 + Math.floor((b - a) / 2)), alt: true, reason: 'הלב הסגיר אותך' } : { p, sips: 2, reason: 'הלחישה לא עבדה' }] }); if (ctx.alive) turn(i + 1); });
    }
    function count(p, q, title, start) {
      return new Promise((res) => {
        clear(root); let n = start || 18; const heart = h('div', { class: 'pulse-heart' }, '💓'); const body = h('div', { class: 'stack center' }); root.append(scoreLine(pts, 2), h('div', { class: 'card stack center' }, h('b', null, title), heart, body)); ask();
        function ask() { clear(body); body.append(h('p', null, prep(`שתי אצבעות על הצד הפנימי של פרק היד של ${name(q)}, מתחת לאגודל. מרגישים פעימה?`)), btn(`מתחילים לספור ${SEC} שניות`, run, 'primary huge block')); }
        function run() { clear(body); heart.classList.add('beat'); const tm = makeTimer(ctx, SEC, { onEnd: () => { heart.classList.remove('beat'); enter(); } }); body.append(tm.el, h('p', null, `${g(p, 'ספור', 'ספרי')} פעימות בלב. הטלפון ירטוט בסוף.`)); buzz(HAPTIC.start); tm.start(); }
        function enter() { clear(body); const val = h('b', { class: 'pulse-val' }, String(n)); const step = (d) => btn(d > 0 ? '+' : '−', () => { n = Math.max(8, Math.min(50, n + d)); val.textContent = String(n); buzz(8); }, 'pulse-step'); body.append(h('p', null, 'כמה פעימות ספרת?'), h('div', { class: 'pulse-row' }, step(1), val, step(-1)), btn('זה המספר ✋', () => res(n), 'primary huge block'), btn('🔄 התבלבלתי, סופרים שוב', ask, 'ghost block')); }
      });
    }
    intro(ctx, '💓', ['אחד מניח שתי אצבעות על פרק היד של השני וסופר פעימות. אחר כך לוחש לו באוזן משפט מהמסך, וסופר שוב.', 'הדופק עלה? מי שהתרגש שותה. לא עלה? מי שלחש שותה.'], 'שתי לחישות לכל אחד.', 'לתת יד 💓', () => turn(0));
  },
};
