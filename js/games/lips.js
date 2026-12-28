// 👄 קריאת שפתיים: אחד אומר משפט בלי קול, השני בוחר אותו מתוך ארבעה דומים
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g, say, prep } from '../core/gender.js';
import { intro, scoreLine, shuffle, wait, endBy } from './kit.js';
import LIPS from '../data/lips.js';

const TURNS = 4;
export default {
  id: 'lips', emoji: '👄', title: 'קריאת שפתיים', desc: 'אומרים משפט בלי קול, והשני בוחר אותו מתוך ארבעה דומים',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const pts = [0, 0]; const qs = ctx.drawMany('lips', LIPS, TURNS);
    async function turn(i) {
      if (i >= TURNS) { endBy(ctx, 'קריאת שפתיים', pts, 2); return; }
      const p = i % 2 ? 1 - first : first; const q = 1 - p; const opts = shuffle(qs[i].o); const ans = opts[Math.floor(Math.random() * 4)];
      await passPhone(root, p, `משפט ${i + 1} מתוך ${TURNS}. להסתיר את המסך!`); if (!ctx.alive) return;
      ctx.dbg = { ans: say(ans, p) }; clear(root);
      root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, '🤫'), h('p', null, prep(`${g(p, 'תגיד', 'תגידי')} את זה ל${name(q)} עם השפתיים בלבד. בלי קול ובלי ידיים:`)), h('div', { class: 'lips-say' }, say(ans, p)), h('p', { class: 'small muted' }, 'מותר לחזור על זה פעמיים, לאט.')), btn('אמרתי ✋', async () => { await passPhone(root, q, 'עכשיו בוחרים מה נאמר'); if (ctx.alive) guess(); }, 'primary huge block'));
      function guess() {
        clear(root); let done = false; const list = opts.map((o) => btn(say(o, p), () => pick(o), 'block knowme-opt'));
        root.append(scoreLine(pts, 2), h('div', { class: 'vq center' }, `מה ${name(p)} ${g(p, 'אמר', 'אמרה')}?`), h('div', { class: 'stack' }, list), h('p', { class: 'small muted center' }, prep(`לא בטוחים? מותר לבקש ${g(p, 'ממנו', 'ממנה')} פעם אחת נוספת.`)));
        async function pick(o) {
          if (done) return; done = true; const ok = o === ans; opts.forEach((x, k) => { list[k].disabled = true; if (x === ans) list[k].classList.add('good'); else if (x === o) list[k].classList.add('bad'); }); buzz(ok ? HAPTIC.ok : HAPTIC.bad); if (ok) pts[q] += 1;
          await wait(ctx, 1300); await ctx.drink({ title: ok ? `👄 ${name(q)} ${g(q, 'קרא', 'קראה')} נכון` : `👄 זה היה: ${say(ans, p)}`, winner: ok ? q : p, entries: ok ? [{ p, sips: 1, reason: 'השפתיים ברורות מדי' }] : [{ p: q, sips: 3, alt: true, reason: 'לא קראת נכון' }] }); if (ctx.alive) turn(i + 1);
        }
      }
    }
    intro(ctx, '👄', ['אחד רואה משפט ואומר אותו רק עם השפתיים. בלי שום קול.', 'השני מקבל ארבעה משפטים דומים ובוחר מה נאמר. טעות: שותים.'], 'שני משפטים לכל אחד.', 'לזוז בשקט 👄', () => turn(0));
  },
};
