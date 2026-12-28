// ❌ איקס עיגול נעלם: לכל אחד רק שלושה סימנים. הרביעי מוחק את הישן ביותר, אז אין תיקו
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, scoreLine, wait, endBy } from './kit.js';

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const lineOf = (m) => LINES.find((l) => l.every((c) => m.includes(c))) || null;
// סימן חדש: מוחק את הישן אם כבר יש שלושה
export const place = (m, c) => [...(m.length >= 3 ? m.slice(1) : m), c];
export const turnTime = (moves) => (moves < 12 ? 10 : moves < 24 ? 5 : 3);

export default {
  id: 'tictac', emoji: '❌', title: 'איקס עיגול נעלם', desc: 'רק שלושה סימנים לכל אחד. הרביעי מוחק את הישן ביותר',
  start(ctx) {
    const pts = [0, 0]; let starter = ctx.starter();
    function round() {
      clear(ctx.root); const marks = [[], []]; let turn = starter; let moves = 0; let over = false; let left = 0; let endAt = 0;
      const say = h('div', { class: 'vq center' }); const bar = h('i'); const cells = Array.from({ length: 9 }, (_, c) => h('button', { type: 'button', class: 'tt-cell', 'aria-label': `משבצת ${c + 1}`, onclick: () => tap(c) })); const board = h('div', { class: 'tt-board' }, cells);
      ctx.root.append(scoreLine(pts, 2), say, board, h('div', { class: 'tt-time' }, bar), h('p', { class: 'small muted center' }, 'הסימן המהבהב הוא הישן ביותר, והוא ייעלם במהלך הבא. נגמר הזמן? התור עובר.')); ctx.dbg = { marks, get turn() { return turn; } };
      const paint = (win) => { cells.forEach((el, c) => { const p = marks[0].includes(c) ? 0 : marks[1].includes(c) ? 1 : -1; el.className = `tt-cell ${p >= 0 ? `m${p}` : ''}`; if (p >= 0 && !win && p === turn && marks[p].length === 3 && marks[p][0] === c) el.classList.add('old'); if (win?.includes(c)) el.classList.add('win'); }); if (!win) { say.className = `vq center who${turn}`; say.textContent = prep(`התור של ${name(turn)} ${turn ? '⭕' : '❌'}`); } };
      const next = () => { turn = 1 - turn; left = turnTime(moves); endAt = performance.now() + left * 1000; paint(); };
      async function tap(c) {
        if (over || marks[0].includes(c) || marks[1].includes(c)) return; marks[turn].splice(0, 9, ...place(marks[turn], c)); moves += 1; buzz(HAPTIC.tap); const win = lineOf(marks[turn]); if (!win) { next(); return; }
        over = true; const w = turn; paint(win); pts[w] += 1; say.textContent = `${name(w)} ${g(w, 'סגר', 'סגרה')} שלשה!`; buzz(HAPTIC.timerEnd); await wait(ctx, 1400); await ctx.drink({ title: prep(`❌ שלשה של ${name(w)}`), winner: w, entries: [{ p: 1 - w, sips: 3, alt: true, reason: 'נתת לסגור שלשה' }] }); if (!ctx.alive) return; starter = 1 - w; if (pts[w] === 2) endBy(ctx, 'איקס עיגול', pts, 2); else round();
      }
      left = turnTime(0); endAt = performance.now() + left * 1000; paint(); const loop = () => { if (over || !board.isConnected) return; const k = (endAt - performance.now()) / (left * 1000); bar.style.width = `${Math.max(0, k) * 100}%`; if (k <= 0) { buzz(HAPTIC.bad); next(); } ctx.raf(loop); }; ctx.raf(loop);
    }
    intro(ctx, '❌', ['איקס עיגול, אבל לכל אחד יש רק שלושה סימנים על הלוח.', 'כשמניחים רביעי, הישן ביותר נעלם. צריך לזכור מה עומד להיעלם, שלכם ושל השני.'], 'ראשון לשתי שלשות. אין תיקו.', 'מתחילים ❌⭕', round);
  },
};
