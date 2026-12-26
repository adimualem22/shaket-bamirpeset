// 🌀 מבוך עיוור: אחד רואה את המבוך ומכוון בלחישה, השני מזיז אצבע בעיניים עצומות
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name, g, prep } from '../core/gender.js';
import { intro, wait, canvasLoop, between, dragOnly } from './kit.js';

export const COLS = 5;
export const ROWS = 6;
const LIMIT = 75;
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];

// מבוך מושלם (DFS): מכל תא יש בדיוק דרך אחת לכל תא אחר. walls[i] = ביטים למעלה, ימינה, למטה, שמאלה
export function makeMaze(rnd = Math.random) {
  const walls = Array(COLS * ROWS).fill(15); const seen = new Set([0]); const st = [Math.floor(rnd() * COLS * ROWS)]; seen.clear(); seen.add(st[0]);
  while (st.length) { const c = st[st.length - 1]; const x = c % COLS; const y = Math.floor(c / COLS); const opt = DIRS.map(([dx, dy], d) => [x + dx, y + dy, d]).filter(([a, b]) => a >= 0 && b >= 0 && a < COLS && b < ROWS && !seen.has(b * COLS + a)); if (!opt.length) { st.pop(); continue; } const [a, b, d] = opt[Math.floor(rnd() * opt.length)]; const n = b * COLS + a; walls[c] &= ~(1 << d); walls[n] &= ~(1 << ((d + 2) % 4)); seen.add(n); st.push(n); }
  const start = (ROWS - 1) * COLS + Math.floor(rnd() * COLS); const goal = Math.floor(rnd() * COLS); const path = solve(walls, start, goal);
  const ends = walls.map((w, i) => [w, i]).filter(([w, i]) => [7, 11, 13, 14].includes(w) && i !== start && i !== goal && !path.includes(i)).map(([, i]) => i);
  return { walls, start, goal, path, bonus: ends.length ? ends[Math.floor(rnd() * ends.length)] : null };
}
export function solve(walls, from, to) { const prev = { [from]: from }; const q = [from]; while (q.length) { const c = q.shift(); if (c === to) break; DIRS.forEach(([dx, dy], d) => { if (walls[c] & (1 << d)) return; const n = c + dx + dy * COLS; if (prev[n] == null) { prev[n] = c; q.push(n); } }); } const p = [to]; while (p[0] !== from) p.unshift(prev[p[0]]); return p; }

export default {
  id: 'blindmaze',
  emoji: '🌀',
  title: 'מבוך עיוור',
  desc: 'אחד רואה את המבוך ולוחש לאן, השני מזיז אצבע בעיניים עצומות',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const score = [0, 0]; const info2 = ['', ''];
    async function run(k) {
      if (k === 2) { end(); return; }
      const guide = k ? 1 - first : first; const blind = 1 - guide; let M = makeMaze(); for (let i = 0; i < 40 && (M.path.length < 9 || M.path.length > 15 || M.bonus == null); i++) M = makeMaze();
      await passPhone(root, blind, `${g(blind, 'שים', 'שימי')} אצבע על המסך ו${g(blind, 'עצום', 'עצמי')} עיניים. ${name(guide)} ${g(guide, 'רואה', 'רואה')} את המסך ו${g(guide, 'לוחש', 'לוחשת')} לאן.`); if (!ctx.alive) return;
      clear(root); const say = h('div', { class: 'kit-score' }, h('span', { class: `who${guide}` }, `${name(guide)} ${g(guide, 'מכוון', 'מכוונת')}`), h('span', null, '🧱 0'), h('span', null, `⏱️ ${LIMIT}`)); const wrap = h('div', { class: 'canvas-wrap maze' });
      root.append(say, wrap, h('p', { class: 'center small muted' }, 'גוררים מכל מקום על המסך, הכדור זז איתכם. קיר = רטט. 🥃 בדרך = הצד השני שותה 2, אם שווה לכם לסטות.'));
      let hits = 0; let over = false; let t0 = null; let got = false; let touch = false; let flash = 0; let pid = null; let lx = 0; let ly = 0; let hitAt = 0; const R = 0.2;
      const pos = { x: (M.start % COLS) + 0.5, y: Math.floor(M.start / COLS) + 0.5 }; ctx.dbg = { M, pos, get cell() { return cw; }, get hits() { return hits; }, guide }; let cw = 60; let ox = 0; let oy = 0;
      // תנועה לכל ציר בנפרד, עצירה בקיר
      const free = (x, y) => { const cx = Math.floor(x); const cy = Math.floor(y); if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false; const w = M.walls[cy * COLS + cx]; const fx = x - cx; const fy = y - cy; if (fy < R && w & 1) return false; if (fx > 1 - R && w & 2) return false; if (fy > 1 - R && w & 4) return false; if (fx < R && w & 8) return false; const lo = (v) => v < R; const hi = (v) => v > 1 - R; if ((lo(fx) || hi(fx)) && (lo(fy) || hi(fy))) return false; return true; }; // הפינה: עמוד קיר
      const step = (dx, dy) => { let block = false; const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.05)); for (let i = 0; i < n; i++) { const sx = dx / n; const sy = dy / n; if (free(pos.x + sx, pos.y)) pos.x += sx; else if (Math.abs(sx) > Math.abs(sy) * 0.6) block = true; if (free(pos.x, pos.y + sy)) pos.y += sy; else if (Math.abs(sy) > Math.abs(sx) * 0.6) block = true; } if (block && !touch && performance.now() - hitAt > 450) { touch = true; hitAt = performance.now(); hits += 1; flash = 1; buzz([35, 30, 35]); say.children[1].textContent = `🧱 ${hits}`; } if (!block) touch = false; const c = Math.floor(pos.y) * COLS + Math.floor(pos.x); if (c === M.bonus && !got) { got = true; buzz(HAPTIC.ok); } if (c === M.goal) finish(true); };
      dragOnly(ctx, wrap);
      ctx.on(wrap, 'pointerdown', (e) => { e.preventDefault(); if (over || pid != null) return; pid = e.pointerId; try { wrap.setPointerCapture(pid); } catch { /* */ } lx = e.clientX; ly = e.clientY; if (t0 == null) { t0 = performance.now(); buzz(HAPTIC.start); } });
      ctx.on(wrap, 'pointermove', (e) => { if (e.pointerId !== pid || over) return; const dx = (e.clientX - lx) / cw; const dy = (e.clientY - ly) / cw; lx = e.clientX; ly = e.clientY; step(dx, dy); });
      ['pointerup', 'pointercancel'].forEach((t) => ctx.on(wrap, t, (e) => { if (e.pointerId === pid) { pid = null; touch = false; } }));
      const loop = canvasLoop(ctx, wrap, (c, W, H, t) => {
        cw = Math.min((W - 24) / COLS, (H - 24) / ROWS); ox = (W - cw * COLS) / 2; oy = (H - cw * ROWS) / 2; const el = t0 == null ? 0 : (performance.now() - t0) / 1000; if (!over) say.children[2].textContent = `⏱️ ${Math.max(0, Math.ceil(LIMIT - el))}`; if (el >= LIMIT && !over) finish(false); flash = Math.max(0, flash - 0.05);
        c.fillStyle = `rgb(${18 + flash * 120},14,44)`; c.fillRect(0, 0, W, H); c.save(); c.translate(ox, oy);
        const mid = (i) => [((i % COLS) + 0.5) * cw, (Math.floor(i / COLS) + 0.5) * cw]; c.fillStyle = 'rgba(93,240,165,.22)'; c.fillRect((M.goal % COLS) * cw, Math.floor(M.goal / COLS) * cw, cw, cw);
        c.font = `${cw * 0.5}px "Noto Color Emoji",system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('🏁', ...mid(M.goal)); if (M.bonus != null && !got) { const [bx, by] = mid(M.bonus); c.fillText('🥃', bx, by + Math.sin(t * 4) * 2); }
        c.strokeStyle = '#8fd8ff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); M.walls.forEach((w, i) => { const x = (i % COLS) * cw; const y = Math.floor(i / COLS) * cw; if (w & 1) { c.moveTo(x, y); c.lineTo(x + cw, y); } if (w & 8) { c.moveTo(x, y); c.lineTo(x, y + cw); } if (w & 2) { c.moveTo(x + cw, y); c.lineTo(x + cw, y + cw); } if (w & 4) { c.moveTo(x, y + cw); c.lineTo(x + cw, y + cw); } }); c.stroke();
        c.fillStyle = '#ffd46b'; c.shadowColor = '#ffd46b'; c.shadowBlur = 16; c.beginPath(); c.arc(pos.x * cw, pos.y * cw, cw * R, 0, 7); c.fill(); c.restore();
      });
      async function finish(ok) {
        if (over) return; over = true; const sec = Math.min(LIMIT, (performance.now() - t0) / 1000); score[guide] = (ok ? sec : LIMIT + 20) + hits * 3; info2[guide] = ok ? `${Math.round(sec)} שניות, ${hits === 1 ? 'קיר אחד' : `${hits} קירות`}` : 'לא יצאתם'; buzz(ok ? HAPTIC.ok : HAPTIC.bad); say.children[2].textContent = ok ? '🏁 יצאתם!' : 'נגמר הזמן'; await wait(ctx, 1300);
        const both = ok ? Math.min(4, Math.floor(hits / 3)) : 3; const entries = [...(both ? [0, 1].map((p) => ({ p, sips: both, raw: true, reason: ok ? `${hits} קירות` : 'נשארתם במבוך' })) : []), ...(got ? [{ p: guide, sips: 2, raw: true, reason: `הכוס ש${name(blind)} ${g(blind, 'אסף', 'אספה')} בדרך` }] : [])];
        if (entries.length) await ctx.drink({ title: '🌀 המבוך', winner: null, entries }); if (!ctx.alive) return; loop.stop();
        if (k === 0) between(ctx, [h('div', { class: 'bigword' }, '🔁'), h('h2', null, 'מתחלפים, ומבוך חדש'), h('p', { class: 'muted' }, info2[guide])], 'ממשיכים 🌀', () => run(1)); else run(2);
      }
    }
    function end() { const w = Math.abs(score[0] - score[1]) < 0.5 ? null : score[0] < score[1] ? 0 : 1; ctx.finish({ title: prep(`הכוונה של ${name(0)}: ${info2[0]} · של ${name(1)}: ${info2[1]}`), winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 3, alt: true, reason: g(1 - w, 'המכוון האיטי יותר', 'המכוונת האיטית יותר') }] }); }
    intro(ctx, '🌀', ['אחד מזיז אצבע על המסך בעיניים עצומות. השני רואה את המבוך ולוחש לו: ימינה, קצת למעלה, עצור.', 'כל שלושה קירות: שניכם שותים שלוק. לא יצאתם בזמן? שניכם שותים שלושה.'], 'מתחלפים. מי שכיוון מהר ונקי יותר מנצח (כל קיר מוסיף 3 שניות).', 'למבוך 🌀', () => run(0));
  },
};
