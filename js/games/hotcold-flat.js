// גיבוי ל"חם־קר" כשאין תלת־ממד: צללית פשוטה עם אותן קואורדינטות גוף (מטרים, y למעלה)
import { h } from '../core/ui.js';

const PARTS = [ // x0, y0, x1, y1
  [-0.12, 1.55, 0.12, 1.86], [-0.06, 1.44, 0.06, 1.56], [-0.21, 0.92, 0.21, 1.46], [-0.33, 0.78, -0.2, 1.44], [0.2, 0.78, 0.33, 1.44], [-0.2, 0, -0.02, 0.94], [0.02, 0, 0.2, 0.94],
];
const TOP = 1.95; const SPAN = 2.05;
export const zoneOf = (x, y, sex) => (y > 1.42 && y < 1.55 && Math.abs(x) < 0.13 ? 'neck' : (Math.abs(x) < 0.15 && y > 0.76 && y < 0.98) || (sex === 'f' && Math.abs(x) < 0.19 && y > 1.18 && y < 1.4) ? 'private' : null);
let sexNow = 'm';
export function flatFigure(sex) {
  sexNow = sex;
  const el = h('div', { class: 'hc-flat' });
  el.innerHTML = `<svg viewBox="-0.6 0 1.2 ${SPAN}" preserveAspectRatio="xMidYMid meet">${PARTS.map(([a, b, c, d], i) => `<rect x="${a}" y="${TOP - d}" width="${c - a}" height="${d - b}" rx="${i ? 0.06 : 0.12}" fill="${i < 2 ? '#e9b48d' : i > 4 ? '#2c3a78' : sex === 'f' ? '#e52a4b' : '#2f8fe6'}"/>`).join('')}</svg>`;
  return el;
}
const scale = (w, hh) => Math.min(w / 1.2, hh / SPAN);
export function flatPoint(pt, w, hh) { const s = scale(w, hh); return { x: w / 2 + pt.x * s, y: hh / 2 + (TOP - pt.y - SPAN / 2) * s }; }
export function flatHit(px, py, w, hh) {
  const s = scale(w, hh); const x = (px - w / 2) / s; const y = TOP - SPAN / 2 - (py - hh / 2) / s;
  return PARTS.some(([a, b, c, d]) => x >= a - 0.02 && x <= c + 0.02 && y >= b && y <= d) ? { x, y, zone: zoneOf(x, y, sexNow) } : null;
}
