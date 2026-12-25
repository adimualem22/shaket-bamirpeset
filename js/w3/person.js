// דמות תלת־ממדית: הרכבה מחלקים (שיער, למעלה, למטה), צבעים, אביזרים והנפשת שלד
import * as T from '../vendor/three.js';
import { raw, meta } from './assets.js';

import { SKINS, HAIR_COLORS, TOPS, BOTTOMS, DRESS, normLook } from '../data/looks.js';

const C = (hex) => new T.Color(hex);
const mix = (a, b, k) => a.clone().lerp(b, k);
const WHITE = C('#f4efe6');
const DARK = C('#1b1a22');
const GOLD = C('#e9b446');

function slotColor(kind, id, slot, hex, av, pal) {
  const foot = slot.startsWith('F_');
  const s = foot ? slot.slice(2) : slot;
  if (s === 'Skin') return pal.skin;
  if (s === 'Skin_Darker') return mix(pal.skin, DARK, 0.18);
  if (kind === 'hair') {
    if (s === 'Eye' || (s === 'Brown' && pal.sex === 'f')) return C('#1a1214');
    if (s === 'Eyebrows' || (s === 'Hair_Brown' && pal.sex === 'f' && id !== 'sleek')) return mix(pal.hair, DARK, 0.45);
    if (id === 'cowboy') return s === 'Red' ? pal.top : C('#8a5a34');
    if (id === 'witch' && s === 'Purple') return mix(pal.top, DARK, 0.35);
    if (s === 'Gold' || s === 'Earrings') return GOLD;
    if (s === 'Black') return mix(pal.hair, DARK, 0.5);
    if (s === 'Blue') return mix(pal.hair, WHITE, 0.25);
    if (s === 'Red_Dark') return mix(pal.hair, DARK, 0.3);
    return pal.hair;
  }
  if (s === 'White') return WHITE;
  if (s === 'Gold') return GOLD;
  if (foot) {
    if (kind === 'legs' && id === 'dress') return mix(pal.top, DARK, 0.25);
    if (s === 'Black' || s === 'Grey') return s === 'Grey' ? C('#3a3944') : C('#221f2a');
    return pal.shoe;
  }
  if (kind === 'top') {
    if (id === 'crop') return s === 'Black' ? DARK : pal.top;
    if (id === 'vest') return s === 'Black' ? pal.top : WHITE;
    if (id === 'suit') return s === 'Tie' ? C('#c22744') : pal.top;
    if (id === 'shirt') return s === 'Green' ? pal.top : mix(pal.top, WHITE, 0.3);
    if (id === 'tank' && s === 'Swat') return mix(pal.top, DARK, 0.35);
    if (s === 'Brown2') return C('#5a3a24');
    return pal.top;
  }
  if (id === 'dress' || id === 'witch') return s === 'Brown' ? C('#3a2630') : pal.top;
  if (s === 'Brown2' || s === 'Grey' || s === 'Swat') return mix(pal.bot, DARK, 0.3);
  if (s === 'Pink') return pal.top;
  return pal.bot;
}

// ---------- בניית הגיאומטריה ----------
class SkinMerger {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.gls = []; this.ji = []; this.jw = []; this.idx = []; this.n = 0; }

  part(r, colorOf, { skip, warp, gloss } = {}) {
    const map = new Int32Array(r.n).fill(-1);
    const cols = r.slots.map(([sn, hex]) => (skip && skip(sn) ? null : colorOf(sn, hex)));
    const gl = r.slots.map(([sn]) => (gloss ? gloss(sn) : 0));
    const v = [0, 0, 0];
    for (let i = 0; i < r.n; i++) {
      const c = cols[r.slot[i]];
      if (!c) continue;
      map[i] = this.n++;
      v[0] = r.pos[i * 3]; v[1] = r.pos[i * 3 + 1]; v[2] = r.pos[i * 3 + 2];
      if (warp) warp(v, r.slots[r.slot[i]][0]);
      this.pos.push(v[0], v[1], v[2]);
      this.nor.push(r.nor[i * 3], r.nor[i * 3 + 1], r.nor[i * 3 + 2]);
      this.col.push(c.r, c.g, c.b);
      this.gls.push(gl[r.slot[i]]);
      for (let k = 0; k < 4; k++) { this.ji.push(r.ji[i * 4 + k]); this.jw.push(r.jw[i * 4 + k] / 255); }
    }
    for (let i = 0; i < r.idx.length; i += 3) {
      const a = map[r.idx[i]]; const b = map[r.idx[i + 1]]; const c = map[r.idx[i + 2]];
      if (a >= 0 && b >= 0 && c >= 0) this.idx.push(a, b, c);
    }
  }

  // גיאומטריה קשיחה שמחוברת לעצם אחת
  rigid(g, m4, color, joint, gloss = 0) {
    const p = g.attributes.position; const nn = g.attributes.normal;
    const nm = new T.Matrix4().copy(m4).invert().transpose();
    const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m4); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(nn, i).transformDirection(nm); this.nor.push(v.x, v.y, v.z);
      this.col.push(color.r, color.g, color.b); this.gls.push(gloss);
      this.ji.push(joint, 0, 0, 0); this.jw.push(1, 0, 0, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.idx.push(g.index.getX(i) + this.n);
    else for (let i = 0; i < p.count; i++) this.idx.push(i + this.n);
    this.n += p.count;
    g.dispose();
  }

  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.setAttribute('gls', new T.Float32BufferAttribute(this.gls, 1));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.ji, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.jw, 4));
    g.setIndex(this.idx);
    return g;
  }
}

const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));

// מידות הראש מתוך המודל: עיניים, קודקוד, רוחב
const faceCache = {};
function faceOf(sex) {
  if (faceCache[sex]) return faceCache[sex];
  const md = sex === 'f' ? meta().women : meta().men;
  const r = raw(md.parts[sex === 'f' ? 'hair:bob' : 'hair:short']);
  const eyeSlot = r.slots.findIndex(([s]) => s === (sex === 'f' ? 'Brown' : 'Eye'));
  const skinSlot = r.slots.findIndex(([s]) => s === 'Skin');
  const e = { x: 0, y: 0, z: -9, n: 0 };
  const sk = { x: 0, y0: 9, y1: -9, z0: 9, z1: -9 };
  for (let i = 0; i < r.n; i++) {
    const x = r.pos[i * 3]; const y = r.pos[i * 3 + 1]; const z = r.pos[i * 3 + 2];
    if (r.slot[i] === eyeSlot) { e.x += Math.abs(x); e.y += y; e.z = Math.max(e.z, z); e.n++; }
    if (r.slot[i] === skinSlot) { sk.x = Math.max(sk.x, Math.abs(x)); sk.y0 = Math.min(sk.y0, y); sk.y1 = Math.max(sk.y1, y); sk.z0 = Math.min(sk.z0, z); sk.z1 = Math.max(sk.z1, z); }
  }
  faceCache[sex] = { ex: e.x / e.n, ey: e.y / e.n, ez: e.z, ...sk, w: sk.x };
  return faceCache[sex];
}

export function buildGeometry(sex, av, drunk = 0) {
  const md = sex === 'f' ? meta().women : meta().men;
  const J = (n) => md.joints.findIndex((j) => j.n === n);
  const pal = { sex, skin: C(SKINS[av.skin]), hair: C(HAIR_COLORS[av.hc]), top: C(TOPS[av.top]), bot: C(BOTTOMS[av.bot]), shoe: mix(C(TOPS[av.top]), DARK, 0.25) };
  const sm = new SkinMerger();
  const F = faceOf(sex);
  const head = J('Head');
  // ראש
  const base = { bald: 'messy', long: 'bob', pony: 'updo' }[av.hs] || av.hs;
  const hp = raw(md.parts[`hair:${base}`]);
  const blush = C('#ff3b5e');
  sm.part(hp, (sn, hex) => slotColor('hair', base, sn, hex, av, pal), {
    skip: (sn) => (av.hs === 'bald' && sn === 'Hair') || ((av.acc === 'crown' || av.acc === 'party') && av.hs === 'witch' && (sn === 'Purple' || sn === 'Gold')),
    gloss: (sn) => (/Hair|^Red$|^Pink$/.test(sn) ? 0.45 : /Eye|^Brown$/.test(sn) ? 0.9 : 0),
    warp: (v, sn) => {
      if (sn === 'Eyebrows') { const k = F.ex - Math.abs(v[0]); v[1] += k * (sex === 'm' ? 0.24 : 0.1) + 0.004; } // גבות רגועות ולא כועסות
      if (av.hs === 'long' && sn === 'Hair_Blond') {
        const y0 = F.ey - 0.01;
        if (v[1] < y0) {
          const d = y0 - v[1];
          const back = v[2] < F.ez - 0.09 ? 1 : 0.55;
          v[1] = y0 - d * (1 + 2.1 * back);
          v[2] -= d * 0.32 * back;
          v[0] *= 1 + d * 0.5;
        }
      }
    },
  });
  // קוקו
  if (av.hs === 'pony') {
    const cz = F.z0 - 0.02;
    const curve = new T.CatmullRomCurve3([new T.Vector3(0, F.y1 - 0.03, cz + 0.03), new T.Vector3(0, F.y1 + 0.01, cz - 0.05), new T.Vector3(0.01, F.y1 - 0.12, cz - 0.11), new T.Vector3(0, F.y1 - 0.3, cz - 0.09), new T.Vector3(-0.015, F.y1 - 0.44, cz - 0.05)]);
    const g = new T.TubeGeometry(curve, 22, 0.05, 9, false);
    const p = g.attributes.position; const c = new T.Vector3(); const v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 10) / 22; curve.getPointAt(u, c); const s = 0.35 + 1.0 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)) - (u > 0.85 ? (u - 0.85) * 3 : 0); v.fromBufferAttribute(p, i).sub(c).multiplyScalar(Math.max(0.05, s)).add(c); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals();
    sm.rigid(g, M(), pal.hair, head, 0.45);
    sm.rigid(new T.TorusGeometry(0.026, 0.011, 8, 14), M(0, F.y1 - 0.002, cz - 0.025, 1.1), pal.top, head);
  }
  // פנים: ברק בעיניים, חיוך, סומק
  const eyeZ = F.ez + 0.0015;
  [-1, 1].forEach((s) => {
    sm.rigid(new T.SphereGeometry(0.0042, 6, 5), M(s * F.ex + 0.004, F.ey + 0.005, eyeZ, 0, 0, 0, 1, 1, 0.5), WHITE, head, 1);
  });
  const mouthY = F.ey - (sex === 'f' ? 0.083 : 0.092);
  const mw = (sex === 'f' ? 0.021 : 0.026) * (1 + drunk * 0.12);
  const zAt = (y, x) => surfaceZ(sex, x, y);
  const smile = new T.CatmullRomCurve3([-1, -0.5, 0, 0.5, 1].map((u) => new T.Vector3(u * mw, mouthY + u * u * (0.008 + drunk * 0.002), zAt(mouthY + u * u * 0.008, u * mw) + 0.0015)));
  sm.rigid(new T.TubeGeometry(smile, 10, sex === 'f' ? 0.0052 : 0.0036, 6, false), M(), sex === 'f' ? mix(C('#c2283f'), pal.skin, 0.12) : mix(pal.skin, C('#5a1f1c'), 0.62), head, sex === 'f' ? 0.5 : 0);
  if (drunk) {
    [-1, 1].forEach((s) => { const x = s * (F.ex + 0.017); const y = F.ey - 0.041; sm.rigid(new T.SphereGeometry(0.02, 10, 8), M(x, y, zAt(y, x) + 0.0012, 0, s * 0.8, 0, 1, 0.72, 0.13), mix(pal.skin, blush, 0.22 + drunk * 0.16), head); });
    if (drunk >= 2) { const y = F.ey - 0.042; sm.rigid(new T.SphereGeometry(0.0115, 10, 8), M(0, y, zAt(y, 0) - 0.001), mix(pal.skin, blush, 0.3 + drunk * 0.13), head, 0.3); }
  }
  accessory(sm, av.acc, F, head, pal, zAt);
  // גוף
  sm.part(raw(md.parts[`top:${av.tp}`]), (sn, hex) => slotColor('top', av.tp, sn, hex, av, pal));
  const lg = sex === 'f' && DRESS.has(av.tp) ? av.tp : av.lg;
  sm.part(raw(md.parts[`legs:${lg}`]), (sn, hex) => slotColor('legs', lg, sn, hex, av, pal));
  return sm.build();
}

// עומק פני השטח של הפנים בנקודה (להצמדת פה וסומק)
function surfaceZ(sex, x, y) {
  const md = sex === 'f' ? meta().women : meta().men;
  const r = raw(md.parts[sex === 'f' ? 'hair:bob' : 'hair:short']);
  const s = r.slots.findIndex(([n]) => n === 'Skin');
  let best = -9;
  for (let i = 0; i < r.idx.length; i += 3) {
    const a = r.idx[i]; if (r.slot[a] !== s) continue;
    const b = r.idx[i + 1]; const c = r.idx[i + 2]; const P = r.pos;
    const x0 = P[a * 3]; const y0 = P[a * 3 + 1]; const x1 = P[b * 3]; const y1 = P[b * 3 + 1]; const x2 = P[c * 3]; const y2 = P[c * 3 + 1];
    const d = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(d) < 1e-9) continue;
    const u = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / d; const v = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / d; const w = 1 - u - v;
    if (u < -0.001 || v < -0.001 || w < -0.001) continue;
    best = Math.max(best, u * P[a * 3 + 2] + v * P[b * 3 + 2] + w * P[c * 3 + 2]);
  }
  return best > -8 ? best : faceOf(sex).z1 - 0.02;
}

function accessory(sm, acc, F, head, pal) {
  const y = F.ey;
  const z = F.z1 + 0.004;
  if (acc === 'glasses' || acc === 'shades') {
    const dark = C(acc === 'shades' ? '#0d0b14' : '#2a2030');
    [-1, 1].forEach((s) => {
      sm.rigid(new T.TorusGeometry(0.027, 0.0036, 6, 18), M(s * 0.035, y - 0.002, z, 0, s * 0.14, 0, 1.08, 0.92, 1), dark, head, 0.6);
      if (acc === 'shades') sm.rigid(new T.CylinderGeometry(0.027, 0.027, 0.004, 18), M(s * 0.035, y - 0.002, z, Math.PI / 2, 0, s * -0.14, 1.08, 1, 0.92), C('#141020'), head, 1);
      sm.rigid(new T.BoxGeometry(0.004, 0.005, 0.12), M(s * (F.w * 0.93), y + 0.002, z - 0.07, 0, s * -0.1, 0), dark, head, 0.4);
    });
    sm.rigid(new T.BoxGeometry(0.02, 0.004, 0.004), M(0, y + 0.004, z + 0.001), dark, head, 0.6);
  } else if (acc === 'crown') {
    const cy = F.y1 + (sm.big || 0) - 0.004; const R = 0.094;
    sm.rigid(new T.CylinderGeometry(R, R * 0.96, 0.03, 24, 1, true), M(0, cy, (F.z0 + F.z1) / 2 - 0.012, -0.12), GOLD, head, 0.9);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const cx = Math.sin(a) * R; const cz = (F.z0 + F.z1) / 2 - 0.012 + Math.cos(a) * R; const up = cy + Math.cos(a) * 0.01; sm.rigid(new T.ConeGeometry(0.022, 0.06, 5), M(cx, up + 0.04, cz), GOLD, head, 0.9); sm.rigid(new T.SphereGeometry(0.009, 8, 6), M(cx, up + 0.073, cz), i % 2 ? C('#ff3b5e') : C('#55d6ff'), head, 1); }
  } else if (acc === 'party') {
    const c = [0.03, F.y1 + 0.1, (F.z0 + F.z1) / 2];
    sm.rigid(new T.ConeGeometry(0.068, 0.2, 20), M(c[0], c[1], c[2], 0, 0, -0.18), pal.top, head, 0.3);
    for (let i = 0; i < 9; i++) { const u = (i % 3) / 3 + 0.12; const a = i * 2.2; const rr = 0.068 * (1 - u) + 0.002; sm.rigid(new T.SphereGeometry(0.0085, 7, 6), M(c[0] + Math.sin(a) * rr + (u - 0.5) * 0.036, c[1] - 0.1 + u * 0.2, c[2] + Math.cos(a) * rr), GOLD, head, 0.5); }
    sm.rigid(new T.SphereGeometry(0.02, 10, 8), M(c[0] + 0.019, c[1] + 0.1, c[2]), WHITE, head);
  } else if (acc === 'flower') {
    const c = [F.w + 0.012, y + 0.035, (F.z0 + F.z1) / 2 + 0.035];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; sm.rigid(new T.SphereGeometry(0.017, 8, 6), M(c[0], c[1] + Math.sin(a) * 0.021, c[2] + Math.cos(a) * 0.021, 0, 0, 0, 0.45, 1, 1), C('#ff5c93'), head); }
    sm.rigid(new T.SphereGeometry(0.013, 8, 6), M(c[0] + 0.006, c[1], c[2]), GOLD, head);
  }
}

// ---------- חומר ----------
export function personMaterial() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float gls; varying float vGls;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGls = gls;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGls;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.45, vGls);')
      // אור שפה עדין שמפריד את הדמות מהרקע
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);\ntotalEmissiveRadiance += vec3(0.62, 0.52, 1.0) * rim * 0.34 * (0.35 + diffuseColor.rgb);');
  };
  return m;
}

// ---------- שלד והנפשה ----------
const e1 = new T.Euler();
const q1 = new T.Quaternion();
const X = Math.PI / 180;

export class Person {
  constructor(sex, av, drunk = 0, seed = 0) {
    this.sex = sex; this.seed = seed;
    this.root = new T.Group(); // מיקום וכיוון בעולם
    this.body = new T.Group(); // הטיות, קפיצות
    this.root.add(this.body);
    this.md = sex === 'f' ? meta().women : meta().men;
    const J = this.md.joints;
    const world = J.map((j) => new T.Matrix4().fromArray(j.w));
    this.bones = J.map((j) => { const b = new T.Bone(); b.name = j.n; return b; });
    this.rest = [];
    this.parentQ = [];
    this.by = {};
    const p = new T.Vector3(); const q = new T.Quaternion(); const s = new T.Vector3();
    J.forEach((j, i) => {
      const local = j.p < 0 ? world[i].clone() : world[j.p].clone().invert().multiply(world[i]);
      local.decompose(p, q, s);
      const b = this.bones[i];
      b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s);
      this.rest.push(q.clone());
      const pq = new T.Quaternion();
      if (j.p >= 0) world[j.p].decompose(new T.Vector3(), pq, new T.Vector3());
      this.parentQ.push(pq);
      this.by[j.n] = i;
      if (j.p >= 0) this.bones[j.p].add(b);
    });
    this.hipsY = this.bones[this.by.Hips].position.clone();
    const top = this.bones.find((b, i) => J[i].p < 0);
    this.skeleton = new T.Skeleton(this.bones, world.map((m) => m.clone().invert()));
    this.mesh = new T.SkinnedMesh(new T.BufferGeometry(), personMaterial());
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.body.add(top, this.mesh);
    this.mesh.bind(this.skeleton, new T.Matrix4());
    this.bones[this.by.Head].scale.multiplyScalar(sex === 'f' ? 1.3 : 1.26);
    this.root.scale.setScalar(sex === 'f' ? 0.955 : 1.02);
    this.cur = {}; this.tgt = {};
    this.mode = 'idle'; this.t = seed * 3.7; this.modeT = 0;
    this.speed = 0; this.drunk = drunk;
    this.lookX = 0; this.lookY = 0;
    this.dress(av, drunk);
    this.glass = makeGlass(sex === 'f' ? '#ff4d7d' : '#38b6ff');
    this.bones[this.by['Hand.R']].add(this.glass);
    this.placeGlass(world[this.by['Hand.R']]);
    this.holdGlass = true;
  }

  placeGlass(handW) {
    // כוס ביד ימין: מיקום במרחב המודל (T-pose), מומר למרחב של כף היד
    const inv = handW.clone().invert();
    const hp = new T.Vector3().setFromMatrixPosition(handW);
    const m = new T.Matrix4().compose(new T.Vector3(hp.x - 0.095, hp.y - 0.055, hp.z + 0.02), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), new T.Vector3(1, 1, 1));
    inv.multiply(m).decompose(this.glass.position, this.glass.quaternion, this.glass.scale);
  }

  dress(av, drunk = this.drunk) {
    this.av = normLook(this.sex, av);
    this.drunk = drunk;
    const old = this.mesh.geometry;
    this.mesh.geometry = buildGeometry(this.sex, this.av, drunk);
    old.dispose();
  }

  set(mode) { if (this.mode !== mode) { this.mode = mode; this.modeT = 0; } }

  // כל סיבוב נכתב בצירי הדמות במנוחה: x ימינה, y למעלה, z קדימה (במעלות)
  r(n, x = 0, y = 0, z = 0) { const i = this.by[n]; if (i != null) this.tgt[i] = [x, y, z]; }

  pose(dt) {
    const t = this.t; const T1 = this.modeT; this.tgt = {};
    const S = Math.sin; const d = this.drunk; const f = this.sex === 'f';
    const sway = d ? S(t * (1.5 - d * 0.12) + this.seed) : 0;
    let hipY = 0; let hipX = 0; let jump = 0; let leanZ = sway * d * 2.6; let leanX = d ? S(t * 1.07 + 1) * d * 1.5 : 0;
    const breathe = S(t * 1.9);
    const fingers = (side, a, th = 0) => { const s = side === 'L' ? -1 : 1; ['Index', 'Middle', 'Ring', 'Pinky'].forEach((n) => [1, 2, 3, 4].forEach((k) => { if (this.by[`${n}${k}.${side}`] != null) this.r(`${n}${k}.${side}`, 0, 0, s * a); })); this.r(`Thumb2.${side}`, 0, s * -th, 0); };
    const arm = (side, swing, out, elbow, twist = 0) => { const s = side === 'L' ? 1 : -1; this.r(`UpperArm.${side}`, -swing, twist * s, -s * (90 - out)); this.r(`LowerArm.${side}`, 0, -s * elbow, 0); };
    if (this.mode === 'walk') {
      const w = this.phase = (this.phase || 0) + dt * (5.1 + this.speed * 1.6);
      const a = S(w); const k = 1 - d * 0.05;
      const leg = (side, ph) => { const s0 = S(ph); const c0 = Math.cos(ph); this.r(`UpperLeg.${side}`, -(s0 * 27 + 4) * k, 0, 0); this.r(`LowerLeg.${side}`, (c0 > 0 ? c0 * 52 : 0) + 6, 0, 0); this.r(`Foot.${side}`, s0 > 0 ? -s0 * 14 : c0 < 0 ? -s0 * 8 : 8, 0, 0); };
      leg('L', w); leg('R', w + Math.PI);
      hipY = Math.abs(Math.cos(w)) * 0.035 - 0.02; hipX = S(w) * 0.012;
      this.r('Hips', 0, a * (f ? 9 : 5), S(w) * (f ? 4.5 : 2));
      this.r('Abdomen', 3, -a * 6, -S(w) * 2); this.r('Chest', 1, -a * 6, 0);
      arm('L', -a * 26, 9, 18 + (a < 0 ? 10 : 0));
      if (this.holdGlass) { arm('R', 14 + a * 5, 12, 84); fingers('R', 46, 25); } else { arm('R', a * 26, 9, 22); fingers('R', 14); }
      fingers('L', 14); leanX += 3; leanZ += sway * d * 1.6;
      this.r('Head', -2, this.lookY, sway * d * 3);
    } else if (this.mode === 'cheer') {
      const j = Math.max(0, S(T1 * 7.2)); jump = j * 0.2; const u = S(T1 * 14) * 9;
      arm('L', 158 + u, 12, 18); arm('R', 158 - u, 12, 18); fingers('L', 8); fingers('R', this.holdGlass ? 34 : 60);
      const c = (1 - j) * 24; this.r('UpperLeg.L', -c, 0, 5); this.r('UpperLeg.R', -c, 0, -5); this.r('LowerLeg.L', c * 2); this.r('LowerLeg.R', c * 2); this.r('Foot.L', -c + j * 28); this.r('Foot.R', -c + j * 28); hipY = -(1 - j) * 0.075;
      this.r('Chest', -8); this.r('Head', -13, S(T1 * 3) * 8, 0);
    } else if (this.mode === 'sad') {
      const s = S(t * 1.2);
      this.r('Abdomen', 9); this.r('Chest', 10); this.r('Neck', 7); this.r('Head', 9, S(T1 * 2.6) * 14 * Math.max(0, 1 - T1 / 4), 0);
      arm('L', 5 + s, 5, 8); arm('R', 10, 8, 30); fingers('L', 16); fingers('R', 46, 25); hipY = -0.012; leanX += 2;
    } else if (this.mode === 'hold') { // יד ביד, גב למצלמה, מול הדלת
      const w = (this.phase = (this.phase || 0) + dt * 5.4 * this.speed); const a = S(w); const m = Math.min(1, this.speed);
      const leg = (side, ph) => { const s0 = S(ph); const c0 = Math.cos(ph); this.r(`UpperLeg.${side}`, -(s0 * 24 + 3) * m); this.r(`LowerLeg.${side}`, ((c0 > 0 ? c0 * 48 : 0) + 5) * m); this.r(`Foot.${side}`, -s0 * 9 * m); };
      leg('L', w); leg('R', w + Math.PI); hipY = Math.abs(Math.cos(w)) * 0.03 * m;
      const inner = this.inner || 'L'; const outer = inner === 'L' ? 'R' : 'L';
      arm(inner, 4, 21, 6); fingers(inner, 24, 10); arm(outer, a * 14 * m * (outer === 'L' ? -1 : 1), 8, 12); fingers(outer, 14);
      this.r('Head', -4, (inner === 'L' ? 1 : -1) * (this.lookIn || 0), 0);
    } else {
      // עמידה: נשימה, העברת משקל, לגימה ומבט
      const w = S(t * 0.55 + this.seed * 2); const c = f ? 1.35 : 1;
      hipX = w * 0.022 * c;
      this.r('Hips', 0, w * 4, w * 2.6 * c); this.r('Abdomen', 0, 0, -w * 2 * c); this.r('Chest', -1.5 + breathe * 1.1, 0, -w * 1.2);
      this.r('UpperLeg.L', -2, 6, 4 - w * 2.6 * c); this.r('UpperLeg.R', -2, -6, -4 - w * 2.6 * c); this.r('LowerLeg.L', 4 + Math.max(0, -w) * 9); this.r('LowerLeg.R', 4 + Math.max(0, w) * 9); this.r('Foot.L', -2 - Math.max(0, -w) * 6); this.r('Foot.R', -2 - Math.max(0, w) * 6);
      if (f) { this.r('UpperArm.L', 16, 14, -47); this.r('LowerArm.L', 0, -28, -88); this.r('Hand.L', 0, 0, 30); fingers('L', 10, 0); } else { arm('L', 3 + breathe, 9, 14); fingers('L', 16); }
      const cyc = (t + this.seed * 4.3) % 9.5; const sip = this.holdGlass ? T.MathUtils.smoothstep(cyc, 6, 6.7) * (1 - T.MathUtils.smoothstep(cyc, 7.9, 8.6)) : 0;
      if (this.holdGlass) { this.r('UpperArm.R', -(12 + sip * 34), -(8 + sip * 24), 76 - sip * 16); this.r('LowerArm.R', 0, 82 + sip * 46, 0); this.r('Hand.R', 0, 0, 0); fingers('R', 46, 25); } else { arm('R', 3 + breathe, 9, 14); fingers('R', 16); }
      this.sip = sip;
      this.r('Neck', -sip * 6); this.r('Head', -sip * 10 + S(t * 0.8) * 1.5 + this.lookX, this.lookY * (1 - sip) + S(t * 0.37 + this.seed) * 5, sway * d * 3.5 + w * 2);
      if (d >= 3 && cyc < 0.35) { hipY += 0.035 * S((cyc / 0.35) * Math.PI); this.r('Chest', -9); } // שיהוק
    }
    return { hipY, hipX, jump, leanX, leanZ };
  }

  update(dt) {
    this.t += dt; this.modeT += dt;
    const o = this.pose(dt);
    const k = 1 - Math.exp(-dt * (this.mode === 'walk' || this.mode === 'cheer' ? 16 : 7));
    for (let i = 0; i < this.bones.length; i++) {
      const g = this.tgt[i] || [0, 0, 0];
      const c = this.cur[i] || (this.cur[i] = [...g]);
      if (!c[0] && !c[1] && !c[2] && !g[0] && !g[1] && !g[2]) continue;
      for (let a = 0; a < 3; a++) c[a] += (g[a] - c[a]) * k;
      e1.set(c[0] * X, c[1] * X, c[2] * X, 'XYZ'); q1.setFromEuler(e1);
      // local = P^-1 * D * P * rest
      const P = this.parentQ[i];
      this.bones[i].quaternion.copy(P).invert().multiply(q1).multiply(P).multiply(this.rest[i]);
    }
    const s = this.s || (this.s = { y: 0, x: 0, lx: 0, lz: 0 });
    s.y += (o.hipY - s.y) * k; s.x += (o.hipX - s.x) * k; s.lx += (o.leanX - s.lx) * k; s.lz += (o.leanZ - s.lz) * k;
    this.body.position.set(s.x, s.y + o.jump, 0);
    this.body.rotation.set(s.lx * X, 0, s.lz * X);
    this.glass.visible = this.holdGlass;
  }

  headPos(v) { return this.bones[this.by.Head].getWorldPosition(v); }

  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}

function makeGlass(color) {
  const g = new T.Group();
  const pts = [[0, 0], [0.026, 0], [0.034, 0.1], [0.031, 0.1], [0.024, 0.008], [0, 0.008]].map(([x, y]) => new T.Vector2(x, y));
  const glass = new T.Mesh(new T.LatheGeometry(pts, 16), new T.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.08, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false }));
  const liq = new T.Mesh(new T.CylinderGeometry(0.0295, 0.024, 0.068, 16), new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.25 }));
  liq.position.y = 0.044;
  const straw = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.13, 6), new T.MeshStandardMaterial({ color: '#ffd46b' }));
  straw.position.set(0.008, 0.09, 0); straw.rotation.z = -0.22;
  g.add(liq, glass, straw);
  g.children.forEach((c) => { c.position.y -= 0.05; });
  return g;
}
