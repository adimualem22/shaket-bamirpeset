// הפיזיקה של "קו אחרון". שדה 100×130, כוח משיכה, קווים וקירות. הכול בקבועי זמן קבועים, כך שאותו קו נותן תמיד אותה תוצאה
export const FW = 100; export const FH = 130; export const DR = 2.4; const G = 95; const DT = 1 / 240;
export const CUP = { top: 108, bot: 126, in: 8.5, base: 6.5 };
export function cupSegs(x) { const c = CUP; return [[x - c.in, c.top, x - c.base, c.bot], [x - c.base, c.bot, x + c.base, c.bot], [x + c.base, c.bot, x + c.in, c.top]]; }
export const toSegs = (pts) => pts.slice(1).map((p, i) => [pts[i][0], pts[i][1], p[0], p[1]]);
export const inkOf = (pts) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
// הקיר השמאלי והימני של השדה פתוחים: טיפה שיוצאת אבודה
export function makeDrop(level, pts) {
  const segs = [...level.w, ...cupSegs(level.g), ...toSegs(pts)];
  const d = { x: level.b, y: 9, vx: 0, vy: 0, t: 0, still: 0, end: null };
  d.step = () => {
    if (d.end) return d.end;
    d.vy += G * DT; d.x += d.vx * DT; d.y += d.vy * DT; d.t += DT;
    for (const [x1, y1, x2, y2] of segs) {
      const ex = x2 - x1; const ey = y2 - y1; const L = ex * ex + ey * ey; if (!L) continue;
      const u = Math.max(0, Math.min(1, ((d.x - x1) * ex + (d.y - y1) * ey) / L)); const nx = d.x - (x1 + ex * u); const ny = d.y - (y1 + ey * u); const q = Math.hypot(nx, ny);
      if (q >= DR || q === 0) continue;
      const ux = nx / q; const uy = ny / q; d.x += ux * (DR - q); d.y += uy * (DR - q); const v = d.vx * ux + d.vy * uy; if (v < 0) { d.vx -= 1.18 * v * ux; d.vy -= 1.18 * v * uy; }
    }
    const v = Math.hypot(d.vx, d.vy); if (v > 150) { d.vx *= 150 / v; d.vy *= 150 / v; } d.still = v < 2.5 ? d.still + DT : 0;
    if (Math.abs(d.x - level.g) < CUP.in - 1 && d.y > CUP.top + 6 && d.y < CUP.bot) d.end = 'in';
    else if (d.x < -4 || d.x > FW + 4 || d.y > FH + 4) d.end = 'out'; else if (d.still > 0.6 || d.t > 9) d.end = 'stuck';
    return d.end;
  };
  return d;
}
export function simulate(level, pts) { const d = makeDrop(level, pts); while (!d.step()); return d.end; }
