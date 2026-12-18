// 🤥 שתי אמיתות ושקר — כל אחד כותב שלוש עובדות על עצמו, אחת מהן שקר. לשני יש 20 שניות למצוא את השקר.
import { h, clear, btn, buzz, HAPTIC, passPhone, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';

export const SECONDS = 20;

export function shuffled3(lieIndex, rand = Math.random) {
  const order = [0, 1, 2];
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { order, lieAt: order.indexOf(lieIndex) };
}

// caught[p] = האם p תפס/ה את השקר של השני
export function truthsResult(caught) {
  const entries = [];
  [0, 1].forEach((p) => {
    if (caught[p]) entries.push({ p: 1 - p, sips: 3, reason: 'השקר שלך נתפס', alt: true });
    else entries.push({ p, sips: 2, reason: 'לא מצאת את השקר' });
  });
  const score = [0, 1].map((p) => (caught[p] ? 1 : 0) + (caught[1 - p] ? 0 : 1));
  const winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
  return { winner, entries };
}

export default {
  id: 'truths',
  emoji: '🤥',
  title: 'שתי אמיתות ושקר',
  desc: 'כל אחד כותב שלוש עובדות על עצמו, אחת שקר. לשני יש 20 שניות לתפוס אותו',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const caught = [false, false];

    async function write(p) {
      await passPhone(root, p, `${g(p, 'כתוב', 'כתבי')} שלוש עובדות על עצמך, ו${g(p, 'סמן', 'סמני')} איזו מהן שקר. ${name(1 - p)} לא ${g(1 - p, 'מסתכל', 'מסתכלת')}.`);
      return new Promise((resolve) => {
        clear(root);
        const inputs = [0, 1, 2].map((i) => h('input', { type: 'text', maxlength: '80', placeholder: `עובדה ${i + 1}`, class: 'input' }));
        let lie = -1;
        const marks = [0, 1, 2].map((i) => {
          const b = h('button', { type: 'button', class: 'btn small' }, 'זה השקר');
          b.addEventListener('click', () => {
            lie = i;
            marks.forEach((m, j) => { m.classList.toggle('primary', j === i); m.textContent = j === i ? 'השקר 🤥' : 'זה השקר'; });
          });
          return b;
        });
        const err = h('p', { class: 'small muted' });
        root.append(h('div', { class: 'card stack' },
          h('h2', null, `${name(p)}, שתי אמיתות ושקר`),
          ...[0, 1, 2].map((i) => h('div', { class: 'stack' }, inputs[i], marks[i])),
          err,
          btn('מוכן, להעביר ✅', () => {
            const texts = inputs.map((x) => x.value.trim());
            if (texts.some((t) => !t)) { err.textContent = 'צריך למלא את שלוש העובדות'; return; }
            if (lie < 0) { err.textContent = 'צריך לסמן איזו מהן שקר'; return; }
            resolve({ texts, lie });
          }, 'primary huge block')));
        inputs[0].focus();
      });
    }

    async function guess(p, set) {
      await passPhone(root, p, `יש לך ${SECONDS} שניות למצוא את השקר של ${name(1 - p)}.`);
      return new Promise((resolve) => {
        clear(root);
        const { order, lieAt } = shuffled3(set.lie);
        let answered = false;
        const pick = (i) => {
          if (answered) return;
          answered = true;
          timer.stop();
          resolve(i === lieAt);
        };
        const timer = makeTimer(ctx, SECONDS, { onEnd: () => pick(-1) });
        root.append(h('div', { class: 'stack' },
          h('h2', null, `מה השקר של ${name(1 - p)}?`),
          timer.el,
          ...order.map((src, i) => btn(set.texts[src], () => pick(i), 'block'))));
        timer.start();
      });
    }

    function reveal(p, ok, set) {
      return new Promise((resolve) => {
        buzz(ok ? HAPTIC.ok : HAPTIC.timerEnd);
        clear(root);
        root.append(h('div', { class: 'card stack center' },
          h('div', { class: 'bigword' }, ok ? '🎯' : '🤥'),
          h('p', null, ok ? `${name(p)} ${g(p, 'תפס', 'תפסה')} את השקר!` : `${name(p)} לא ${g(p, 'מצא', 'מצאה')} את השקר.`),
          h('p', { class: 'small muted' }, `השקר היה: ${set.texts[set.lie]}`),
          btn('הלאה ▶', resolve, 'primary huge block')));
      });
    }

    async function run() {
      clear(root);
      for (const writer of [first, 1 - first]) {
        const set = await write(writer);
        if (!ctx.alive) return;
        const guesser = 1 - writer;
        const ok = await guess(guesser, set);
        if (!ctx.alive) return;
        caught[guesser] = ok;
        await reveal(guesser, ok, set);
        if (!ctx.alive) return;
      }
      const res = truthsResult(caught);
      ctx.finish({ title: 'שתי אמיתות ושקר', winner: res.winner, entries: res.entries });
    }

    clear(root);
    root.append(h('div', { class: 'card stack center' },
      h('div', { class: 'bigword' }, '🤥'),
      h('p', null, 'כל אחד בתורו כותב שלוש עובדות על עצמו, ומסמן בסוד איזו מהן שקר. לשני יש 20 שניות לתפוס את השקר.'),
      h('p', { class: 'small muted' }, 'שקר טוב נשמע אמיתי. אמת טובה נשמעת מופרכת.'),
      btn('מתחילים 🤥', run, 'primary huge block')));
  },
};
