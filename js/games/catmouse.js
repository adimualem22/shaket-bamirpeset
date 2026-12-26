// 🐭 חתול ועכבר: העכבר מתכנן בסתר מסלול, והחתול צד אותו לפי רמזי מרחק
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, wait, between } from './kit.js';

export const N = 5;
export const STEPS = 6;
export const dist = (a, b) => Math.abs(Math.floor(a / N) - Math.floor(b / N)) + Math.abs((a % N) - (b % N));
const HOTS = ['#ff5d76', '#ff9a3c', '#ffd46b', '#8fe08a', '#55c8ff', '#6a7bd0'];
const HOT = (d) => HOTS[Math.min(d, HOTS.length - 1)];
const DECO = { 0: '🪴', 4: '🚪', 7: '🪑', 11: '🛋️', 13: '🧺', 18: '🪴', 20: '🧀', 24: '🗑️' };

export default {
  id: 'catmouse',
  emoji: '🐭',
  title: 'חתול ועכבר',
  desc: 'העכבר מתכנן בסתר לאן הוא בורח, והחתול צד אותו לפי רמזי מרחק',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const caught = [null, null]; // באיזה ניסיון כל אחד תפס כחתול
    const board = (onTap) => { const cells = Array.from({ length: N * N }, (_, i) => h('button', { type: 'button', class: 'cm-cell', 'aria-label': `משבצת ${i + 1}`, onclick: () => onTap(i) }, h('span', { class: 'cm-deco' }, DECO[i] || ''))); return { cells, el: h('div', { class: 'cm-board' }, cells) }; };
    const mark = (cell, txt, color) => { cell.querySelector('.cm-mark')?.remove(); if (txt != null) cell.append(h('b', { class: 'cm-mark', style: color ? { background: color } : {} }, txt)); };

    async function run(k) {
      if (k === 2) { end(); return; }
      const mouse = k ? 1 - first : first; const cat = 1 - mouse; const route = [];
      ctx.dbg = { route, mouse };
      await passPhone(root, mouse, `${g(mouse, 'אתה', 'את')} העכבר. ${name(cat)}, לא להציץ.`); if (!ctx.alive) return;
      await new Promise((done) => {
        clear(root); const say = h('p', { class: 'center' }); const B = board((i) => { if (route.length >= STEPS || (route.length && dist(route[route.length - 1], i) > 1)) { buzz(HAPTIC.bad); return; } route.push(i); buzz(HAPTIC.tap); paint(); });
        const undo = btn('↩️ צעד אחורה', () => { route.pop(); paint(); }, 'block'); const go = btn('המסלול מוכן 🐭', () => done(), 'primary huge block');
        const paint = () => { B.cells.forEach((c, i) => { const at = route.map((r, q) => (r === i ? q + 1 : 0)).filter(Boolean); mark(c, at.length ? at.join(' ') : null, '#8a7bff'); c.classList.toggle('can', route.length < STEPS && (!route.length || dist(route[route.length - 1], i) <= 1)); c.classList.toggle('now', route[route.length - 1] === i); }); say.textContent = route.length ? (route.length < STEPS ? `צעד ${route.length} מתוך ${STEPS}. זזים משבצת אחת (בלי אלכסון), או נשארים במקום.` : 'סגור! החתול לא יודע מה מחכה לו.') : 'בוחרים איפה מתחבאים בהתחלה.'; undo.disabled = !route.length; go.disabled = route.length < STEPS; };
        root.append(h('h2', { class: 'center' }, '🐭 לאן בורחים?'), say, B.el, h('div', { class: 'row' }, undo), go); paint();
      });
      if (!ctx.alive) return;
      await passPhone(root, cat, `${g(cat, 'אתה', 'את')} החתול. יש לך ${STEPS} זינוקים.`); if (!ctx.alive) return;
      clear(root); let n = 0; let lock = false; const say = h('div', { class: 'hc-meter' }, h('b', null, 'איפה העכבר?'), h('span', null, `זינוק 1 מתוך ${STEPS}`));
      const B = board(pounce); root.append(h('h2', { class: 'center' }, '🐱 לאן מזנקים?'), say, B.el, h('p', { class: 'center small muted' }, 'המספר = כמה צעדים היית מהעכבר, בלי אלכסונים. אחרי כל זינוק הוא זז צעד אחד לכל היותר.'));
      async function pounce(i) {
        if (lock) return; const d = dist(i, route[n]); B.cells.forEach((c) => c.classList.remove('last')); mark(B.cells[i], d ? String(d) : '🐭', HOT(d)); B.cells[i].classList.add('last'); n += 1;
        say.style.setProperty('--hc', HOT(d)); say.firstChild.textContent = d ? (d === 1 ? 'צעד אחד ממך!' : `${d} צעדים ממך`) : 'תפסת! 🐱'; say.lastChild.textContent = n < STEPS && d ? `זינוק ${n + 1} מתוך ${STEPS}` : '';
        buzz(d === 0 ? HAPTIC.ok : d === 1 ? [30, 40, 30] : 14);
        if (d && n < STEPS) return;
        lock = true; caught[cat] = d ? null : n; route.forEach((r, q) => { if (!B.cells[r].querySelector('.cm-mark')) mark(B.cells[r], String(q + 1), '#8a7bff'); B.cells[r].classList.add('was'); });
        if (d) { say.firstChild.textContent = 'העכבר ברח! 🐭'; buzz(HAPTIC.bad); }
        await wait(ctx, 2000);
        await ctx.drink(d ? { title: '🐭 העכבר ברח', winner: mouse, entries: [{ p: cat, sips: 4, alt: true, reason: 'שישה זינוקים לאוויר' }] } : { title: `🐱 תפיסה בזינוק ${n}`, winner: cat, entries: [{ p: mouse, sips: Math.max(2, 7 - n), alt: true, reason: 'נתפסת. ככל שמוקדם יותר, שותים יותר' }] });
        if (!ctx.alive) return;
        if (k === 0) between(ctx, [h('div', { class: 'bigword' }, '🔁'), h('h2', null, 'מתחלפים: עכשיו החתול הוא העכבר')], 'ממשיכים 🐭', () => run(1)); else run(2);
      }
    }
    function end() {
      const v = caught.map((c) => c ?? 99); const w = v[0] === v[1] ? null : v[0] < v[1] ? 0 : 1; const t = (p) => (caught[p] ? `זינוק ${caught[p]}` : 'לא תפס');
      ctx.finish({ title: `תפיסות: ${name(0)} ${caught[0] ? t(0) : g(0, 'לא תפס', 'לא תפסה')} · ${name(1)} ${caught[1] ? t(1) : g(1, 'לא תפס', 'לא תפסה')}`, winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 2, alt: true, reason: 'החתול האיטי יותר' }] });
    }
    intro(ctx, '🐭', [`העכבר מתכנן בסתר מסלול בריחה של ${STEPS} צעדים על הלוח.`, `החתול מקבל ${STEPS} זינוקים. אחרי כל זינוק רואים כמה צעדים היה העכבר ממנו, ואז העכבר ממשיך לצעד הבא שלו.`], 'מתחלפים. מי שתפס מהר יותר מנצח.', 'מתחבאים 🐭', () => run(0));
  },
};
