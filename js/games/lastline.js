// 💧 קו אחרון: מציירים קו אחד עם מעט דיו כדי שהטיפה תתגלגל לכוס
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, scoreLine, canvasLoop, wait, endBy, dragOnly } from './kit.js';
import { FW, FH, DR, CUP, makeDrop, inkOf } from '../core/drop.js';
import LEVELS from '../data/lastline.js';

const TRIES = 3;
export default {
  id: 'lastline', emoji: '💧', title: 'קו אחרון', desc: 'קו אחד, מעט דיו, וטיפה שצריכה להגיע לכוס',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const pts = [0, 0]; const lvls = [0, 1, 2].flatMap((lv) => ctx.drawMany(`lastline${lv}`, LEVELS.filter((l) => l.lv === lv), 2));
    async function turn(i) {
      if (i >= 6) { endBy(ctx, 'קו אחרון', pts, 2); return; } const p = i % 2 ? 1 - first : first; const lv = Math.floor(i / 2); await passPhone(root, p, `שלב ${['קל', 'בינוני', 'קשה'][lv]} · ${TRIES} ניסיונות`); if (!ctx.alive) return; play(i, p, lvls[i]);
    }
    function play(i, p, L) {
      clear(root); let line = []; let used = 0; let drawing = null; let d = null; let tries = TRIES; let st = 'draw'; let last = 0; let ghost = false; let acc = 0; const wrap = h('div', { class: 'canvas-wrap lastline' }); const info = h('div', { class: 'center small' }); const ink = h('i'); const go = btn('💧 לשחרר את הטיפה', () => drop(), 'primary'); const wipe = btn('🧽 למחוק', () => { if (st !== 'draw') return; line = []; used = 0; buzz(HAPTIC.tap); ui(); }, 'ghost');
      const ui = () => { info.textContent = `${name(p)} · ${tries === 1 ? 'ניסיון אחרון' : `נשארו ${tries} ניסיונות`}`; ink.style.width = `${Math.max(0, 1 - used / L.ink) * 100}%`; go.disabled = st !== 'draw' || line.length < 2; wipe.disabled = st !== 'draw' || !line.length; };
      root.append(h('div', { class: 'll-top' }, scoreLine(pts, 3), info), wrap, h('div', { class: 'll-ink' }, h('span', null, '🖊️ דיו'), h('div', null, ink)), h('div', { class: 'll-btns' }, go, wipe)); dragOnly(ctx, wrap); ui();
      let k = 1; let ox = 0; let oy = 0; const fit = (W, H) => { k = Math.min(W / FW, H / FH); ox = (W - FW * k) / 2; oy = (H - FH * k) / 2; }; const at = (e) => { const r = wrap.getBoundingClientRect(); return [Math.max(1, Math.min(FW - 1, (e.clientX - r.left - ox) / k)), Math.max(14, Math.min(FH - 24, (e.clientY - r.top - oy) / k))]; };
      ctx.dbg = { L, get st() { return st; }, xy: ([x, y]) => { const r = wrap.getBoundingClientRect(); return [r.left + ox + x * k, r.top + oy + y * k]; } };
      ctx.on(wrap, 'pointerdown', (e) => { e.preventDefault(); if (st !== 'draw' || drawing != null) return; drawing = e.pointerId; line = [at(e)]; used = 0; try { wrap.setPointerCapture(e.pointerId); } catch { /* */ } ui(); });
      ctx.on(wrap, 'pointermove', (e) => { if (e.pointerId !== drawing) return; let q = at(e); const l = line[line.length - 1]; let s = Math.hypot(q[0] - l[0], q[1] - l[1]); if (s < 1.6) return; const left = L.ink - used; if (left <= 0) return; if (s > left) { q = [l[0] + (q[0] - l[0]) * (left / s), l[1] + (q[1] - l[1]) * (left / s)]; s = left; buzz(25); } line.push(q); used += s; ui(); });
      ['pointerup', 'pointercancel'].forEach((t) => ctx.on(wrap, t, (e) => { if (e.pointerId === drawing) { drawing = null; if (inkOf(line) < 3) { line = []; used = 0; } ui(); } }));
      function drop() { if (st !== 'draw' || line.length < 2) return; st = 'fall'; drawing = null; d = makeDrop(L, line); acc = 0; buzz(HAPTIC.start); ui(); }
      async function land(end) {
        if (end === 'in') { st = 'done'; pts[p] += 1; info.textContent = 'בפנים! 🎯'; buzz(HAPTIC.timerEnd); await wait(ctx, 1200); await ctx.drink({ title: `💧 ${name(p)} ${g(p, 'הכניס', 'הכניסה')} את הטיפה`, winner: p, entries: [{ p: 1 - p, sips: 1 + Math.floor(i / 2), alt: true, reason: prep(`קליעה של ${name(p)}`) }] }); if (ctx.alive) turn(i + 1); return; }
        tries -= 1; buzz(HAPTIC.bad); info.textContent = end === 'out' ? 'נשפך! 💦' : 'הטיפה נתקעה'; await wait(ctx, 900); if (!ctx.alive) return; if (tries > 0) { d = null; st = 'draw'; ui(); return; }
        st = 'done'; ghost = true; line = []; d = null; info.textContent = 'ככה היה אפשר ✨'; await wait(ctx, 2600); await ctx.drink({ title: `💧 ${name(p)} ${g(p, 'נשאר', 'נשארה')} בלי דיו`, winner: 1 - p, entries: [{ p, sips: 3, alt: true, reason: 'הטיפה לא הגיעה לכוס' }] }); if (ctx.alive) turn(i + 1);
      }
      canvasLoop(ctx, wrap, (c, W, H, t) => { fit(W, H); const dt = Math.min(0.05, last ? t - last : 0.016); last = t; if (st === 'fall') { acc += dt; let e = null; while (acc > 1 / 240 && !e) { e = d.step(); acc -= 1 / 240; } if (e) { st = 'land'; land(e); } } c.save(); c.translate(ox, oy); c.scale(k, k); paint(c, L, line, d, ghost, t); c.restore(); });
    }
    intro(ctx, '💧', ['טיפה עומדת ליפול. מציירים קו אחד עם מעט דיו, משחררים, והטיפה צריכה להתגלגל לכוס.', `יש ${TRIES} ניסיונות לכל שלב. הצלחתם? השני שותה. נגמרו הניסיונות? אתם שותים.`], 'שלושה שלבים לכל אחד, כל אחד קשה יותר.', 'לתת לי את העט 🖊️', () => turn(0));
  },
};
function paint(c, L, line, d, ghost, t) {
  const bg = c.createLinearGradient(0, 0, 0, FH); bg.addColorStop(0, '#1b2350'); bg.addColorStop(1, '#101633'); c.fillStyle = bg; c.fillRect(0, 0, FW, FH); c.fillStyle = 'rgba(255,255,255,.07)'; for (let x = 5; x < FW; x += 10) for (let y = 5; y < FH; y += 10) c.fillRect(x, y, 0.7, 0.7); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#ff7f6e'; c.lineWidth = 2.6; L.w.forEach(([a, b, x, y]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); });
  const u = CUP; const full = d?.end === 'in'; c.fillStyle = full ? 'rgba(98,214,255,.75)' : 'rgba(98,214,255,.16)'; c.beginPath(); c.moveTo(L.g - u.in + 0.8, full ? u.top + 6 : u.top + 1); c.lineTo(L.g - u.base, u.bot); c.lineTo(L.g + u.base, u.bot); c.lineTo(L.g + u.in - 0.8, full ? u.top + 6 : u.top + 1); c.fill(); c.strokeStyle = '#e8f6ff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(L.g - u.in, u.top); c.lineTo(L.g - u.base, u.bot); c.lineTo(L.g + u.base, u.bot); c.lineTo(L.g + u.in, u.top); c.stroke();
  const pen = (pts, col, dash) => { if (pts.length < 2) return; c.strokeStyle = col; c.lineWidth = 1.8; c.setLineDash(dash); c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.setLineDash([]); }; pen(line, '#ffd46b', []); if (ghost) pen(L.s, '#7dffb0', [3, 3]);
  c.fillStyle = '#8b93b8'; c.fillRect(L.b - 5, 0, 10, 4); c.fillRect(L.b - 2, 4, 4, 2.4); if (!full) { const x = d ? d.x : L.b; const y = d ? d.y : 9 + Math.sin(t * 5) * 0.3; c.fillStyle = '#62d6ff'; c.beginPath(); c.arc(x, y, DR, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(x - 0.8, y - 0.8, 0.7, 0, 7); c.fill(); }
}
