// בונה את js/data/lastline.js: שלבים אקראיים שהמחשב הוכיח שיש להם פתרון, ושבלי קו הטיפה לא נכנסת. node tools/bake-lastline.mjs
import { writeFileSync } from 'fs';
import { simulate, inkOf } from '../js/core/drop.js';
let seed = 7; const R = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; const r = (a, b) => Math.round(a + R() * (b - a));
const out = []; const PER = 16; const N = 500;
const near = (l) => l.w.some(([a, b, c, d]) => [0, 0.5, 1].some((u) => { const x = a + (c - a) * u; const y = b + (d - b) * u; return Math.hypot(x - l.b, y - 9) < 14 || (y > 92 && Math.abs(x - l.g) < 15); }));
for (let lv = 0; lv < 3; lv++) {
  let n = 0;
  while (n < PER) {
    const l = { b: r(12, 88), g: r(16, 84), w: [] };
    for (let i = 0; i < [0, 1, 3][lv] + (lv === 0 && n > 7 ? 1 : 0); i++) { const x = r(12, 88); const y = r(26, 88); l.w.push(R() < 0.5 ? [x, y, x + r(-3, 3), y + r(16, 34)] : [x, y, Math.min(96, x + r(16, 34)), y + r(-5, 5)]); }
    if (Math.abs(l.b - l.g) < 16 && lv === 0 || near(l)) continue;
    if (simulate(l, []) === 'in') continue;
    const ok = [];
    for (let i = 0; i < N; i++) { const p = [[r(4, 96), r(16, 96)], [r(4, 96), r(16, 96)]]; const k = inkOf(p); if (k < 12 || k > 80) continue; if (simulate(l, p) === 'in') ok.push([k, p]); }
    const rate = ok.length / N; const [lo, hi] = [[0.03, 0.2], [0.012, 0.035], [0.006, 0.02]][lv]; if (rate < lo || rate > hi || ok.length < 3) continue;
    ok.sort((a, b) => a[0] - b[0]); const pick = ok[Math.floor(ok.length / 2)]; const ink = Math.max(38, Math.round(pick[0] * [1.45, 1.3, 1.2][lv]));
    n += 1; out.push({ t: `${'abc'[lv]}${n}`, lv, ...l, ink, s: pick[1] });
  }
}
writeFileSync(new URL('../js/data/lastline.js', import.meta.url), `// קו אחרון: נוצר מ־tools/bake-lastline.mjs. b = איפה הטיפה מתחילה, g = מרכז הכוס, w = קירות, ink = אורך הדיו, s = קו שפותר\nexport default [\n${out.map((l) => `  ${JSON.stringify(l).replace(/"(\w+)":/g, '$1: ').replace(/"/g, "'").replace(/,(?=\w+:)/g, ', ')},`).join('\n')}\n];\n`);
console.log(out.length, out.every((l) => simulate(l, l.s) === 'in' && inkOf(l.s) <= l.ink));
