// 🧠 טלפתיה: שניכם עונים בסתר על אותה שאלה ומנסים לבחור אותו דבר
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, shuffle, wait, between } from './kit.js';
import QS from '../data/telepathy.js';

const ROUNDS = 6; const GOAL = 4;
const label = (o) => (o === 'הוא' ? name(0) : o === 'היא' ? name(1) : o);
export default {
  id: 'telepathy', emoji: '🧠', title: 'טלפתיה', desc: 'שניכם עונים בסתר ומנסים לבחור אותו דבר',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const qs = ctx.drawMany('telepathy', QS, ROUNDS); let hits = 0; const log = [];
    async function round(i) {
      const q = qs[i]; const pick = [null, null];
      for (const p of (i % 2 ? [1 - first, first] : [first, 1 - first])) {
        await passPhone(root, p, `שאלה ${i + 1} מתוך ${ROUNDS}. בסתר!`); if (!ctx.alive) return;
        pick[p] = await new Promise((res) => { clear(root); let done = false; ctx.dbg = { q }; root.append(h('div', { class: `center small who${p}` }, `מה ${name(1 - p)} ${g(1 - p, 'יבחר', 'תבחר')} עכשיו?`), h('div', { class: 'vq center' }, q.t.replace(/[^?]$/, '$&:')), h('div', { class: 'stack' }, shuffle(q.o).map((o) => { const b = btn(label(o), () => { if (done) return; done = true; buzz(HAPTIC.tap); res(o); }, 'block knowme-opt'); b.dataset.o = o; return b; })), h('p', { class: 'small muted center' }, 'לא מה שנכון, אלא מה ששניכם תבחרו.')); }); if (!ctx.alive) return;
      }
      const ok = pick[0] === pick[1]; if (ok) hits += 1; log.push(ok ? '💞' : '✖️'); clear(root); const cards = [0, 1].map((p) => h('div', { class: `tele-card p${p}` }, h('small', null, name(p)), h('b', null, label(pick[p])))); root.append(h('div', { class: 'vq center' }, q.t), h('div', { class: 'tele-row' }, cards), h('div', { class: 'heist-log' }, log.map((x) => h('span', null, x)))); await wait(ctx, 700); if (!ctx.alive) return; cards.forEach((c) => c.classList.add('open', ok ? 'good' : 'bad')); buzz(ok ? HAPTIC.ok : HAPTIC.bad); await wait(ctx, 1500); if (!ctx.alive) return;
      const next = () => { if (i + 1 < ROUNDS) round(i + 1); else end(); };
      if (ok) between(ctx, [h('div', { class: 'bigword' }, '💞'), h('h2', null, 'אותו ראש!'), h('p', null, `שניכם בחרתם: ${label(pick[0])}`), h('p', { class: 'small muted' }, `${hits} התאמות עד עכשיו`)], 'הלאה', next);
      else { await ctx.drink({ title: `🧠 ${name(0)}: ${label(pick[0])} · ${name(1)}: ${label(pick[1])}`, winner: null, entries: [0, 1].map((p) => ({ p, sips: 1, reason: 'לא קלטתם אחד את השני' })) }); if (ctx.alive) next(); }
    }
    function end() { const good = hits >= GOAL; ctx.finish({ title: `טלפתיה · ${hits} מתוך ${ROUNDS}. ${good ? 'אתם קוראים מחשבות 💞' : hits >= 2 ? 'יש חיבור, יש הפרעות בקו' : 'מי זה בכלל שיושב מולך?'}`, winner: null, entries: [0, 1].map((p) => ({ p, sips: good ? 1 : 3, raw: good, reason: good ? 'לחיי הטלפתיה' : `פחות מ־${GOAL} התאמות` })) }); }
    intro(ctx, '🧠', ['שניכם עונים בסתר על אותה שאלה. המטרה: לבחור בדיוק את אותו דבר.', 'לא התאים? שניכם שותים. כאן אתם באותו צוות.'], `${ROUNDS} שאלות. ${GOAL} התאמות זה ניצחון משותף.`, 'להתחבר 🧠', () => round(0));
  },
};
