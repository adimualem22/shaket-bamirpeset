// טעינת קובץ המודלים (Quaternius, CC0) ובניית גיאומטריות
import * as T from '../vendor/three.js';

let data = null; // { meta, buf }
let loading = null;

export function loadAssets() {
  if (data) return Promise.resolve(data);
  if (!loading) loading = fetchAll().catch((e) => { loading = null; throw e; });
  return loading;
}

async function fetchAll() {
  const res = await fetch(new URL('../../models/world.dat', import.meta.url));
  if (!res.ok) throw new Error(`models ${res.status}`);
  let buf = await res.arrayBuffer();
  const sig = new Uint8Array(buf, 0, 2);
  if (sig[0] === 0x1f && sig[1] === 0x8b) {
    const st = new Response(buf).body.pipeThrough(new DecompressionStream('gzip'));
    buf = await new Response(st).arrayBuffer();
  }
  const head = new DataView(buf, 0, 8);
  const len = head.getUint32(4, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, len)));
  data = { meta, buf, base: 8 + len };
  return data;
}

// מחלץ חלק לגיאומטריה גולמית במערכים רגילים
const rawCache = new Map();
export function raw(part) {
  if (rawCache.has(part)) return rawCache.get(part);
  const { buf, base } = data;
  const P = new Int16Array(buf, base + part.p, part.n * 3);
  const N = new Int8Array(buf, base + part.nr, part.n * 4);
  const I = part.n > 65535 ? new Uint32Array(buf, base + part.i, part.k) : new Uint16Array(buf, base + part.i, part.k);
  const pos = new Float32Array(part.n * 3);
  const nor = new Float32Array(part.n * 3);
  const slot = new Uint8Array(part.n);
  const q = part.h / 32767;
  for (let i = 0; i < part.n; i++) {
    for (let k = 0; k < 3; k++) {
      pos[i * 3 + k] = P[i * 3 + k] * q + part.c[k];
      nor[i * 3 + k] = N[i * 4 + k] / 127;
    }
    slot[i] = N[i * 4 + 3];
  }
  const out = { n: part.n, pos, nor, slot, idx: I, slots: part.s };
  if (part.j != null) {
    out.ji = new Uint8Array(buf, base + part.j, part.n * 4);
    out.jw = new Uint8Array(buf, base + part.w, part.n * 4);
  }
  rawCache.set(part, out);
  return out;
}

export const meta = () => data.meta;

// צובר חלקים סטטיים לגיאומטריה אחת, עם צבע וזוהר לכל קודקוד
export class Merger {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.glow = []; this.idx = []; this.n = 0; }

  // colors: (slotName, defaultHex, y01) => {c: Color, g: number}
  prop(name, m4, colorOf) {
    const r = raw(data.meta.props[name]);
    const nm = new T.Matrix4().copy(m4).invert().transpose();
    const v = new T.Vector3();
    const sl = r.slots.map(([sn, hex]) => {
      const out = colorOf ? colorOf(sn, hex) : null;
      return out || { c: new T.Color(hex), g: 0 };
    });
    let y0 = Infinity;
    let y1 = -Infinity;
    for (let i = 0; i < r.n; i++) { const y = r.pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (let i = 0; i < r.n; i++) {
      v.fromArray(r.pos, i * 3);
      const ao = 0.62 + 0.38 * Math.min(1, (v.y - y0) / Math.max(0.35, (y1 - y0) * 0.5));
      v.applyMatrix4(m4);
      this.pos.push(v.x, v.y, v.z);
      v.fromArray(r.nor, i * 3).transformDirection(nm);
      this.nor.push(v.x, v.y, v.z);
      const s = sl[r.slot[i]];
      const k = s.g ? 1 : ao;
      this.col.push(s.c.r * k, s.c.g * k, s.c.b * k);
      this.glow.push(s.g || 0);
    }
    for (let i = 0; i < r.idx.length; i++) this.idx.push(r.idx[i] + this.n);
    this.n += r.n;
    return this;
  }

  // גיאומטריה של three (לא ממוזגת עדיין)
  geo(g, m4, color, glow = 0) {
    const p = g.attributes.position;
    const nn = g.attributes.normal;
    const nm = new T.Matrix4().copy(m4).invert().transpose();
    const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m4);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nn, i).transformDirection(nm);
      this.nor.push(v.x, v.y, v.z);
      this.col.push(color.r, color.g, color.b);
      this.glow.push(glow);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(g.index.getX(i) + this.n);
    else for (let i = 0; i < p.count; i++) this.idx.push(i + this.n);
    this.n += p.count;
    return this;
  }

  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.setAttribute('glow', new T.Float32BufferAttribute(this.glow, 1));
    g.setIndex(this.n > 65535 ? new T.BufferAttribute(new Uint32Array(this.idx), 1) : new T.BufferAttribute(new Uint16Array(this.idx), 1));
    g.computeBoundingSphere();
    return g;
  }
}

// חומר עם צבעי קודקוד וזוהר (חלונות מוארים, נורות)
export function glowMaterial(opts = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, ...opts });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float glow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = glow;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;');
  };
  return m;
}
