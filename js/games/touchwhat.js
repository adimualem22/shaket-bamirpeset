// 🫳 מה נגע בך? עיניים עצומות, יד מושטת, והשני נוגע במשהו. על היד בלבד
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, scoreLine, shuffle, wait, endBy } from './kit.js';
import THINGS from '../data/touchwhat.js';

const TURNS = 6;
export default {
  id: 'touchwhat', emoji: '🫳', title: 'מה נגע בך?', desc: 'עיניים עצומות ויד מושטת. ציפורן, קרח, נשיפה או שפתיים?',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const pts = [0, 0];
    async function turn(i) {
      if (i >= TURNS) { endBy(ctx, 'מה נגע בך', pts, 2); return; }
      const p = i % 2 ? 1 - first : first; const q = 1 - p; await passPhone(root, p, prep(`${name(q)} ${g(q, 'עוצם', 'עוצמת')} עיניים ${g(q, 'ומושיט', 'ומושיטה')} יד`)); if (!ctx.alive) return; show(i, p, q, ctx.draw('touchwhat', THINGS));
    }
    function show(i, p, q, it) {
      clear(root); ctx.dbg = { it }; root.append(h('div', { class: 'card stack center' }, h('div', { class: `small who${p}` }, `${g(p, 'רק אתה רואה', 'רק את רואה')} את זה`), h('div', { class: 'bigword' }, it.e), h('div', { class: 'vq' }, it.t), h('p', null, it.how), h('p', { class: 'small muted' }, 'רק על היד, כשלוש שניות, ובלי לצחוק.')), btn('נגעתי, אפשר לפתוח עיניים ✋', () => { buzz(HAPTIC.ok); guess(i, p, q, it); }, 'primary huge block'), btn(it.need ? '🔄 אין לי כזה, משהו אחר' : '🔄 משהו אחר', () => { buzz(HAPTIC.tap); show(i, p, q, ctx.draw('touchwhat', THINGS)); }, 'ghost block'));
    }
    function guess(i, p, q, it) {
      clear(root); let done = false; const opts = shuffle([it, ...shuffle(THINGS.filter((x) => x.t !== it.t)).slice(0, 5)]); const list = opts.map((o) => { const b = h('button', { type: 'button', class: 'tw-opt', onclick: () => pick(o) }, h('span', null, o.e), o.t); b.dataset.o = o.t; return b; });
      root.append(scoreLine(pts, 3), h('div', { class: `vq center who${q}` }, `${name(q)}, מה נגע בך?`), h('div', { class: 'tw-grid' }, list));
      async function pick(o) { if (done) return; done = true; const ok = o.t === it.t; if (ok) pts[q] += 1; opts.forEach((x, k) => { if (x.t === it.t) list[k].classList.add('good'); else if (x.t === o.t) list[k].classList.add('bad'); }); buzz(ok ? HAPTIC.ok : HAPTIC.bad); await wait(ctx, 1300); await ctx.drink({ title: `🫳 זה היה: ${it.e} ${it.t}`, winner: ok ? q : p, entries: ok ? [{ p, sips: 1, reason: 'גילו אותך' }] : [{ p: q, sips: 2, alt: true, reason: 'לא זיהית' }] }); if (ctx.alive) turn(i + 1); }
    }
    intro(ctx, '🫳', ['אחד עוצם עיניים ומושיט יד. השני רואה במסך במה לגעת, ונוגע בעדינות.', 'פותחים עיניים ומנחשים מתוך שש אפשרויות. טעות: שותים.'], 'שלוש נגיעות לכל אחד. רק על היד.', 'לעצום עיניים 🫳', () => turn(0));
  },
};
