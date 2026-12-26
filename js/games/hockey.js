// 🏒 הוקי שולחן: הטלפון ביניכם, אצבע נגד אצבע. כל גול הוא שלוק
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, prep } from '../core/gender.js';
import { intro, canvasLoop, wait, dragOnly } from './kit.js';

export const GOAL = 5;
const LIMIT = 240; // אחרי ארבע דקות הגול הבא מכריע

export default {
  id: 'hockey',
  emoji: '🏒',
  title: 'הוקי שולחן',
  desc: 'הטלפון ביניכם, אצבע נגד אצבע. ראשון לחמישה גולים, וכל גול הוא שלוק',
  full: true,
  start(ctx) {
    function play() {
      ctx.setFull(true); clear(ctx.root); const wrap = h('div', { class: 'hockey' }); ctx.root.append(wrap); const score = [0, 0]; let W = 1; let H = 1; let on = false; let over = false; let msg = null; let last = 0; let calm = 0; let t0 = 0; const trail = [];
      const puck = { x: 0, y: 0, vx: 0, vy: 0 }; const mal = [0, 1].map(() => ({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, id: null })); let R = 20; let M = 30; let gw = 60; let ready = false;
      ctx.dbg = { puck, mal, score, get W() { return W; }, get H() { return H; }, get on() { return on; }, serve: (p) => serve(p) };
      const serve = (p) => { puck.x = W / 2; puck.y = H / 2 + (p === 0 ? 1 : -1) * H * 0.1; puck.vx = 0; puck.vy = 0; calm = 0; trail.length = 0; };
      const lay = () => { R = W * 0.052; M = W * 0.088; gw = W * 0.19; mal[0].x = mal[0].tx = W / 2; mal[0].y = mal[0].ty = H * 0.82; mal[1].x = mal[1].tx = W / 2; mal[1].y = mal[1].ty = H * 0.18; serve(Math.random() < 0.5 ? 0 : 1); ready = true; };
      const aim = (p, e) => { const r = wrap.getBoundingClientRect(); const y = e.clientY - r.top; mal[p].tx = Math.max(M, Math.min(W - M, e.clientX - r.left)); mal[p].ty = p === 0 ? Math.max(H / 2 + M, Math.min(H - M, y - M * 0.5)) : Math.min(H / 2 - M, Math.max(M, y + M * 0.5)); };
      dragOnly(ctx, wrap);
      ctx.on(wrap, 'pointerdown', (e) => { e.preventDefault(); const p = e.clientY - wrap.getBoundingClientRect().top > H / 2 ? 0 : 1; if (mal[p].id == null) { mal[p].id = e.pointerId; try { wrap.setPointerCapture(e.pointerId); } catch { /* */ } aim(p, e); } });
      ctx.on(wrap, 'pointermove', (e) => mal.forEach((m, p) => { if (m.id === e.pointerId) aim(p, e); })); ['pointerup', 'pointercancel'].forEach((t) => ctx.on(wrap, t, (e) => mal.forEach((m) => { if (m.id === e.pointerId) m.id = null; })));
      const say = (t, p, ms) => { msg = { t, p, end: performance.now() + ms }; };
      function sub(dt) {
        mal.forEach((m) => { const px = m.x; const py = m.y; const k = Math.min(1, dt * 38); m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k; m.vx = (m.x - px) / dt; m.vy = (m.y - py) / dt; });
        puck.x += puck.vx * dt; puck.y += puck.vy * dt; const f = 1 - 0.32 * dt; puck.vx *= f; puck.vy *= f; const inGoal = Math.abs(puck.x - W / 2) < gw - R * 0.4;
        if (puck.x < R) { puck.x = R; puck.vx = Math.abs(puck.vx) * 0.92; } if (puck.x > W - R) { puck.x = W - R; puck.vx = -Math.abs(puck.vx) * 0.92; } if (!inGoal) { if (puck.y < R) { puck.y = R; puck.vy = Math.abs(puck.vy) * 0.92; } if (puck.y > H - R) { puck.y = H - R; puck.vy = -Math.abs(puck.vy) * 0.92; } }
        mal.forEach((m) => { const dx = puck.x - m.x; const dy = puck.y - m.y; const d = Math.hypot(dx, dy) || 1; const min = R + M; if (d >= min) return; const nx = dx / d; const ny = dy / d; puck.x = m.x + nx * min; puck.y = m.y + ny * min; const rel = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny; if (rel < 0) { puck.vx -= 1.85 * rel * nx; puck.vy -= 1.85 * rel * ny; if (rel < -H * 0.25) buzz(9); } });
        puck.x = Math.max(R, Math.min(W - R, puck.x)); const max = H * 1.9; const v = Math.hypot(puck.vx, puck.vy); if (v > max) { puck.vx *= max / v; puck.vy *= max / v; }
      }
      async function goal(p) {
        on = false; score[p] += 1; buzz(HAPTIC.timerEnd); const end = score[p] >= GOAL || (performance.now() - t0) / 1000 > LIMIT; say(end ? 'ניצחון!' : prep(`גול! שלוק על ${name(1 - p)}`), null, 1700); await wait(ctx, end ? 1300 : 1700); if (!ctx.alive) return;
        if (end) { over = true; loop.stop(); ctx.finish({ title: `הוקי · ${name(0)} ${score[0]} · ${name(1)} ${score[1]}`, winner: p, entries: [...[0, 1].filter((q) => score[1 - q]).map((q) => ({ p: q, sips: score[1 - q], raw: true, alt: true, reason: `גולים שספגת: ${score[1 - q]}` })), { p: 1 - p, sips: 1, reason: 'הפסד במשחק' }] }); return; } serve(1 - p); on = true;
      }
      const loop = canvasLoop(ctx, wrap, (c, w, hh, t) => {
        if (w !== W || hh !== H) { W = w; H = hh; if (!ready || !on) lay(); } const dt = Math.min(0.04, last ? t - last : 0.016); last = t;
        if (on && !over) { const n = Math.ceil(dt / 0.004); for (let i = 0; i < n && on; i++) { sub(dt / n); if (puck.y < -R) goal(0); else if (puck.y > H + R) goal(1); } calm = Math.hypot(puck.vx, puck.vy) < H * 0.02 ? calm + dt : 0; if (calm > 7) serve(puck.y > H / 2 ? 1 : 0); trail.push([puck.x, puck.y]); if (trail.length > 9) trail.shift(); } else mal.forEach((m) => { m.x += (m.tx - m.x) * 0.4; m.y += (m.ty - m.y) * 0.4; });
        paint(c, W, H, t, puck, mal, R, M, gw, trail, score, msg);
      });
      (async () => { say('3', null, 700); buzz(20); await wait(ctx, 700); say('2', null, 700); buzz(20); await wait(ctx, 700); say('1', null, 700); buzz(20); await wait(ctx, 700); if (!ctx.alive) return; buzz(HAPTIC.start); t0 = performance.now(); on = true; })();
    }
    intro(ctx, '🏒', ['הטלפון שטוח על השולחן ביניכם. כל אחד עם אצבע אחת בחצי שלו.', `דוחפים את הדיסקית לשער של השני. כל גול שספגתם הוא שלוק, וסוגרים חשבון בסוף.`], `ראשון ל־${GOAL}. המפסיד שותה עוד אחד.`, 'לשולחן 🏒', play);
  },
};
function paint(c, W, H, t, puck, mal, R, M, gw, trail, score, msg) {
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a1440'); bg.addColorStop(0.5, '#141038'); bg.addColorStop(1, '#0f2c4a'); c.fillStyle = bg; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.06)'; for (let y = 14; y < H; y += 26) for (let x = 14; x < W; x += 26) { c.beginPath(); c.arc(x, y, 1.6, 0, 7); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, H / 2); c.lineTo(W, H / 2); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, W * 0.16, 0, 7); c.stroke(); [[0, '#ff92ad'], [H, '#72d8ff']].forEach(([y, col]) => { c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.moveTo(0, y); c.lineTo(W / 2 - gw, y); c.moveTo(W / 2 + gw, y); c.lineTo(W, y); c.stroke(); c.lineWidth = 3; c.globalAlpha = 0.5; c.beginPath(); c.arc(W / 2, y, gw, 0, 7); c.stroke(); c.globalAlpha = 1; });
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `900 ${W * 0.16}px system-ui`; [0, 1].forEach((p) => { c.save(); c.translate(W * 0.86, p ? H / 2 - W * 0.12 : H / 2 + W * 0.12); if (p) c.rotate(Math.PI); c.fillStyle = p ? 'rgba(255,146,173,.55)' : 'rgba(114,216,255,.55)'; c.fillText(String(score[p]), 0, 0); c.restore(); });
  trail.forEach(([x, y], i) => { c.fillStyle = `rgba(255,212,107,${(i / trail.length) * 0.3})`; c.beginPath(); c.arc(x, y, R * (0.5 + (i / trail.length) * 0.5), 0, 7); c.fill(); }); c.shadowColor = '#ffd46b'; c.shadowBlur = 14; c.fillStyle = '#ffd46b'; c.beginPath(); c.arc(puck.x, puck.y, R, 0, 7); c.fill(); c.shadowBlur = 0; c.strokeStyle = '#8a5a10'; c.lineWidth = 2; c.beginPath(); c.arc(puck.x, puck.y, R * 0.6, 0, 7); c.stroke();
  mal.forEach((m, p) => { const col = p ? ['#ffc3d1', '#ff5c93', '#a02458'] : ['#c8f0ff', '#38b6ff', '#10588a']; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(m.x + 3, m.y + 5, M, 0, 7); c.fill(); const g2 = c.createRadialGradient(m.x - M * 0.3, m.y - M * 0.3, 2, m.x, m.y, M); g2.addColorStop(0, col[0]); g2.addColorStop(0.5, col[1]); g2.addColorStop(1, col[2]); c.fillStyle = g2; c.beginPath(); c.arc(m.x, m.y, M, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.beginPath(); c.arc(m.x, m.y, M * 0.48, 0, 7); c.stroke(); });
  if (msg && performance.now() < msg.end) { c.font = `900 ${msg.t.length < 3 ? W * 0.3 : W * 0.075}px system-ui`; [1, -1].forEach((s) => { c.save(); c.translate(W / 2, H / 2 + s * H * 0.13); if (s < 0) c.rotate(Math.PI); c.lineWidth = 8; c.strokeStyle = 'rgba(10,6,30,.85)'; c.strokeText(msg.t, 0, 0); c.fillStyle = '#fff'; c.fillText(msg.t, 0, 0); c.restore(); }); } void t;
}
