// קבצי הדמויות (MakeHuman, CC0): טעינה לפי צורך, ושחרור זיכרון של פריטים שכבר לא לובשים
import * as T from '../vendor/three.js';

const URL0 = new URL('../../models/p/', import.meta.url);
export let index = null;
const parts = new Map(); // שם -> {g, h, hide, p}
const texs = new Map(); // קובץ -> texture
const wait = new Map();
const once = (k, fn) => { if (!wait.has(k)) wait.set(k, fn().finally(() => wait.delete(k))); return wait.get(k); };
async function get(f) { const r = await fetch(new URL(f, URL0)); if (!r.ok) throw new Error(`${f} ${r.status}`); return r; }

export async function loadIndex() { if (!index) index = await once('index', async () => (await get('index.json')).json()); return index; }

const ARR = { Int16Array, Int8Array, Uint16Array, Uint8Array, Uint32Array };
async function unpack(f) {
  let buf = await (await get(f)).arrayBuffer();
  const s = new Uint8Array(buf, 0, 2);
  if (s[0] === 0x1f && s[1] === 0x8b) buf = await new Response(new Response(buf).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(buf).getUint32(0, true); const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const a = {}; for (const [k, [o, c, t]] of Object.entries(h.L)) a[k] = new ARR[t](buf, 4 + n + o, c);
  return { h, a };
}
export function part(name) { return parts.get(name); }
export async function loadPart(name) {
  if (parts.has(name)) return parts.get(name);
  return once(name, async () => {
    const { h, a } = await unpack(`${name}.dat`); const n = a.p.length / 3; const g = new T.BufferGeometry(); const { c, h: k, um, us } = h.q;
    const pos = new Float32Array(n * 3); const uv = new Float32Array(n * 2); const comp = new Float32Array(n).fill(1);
    for (let i = 0; i < n * 3; i++) pos[i] = (a.p[i] / 32767) * k + c[i % 3];
    for (let i = 0; i < n * 2; i++) uv[i] = (a.u[i] / 65535) * us[i % 2] + um[i % 2];
    if (a.c) comp.set(a.c);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(a.n).map((v) => v / 127), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('comp', new T.BufferAttribute(comp, 1));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(a.j), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(a.w).map((v) => v / 255), 4));
    g.setIndex(new T.BufferAttribute(a.i, 1));
    if (h.sh.length) { g.morphTargetsRelative = true; g.morphAttributes.position = SHAPES.map((s) => { const d = new Float32Array(n * 3); const I = a[`mi_${s}`]; const D = a[`md_${s}`]; if (I) for (let i = 0; i < I.length; i++) for (let q = 0; q < 3; q++) d[I[i] * 3 + q] = D[i * 3 + q] * 1e-5; return new T.BufferAttribute(d, 3); }); }
    const o = { g, y1: h.y1, idx: a.i, hide: { head: a.h_head, body: a.h_body } }; parts.set(name, o); return o;
  });
}
export const SHAPES = ['smile', 'blink', 'sad', 'open'];

async function image(f) { const img = new Image(); img.src = new URL(f, URL0).href; await img.decode(); return img; }
const imgs = new Map();
export async function loadImage(f) { if (!imgs.has(f)) imgs.set(f, await once(`i:${f}`, () => image(f))); return imgs.get(f); }
export const img = (f) => imgs.get(f);
export function tex(f) { return texs.get(f); }
export async function loadTex(f) {
  if (texs.has(f)) return texs.get(f);
  return once(`t:${f}`, async () => { const t = new T.CanvasTexture(await image(f)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; texs.set(f, t); return t; });
}
// נשארים בזיכרון רק מה שלובשים עכשיו ועוד קצת אחורה
export function trim(usedParts, usedTexs, keep = 14) {
  const cut = (map, used, free) => { let extra = [...map.keys()].filter((k) => !used.has(k)); extra = extra.slice(0, Math.max(0, extra.length - keep)); extra.forEach((k) => { free(map.get(k)); map.delete(k); }); };
  cut(parts, usedParts, (o) => o.g.dispose()); cut(texs, usedTexs, (t) => t.dispose());
}
