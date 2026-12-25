// 🍺 עד הקצה: שניכם מחזיקים, הכוס מתמלאת. מי שעוזב ראשון שותה. נשפכה? שניכם.
import { h, clear, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, canvasLoop, wait } from './kit.js';

// כמה שותה מי שעזב ראשון, לפי גובה המילוי (1 = שפת הכוס)
export function brimSips(level) { return level < 0.5 ? 5 : level < 0.8 ? 4 : level < 1 ? 3 : 2; }

export default {
  id: 'brim',
  emoji: '🍺',
  title: 'עד הקצה',
  desc: 'שניכם מחזיקים אצבע והכוס מתמלאת. מי שעוזב ראשון שותה, ואם נשפך שניכם',
  full: true,
  start(ctx) {
    const pts = [0, 0];
    let rounds = 0;

    function round() {
      ctx.setFull(true);
      clear(ctx.root);
      let phase = 'wait';
      let level = 0;
      let last = 0;
      const over = 1.02 + Math.random() * 0.2; // בדיוק מתי זה נשפך, אף אחד לא יודע
      const seed = Math.random() * 6;
      const held = [null, null];
      const drops = [];
      ctx.dbg = { over, get level() { return level; }, get phase() { return phase; } };
      const pads = [0, 1].map(() => h('div', { class: 'pad' }, 'להחזיק כאן'));
      const info = [0, 1].map(() => h('div', { class: 'small muted' }, 'שניכם יחד, והמזיגה מתחילה'));
      const half = (p) => h('div', { class: `half h${p} ${p ? 'top' : ''} brim-half` }, info[p], pads[p], h('div', { class: `who${p}`, style: { fontWeight: '900' } }, name(p)));
      const glass = h('div', { class: 'brim-glass' });
      ctx.root.append(h('div', { class: 'split' }, half(1), h('div', { class: 'mid' }), half(0)), glass);
      let tickAt = 0;

      const loop = canvasLoop(ctx, glass, (c, W, H, t) => {
        const dt = Math.min(0.05, last ? t - last : 0.016); last = t;
        if (phase === 'run') {
          level += dt * 0.105 * (1 + 0.55 * Math.sin(t * 1.3 + seed) + 0.25 * Math.sin(t * 3.1 + seed * 2)) * (level > 1 ? 0.42 : 1);
          if (level > 0.75 && t > tickAt) { buzz(level > 1 ? 22 : 10); tickAt = t + (level > 1 ? 0.22 : 0.5); }
          if (level >= over) spill();
        }
        paintGlass(c, W, H, t, level, phase, drops, dt);
      });

      const say = (p, txt) => { info[p].textContent = txt; };
      function press(p, id) {
        if (held[p] != null || phase !== 'wait') return;
        held[p] = id; pads[p].classList.add('held'); pads[p].textContent = g(p, 'מחזיק', 'מחזיקה'); buzz(HAPTIC.tap);
        if (held[1 - p] == null) { say(p, 'מחכים לצד השני...'); return; }
        phase = 'run'; buzz(HAPTIC.start); [0, 1].forEach((q) => { pads[q].textContent = 'עוד לא...'; say(q, 'לא לעזוב ראשונים!'); });
      }
      function release(p, id) {
        if (held[p] !== id) return;
        held[p] = null; pads[p].classList.remove('held');
        if (phase === 'wait') { pads[p].textContent = 'להחזיק כאן'; return; }
        if (phase !== 'run') return;
        phase = 'done';
        pads[p].textContent = '🐔 עזבת'; pads[1 - p].textContent = '🏆';
        const s = brimSips(level);
        pts[1 - p] += 1;
        done([{ p, sips: s, alt: true, reason: level >= 1 ? 'עזבת קודם, אבל כבר מעל השפה. כבוד' : `עזבת כשהכוס הייתה ב־${Math.round(level * 100)}%` }], 1 - p);
      }
      function spill() {
        phase = 'spill'; level = over;
        for (let i = 0; i < 46; i++) drops.push({ x: (Math.random() - 0.5) * 0.7, y: 0, vx: (Math.random() - 0.5) * 1.6, vy: -0.5 - Math.random() * 1.1, r: 2 + Math.random() * 4 });
        buzz(HAPTIC.timerEnd); pads.forEach((x) => { x.textContent = '💦 נשפך!'; });
        done([0, 1].map((p) => ({ p, sips: 4, reason: 'חמדנים. הכוס נשפכה על שניכם' })), null);
      }
      async function done(entries, w) {
        rounds += 1;
        await wait(ctx, 1500);
        await ctx.drink({ title: w == null ? '💦 נשפך!' : `${name(w)} ${g(w, 'החזיק', 'החזיקה')} יותר`, winner: w, entries });
        if (!ctx.alive) return;
        loop.stop();
        if (pts[0] === 2 || pts[1] === 2 || rounds >= 5) end(); else round();
      }
      pads.forEach((pad, p) => {
        ctx.on(pad, 'pointerdown', (e) => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch { /* */ } press(p, e.pointerId); });
        ['pointerup', 'pointercancel'].forEach((k) => ctx.on(pad, k, (e) => release(p, e.pointerId)));
        ctx.on(pad, 'contextmenu', (e) => e.preventDefault());
      });
      ctx.root.append(h('div', { class: 'brim-score' }, scoreLine(pts)));
    }

    function end() {
      const w = pts[0] === pts[1] ? null : pts[0] > pts[1] ? 0 : 1;
      ctx.finish({ title: `עד הקצה · ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`, winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 2, alt: true, reason: 'הפסד במשחק' }] });
    }

    intro(ctx, '🍺', ['הטלפון על השולחן ביניכם. כל אחד מניח אצבע בצד שלו ומחזיק, והכוס מתחילה להתמלא.', 'מי שעוזב ראשון שותה. ככל שעזבת מוקדם יותר, שותים יותר. אבל אם הכוס נשפכת, שניכם שותים.'], 'ראשון לשני ניצחונות. הנקודה שבה זה נשפך משתנה בכל פעם.', 'מוזגים 🍺', round);
  },
};

function paintGlass(c, W, H, t, level, phase, drops, dt) {
  const cx = W / 2; const top = H * 0.34; const bot = H * 0.97; const wt = W * 0.29; const wb = W * 0.22;
  const shake = level > 1 && phase === 'run' ? Math.sin(t * 60) * 1.6 : 0;
  c.save(); c.translate(cx + shake, 0);
  const lv = Math.min(1, level); const y = bot - 6 - (bot - top - 6) * lv; const wAt = (yy) => wb + (wt - wb) * ((bot - yy) / (bot - top));
  if (level > 0) {
    const gr = c.createLinearGradient(-wt, 0, wt, 0); gr.addColorStop(0, '#c97a10'); gr.addColorStop(0.35, '#ffc23d'); gr.addColorStop(1, '#b8650a');
    c.fillStyle = gr; c.beginPath(); c.moveTo(-wAt(y) + 4, y); for (let i = 0; i <= 16; i++) { const u = i / 16; c.lineTo(-wAt(y) + 4 + (wAt(y) * 2 - 8) * u, y + Math.sin(u * 9 + t * 5) * 1.8); } c.lineTo(wb - 4, bot - 6); c.lineTo(-wb + 4, bot - 6); c.fill();
    c.fillStyle = 'rgba(255,240,190,.75)'; for (let i = 0; i < 16; i++) { const by = bot - 10 - ((t * (22 + i * 3) + i * 47) % Math.max(8, bot - y - 10)); if (by > y + 6) { c.beginPath(); c.arc(Math.sin(i * 7.3) * wb * 0.8 + Math.sin(t * 2 + i) * 2, by, 1.2 + (i % 3) * 0.7, 0, 7); c.fill(); } }
    // קצף, ומעל השפה כיפה שמתנפחת
    const dome = Math.max(0, level - 0.97) * H * 0.5; const fw = wAt(y) - 3;
    c.fillStyle = '#fff6df'; c.beginPath(); c.moveTo(-fw, y + 7); c.bezierCurveTo(-fw - dome * 0.2, y - 9 - dome * 1.2, fw + dome * 0.2, y - 9 - dome * 1.2, fw, y + 7); c.fill();
    for (let i = 0; i < 9; i++) { const u = i / 8 * 2 - 1; c.beginPath(); c.arc(u * fw * 0.88, y + 1 - dome * 0.8 * (1 - u * u) + Math.sin(t * 3 + i) * 1.2, 7.5, 0, 7); c.fill(); }
  }
  if (phase === 'wait' || phase === 'run') { if (phase === 'run') { c.strokeStyle = '#ffc23d'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(Math.sin(t * 7) * 1.5, 0); c.lineTo(0, y - 4 - Math.max(0, level - 0.97) * H * 0.42); c.stroke(); } }
  c.strokeStyle = 'rgba(225,238,255,.85)'; c.lineWidth = 4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-wt, top); c.lineTo(-wb, bot); c.lineTo(wb, bot); c.lineTo(wt, top); c.stroke();
  c.beginPath(); c.lineWidth = 7; c.moveTo(wAt(top + (bot - top) * 0.22) + 2, top + (bot - top) * 0.22); c.bezierCurveTo(wt + W * 0.17, top + 20, wt + W * 0.13, bot - 34, wAt(bot - (bot - top) * 0.25) + 2, bot - (bot - top) * 0.25); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.beginPath(); c.moveTo(-wt * 0.72, top + 18); c.lineTo(-wb * 0.72, bot - 22); c.stroke();
  c.fillStyle = '#ffc23d'; drops.forEach((d) => { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 2.6 * dt; c.beginPath(); c.arc(d.x * W, top + d.y * H, d.r, 0, 7); c.fill(); });
  c.restore();
}
