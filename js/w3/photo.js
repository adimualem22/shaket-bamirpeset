// דמות מצולמת: תמונות שקופות (models/ph) על משטח שתמיד פונה למצלמה, עם נשימה, נדנוד וצעדים.
// אותו ממשק כמו Person, כך שהעולם לא יודע מי משתיהן עומדת על המפה. תנוחה שחסרה מוחלפת בעמידה.
import * as T from '../vendor/three.js';
import { getOurs, rev } from '../core/ours.js';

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
export async function loadPhotos(sex) {
  if (!idx) idx = await (await fetch(new URL('index.json', URL0))).json();
  const ours = await getOurs();
  if (setRev !== rev) { setRev = rev; texs.clear(); wait.clear(); sets = {}; ['m', 'f'].forEach((x) => { const o = ours?.[x]; sets[x] = o ? { tall: o.tall, marks: { ...MARK[x], ...o.marks }, poses: o.poses } : { tall: TALL[x], marks: MARK[x], poses: idx[x] }; }); }
  await photo(sex, 'idle');
  Object.keys(sets[sex].poses).forEach((p) => photo(sex, p).catch(() => {})); // השאר ברקע
}
export const photosReady = (sex) => setRev === rev && texs.has(`${sex}_idle`);
function photo(sex, pose) {
  const k = `${sex}_${pose}`; const r0 = setRev;
  if (texs.has(k)) return Promise.resolve(texs.get(k));
  if (!wait.has(k)) wait.set(k, new Promise((ok, no) => { const im = new Image(); im.onload = () => { const t = new T.CanvasTexture(im); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (r0 === setRev) texs.set(k, t); ok(t); }; im.onerror = () => no(new Error(k)); im.src = sets[sex].poses[pose].img || new URL(`${k}.webp`, URL0).href; }));
  const w = wait.get(k); w.catch(() => { if (wait.get(k) === w) wait.delete(k); }); return w;
}

const VERT = `uniform vec2 size; uniform float ax, flip, sway, lean, breath, lift, squash; varying vec2 vUv; varying float vH;
void main(){ vUv = vec2(flip > 0.0 ? uv.x : 1.0 - uv.x, uv.y); float a = flip > 0.0 ? ax : 1.0 - ax; float h = uv.y; vH = h;
  float x = (uv.x - a) * size.x; float y = h * size.y * squash;
  float up = smoothstep(0.42, 0.95, h); x *= 1.0 + breath * 0.008 * smoothstep(0.5, 0.7, h) * (1.0 - smoothstep(0.78, 0.86, h));
  y += breath * 0.004 * up; x += sway * h * h + lean * y;
  vec4 o = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); vec3 r = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
  gl_Position = projectionMatrix * viewMatrix * vec4(o.xyz + r * x + vec3(0.0, y + lift, 0.0), 1.0); }`;
const FRAG = `uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vH;
void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.02) discard;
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
    Object.entries({ size: new T.Vector2(1, 1), ax: 0.5, flip: 1, sway: 0, lean: 0, breath: 0, lift: 0, squash: 1, map: null, tint: new T.Color(0.95, 0.9, 0.94) }).forEach(([k, value]) => { this.u[k] = { value }; });
    this.mesh = new T.Mesh(new T.PlaneGeometry(1, 1, 6, 24), new T.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, side: T.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.shade = blob(); this.root.add(this.shade, this.mesh);
    this.mode = 'idle'; this.modeT = 0; this.t = seed * 3.7; this.speed = 0; this.holdGlass = true; this.lookX = this.lookY = 0; this.eyeY = 1.6;
    if (photosReady(sex)) this.ready(); else { this.mesh.visible = false; this.pending = loadPhotos(sex).then(() => { this.ready(); return true; }).catch(() => false); }
  }

  ready() {
    const q = this.set0 = sets[this.sex]; this.eyeY = q.marks['Eye.L'][1]; this.mesh.visible = true;
    // נקודות גוף במקום שלד
    this.by = {}; this.bones = {}; Object.entries(q.marks).forEach(([n, [x, y]]) => { this.by[n] = n; this.bones[n] = { getWorldPosition: (v) => this.root.getWorldPosition(v).add(new T.Vector3(x, y, 0)) }; });
    this.show('idle');
  }

  dress(av, drunk = this.drunk) { this.drunk = drunk; return Promise.resolve(true); }

  set(mode) { if (this.mode !== mode) { this.mode = mode; this.modeT = 0; } }

  show(want) {
    if (!this.set0 || !photosReady(this.sex)) return;
    const pose = this.set0.poses[want] && texs.has(`${this.sex}_${want}`) ? want : 'idle'; if (pose === this.pose) return; this.pose = pose;
    const m = this.set0.poses[pose]; this.u.map.value = texs.get(`${this.sex}_${pose}`); this.u.size.value.set(m.w, m.h); this.u.ax.value = m.ax; this.u.flip.value = 1; this.pop = 1;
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
    const p = r.origin.clone().addScaledVector(r.direction, k); const m = this.set0.poses[this.pose]; const x = (p.x - o.x) / m.w + m.ax; const y = 1 - (p.y - o.y) / m.h; if (x < 0 || x > 1 || y < 0 || y > 1) return null;
    if (this.aPose !== this.pose) { const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(this.u.map.value.image, 0, 0, 128, 256); this.alpha = g.getImageData(0, 0, 128, 256).data; this.aPose = this.pose; }
    return this.alpha[(Math.min(255, Math.floor(y * 256)) * 128 + Math.min(127, Math.floor(x * 128))) * 4 + 3] > 90 ? { point: p, distance: k } : null;
  }

  headPos(v) { return this.bones.Head.getWorldPosition(v); }

  dispose() { this.root.children.forEach((o) => { o.geometry.dispose(); o.material.dispose(); }); }
}
