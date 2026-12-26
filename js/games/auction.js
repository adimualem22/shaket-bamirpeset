// 🔨 מכירה פומבית: מציעים בסתר שלוקים על פרס. הגבוה זוכה, ושותה את ההצעה שלו
import { h, put, clear, buzz, HAPTIC, passPhone, makeTimer, btn } from '../core/ui.js';
import { name, g, fill, prep } from '../core/gender.js';
import { intro, wait, endBy } from './kit.js';
import LOTS from '../data/auction.js';

export const LOTS_N = 5;
export const MAX_BID = 8;
export function winnerOf(bids) { return bids[0] === bids[1] ? null : bids[0] > bids[1] ? 0 : 1; }
export const lotText = (t, w) => prep(fill(t.replace(/([{[])([WL])/g, (_, b, x) => b + (x === 'W' ? w : 1 - w))));

export default {
  id: 'auction',
  emoji: '🔨',
  title: 'מכירה פומבית',
  desc: 'מציעים בסתר שלוקים על פרסים. ההצעה הגבוהה זוכה, ושותה את מה שהציעה',
  start(ctx) {
    const root = ctx.root; const pts = [0, 0]; const shield = [false, false]; const dbl = [false, false]; let first = ctx.starter(); let lastK = null;
    const lotCard = (lot, k, small) => h('div', { class: `card glow stack center lot ${small ? 'sm' : ''}` }, h('div', { class: 'small muted' }, `פריט ${k + 1} מתוך ${LOTS_N}`), h('div', { class: 'lot-em' }, lot.e), h('h2', null, lot.t));
    const neutral = (lot) => (lot.k === 'shield' || lot.k === 'double' || lot.k === 'voucher' ? lot.d : lot.d.replace(/\{L\}/g, 'הצד השני').replace(/\[L:([^|\]]*)\|([^\]]*)\]/g, '$1'));

    async function sale(k) {
      if (k === LOTS_N) { endBy(ctx, 'מכירה פומבית', pts, 2); return; }
      let lot = ctx.draw('auction', LOTS);
      for (let i = 0; i < 6 && (k === LOTS_N - 1 ? ['shield', 'double'].includes(lot.k) : lot.k === lastK && lot.k !== 'do'); i++) lot = ctx.draw('auction', LOTS); // מגן וכפול לא במכירה האחרונה
      lastK = lot.k; const bids = [0, 0]; ctx.dbg = { lot, bids, pts, shield, dbl };
      clear(root);
      root.append(lotCard(lot, k), h('p', { class: 'center' }, neutral(lot)), h('p', { class: 'center small muted' }, `זכיות: ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`));
      await new Promise((r) => root.append(btn('מציעים בסתר 🤫', r, 'primary huge block')));
      if (!ctx.alive) return;
      for (const p of [first, 1 - first]) {
        await passPhone(root, p, `ההצעה שלך סודית. ${name(1 - p)}, לא להציץ.`); if (!ctx.alive) return;
        bids[p] = await bid(p, lot, k); if (!ctx.alive) return;
      }
      first = 1 - first; reveal(k, lot, bids);
    }
    function bid(p, lot, k) {
      return new Promise((resolve) => {
        clear(root); let v = 0; const num = h('div', { class: 'bid-num' }, '0'); const what = h('div', { class: 'small muted center' }, 'לא מתאמצים על זה');
        const set = (n) => { v = Math.max(0, Math.min(MAX_BID, n)); num.textContent = String(v); what.textContent = v === 0 ? 'לא מתאמצים על זה' : `זכית? ${g(p, 'אתה שותה', 'את שותה')} ${v === 1 ? 'שלוק אחד' : `${v} שלוקים`}`; buzz(8); };
        put(root, lotCard(lot, k, true), h('p', { class: 'center' }, neutral(lot)), shield[p] ? h('p', { class: 'center', style: { color: 'var(--gold)' } }, '🛡️ יש לך מגן: זכית? לא משלמים') : null, h('div', { class: 'bid-row' }, h('button', { type: 'button', class: 'bid-btn', 'aria-label': 'פחות', onclick: () => set(v - 1) }, '−'), num, h('button', { type: 'button', class: 'bid-btn', 'aria-label': 'עוד', onclick: () => set(v + 1) }, '+')), what, btn('סוגר הצעה 🔒', () => { buzz(HAPTIC.tap); resolve(v); }, 'primary huge block'));
      });
    }
    async function reveal(k, lot, bids) {
      await passPhone(root, 0, 'מניחים את הטלפון באמצע. עכשיו שניכם רואים.'); if (!ctx.alive) return;
      clear(root); const cards = [0, 1].map((p) => h('div', { class: `bid-card p${p}` }, h('span', { class: `who${p}` }, name(p)), h('b', null, '?'))); const say = h('h2', { class: 'center' }, 'ההצעות...');
      root.append(lotCard(lot, k, true), h('div', { class: 'row' }, cards), say); buzz([20, 200, 20, 200, 20]);
      await wait(ctx, 1300); [0, 1].forEach((p) => { cards[p].querySelector('b').textContent = String(bids[p]); });
      const w = winnerOf(bids); if (w != null) cards[w].classList.add('win');
      if (w == null) {
        const n = bids[0]; say.textContent = n ? 'אותה הצעה! אף אחד לא זוכה' : 'אף אחד לא רצה'; buzz(HAPTIC.bad); await wait(ctx, 1500);
        await ctx.drink({ title: '🔨 הפריט ירד מהבמה', winner: null, entries: [0, 1].map((p) => ({ p, sips: n || 1, raw: true, reason: n ? 'הצעתם אותו דבר, ושניכם משלמים' : 'קמצנים' })) });
        if (ctx.alive) sale(k + 1); return;
      }
      const l = 1 - w; const free = shield[w]; shield[0] = false; shield[1] = false; const val = dbl[w] ? 2 : 1; dbl[w] = false; pts[w] += val;
      say.textContent = prep(`נמכר ל${name(w)}! 🔨${val === 2 ? ' כפול!' : ''}`); buzz(HAPTIC.ok); await wait(ctx, 1500);
      const entries = free ? [] : [{ p: w, sips: bids[w], raw: true, reason: 'המחיר שהצעת' }];
      if (lot.k === 'sip') entries.push({ p: l, sips: lot.n, raw: true, reason: lot.t }); if (lot.k === 'shot') entries.push({ p: l, shots: lot.n, reason: lot.t });
      if (lot.k === 'voucher') entries.push({ p: w, vouchers: 1, reason: 'שובר לחדר 🎟️' }); if (lot.k === 'shield') shield[w] = true; if (lot.k === 'double') dbl[w] = true;
      if (entries.length) await ctx.drink({ title: `${lot.e} ${lot.t}`, winner: w, entries });
      if (!ctx.alive) return;
      clear(root); const go = btn(k === LOTS_N - 1 ? 'לסיום 🔨' : 'לפריט הבא 🔨', () => { timer?.stop(); sale(k + 1); }, 'primary huge block');
      const timer = lot.k === 'do' && lot.s >= 10 ? makeTimer(ctx, lot.s, { onEnd: () => buzz(HAPTIC.ok) }) : null;
      root.append(lotCard(lot, k, true), h('p', { class: 'center', style: { fontSize: '20px', fontWeight: '800' } }, lotText(lot.d, w)));
      if (timer) { const st = btn('מתחילים ⏱️', () => { st.replaceWith(timer.el); timer.start(); buzz(HAPTIC.start); }, 'block'); root.append(st); }
      root.append(go);
    }
    intro(ctx, '🔨', ['חמישה פרסים עולים למכירה. כל אחד מציע בסתר כמה שלוקים הוא מוכן לשתות בשביל הפרס.', 'ההצעה הגבוהה זוכה בפרס, ושותה את מה שהציעה. אותה הצעה? שניכם שותים ואף אחד לא זוכה.'], 'מי שזכה ביותר פריטים מנצח.', 'פותחים את המכירה 🔨', () => sale(0));
  },
};
