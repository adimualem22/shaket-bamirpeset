// ⚽ פנדלים: כל אחד בוחר בסתר שלוש בעיטות ושלוש קפיצות, ואז רואים מה קורה
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, wait } from './kit.js';

const COLS = ['שמאל', 'אמצע', 'ימין'];
export const N = 3;
// בעיטה: 0–2 גבוה, 3–5 נמוך. נמוך נעצר אם השוער קפץ לאותו צד. גבוה: השוער לא מגיע, אבל אחת משלוש עפה מעל
export function kickResult(spot, dive, r = Math.random()) { if (spot < 3) return r < 1 / 3 ? 'over' : 'goal'; return spot % 3 === dive ? 'save' : 'goal'; }

export default {
  id: 'penalty',
  emoji: '⚽',
  title: 'פנדלים',
  desc: 'כל אחד בוחר בסתר לאן לבעוט ולאן לקפוץ. כל גול משקה את השוער',
  start(ctx) {
    const root = ctx.root; const goals = [0, 0]; const sips = [0, 0]; const first = ctx.starter(); let set = 0;
    async function plan() {
      const kicks = [[], []]; const dives = [[], []]; const n = set ? 1 : N; ctx.dbg = { kicks, dives, goals };
      for (const p of [first, 1 - first]) { await passPhone(root, p, `${n === 1 ? 'בעיטה מכריעה!' : 'בוחרים בסתר.'} ${name(1 - p)}, לא להציץ.`); if (!ctx.alive) return; await choose(p, kicks[p], n, true); if (!ctx.alive) return; await choose(p, dives[p], n, false); if (!ctx.alive) return; }
      await passPhone(root, first, 'מניחים את הטלפון באמצע ורואים את המשחק.'); if (ctx.alive) play(kicks, dives, n);
    }
    function choose(p, arr, n, kick) {
      return new Promise((done) => {
        clear(root); const cells = Array.from({ length: kick ? 6 : 3 }, (_, i) => h('button', { type: 'button', class: 'pk-cell', 'aria-label': kick ? `${i < 3 ? 'גבוה' : 'נמוך'} ${COLS[i % 3]}` : COLS[i], onclick: () => { if (arr.length >= n) return; arr.push(i); buzz(HAPTIC.tap); paint(); } })); const undo = btn('↩️ ביטול אחרון', () => { arr.pop(); paint(); }, 'block'); const ok = btn('סגור 🔒', () => done(), 'primary huge block');
        const paint = () => { cells.forEach((c, i) => { c.textContent = arr.map((a, q) => (a === i ? q + 1 : 0)).filter(Boolean).join(' ') || (kick ? '' : ['⬅️', '⏺️', '➡️'][i]); c.classList.toggle('on', arr.includes(i)); }); undo.disabled = !arr.length; ok.disabled = arr.length < n; };
        root.append(h('h2', { class: 'center' }, kick ? '⚽ לאן בועטים?' : '🧤 לאן קופצים?'), h('p', { class: 'center small muted' }, kick ? 'נמוך: השוער עוצר אם קפץ לאותו צד. גבוה: השוער לא מגיע, אבל אחת משלוש עפה מעל השער.' : prep(`לאיזה צד ${g(p, 'אתה קופץ', 'את קופצת')} בבעיטות של ${name(1 - p)}? זה עוצר רק כדורים נמוכים.`)), h('div', { class: `pk-goal ${kick ? '' : 'dive'}` }, cells), h('p', { class: 'center' }, n === 1 ? 'בוחרים פעם אחת' : `בוחרים ${n}, לפי הסדר`), undo, ok); paint();
      });
    }
    async function play(kicks, dives, n) {
      clear(root); const ball = h('div', { class: 'pk-ball' }, '⚽'); const keep = h('div', { class: 'pk-keep' }, '🧤'); const say = h('div', { class: 'pk-say' }, ''); const board = h('div', { class: 'pk-board' }); const who = h('h2', { class: 'center' }); const marks = [[], []];
      const paint = () => { clear(board); [0, 1].forEach((p) => board.append(h('div', null, h('span', { class: `who${p}` }, name(p)), h('b', null, marks[p].join(' ') || '–')))); }; root.append(who, h('div', { class: 'pk-scene' }, h('div', { class: 'pk-net' }), keep, ball, say), board); paint();
      for (let k = 0; k < n; k++) for (const p of [first, 1 - first]) {
        const q = 1 - p; const spot = kicks[p][k]; const dive = dives[q][k]; const r = kickResult(spot, dive); ball.className = 'pk-ball'; keep.className = 'pk-keep'; say.textContent = ''; say.className = 'pk-say'; clear(who); who.append(h('span', { class: `who${p}` }, name(p)), g(p, ' בועט', ' בועטת')); buzz([12, 260, 12, 260, 12]); await wait(ctx, 1250);
        ball.className = `pk-ball go c${spot % 3} ${r === 'over' ? 'over' : spot < 3 ? 'hi' : 'lo'}`; keep.className = `pk-keep d${dive}`; await wait(ctx, 560); if (!ctx.alive) return;
        if (r === 'goal') { goals[p] += 1; sips[q] += 2; marks[p].push('⚽'); say.textContent = 'גוווול!'; say.classList.add('goal'); buzz(HAPTIC.ok); } else if (r === 'save') { sips[p] += 2; marks[p].push('🧤'); say.textContent = 'הצלה!'; buzz(HAPTIC.bad); } else { sips[p] += 2; marks[p].push('☁️'); say.textContent = 'מעל השער!'; buzz(HAPTIC.bad); }
        paint(); await wait(ctx, 1350); if (!ctx.alive) return;
      }
      if (goals[0] === goals[1] && set < 2) { set += 1; clear(root); root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, `${goals[0]} : ${goals[1]}`), h('h2', null, 'תיקו! בעיטה מכריעה')), btn('לנקודה הלבנה ⚽', plan, 'primary huge block')); return; }
      const w = goals[0] === goals[1] ? null : goals[0] > goals[1] ? 0 : 1; ctx.finish({ title: `פנדלים · ${name(0)} ${goals[0]} · ${name(1)} ${goals[1]}`, winner: w, entries: [0, 1].filter((p) => sips[p]).map((p) => ({ p, sips: Math.min(8, sips[p]), raw: true, alt: true, reason: 'גולים שספגת ובעיטות שהחמצת' })) });
    }
    intro(ctx, '⚽', [`כל אחד בוחר בסתר ${N} בעיטות וגם לאן הוא קופץ כשוער. אחר כך מניחים את הטלפון ורואים.`, 'גול: השוער שותה 2. הצלה או החמצה: הבועט שותה 2.'], 'תיקו? בעיטה מכריעה.', 'לנקודה הלבנה ⚽', plan);
  },
};
