// ✍️ ציור על הגב: מציירים באצבע על הגב של השני, והוא בוחר מה זה מתוך ארבע אפשרויות
import { h, clear, buzz, HAPTIC, passPhone, makeTimer, btn } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, scoreLine, wait, endBy, between, shuffle } from './kit.js';
import { FAMILIES, WORDS } from '../data/backdraw.js';

const ITEMS = FAMILIES.flatMap((f, i) => Object.entries(f).map(([k, [t, d]]) => ({ h: 'any', k, t, d, fam: i })));
export const LEVELS = ['קל', 'קל', 'צורות דומות', 'צורות דומות', 'מילים', 'מילים'];
const NS = 'http://www.w3.org/2000/svg';
function pic(it) { if (it.word) return h('span', { class: 'bd-word' }, it.word); const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.innerHTML = `<path d="${it.d}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`; return s; }
// בשלב 1–2 האפשרויות שונות לגמרי, ב־3–4 מאותה משפחה, וב־5–6 מילים שנראות דומה
export function options(k, draw) {
  if (k >= 4) { const row = draw('backwords', WORDS.map((w) => ({ ...w, t: w.w.join() }))); const o = shuffle(row.w).map((word) => ({ word })); return { o, a: Math.floor(Math.random() * 4) }; }
  const it = draw('backdraw', ITEMS); const same = ITEMS.filter((x) => x.fam === it.fam && x !== it); const rest = shuffle(ITEMS.filter((x) => x.fam !== it.fam)).filter((x, i, a) => a.findIndex((y) => y.fam === x.fam) === i);
  const o = shuffle([it, ...(k < 2 ? rest : same).slice(0, 3)]); return { o, a: o.indexOf(it) };
}

export default {
  id: 'backdraw',
  emoji: '✍️',
  title: 'ציור על הגב',
  desc: 'מציירים באצבע על הגב, והשני צריך להרגיש מה זה ולבחור מתוך ארבע',
  start(ctx) {
    const root = ctx.root; const pts = [0, 0]; const first = ctx.starter();
    async function round(k) {
      if (k === 6) { endBy(ctx, 'ציור על הגב', pts, 3); return; }
      const artist = k % 2 ? 1 - first : first; const feel = 1 - artist; const q = options(k, ctx.draw); const it = q.o[q.a];
      ctx.dbg = { q, artist };
      await passPhone(root, artist, `${name(feel)} ${g(feel, 'מסתובב', 'מסתובבת')} עם הגב אליך.`);
      if (!ctx.alive) return;
      clear(root);
      let over = false; const next = () => { if (over) return; over = true; timer.stop(); choose(k, q, feel); };
      const timer = makeTimer(ctx, 25, { onEnd: next });
      root.append(h('h2', { class: 'center' }, prep(`${g(artist, 'צייר', 'ציירי')} באצבע על הגב של ${name(feel)}`)), h('div', { class: 'bd-main' }, pic(it), it.word ? null : h('div', { class: 'muted' }, it.t)), timer.el, h('p', { class: 'center small muted' }, it.word ? 'אותיות דפוס גדולות, אחת אחרי השנייה באותו מקום.' : 'לאט וגדול. מותר פעמיים, אסור לדבר.'), btn('ציירתי, מסתירים 🙈', next, 'primary huge block'));
      timer.start();
    }
    async function choose(k, q, feel) {
      await passPhone(root, feel, 'מה הרגשת על הגב?');
      if (!ctx.alive) return;
      clear(root); let done = false;
      const cells = q.o.map((it, i) => h('button', { type: 'button', class: 'bd-opt', 'aria-label': it.word || it.t, onclick: () => answer(i) }, pic(it), it.word ? null : h('span', null, it.t)));
      root.append(scoreLine(pts, 3), h('h2', { class: 'center' }, 'מה ציירו לך?'), h('div', { class: 'bd-grid' }, cells));
      async function answer(i) {
        if (done) return; done = true; const ok = i === q.a; cells[q.a].classList.add('ok'); if (!ok) cells[i].classList.add('no'); buzz(ok ? HAPTIC.ok : HAPTIC.bad); if (ok) pts[feel] += 1;
        await wait(ctx, 1500);
        if (!ok) await ctx.drink({ title: 'זה לא מה שציירו', winner: null, entries: [0, 1].map((p) => ({ p, sips: 2, reason: p === feel ? 'לא הרגשת נכון' : 'והציור לא היה ברור' })) });
        if (!ctx.alive) return;
        if (k === 5) round(6); else between(ctx, [scoreLine(pts, 3), h('h2', null, ok ? 'הרגשת נכון! 👏' : 'מתחלפים'), h('p', { class: 'muted' }, `הבא: ${LEVELS[k + 1]}`)], 'ממשיכים ✍️', () => round(k + 1));
      }
    }
    intro(ctx, '✍️', ['אחד מסתובב, והשני מצייר לו באצבע על הגב את מה שמופיע במסך.', 'אחר כך בוחרים מתוך ארבע אפשרויות מה זה היה. טעיתם? שניכם שותים.'], 'שישה ציורים: קל, צורות דומות, ומילים. מי שהרגיש נכון יותר פעמים מנצח.', 'להסתובב ✍️', () => round(0));
  },
};
