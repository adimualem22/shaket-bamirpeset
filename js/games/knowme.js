// 💘 כמה את/ה מכיר/ה אותי — אחד עונה בסתר על עצמו, השני מנחש
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import QUESTIONS from '../data/knowme.js';
import { withCustom } from '../core/custom.js';

export const ROUNDS = 4; // 2 לכל אחד

// rounds: [{answerer, hit}]
export function knowmeFinal(rounds) {
  const hits = [0, 0]; // כמה ניחושים נכונים לכל מנחש
  rounds.forEach((r) => { if (r.hit) hits[1 - r.answerer] += 1; });
  if (hits[0] === hits[1]) {
    return { winner: null, hits, entries: [0, 1].map((p) => ({ p, sips: 1, reason: 'תיקו בהיכרות' })) };
  }
  const winner = hits[0] > hits[1] ? 0 : 1;
  return { winner, hits, entries: [{ p: 1 - winner, sips: 2, reason: `${hits[1 - winner]} ניחושים מול ${hits[winner]} — מכיר/ה פחות` }] };
}

export default {
  id: 'knowme',
  emoji: '💘',
  title: 'כמה את/ה מכיר/ה אותי',
  desc: 'אחד עונה בסתר על עצמו, השני מנחש. טעות עולה בשלוקים',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const rounds = [];
    const qs = ctx.drawMany('knowme', withCustom('knowme', QUESTIONS), ROUNDS);

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '💘'),
        h('p', null, `${ROUNDS} שאלות, 2 לכל אחד. מי שעונה בוחר/ת בסתר את התשובה האמיתית שלו/ה, ואז מעבירים לשני/ה לנחש.`),
        h('p', null, 'ניחוש לא נכון: המנחש/ת שותה 3. ניחוש נכון: מי שענה/תה שותה 2, כי מכירים אותו/ה מדי. בסוף, מי שניחש/ה פחות שותה עוד 2.'),
        btn('מתחילים 💘', () => round(0), 'primary huge block')));
    }

    async function round(i) {
      if (i >= ROUNDS) { end(); return; }
      const answerer = i % 2 === 0 ? first : 1 - first;
      const guesser = 1 - answerer;
      const q = qs[i];
      await passPhone(root, answerer, `${name(guesser)}, לא להציץ!`);
      if (!ctx.alive) return;
      const truth = await choose(answerer, q, `${name(answerer)}, מה התשובה האמיתית שלך? (בסתר 🤫)`);
      if (!ctx.alive) return;
      await passPhone(root, guesser, `${name(answerer)} ${g(answerer, 'בחר', 'בחרה')} תשובה. עכשיו ${g(guesser, 'תורך', 'תורך')} לנחש`);
      if (!ctx.alive) return;
      const guess = await choose(guesser, q, `מה ${name(answerer)} ${g(answerer, 'ענה', 'ענתה')}?`);
      if (!ctx.alive) return;
      const hit = guess === truth;
      rounds.push({ answerer, hit });
      buzz(hit ? HAPTIC.ok : HAPTIC.bad);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'vq' }, q.q),
        h('div', null, `${name(answerer)}: `, h('b', { class: `who${answerer}` }, q.o[truth])),
        h('div', null, `הניחוש של ${name(guesser)}: `, h('b', { class: `who${guesser}` }, q.o[guess])),
        h('div', { class: 'bigword' }, hit ? '🎯 בול!' : '❌ פספוס')));
      const entries = hit
        ? [{ p: answerer, sips: 2, reason: `${name(guesser)} ${g(guesser, 'מכיר', 'מכירה')} אותך מדי 💘` }]
        : [{ p: guesser, sips: 3, reason: 'ניחוש לא נכון' }];
      root.append(btn('שותים וממשיכים 🥤', async () => {
        await ctx.drink({ title: hit ? 'ניחוש נכון' : 'ניחוש שגוי', winner: null, entries });
        if (ctx.alive) round(i + 1);
      }, 'primary huge block'));
    }

    function choose(p, q, title) {
      return new Promise((resolve) => {
        clear(root);
        root.append(
          h('div', { class: `center small who${p}` }, title),
          h('div', { class: 'vq center' }, q.q),
          h('div', { class: 'stack' }, q.o.map((o, k) => btn(o, () => { buzz(HAPTIC.tap); resolve(k); }, 'block knowme-opt'))));
      });
    }

    function end() {
      const res = knowmeFinal(rounds);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🤝 תיקו' : `💘 ${name(res.winner)}`),
        h('p', null, `${name(0)} ${g(0, 'ניחש', 'ניחשה')} נכון ${res.hits[0]} · ${name(1)} ${g(1, 'ניחש', 'ניחשה')} נכון ${res.hits[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'כמה את/ה מכיר/ה אותי', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
