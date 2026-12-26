// דמות תלת־ממדית: גוף אנושי, שיער, בגדים ואביזרים על שלד אחד, הבעות פנים והנפשה
import * as T from '../vendor/three.js';
import { index, part, loadPart, tex, loadTex, img, loadImage, trim, SHAPES } from './people.js';
import { HAIR_COLORS, TOPS, BOTTOMS, TONES, EYE_TEX, ORIG, normLook, defaultLook, coversLegs, canTintTop, canTintBottom } from '../data/looks.js';

const C = (hex) => new T.Color(hex);
const GOLD = '#e9b446';
const NAMES = { Hips: 'pelvis', Abdomen: 'spine_01', Chest: 'spine_03', Neck: 'neck_01', Head: 'head' };
[['L', 'l'], ['R', 'r']].forEach(([S, s]) => { Object.assign(NAMES, { [`UpperArm.${S}`]: `upperarm_${s}`, [`LowerArm.${S}`]: `lowerarm_${s}`, [`Hand.${S}`]: `hand_${s}`, [`UpperLeg.${S}`]: `thigh_${s}`, [`LowerLeg.${S}`]: `calf_${s}`, [`Clav.${S}`]: `clavicle_${s}`, [`Foot.${S}`]: `foot_${s}`, [`Eye.${S}`]: `eye_${s}` }); ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].forEach((f) => [1, 2, 3].forEach((k) => { NAMES[`${f}${k}.${S}`] = `${f.toLowerCase()}_0${k}_${s}`; })); });

// ---------- מה לובשים ----------
const BROW = { m: 'eyebrow001', f: 'eyebrow010' };
const ACC_FILE = { glasses: 'spamrakuen_tbm_glasses_frames_01', shades: 'toigo_round_glasses_leopard' };
const PROC = new Set(['crown', 'party', 'flower', 'devil', 'halo', 'cat']); // אביזרים שנבנים בקוד
const PAINT = { stubble: 0.42, short: 0.95 };
const SKIN = (sex, s) => `skin_young_${s}_${sex === 'f' ? 'female' : 'male'}.webp`;

function wardrobe(sex, av) {
  const legs = coversLegs(sex, av); const hair = C(HAIR_COLORS[av.hc]).multiplyScalar(0.74); const top = av.top === ORIG || !canTintTop(sex, av) ? null : C(TOPS[av.top]); const bot = av.bot === ORIG || !canTintBottom(sex, av) ? null : C(BOTTOMS[av.bot]);
  const L = [['low-poly', {}], ['eyelashes01', {}], ['teeth_front', {}], [BROW[sex], { all: hair.clone().multiplyScalar(0.8) }]];
  if (av.hs !== 'bald') L.push([av.hs, { all: hair }]);
  if (av.fh && av.fh !== 'none' && !PAINT[av.fh]) L.push([av.fh, { all: hair.clone().multiplyScalar(0.85) }]);
  L.push([av.tp, legs && canTintBottom(sex, av) ? { top, bot } : { top, bot: top }]);
  if (!legs) L.push([av.lg, { top: bot, bot }]);
  if (av.sh !== 'none') L.push([av.sh, {}]);
  if (av.acc !== 'none' && !PROC.has(av.acc)) L.push([ACC_FILE[av.acc] || av.acc, {}]);
  // מגף גבוה מתחת לחצאית: החלק שהבד מכסה לא מצויר, כדי שלא יחדור דרכו
  const hem = index[sex].items[legs ? av.tp : av.lg].y0; const hemTop = hem > 0.2 ? hem + 0.05 : 9;
  return L.map(([id, tint]) => { const it = index[sex].items[id]; return { id, tint, it, top: it.k === 'shoes' ? hemTop : 9, file: `${id}_${sex}`, t: id === 'low-poly' ? `eye_${EYE_TEX[av.eye]}.webp` : it.t }; });
}
function needs(sex, av) {
  const W = wardrobe(sex, av);
  return { W, parts: [`head_${sex}`, `body_${sex}`, ...W.map((w) => w.file)], texs: W.map((w) => w.t).filter(Boolean), imgs: [SKIN(sex, 'caucasian'), SKIN(sex, 'african'), ...(sex === 'f' ? ['mask_lips.webp'] : []), ...(PAINT[av.fh] ? ['mask_beard.webp'] : [])] };
}
export const coreFiles = (sex) => { const n = needs(sex, defaultLook(sex)); return [...n.parts.map((f) => `${f}.dat`), ...n.texs, ...n.imgs]; }; // ברירת המחדל, נשמרת בטלפון
export async function prepare(sex, av) { const n = needs(sex, normLook(sex, av)); await Promise.all([...n.parts.map(loadPart), ...n.texs.map(loadTex), ...n.imgs.map(loadImage)]); return n; }
const isReady = (n) => n.parts.every(part) && n.texs.every(tex) && n.imgs.every(img);

// ---------- חומרים ----------
const RIM = 'float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.2);\ntotalEmissiveRadiance += vec3(0.62, 0.52, 1.0) * rim * 0.22 * (0.3 + diffuseColor.rgb);';
// צביעת בד ושיער: הבהירות של הטקסטורה נשארת (קפלים, דוגמה), הצבע מוחלף
function cloth(s) {
  Object.assign(s.uniforms, this.userData.u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float comp; varying float vComp; varying float vY; uniform float uFat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvComp = comp; vY = position.y; transformed += objectNormal * uFat;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vComp; varying float vY; uniform float uTop; uniform vec4 uA; uniform vec4 uB;uniform vec2 uL;')
    .replace('#include <map_fragment>', '#include <map_fragment>\nif (vY > uTop) discard;\nif (vComp < 1.5) { vec4 tt = vComp < 0.5 ? uA : uB; float ll = max(vComp < 0.5 ? uL.x : uL.y, 0.0005); float lm = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, tt.rgb * min(pow(lm / ll, 0.75), 2.4), tt.a); }')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${RIM}`);
}
function skinMat(map) { const m = new T.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0 }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${RIM}`); }; return m; }
const v4 = (c) => (c ? new T.Vector4(c.r, c.g, c.b, 1) : new T.Vector4(0, 0, 0, 0));
const ROUGH = { eyes: 0.12, hair: 0.62, teeth: 0.35, shoes: 0.55, glasses: 0.3 };
const FINE = /eyebrows|eyelashes|beard|moustache/; // שערות דקות: שקיפות מלאה במקום קצה חתוך
function itemMat(w, soft) {
  const k = w.it.k; const cut = !!w.it.cut; const m = new T.MeshStandardMaterial({ map: tex(w.t), roughness: ROUGH[k] ?? 0.82, metalness: 0, side: k === 'eyes' || k === 'teeth' ? T.FrontSide : T.DoubleSide });
  if (soft) { m.transparent = true; m.depthWrite = false; m.alphaTest = 0.02; } else if (cut) { m.alphaTest = 0.5; m.alphaToCoverage = true; }
  const l = w.it.lum || [1, 1, 1]; const a = w.tint.all || null;
  m.userData.u = { uTop: { value: w.top ?? 9 }, uFat: { value: k === 'top' ? 0.007 : k === 'hair' && soft ? 0.0006 : 0 }, uA: { value: v4(a || w.tint.bot) }, uB: { value: v4(a || w.tint.top) }, uL: { value: new T.Vector2(l[0] || l[1] || 1, l[1] || l[0] || 1) } };
  m.onBeforeCompile = cloth; return m;
}

// ---------- עור: גוון, שפתיים, זיפים וסומק ----------
function paintSkin(cv, sex, av, drunk) {
  const S = cv.width; const c = cv.getContext('2d'); const tone = TONES[av.skin];
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(img(SKIN(sex, 'caucasian')), 0, 0, S, S); c.globalAlpha = tone; c.drawImage(img(SKIN(sex, 'african')), 0, 0, S, S);
  const warm = Math.sin(Math.PI * tone) * 0.45; if (warm > 0.005) { c.globalAlpha = warm; c.globalCompositeOperation = 'soft-light'; c.fillStyle = '#c07548'; c.fillRect(0, 0, S, S); }
  const lay = document.createElement('canvas'); lay.width = lay.height = S; const l = lay.getContext('2d');
  const mask = (f, color, passes) => { l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, S, S); l.drawImage(img(f), 0, 0, S, S); l.globalCompositeOperation = 'source-in'; l.fillStyle = color; l.fillRect(0, 0, S, S); passes.forEach(([op, al]) => { c.globalCompositeOperation = op; c.globalAlpha = al; c.drawImage(lay, 0, 0); }); };
  if (sex === 'f') mask('mask_lips.webp', '#b3203f', [['color', 0.8], ['multiply', 0.62]]);
  if (PAINT[av.fh]) mask('mask_beard.webp', `#${C(HAIR_COLORS[av.hc]).multiplyScalar(0.6).getHexString()}`, [['source-over', PAINT[av.fh] * 0.8], ['multiply', PAINT[av.fh] * 0.3]]);
  const F = index[sex].face; c.globalCompositeOperation = 'multiply'; const spot = ([u, v], r, al) => { const x = u * S; const y = (1 - v) * S; const q = c.createRadialGradient(x, y, 0, x, y, r * S); q.addColorStop(0, `rgba(235,70,80,${al})`); q.addColorStop(1, 'rgba(235,70,80,0)'); c.globalAlpha = 1; c.fillStyle = q; c.fillRect(x - r * S, y - r * S, r * S * 2, r * S * 2); };
  const b = (sex === 'f' ? 0.16 : 0.05) + drunk * 0.16; spot(F.cheekL, 0.034, b); spot(F.cheekR, 0.034, b); if (drunk > 1) spot(F.nose, 0.02, drunk * 0.15);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

// ---------- אביזרים שנבנים בקוד, במרחב הראש ----------
function buildProp(kind, sex, topY, color) {
  const g = new T.Group(); const [ex, ey, ez] = index[sex].face.eye; const zc = ez - 0.1;
  const add = (geo, col, x, y, z, rx = 0, ry = 0, rz = 0, s = null, glow = 0) => { const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0, emissive: glow ? col : '#000', emissiveIntensity: glow, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); if (s) m.scale.set(...s); m.castShadow = true; g.add(m); };
  if (kind === 'crown') {
    const R = 0.101; const y = topY - 0.042; add(new T.CylinderGeometry(R, R * 0.96, 0.032, 28, 1, true), GOLD, 0, y, zc, 0, 0, 0, null, 0.12);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const x = Math.sin(a) * R; const z = zc + Math.cos(a) * R; add(new T.ConeGeometry(0.02, 0.055, 5), GOLD, x, y + 0.04, z, 0, 0, 0, null, 0.12); add(new T.SphereGeometry(0.008, 8, 6), i % 2 ? '#ff3b5e' : '#55d6ff', x, y + 0.07, z, 0, 0, 0, null, 0.5); }
  } else if (kind === 'party') {
    const y = topY + 0.055; add(new T.ConeGeometry(0.062, 0.18, 24), color, 0.02, y, zc + 0.01, 0, 0, -0.16); for (let i = 0; i < 9; i++) { const u = (i % 3) / 3 + 0.12; const a = i * 2.2; const r = 0.062 * (1 - u) + 0.001; add(new T.SphereGeometry(0.0075, 7, 6), GOLD, 0.02 + Math.sin(a) * r + (u - 0.5) * 0.029, y - 0.09 + u * 0.18, zc + 0.01 + Math.cos(a) * r, 0, 0, 0, null, 0.3); } add(new T.SphereGeometry(0.018, 12, 8), '#fff4e0', 0.035, y + 0.09, zc + 0.01);
  } else if (kind === 'devil') {
    [-1, 1].forEach((s) => { const c = new T.CatmullRomCurve3([[0.045, -0.02, 0], [0.056, 0.012, 0], [0.057, 0.036, -0.004], [0.047, 0.058, -0.008]].map(([x, y, z]) => new T.Vector3(s * x, topY + y, zc + 0.035 + z))); const t = new T.TubeGeometry(c, 14, 0.0125, 9, false); const p = t.attributes.position; const v = new T.Vector3(); const q = new T.Vector3(); for (let i = 0; i < p.count; i++) { const u = Math.floor(i / 10) / 14; c.getPointAt(u, q); v.fromBufferAttribute(p, i).sub(q).multiplyScalar(Math.max(0.03, 1 - u)).add(q); p.setXYZ(i, v.x, v.y, v.z); } t.computeVertexNormals(); add(t, '#d3122e', 0, 0, 0, 0, 0, 0, null, 0.25); });
  } else if (kind === 'halo') {
    add(new T.TorusGeometry(0.082, 0.0085, 10, 40), '#ffcf4d', 0, topY + 0.065, zc + 0.01, Math.PI / 2 - 0.2, 0, 0, null, 0.45);
  } else if (kind === 'cat') {
    [-1, 1].forEach((s) => { add(new T.ConeGeometry(0.031, 0.062, 4), '#17141d', s * 0.056, topY + 0.012, zc + 0.03, 0, Math.PI / 4, -s * 0.32, [1, 1, 0.5]); add(new T.ConeGeometry(0.019, 0.042, 4), '#ff8fb5', s * 0.0555, topY + 0.007, zc + 0.041, 0, Math.PI / 4, -s * 0.32, [1, 1, 0.4]); });
  } else {
    const x = 0.088; const y = ey + 0.035; const z = ez - 0.055; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; add(new T.SphereGeometry(0.016, 10, 8), '#ff5c93', x, y + Math.sin(a) * 0.019, z + Math.cos(a) * 0.019, 0, 0, 0, [0.45, 1, 1]); } add(new T.SphereGeometry(0.011, 8, 6), GOLD, x + 0.006, y, z);
  }
  return g;
}

// ---------- שלד והנפשה ----------
const e1 = new T.Euler();
const q1 = new T.Quaternion();
const X = Math.PI / 180;
const live = new Set();

export class Person {
  constructor(sex, av, drunk = 0, seed = 0) {
    this.sex = sex; this.seed = seed;
    this.root = new T.Group(); // מיקום וכיוון בעולם
    this.body = new T.Group(); // הטיות, קפיצות
    this.root.add(this.body);
    const B = index[sex].bones; const world = B.map((b) => new T.Quaternion(...b.q));
    // רגליים ישרות במנוחה וכפות רגליים שטוחות
    const at = (n) => B.findIndex((b) => b.n === n); ['l', 'r'].forEach((s) => { const a = B[at(`thigh_${s}`)].h; const f = B[at(`foot_${s}`)].h; const v = new T.Vector3(f[0] - a[0], f[1] - a[1], 0).normalize(); const q = new T.Quaternion().setFromUnitVectors(v, new T.Vector3((s === 'l' ? 1 : -1) * 0.025, -1, 0).normalize()); world[at(`thigh_${s}`)] = q; world[at(`calf_${s}`)] = q.clone(); });
    this.bones = B.map((b) => { const o = new T.Bone(); o.name = b.n; return o; });
    this.rest = []; this.parentQ = []; this.by = {}; const byN = {};
    // הגוף נאפה ב־A-pose, וההנפשה נכתבת יחסית ל־T-pose: המנוחה כוללת את הסיבוב ביניהם
    B.forEach((b, i) => {
      const p = b.p < 0 ? null : B[b.p]; const pq = p ? world[b.p] : new T.Quaternion();
      this.bones[i].position.set(b.h[0] - (p ? p.h[0] : 0), b.h[1] - (p ? p.h[1] : 0), b.h[2] - (p ? p.h[2] : 0));
      const r = pq.clone().invert().multiply(world[i]); this.bones[i].quaternion.copy(r); this.rest.push(r); this.parentQ.push(pq); byN[b.n] = i; if (p) this.bones[b.p].add(this.bones[i]);
    });
    Object.entries(NAMES).forEach(([k, n]) => { if (byN[n] != null) this.by[k] = byN[n]; });
    this.skeleton = new T.Skeleton(this.bones, B.map((b) => new T.Matrix4().makeTranslation(-b.h[0], -b.h[1], -b.h[2])));
    this.body.add(this.bones[0]); this.bones[0].updateMatrixWorld(true);
    this.meshes = []; this.face = { smile: 0.3, blink: 0, sad: 0, open: 0 }; this.nextBlink = 1 + seed;
    this.scale = sex === 'f' ? 1.045 : 1.02; this.root.scale.setScalar(this.scale); this.eyeY = index[sex].face.eye[1] * this.scale; this.lift = 0;
    this.cur = {}; this.tgt = {};
    this.mode = 'idle'; this.t = seed * 3.7; this.modeT = 0;
    this.speed = 0; this.drunk = drunk;
    this.lookX = 0; this.lookY = 0;
    this.glass = makeGlass(sex === 'f' ? '#ff4d7d' : '#38b6ff');
    const hand = this.bones[this.by['Hand.R']]; hand.add(this.glass); this.placeGlass(hand.matrixWorld);
    this.holdGlass = true; this.body.visible = false; live.add(this);
    this.pending = this.dress(av, drunk);
  }

  placeGlass(handW) {
    // כוס ביד ימין: מיקום במרחב המודל (T-pose), מומר למרחב של כף היד
    const inv = handW.clone().invert();
    const hp = new T.Vector3().setFromMatrixPosition(handW);
    const m = new T.Matrix4().compose(new T.Vector3(hp.x - 0.085, hp.y - 0.05, hp.z + 0.02), new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), new T.Vector3(1, 1, 1));
    inv.multiply(m).decompose(this.glass.position, this.glass.quaternion, this.glass.scale);
  }

  // מחליף עיצוב רק כשכל הקבצים הגיעו, כך שהדמות אף פעם לא נראית בלי בגדים
  dress(av, drunk = this.drunk) {
    const look = normLook(this.sex, av); this.want = look; this.drunk = drunk; const n = needs(this.sex, look);
    if (isReady(n)) { this.apply(look, n); return Promise.resolve(true); }
    return prepare(this.sex, look).then(() => { if (this.want === look && !this.dead) this.apply(look, n); return true; }).catch((e) => {
      console.warn('look:', e && e.message); if (this.want !== look || this.dead) return false;
      if (!this.meshes.length && JSON.stringify(look) !== JSON.stringify(defaultLook(this.sex))) return this.dress(defaultLook(this.sex), drunk);
      return false;
    });
  }

  clearMeshes() { this.meshes.forEach((m) => { m.removeFromParent(); if (m.userData.own) m.geometry.dispose(); }); new Set(this.meshes.map((m) => m.material)).forEach((m) => m.dispose()); this.meshes = []; if (this.prop) { this.prop.removeFromParent(); this.prop.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); this.prop = null; } }

  apply(look, n) {
    this.clearMeshes(); this.av = look; this.use = n; const { sex } = this;
    if (!this.skinCv) { this.skinCv = document.createElement('canvas'); this.skinCv.width = this.skinCv.height = 1024; this.skinTex = new T.CanvasTexture(this.skinCv); this.skinTex.colorSpace = T.SRGBColorSpace; this.skinTex.anisotropy = 4; }
    const sk = JSON.stringify([look.skin, look.fh, look.hc, this.drunk]); if (sk !== this.skinKey) { this.skinKey = sk; paintSkin(this.skinCv, sex, look, this.drunk); this.skinTex.needsUpdate = true; }
    const skin = skinMat(this.skinTex);
    const add = (g, m, shadow, own) => { const o = new T.SkinnedMesh(g, m); o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; o.userData.own = own; this.body.add(o); o.bind(this.skeleton, new T.Matrix4()); if (g.morphAttributes.position) { o.morphTargetInfluences = SHAPES.map(() => 0); } this.meshes.push(o); return o; };
    // עור שמתחת לבגד לא מצויר
    ['head', 'body'].forEach((k) => { const P = part(`${k}_${sex}`); const bits = n.W.map((w) => part(w.file).hide[k]).filter(Boolean); const hid = (v) => bits.some((b) => (b[v >> 3] >> (v & 7)) & 1); const cache = new Uint8Array(P.g.attributes.position.count); for (let v = 0; v < cache.length; v++) cache[v] = hid(v) ? 1 : 0; const out = []; for (let i = 0; i < P.idx.length; i += 3) if (!cache[P.idx[i]] && !cache[P.idx[i + 1]] && !cache[P.idx[i + 2]]) out.push(P.idx[i], P.idx[i + 1], P.idx[i + 2]);
      const g = new T.BufferGeometry(); Object.entries(P.g.attributes).forEach(([q, a]) => g.setAttribute(q, a)); if (P.g.morphAttributes.position) { g.morphAttributes.position = P.g.morphAttributes.position; g.morphTargetsRelative = true; } g.setIndex(out); add(g, skin, true, true); });
    n.W.forEach((w) => { const fine = FINE.test(w.it.k); const o = add(part(w.file).g, itemMat(w, fine), /outfit|top|bottom|hair|hat|shoes/.test(w.it.k), false); if (fine) o.renderOrder = 2;
      if (w.it.k === 'hair') add(part(w.file).g, itemMat(w, true), false, false).renderOrder = 3; // קצוות רכים לשיער
      if (w.it.k === 'bottom') { o.material.polygonOffset = true; o.material.polygonOffsetFactor = 2; o.material.polygonOffsetUnits = 4; } });
    if (PROC.has(look.acc)) { const top = Math.max(part(`head_${sex}`).y1, look.hs === 'bald' ? 0 : Math.min(part(`head_${sex}`).y1 + 0.022, part(`${look.hs}_${sex}`).y1)); this.prop = buildProp(look.acc, sex, top, TOPS[look.top] || '#ff5c93'); const hb = index[sex].bones[this.by.Head].h; this.prop.position.set(-hb[0], -hb[1], -hb[2]); this.bones[this.by.Head].add(this.prop); }
    const shoe = n.W.find((w) => w.it.k === 'shoes'); this.lift = shoe ? Math.max(0, -shoe.it.y0) : 0;
    this.body.visible = true;
    const P = new Set(); const X2 = new Set(); live.forEach((p) => { if (p.use) { p.use.parts.forEach((x) => P.add(x)); p.use.texs.forEach((x) => X2.add(x)); } }); trim(P, X2);
  }

  raycast(ray) { let best = null; this.meshes.forEach((m) => { m.computeBoundingSphere(); const h = ray.intersectObject(m, false)[0]; if (h && (!best || h.distance < best.distance)) best = h; }); return best; }

  set(mode) { if (this.mode !== mode) { this.mode = mode; this.modeT = 0; } }

  // כל סיבוב נכתב בצירי הדמות במנוחה: x ימינה, y למעלה, z קדימה (במעלות)
  r(n, x = 0, y = 0, z = 0) { const i = this.by[n]; if (i != null) this.tgt[i] = [x, y, z]; }

  pose(dt) {
    const t = this.t; const T1 = this.modeT; this.tgt = {};
    const S = Math.sin; const d = this.drunk; const f = this.sex === 'f';
    const sway = d ? S(t * (1.5 - d * 0.12) + this.seed) : 0;
    let hipY = 0; let hipX = 0; let jump = 0; let leanZ = sway * d * 2.6; let leanX = d ? S(t * 1.07 + 1) * d * 1.5 : 0;
    const breathe = S(t * 1.9);
    const fingers = (side, a, th = 0) => { const s = side === 'L' ? -1 : 1; ['Index', 'Middle', 'Ring', 'Pinky'].forEach((n) => [1, 2, 3].forEach((k) => { if (this.by[`${n}${k}.${side}`] != null) this.r(`${n}${k}.${side}`, 0, 0, s * a); })); this.r(`Thumb2.${side}`, 0, s * -th, 0); };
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
      this.r('Clav.L', 0, 0, 16); this.r('Clav.R', 0, 0, -16); this.r('UpperArm.L', -12, -14, 34 + u); this.r('UpperArm.R', -12, 14, -34 + u); this.r('LowerArm.L', 0, 0, 42 - u); this.r('LowerArm.R', 0, 0, -42 - u); fingers('L', 30); fingers('R', this.holdGlass ? 34 : 60);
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
      this.r('UpperLeg.L', -2, 6, 2 - w * 2.6 * c); this.r('UpperLeg.R', -2, -6, -2 - w * 2.6 * c); this.r('LowerLeg.L', 4 + Math.max(0, -w) * 9); this.r('LowerLeg.R', 4 + Math.max(0, w) * 9); this.r('Foot.L', -2 - Math.max(0, -w) * 6); this.r('Foot.R', -2 - Math.max(0, w) * 6);
      if (f) { this.r('UpperArm.L', 16, 14, -47); this.r('LowerArm.L', 0, -28, -88); this.r('Hand.L', 0, 0, 30); fingers('L', 10, 0); } else { arm('L', 3 + breathe, 9, 14); fingers('L', 16); }
      const cyc = (t + this.seed * 4.3) % 9.5; const sip = this.holdGlass ? T.MathUtils.smoothstep(cyc, 6, 6.7) * (1 - T.MathUtils.smoothstep(cyc, 7.9, 8.6)) : 0;
      if (this.holdGlass) { /* זוויות שמביאות את שפת הכוס בדיוק לפה */ this.r('UpperArm.R', -12 - sip * 55, -8 + sip * 31, 76 + sip * 21); this.r('LowerArm.R', 0, 82 + sip * 38, 0); this.r('Hand.R', 0, -36 * sip, 0); fingers('R', 46, 25); } else { arm('R', 3 + breathe, 9, 14); fingers('R', 16); }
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
    this.mimic(dt);
    const s = this.s || (this.s = { y: 0, x: 0, lx: 0, lz: 0 });
    s.y += (o.hipY - s.y) * k; s.x += (o.hipX - s.x) * k; s.lx += (o.leanX - s.lx) * k; s.lz += (o.leanZ - s.lz) * k;
    this.body.position.set(s.x, s.y + o.jump + this.lift, 0);
    this.body.rotation.set(s.lx * X, 0, s.lz * X);
    this.glass.visible = this.holdGlass; this.glass.userData.straw.visible = !(this.mode === 'idle' && this.sip > 0.15);
  }

  // הבעות: חיוך, מצמוץ, עצב ופה פתוח. שתויים ממצמצים לאט ועם עיניים חצי עצומות
  mimic(dt) {
    const f = this.face; const m = this.mode; const d = this.drunk; const k = 1 - Math.exp(-dt * 7); const go = (n, v) => { f[n] += (v - f[n]) * k; };
    go('smile', m === 'cheer' ? 1 : m === 'sad' ? 0 : 0.34 + d * 0.13 + Math.max(0, Math.sin(this.t * 0.6 + this.seed)) * 0.22 - (this.sip || 0) * 0.3); go('sad', m === 'sad' ? 0.9 : 0); go('open', m === 'cheer' ? 0.55 + Math.sin(this.modeT * 9) * 0.15 : 0);
    this.nextBlink -= dt; if (this.nextBlink < -0.16 - d * 0.05) this.nextBlink = 1.8 + Math.random() * 3.6; const b = this.nextBlink < 0 ? Math.sin((Math.min(1, -this.nextBlink / (0.16 + d * 0.05))) * Math.PI) : 0; f.blink = Math.max(b, d * 0.13, (this.sip || 0) * 0.45);
    this.meshes.forEach((o) => { if (o.morphTargetInfluences) SHAPES.forEach((s, i) => { o.morphTargetInfluences[i] = f[s]; }); });
    const gx = Math.sin(this.t * 0.43 + this.seed) > 0.75 ? 9 : 0; this.gaze = (this.gaze || 0) + (gx - (this.gaze || 0)) * (1 - Math.exp(-dt * 18)); ['Eye.L', 'Eye.R'].forEach((n) => { const b2 = this.bones[this.by[n]]; if (b2) b2.rotation.set(0, this.gaze * X, 0); });
  }

  headPos(v) { return this.bones[this.by.Head].getWorldPosition(v); }

  dispose() { this.dead = true; live.delete(this); this.clearMeshes(); if (this.skinTex) this.skinTex.dispose(); }
}

function makeGlass(color) {
  const g = new T.Group();
  const pts = [[0, 0], [0.026, 0], [0.034, 0.1], [0.031, 0.1], [0.024, 0.008], [0, 0.008]].map(([x, y]) => new T.Vector2(x, y));
  const glass = new T.Mesh(new T.LatheGeometry(pts, 16), new T.MeshStandardMaterial({ color: '#dff2ff', roughness: 0.08, transparent: true, opacity: 0.38, side: T.DoubleSide, depthWrite: false }));
  const liq = new T.Mesh(new T.CylinderGeometry(0.0295, 0.024, 0.068, 16), new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.25 }));
  liq.position.y = 0.044;
  const straw = new T.Mesh(new T.CylinderGeometry(0.003, 0.003, 0.13, 6), new T.MeshStandardMaterial({ color: '#ffd46b' }));
  straw.position.set(0.008, 0.09, 0); straw.rotation.z = -0.22;
  g.add(liq, glass, straw); g.userData.straw = straw;
  g.children.forEach((c) => { c.position.y -= 0.05; });
  return g;
}
