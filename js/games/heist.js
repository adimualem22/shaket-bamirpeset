// 💰 השוד: הקופה גדלה, וכל אחד בוחר בסתר אם לחלוק או לגנוב
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, wait, between } from './kit.js';

export const ROUNDS = 5; export const START = 3; export const GROW = 2;
// תוצאת סיבוב: a,b = true אם גנבו. מחזיר מה כל אחד שותה ואת הקופה הבאה
export function split(pot, a, b, lastRound) {
  if (a && b) return { drink: [Math.ceil(pot / 2), Math.ceil(pot / 2)], pot: START };
  if (a || b) return { drink: a ? [0, pot] : [pot, 0], pot: START };
  return lastRound ? { drink: [Math.ceil(pot / 2), Math.ceil(pot / 2)], pot: START } : { drink: [0, 0], pot: pot + GROW };
}
export default {
  id: 'heist', emoji: '💰', title: 'השוד', desc: 'קופת שלוקים שגדלה, ובחירה סודית: לחלוק או לגנוב?',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); let pot = START; const drank = [0, 0]; const log = [];
    const chest = (n) => h('div', { class: 'heist-pot' }, h('span', null, '💰'), h('b', null, String(n)), h('small', null, 'שלוקים בקופה'));
    const dots = () => h('div', { class: 'heist-log' }, Array.from({ length: ROUNDS }, (_, i) => h('span', null, log[i] || '·')));
    function talk(i) { ctx.dbg = { get pot() { return pot; }, drank }; between(ctx, [h('b', null, `סיבוב ${i + 1} מתוך ${ROUNDS}`), chest(pot), dots(), h('p', null, i === 0 ? 'תסתכלו אחד לשני בעיניים ותבטיחו משהו בלחש. לא חייבים לקיים.' : pot > START ? 'הקופה גדלה. עדיין סומכים אחד על השני?' : 'קופה חדשה. עכשיו כבר יודעים עם מי יש לכם עסק.'), i === ROUNDS - 1 ? h('p', { class: 'small muted' }, 'סיבוב אחרון: אם שניכם חולקים, שותים את הקופה חצי חצי.') : null], 'בוחרים בסתר 🤫', () => choose(i)); }
    async function choose(i) {
      const pick = [null, null]; const order = i % 2 ? [1 - first, first] : [first, 1 - first];
      for (const p of order) {
        await passPhone(root, p, 'בחירה סודית. השני לא מציץ.'); if (!ctx.alive) return;
        pick[p] = await new Promise((res) => { clear(root); let done = false; const go = (v) => { if (done) return; done = true; buzz(HAPTIC.tap); res(v); }; const opts = [h('button', { type: 'button', class: 'heist-opt share', onclick: () => go(false) }, h('span', null, '🤝'), h('b', null, 'לחלוק'), h('small', null, 'שניכם חולקים? הקופה גדלה ואף אחד לא שותה')), h('button', { type: 'button', class: 'heist-opt steal', onclick: () => go(true) }, h('span', null, '🦹'), h('b', null, 'לגנוב'), h('small', null, prep(`${name(1 - p)} ${g(1 - p, 'חולק', 'חולקת')}? ${g(1 - p, 'הוא שותה', 'היא שותה')} הכול. שניכם גונבים? שותים חצי חצי`)))]; if (Math.random() < 0.5) opts.reverse(); root.append(chest(pot), h('div', { class: `vq center who${p}` }, `${name(p)}, מה ${g(p, 'אתה עושה', 'את עושה')}?`), h('div', { class: 'heist-opts' }, opts)); }); if (!ctx.alive) return;
      }
      reveal(i, pick);
    }
    async function reveal(i, pick) {
      clear(root); const card = [0, 1].map((p) => h('div', { class: `heist-card p${p}` }, h('b', null, name(p)), h('span', null, '❔'), h('small', null, '...'))); root.append(chest(pot), h('div', { class: 'heist-row' }, card)); for (const p of [first, 1 - first]) { await wait(ctx, 900); if (!ctx.alive) return; card[p].querySelector('span').textContent = pick[p] ? '🦹' : '🤝'; card[p].querySelector('small').textContent = pick[p] ? g(p, 'גנב!', 'גנבה!') : g(p, 'חלק', 'חלקה'); card[p].classList.add(pick[p] ? 'steal' : 'share'); buzz(pick[p] ? HAPTIC.bad : HAPTIC.ok); }
      const was = pot; const r = split(pot, pick[0], pick[1], i === ROUNDS - 1); pot = r.pot; r.drink.forEach((n, p) => { drank[p] += n; }); log[i] = pick[0] && pick[1] ? '💥' : pick[0] || pick[1] ? '🦹' : '🤝'; await wait(ctx, 1300); if (!ctx.alive) return;
      if (r.drink[0] || r.drink[1]) { const thief = pick[0] === pick[1] ? null : pick[0] ? 0 : 1; await ctx.drink({ title: thief != null ? `🦹 ${name(thief)} ${g(thief, 'גנב', 'גנבה')} קופה של ${was}` : pick[0] ? '💥 שניכם גנבתם. הקופה מתחלקת' : '🤝 הקופה מתחלקת בסוף', winner: thief, entries: [0, 1].filter((p) => r.drink[p]).map((p) => ({ p, sips: r.drink[p], raw: true, reason: thief != null ? 'שדדו אותך' : 'חצי קופה' })) }); if (!ctx.alive) return; }
      if (i + 1 < ROUNDS) talk(i + 1); else { const w = drank[0] === drank[1] ? null : drank[0] < drank[1] ? 0 : 1; const honest = drank[0] + drank[1] > 0 && !log.some((x) => x !== '🤝'); ctx.finish({ title: honest ? 'השוד · לא גנבתם אף פעם 💛' : `השוד · ${name(0)} ${g(0, 'שתה', 'שתתה')} ${drank[0]} · ${name(1)} ${g(1, 'שתה', 'שתתה')} ${drank[1]}`, winner: w, entries: w == null ? [0, 1].map((p) => ({ p, sips: 1, reason: 'לחיי השותפות' })) : [{ p: 1 - w, sips: 1, reason: 'נשדדת יותר' }] }); }
    }
    intro(ctx, '💰', [`יש קופה של ${START} שלוקים. כל אחד בוחר בסתר: לחלוק או לגנוב.`, 'שניכם חולקים: הקופה גדלה. רק אחד גנב: השני שותה את כולה. שניכם גנבתם: שותים חצי חצי.'], `${ROUNDS} סיבובים. מותר לשקר.`, 'לכספת 💰', () => talk(0));
  },
};
