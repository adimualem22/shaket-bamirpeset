// 🥁 מקצב מראה — אחד מתופף מקצב, השני חוזר עליו. המקצב מתארך בכל סיבוב.
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { tone } from '../core/sfx.js';

export const ROUNDS = [4, 5, 6]; // כמה מכות בכל סיבוב

// משווה מקצב לפי הרווחים בין המכות, בלי תלות במהירות הכללית. מחזיר 0..100.
export function rhythmScore(a, b) {
  if (!a || !b || a.length < 2 || b.length < 2) return 0;
  const gaps = (t) => t.slice(1).map((x, i) => x - t[i]);
  const ga = gaps(a);
  const gb = gaps(b);
  const n = Math.min(ga.length, gb.length);
  const sa = ga.reduce((s, x) => s + x, 0) || 1;
  const sb = gb.reduce((s, x) => s + x, 0) || 1;
  let err = 0;
  for (let i = 0; i < n; i++) err += Math.abs(ga[i] / sa - gb[i] / sb);
  err += Math.abs(ga.length - gb.length) * 0.25; // מכות חסרות או מיותרות
  const tempo = Math.min(1, Math.abs(sa - sb) / sa) * 0.3; // גם המהירות נחשבת קצת
  return Math.max(0, Math.round(100 - (err * 100) - tempo * 100));
}

export function rhythmResult(total) {
  if (total[0] === total[1]) return { winner: null, entries: [0, 1].map((p) => ({ p, sips: 2, reason: 'תיקו במקצב' })) };
  const winner = total[0] > total[1] ? 0 : 1;
  const gap = Math.abs(total[0] - total[1]);
  const entries = [{ p: 1 - winner, sips: gap >= 60 ? 4 : gap >= 25 ? 3 : 2, reason: `מקצב פחות מדויק (${gap} נקודות)`, alt: true }];
  return { winner, entries };
}

export default {
  id: 'rhythm',
  emoji: '🥁',
  title: 'מקצב מראה',
  desc: 'אחד מתופף מקצב על המסך, השני צריך לחזור עליו בדיוק',
  start(ctx) {
    const root = ctx.root;
    const total = [0, 0];
    let round = 0;
    let leader = ctx.starter();

    function pad(onTap, color) {
      const el = h('button', { type: 'button', class: 'btn', style: { height: '42vh', width: '100%', fontSize: '64px', borderRadius: '28px', background: color, touchAction: 'manipulation' } }, '🥁');
      ctx.on(el, 'pointerdown', (e) => {
        e.preventDefault();
        el.animate([{ transform: 'scale(0.94)' }, { transform: 'scale(1)' }], { duration: 120 });
        buzz(15);
        tone(320, 0.06);
        onTap(performance.now());
      });
      return el;
    }

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🥁'),
        h('p', null, 'אחד מתופף מקצב על המסך, והשני צריך לחזור עליו בדיוק. התוצאה לפי הדיוק של הרווחים בין המכות.'),
        h('p', { class: 'small muted' }, `3 סיבובים, והמקצב מתארך: ${ROUNDS.join(', ')} מכות. מתחלפים בתפקידים בכל סיבוב.`),
        btn('מתחילים 🥁', () => nextRound(), 'primary huge block')));
    }

    async function nextRound() {
      if (round >= ROUNDS.length * 2) return end();
      const beats = ROUNDS[Math.floor(round / 2)];
      const follower = 1 - leader;
      await passPhone(root, leader, `${g(leader, 'אתה מתופף', 'את מתופפת')} ${beats} מכות, ו${name(follower)} לא ${g(follower, 'מסתכל', 'מסתכלת')} על המסך, רק ${g(follower, 'מקשיב', 'מקשיבה')}.`);
      const lead = await record(leader, beats, `${name(leader)}, ${g(leader, 'תופף', 'תופפי')} מקצב של ${beats} מכות`);
      if (!ctx.alive) return;
      await passPhone(root, follower, `${g(follower, 'חזור', 'חזרי')} על המקצב ששמעת, ${beats} מכות.`);
      const copy = await record(follower, beats, `${name(follower)}, ${g(follower, 'חזור', 'חזרי')} על המקצב`);
      if (!ctx.alive) return;
      const score = rhythmScore(lead, copy);
      total[follower] += score;
      buzz(HAPTIC.ok);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, `${score}`),
        h('p', null, `${name(follower)} ${g(follower, 'קלע', 'קלעה')} ${score} מתוך 100 במקצב של ${name(leader)}.`),
        h('p', { class: 'small muted' }, `ביחד: ${name(0)} ${total[0]} · ${name(1)} ${total[1]}`),
        btn(round + 1 >= ROUNDS.length * 2 ? 'לתוצאה' : 'הסיבוב הבא ▶', () => { round += 1; leader = 1 - leader; nextRound(); }, 'primary huge block')));
    }

    function record(p, beats, label) {
      return new Promise((resolve) => {
        clear(root);
        const taps = [];
        const left = h('div', { class: 'bigword' }, String(beats));
        const el = pad((t) => {
          taps.push(t);
          left.textContent = String(beats - taps.length);
          if (taps.length >= beats) {
            ctx.offAll(el);
            ctx.timeout(() => resolve(taps), 350);
          }
        }, `var(--p${p})`);
        root.append(h('div', { class: 'stack center' }, h('h2', null, label), left, el));
      });
    }

    function end() {
      const res = rhythmResult(total);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🤝' : `🥁 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ${total[0]} · ${name(1)}: ${total[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'מקצב מראה', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
