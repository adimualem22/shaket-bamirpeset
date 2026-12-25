// 🚫 טאבו — מילת מטרה + 3 מילים אסורות, 45 שניות
import { h, clear, btn, buzz, HAPTIC, makeTimer, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import CARDS from '../data/taboo.js';
import { withCustom } from '../core/custom.js';

const ROUND_SEC = 45;
// ככל שהערב מתחמם נכנסות עוד מילים, והמילים מהשלב הקודם נשארות: יותר גיוון ופחות חזרות
const HEATS = { calm: ['calm'], comp: ['calm', 'comp'], spicy: ['comp', 'spicy'] };
export function tabooPool(cards, heat) { const ok = HEATS[heat]; return ok ? cards.filter((c) => c.h === 'any' || ok.includes(c.h)) : cards; }

export function tabooResult(describer, guesser, hits, fails) {
  const entries = [];
  const gs = hits + (hits > 6 ? 2 : 0);
  if (gs > 0) entries.push({ p: guesser, sips: gs, reason: hits > 6 ? `${hits} הצלחות + 2 בונוס` : `${hits} הצלחות` });
  if (fails > 0) entries.push({ p: describer, sips: 3 * fails, reason: `${fails} נפילות בלשון / דילוגים × 3` });
  if (fails >= 2) entries.push({ p: describer, shots: 1, reason: "2 נפילות ומעלה — צ'ייסר!" });
  return { winner: null, entries };
}

export default {
  id: 'taboo',
  emoji: '🚫',
  title: 'טאבו',
  desc: 'מתארים מילה בלי המילים האסורות — 45 שניות',
  start(ctx) {
    const root = ctx.root;
    const describer = ctx.starter();
    const guesser = 1 - describer;

    function intro() {
      clear(root);
      root.append(
        h('div', { class: 'card stack' },
          h('h2', null, '🚫 איך משחקים'),
          h('p', null, h('b', null, name(describer)), ` ${g(describer, 'מחזיק', 'מחזיקה')} את הטלפון ${g(describer, 'ומתאר', 'ומתארת')} את המילה — בלי להגיד אף אחת מהמילים האסורות. ${name(guesser)} ${g(guesser, 'מנחש', 'מנחשת')}.`),
          h('ul', { class: 'small muted' },
            h('li', null, `${name(guesser)} שותה שלוק על כל הצלחה (+2 בונוס מעל 6)`),
            h('li', null, `${name(describer)} שותה 3 שלוקים על כל נפילה בלשון / דילוג, ו-2 נפילות = צ'ייסר`))),
        btn('התחלה ▶', () => passPhone(root, describer, `${name(guesser)} — לא להציץ!`).then(play), 'primary huge block'),
      );
    }

    function play() {
      clear(root);
      let hits = 0;
      let fails = 0;
      let running = true;
      const word = h('div', { class: 'bigword' });
      const forbidden = h('div', { class: 'stack center' });
      const score = h('div', { class: 'center' }, h('span', { class: 'pill' }, '✅ 0'), ' ', h('span', { class: 'pill' }, '❌ 0'));
      const card = h('div', { class: 'card glow stack', style: { flex: '1', justifyContent: 'center' } }, word, h('div', { class: 'small muted center' }, 'אסור להגיד:'), forbidden);
      const timer = makeTimer(ctx, ROUND_SEC, { onEnd: end });
      const okBtn = btn(`${g(guesser, 'ניחש', 'ניחשה')}! +1`, () => mark(true), 'good huge');
      const noBtn = btn('נפלתי בלשון / דילוג', () => mark(false), 'bad huge');
      root.append(timer.el, score, card, h('div', { class: 'row' }, okBtn, noBtn));

      function next() {
        const c = ctx.drawHeat('taboo', tabooPool(withCustom('taboo', CARDS), ctx.heat), 'mix');
        word.textContent = c.w;
        clear(forbidden);
        c.f.forEach((f) => forbidden.append(h('div', { style: { fontSize: '24px', fontWeight: '800', color: 'var(--bad)' } }, `🚫 ${f}`)));
      }
      function mark(ok) {
        if (!running) return;
        if (ok) { hits += 1; buzz(HAPTIC.ok); } else { fails += 1; buzz(HAPTIC.bad); }
        score.replaceChildren(h('span', { class: 'pill' }, `✅ ${hits}`), ' ', h('span', { class: 'pill' }, `❌ ${fails}`));
        card.classList.remove('flash-good', 'flash-bad');
        void card.offsetWidth;
        card.classList.add(ok ? 'flash-good' : 'flash-bad');
        next();
      }
      function end() {
        running = false;
        okBtn.disabled = true;
        noBtn.disabled = true;
        const res = tabooResult(describer, guesser, hits, fails);
        root.append(btn('⏰ נגמר הזמן — לתוצאה 🥃', () => ctx.finish({ title: `${hits} הצלחות · ${fails} נפילות`, winner: res.winner, entries: res.entries }), 'primary huge block'));
      }
      next();
      timer.start();
    }

    intro();
  },
};
