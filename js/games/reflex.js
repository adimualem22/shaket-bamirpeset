// ⚡ רפלקס — מסך חצוי, מחכים לאות. הראשון שלוחץ מנצח. לחיצה מוקדמת עולה בשתייה.
import { h, clear, btn, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { sfx } from '../core/sfx.js';

export const TARGET = 3;

export function reflexResult(score) {
  const winner = score[0] > score[1] ? 0 : 1;
  const loser = 1 - winner;
  const entries = [{ p: loser, sips: 4, reason: `הפסד ברפלקס ${score[winner]}:${score[loser]}` }];
  if (score[loser] === 0) entries.push({ p: loser, shots: 1, reason: "הפסד נקי בלי נקודה — צ'ייסר ⚡" });
  return { winner, entries };
}

export default {
  id: 'reflex',
  emoji: '⚡',
  title: 'רפלקס',
  desc: 'מחכים לאות ולוחצים ראשונים. לחיצה מוקדמת עולה בשתייה',
  full: true,
  start(ctx) {
    const root = ctx.root;
    const score = [0, 0];
    let round = 0;

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '⚡'),
        h('p', null, 'מניחים את הטלפון ביניכם. כל אחד שם אצבע ליד החצי שלו.'),
        h('p', null, `כשהמסך נהיה ירוק (וגם מצלצל, אם הצלילים פועלים) לוחצים מהר. מי שלוחץ לפני הזמן שותה 2 שלוקים מיד. הראשון שמגיע ל-${TARGET} נקודות מנצח.`),
        h('p', { class: 'small muted' }, 'מהסיבוב השלישי יש הבהובים מטעים בצהוב. לא לגעת בהם.'),
        btn('מתחילים ⚡', play, 'primary huge block')));
    }

    function play() {
      ctx.setFull(true);
      clear(root);
      round += 1;
      let phase = 'wait';
      const split = h('div', { class: 'split reflex' });
      const halves = [0, 1].map((p) => {
        const st = h('div', { class: 'reflex-st' }, 'מחכים...');
        const el = h('div', { class: `half h${p} ${p === 1 ? 'top' : ''}` },
          h('div', { class: `who${p}`, style: { fontSize: '22px', fontWeight: '900' } }, `${name(p)} · ${score[p]}`), st);
        return { el, st };
      });
      const mid = h('div', { class: 'mid' });
      split.append(halves[1].el, mid, halves[0].el);
      root.append(split);

      const delay = 2000 + Math.random() * 5000;
      let goAt = 0;
      const decoy = round >= 3 && Math.random() < 0.6;
      if (decoy) {
        ctx.timeout(() => {
          if (phase !== 'wait') return;
          split.classList.add('decoy');
          ctx.timeout(() => split.classList.remove('decoy'), 350);
        }, delay * (0.35 + Math.random() * 0.3));
      }
      ctx.timeout(() => {
        if (phase !== 'wait') return;
        phase = 'go';
        goAt = performance.now();
        split.classList.add('go');
        halves.forEach((hv) => { hv.st.textContent = 'עכשיו!'; });
        sfx('timerEnd');
      }, delay);

      halves.forEach((hv, p) => ctx.on(hv.el, 'pointerdown', (e) => {
        e.preventDefault();
        if (phase === 'done') return;
        if (phase === 'wait') {
          phase = 'done';
          buzz(HAPTIC.bad);
          halves[p].st.textContent = 'מוקדם מדי! 🚫';
          halves.forEach((x) => ctx.offAll(x.el));
          ctx.timeout(() => early(p), 700);
          return;
        }
        phase = 'done';
        const ms = Math.round(performance.now() - goAt);
        score[p] += 1;
        buzz(HAPTIC.ok);
        halves[p].st.textContent = `${g(p, 'ראשון', 'ראשונה')}! ${ms} מ״ש`;
        halves[1 - p].st.textContent = `${g(1 - p, 'איטי', 'איטית')} מדי 🐢`;
        halves.forEach((x) => ctx.offAll(x.el));
        ctx.timeout(next, 1100);
      }));
    }

    async function early(p) {
      ctx.setFull(false);
      await ctx.drink({ title: 'רפלקס: לחיצה מוקדמת', winner: null, entries: [{ p, sips: 2, reason: 'לחיצה לפני האות 🚫' }] });
      if (!ctx.alive) return;
      round -= 1;
      play();
    }

    function next() {
      if (score[0] >= TARGET || score[1] >= TARGET) {
        ctx.setFull(false);
        const res = reflexResult(score);
        clear(root);
        root.append(h('div', { class: 'card stack center' },
          h('div', { class: 'bigword' }, `⚡ ${name(res.winner)}`),
          h('p', null, `${score[0]}:${score[1]} · ${name(res.winner)} ${g(res.winner, 'מהיר', 'מהירה')} יותר הערב.`)),
          btn('לתוצאה 🥃', () => ctx.finish({ title: 'רפלקס', winner: res.winner, entries: res.entries }), 'primary huge block'));
        return;
      }
      play();
    }

    intro();
  },
};
