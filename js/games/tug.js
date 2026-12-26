// 🪢 משיכת חבל: הקשות מהירות באור ירוק. מי שמקיש באדום מחליק אחורה
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, canvasLoop, wait, endBy, dragOnly } from './kit.js';

const LIMIT = 20;
export const PULL = 0.034;
export const SLIP = 0.09;
// מיקום הסרט: 1 = ניצחון לשחקן 0 (למטה), 1- = ניצחון לשחקן 1 (למעלה)
export function tapMove(x, p, green) { const s = p === 0 ? 1 : -1; return Math.max(-1, Math.min(1, x + s * (green ? PULL : -SLIP))); }

export default {
  id: 'tug',
  emoji: '🪢',
  title: 'משיכת חבל',
  desc: 'מקישים מהר כשהאור ירוק. הקשה באדום מחליקה אתכם אחורה',
  full: true,
  start(ctx) {
    const pts = [0, 0]; let rounds = 0;
    function round() {
      ctx.setFull(true); clear(ctx.root); let x = 0; let vis = 0; let st = 'ready'; let green = false; let until = 0; let t0 = 0; const kick = [0, 0]; const slip = [0, 0];
      const hint = [0, 1].map(() => h('div', { class: 'tug-say' }, 'מתכוננים...')); const half = (p) => h('div', { class: `half h${p} ${p ? 'top' : ''} tug-half` }, hint[p], h('div', { class: `who${p}`, style: { fontWeight: '900' } }, name(p))); const halves = [half(0), half(1)]; const rope = h('div', { class: 'tug-rope' }); const split = h('div', { class: 'split tug' }, halves[1], h('div', { class: 'mid' }), halves[0]); ctx.root.append(split, rope, h('div', { class: 'brim-score' }, scoreLine(pts)));
      ctx.dbg = { get x() { return x; }, get green() { return green; }, get st() { return st; } }; const say = (a, b = a) => { hint[0].textContent = a; hint[1].textContent = b; };
      const light = (on, t) => { green = on; until = t + (on ? 1500 + Math.random() * 1900 : 750 + Math.random() * 750); split.classList.toggle('green', on); split.classList.toggle('red', !on); say(on ? 'למשוך!!' : 'עצור!'); buzz(on ? HAPTIC.start : [50, 40, 50]); };
      dragOnly(ctx, split);
      ctx.on(split, 'pointerdown', (e) => { e.preventDefault(); if (st !== 'run') return; const p = e.clientY - split.getBoundingClientRect().top > split.clientHeight / 2 ? 0 : 1; const grace = !green && performance.now() - redAt < 220; // חסד קצר ברגע שהאור מתחלף 
        if (grace) return; x = tapMove(x, p, green); kick[p] = 1; if (!green) { slip[p] = 1; hint[p].textContent = 'החלקת! 😱'; buzz(30); } if (Math.abs(x) >= 1) done(x > 0 ? 0 : 1); }); let redAt = 0;
      const loop = canvasLoop(ctx, rope, (c, W, H) => {
        const now = performance.now(); if (st === 'run' && now > until) { if (green) redAt = now; light(!green, now); } if (st === 'run' && now - t0 > LIMIT * 1000) done(Math.abs(x) < 0.03 ? null : x > 0 ? 0 : 1); vis += (x - vis) * 0.22; [0, 1].forEach((p) => { kick[p] *= 0.85; slip[p] *= 0.93; }); paint(c, W, H, vis, kick, now / 1000);
      });
      async function done(w) { if (st === 'done') return; st = 'done'; rounds += 1; split.classList.remove('green', 'red'); if (w != null) { pts[w] += 1; hint[w].textContent = '🏆 משכת!'; hint[1 - w].textContent = 'נפלת לבריכה 💦'; } else say('תיקו!'); buzz(HAPTIC.timerEnd); await wait(ctx, 1400); await ctx.drink({ title: w == null ? '🪢 אף אחד לא זז' : `🪢 ${name(w)} ${g(w, 'משך', 'משכה')} חזק יותר`, winner: w, entries: w == null ? [0, 1].map((p) => ({ p, sips: 2, reason: 'תיקו' })) : [{ p: 1 - w, sips: 3, alt: true, reason: 'נמשכת עד הסוף' }] }); if (!ctx.alive) return; loop.stop(); if (pts[0] === 2 || pts[1] === 2 || rounds >= 4) endBy(ctx, 'משיכת חבל', pts, 2); else round(); }
      (async () => { for (const s of ['3', '2', '1']) { say(s); buzz(20); await wait(ctx, 650); if (!ctx.alive) return; } st = 'run'; t0 = performance.now(); light(true, t0); })();
    }
    intro(ctx, '🪢', ['הטלפון על השולחן ביניכם. ירוק: מקישים הכי מהר שאפשר בחצי שלכם כדי למשוך את החבל.', 'אדום: ידיים באוויר! מי שמקיש באדום מחליק אחורה.'], 'ראשון לשני ניצחונות.', 'לתפוס את החבל 🪢', round);
  },
};
function paint(c, W, H, x, kick, t) {
  const cx = W / 2; const wob = (y) => cx + Math.sin(y * 0.05 + t * 9) * (kick[0] + kick[1]) * 2.5; c.lineCap = 'round'; c.strokeStyle = '#8a5f30'; c.lineWidth = 15; c.beginPath(); for (let y = 0; y <= H; y += 12) (y ? c.lineTo(wob(y), y) : c.moveTo(wob(y), y)); c.stroke(); c.strokeStyle = '#e0b070'; c.lineWidth = 11; c.stroke(); c.strokeStyle = 'rgba(110,70,30,.6)'; c.lineWidth = 2.5; const off = (x * H * 0.36 + 9999) % 14; for (let y = -14 + off; y < H; y += 14) { c.beginPath(); c.moveTo(wob(y) - 5, y); c.lineTo(wob(y) + 5, y + 8); c.stroke(); }
  [[H * 0.14, '#ff92ad'], [H * 0.86, '#72d8ff']].forEach(([y, col]) => { c.strokeStyle = col; c.lineWidth = 4; c.setLineDash([8, 7]); c.beginPath(); c.moveTo(6, y); c.lineTo(W - 6, y); c.stroke(); c.setLineDash([]); }); const y = H / 2 + x * H * 0.36; c.fillStyle = '#ff3b5e'; c.beginPath(); c.moveTo(cx - 26, y - 13); c.lineTo(cx + 26, y - 13); c.lineTo(cx + 26, y + 13); c.lineTo(cx + 13, y + 4); c.lineTo(cx, y + 15); c.lineTo(cx - 13, y + 4); c.lineTo(cx - 26, y + 13); c.closePath(); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
}
