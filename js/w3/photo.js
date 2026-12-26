// דמות מצולמת: תמונות שקופות (models/ph) על משטח שתמיד פונה למצלמה, עם נשימה, נדנוד וצעדים.
// אותו ממשק כמו Person, כך שהעולם לא יודע מי משתיהן עומדת על המפה. תנוחה שחסרה מוחלפת בעמידה.
import * as T from '../vendor/three.js';
import { getOurs, rev, outfitOf } from '../core/ours.js';
import { TOPS, HAIR_COLORS } from '../data/looks.js';

const URL0 = new URL('../../models/ph/', import.meta.url);
let idx = null;
const texs = new Map(); const wait = new Map();
// נקודות על הגוף בתנוחת העמידה, במטרים ממרכז כפות הרגליים (לחם־קר). תמונת עמידה חדשה? למדוד מחדש
const MARK = {
  m: { Head: [-0.036, 1.57], Neck: [-0.036, 1.465], Hips: [-0.036, 0.9], 'Eye.L': [-0.019, 1.658], 'LowerLeg.L': [0.1, 0.488], 'Hand.L': [0.12, 0.9] },
  f: { Head: [0.007, 1.535], Neck: [0.007, 1.425], Hips: [0.007, 0.9], 'Eye.L': [0.047, 1.589], 'LowerLeg.L': [0.078, 0.496], 'Hand.L': [0.164, 0.817] },
};
const TALL = { m: 1.8, f: 1.72 };

// תמונות של השחקנים עצמם (ours.js) קודמות לדמויות שבאות עם המשחק
let sets = {}; let setRev = -1;
export async function loadPhotos(sex, av) {
  if (!idx) idx = await (await fetch(new URL('index.json', URL0))).json();
  const ours = await getOurs();
  if (setRev !== rev) { setRev = rev; texs.forEach((t) => t.dispose()); texs.clear(); wait.clear(); sets = {}; ['m', 'f'].forEach((x) => { const o = ours?.[x]; sets[x] = o ? { tall: o.tall, marks: { ...MARK[x], ...o.marks }, outfits: o.outfits } : { tall: TALL[x], marks: MARK[x], outfits: [{ id: 'std', poses: idx[x] }] }; }); }
  const o = outfitOf(sets[sex], av); await photo(sex, o, 'idle');
  Object.keys(o.poses).forEach((p) => photo(sex, o, p).catch(() => {})); // השאר ברקע
}
const K = (sex, o, pose) => `${sex}_${o.id}_${pose}`;
export const photosReady = (sex, av) => setRev === rev && texs.has(K(sex, outfitOf(sets[sex], av), 'idle'));
const texture = (src, color) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = new T.CanvasTexture(im); if (color) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; ok(t); }; im.onerror = () => no(new Error('image')); im.src = src; });
function photo(sex, o, pose) {
  const k = K(sex, o, pose); const r0 = setRev; const p = o.poses[pose];
  if (texs.has(k)) return Promise.resolve();
  if (!wait.has(k)) wait.set(k, Promise.all([texture(p.img || new URL(`${sex}_${pose}.webp`, URL0).href, true), p.mask ? texture(p.mask) : null]).then(([t, m]) => { if (r0 !== setRev) return; if (m) texs.set(`${k}:m`, m); texs.set(k, t); }).finally(() => { if (r0 === setRev) wait.delete(k); }));
  return wait.get(k);
}
// בזיכרון נשארים רק הלבושים שעל הבמה
const live = new Set();
function trim() { const keep = new Set([...live].filter((p) => p.wear).map((p) => `${p.sex}_${p.wear.id}_`)); [...texs.keys()].forEach((k) => { if (![...keep].some((q) => k.startsWith(q))) { texs.get(k).dispose(); texs.delete(k); } }); }

const VERT = `uniform vec2 size; uniform float ax, flip, sway, lean, breath, lift, squash; varying vec2 vUv; varying float vH;
void main(){ vUv = vec2(flip > 0.0 ? uv.x : 1.0 - uv.x, uv.y); float a = flip > 0.0 ? ax : 1.0 - ax; float h = uv.y; vH = h;
  float x = (uv.x - a) * size.x; float y = h * size.y * squash;
  float up = smoothstep(0.42, 0.95, h); x *= 1.0 + breath * 0.008 * smoothstep(0.5, 0.7, h) * (1.0 - smoothstep(0.78, 0.86, h));
  y += breath * 0.004 * up; x += sway * h * h + lean * y;
  vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  gl_Position = projectionMatrix * viewMatrix * vec4(o.xyz + r * x + vec3(0.0, y + lift, 0.0), 1.0); }`;
const FRAG = `uniform sampler2D map, mask; uniform vec3 tint, cloth, hair; uniform vec2 dye, ref; varying vec2 vUv; varying float vH;
void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.02) discard;
  // צביעה לפי הבהירות של הבד והשיער, כך שהקפלים והברק נשארים
  vec3 m = texture2D(mask, vUv).rgb; float Y = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
  c.rgb = mix(c.rgb, cloth * min(Y * ref.x * 0.78, 4.0) + 0.045 * Y, m.r * dye.x); c.rgb = mix(c.rgb, hair * min(Y * ref.y * 0.8, 3.6) + 0.06 * Y, m.g * dye.y);
  vec3 k = c.rgb * tint * mix(0.62, 1.0, smoothstep(0.0, 0.3, vH)); gl_FragColor = vec4(k, c.a);
  #include <colorspace_fragment>
}`;
let blobTex = null;
function blob() {
  if (!blobTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(8,4,24,.8)'); q.addColorStop(0.5, 'rgba(8,4,24,.42)'); q.addColorStop(1, 'rgba(8,4,24,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); blobTex = new T.CanvasTexture(c); }
  const m = new T.Mesh(new T.PlaneGeometry(0.95, 0.5), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = 1; return m;
}

export class PhotoPerson {
  constructor(sex, av, drunk = 0, seed = 0) {
    this.photo = true; this.sex = sex; this.seed = seed; this.drunk = drunk; this.root = new T.Group(); this.u = {};
    Object.entries({ size: new T.Vector2(1, 1), ax: 0.5, flip: 1, sway: 0, lean: 0, breath: 0, lift: 0, squash: 1, map: null, mask: null, cloth: new T.Color(), hair: new T.Color(), dye: new T.Vector2(), ref: new T.Vector2(1, 1), tint: new T.Color(0.95, 0.9, 0.94) }).forEach(([k, value]) => { this.u[k] = { value }; });
    this.mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 6, 24), new T.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.shade = blob(); this.root.add(this.shade, this.mesh);
    this.mode = 'idle'; this.modeT = 0; this.t = seed * 3.7; this.speed = 0; this.holdGlass = true; this.lookX = this.lookY = 0; this.eyeY = 1.6;
    this.mesh.visible = false; live.add(this); this.pending = this.dress(av, drunk);
  }

  ready(av) {
    const q = this.set0 = sets[this.sex]; this.eyeY = q.marks['Eye.L'][1]; this.mesh.visible = true;
    // נקודות גוף במקום שלד
    this.by = {}; this.bones = {}; Object.entries(q.marks).forEach(([n, [x, y]]) => { this.by[n] = n; this.bones[n] = { getWorldPosition: (v) => this.root.getWorldPosition(v).add(new T.Vector3(x, y, 0)) }; });
    const o = outfitOf(q, av); this.wear = o; this.pose = null; this.aPose = null; this.show('idle'); trim();
    // צבעים: -1 או בלי ערך = כמו בתמונה
    const u = this.u; const t = o.dye && TOPS[av?.pt]; const c = o.poses.idle.mask && HAIR_COLORS[av?.ph]; u.dye.value.set(t ? 1 : 0, c ? 1 : 0); if (t) u.cloth.value.set(t); if (c) u.hair.value.set(c);
  }

  // הלבוש מתחלף רק כשהתמונה שלו מוכנה
  dress(av, drunk = this.drunk) {
    this.drunk = drunk; this.want = av; if (photosReady(this.sex, av)) { this.ready(av); return Promise.resolve(true); }
    return loadPhotos(this.sex, av).then(() => { if (this.want === av && !this.dead) this.ready(av); return true; }).catch(() => false);
  }

  set(mode) { if (this.mode !== mode) { this.mode = mode; this.modeT = 0; } }

  show(want) {
    if (!this.wear) return; const K0 = (p) => K(this.sex, this.wear, p);
    const pose = this.wear.poses[want] && texs.has(K0(want)) ? want : 'idle'; if (pose === this.pose) return; this.pose = pose;
    const m = this.wear.poses[pose]; this.u.map.value = texs.get(K0(pose)); this.u.mask.value = texs.get(`${K0(pose)}:m`) || null; if (m.ref) this.u.ref.value.set(1 / Math.max(m.ref[0], 0.01), 0.55 / Math.max(m.ref[1], 0.003)); this.u.size.value.set(m.w, m.h); this.u.ax.value = m.ax; this.u.flip.value = 1; this.pop = 1;
  }

  update(dt) {
    this.t += dt; this.modeT += dt; const u = this.u; const S = Math.sin; const d = this.drunk; const t = this.t; const m = this.mode; const go = m === 'walk' || (m === 'hold' && this.speed > 0);
    this.show(m === 'walk' || m === 'hold' ? 'back' : m === 'cheer' ? 'win' : m === 'sad' ? 'sad' : d >= 2 ? 'drunk' : 'idle');
    this.pop = Math.max(0, (this.pop || 0) - dt * 5);
    let lift = 0; let lean = S(t * 0.55 + this.seed * 2) * 0.006 + (d ? S(t * (1.4 - d * 0.1) + this.seed) * 0.016 * d : 0); let squash = 1 - this.pop * 0.02;
    if (go) {
      const w = this.phase = (this.phase || 0) + dt * (5.1 + this.speed * 1.6); lift = Math.abs(S(w)) * 0.035; lean += S(w) * 0.022;
      if (this.pose === 'back') u.flip.value = S(w) >= 0 ? 1 : -1; // צעד ימין, צעד שמאל
    } else if (m === 'cheer') { const j = Math.max(0, S(this.modeT * 7.2)); lift = j * 0.17; squash -= (1 - j) * 0.02; } else if (m === 'sad') lean += S(this.modeT * 2) * 0.012;
    u.breath.value = S(t * 1.9); u.sway.value = S(t * 0.8 + this.seed) * 0.008; u.lean.value = lean; u.lift.value = lift; u.squash.value = squash;
    const s = 1 - lift * 1.8; this.shade.scale.set(s, s, 1); this.shade.rotation.z = -this.root.rotation.y;
  }

  // נקודה על הגוף: רק איפה שהתמונה לא שקופה
  raycast(ray) {
    if (!this.pose) return null; const o = this.root.getWorldPosition(new T.Vector3()); const r = ray.ray; const k = (o.z - r.origin.z) / r.direction.z; if (!(k > 0)) return null;
    const p = r.origin.clone().addScaledVector(r.direction, k); const m = this.wear.poses[this.pose]; const x = (p.x - o.x) / m.w + m.ax; const y = 1 - (p.y - o.y) / m.h; if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    if (this.aPose !== this.pose) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(this.u.map.value.image, 0, 0, 128, 256); this.alpha = g.getImageData(0, 0, 128, 256).data; this.aPose = this.pose; }
    return this.alpha[(Math.min(255, Math.floor(y * 256)) * 128 + Math.min(127, Math.floor(x * 128))) * 4 + 3] > 90 ? { point: p, distance: k } : null;
  }

  headPos(v) { return this.bones.Head.getWorldPosition(v); }

  dispose() { this.dead = true; live.delete(this); this.root.children.forEach((o) => { o.geometry.dispose(); o.material.dispose(); }); }
}
