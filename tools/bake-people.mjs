// אופה את הגבר והאישה, השיער והבגדים מתוך נכסי MakeHuman (CC0) של https://github.com/ffunch/vrm-avatar-maker
// node tools/bake-people.mjs <checkout of vrm-avatar-maker> <out dir>    (three חייב להיות זמין ב-node_modules)
import fs from 'node:fs'; import zlib from 'node:zlib'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const SRC = path.resolve(process.argv[2]); const OUT = path.resolve(process.argv[3]); const A = SRC + '/web/assets/';
globalThis.fetch = async (u) => { const b = fs.readFileSync(u); return new Response(b, { status: 200 }); };
const core = await import(pathToFileURL(SRC + '/web/lib/avatar-core.js')); const ex = await import(pathToFileURL(SRC + '/web/lib/vrm-export.js'));
const { PICK, BODY } = JSON.parse(fs.readFileSync(new URL('./people.json', import.meta.url)));
fs.mkdirSync(OUT, { recursive: true });
const base = await core.loadBase(A); await base.loadMore();

class Pack { constructor() { this.parts = []; this.n = 0; this.head = {}; }
  add(k, ta) { const b = Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength); this.head[k] = [this.n, ta.length, ta.constructor.name]; const pad = -b.length & 3; this.parts.push(b, Buffer.alloc(pad)); this.n += b.length + pad; }
  write(f, extra) { const j = Buffer.from(JSON.stringify({ ...extra, L: this.head })); const pad = -j.length & 3; const h = Buffer.alloc(4); h.writeUInt32LE(j.length + pad); const all = zlib.gzipSync(Buffer.concat([h, j, Buffer.alloc(pad, 32), ...this.parts]), { level: 9 }); fs.writeFileSync(`${OUT}/${f}.dat`, all); return all.length; } }

// גיאומטריה מכווצת: pos של קודקודי מקור (מטרים), source = קודקוד רינדור -> מקור
function geo(P, pos, source, uv, idx, joints, weights, shapes, comp) {
  const nor = ex.smoothNormals(pos, source, idx); const n = source.length; let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const v = pos[source[i] * 3 + k]; mn[k] = Math.min(mn[k], v); mx[k] = Math.max(mx[k], v); }
  const c = mn.map((v, k) => (v + mx[k]) / 2), h = Math.max(...mx.map((v, k) => v - c[k])); let um = [1e9, 1e9], uM = [-1e9, -1e9]; for (let i = 0; i < uv.length; i++) { um[i & 1] = Math.min(um[i & 1], uv[i]); uM[i & 1] = Math.max(uM[i & 1], uv[i]); }
  const p = new Int16Array(n * 3), N = new Int8Array(n * 3), U = new Uint16Array(n * 2), J = new Uint8Array(n * 4), W = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const s = source[i]; for (let k = 0; k < 3; k++) { p[i * 3 + k] = Math.round((pos[s * 3 + k] - c[k]) / h * 32767); N[i * 3 + k] = Math.round(nor[s * 3 + k] * 127); } for (let k = 0; k < 2; k++) U[i * 2 + k] = Math.round((uv[i * 2 + k] - um[k]) / (uM[k] - um[k] || 1) * 65535);
    const w = [0, 1, 2, 3].map((k) => Math.round(weights[s * 4 + k] * 255)); w[w.indexOf(Math.max(...w))] += 255 - w.reduce((a, b) => a + b, 0); for (let k = 0; k < 4; k++) { J[i * 4 + k] = joints[s * 4 + k]; W[i * 4 + k] = w[k]; } }
  P.add('p', p); P.add('n', N); P.add('u', U); P.add('j', J); P.add('w', W); P.add('i', n > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)); if (comp) P.add('c', comp);
  const sh = {}; for (const [name, d] of Object.entries(shapes || {})) { const I = [], D = []; for (let i = 0; i < n; i++) { const s = source[i] * 3; const m = Math.hypot(d[s], d[s + 1], d[s + 2]); if (m > 0.00008) { I.push(i); for (let k = 0; k < 3; k++) D.push(Math.round(d[s + k] * 1e5)); } } if (I.length) { P.add('mi_' + name, new Uint16Array(I)); P.add('md_' + name, new Int16Array(D)); sh[name] = 1; } }
  return { q: { c, h, um, us: [uM[0] - um[0], uM[1] - um[1]] }, sh: Object.keys(sh), y0: mn[1], y1: mx[1] };
}
const combine = (shapes, list) => { const o = new Float32Array(base.N * 3); for (const [n, w] of list) { const d = shapes[n]; if (d) for (let i = 0; i < o.length; i++) o[i] += d[i] * w; } return o; };
const SH = { smile: [['mouthSmileLeft', .9], ['mouthSmileRight', .9], ['browInnerUp', .12], ['mouthDimpleLeft', .3], ['mouthDimpleRight', .3], ['cheekSquintLeft', .45], ['cheekSquintRight', .45], ['eyeSquintLeft', .18], ['eyeSquintRight', .18]], blink: base.expressions.blink, sad: [['mouthFrownLeft', .8], ['mouthFrownRight', .8], ['browInnerUp', .9]], open: [['jawOpen', .45], ['browInnerUp', .4], ['browOuterUpLeft', .5], ['browOuterUpRight', .5]] };

// רכיבי קשירות: מפריד חולצה ממכנסיים באותו פריט, כדי שיהיה אפשר לצבוע כל אחד לחוד
function components(item, pos) { const n = item.info.vertexCount; const par = Int32Array.from({ length: n }, (_, i) => i); const f = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; const { source, indices } = item; const key = new Map(); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((a) => Math.round(pos[i * 3 + a] * 4000)).join(); if (key.has(k)) par[f(i)] = f(key.get(k)); else key.set(k, i); } for (let i = 0; i < indices.length; i += 3) { const a = f(source[indices[i]]); par[f(source[indices[i + 1]])] = a; par[f(source[indices[i + 2]])] = a; }
  const C = new Map(); for (let i = 0; i < n; i++) { const r = f(i); const c = C.get(r) || C.set(r, { n: 0, y: 0, lo: 9, hi: -9, r }).get(r); c.n++; const y = pos[i * 3 + 1]; c.y += y; c.lo = Math.min(c.lo, y); c.hi = Math.max(c.hi, y); } return { list: [...C.values()].map((c) => ({ ...c, y: c.y / c.n })).sort((a, b) => b.n - a.n), of: (i) => f(i) }; }

// פנים רגועות וידידותיות כבר במנוחה: גבות לא מכווצות וחיוך קל
const SOFT = { m: [['browInnerUp', .3], ['browOuterUpLeft', .15], ['browOuterUpRight', .15], ['mouthSmileLeft', .22], ['mouthSmileRight', .22]], f: [['browInnerUp', .16], ['browOuterUpLeft', .12], ['browOuterUpRight', .12], ['mouthSmileLeft', .2], ['mouthSmileRight', .2]] };
const index = {}; let total = 0;
for (const sex of ['m', 'f']) {
  const B = BODY[sex]; const dm = core.morphBody(base, B.body, undefined, B.face); { const soft = combine(base.faceShapes, SOFT[sex]); for (let i = 0; i < dm.length && i < soft.length; i++) dm[i] += soft[i] * base.unitsPerMeter; } const { heads, tails } = ex.fitRig(base.rig, dm); const mats = ex.tPose(base.rig, heads, tails);
  let lo = 1e9; for (const s of base.body.source) lo = Math.min(lo, dm[s * 3 + 1]); const m = (v) => v / base.unitsPerMeter; const toM = (a) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i += 3) { o[i] = m(a[i]); o[i + 1] = m(a[i + 1] - lo); o[i + 2] = m(a[i + 2]); } return o; };
  const pos = toM(dm); const T3 = await import(pathToFileURL('/tmp/mh/node_modules/three/build/three.module.js')).catch(() => import('three'));
  const bones = base.rig.bones.map((b, i) => { const q = new T3.Quaternion().setFromRotationMatrix(mats[i]); return { n: b.name, p: b.parent, h: [m(heads[i].x), m(heads[i].y - lo), m(heads[i].z)].map((x) => +x.toFixed(5)), q: q.toArray().map((x) => +x.toFixed(5)) }; });
  const shapes = {}; for (const [k, l] of Object.entries(SH)) shapes[k] = combine(base.faceShapes, l);
  // נקודות על הפנים לצביעת סומק: UV של הלחיים והאף
  const hy = bones.find((b) => b.n === 'eye_l').h; const uvAt = (x, y) => { let best = 9, r = null; base.body.source.forEach((s, i) => { const z = pos[s * 3 + 2]; if (z < hy[2]) return; const d = Math.hypot(pos[s * 3] - x, pos[s * 3 + 1] - y); if (d < best) { best = d; r = [base.body.uv[i * 2], base.body.uv[i * 2 + 1]]; } }); return r; };
  const face = { cheekL: uvAt(hy[0] + .012, hy[1] - .038), cheekR: uvAt(-hy[0] - .012, hy[1] - .038), nose: uvAt(0, hy[1] - .036), eye: hy };
  // ראש (עם הבעות) וגוף בנפרד
  const { source, uv, indices } = base.body; const headB = base.rig.bones.findIndex((b) => b.name === 'head'); const isHead = (s) => { let w = 0; for (let k = 0; k < 4; k++) if (base.joints[s * 4 + k] === headB) w += base.weights[s * 4 + k]; if (w > .5) return true; for (const d of Object.values(shapes)) if (Math.abs(d[s * 3]) + Math.abs(d[s * 3 + 1]) + Math.abs(d[s * 3 + 2]) > .0001) return true; return false; };
  const part = (want) => { const map = new Map(); const src = [], u = [], idx = []; for (let i = 0; i < indices.length; i += 3) { const t = [indices[i], indices[i + 1], indices[i + 2]]; const hd = t.some((v) => isHead(source[v])); if (hd !== want) continue; for (const v of t) { let k = map.get(v); if (k == null) { k = src.length; map.set(v, k); src.push(source[v]); u.push(uv[v * 2], uv[v * 2 + 1]); } idx.push(k); } } return { src: new Uint32Array(src), u: new Float32Array(u), idx }; };
  // נורמלים אחידים בתפר: מחושבים על כל הגוף
  const full = ex.smoothNormals(pos, source, indices); const sn = ex.smoothNormals; const files = {};
  const srcMap = {}; for (const [nm, want] of [['head', true], ['body', false]]) { const g = part(want); const P = new Pack(); const info = geo(P, pos, g.src, g.u, g.idx, base.joints, base.weights, want ? shapes : null); const N = new Int8Array(g.src.length * 3); g.src.forEach((s, i) => { for (let k = 0; k < 3; k++) N[i * 3 + k] = Math.round(full[s * 3 + k] * 127); }); const [o] = P.head.n; /* מחליפים נורמלים */ let at = 0; for (let b = 0; b < P.parts.length; b++) { if (at === o) { P.parts[b] = Buffer.from(N.buffer); break; } at += P.parts[b].length; } srcMap[nm] = g.src; total += P.write(`${nm}_${sex}`, info); files[nm] = g.idx.length / 3; }
  console.log(sex, 'height', Math.max(...pos.filter((_, i) => i % 3 === 1)).toFixed(3), files);
  index[sex] = { bones, face, items: {} };
  for (const id of [...PICK.always, ...new Set(PICK[sex])]) {
    const it = await core.loadItem(base, id); const fit = toM(core.fitItem(it, dm)); const cls = it.info.kind; const sh = /brow|lash|beard|teeth|moust/.test(id + cls) ? Object.fromEntries(Object.keys(SH).map((k) => [k, ex.itemDeltas(shapes[k], it.refs, it.weights)])) : null;
    let comp = null; let cs = ''; if (/outfit|top|bottom/.test(cls)) { const C = components(it, fit); const hip = bones.find((b) => b.n === 'pelvis').h[1]; const up = C.list.filter((c) => c.y > hip); const mainUp = up[0]; comp = new Uint8Array(it.source.length); it.source.forEach((s, i) => { const r = C.of(s); const c = C.list.find((q) => q.r === r); comp[i] = c.y > hip ? (mainUp && c.n >= mainUp.n * .3 && c.hi - c.lo > .15 ? 1 : 2) : 0; }); cs = C.list.slice(0, 5).map((c) => `${c.n}@${c.lo.toFixed(2)}-${c.hi.toFixed(2)}`).join(' '); }
    const P = new Pack(); const info = geo(P, fit, it.source, it.uv, it.indices, it.skin.joints, it.skin.weights, sh, comp);
    if (it.hides.length) { const H = new Uint8Array(base.N); for (const v of it.hides) H[v] = 1; for (const nm of ['head', 'body']) { const bits = new Uint8Array(Math.ceil(srcMap[nm].length / 8)); srcMap[nm].forEach((s, i) => { if (H[s]) bits[i >> 3] |= 1 << (i & 7); }); P.add('h_' + nm, bits); } }
    const sz = P.write(`${id}_${sex}`, info); total += sz; index[sex].items[id] = { k: cls, t: it.info.texture, cut: it.info.cutout ? 1 : 0, y0: +info.y0.toFixed(4) }; if (cs) console.log('  ', id, (sz / 1024 | 0) + 'K', cs);
  }
}
fs.writeFileSync(OUT + '/raw-index.json', JSON.stringify(index)); console.log('total KB', total / 1024 | 0);
