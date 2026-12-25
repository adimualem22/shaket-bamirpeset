// 💣 שדה מוקשים: אחד זוכר את המפה ולוחש, השני הולך עם האצבע בעיניים עצומות
import { h, clear, buzz, HAPTIC, passPhone, makeTimer, btn } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, wait } from './kit.js';

export const COLS = 5;
export const ROWS = 6;
export const MINES = 10;
const SEE = 7;
const MAX_HITS = 3;

// תמיד יש דרך: קודם חורצים שביל מהשורה התחתונה לעליונה, ורק מחוץ לו שמים מוקשים
export function makeField(rnd = Math.random) {
  const path = new Set();
  let c = Math.floor(rnd() * COLS);
  for (let r = ROWS - 1; r >= 0; r--) {
    path.add(r * COLS + c);
    if (r === 0) break;
    const steps = Math.floor(rnd() * 3); const dir = rnd() < 0.5 ? -1 : 1;
    for (let k = 0; k < steps; k++) { const n = c + dir; if (n < 0 || n >= COLS) break; c = n; path.add(r * COLS + c); }
  }
  const free = Array.from({ length: COLS * ROWS }, (_, i) => i).filter((i) => !path.has(i));
  const mines = new Set();
  while (mines.size < Math.min(MINES, free.length)) mines.add(free[Math.floor(rnd() * free.length)]);
  return { path, mines };
}
export const near = (a, b) => Math.abs(Math.floor(a / COLS) - Math.floor(b / COLS)) <= 1 && Math.abs((a % COLS) - (b % COLS)) <= 1;

export default {
  id: 'mines',
  emoji: '💣',
  title: 'שדה מוקשים',
  desc: 'אחד זוכר איפה המוקשים ולוחש, השני הולך עם האצבע בעיניים עצומות',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const led = [0, 0]; // כמה פיצוצים היו כשכל אחד כיוון

    async function run(k) {
      if (k === 2) { end(); return; }
      const guide = k ? 1 - first : first; const walker = 1 - guide;
      const F = makeField();
      ctx.dbg = { F, guide };
      await passPhone(root, guide, `${g(guide, 'אתה מכוון', 'את מכוונת')}. ${name(walker)}, עיניים עצומות מעכשיו.`);
      if (!ctx.alive) return;
      clear(root);
      const cells = Array.from({ length: COLS * ROWS }, (_, i) => h('div', { class: `mcell ${F.mines.has(i) ? 'mine' : ''}` }, F.mines.has(i) ? '💣' : ''));
      const board = h('div', { class: 'mboard' }, cells);
      const title = h('h2', { class: 'center' }, `${g(guide, 'זכור', 'זכרי')} איפה המוקשים!`);
      const see = makeTimer(ctx, SEE, { onEnd: hide });
      const bar = h('div', null, see.el);
      root.append(title, bar, h('div', { class: 'medge' }, '🏁 לכאן'), board, h('div', { class: 'medge' }, '👣 מתחילים מכאן'));
      see.start();

      function hide() {
        cells.forEach((c) => { c.classList.remove('mine'); c.textContent = ''; });
        clear(title); title.append(h('span', { class: `who${guide}` }, name(guide)), g(guide, ' לוחש, ', ' לוחשת, '), h('span', { class: `who${walker}` }, name(walker)), g(walker, ' הולך בעיניים עצומות', ' הולכת בעיניים עצומות'));
        const timer = makeTimer(ctx, 45, { onEnd: () => finish(false) });
        clear(bar); bar.append(timer.el); timer.start();
        let at = null; let hits = 0; let over = false; let lastXY = null;
        const hitAt = (x, y) => { const r = board.getBoundingClientRect(); const cx = Math.floor(((x - r.left) / r.width) * COLS); const cy = Math.floor(((y - r.top) / r.height) * ROWS); return cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS ? null : cy * COLS + cx; };
        const step = (i) => {
          if (over || i == null || i === at) return;
          if (at == null) { if (i < (ROWS - 1) * COLS) return; } else if (!near(at, i)) return;
          if (at != null) cells[at].classList.remove('here');
          at = i; cells[i].classList.add('trail', 'here');
          if (F.mines.has(i) && !cells[i].classList.contains('boom')) {
            hits += 1; cells[i].classList.add('boom'); cells[i].textContent = '💥'; buzz(HAPTIC.timerEnd);
            if (hits >= MAX_HITS) { finish(false); return; }
          } else buzz(12);
          if (i < COLS) finish(true);
        };
        // דוגמים לאורך התנועה, כדי שגרירה מהירה לא תדלג מעל מוקש
        const move = (x, y) => { const p = lastXY || { x, y }; const n = Math.max(1, Math.ceil(Math.hypot(x - p.x, y - p.y) / 8)); for (let k2 = 1; k2 <= n; k2++) step(hitAt(p.x + ((x - p.x) * k2) / n, p.y + ((y - p.y) * k2) / n)); lastXY = { x, y }; };
        let pid = null;
        ctx.on(board, 'pointerdown', (e) => { e.preventDefault(); if (pid != null) return; pid = e.pointerId; try { board.setPointerCapture(pid); } catch { /* */ } lastXY = null; move(e.clientX, e.clientY); });
        ctx.on(board, 'pointermove', (e) => { if (e.pointerId === pid) move(e.clientX, e.clientY); });
        ['pointerup', 'pointercancel'].forEach((ev) => ctx.on(board, ev, (e) => { if (e.pointerId === pid) { pid = null; lastXY = null; } }));

        async function finish(ok) {
          if (over) return;
          over = true; timer.stop(); ctx.offAll(board);
          const n = ok ? hits : MAX_HITS; led[guide] += n;
          F.mines.forEach((i) => { cells[i].classList.add('mine'); if (!cells[i].textContent) cells[i].textContent = '💣'; });
          title.textContent = ok ? (hits ? `עברתם עם ${hits} ${hits === 1 ? 'פיצוץ' : 'פיצוצים'}` : 'מעבר נקי! 👏') : hits >= MAX_HITS ? 'שלושה פיצוצים. נגמר' : 'נגמר הזמן';
          buzz(ok ? HAPTIC.ok : HAPTIC.bad);
          await wait(ctx, 1600);
          if (n) await ctx.drink({ title: '💥 בום', winner: null, entries: [0, 1].map((p) => ({ p, sips: n, reason: ok ? `${hits === 1 ? 'פיצוץ אחד' : `${hits} פיצוצים`}, שותים ביחד` : 'לא עברתם את השדה' })) });
          if (!ctx.alive) return;
          if (k === 0) { clear(root); root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, '🔁'), h('h2', null, 'מתחלפים, ושדה חדש')), btn('ממשיכים 💣', () => run(1), 'primary huge block')); } else run(2);
        }
      }
    }

    function end() {
      const w = led[0] === led[1] ? null : led[0] < led[1] ? 0 : 1;
      ctx.finish({ title: `פיצוצים בהכוונה: ${name(0)} ${led[0]} · ${name(1)} ${led[1]}`, winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 3, alt: true, reason: g(1 - w, 'המכוון הפחות טוב', 'המכוונת הפחות טובה') }] });
    }

    intro(ctx, '💣', [`אחד רואה את המוקשים ${SEE} שניות ומשנן. אחר כך הם נעלמים.`, 'השני עוצם עיניים ומעביר אצבע מלמטה למעלה, רק לפי מה שלוחשים לו: ימינה, קדימה, עצור.'], 'כל פיצוץ: שניכם שותים. מתחלפים, ומי שכיוון גרוע יותר שותה עוד.', 'לשדה 💣', () => run(0));
  },
};
