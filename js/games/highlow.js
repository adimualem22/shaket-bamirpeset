// 🃏 גבוה או נמוך: כל ניחוש נכון מגדיל את הקופה. עוצרים בזמן ומשקים, או טועים ושותים הכול
import { h, clear, buzz, HAPTIC, btn } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, wait, between, shuffle } from './kit.js';

export const POT = [0, 1, 2, 3, 5, 7, 10]; // שלוקים בקופה לפי מספר הניחושים הנכונים
const TURNS = 3;
const FACE = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const SUIT = ['♠', '♥', '♦', '♣'];
export const right = (cur, next, up) => next === cur || (up ? next > cur : next < cur); // שווה = לטובתך
const card = (c, back) => h('div', { class: `pcard-c ${back ? 'back' : c % 4 === 1 || c % 4 === 2 ? 'red' : ''}` }, back ? '🌙' : [h('b', null, FACE[(c >> 2) + 1] || String((c >> 2) + 1)), h('span', null, SUIT[c % 4])]);

export default {
  id: 'highlow',
  emoji: '🃏',
  title: 'גבוה או נמוך',
  desc: 'מנחשים את הקלף הבא והקופה גדלה. עוצרים ומשקים, או טועים ושותים הכול',
  start(ctx) {
    const root = ctx.root; const gave = [0, 0]; const first = ctx.starter(); let deck = shuffle(Array.from({ length: 52 }, (_, i) => i)); const val = (c) => (c >> 2) + 1;
    function turn(k) {
      if (k === TURNS * 2) { const w = gave[0] === gave[1] ? null : gave[0] > gave[1] ? 0 : 1; ctx.finish({ title: `השקיתם: ${name(0)} ${gave[0]} · ${name(1)} ${gave[1]}`, winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 2, alt: true, reason: 'השקית פחות' }] }); return; }
      const p = k % 2 ? 1 - first : first; if (deck.length < 9) deck = shuffle(Array.from({ length: 52 }, (_, i) => i)); let cur = deck.pop(); while (val(cur) === 1 || val(cur) === 13) { deck.unshift(cur); cur = deck.pop(); } let n = 0; let lock = false; clear(root);
      ctx.dbg = { deck, get cur() { return cur; }, val, get n() { return n; }, p }; const slot = h('div', { class: 'hl-cards' }); const pot = h('div', { class: 'hl-pot' }); const say = h('h2', { class: 'center' });
      const up = btn('⬆️ גבוה', () => guess(true), 'primary huge'); const dn = btn('⬇️ נמוך', () => guess(false), 'primary huge'); const stop = btn('', () => bank(), 'gold huge block');
      const paint = () => { clear(slot); slot.append(card(cur), h('span', { class: 'hl-arrow' }, '←'), card(0, true)); clear(pot); POT.slice(1).forEach((s, i) => pot.append(h('i', { class: i < n ? 'on' : i === n ? 'nx' : '' }, String(s)))); clear(say); say.append(h('span', { class: `who${p}` }, name(p)), n ? ` · בקופה ${POT[n]}` : g(p, ', הקלף הבא גבוה או נמוך?', ', הקלף הבא גבוה או נמוך?')); stop.textContent = n ? `עוצרים: ${name(1 - p)} ${g(1 - p, 'שותה', 'שותה')} ${POT[n]} ✋` : 'קודם ניחוש אחד לפחות'; stop.disabled = !n; };
      root.append(h('div', { class: 'small muted center' }, `תור ${Math.floor(k / 2) + 1} מתוך ${TURNS}`), say, slot, pot, h('div', { class: 'row' }, up, dn), stop, h('p', { class: 'center small muted' }, 'A הכי נמוך, K הכי גבוה. קלף שווה הולך לטובתך.')); paint();
      async function guess(u) {
        if (lock) return; lock = true; buzz([14, 120, 14]); const nx = deck.pop(); const ok = right(val(cur), val(nx), u); await wait(ctx, 380); clear(slot); slot.append(card(cur), h('span', { class: 'hl-arrow' }, '←'), card(nx)); slot.lastChild.classList.add(ok ? 'ok' : 'no'); buzz(ok ? HAPTIC.ok : HAPTIC.bad);
        if (!ok) { say.textContent = 'טעות. כל הקופה עליך'; await wait(ctx, 1400); await ctx.drink({ title: '🃏 הקופה התפוצצה', winner: 1 - p, entries: [{ p, sips: POT[n] + 1, raw: true, alt: true, reason: `הקופה (${POT[n]}) ועוד אחד על הטעות` }] }); next(); return; }
        n += 1; cur = nx; if (n === POT.length - 1) { say.textContent = 'קופה מלאה! 🤯'; await wait(ctx, 1100); lock = false; bank(); return; } await wait(ctx, 750); lock = false; paint();
      }
      async function bank() { if (lock || !n) return; lock = true; gave[p] += POT[n]; buzz(HAPTIC.ok); await ctx.drink({ title: `✋ ${name(p)} ${g(p, 'עצר', 'עצרה')} בזמן`, winner: p, entries: [{ p: 1 - p, sips: POT[n], raw: true, alt: true, reason: `${n} ניחושים נכונים ברצף` }] }); next(); }
      function next() { if (!ctx.alive) return; if (k + 1 === TURNS * 2) turn(k + 1); else between(ctx, [h('div', { class: 'bigword' }, '🃏'), h('p', null, `השקיתם עד עכשיו: ${name(0)} ${gave[0]} · ${name(1)} ${gave[1]}`), h('h2', null, prep(`התור של ${name(1 - p)}`))], 'לקלפים 🃏', () => turn(k + 1)); }
    }
    intro(ctx, '🃏', ['קלף גלוי על השולחן. מנחשים אם הבא גבוה או נמוך ממנו. כל ניחוש נכון מגדיל את הקופה.', 'עוצרים מתי שרוצים והצד השני שותה את הקופה. טעיתם? שותים את כולה לבד.'], `${TURNS} תורות לכל אחד. מי שהשקה יותר מנצח.`, 'מחלקים קלפים 🃏', () => turn(0));
  },
};
