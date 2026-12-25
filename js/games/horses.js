// 🐎 מרוץ סוסים: מהמרים בשלוקים, והמפסיד שותה את ההימור של שניכם
import { h, clear, buzz, HAPTIC, btn, seg } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, canvasLoop, shuffle, wait } from './kit.js';

const NAMES = ['הנגאובר', 'שלוק אחרון', 'סוסה פראית', 'רק עוד אחד', "צ'ייסר כפול", 'השכן מלמטה', 'חצי כוח', 'גמל במסווה', 'אהבה ראשונה', 'קוביית קרח', 'לילה לבן', 'בלי ידיים', 'מלך המרפסת', 'טעות שלי'];
const COLORS = ['#ff5c93', '#ffb547', '#5df0a5', '#55c8ff'];
const SEC = 13;

// התקדמות סוס בזמן u (0..1). בסוף כולם לפי הדירוג, ובאמצע מתחלפים
export function progress(u, rank, wob) {
  const env = Math.sin(Math.PI * Math.min(1, u)) ** 0.8;
  const w = wob[0] * Math.sin(u * 9 + wob[1]) + wob[2] * Math.sin(u * 17 + wob[3]);
  return Math.max(0, u * (1 - rank * 0.045) + w * env * 0.075);
}
export function raceResult(rank, bets) {
  const w = rank[bets[0].horse] < rank[bets[1].horse] ? 0 : 1;
  const l = 1 - w;
  const last = rank[bets[l].horse] === 3;
  return { w, l, last, sips: bets[0].sips + bets[1].sips + (last ? 1 : 0) };
}

export default {
  id: 'horses',
  emoji: '🐎',
  title: 'מרוץ סוסים',
  desc: 'מהמרים בשלוקים על סוס. המפסיד שותה את ההימור של שניכם',
  start(ctx) {
    const root = ctx.root;
    const pts = [0, 0];
    let first = ctx.starter();

    function betting() {
      const names = shuffle(NAMES).slice(0, 4);
      const bets = [{ horse: null, sips: 2 }, { horse: null, sips: 2 }];
      const pickFor = (p) => {
        clear(root);
        const other = bets[1 - p].horse;
        const go = btn('על איזה סוס?', () => { if (bets[p].horse == null) return; buzz(HAPTIC.ok); if (bets[1 - p].horse == null) pickFor(1 - p); else race(names, bets); }, 'primary huge block');
        go.disabled = true;
        const rows = names.map((n, i) => h('button', { type: 'button', class: 'horse-row', disabled: other === i, style: { '--hc': COLORS[i] } }, h('span', { class: 'hr-n', style: { background: COLORS[i] } }, String(i + 1)), h('b', null, n), h('span', { class: 'small muted' }, other === i ? 'תפוס' : '')));
        rows.forEach((r, i) => { r.addEventListener('click', () => { bets[p].horse = i; rows.forEach((x) => x.classList.remove('on')); r.classList.add('on'); go.disabled = false; go.textContent = bets[1 - p].horse == null ? `על ${names[i]}! עכשיו ${name(1 - p)}` : `על ${names[i]}! לזירה 🏁`; buzz(HAPTIC.tap); }); });
        root.append(scoreLine(pts), h('div', { class: 'card stack' }, h('h2', { class: 'center' }, h('span', { class: `who${p}` }, name(p)), g(p, ', על מי אתה מהמר?', ', על מי את מהמרת?')), rows, h('div', { class: 'small muted center' }, 'כמה שלוקים בקופה?'), seg([[1, '1'], [2, '2'], [3, '3']], bets[p].sips, (v) => { bets[p].sips = v; })), go);
      };
      pickFor(first);
    }

    async function race(names, bets) {
      const order = shuffle([0, 1, 2, 3]);
      const rank = [];
      order.forEach((hs, i) => { rank[hs] = i; });
      const wob = order.map(() => [0.6 + Math.random() * 0.7, Math.random() * 6, 0.3 + Math.random() * 0.5, Math.random() * 6]);
      ctx.dbg = { rank, bets };
      clear(root);
      const status = h('h2', { class: 'center' }, 'היכון...');
      const wrap = h('div', { class: 'canvas-wrap race' });
      root.append(h('div', { class: 'kit-score' }, [0, 1].map((p) => h('span', { class: `who${p}` }, `${name(p)}: ${names[bets[p].horse]}`))), status, wrap);
      let t0 = null;
      let lead = -1;
      let over = false;
      const dust = [];
      let resolve;
      const done = new Promise((r) => { resolve = r; });
      const loop = canvasLoop(ctx, wrap, (c, W, H, t) => {
        if (t0 == null) t0 = t + 1.1;
        const u = Math.max(0, Math.min(1, (t - t0) / SEC));
        const pos = [0, 1, 2, 3].map((i) => progress(u, rank[i], wob[i]));
        paintTrack(c, W, H, t, u, pos, names, bets, dust);
        if (u > 0 && u < 1) {
          const now = pos.indexOf(Math.max(...pos));
          if (now !== lead && u > 0.05) { if (lead >= 0) buzz(14); lead = now; status.textContent = `${names[now]} בראש`; }
        }
        if (u >= 1 && !over) { over = true; status.textContent = `🏁 ${names[order[0]]} במקום הראשון!`; buzz(HAPTIC.timerEnd); resolve(); }
      });
      await done;
      await wait(ctx, 1500);
      loop.stop();
      const r = raceResult(rank, bets);
      pts[r.w] += 1;
      await ctx.drink({ title: `🏁 ${names[bets[r.w].horse]} לפני ${names[bets[r.l].horse]}`, winner: r.w, entries: [{ p: r.l, sips: r.sips, alt: true, reason: r.last ? 'כל הקופה, ועוד אחד על המקום האחרון' : 'כל הקופה' }] });
      if (!ctx.alive) return;
      first = r.l;
      if (pts[r.w] === 2) ctx.finish({ title: `מרוץ סוסים · ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`, winner: r.w, entries: [{ p: r.l, sips: 2, alt: true, reason: 'הפסד במשחק' }] }); else betting();
    }

    intro(ctx, '🐎', ['ארבעה סוסים. כל אחד בוחר סוס ומהמר 1 עד 3 שלוקים.', 'מי שהסוס שלו מסיים לפני השני מנצח. המפסיד שותה את ההימור של שניכם.'], 'ראשון לשני ניצחונות. המפסיד בוחר ראשון במרוץ הבא.', 'להמר 🐎', betting);
  },
};

function paintTrack(c, W, H, t, u, pos, names, bets, dust) {
  const lane = H / 4; const x0 = W - 34; const x1 = 46; const cam = u * 900;
  for (let i = 0; i < 4; i++) {
    const y = i * lane; c.fillStyle = i % 2 ? '#3a2a22' : '#45332a'; c.fillRect(0, y, W, lane);
    c.fillStyle = 'rgba(255,220,170,.08)'; for (let k = 0; k < 14; k++) { const x = (k * 61 + i * 23 + cam) % (W + 30) - 15; c.fillRect(x, y + lane * (0.2 + ((k * 37) % 60) / 100), 12, 2); }
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, y - 1, W, 2);
    c.globalAlpha = 0.6; c.fillStyle = COLORS[i]; c.font = '800 13px Rubik,system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText(`${i + 1}. ${names[i]}`, W - 10, y + 7); c.globalAlpha = 1;
  }
  for (let y = 0; y < H; y += 10) for (let k = 0; k < 2; k++) { c.fillStyle = (y / 10 + k) % 2 ? '#fff' : '#16121f'; c.fillRect(x1 - 26 + k * 9, y, 9, 10); }
  const top = Math.max(...pos);
  pos.forEach((p, i) => {
    const run = u > 0 && u < 1; const x = x0 + (x1 - x0) * p; const y = i * lane + lane * 0.66; const bob = run ? Math.abs(Math.sin(t * 11 + i * 1.7)) * 8 : 0; const tilt = run ? Math.sin(t * 11 + i * 1.7) * 0.09 : 0;
    if (run && Math.random() < 0.5) dust.push({ x: x + 22, y: y + 14, a: 0.5, r: 3 + Math.random() * 4 });
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x, y + 17, 24, 5, 0, 0, 7); c.fill();
    c.save(); c.translate(x, y - bob); c.rotate(tilt);
    if (p === top && run) { c.shadowColor = COLORS[i]; c.shadowBlur = 22; }
    c.font = `${Math.min(46, lane * 0.52)}px "Noto Color Emoji",system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('🏇', 0, 0); c.shadowBlur = 0; c.restore();
    const who = bets.findIndex((b) => b.horse === i); c.fillStyle = COLORS[i]; c.beginPath(); c.arc(x + 4, y - 32 - bob * 0.5, 10, 0, 7); c.fill(); c.fillStyle = '#16121f'; c.font = '900 13px Rubik,system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), x + 4, y - 31 - bob * 0.5);
    if (who >= 0) { c.strokeStyle = css2(who); c.lineWidth = 3; c.beginPath(); c.arc(x + 4, y - 32 - bob * 0.5, 13.5, 0, 7); c.stroke(); }
  });
  for (let k = dust.length - 1; k >= 0; k--) { const d = dust[k]; d.x += 1.6; d.y -= 0.3; d.a -= 0.018; d.r += 0.15; if (d.a <= 0) { dust.splice(k, 1); continue; } c.fillStyle = `rgba(214,180,140,${d.a})`; c.beginPath(); c.arc(d.x, d.y, d.r, 0, 7); c.fill(); }
}
let cc = null;
function css2(p) { if (!cc) { const s = getComputedStyle(document.body); cc = [s.getPropertyValue('--p0').trim() || '#6cf', s.getPropertyValue('--p1').trim() || '#f8a']; } return cc[p]; }
