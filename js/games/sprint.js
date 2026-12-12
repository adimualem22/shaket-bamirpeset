// 🔤 ספרינט אותיות — אות וקטגוריה, כל אחד בתורו אומר מילה, הזמן מתקצר
import { h, clear, btn, buzz, HAPTIC, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import CATS, { LETTERS } from '../data/sprint.js';

export const ROUNDS = 3;
export const STUCK_SIPS = 3;

// זמן לכל מילה: מתחיל ב-6 שניות, יורד חצי שנייה כל 4 מילים, לא פחות מ-3
export function wordTime(words) {
  return Math.max(3, 6 - Math.floor(words / 4) * 0.5);
}

export function sprintFinal(stuck) {
  if (stuck[0] === stuck[1]) return { winner: null, entries: [] };
  const loser = stuck[0] > stuck[1] ? 0 : 1;
  return { winner: 1 - loser, entries: [{ p: loser, sips: 2, reason: `נתקעת יותר פעמים (${stuck[loser]} מול ${stuck[1 - loser]})` }] };
}

export default {
  id: 'sprint',
  emoji: '🔤',
  title: 'ספרינט אותיות',
  desc: 'אות וקטגוריה, מילה בתור, והזמן רק מתקצר. מי שנתקע שותה',
  full: true,
  start(ctx) {
    const root = ctx.root;
    const stuck = [0, 0];
    const first = ctx.starter();
    const used = new Set();

    function pickLetter() {
      const pool = LETTERS.filter((l) => !used.has(l));
      const l = pool[Math.floor(Math.random() * pool.length)];
      used.add(l);
      return l;
    }

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🔤'),
        h('p', null, `${ROUNDS} סיבובים. בכל סיבוב יש אות וקטגוריה. בתורות, אומרים בקול מילה מהקטגוריה שמתחילה באות ולוחצים "אמרתי".`),
        h('p', null, `לכל מילה יש 6 שניות, וכל 4 מילים הזמן מתקצר עד 3 שניות. נגמר הזמן, או שהשני/ה פוסל/ת מילה: נתקעת, ${STUCK_SIPS} שלוקים.`),
        h('p', { class: 'small muted' }, 'אסור לחזור על מילה שכבר נאמרה בסיבוב.'),
        btn('מתחילים 🔤', () => round(0), 'primary huge block')));
    }

    function round(r) {
      if (r >= ROUNDS) { end(); return; }
      const letter = pickLetter();
      const cat = ctx.draw('sprint', CATS).t;
      let p = r % 2 === 0 ? first : 1 - first;
      let words = 0;
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, `סיבוב ${r + 1} מתוך ${ROUNDS}`),
        h('div', { class: 'sprint-letter' }, letter),
        h('div', { class: 'vq' }, cat),
        btn(`${name(p)} ${g(p, 'פותח', 'פותחת')} — יאללה!`, () => turn(), 'primary huge block')));

      function turn() {
        clear(root);
        let over = false;
        const t = wordTime(words);
        const timer = makeTimer(ctx, t, { onEnd: () => fail('נגמר הזמן ⏰') });
        root.append(
          h('div', { class: 'sprint-head' },
            h('span', { class: 'sprint-letter small' }, letter),
            h('span', null, cat)),
          h('div', { class: `center bigword who${p}` }, name(p)),
          h('div', { class: 'center small muted' }, `${words} מילים עד עכשיו · ${t} שניות למילה`),
          timer.el,
          btn('✅ אמרתי!', () => {
            if (over) return;
            over = true;
            timer.stop();
            buzz(HAPTIC.tap);
            words += 1;
            p = 1 - p;
            turn();
          }, 'primary huge block'),
          btn('🚫 פסילה! (המילה לא עוברת)', () => fail('המילה נפסלה 🚫'), 'ghost block'));
        timer.start();

        async function fail(why) {
          if (over) return;
          over = true;
          timer.stop();
          stuck[p] += 1;
          buzz(HAPTIC.bad);
          clear(root);
          root.append(h('div', { class: 'card stack center' },
            h('div', { class: 'bigword' }, '😵'),
            h('div', null, why),
            h('p', null, `${name(p)} ${g(p, 'נתקע', 'נתקעה')} אחרי ${words} מילים.`)),
          btn('שותים וממשיכים 🥤', async () => {
            await ctx.drink({ title: 'נתקעת בספרינט', winner: null, entries: [{ p, sips: STUCK_SIPS, alt: true, reason: `נתקעת באות ${letter}` }] });
            if (ctx.alive) round(r + 1);
          }, 'primary huge block'));
        }
      }
    }

    function end() {
      const res = sprintFinal(stuck);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🤝 תיקו' : `🏃 ${name(res.winner)}`),
        h('p', null, `${name(0)} ${g(0, 'נתקע', 'נתקעה')} ${stuck[0]} · ${name(1)} ${g(1, 'נתקע', 'נתקעה')} ${stuck[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'ספרינט אותיות', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
