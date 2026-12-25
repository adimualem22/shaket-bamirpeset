// 🙋 הצבעה עיוורת "מי יותר..." — מסך חצוי, מצביעים בסתר וחושפים יחד
import { h, clear, btn, buzz, HAPTIC, makeTimer, put } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import QUESTIONS from '../data/vote.js';

const WHISPER_SEC = 20;

// votes[p] = האדם שעליו p הצביע (0/1)
export function voteResult(votes, disagreeStreak) {
  if (votes[0] === votes[1]) {
    const c = votes[0];
    return { agree: true, chosen: c, streak: 0, entries: [{ p: c, sips: 3, reason: 'שניכם הסכמתם שזה את/ה 👉' }] };
  }
  const streak = disagreeStreak + 1;
  const entries = [0, 1].map((p) => ({ p, sips: 3, reason: 'לא הסכמתם' }));
  if (streak >= 2) {
    [0, 1].forEach((p) => entries.push({ p, shots: 1, reason: "2 אי-הסכמות ברצף — צ'ייסר לשניכם" }));
  }
  return { agree: false, chosen: null, streak: streak >= 2 ? 0 : streak, entries };
}

export default {
  id: 'vote',
  emoji: '🙋',
  title: 'הצבעה עיוורת',
  desc: '"מי יותר...?" — מצביעים בסתר, חושפים ביחד',
  full: true,
  start(ctx) {
    const root = ctx.root;
    const mem = ctx.mem;
    if (mem.disagreeStreak == null) mem.disagreeStreak = 0;

    function play() {
      ctx.setFull(true);
      clear(root);
      const q = ctx.draw('vote', QUESTIONS).q;
      const votes = [null, null];
      const split = h('div', { class: 'split' });
      const halves = [0, 1].map((p) => {
        const me = btn('🙋 אני', () => cast(p, p), 'huge');
        const you = btn(`👉 ${g(1 - p, 'אתה', 'את')}`, () => cast(p, 1 - p), 'huge');
        const st = h('div', { class: 'small muted' }, 'הצביעו בסתר 🤫');
        const el = h('div', { class: `half h${p} ${p === 1 ? 'top' : ''}` },
          h('div', { class: `who${p}`, style: { fontSize: '20px' } }, name(p)),
          h('div', { class: 'vq' }, q),
          h('div', { class: 'votebtns' }, me, you),
          st);
        return { el, me, you, st };
      });
      split.append(halves[1].el, h('div', { class: 'mid' }), halves[0].el);
      root.append(split);

      function cast(p, who) {
        if (votes[p] != null) return;
        votes[p] = who;
        buzz(HAPTIC.tap);
        const hv = halves[p];
        hv.me.disabled = true;
        hv.you.disabled = true;
        hv.st.textContent = votes[1 - p] == null ? `✔ ${g(p, 'הצבעת', 'הצבעת')} — מחכים ל${name(1 - p)}` : '✔';
        if (votes[0] != null && votes[1] != null) reveal(q, votes);
      }
    }

    function reveal(q, votes) {
      const res = voteResult(votes, mem.disagreeStreak);
      mem.disagreeStreak = res.streak;
      ctx.saveMem();
      ctx.setFull(false);
      clear(root);
      buzz(res.agree ? HAPTIC.ok : HAPTIC.bad);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'vq' }, q),
        h('div', null, `${name(0)} ${g(0, 'הצביע', 'הצביעה')}: `, h('b', { class: `who${votes[0]}` }, name(votes[0]))),
        h('div', null, `${name(1)} ${g(1, 'הצביע', 'הצביעה')}: `, h('b', { class: `who${votes[1]}` }, name(votes[1])))));
      if (res.agree) {
        const c = res.chosen;
        root.append(
          h('div', { class: 'bigword' }, `🎯 ${name(c)}`),
          h('p', { class: 'center' }, `הסכמתם. ${name(c)} ${g(c, 'שותה', 'שותה')} 3 שלוקים.`),
          btn('לתוצאה 🥃', () => ctx.finish({ title: q, winner: null, entries: res.entries }), 'primary huge block'),
        );
        return;
      }
      const timer = makeTimer(ctx, WHISPER_SEC, { onEnd: () => go.classList.add('primary') });
      const go = btn('לתוצאה 🥃', () => { timer.stop(); ctx.finish({ title: `${q} — לא הסכמתם`, winner: null, entries: res.entries }); }, 'huge block');
      put(root, 
        h('div', { class: 'bigword' }, '⚡ לא הסכמתם'),
        h('div', { class: 'whisper' }, 'קרבו ראש לראש. כל אחד לוחש לשני באוזן למה הוא צודק — 20 שניות 🤫'),
        timer.el,
        res.entries.some((e) => e.shots) ? h('div', { class: 'pen-note center' }, "שתי אי-הסכמות ברצף — צ'ייסר לשניכם!") : null,
        go,
      );
      timer.start();
    }

    play();
  },
};
