// 🎯 הסקאלה: נקודה סודית בין שני הפכים, רמז במילה אחת, והשני מכוון מחוג
import { h, clear, buzz, HAPTIC, passPhone, btn, toast } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, scoreLine, wait, endBy, between, dragOnly } from './kit.js';
import PAIRS from '../data/scale.js';

// מרחק מהנקודה (0–100) → נקודות למנחש ומי שותה כמה
export function scaleResult(d) {
  if (d <= 4) return { pts: 4, guess: 0, guide: 0, say: 'בול! 🎯' };
  if (d <= 11) return { pts: 3, guess: 1, guide: 0, say: 'קרוב מאוד' };
  if (d <= 19) return { pts: 2, guess: 2, guide: 0, say: 'באזור' };
  return { pts: 0, guess: 3, guide: 2, say: 'רחוק...' };
}
const NS = 'http://www.w3.org/2000/svg';
const at = (v, r) => { const a = (v / 100) * Math.PI; return [150 + r * Math.cos(a), 150 - r * Math.sin(a)]; }; // 0 בצד ימין
const wedge = (a, b, fill) => { const [x, y] = at(Math.max(0, a), 128); const [x2, y2] = at(Math.min(100, b), 128); return `<path d="M150 150L${x} ${y}A128 128 0 0 0 ${x2} ${y2}Z" fill="${fill}"/>`; };
export function dial(target, needle) {
  const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 300 172'); s.setAttribute('class', 'scale-dial');
  const draw = (v) => {
    const [x, y] = at(v ?? 50, 112); const nd = v == null ? '' : `<path d="M150 150L${x} ${y}" stroke="#ff5d76" stroke-width="7" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="9" fill="#ff5d76" stroke="#fff" stroke-width="2.5"/>`;
    s.innerHTML = `<path d="M12 150A138 138 0 0 1 288 150Z" fill="#251f55" stroke="#8f84e0" stroke-width="3"/>${target == null ? '' : wedge(target - 19, target + 19, '#3d6fd6') + wedge(target - 11, target + 11, '#2fc0a0') + wedge(target - 4, target + 4, '#ffd46b')}${Array.from({ length: 21 }, (_, i) => { const [a, b] = at(i * 5, 136); const [c, d] = at(i * 5, i % 5 ? 129 : 122); return `<path d="M${a} ${b}L${c} ${d}" stroke="#fff" opacity=".5" stroke-width="2"/>`; }).join('')}${nd}<circle cx="150" cy="150" r="17" fill="#ffd46b"/><circle cx="150" cy="150" r="8" fill="#1a1640"/>`;
  };
  draw(needle); s.setNeedle = draw;
  return s;
}

export default {
  id: 'scale',
  emoji: '🎯',
  title: 'הסקאלה',
  desc: 'נקודה סודית בין שני הפכים, רמז במילה אחת, והשני מכוון את המחוג',
  start(ctx) {
    const root = ctx.root; const pts = [0, 0]; const first = ctx.starter();
    const ends = (c) => h('div', { class: 'scale-ends' }, h('b', null, c.a), h('span', null, '⟷'), h('b', null, c.b));

    async function round(k) {
      if (k === 4) { endBy(ctx, 'הסקאלה', pts, 3); return; }
      const guide = k % 2 ? 1 - first : first; const guess = 1 - guide;
      const card = ctx.draw('scale', PAIRS); const target = 8 + Math.random() * 84;
      ctx.dbg = { target, card, guide };
      await passPhone(root, guide, `${name(guess)}, לא להציץ.`);
      if (!ctx.alive) return;
      clear(root);
      root.append(h('h2', { class: 'center' }, g(guide, 'רק אתה רואה את הנקודה', 'רק את רואה את הנקודה')), ends(card), dial(target, null),
        h('div', { class: 'card stack center' }, h('p', null, prep(`${g(guide, 'חשוב', 'חשבי')} על מילה אחת שנמצאת בדיוק שם בין ״${card.a}״ ל״${card.b}״, ו${g(guide, 'לחש', 'לחשי')} אותה ל${name(guess)}.`)), h('p', { class: 'small muted' }, 'בלי מספרים, ובלי המילים שעל המסך.')),
        btn('אמרתי את הרמז, מסתירים 🙈', () => aim(k, card, target, guide, guess), 'primary huge block'));
    }

    function aim(k, card, target, guide, guess) {
      clear(root); buzz(HAPTIC.tap);
      let v = 50; let done = false; const d = dial(null, v); const box = h('div', { class: 'scale-box' }, d);
      const title = h('h2', { class: 'center' }, h('span', { class: `who${guess}` }, name(guess)), g(guess, ', כוון את המחוג', ', כווני את המחוג'));
      const set = (e) => { const r = d.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 300 - 150; const y = 150 - ((e.clientY - r.top) / r.height) * 172; const n = Math.max(0, Math.min(100, (Math.atan2(Math.max(0, y), x) / Math.PI) * 100)); if (Math.round(n / 5) !== Math.round(v / 5)) buzz(6); v = n; d.setNeedle(v); };
      dragOnly(ctx, box);
      let on = false;
      ctx.on(box, 'pointerdown', (e) => { e.preventDefault(); on = true; try { box.setPointerCapture(e.pointerId); } catch { /* */ } set(e); });
      ctx.on(box, 'pointermove', (e) => { if (on) set(e); });
      ['pointerup', 'pointercancel'].forEach((t) => ctx.on(box, t, () => { on = false; }));
      const go = btn('נעולים על זה 🔒', async () => {
        if (done) return; done = true; ctx.offAll(box);
        const r = scaleResult(Math.abs(v - target)); pts[guess] += r.pts; const open = dial(target, v); d.replaceWith(open); go.remove();
        clear(title); title.append(r.say); root.append(h('div', { class: 'card stack center' }, h('p', null, `${name(guess)}: ${r.pts} נקודות`), scoreLine(pts, 0))); buzz(r.pts === 4 ? HAPTIC.ok : r.pts ? HAPTIC.tap : HAPTIC.bad);
        await wait(ctx, 1900);
        if (r.guess) await ctx.drink({ title: r.say, winner: null, entries: [{ p: guess, sips: r.guess, alt: true, reason: 'המרחק מהנקודה' }, ...(r.guide ? [{ p: guide, sips: r.guide, reason: 'גם הרמז לא משהו' }] : [])] }); else toast('בול! אף אחד לא שותה', 1800);
        if (!ctx.alive) return;
        if (k === 3) round(4); else between(ctx, [h('div', { class: 'bigword' }, '🎯'), h('p', null, `${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`), h('p', { class: 'muted small' }, 'מתחלפים בתפקידים')], 'ממשיכים 🎯', () => round(k + 1));
      }, 'primary huge block');
      root.append(title, ends(card), box, h('p', { class: 'center small muted' }, 'גוררים את המחוג עם האצבע'), go);
    }

    intro(ctx, '🎯', ['יש סקאלה בין שני הפכים, למשל ״קר״ ל״לוהט״. אחד רואה בה נקודה סודית ונותן רמז במילה אחת.', 'השני מכוון את המחוג לפי הרמז. ככל שמפספסים יותר, שותים יותר. פספוס גדול? גם מי שנתן את הרמז שותה.'], 'ארבעה סיבובים, מתחלפים.', 'מתחילים 🎯', () => round(0));
  },
};
