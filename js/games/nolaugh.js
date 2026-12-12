// 😐 אסור לצחוק — אחד מנסה להצחיק, השני מחזיק פרצוף רציני 30 שניות
import { h, clear, btn, buzz, HAPTIC, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import MISSIONS from '../data/nolaugh.js';

export const ROUNDS = 4;
export const SECONDS = 30;

// funny = מי שמצחיק, laughedAt = שניות עד הצחוק או null אם השני שרד
export function nolaughEntries(funny, laughedAt) {
  const serious = 1 - funny;
  if (laughedAt == null) return [{ p: funny, sips: 2, reason: 'לא הצלחת להצחיק' }];
  const entries = [{ p: serious, sips: 3, reason: 'צחקת 😂' }];
  if (laughedAt < 10) entries.push({ p: serious, shots: 1, reason: `נשברת כבר אחרי ${Math.max(1, Math.round(laughedAt))} שניות` });
  return entries;
}

export default {
  id: 'nolaugh',
  emoji: '😐',
  title: 'אסור לצחוק',
  desc: 'אחד עושה משימה מצחיקה, השני חייב להישאר רציני 30 שניות',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const missions = ctx.drawMany('nolaugh', MISSIONS, ROUNDS);
    const laughs = [0, 0];

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '😐'),
        h('p', null, `${ROUNDS} סיבובים, מתחלפים בתפקידים. מי שמצחיק/ה מקבל/ת משימה, ומי שרציני/ת צריך/ה להחזיק פרצוף ${SECONDS} שניות. בלי לגעת.`),
        h('p', null, 'צחקת: 3 שלוקים, ואם זה קרה בפחות מ-10 שניות גם צ׳ייסר. שרדת: מי שניסה להצחיק שותה 2.'),
        btn('מתחילים 😐', () => round(0), 'primary huge block')));
    }

    function round(i) {
      if (i >= ROUNDS) { end(); return; }
      const funny = i % 2 === 0 ? first : 1 - first;
      const serious = 1 - funny;
      const m = missions[i];
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, `סיבוב ${i + 1} מתוך ${ROUNDS}`),
        h('div', null, h('b', { class: `who${funny}` }, name(funny)), ` ${g(funny, 'מצחיק', 'מצחיקה')}, `, h('b', { class: `who${serious}` }, name(serious)), ` ${g(serious, 'נשאר רציני', 'נשארת רצינית')}`),
        h('div', { class: 'small muted' }, 'המשימה:'),
        h('div', { class: 'vq' }, m.t),
        btn('▶️ מתחילים את 30 השניות', () => play(), 'primary huge block')));

      function play() {
        let over = false;
        clear(root);
        const timer = makeTimer(ctx, SECONDS, { onEnd: () => done(null) });
        root.append(
          h('div', { class: 'vq center' }, m.t),
          timer.el,
          btn(`😂 ${name(serious)} ${g(serious, 'צחק', 'צחקה')}!`, () => done(timer.stop()), 'primary huge block'),
          btn(`😐 ${g(serious, 'שרד', 'שרדה')} עד הסוף`, () => { timer.stop(); done(null); }, 'ghost block'));
        timer.start();

        async function done(at) {
          if (over) return;
          over = true;
          if (at != null) laughs[serious] += 1;
          buzz(at != null ? HAPTIC.bad : HAPTIC.ok);
          await ctx.drink({ title: at != null ? 'צחוק!' : 'פרצוף פוקר', winner: at != null ? funny : serious, entries: nolaughEntries(funny, at) });
          if (ctx.alive) round(i + 1);
        }
      }
    }

    function end() {
      const winner = laughs[0] === laughs[1] ? null : (laughs[0] < laughs[1] ? 0 : 1);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, winner == null ? '🤝 תיקו' : `😐 ${name(winner)}`),
        h('p', null, `${name(0)} ${g(0, 'צחק', 'צחקה')} ${laughs[0]} · ${name(1)} ${g(1, 'צחק', 'צחקה')} ${laughs[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'אסור לצחוק', winner, entries: [] }), 'primary huge block'));
    }

    intro();
  },
};
