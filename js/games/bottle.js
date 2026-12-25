// 🍾 סובב את הבקבוק: מי שנבחר בוחר אמת או משימה, השני מקריא ושופט. ויתור או כישלון = שותים מיד.
import { h, clear, btn, buzz, HAPTIC, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state } from '../core/store.js';
import { tone } from '../core/sfx.js';
import TASKS from '../data/bottle.js';
import { withCustom } from '../core/custom.js';
import { voucherFill } from '../core/bedroom.js';

export const SPINS = 6; // שלושה סיבובים לכל אחד, בסדר אקראי
export const REFUSE_SIPS = 2;

// לאן הבקבוק מצביע: חצי תחתון = שחקן 0, חצי עליון = שחקן 1. זווית במעלות, 0 = למעלה.
export function pointsTo(deg) {
  const a = ((deg % 360) + 360) % 360;
  return a > 90 && a < 270 ? 0 : 1;
}

// בוחר זווית סופית. כל אחד מקבל בדיוק חצי מהסיבובים, ורק הסדר אקראי
export function chooseTarget(history) {
  const left = [0, 1].map((p) => SPINS / 2 - history.filter((x) => x === p).length);
  const p = Math.random() * (left[0] + left[1]) < left[0] ? 0 : 1;
  const base = p === 0 ? 180 : 0;
  return { p, deg: base + (Math.random() * 140 - 70) };
}

export function bottleResult(refused) {
  if (refused[0] === refused[1]) {
    return { winner: null, entries: refused[0] ? [] : [0, 1].map((p) => ({ p, sips: 2, reason: 'אף אחד לא ויתר. לחיים!' })) };
  }
  const winner = refused[0] < refused[1] ? 0 : 1;
  const loser = 1 - winner;
  const entries = refused[loser] >= SPINS / 2
    ? [{ p: loser, shots: 1, reason: `ויתרת על הכול: צ'ייסר 🐔` }]
    : [{ p: loser, sips: 3, alt: true, reason: 'ויתרת יותר' }];
  return { winner, entries };
}

export default {
  id: 'bottle',
  emoji: '🍾',
  title: 'סובב את הבקבוק',
  desc: 'הבקבוק בוחר מי, והוא בוחר: אמת או משימה. מוותרים? שותים',
  full: true,
  start(ctx) {
    const root = ctx.root;
    const history = [];
    const refused = [0, 0];
    const done = [0, 0];
    const swapped = [false, false]; // החלפה אחת לכל אחד
    let spin = 0;
    let rot = 0;

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🍾'),
        h('p', null, 'מניחים את הטלפון על השולחן ביניכם: אחד מכל צד. החצי הקרוב אליך הוא שלך.'),
        h('p', null, `${SPINS} סיבובים, ${SPINS / 2} לכל אחד. מי שהבקבוק מצביע עליו בוחר אמת או משימה, והשני מקריא ושופט.`),
        h('p', null, `לא רוצים או לא הצלחתם? שותים ${REFUSE_SIPS} שלוקים.`),
        h('p', { class: 'small muted' }, 'לכל אחד יש החלפה אחת. בסוף, מי שוויתר יותר שותה עוד.'),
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

    // הנבחר בוחר סוג
    function task(p) {
      ctx.setFull(false);
      buzz(HAPTIC.ok);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, `סיבוב ${spin + 1} מתוך ${SPINS}`),
        h('div', { style: { fontSize: '44px' } }, '🍾👉'),
        h('h2', null, 'הבקבוק בחר: ', h('span', { class: `who${p}` }, name(p))),
        h('p', { class: 'muted' }, g(p, 'אז מה אתה לוקח?', 'אז מה את לוקחת?'))),
        btn('💬 אמת', () => show(p, 't'), 'primary huge block'),
        btn('🎯 משימה', () => show(p, 'd'), 'gold huge block'));
    }

    // השני מקריא ושופט
    function show(p, kind) {
      const q = 1 - p;
      // משימות שכתבתם בעצמכם נכנסות לחפיסת המשימות
      const pool = withCustom('bottle', TASKS).filter((x) => (x.k || 'd') === kind);
      const tk = ctx.draw(`bottle-${kind}`, pool);
      clear(root);
      let used = false;
      const once = (fn) => () => { if (used) return; used = true; if (timer) timer.stop(); fn(); };
      const timer = tk.sec ? makeTimer(ctx, tk.sec, { onEnd: () => buzz(HAPTIC.bad) }) : null;
      const startT = timer ? btn(`⏱️ מתחילים ${tk.sec} שניות`, () => { startT.replaceWith(timer.el); timer.start(); }, 'gold block') : null;
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, kind === 't' ? '💬 אמת' : '🎯 משימה', ` · ${name(q)} ${g(q, 'מקריא', 'מקריאה')} בשקט ל־`, h('b', { class: `who${p}` }, name(p))),
        h('div', { class: 'vq' }, voucherFill(tk.t, p)),
        startT),
        btn(kind === 't' ? `✅ ${g(p, 'ענה', 'ענתה')} בכנות` : `✅ ${g(p, 'הצליח', 'הצליחה')}`, once(() => { done[p] += 1; next(); }), 'primary huge block'),
        btn(kind === 't' ? `🐔 ${g(p, 'התחמק ושותה', 'התחמקה ושותה')} ${REFUSE_SIPS}` : `🐔 ${g(p, 'נכשל או ויתר, ושותה', 'נכשלה או ויתרה, ושותה')} ${REFUSE_SIPS}`, once(async () => {
          refused[p] += 1;
          await ctx.drink({ title: '🍾 הבקבוק גובה מחיר', winner: null, entries: [{ p, sips: REFUSE_SIPS, alt: true, reason: kind === 't' ? 'לא ענית' : 'לא ביצעת' }] });
          next();
        }), 'ghost block'),
        swapped[p] ? null : btn('🔄 להחליף (פעם אחת)', once(() => { swapped[p] = true; show(p, kind); }), 'ghost sm'));
    }

    function next() {
      spin += 1;
      if (spin >= SPINS) { end(); return; }
      table();
    }

    function end() {
      ctx.setFull(false);
      const res = bottleResult(refused);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🍾 תיקו' : `🍾 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ✅${done[0]} 🐔${refused[0]} · ${name(1)}: ✅${done[1]} 🐔${refused[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'סובב את הבקבוק', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
