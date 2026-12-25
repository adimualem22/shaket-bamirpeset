// 🎲 קוביות שקרן: כל אחד רואה רק את החמש שלו, מעלים הימור ומבלפים
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine } from './kit.js';

export const DICE = 5;
export const beats = (a, b) => !b || a.n > b.n || (a.n === b.n && a.f > b.f);
export const countOf = (dice, f) => dice.flat().filter((x) => x === f).length;
// bidder אמר, השני קרא "שקרן". ההימור נכון אם יש לפחות n
export function judge(dice, bid, bidder) {
  const real = countOf(dice, bid.f);
  const honest = real >= bid.n;
  return { real, honest, loser: honest ? 1 - bidder : bidder, sips: Math.min(6, 2 + Math.abs(real - bid.n)) };
}

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const die = (f, cls = '') => h('span', { class: `die ${cls}`, 'aria-label': String(f) }, PIPS[f].map((c) => h('i', { style: { gridArea: `${Math.ceil(c / 3)} / ${((c - 1) % 3) + 1}` } })));

export default {
  id: 'liar',
  emoji: '🎲',
  title: 'קוביות שקרן',
  desc: 'כל אחד רואה רק את הקוביות שלו. מעלים הימור, מבלפים, ומי שנתפס שותה',
  start(ctx) {
    const root = ctx.root;
    const pts = [0, 0];
    let starter = ctx.starter();

    function round() {
      const dice = [0, 1].map(() => Array.from({ length: DICE }, () => 1 + Math.floor(Math.random() * 6)).sort());
      ctx.dbg = { dice };
      turn(starter, dice, null);
    }

    const bidEl = (b) => h('span', { class: 'bid' }, h('b', null, `${b.n} ×`), die(b.f, 'sm'));

    async function turn(p, dice, bid) {
      await passPhone(root, p, bid ? `${name(1 - p)} ${g(1 - p, 'העלה', 'העלתה')} את ההימור. ${g(p, 'תאמין', 'תאמיני')}?` : `${g(p, 'אתה פותח', 'את פותחת')}. ${name(1 - p)}, לא להציץ.`);
      if (!ctx.alive) return;
      clear(root);
      const start = bid ? (bid.f < 6 ? { n: bid.n, f: bid.f + 1 } : { n: bid.n + 1, f: bid.f }) : { n: 2, f: dice[p][2] };
      const cur = { n: Math.min(DICE * 2, start.n), f: start.f };
      const num = h('b', { class: 'liar-n' });
      const faces = h('div', { class: 'liar-faces' }, [1, 2, 3, 4, 5, 6].map((f) => h('button', { type: 'button', class: 'dieb', 'aria-label': `פאה ${f}`, onclick: () => { cur.f = f; buzz(HAPTIC.tap); paint(); } }, die(f))));
      const go = btn('', () => { if (!beats(cur, bid)) return; buzz(HAPTIC.ok); turn(1 - p, dice, { ...cur }); }, 'primary huge block');
      const step = (d) => { cur.n = Math.max(1, Math.min(DICE * 2, cur.n + d)); buzz(HAPTIC.tap); paint(); };
      function paint() {
        num.textContent = String(cur.n);
        [...faces.children].forEach((b, i) => b.classList.toggle('on', i + 1 === cur.f));
        const ok = beats(cur, bid);
        go.disabled = !ok;
        go.textContent = ok ? `${bid ? 'מעלים' : 'פותחים'}: יש לפחות ${cur.n} כאלה` : 'צריך יותר קוביות, או פאה גבוהה יותר';
      }
      root.append(scoreLine(pts),
        h('div', { class: 'card stack center' }, h('div', { class: 'small muted' }, `הקוביות שלך. רק ${g(p, 'אתה רואה', 'את רואה')}`), h('div', { class: 'dice' }, dice[p].map((f) => die(f)))),
        bid ? h('div', { class: 'card stack center' }, h('div', null, h('span', { class: `who${1 - p}` }, name(1 - p)), g(1 - p, ' טוען שיש בין שניכם לפחות ', ' טוענת שיש בין שניכם לפחות '), bidEl(bid)), btn('🤥 שקרן! פותחים', () => { buzz(HAPTIC.start); reveal(p, dice, bid); }, 'bad huge block')) : null,
        h('div', { class: 'card stack center' }, h('div', { class: 'small muted' }, `כמה כאלה יש בין כל ${DICE * 2} הקוביות של שניכם?`), h('div', { class: 'liar-step' }, btn('−', () => step(-1)), num, btn('+', () => step(1))), faces), go);
      if (bid && bid.n === DICE * 2 && bid.f === 6) go.remove();
      paint();
    }

    function reveal(caller, dice, bid) {
      const r = judge(dice, bid, 1 - caller);
      const w = 1 - r.loser;
      clear(root);
      buzz(HAPTIC.timerEnd);
      root.append(h('div', { class: 'card stack center' },
        h('div', null, 'ההימור: ', bidEl(bid)),
        [0, 1].map((q) => h('div', { class: 'stack' }, h('div', { class: `who${q}`, style: { fontWeight: '900' } }, name(q)), h('div', { class: 'dice' }, dice[q].map((f) => die(f, f === bid.f ? 'hit' : 'dim'))))),
        h('div', { class: 'bigword' }, r.honest ? `יש ${r.real}. זו אמת!` : `יש רק ${r.real}. בלוף!`),
        h('p', null, r.honest ? `${name(caller)} ${g(caller, 'קרא שקרן ונפל', 'קראה שקרן ונפלה')}` : `${name(1 - caller)} ${g(1 - caller, 'נתפס בשקר', 'נתפסה בשקר')}`)),
      btn('שותים 🥃', async () => {
        pts[w] += 1;
        await ctx.drink({ title: r.honest ? '🎲 זו הייתה אמת' : '🤥 נתפס בלוף', winner: w, entries: [{ p: r.loser, sips: r.sips, alt: true, reason: r.honest ? 'האשמת סתם' : 'שיקרת ונתפסת' }] });
        if (!ctx.alive) return;
        starter = r.loser;
        if (pts[w] === 2) ctx.finish({ title: `קוביות שקרן · ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`, winner: w, entries: [{ p: 1 - w, sips: 2, alt: true, reason: 'הפסד במשחק' }] }); else round();
      }, 'primary huge block'));
    }

    intro(ctx, '🎲', [`לכל אחד ${DICE} קוביות שרק הוא רואה. בתורות מהמרים כמה קוביות של אותה פאה יש בין שניכם, למשל "לפחות ארבע חמישיות".`, 'בכל תור: או מעלים את ההימור, או קוראים "שקרן" ופותחים הכול.', 'שיקרת ונתפסת? שותים. האשמת סתם? גם שותים.'], 'ראשון לשני ניצחונות. ככל שהפער גדול יותר, שותים יותר.', 'מגלגלים 🎲', round);
  },
};
