// 🍾 סובב את הבקבוק — הטלפון על השולחן ביניכם. מסובבים, והבקבוק בוחר מי מקבל משימה. אפשר לוותר ולשתות.
import { h, clear, btn, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state } from '../core/store.js';
import { tone } from '../core/sfx.js';
import TASKS from '../data/bottle.js';
import { withCustom } from '../core/custom.js';

export const SPINS = 6;
export const REFUSE_SIPS = 2;

// לאן הבקבוק מצביע: חצי תחתון = שחקן 0, חצי עליון = שחקן 1. זווית במעלות, 0 = למעלה.
export function pointsTo(deg) {
  const a = ((deg % 360) + 360) % 360;
  return a > 90 && a < 270 ? 0 : 1;
}

// בוחר זווית סופית; לא נותן לאותו שחקן יותר מ-2 פעמים ברצף
export function chooseTarget(history) {
  const n = history.length;
  let p = Math.random() < 0.5 ? 0 : 1;
  if (n >= 2 && history[n - 1] === history[n - 2]) p = 1 - history[n - 1];
  const base = p === 0 ? 180 : 0;
  return { p, deg: base + (Math.random() * 140 - 70) };
}

export function bottleResult(refused, done) {
  const entries = [];
  [0, 1].forEach((p) => {
    if (refused[p]) entries.push({ p, sips: refused[p] * REFUSE_SIPS, reason: `ויתרת על ${refused[p]} משימות`, raw: false, alt: true });
  });
  let winner = null;
  if (done[0] !== done[1]) winner = done[0] > done[1] ? 0 : 1;
  if (winner != null && refused[1 - winner] >= 3) entries.push({ p: 1 - winner, shots: 1, reason: "3 ויתורים — צ'ייסר 🐔" });
  return { winner, entries };
}

export default {
  id: 'bottle',
  emoji: '🍾',
  title: 'סובב את הבקבוק',
  desc: 'מסובבים את הבקבוק על המסך. מי שהוא מצביע עליו עושה משימה או שותה',
  full: true,
  start(ctx) {
    const root = ctx.root;
    const history = [];
    const refused = [0, 0];
    const done = [0, 0];
    let spin = 0;
    let rot = 0;

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🍾'),
        h('p', null, 'מניחים את הטלפון על השולחן ביניכם: אחד מכל צד. החצי הקרוב אליך הוא שלך.'),
        h('p', null, `מסובבים ${SPINS} פעמים. מי שהבקבוק מצביע עליו מקבל משימה. אפשר לוותר, ואז שותים ${REFUSE_SIPS} שלוקים.`),
        h('p', { class: 'small muted' }, "מי שעשה יותר משימות מנצח, ו-3 ויתורים זה צ'ייסר."),
        btn('מתחילים 🍾', table, 'primary huge block')));
    }

    function table() {
      ctx.setFull(true);
      clear(root);
      const split = h('div', { class: 'split' });
      const label = (p) => h('div', { class: `half h${p} ${p === 1 ? 'top' : ''}` },
        h('div', { class: `who${p}`, style: { fontSize: '22px', fontWeight: '900' } }, `${name(p)} · ✅${done[p]} 🐔${refused[p]}`));
      const bottle = h('div', { style: { fontSize: '120px', lineHeight: '1', transform: `rotate(${rot}deg)`, transition: 'none', filter: 'drop-shadow(0 0 18px color-mix(in srgb, var(--accent) 60%, transparent))' } }, '🍾');
      const hint = h('div', { class: 'small muted', style: { marginTop: '10px' } }, `סיבוב ${spin + 1} מתוך ${SPINS} · לחצו או החליקו על הבקבוק`);
      const center = h('div', { class: 'split-center center', style: { cursor: 'pointer' } }, h('div', { style: { transform: 'rotate(-45deg)' } }, bottle), hint);
      split.append(label(1), h('div', { class: 'mid' }), label(0));
      split.append(center);
      root.append(split);

      let spinning = false;
      const go = () => {
        if (spinning) return;
        spinning = true;
        hint.textContent = '...';
        const t = chooseTarget(history);
        history.push(t.p);
        // הבקבוק מצויר באלכסון, לכן מוסיפים 45 מעלות כדי שהצוואר יצביע על הזווית
        const cur = ((rot % 360) + 360) % 360;
        let delta = t.deg - cur;
        if (delta < 0) delta += 360;
        rot += 360 * (4 + Math.floor(Math.random() * 3)) + delta;
        const ms = 3200 + Math.random() * 900;
        bottle.style.transition = `transform ${ms}ms cubic-bezier(.12,.75,.15,1)`;
        bottle.style.transform = `rotate(${rot}deg)`;
        buzz(HAPTIC.start);
        let clicks = 0;
        ctx.interval(() => { if (clicks++ < 14 && state.sound) tone(500 + clicks * 30, 0.03, 'square', 0.05); }, Math.round(ms / 18));
        ctx.timeout(() => task(t.p), ms + 250);
      };
      ctx.on(center, 'pointerdown', (e) => { e.preventDefault(); go(); });
    }

    function task(p) {
      ctx.setFull(false);
      buzz(HAPTIC.ok);
      const tk = ctx.draw('bottle', withCustom('bottle', TASKS));
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, `סיבוב ${spin + 1} מתוך ${SPINS}`),
        h('div', { style: { fontSize: '44px' } }, '🍾👉'),
        h('h2', null, h('span', { class: `who${p}` }, name(p)), `, הבקבוק ${g(p, 'בחר בך', 'בחר בך')}!`),
        h('div', { class: 'vq' }, tk.t)),
        btn(`✅ ${g(p, 'עשיתי', 'עשיתי')}`, () => { done[p] += 1; next(); }, 'primary huge block'),
        btn(`🐔 ${g(p, 'מוותר', 'מוותרת')} ושותה ${REFUSE_SIPS}`, () => { refused[p] += 1; next(); }, 'ghost block'));
    }

    function next() {
      spin += 1;
      if (spin >= SPINS) { end(); return; }
      table();
    }

    function end() {
      ctx.setFull(false);
      const res = bottleResult(refused, done);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🍾 תיקו' : `🍾 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ✅${done[0]} 🐔${refused[0]} · ${name(1)}: ✅${done[1]} 🐔${refused[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'סובב את הבקבוק', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
