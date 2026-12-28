// 🐍 שני נחשים: כל אחד עם אגודל בצד שלו. השובל רק גדל, ומי שמתנגש שותה
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, canvasLoop, wait, endBy, dragOnly } from './kit.js';

export const CELL = 4; const TURN = 4.6; // רדיאנים בשנייה
export default {
  id: 'snakes', emoji: '🐍', title: 'שני נחשים', desc: 'אגודל לכל אחד, והשובל רק גדל. מי שנתקע שותה', full: true,
  start(ctx) {
    const pts = [0, 0]; let rounds = 0;
    function round() {
      ctx.setFull(true); clear(ctx.root); let st = 'ready'; let cd = '3'; let t0 = 0; let W = 0; let H = 0; let last = 0; const grid = new Map(); let sn = [];
      const area = h('div', { class: 'snk-area' }); const pads = [0, 1].map((p) => h('div', { class: `snk-pad h${p}` }, h('i', { class: 'snk-stick' }), h('span', { class: p ? 'flip' : '' }, `${name(p)}: ${g(p, 'גרור', 'גררי')} לכיוון שבו רוצים ללכת`))); const box = h('div', { class: 'snakes' }, pads[1], area, pads[0]); ctx.root.append(box);
      const lay = () => { grid.clear(); sn = [0, 1].map((p) => ({ x: W * (p ? 0.7 : 0.3), y: H * (p ? 0.2 : 0.8), a: p ? Math.PI / 2 : -Math.PI / 2, want: null, path: [], dead: false, n: 0 })); };
      ctx.dbg = { get sn() { return sn; }, get st() { return st; }, get W() { return W; }, get H() { return H; } };
      pads.forEach((pad, p) => { dragOnly(ctx, pad); let id = null; let ox = 0; let oy = 0; const stick = pad.querySelector('.snk-stick'); ctx.on(pad, 'pointerdown', (e) => { e.preventDefault(); if (id != null) return; id = e.pointerId; ox = e.clientX; oy = e.clientY; const r = pad.getBoundingClientRect(); stick.style.left = `${ox - r.left}px`; stick.style.top = `${oy - r.top}px`; stick.classList.add('on'); try { pad.setPointerCapture(id); } catch { /* */ } }); ctx.on(pad, 'pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - ox; const dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > 9 && sn[p]) sn[p].want = Math.atan2(dy, dx); if (d > 34) { ox = e.clientX - (dx / d) * 34; oy = e.clientY - (dy / d) * 34; } }); ['pointerup', 'pointercancel'].forEach((t) => ctx.on(pad, t, (e) => { if (e.pointerId === id) { id = null; stick.classList.remove('on'); } })); });
      function step(dt, t) {
        const v = Math.min(W, 420) * (0.2 + Math.min(0.2, (t - t0) * 0.006));
        sn.forEach((s, p) => { if (s.want != null) { let d = s.want - s.a; d = Math.atan2(Math.sin(d), Math.cos(d)); s.a += Math.max(-TURN * dt, Math.min(TURN * dt, d)); } s.x += Math.cos(s.a) * v * dt; s.y += Math.sin(s.a) * v * dt; if (s.x < 4 || s.y < 4 || s.x > W - 4 || s.y > H - 4) s.dead = true; const l = s.path[s.path.length - 1]; if (!l || Math.hypot(s.x - l[0], s.y - l[1]) > 3) { s.path.push([s.x, s.y]); s.n += 1; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = `${Math.floor(s.x / CELL) + i},${Math.floor(s.y / CELL) + j}`; if (!grid.has(k)) grid.set(k, [p, s.n]); } } });
        sn.forEach((s, p) => { const hit = grid.get(`${Math.floor((s.x + Math.cos(s.a) * 5) / CELL)},${Math.floor((s.y + Math.sin(s.a) * 5) / CELL)}`); if (hit && !(hit[0] === p && s.n - hit[1] < 9)) s.dead = true; }); if (Math.hypot(sn[0].x - sn[1].x, sn[0].y - sn[1].y) < 9) sn.forEach((s) => { s.dead = true; });
        if (sn[0].dead || sn[1].dead) done(sn[0].dead && sn[1].dead ? null : sn[0].dead ? 1 : 0);
      }
      const loop = canvasLoop(ctx, area, (c, w, hh, t) => { if (w !== W || hh !== H) { W = w; H = hh; if (st !== 'done') lay(); } const dt = Math.min(0.04, last ? t - last : 0.016); last = t; if (st === 'go') { st = 'run'; t0 = t; } if (st === 'run') for (let i = 0; i < 3 && st === 'run'; i++) step(dt / 3, t); paint(c, W, H, sn, cd); });
      async function done(w) { st = 'done'; rounds += 1; if (w != null) pts[w] += 1; cd = w == null ? 'ביחד!' : '💥'; buzz(HAPTIC.timerEnd); await wait(ctx, 1300); await ctx.drink({ title: w == null ? '🐍 התנגשתם ביחד' : `🐍 ${name(1 - w)} ${g(1 - w, 'נתקע', 'נתקעה')}`, winner: w, entries: w == null ? [0, 1].map((p) => ({ p, sips: 2, reason: 'התנגשות כפולה' })) : [{ p: 1 - w, sips: 3, alt: true, reason: 'הנחש נתקע' }] }); if (!ctx.alive) return; loop.stop(); if (pts[0] === 2 || pts[1] === 2 || rounds >= 5) endBy(ctx, 'שני נחשים', pts, 2); else round(); }
      (async () => { for (const s of ['3', '2', '1']) { cd = s; buzz(20); await wait(ctx, 700); if (!ctx.alive) return; } cd = ''; buzz(HAPTIC.start); st = 'go'; })();
    }
    intro(ctx, '🐍', ['הטלפון על השולחן ביניכם. כל אחד שם אגודל במשטח שלו וגורר לכיוון שבו הנחש ילך.', 'השובל לא נעלם. מי שנכנס בקיר, בעצמו או בשני שותה.'], 'ראשון לשני ניצחונות.', 'לשחרר את הנחשים 🐍', round);
  },
};
function paint(c, W, H, sn, cd) {
  c.fillStyle = '#0f1430'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; for (let x = 0; x < W; x += 28) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 28) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.strokeStyle = '#ffd46b'; c.lineWidth = 4; c.strokeRect(2, 2, W - 4, H - 4);
  sn.forEach((s, p) => { const col = p ? '#ff5c93' : '#38b6ff'; c.strokeStyle = col; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); s.path.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineTo(s.x, s.y); c.stroke(); c.fillStyle = s.dead ? '#fff' : col; c.beginPath(); c.arc(s.x, s.y, 8, 0, 7); c.fill(); [-1, 1].forEach((k) => { const x = s.x + Math.cos(s.a + k * 0.7) * 5; const y = s.y + Math.sin(s.a + k * 0.7) * 5; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill(); c.fillStyle = '#111'; c.beginPath(); c.arc(x + Math.cos(s.a), y + Math.sin(s.a), 1.3, 0, 7); c.fill(); }); });
  if (cd) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${cd.length > 2 ? 34 : 64}px system-ui`; [1, -1].forEach((k) => { c.save(); c.translate(W / 2, H / 2 + k * 56); if (k < 0) c.rotate(Math.PI); c.lineWidth = 8; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(cd, 0, 0); c.fillStyle = '#ffd46b'; c.fillText(cd, 0, 0); c.restore(); }); }
}
