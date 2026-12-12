// 🎲 הימור טריוויה — מהמרים 1 עד 5 שלוקים לפני שרואים את התשובות
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import QUESTIONS from '../data/trivia.js';

export const PER_PLAYER = 3;

export function betEntries(p, bet, right) {
  return right
    ? [{ p: 1 - p, sips: bet, raw: true, reason: `${name(p)} ${g(p, 'צדק', 'צדקה')} בהימור על ${bet}` }]
    : [{ p, sips: bet, raw: true, reason: `טעות בהימור על ${bet}` }];
}

export function triviaFinal(score) {
  if (score[0] === score[1]) return { winner: null, entries: [0, 1].map((p) => ({ p, sips: 1, reason: 'תיקו בטריוויה' })) };
  const winner = score[0] > score[1] ? 0 : 1;
  return { winner, entries: [{ p: 1 - winner, sips: 2, reason: `פחות תשובות נכונות (${score[1 - winner]} מול ${score[winner]})` }] };
}

export default {
  id: 'trivia',
  emoji: '🎲',
  title: 'הימור טריוויה',
  desc: 'מהמרים 1 עד 5 שלוקים לפני כל שאלה. טעות: שותים את ההימור',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const total = PER_PLAYER * 2;
    const qs = ctx.drawMany('trivia', QUESTIONS, total);
    const score = [0, 0];

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🎲'),
        h('p', null, `${PER_PLAYER} שאלות לכל אחד, בתורות. רואים את השאלה, מהמרים 1 עד 5 שלוקים, ורק אז נפתחות התשובות.`),
        h('p', null, 'צדקת: השני/ה שותה את ההימור. טעית: את/ה שותה אותו. בסוף, מי שצדק/ה פחות שותה עוד 2.'),
        btn('מתחילים 🎲', () => turn(0), 'primary huge block')));
    }

    async function turn(i) {
      if (i >= total) { end(); return; }
      const p = i % 2 === 0 ? first : 1 - first;
      const q = qs[i];
      if (i > 0) await passPhone(root, p, `שאלה ${i + 1} מתוך ${total}`);
      if (!ctx.alive) return;
      clear(root);
      const bets = h('div', { class: 'row trivia-bets' });
      root.append(
        h('div', { class: `center small who${p}` }, `${name(p)} · שאלה ${i + 1}/${total}`),
        h('div', { class: 'vq center' }, q.q),
        h('div', { class: 'center' }, `על כמה שלוקים ${g(p, 'אתה', 'את')} ${g(p, 'מהמר', 'מהמרת')}?`),
        bets);
      [1, 2, 3, 4, 5].forEach((b) => bets.append(btn(String(b), () => { buzz(HAPTIC.tap); ask(b); }, 'trivia-bet')));

      function ask(bet) {
        clear(root);
        const opts = h('div', { class: 'stack' });
        root.append(
          h('div', { class: `center small who${p}` }, `${name(p)} · הימור על ${bet} 🥤`),
          h('div', { class: 'vq center' }, q.q),
          opts);
        const buttons = q.o.map((o, k) => btn(o, () => pick(k), 'block knowme-opt'));
        opts.append(...buttons);
        let done = false;
        function pick(k) {
          if (done) return;
          done = true;
          const right = k === q.a;
          if (right) score[p] += 1;
          buzz(right ? HAPTIC.ok : HAPTIC.bad);
          buttons.forEach((b, j) => {
            b.disabled = true;
            if (j === q.a) b.classList.add('good');
            else if (j === k) b.classList.add('bad');
          });
          root.append(
            h('div', { class: 'bigword' }, right ? '✅ נכון!' : '❌ טעות'),
            btn('שותים וממשיכים 🥤', async () => {
              await ctx.drink({ title: right ? 'הימור מנצח' : 'הימור מפסיד', winner: null, entries: betEntries(p, bet, right) });
              if (ctx.alive) turn(i + 1);
            }, 'primary huge block'));
        }
      }
    }

    function end() {
      const res = triviaFinal(score);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🤝 תיקו' : `🧠 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ${score[0]} נכונות · ${name(1)}: ${score[1]} נכונות`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'הימור טריוויה', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
