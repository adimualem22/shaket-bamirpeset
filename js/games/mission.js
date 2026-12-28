// 🕵️ המשימה הסודית: כל אחד מקבל משימה נסתרת שרצה ברקע של המשחקים הבאים. הניהול ב־core/mission.js
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g, say } from '../core/gender.js';
import { intro, between } from './kit.js';
import { setMission, SPAN } from '../core/mission.js';
import MISSIONS from '../data/mission.js';

export default {
  id: 'mission', emoji: '🕵️', title: 'המשימה הסודית', desc: 'משימה נסתרת לכל אחד, שרצה ברקע של שלושה משחקים',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const got = [null, null];
    async function give() {
      for (const p of [first, 1 - first]) { await passPhone(root, p, 'משימה סודית. השני לא מציץ!'); if (!ctx.alive) return; got[p] = await choose(p); if (!ctx.alive) return; }
      ctx.dbg = { got }; between(ctx, [h('div', { class: 'bigword' }, '🕵️'), h('h2', null, 'המשימות יצאו לדרך'), h('p', null, `יש לכם ${SPAN} משחקים. ממשיכים לשחק כרגיל, ובלי להתנהג מוזר.`), h('p', null, 'הצלחת? תפסת? לוחצים על 🕵️ למעלה במסך. שם אפשר גם להציץ שוב במשימה שלך.')], 'ממשיכים כרגיל 😇', () => { setMission(got); ctx.finish({ title: `המשימות פעילות ל־${SPAN} משחקים`, winner: null, entries: [0, 1].map((p) => ({ p, sips: 1, reason: 'לחיי הסוכנים' })) }); });
    }
    function choose(p) {
      return new Promise((res) => { const two = ctx.drawMany('mission', MISSIONS, 2).map((m) => say(m.t, p)); let done = false; clear(root); root.append(h('div', { class: `vq center who${p}` }, `${name(p)}, ${g(p, 'בחר', 'בחרי')} משימה אחת`), h('div', { class: 'stack' }, two.map((t) => btn(t, () => { if (done) return; done = true; buzz(HAPTIC.ok); res(t); }, 'block knowme-opt mis-opt'))), h('p', { class: 'small muted center' }, 'אסור לבקש את זה ישירות. צריך לגרום לזה לקרות.')); });
    }
    intro(ctx, '🕵️', [`כל אחד בוחר בסתר משימה אחת, ויש לו ${SPAN} משחקים לבצע אותה בלי שהשני ישים לב.`, 'הצלחת? השני שותה. תפסו אותך על חם? שותים. נגמר הזמן? גם שותים.'], 'המשימות רצות ברקע, וממשיכים לשחק כרגיל.', 'לקבל משימה 🕵️', give);
  },
};
