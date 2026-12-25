// ☠️ הכוס המורעלת: כל אחד מרעיל בסתר כוס אחת מתוך תשע, ובוחרים בתורות
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, wait } from './kit.js';

const COLORS = ['#ff5c93', '#ffb547', '#5df0a5', '#55c8ff', '#b98bff', '#ff7a5c', '#ffe07a', '#7af0e0', '#ff8fd0'];

// מה קורה כשבוחרים כוס: 'safe' | 'dead' | 'both' (שניכם הרעלתם אותה)
export function sipOutcome(i, poison) {
  if (poison[0] === i && poison[1] === i) return 'both';
  return poison[0] === i || poison[1] === i ? 'dead' : 'safe';
}

function glassSvg(color, empty) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 60 70');
  s.innerHTML = `<path d="M10 8 L15 64 Q30 68 45 64 L50 8" fill="rgba(210,230,255,.10)"/>${empty ? '' : `<path d="M12.2 26 Q30 31 47.8 26 L44.6 60 Q30 64 15.4 60 Z" fill="${color}"/><ellipse cx="30" cy="26.5" rx="17.7" ry="3.6" fill="#fff" opacity=".45"/><circle cx="24" cy="44" r="1.8" fill="#fff" opacity=".6"/><circle cx="35" cy="38" r="1.3" fill="#fff" opacity=".6"/><circle cx="31" cy="52" r="1.5" fill="#fff" opacity=".5"/>`}<path d="M10 8 L15 64 Q30 68 45 64 L50 8" fill="none" stroke="rgba(230,240,255,.85)" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="30" cy="8" rx="20" ry="4" fill="none" stroke="rgba(230,240,255,.85)" stroke-width="2"/><path d="M17 18 L20 54" stroke="#fff" stroke-width="2.4" opacity=".35" stroke-linecap="round"/>`;
  return s;
}

export default {
  id: 'poison',
  emoji: '☠️',
  title: 'הכוס המורעלת',
  desc: 'כל אחד מרעיל בסתר כוס אחת מתוך תשע. בוחרים בתורות, ומי שנופל על הרעל שותה',
  start(ctx) {
    const root = ctx.root;
    const pts = [0, 0];
    let first = ctx.starter();
    let rounds = 0;

    async function round() {
      const poison = [null, null];
      ctx.dbg = { poison };
      for (const p of [first, 1 - first]) {
        await passPhone(root, p, `${g(p, 'בחר', 'בחרי')} בסתר איזו כוס להרעיל. ${name(1 - p)}, לא להציץ.`);
        if (!ctx.alive) return;
        poison[p] = await choose(p);
        if (!ctx.alive) return;
      }
      table(poison);
    }

    function choose(p) {
      return new Promise((resolve) => {
        clear(root);
        const cells = COLORS.map((c, i) => {
          const b = h('button', { type: 'button', class: 'glass', 'aria-label': `כוס ${i + 1}` }, glassSvg(c));
          b.addEventListener('click', async () => { if (b.parentElement.classList.contains('lock')) return; b.parentElement.classList.add('lock'); b.classList.add('dead'); b.append(h('span', { class: 'gl-tag' }, '☠️')); buzz(HAPTIC.bad); await wait(ctx, 900); resolve(i); });
          return b;
        });
        root.append(h('h2', { class: 'center' }, '🤫 איזו כוס להרעיל?'), h('p', { class: 'center muted small' }, `${g(p, 'זכור', 'זכרי')} איפה שמת. גם הרעל שלך מסוכן לך.`), h('div', { class: 'glasses' }, cells));
      });
    }

    async function table(poison) {
      await passPhone(root, first, 'מניחים את הטלפון על השולחן. מעכשיו שניכם רואים.');
      if (!ctx.alive) return;
      let turn = first;
      const gone = new Set();
      clear(root);
      const who = h('h2', { class: 'center' });
      const sub = h('p', { class: 'center muted small' });
      const grid = h('div', { class: 'glasses' });
      const paint = () => { clear(who); who.append(h('span', { class: `who${turn}` }, name(turn)), g(turn, ' בוחר כוס', ' בוחרת כוס')); sub.textContent = `נשארו ${9 - gone.size} כוסות`; };
      const cells = COLORS.map((c, i) => {
        const b = h('button', { type: 'button', class: 'glass', 'aria-label': `כוס ${i + 1}` }, glassSvg(c));
        b.addEventListener('click', () => drink(i));
        return b;
      });
      grid.append(...cells);
      root.append(scoreLine(pts), who, sub, grid);
      paint();
      buzz(HAPTIC.start);

      async function drink(i) {
        if (gone.has(i) || grid.classList.contains('lock')) return;
        grid.classList.add('lock');
        const p = turn;
        cells[i].classList.add('lift'); sub.textContent = '...'; buzz([20, 180, 20, 180, 20, 180, 20]);
        await wait(ctx, 1100);
        const out = sipOutcome(i, poison);
        cells[i].classList.remove('lift'); clear(cells[i]); cells[i].append(glassSvg(COLORS[i], true)); gone.add(i);
        if (out === 'safe') {
          cells[i].classList.add('gone'); cells[i].append(h('span', { class: 'gl-tag' }, '✅')); buzz(HAPTIC.ok);
          turn = 1 - turn; paint(); grid.classList.remove('lock');
          return;
        }
        buzz(HAPTIC.timerEnd);
        [0, 1].forEach((q) => { const c = cells[poison[q]]; c.classList.add('dead'); if (!c.querySelector('.gl-tag')) c.append(h('span', { class: 'gl-tag' }, '☠️')); });
        rounds += 1;
        const own = poison[p] === i;
        sub.textContent = out === 'both' ? 'שניכם הרעלתם את אותה כוס!' : own ? 'הרעל של עצמך!' : 'נפלת בדיוק על הרעל!';
        await wait(ctx, 1500);
        if (out === 'both') await ctx.drink({ title: '☠️ אותה כוס בדיוק', winner: null, entries: [0, 1].map((q) => ({ p: q, sips: 3, reason: 'חשבתם אותו דבר. מפחיד' })) });
        else { pts[1 - p] += 1; await ctx.drink({ title: `☠️ ${name(p)} ${g(p, 'שתה', 'שתתה')} רעל`, winner: 1 - p, entries: [{ p, sips: own ? 5 : 4, alt: true, reason: own ? 'שכחת איפה שמת אותו' : 'הכוס המורעלת' }] }); }
        if (!ctx.alive) return;
        first = 1 - first;
        if (pts[0] === 2 || pts[1] === 2 || rounds >= 5) { const w = pts[0] === pts[1] ? null : pts[0] > pts[1] ? 0 : 1; ctx.finish({ title: `הכוס המורעלת · ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`, winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 2, alt: true, reason: 'הפסד במשחק' }] }); } else {
          clear(root); root.append(h('div', { class: 'card stack center' }, scoreLine(pts), h('h2', null, 'מוזגים מחדש')), btn('עוד סיבוב ☠️', round, 'primary huge block'));
        }
      }
    }

    intro(ctx, '☠️', ['תשע כוסות על המסך. כל אחד מרעיל בסתר כוס אחת.', 'אחר כך בוחרים כוסות בתורות. מי שנופל על רעל שותה. גם על הרעל של עצמו.'], 'ראשון לשני ניצחונות.', 'מתחילים ☠️', round);
  },
};
