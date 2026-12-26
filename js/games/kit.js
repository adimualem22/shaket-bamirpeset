// כלים משותפים למשחקים: מסך הסבר, קנבס חד, ניקוד "ראשון לשתיים"
import { h, clear, btn } from '../core/ui.js';
import { name } from '../core/gender.js';

export function intro(ctx, emoji, lines, note, label, go) {
  clear(ctx.root);
  ctx.root.append(h('div', { class: 'card stack center' },
    h('div', { class: 'bigword' }, emoji),
    lines.map((t) => h('p', null, t)),
    note ? h('p', { class: 'small muted' }, note) : null),
  btn(label, go, 'primary huge block'));
}

// ניקוד על המסך: שם ועיגולים לכל אחד
export function scoreLine(pts, goal = 2) {
  const side = (p) => h('span', { class: `who${p}` }, `${name(p)} `, '●'.repeat(pts[p]) + '○'.repeat(Math.max(0, goal - pts[p])));
  return h('div', { class: 'kit-score' }, side(0), side(1));
}

// קנבס שמתאים את עצמו לגודל ולצפיפות המסך. paint(g, W, H, t) בכל פריים עד stop()
export function canvasLoop(ctx, wrap, paint) {
  const cv = h('canvas');
  wrap.append(cv);
  const c = cv.getContext('2d');
  const s = { cv, W: 1, H: 1, on: true, stop() { s.on = false; } };
  const fit = () => {
    const w = wrap.clientWidth;
    const hh = wrap.clientHeight;
    if (!w || !hh || (w === s.W && hh === s.H)) return;
    const d = Math.min(window.devicePixelRatio || 1, 2.5);
    s.W = w; s.H = hh;
    cv.width = Math.round(w * d); cv.height = Math.round(hh * d);
    c.setTransform(d, 0, 0, d, 0, 0);
  };
  fit();
  const loop = (t) => {
    if (!s.on || !cv.isConnected) return;
    fit();
    c.clearRect(0, 0, s.W, s.H);
    paint(c, s.W, s.H, t / 1000);
    ctx.raf(loop);
  };
  ctx.raf(loop);
  return s;
}

export const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
export const wait = (ctx, ms) => new Promise((r) => ctx.timeout(r, ms));
export const css = (v) => getComputedStyle(document.body).getPropertyValue(v).trim();
// סיום אחיד: מי שצבר יותר מנצח, והשני שותה עוד קצת
export function endBy(ctx, title, pts, sips = 2, extra = []) {
  const w = pts[0] === pts[1] ? null : pts[0] > pts[1] ? 0 : 1;
  ctx.finish({ title: `${title} · ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`, winner: w, entries: [...extra, ...(w == null ? [] : [{ p: 1 - w, sips, alt: true, reason: 'הפסד במשחק' }])] });
}
// מסך ביניים קצר עם ניקוד וכפתור המשך
export function between(ctx, kids, label, go) {
  clear(ctx.root);
  ctx.root.append(h('div', { class: 'card stack center' }, kids), btn(label, go, 'primary huge block'));
}
// גרירה על האזור הזה לא נחשבת גלילה. בלי זה כרום בולע את הלחיצה הראשונה על כפתור אחרי גרירה מהירה
export const dragOnly = (ctx, el) => ctx.on(el, 'touchstart', (e) => e.preventDefault(), { passive: false });
