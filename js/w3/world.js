// העולם: איים צפים בלילה, שביל אבנים, צמתים, דלת קסמים, מצלמה והזוג
import * as T from '../vendor/three.js';
import { Merger, glowMaterial } from './assets.js';
import { Person } from './person.js';
import { PhotoPerson } from './photo.js';

const C = (h) => new T.Color(h);
const V = (x, y, z) => new T.Vector3(x, y, z);
const TAU = Math.PI * 2;
const GAP = 5.4;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
const M = (x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) => new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), Array.isArray(s) ? V(...s) : V(s, s, s));
function rng(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// אווירה לכל אזור: ערפל, שמיים, אור מלמעלה/מלמטה, אור ירח, אור חם מקומי
const MOOD = [
  { fog: '#241d52', sky: '#ffffff', hemi: '#a79cff', gnd: '#6a4030', key: '#ffe2bd', lamp: '#ffb055', hi: 1.25, ki: 2.1 },
  { fog: '#2b1a57', sky: '#ffd9f4', hemi: '#a48bff', gnd: '#4a2a5a', key: '#ffd3e8', lamp: '#ff7ad0', hi: 1.25, ki: 2.0 },
  { fog: '#0f3340', sky: '#b9ffe9', hemi: '#a9dfe0', gnd: '#4a5a3c', key: '#fff0d4', warm: '#fff0cf', lamp: '#8dffb0', hi: 1.2, ki: 1.9 },
  { fog: '#2a1560', sky: '#d9c4ff', hemi: '#b39bff', gnd: '#3a2a80', key: '#dcd9ff', lamp: '#7fd4ff', hi: 1.35, ki: 1.9 },
  { fog: '#3d0d2b', sky: '#ffb3c4', hemi: '#ff9fb0', gnd: '#5a1626', key: '#ffd2c2', lamp: '#ff5a72', hi: 1.15, ki: 2.0 },
];

function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
  return t;
}

function groundTex(kind) {
  const R = rng(kind * 77 + 5);
  return canvasTex(512, 512, (g, w) => {
    if (kind === 0) { // דק עץ
      for (let i = 0; i < 8; i++) {
        const y = i * 64; const l = 38 + R() * 9;
        g.fillStyle = `hsl(${22 + R() * 6} 42% ${l}%)`; g.fillRect(0, y, w, 64);
        for (let k = 0; k < 26; k++) { g.fillStyle = `hsla(20 45% ${l - 12 + R() * 16}% / .35)`; g.fillRect(R() * w, y + R() * 60, 60 + R() * 200, 1 + R() * 2); }
        g.fillStyle = 'rgba(255,220,170,.16)'; g.fillRect(0, y + 3, w, 2); g.fillStyle = 'rgba(20,8,10,.75)'; g.fillRect(0, y, w, 3);
        const s = R() * w; g.fillRect(s, y, 3, 64); g.fillStyle = 'rgba(20,8,10,.6)'; [12, 48].forEach((d) => { g.beginPath(); g.arc(s + 10, y + d, 2.4, 0, TAU); g.fill(); });
      }
    } else if (kind === 1) { // ריצוף עירוני
      g.fillStyle = '#4b4468'; g.fillRect(0, 0, w, w);
      for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const o = (y % 2) * 64; g.fillStyle = `hsl(${248 + R() * 14} 20% ${35 + R() * 9}%)`; for (const q of [0, -w]) { g.beginPath(); g.roundRect(x * 128 + o + 3 + q, y * 64 + 3, 122, 58, 7); g.fill(); } }
    } else if (kind === 2) { // דשא
      g.fillStyle = '#2f7a45'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 5200; i++) { const x = R() * w; const y = R() * w; g.strokeStyle = `hsl(${118 + R() * 34} ${40 + R() * 22}% ${22 + R() * 20}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 8 - 4, y - 5 - R() * 9); g.stroke(); }
    } else if (kind === 3) { // זכוכית כוכבים
      const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, '#4a3aa8'); gr.addColorStop(0.5, '#6a3fb4'); gr.addColorStop(1, '#4a3aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
      g.strokeStyle = 'rgba(190,220,255,.35)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.strokeRect(i * 128, -4, 128, w + 8); g.strokeRect(-4, i * 128, w + 8, 128); }
      for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + R() * 0.75})`; const s = R() * 2.6; g.beginPath(); g.arc(R() * w, R() * w, s, 0, TAU); g.fill(); }
    } else { // פרקט אדמדם
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = (x + y) % 2; g.save(); g.translate(x * 64 + 32, y * 64 + 32); g.rotate(v ? Math.PI / 2 : 0); for (let k = 0; k < 4; k++) { g.fillStyle = `hsl(${348 + R() * 10} 48% ${25 + R() * 9}%)`; g.fillRect(-32, -32 + k * 16, 64, 15); } g.restore(); }
    }
  }, true);
}

function skyTex() {
  const R = rng(9);
  return canvasTex(2048, 1024, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#0a0826'); gr.addColorStop(0.3, '#1d1552'); gr.addColorStop(0.45, '#4a2a84'); gr.addColorStop(0.52, '#8a3f86'); gr.addColorStop(0.56, '#4d2465'); gr.addColorStop(0.66, '#1e1246'); gr.addColorStop(1, '#0b0820');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { const x = R() * w; const y = h * (0.1 + R() * 0.32); const r = 60 + R() * 150; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `hsla(${230 + R() * 100} 80% 62% / .07)`); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 1300; i++) { const y = Math.pow(R(), 1.1) * h * 0.5; const s = R() < 0.06 ? 1.8 : 0.5 + R() * 0.8; g.fillStyle = `hsla(${R() < 0.5 ? 45 : 225} 90% 92% / ${(0.35 + R() * 0.65) * (1 - y / (h * 0.56))})`; g.beginPath(); g.arc(R() * w, y, s, 0, TAU); g.fill(); }
    const f = g.createLinearGradient(0, h * 0.53, 0, h * 0.64); f.addColorStop(0, 'rgba(30,18,70,0)'); f.addColorStop(1, 'rgba(22,14,54,1)'); g.fillStyle = f; g.fillRect(0, h * 0.53, w, h * 0.12);
  });
}

// קו הרקיע של העיר, חוזר סביב העולם
function cityTex() {
  const R = rng(21);
  return canvasTex(1024, 256, (g, w, h) => {
    for (let layer = 0; layer < 3; layer++) {
      let x = 0; while (x < w) {
        const bw = Math.min(w - x, 24 + R() * 46); const bh = [120, 84, 46][layer] * (0.55 + R() * 0.75); const y = h - bh; g.fillStyle = ['#3a2468', '#281a54', '#190f3a'][layer]; g.fillRect(x, y, bw, bh); if (R() < 0.3) g.fillRect(x + bw / 2 - 1, y - 14, 2, 14);
        for (let yy = y + 7; yy < h - 4; yy += 8) for (let xx = x + 4; xx < x + bw - 5; xx += 7) if (R() < 0.34) { g.fillStyle = `hsla(${R() < 0.78 ? 38 : R() < 0.5 ? 325 : 195} 100% 72% / ${[0.4, 0.65, 0.9][layer]})`; g.fillRect(xx, yy, 3, 4); }
        x += bw;
      }
    }
  }, true);
}

function badge(emoji, kind) {
  return canvasTex(256, 256, (g) => {
    const c = 128;
    const glow = g.createRadialGradient(c, c, 60, c, c, 126); glow.addColorStop(0, kind === 'cur' ? 'rgba(255,190,90,.75)' : 'rgba(150,130,255,.28)'); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, 256, 256);
    const r = 92; const rim = g.createLinearGradient(0, 30, 0, 226);
    if (kind === 'done') { rim.addColorStop(0, '#9dffcf'); rim.addColorStop(1, '#138a5c'); } else if (kind === 'cur') { rim.addColorStop(0, '#fff0b8'); rim.addColorStop(0.5, '#ffb52e'); rim.addColorStop(1, '#a85a06'); } else { rim.addColorStop(0, '#cfc4ff'); rim.addColorStop(1, '#4b3f94'); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(c, c + 7, r, 0, TAU); g.fill();
    g.fillStyle = rim; g.beginPath(); g.arc(c, c, r, 0, TAU); g.fill();
    const face = g.createRadialGradient(c - 20, c - 34, 8, c, c, r); if (kind === 'done') { face.addColorStop(0, '#39d99a'); face.addColorStop(1, '#0d6b49'); } else if (kind === 'cur') { face.addColorStop(0, '#5a48b8'); face.addColorStop(1, '#251a5e'); } else { face.addColorStop(0, '#4a4088'); face.addColorStop(1, '#231c52'); }
    g.fillStyle = face; g.beginPath(); g.arc(c, c, r - 11, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, r - 16, Math.PI * 1.1, Math.PI * 1.75); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = kind === 'next' ? '#d9d0ff' : '#fff'; g.font = `${kind === 'cur' ? 94 : 88}px "Rubik","Noto Color Emoji",system-ui,sans-serif`; if (kind !== 'cur') g.font = `900 92px "Rubik",system-ui,sans-serif`;
    g.fillText(emoji, c, c + 8);
  });
}

// נקודות זוהרות (נורות, גחליליות, ניצוצות) בציור אחד
class Glows {
  constructor() { this.p = []; this.c = []; this.s = []; this.f = []; }

  add(x, y, z, color, size, flick = 0) { const c = C(color); this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.s.push(size); this.f.push(flick); return this; }

  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('size', new T.Float32BufferAttribute(this.s, 1)); g.setAttribute('flick', new T.Float32BufferAttribute(this.f, 1));
    this.mat = new T.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 600 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec3 color; attribute float size; attribute float flick; uniform float t; uniform float k; varying vec3 vC; void main(){ vec3 p=position; float a=1.0; if(flick>0.0){ float h=fract(flick*7.13)*6.28; p.x+=sin(t*0.6+h)*0.5*step(1.0,flick); p.y+=sin(t*0.9+h*2.0)*0.35*step(1.0,flick); a=0.45+0.55*sin(t*(1.4+fract(flick)*2.0)+h);} vec4 m=modelViewMatrix*vec4(p,1.0); float d=-m.z; vC=color*max(a,0.0)*smoothstep(60.0,18.0,d); gl_PointSize=min(size*k/d,260.0); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'varying vec3 vC; void main(){ float r=length(gl_PointCoord-0.5)*2.0; float g=pow(max(0.0,1.0-r),2.4)+0.55*smoothstep(0.2,0.0,r); gl_FragColor=vec4(vC*g,1.0); }',
    });
    this.points = new T.Points(g, this.mat); this.points.frustumCulled = false; this.points.renderOrder = 5;
    return this.points;
  }
}

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    this.r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.r.toneMapping = T.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.12;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFSoftShadowMap;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.8);
    this.scene = new T.Scene(); this.scene.fog = new T.Fog('#241d52', 13, 46);
    this.cam = new T.PerspectiveCamera(36, 1, 0.1, 140);
    this.mode = 'map'; this.t = 0; this.pan = 0; this.panV = 0; this.yaw = 0; this.idle = 9;
    this.insets = { top: 0, bottom: 0 };
    this.players = []; this.walk = null; this.u = 0; this.look = V(0, 1, 0); this.camPos = null;
    this.lights();
    this.sky = new T.Mesh(new T.SphereGeometry(110, 40, 20), new T.MeshBasicMaterial({ map: skyTex(), side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.sky.rotation.y = 0.6; this.scene.add(this.sky);
    const ct = cityTex(); ct.wrapT = T.ClampToEdgeWrapping; ct.repeat.set(9, 1); this.city = new T.Mesh(new T.CylinderGeometry(96, 96, 15, 48, 1, true), new T.MeshBasicMaterial({ map: ct, side: T.BackSide, transparent: true, fog: false, depthWrite: false, toneMapped: false })); this.city.renderOrder = -1; this.scene.add(this.city);
    this.moon = this.makeMoon(); this.scene.add(this.moon);
    this.soloScene();
    this.fps = { n: 0, sum: 0, level: 0 };
  }

  lights() {
    this.hemi = new T.HemisphereLight('#a79cff', '#6a4030', 1.2);
    this.key = new T.DirectionalLight('#ffe2bd', 2); this.key.castShadow = true;
    const s = this.key.shadow; s.mapSize.set(1024, 1024); s.camera.left = -7; s.camera.right = 7; s.camera.top = 9; s.camera.bottom = -7; s.camera.near = 1; s.camera.far = 34; s.bias = -0.0006; s.normalBias = 0.035; s.radius = 4;
    this.rim = new T.DirectionalLight('#8f7bff', 1.5);
    this.lamp = new T.PointLight('#ffb055', 9, 10, 1.6);
    this.scene.add(this.hemi, this.key, this.key.target, this.rim, this.rim.target, this.lamp);
  }

  makeMoon() {
    const t = canvasTex(256, 256, (g) => { const q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,238,196,.95)'); q.addColorStop(0.36, 'rgba(255,226,170,.42)'); q.addColorStop(1, 'rgba(255,210,150,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff3d2'; g.beginPath(); g.arc(128, 128, 52, 0, TAU); g.fill(); g.fillStyle = 'rgba(222,190,140,.42)'; [[110, 112, 13], [146, 140, 17], [122, 156, 9], [150, 102, 7]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }); });
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, depthWrite: false, toneMapped: false })); s.scale.setScalar(22); s.renderOrder = -2; return s;
  }

  // ---------- בניית המפה ----------
  build(rounds) {
    const key = rounds.join(); if (this.builtFor === key) return; this.builtFor = key;
    const N = rounds.reduce((a, b) => a + b, 0) + 1; this.N = N;
    this.nodes = Array.from({ length: N }, (_, i) => V(i === N - 1 ? 0 : 1.55 * Math.sin(i * 0.95 + 0.4), 0, -i * GAP));
    this.curve = new T.CatmullRomCurve3(this.nodes, false, 'centripetal');
    this.zoneOf = []; let a = 0; this.zones = rounds.map((n, z) => { const from = a; a += n; const to = z === rounds.length - 1 ? a : a - 1; for (let i = from; i <= to; i++) this.zoneOf[i] = z; return { from, to, z0: -from * GAP + (z ? GAP / 2 - 0.35 : 4.2), z1: -to * GAP - (z === rounds.length - 1 ? 6 : GAP / 2 - 0.35) }; });
    this.g = new Glows(); this.spin = []; this.arcs = [];
    this.zones.forEach((z, i) => this.zone(i, z));
    this.stones(); this.pads(); this.door();
    this.scene.add(this.g.build());
    this.beamMesh();
  }

  island(i, z) {
    const R = rng(i * 13 + 3); const cz = (z.z0 + z.z1) / 2; const hz = Math.abs(z.z0 - z.z1) / 2; const hx = [4.3, 5.2, 5.3, 3.6, 4.6][i]; const K = 72; const n = i === 0 || i === 4 ? 9 : 5;
    const ring = Array.from({ length: K }, (_, k) => { const a = (k / K) * TAU; const c = Math.cos(a); const s = Math.sin(a); const f = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(s), n), -1 / n); const j = i === 0 || i === 4 ? 1 : 1 + (R() - 0.5) * 0.05; return [c * f * hx * j, s * f * hz * j]; });
    const pos = [0, 0, 0]; const uv = [0, cz * 0.3]; const idx = [];
    ring.forEach(([x, zz]) => { pos.push(x, 0, zz); uv.push(x * 0.3, (zz + cz) * 0.3); });
    for (let k = 0; k < K; k++) idx.push(0, 1 + ((k + 1) % K), 1 + k);
    const top = new T.BufferGeometry(); top.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); top.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); top.setIndex(idx); top.computeVertexNormals();
    const tm = new T.Mesh(top, new T.MeshStandardMaterial({ map: groundTex(i), roughness: i === 3 ? 0.25 : 0.85, emissive: i === 3 ? '#3a2a90' : '#000', emissiveIntensity: 0.35 })); tm.position.z = cz; tm.receiveShadow = true; this.scene.add(tm);
    // צוק מתחת לאי
    const L = [[0, 1.0, 0], [-0.22, 1.015, 0], [-0.5, 0.97, 0.05], [-1.4, 0.82, 0.12], [-2.8, 0.56, 0.2], [-4.6, 0.2, 0.2]]; const cp = []; const cc = []; const ci = []; const edge = C(['#7a4a30', '#5a5078', '#3c8a4e', '#8f7bff', '#7a1f36'][i]); const rock = C(['#4a3558', '#3a2f5e', '#5a4538', '#4a38a0', '#3d1428'][i]);
    L.forEach(([y, s, j], li) => ring.forEach(([x, zz], k) => { const q = j ? 1 + (Math.sin(k * 1.7 + li) + Math.sin(k * 0.61 + li * 2)) * 0.5 * j : 1; cp.push(x * s * q, y + (j ? Math.sin(k * 0.9 + li * 3) * j * 1.6 : 0), zz * lerp(1, s, 0.75) * q); const c = li < 2 ? edge : rock.clone().multiplyScalar(1 - li * 0.1); cc.push(c.r, c.g, c.b); }));
    for (let l = 0; l < L.length - 1; l++) for (let k = 0; k < K; k++) { const k2 = (k + 1) % K; const p = l * K; ci.push(p + k, p + k2, p + K + k, p + k2, p + K + k2, p + K + k); }
    const cl = new T.BufferGeometry(); cl.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); cl.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); cl.setIndex(ci); const flat = cl.toNonIndexed(); flat.computeVertexNormals();
    const cm = new T.Mesh(flat, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })); cm.position.z = cz; this.scene.add(cm);
    return { cz, hz, hx, R };
  }

  // שרשרת נורות בין נקודות
  lights3(m, pts, cols, sag = 0.55, per = 9) {
    const wire = C('#1a1430');
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]; const b = pts[i + 1]; const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= sag * 2; const q = new T.QuadraticBezierCurve3(a, mid, b);
      m.geo(new T.TubeGeometry(q, 12, 0.012, 4, false), new T.Matrix4(), wire);
      for (let k = 0; k < per; k++) { const p = q.getPoint((k + 0.5) / per); const c = cols[(k + i) % cols.length]; m.geo(new T.SphereGeometry(0.055, 8, 6), M(p.x, p.y - 0.06, p.z), C(c), 2.4); this.g.add(p.x, p.y - 0.06, p.z, c, 0.62); }
    }
  }

  // כתם אור על הרצפה
  pool(x, z, r, color, op = 0.5) {
    if (!this.poolTex) this.poolTex = canvasTex(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(0.4, '#777'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
    const p = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: this.poolTex, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: true })); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.012, z); p.renderOrder = 1; this.scene.add(p); return p;
  }

  zone(i, z) {
    const { cz, hz, hx, R } = this.island(i, z); const m = new Merger(); const box = (x, y, zz, w, h, d, c, g = 0, ry = 0) => m.geo(new T.BoxGeometry(w, h, d), M(x, y, zz, ry), C(c), g);
    const side = (k) => (k % 2 ? 1 : -1);
    const cnt = (n, nodes) => Math.round(n * Math.max(1, (z.to - z.from + 1) / nodes)); // כמות קישוטים לפי אורך האזור
    const free = (x, zz, r) => { let best = 9; for (let k = 0; k <= 60; k++) { const p = this.curve.getPoint(k / 60 * 1); best = Math.min(best, Math.hypot(p.x - x, p.z - zz)); } return best > r; };
    if (i === 0) {
      const wood = (s) => ({ c: C({ Wood_Dark: '#6b4128', Cushin: '#ff8f6b', Wood: '#8a5a36', Couch_Blue: '#3f5fc4', Black: '#2a2233', LightMetal: '#2f2846', White: '#ffcf87', Grey: '#d6cfe6', Brown: '#4a3022', Plant_Green: '#58b368' }[s] || '#999'), g: s === 'White' ? 1.7 : 0 });
      m.prop('table', M(2.75, 0, 0.35, 0, 0.66), wood); m.prop('chair', M(3.15, 0, 1.5, Math.PI + 0.3, 0.62), wood); m.prop('chair', M(2.7, 0, -0.9, -0.15, 0.62), wood);
      // כוסות על השולחן
      [['#38b6ff', 2.55, 0.5], ['#ff4d7d', 2.95, 0.15]].forEach(([c, x, zz]) => { m.geo(new T.CylinderGeometry(0.045, 0.035, 0.13, 12), M(x, 0.83, zz), C(c), 0.7); }); m.geo(new T.CylinderGeometry(0.05, 0.05, 0.24, 12), M(2.72, 0.88, -0.02), C('#7a3fd0'), 0.35); m.geo(new T.CylinderGeometry(0.018, 0.04, 0.12, 10), M(2.72, 1.05, -0.02), C('#7a3fd0'), 0.35);
      m.prop('couch', M(-3.15, 0, -1.6, Math.PI / 2, 0.52), wood); m.prop('lamp', M(-3.35, 0, 0.35, 0, 1.9), wood); this.g.add(-3.35, 1.45, 0.35, '#ffb055', 2.6); this.pool(-3.2, 0.4, 2.6, '#ff9a3c');
      m.prop('plantA', M(3.55, 0, -3.1, 0, 1.25), wood); m.prop('plantB', M(-3.6, 0, 2.4, 0, 1.0), wood); m.prop('plantB', M(3.6, 0, 3.2, 1, 0.9), wood); m.prop('plantA', M(-3.5, 0, -4.6, 2, 1.1), wood); m.prop('lamp', M(3.4, 0, -6.4, 0, 1.9), wood); this.g.add(3.4, 1.45, -6.4, '#ffb055', 2.6); this.pool(3.2, -6.4, 2.6, '#ff9a3c'); m.prop('chair', M(3.2, 0, -8.6, -0.9, 0.62), wood); m.prop('plantA', M(-3.4, 0, -9.4, 0.6, 1.2), wood);
      // המשך המרפסת, כשהאזור ארוך
      for (let zz = -12.4, k = 0; zz > z.z1 + 1; zz -= 3.1, k++) { const s = side(k); if (k % 3 === 0) { m.prop('couch', M(s * 3.2, 0, zz, -s * Math.PI / 2, 0.52), wood); } else if (k % 3 === 1) { m.prop('lamp', M(s * 3.35, 0, zz, 0, 1.9), wood); this.g.add(s * 3.35, 1.45, zz, '#ffb055', 2.6); this.pool(s * 3.2, zz, 2.6, '#ff9a3c'); } else { m.prop('table', M(s * 3.0, 0, zz, 0.4, 0.5), wood); m.prop('chair', M(s * 3.3, 0, zz + 1.1, Math.PI, 0.62), wood); } m.prop(k % 2 ? 'plantA' : 'plantB', M(-s * 3.5, 0, zz - 0.8, k, 1.05), wood); }
      // מעקה
      const rail = '#2b2348'; [-1, 1].forEach((s) => { const x = s * (hx - 0.22); box(x, 1.02, cz, 0.09, 0.07, hz * 1.9, '#8a5a36'); box(x, 0.12, cz, 0.05, 0.05, hz * 1.9, rail); for (let zz = -hz * 0.94; zz <= hz * 0.94; zz += 0.3) box(x, 0.56, cz + zz, 0.028, 0.9, 0.028, rail); });
      const ys = 4.5; const posts = []; for (let zz = z.z0 - 1; zz > z.z1; zz -= 4.4) posts.push(zz); [-1, 1].forEach((s) => posts.forEach((zz) => box(s * (hx - 0.22), ys / 2, zz, 0.09, ys, 0.09, '#5a3a26')));
      posts.forEach((zz, k) => { const p = [V(-(hx - 0.22), ys, zz), V(hx - 0.22, ys, posts[k + 1] ?? zz)]; if (k < posts.length - 1) { this.lights3(m, p, ['#ffc061', '#ffd68a', '#ff9d5c'], 0.3, 13); [-1, 1].forEach((s) => this.lights3(m, [V(s * (hx - 0.22), 3.2, zz), V(s * (hx - 0.22), 3.2, posts[k + 1])], ['#ffc061', '#ff9ab0', '#7fd8ff'], 0.36, 8)); } });
    } else if (i === 1) {
      const pal = [['#7a4bb8', '#ffb35c'], ['#c2527e', '#ffd27a'], ['#3b6fb0', '#ff9ad2'], ['#b8683f', '#ffd27a'], ['#4a4fa8', '#7fe0ff']];
      const col = (k) => (s) => { const [a, w] = pal[k % pal.length]; return { Main: { c: C(a) }, Bricks: { c: C(a).lerp(C('#ffffff'), 0.14) }, Dark: { c: C(a).multiplyScalar(0.55) }, White: { c: C('#e8dcf4') }, Light: { c: C('#ead9b8') }, Windows: { c: C('#e8dcf4') }, Glass: { c: C(w), g: 1.15 }, Wood: { c: C('#5a3040') }, DarkWood: { c: C('#4a2636') }, Black: { c: C('#2a2240') } }[s]; };
      let k = 0; for (let zz = z.z0 - 1.9; zz > z.z1 + 0.8; zz -= 3.35) { [-1, 1].forEach((s) => { const h = (k * 7 + (s > 0 ? 3 : 0)) % 3 ? 'houseA' : 'houseC'; m.prop(h, M(s * (hx - 0.35 + (h === 'houseC' ? 0.3 : 0)), 0, zz + (s > 0 ? 0.6 : 0), -s * Math.PI / 2, [1.42, 1.3 + ((k * 5 + (s > 0 ? 1 : 0)) % 3) * 0.12, 1.3]), col(k * 2 + (s > 0 ? 1 : 0))); }); k++; }
      // שלטי ניאון
      const signs = ['BAR', '♥', 'צ׳ייסר', 'לחיים', '★', 'LOVE', 'טקילה', 'KISS']; const nc = ['#ff4fa8', '#ff3b5e', '#4fd8ff', '#ffc94d', '#b98bff', '#ff4fa8', '#7dffb0', '#ff3b5e'];
      signs.forEach((tx, q) => { const tex = canvasTex(256, 128, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 74px "Rubik",system-ui,sans-serif'; g.shadowColor = nc[q]; g.shadowBlur = 26; g.fillStyle = nc[q]; g.strokeStyle = nc[q]; g.lineWidth = 6; g.beginPath(); g.roundRect(14, 12, 228, 104, 24); g.stroke(); g.fillText(tx, 128, 68); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = 0.75; g.fillText(tx, 128, 68); }); const zz = z.z0 - 2.6 - q * 3.3; if (zz < z.z1 + 0.6) return; const s = side(q); const p = new T.Mesh(new T.PlaneGeometry(1.7, 0.85), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); p.position.set(s * (hx - 1.95), 2.55 + (q % 2) * 0.55, zz); p.rotation.y = -s * 0.55; this.scene.add(p); this.pool(s * (hx - 2.3), zz, 2.1, nc[q], 0.4); });
      for (let zz = z.z0 - 1; zz > z.z1; zz -= 6.6) [-1, 1].forEach((s) => { const x = s * 2.95; const q = zz - (s > 0 ? 3.3 : 0); if (q < z.z1 + 0.5) return; m.prop('street', M(x, 0, q, s > 0 ? 0 : Math.PI, 2.5), (n) => ({ c: C(n.startsWith('Green') ? '#2c2350' : '#ffd38a'), g: n.startsWith('Green') ? 0 : 1.8 })); this.g.add(x, 2.45, q, '#ffc46b', 1.8); this.pool(x, q, 1.7, '#ffb35c', 0.42); });
    } else if (i === 2) {
      const gr = (h, l) => (s) => ({ c: s === 'Wood' ? C('#8a5a44') : s === 'Rock' ? C('#7f86a8') : s === 'Berry' ? C('#ff4f7a') : s === 'Cyan' ? C('#ff7ac2') : s === 'Yellow' ? C('#ffe07a') : s === 'Coconuts' ? C('#6b4230') : new T.Color().setHSL(h, 0.5, s === 'DarkGreen' ? l * 0.72 : l), g: s === 'Cyan' ? 0.5 : 0 });
      let k = 0; for (let zz = z.z0 - 1.2; zz > z.z1 + 0.6; zz -= 1.55) { const s = side(k); const x = s * (2.9 + R() * 1.7); if (free(x, zz, 1.6)) m.prop(k % 4 === 3 ? 'tree' : k % 2 ? 'palmA' : 'palmB', M(x, 0, zz, R() * TAU, 1.02 + R() * 0.4), gr(0.36 + R() * 0.09, 0.3)); k++; }
      for (let q = 0; q < cnt(46, 4); q++) { const x = (R() - 0.5) * 2 * (hx - 0.6); const zz = cz + (R() - 0.5) * 2 * (hz - 0.7); if (!free(x, zz, 1.35)) continue; const n = ['fern', 'flower', 'grass', 'bush', 'fern', 'flower', 'rockA', 'rockB'][q % 8]; m.prop(n, M(x, 0, zz, R() * TAU, n === 'bush' ? 0.55 + R() * 0.25 : 0.8 + R() * 0.5), gr(0.33 + R() * 0.12, 0.33)); }
      // פטריות זוהרות
      for (let q = 0; q < cnt(16, 4); q++) { const s = side(q); const x = s * (1.75 + R() * 1.6); const zz = z.z0 - 1 - R() * (hz * 2 - 2); if (!free(x, zz, 1.3)) continue; const h = 0.22 + R() * 0.4; const c = ['#5ff0ff', '#c58bff', '#7dffb0'][q % 3]; m.geo(new T.CylinderGeometry(0.035, 0.06, h, 8), M(x, h / 2, zz), C('#e9e2ff'), 0.25); m.geo(new T.SphereGeometry(0.17 + h * 0.18, 14, 8, 0, TAU, 0, Math.PI / 2), M(x, h - 0.02, zz, 0, [1, 0.75, 1]), C(c), 0.95); this.g.add(x, h + 0.05, zz, c, 1.25); this.pool(x, zz, 0.9, c, 0.35); }
      for (let q = 0; q < 46; q++) this.g.add((R() - 0.5) * 9, 0.5 + R() * 2.8, cz + (R() - 0.5) * 2 * hz, R() < 0.7 ? '#d9ff7a' : '#7affd9', 0.34, 1 + R() * 5);
    } else if (i === 3) {
      const gm = (c, g) => () => ({ c: C(c), g });
      const gn = cnt(16, 3); for (let q = 0; q < gn; q++) { const s = side(q); const zz = z.z0 - 0.8 - (q / gn) * (hz * 2 - 1.4); const x = s * (hx - 0.55 - R() * 0.4); const sc = 0.3 + R() * 0.4; m.prop(q % 3 ? 'gemP' : 'gemB', M(x, 0.42 * sc * 2.2, zz, R() * 3, sc, (R() - 0.5) * 0.5, (R() - 0.5) * 0.5), gm(q % 3 ? '#c66bff' : '#5fd0ff', 0.75)); this.g.add(x, 0.6 * sc, zz, q % 3 ? '#c66bff' : '#5fd0ff', 1.3); this.pool(x, zz, 1.1, q % 3 ? '#a04bff' : '#4fb8ff', 0.4); }
      for (let q = 0; q < cnt(12, 3); q++) { const s = side(q); m.prop('cloud', M(s * (hx + 1.6 + R() * 3.5), -1.6 + R() * 1.4, z.z0 - R() * hz * 2, R() * 3, 0.75 + R() * 0.7), gm('#cfc2ff', 0.28)); }
      const fn = cnt(9, 3); for (let q = 0; q < fn; q++) { const st = this.floaty(q % 2 ? 'heart' : 'star', q % 2 ? '#ff5c8f' : '#ffd05c', 0.24 + R() * 0.14); st.position.set(side(q) * (2.3 + R() * 1.6), 1.7 + R() * 1.9, z.z0 - 1 - (q / fn) * (hz * 2 - 2)); st.userData.y = st.position.y; }
      for (let q = 0; q < 60; q++) this.g.add((R() - 0.5) * 13, -1 + R() * 6, cz + (R() - 0.5) * 2.2 * hz, ['#ffffff', '#bfe0ff', '#ffd9f4'][q % 3], 0.24 + R() * 0.22, 0.1 + R() * 0.8);
      // קשתות אור
      this.nodes.slice(z.from, z.to + 1).forEach((p, k) => { const a = new T.Mesh(new T.TorusGeometry(2.25, 0.045, 8, 40, Math.PI), new T.MeshBasicMaterial({ color: ['#7fd4ff', '#ff8fd0', '#c49bff'][k % 3], transparent: true, toneMapped: false })); a.position.set(p.x, 0, p.z - GAP / 2); this.scene.add(a); this.arcs.push(a); });
    } else {
      const v = (c, g = 0) => (s) => ({ c: s === 'LightMetal' ? C('#d9a441') : s === 'Black' ? C('#2a1018') : C(c), g });
      for (let zz = z.z0 - 1.6, k = 0; zz > z.z1 + 1; zz -= 5.2, k++) { [-1, 1].forEach((s) => m.prop('curtain', M(s * (hx - 0.35), 0, zz, -s * Math.PI / 2, [1.1, 0.82, 1]), v('#b3173a'))); m.prop('couch', M((k % 2 ? 1 : -1) * 3.5, 0, zz - 2.5, (k % 2 ? -1 : 1) * Math.PI / 2, 0.5), v('#c22048')); }
      // נרות
      const cn = cnt(46, 4); for (let q = 0; q < cn; q++) { const s = side(q); const zz = z.z0 - 0.7 - (q / cn) * (hz * 2 - 1.6); const p = this.curve.getPoint(Math.max(0, Math.min(1, -zz / GAP / (this.N - 1)))); const x = p.x + s * (1.75 + R() * 0.5); const h = 0.1 + R() * 0.26; m.geo(new T.CylinderGeometry(0.05, 0.055, h, 9), M(x, h / 2, zz), C('#ffe3cf'), 0.25); m.geo(new T.SphereGeometry(0.026, 6, 6), M(x, h + 0.045, zz, 0, [1, 1.8, 1]), C('#ffc35c'), 3); this.g.add(x, h + 0.06, zz, '#ff9a3c', 0.6, 0.1 + R() * 0.8); }
      // עלי ורדים
      for (let q = 0; q < 170; q++) { const x = (R() - 0.5) * 6; const zz = cz + (R() - 0.5) * 2 * hz * 0.95; m.geo(new T.CircleGeometry(0.055 + R() * 0.03, 6), M(x, 0.03 + R() * 0.01, zz, R() * 6, [1, 0.7, 1], -Math.PI / 2 + (R() - 0.5) * 0.5), C(R() < 0.6 ? '#ff2f57' : '#ff7a9a'), 0.22); }
      for (let q = 0; q < 14; q++) { const st = this.floaty('heart', q % 3 ? '#ff3b62' : '#ff8fb0', 0.13 + R() * 0.2); st.position.set((R() < 0.5 ? -1 : 1) * (1.9 + R() * 2.2), 1.5 + R() * 2.1, z.z0 - 1 - (q / 14) * (hz * 2 - 3)); st.userData.y = st.position.y; }
      const lp = []; for (let zz = z.z0 - 1, k = 0; zz > z.z1 + 4; zz -= 4, k++) lp.push(V(side(k) * (hx - 0.3), 4.3, zz)); this.lights3(m, lp, ['#ff4f6e', '#ff9ab0'], 0.35, 12);
    }
    // גשר לאי הבא
    if (i < this.zones.length - 1) { const nz = this.zones[i + 1]; const a = z.z1 + 0.25; const b = nz.z0 - 0.25; const u = -((a + b) / 2) / GAP; const x = this.at(u).x; for (let zz = a; zz > b; zz -= 0.27) box(x, 0.0, zz, 2.5, 0.09, 0.22, '#8a5a36'); }
    const mesh = new T.Mesh(m.build(), this.gmat || (this.gmat = glowMaterial())); mesh.castShadow = true; mesh.receiveShadow = true; this.scene.add(mesh); z.mesh = mesh;
  }

  floaty(name, color, s) { const m = new Merger(); m.prop(name, M(), () => ({ c: C(color), g: 0.55 })); const g = this[`_${name}${color}`] || (this[`_${name}${color}`] = m.build()); const o = new T.Mesh(g, this.gmat || (this.gmat = glowMaterial())); o.scale.setScalar(s); o.userData.ph = this.spin.length * 1.3; this.spin.push(o); this.scene.add(o); return o; }

  // נקודה על השביל לפי מספר צומת (שבר מותר)
  at(n) { const k = Math.max(0, Math.min(this.N - 1, n)); return this.curve.getPoint(k / (this.N - 1)); }

  tan(n) { const a = this.at(Math.max(0, n - 0.05)); const b = this.at(Math.min(this.N - 1, n + 0.05)); return b.sub(a).setY(0).normalize(); }

  stones() {
    const s = new T.Shape(); const w = 0.5; const h = 0.19; const r = 0.12; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
    const g = new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 2 }); g.rotateX(-Math.PI / 2);
    const list = []; for (let n = 0; n < this.N - 1; n++) { for (let k = 0; k < 10; k++) { const u = n + (k + 0.5) / 10; const d = Math.min(u - n, n + 1 - u) * GAP; if (d > 1.18) list.push(u); } }
    this.stoneU = list; this.stone = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.6 }), list.length); this.stone.receiveShadow = true;
    list.forEach((u, i) => { const p = this.at(u); const t = this.tan(u); this.stone.setMatrixAt(i, M(p.x, 0.03, p.z, Math.atan2(t.x, t.z), [1 + Math.sin(i * 3.1) * 0.07, 1, 1])); }); this.stone.frustumCulled = false; this.scene.add(this.stone);
  }

  pads() {
    const N = this.N; const pts = [[0, 0.1], [1.0, 0.1], [1.05, 0.085], [1.16, 0.085], [1.2, 0.05], [1.2, 0]].map(([x, y]) => new T.Vector2(x, y)).reverse();
    this.pad = new T.InstancedMesh(new T.LatheGeometry(pts, 40), new T.MeshStandardMaterial({ roughness: 0.45 }), N); this.ring = new T.InstancedMesh(new T.TorusGeometry(1.1, 0.032, 8, 48).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ toneMapped: false }), N);
    this.nodes.forEach((p, i) => { this.pad.setMatrixAt(i, M(p.x, 0, p.z)); this.ring.setMatrixAt(i, M(p.x, 0.1, p.z)); }); [this.pad, this.ring].forEach((o) => { o.frustumCulled = false; this.scene.add(o); }); this.pad.receiveShadow = true;
    this.tDone = badge('✓', 'done'); this.tNext = badge('?', 'next'); this.badges = this.nodes.slice(0, -1).map((p) => { const s = new T.Sprite(new T.SpriteMaterial({ map: this.tNext, transparent: true, depthWrite: false, fog: true, toneMapped: false })); s.position.set(p.x, 1.1, p.z); s.scale.setScalar(1.25); this.scene.add(s); return s; });
  }

  beamMesh() {
    const g = new T.CylinderGeometry(1.08, 1.12, 2.6, 40, 1, true); this.beam = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: C('#ffb547') }, a: { value: 0.3 } }, vertexShader: 'varying float y; varying float f; void main(){ y=uv.y; f=abs(normalize(normalMatrix*normal).z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 c; uniform float a; varying float y; varying float f; void main(){ gl_FragColor=vec4(c*pow(1.0-y,2.2)*a*smoothstep(0.0,0.75,f),1.0); }' })); this.beam.renderOrder = 4; this.scene.add(this.beam);
  }

  door() {
    const g = this.doorG = new T.Group(); const p = this.nodes[this.N - 1]; g.position.set(p.x, 0, p.z - 2.1); this.scene.add(g);
    const W = 1.15; const H = 2.35; const arch = (w, h) => { const s = new T.Shape(); s.moveTo(-w, 0); s.lineTo(w, 0); s.lineTo(w, h); s.absarc(0, h, w, 0, Math.PI, false); s.lineTo(-w, 0); return s; };
    const outer = arch(W + 0.32, H); const hole = arch(W, H); outer.holes.push(new T.Path(hole.getPoints(24).reverse()));
    const gold = new T.MeshStandardMaterial({ color: '#e2a63c', roughness: 0.32, metalness: 0.25, emissive: '#7a3d08', emissiveIntensity: 0.35 }); const frame = new T.Mesh(new T.ExtrudeGeometry(outer, { depth: 0.34, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 28 }), gold); frame.position.z = -0.2; frame.castShadow = true; g.add(frame);
    // האור שמאחורי הדלת
    this.portal = new T.Mesh(new T.ShapeGeometry(arch(W, H), 28), new T.ShaderMaterial({ uniforms: { t: { value: 0 }, o: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'varying vec2 p; uniform float t; uniform float o; void main(){ vec2 q=p-vec2(0.0,1.5); float r=length(q*vec2(1.0,0.72)); float a=atan(q.y,q.x); float s=0.5+0.5*sin(a*3.0+r*7.0-t*2.2); vec3 c=mix(vec3(1.0,0.93,0.82),vec3(1.0,0.22,0.42),smoothstep(0.1,1.1,r+s*0.22)); c=mix(c,vec3(0.45,0.03,0.25),smoothstep(0.9,1.9,r)); gl_FragColor=vec4(c*(0.75+o*0.9),1.0); }' })); this.portal.position.z = -0.12; g.add(this.portal);
    const red = new T.MeshStandardMaterial({ color: '#c4163a', roughness: 0.42, emissive: '#4a0512', emissiveIntensity: 0.55 }); const inset = new T.MeshStandardMaterial({ color: '#8f0f2b', roughness: 0.5, emissive: '#3a0410', emissiveIntensity: 0.5 });
    this.leaves = [-1, 1].map((s) => {
      const piv = new T.Group(); piv.position.set(s * W, 0, 0.02); const sh = new T.Shape(); const w = W - 0.012; if (s < 0) { sh.moveTo(0, 0.03); sh.lineTo(w, 0.03); sh.lineTo(w, H + W); sh.absarc(W, H, W, Math.PI / 2, Math.PI, false); sh.lineTo(0, 0.03); } else { sh.moveTo(0, 0.03); sh.lineTo(0, H); sh.absarc(-W, H, W, 0, Math.PI / 2, false); sh.lineTo(-w, 0.03); sh.lineTo(0, 0.03); }
      const leaf = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false, curveSegments: 20 }), red); leaf.castShadow = true; piv.add(leaf);
      [[0.62, 0.72], [1.72, 1.02]].forEach(([y, h]) => { const b = new T.Mesh(new T.BoxGeometry(0.72, h, 0.05), inset); b.position.set(-s * W * 0.5, y + 0.05, 0.095); piv.add(b); const f = new T.Mesh(new T.TorusGeometry(0.5, 0.018, 4, 4), gold); f.rotation.z = Math.PI / 4; f.scale.set(0.72 / 0.707, h / 0.707, 1); f.position.set(-s * W * 0.5, y + 0.05, 0.125); f.geometry.rotateZ(0); piv.add(f); f.rotation.z = 0; f.geometry.rotateZ(Math.PI / 4); });
      const knob = new T.Mesh(new T.SphereGeometry(0.07, 14, 10), gold); knob.position.set(-s * (W - 0.13), 1.22, 0.17); piv.add(knob); g.add(piv); piv.userData.s = s; return piv;
    });
    const hm = new Merger(); hm.prop('heart', M(), () => ({ c: C('#ff3b62'), g: 0.9 })); this.doorHeart = new T.Mesh(hm.build(), this.gmat || (this.gmat = glowMaterial())); this.doorHeart.scale.setScalar(0.42); this.doorHeart.position.set(0, H + W + 0.42, 0.1); g.add(this.doorHeart);
    this.doorGlow = new T.PointLight('#ff5a7a', 0, 14, 1.4); this.doorGlow.position.set(0, 1.8, 1.4); g.add(this.doorGlow); this.g.add(p.x, H + W + 0.45, p.z - 1.9, '#ff4f78', 3.2); this.doorPool = this.pool(p.x, p.z + 0.2, 3.4, '#ff4f6e', 0.5); this.doorOpen = 0;
    const R = rng(4); const sp = []; for (let i = 0; i < 90; i++) sp.push([R() * TAU, 0.5 + R() * 2.4, R()]); this.spark = sp; const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(270), 3)); this.sparkPts = new T.Points(sg, new T.PointsMaterial({ color: '#ffd9a0', size: 0.09, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, map: this.poolTex, toneMapped: false })); this.sparkPts.frustumCulled = false; g.add(this.sparkPts);
  }

  // ---------- סצנת עורך הדמות ----------
  soloScene() {
    const s = this.solo = new T.Scene(); s.background = canvasTex(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#2b2166'); q.addColorStop(0.6, '#5a3a94'); q.addColorStop(1, '#2a1c58'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
    s.add(new T.HemisphereLight('#cfc4ff', '#7a4a50', 1.7)); const k = new T.DirectionalLight('#ffe6c6', 2.7); k.position.set(2.4, 4, 4.4); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -2, right: 2, top: 2.6, bottom: -1, near: 0.5, far: 12 }); k.shadow.normalBias = 0.02; s.add(k); const r = new T.DirectionalLight('#8f7bff', 1.3); r.position.set(-3, 2.5, -3); s.add(r);
    const base = new T.Mesh(new T.CylinderGeometry(0.86, 0.96, 0.14, 48), new T.MeshStandardMaterial({ color: '#3a2d80', roughness: 0.4 })); base.position.y = -0.07; base.receiveShadow = true; const ring = new T.Mesh(new T.TorusGeometry(0.88, 0.022, 8, 64), new T.MeshBasicMaterial({ color: '#ffb547', toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; s.add(base, ring);
    this.soloCam = new T.PerspectiveCamera(30, 1, 0.1, 30); this.soloYaw = 0; this.soloHead = 0;
  }

  // ---------- שחקנים ----------
  setPlayers(list) {
    list.forEach((o, i) => { const sig = JSON.stringify(o); let p = this.players[i]; if (p && (p.sex !== o.sex || !!p.photo !== !!o.photo || (o.photo && p.rev !== o.rev))) { p.root.removeFromParent(); p.dispose(); p = null; } if (!p) { p = this.players[i] = new (o.photo ? PhotoPerson : Person)(o.sex, o.av, o.drunk, i + 1); p.sig = sig; p.rev = o.rev; p.root.userData.person = 1; if (this.mode === 'solo') { if (this.opt.p === i) this.solo.add(p.root); } else { this.scene.add(p.root); this.place(); } } else if (p.sig !== sig) { p.pending = p.dress(o.av, o.drunk); p.sig = sig; } });
  }

  setJourney({ pos, shown, emoji, react }) {
    const same = this.pos === pos && this.emoji === emoji; this.pos = pos; this.emoji = emoji;
    if (!same) this.paint(shown != null && shown < pos ? shown : pos);
    if (shown != null && shown < pos && !(this.walk && this.walk.to === pos)) {
      this.u = shown; this.walk = { from: shown, to: pos, d: react ? 2.6 : 0.5, react }; this.pan = 0; this.camPos = null;
    } else if (!this.walk || this.walk.to !== pos) { this.u = pos; this.walk = null; this.pan = 0; if (react) this.react = { ...react, t: 3.4 }; }
    this.place();
  }

  // צבעי צמתים, אבנים ותגים
  paint(cur) {
    const done = C('#ffb74d'); const fut = C('#8d83c4'); const c = new T.Color();
    this.nodes.forEach((_, i) => { const z = this.zoneOf[i]; const zc = C(['#ffb547', '#ff6fc4', '#5df0a5', '#8fc8ff', '#ff5a78'][z]); this.pad.setColorAt(i, i < cur ? C('#4a8f74') : i === cur ? C('#6d57d8') : c.copy(zc).lerp(C('#3a3170'), 0.72)); this.ring.setColorAt(i, i < cur ? C('#46e0a0') : i === cur ? C('#ffd27a') : zc.multiplyScalar(0.62)); }); this.pad.instanceColor.needsUpdate = true; this.ring.instanceColor.needsUpdate = true;
    this.stoneU.forEach((u, i) => this.stone.setColorAt(i, u < cur ? done : fut)); this.stone.instanceColor.needsUpdate = true;
    if (this.emoji && this.emoji !== this.curE) { if (this.curTex) this.curTex.dispose(); this.curTex = badge(this.emoji, 'cur'); this.curE = this.emoji; }
    this.badges.forEach((b, i) => { if (i === this.pos && this.emoji) { b.material.map = this.curTex; b.scale.setScalar(1.2); } else { const d = i < Math.max(cur, Math.min(this.pos, cur + 1)); b.material.map = d ? this.tDone : this.tNext; b.scale.setScalar(d ? 0.72 : 0.95); } });
    this.painted = cur;
  }

  place() {
    if (!this.players[0] || !this.players[1] || !this.nodes || this.mode === 'solo') return;
    const c = this.at(this.u); const t = this.tan(this.u); const n = V(-t.z, 0, t.x); if (n.x < 0) n.negate(); const w = this.walkK || 0; const nx = V(1, 0, 0).lerp(n, w).normalize();
    this.players.forEach((p, i) => {
      const s = i ? -1 : 1; const d = this.sepNow ?? 0.5; p.root.position.set(c.x + nx.x * s * d, 0.1 * (1 - w) + 0.055 * w, c.z + nx.z * s * d + (1 - w) * 0.12);
      if (p.drunk && w) { const wob = Math.sin(this.t * 2.1 + i * 2) * 0.07 * p.drunk * w; p.root.position.x += nx.x * wob; p.root.position.z += nx.z * wob; }
      const face = Math.atan2(t.x, t.z); const idle = -s * 0.2 + (this.yaw || 0) * 0.5; let a = idle; if (w > 0) { let df = face - idle; df = Math.atan2(Math.sin(df), Math.cos(df)); if (s < 0 && df > 0) df -= 0; a = idle + df * smooth(w); } p.root.rotation.y = a; if (p.root.parent !== this.scene) this.scene.add(p.root);
    });
  }

  setMode(mode, opt = {}) {
    const prev = this.mode; this.mode = mode; this.opt = opt; this.camPos = null; this.solo.children.filter((o) => o.userData.person).forEach((o) => this.solo.remove(o)); this.pan = 0; this.yaw = 0;
    this.players.forEach((p) => { p.holdGlass = true; p.speed = 0; p.root.userData.person = 1; p.root.visible = true; p.set('idle'); });
    if (mode === 'solo') { const p = this.players[opt.p]; this.solo.add(p.root); p.root.position.set(0, 0, 0); p.root.rotation.y = 0; this.soloYaw = opt.front ? 0 : 0.25; this.soloHead = 0; if (opt.bare) p.holdGlass = false; } else if (this.nodes) { if (this.pos != null && !this.walk) this.u = this.pos; this.walkK = 0; this.sepNow = mode === 'duo' ? 0.46 : 0.5; this.place(); }
    if (mode === 'door') { this.cine = { t: 0, u0: this.u, done: opt.onDone }; this.walk = null; this.players.forEach((p, i) => { p.holdGlass = false; p.inner = i ? 'R' : 'L'; p.set('hold'); }); this.sepNow = 0.36; this.u = this.N - 1; this.walkK = 1; this.place(); } else if (prev === 'door') this.setDoor(0);
  }

  setDoor(k) { this.doorOpen = k; this.leaves.forEach((l) => { l.rotation.y = l.userData.s * -1.95 * k; }); this.doorGlow.intensity = 6 + k * 60; this.portal.material.uniforms.o.value = k; }

  resize(w, h, insets) {
    if (insets) this.insets = insets; this.w = Math.max(1, w); this.h = Math.max(1, h); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false);
    [this.cam, this.soloCam].forEach((c) => { c.aspect = this.w / this.h; }); this.soloCam.updateProjectionMatrix(); this.camPos = null; if (this.g?.mat) this.g.mat.uniforms.k.value = (this.h * this.dpr) / (2 * Math.tan((this.cam.fov * Math.PI) / 360));
  }

  mood(z, dt, snap) {
    const m = MOOD[z]; const k = snap ? 1 : 1 - Math.exp(-dt * 1.6); this._c = this._c || new T.Color(); const L = (c, h) => c.lerp(this._c.set(h), k);
    L(this.scene.fog.color, m.fog); L(this.sky.material.color, m.sky); this.city.material.color.copy(this.sky.material.color); L(this.hemi.color, m.hemi); L(this.hemi.groundColor, m.gnd); L(this.key.color, m.key); L(this.lamp.color, m.warm || '#ffd9a8'); this.hemi.intensity = lerp(this.hemi.intensity, m.hi, k); this.key.intensity = lerp(this.key.intensity, m.ki, k); if (this.beam) L(this.beam.material.uniforms.c.value, m.lamp);
  }

  // ---------- לולאה ----------
  frame(dt) {
    dt = Math.min(dt, 0.05); this.t += dt; const t = this.t;
    if (this.mode === 'solo') {
      const p = this.players[this.opt.p]; p.update(dt); p.root.rotation.y = this.soloYaw; const f = this.soloHead += ((this.opt.focus === 'head' ? 1 : 0) - this.soloHead) * (1 - Math.exp(-dt * 6)); const asp = this.w / this.h; const dist = lerp(Math.max(3.8, 2.4 / Math.max(0.3, asp)), 1.45, f); this.soloCam.position.set(0, lerp(1.25, p.eyeY + 0.05, f), dist); this.soloCam.lookAt(0, lerp(0.95, p.eyeY - 0.06, f), 0); this.r.render(this.solo, this.soloCam); return;
    }
    if (!this.nodes) return;
    const P = this.players; let speed = 0;
    if (this.mode === 'door') this.cinema(dt);
    else if (this.walk) {
      const w = this.walk;
      if (w.d > 0) { w.d -= dt; if (w.react) P.forEach((p, i) => p.set(w.react.w == null ? 'cheer' : i === w.react.w ? 'cheer' : 'sad')); } else {
        if (w.t == null) { w.t = 0; const d = (w.to - w.from) * GAP; w.dur = Math.max(1.6, Math.min(6, d / 2.0)); if (this.onWalk) this.onWalk(true); }
        w.t += dt; const k = Math.min(1, w.t / w.dur); const e = k < 0.12 ? (k * k) / 0.2112 : k > 0.88 ? 1 - ((1 - k) * (1 - k)) / 0.2112 : (k - 0.06) / 0.88; const nu = lerp(w.from, w.to, Math.max(0, Math.min(1, e))); speed = ((nu - this.u) * GAP) / Math.max(dt, 0.001); this.u = nu; this.walkK = Math.min(1, w.t / 0.35, (w.dur - w.t) / 0.3 + 0.001); P.forEach((p) => { p.speed = speed; p.set('walk'); });
        const near = Math.floor(this.u + 0.15); if (near !== this.painted && near <= w.to) this.paint(near);
        if (k >= 1) { this.walk = null; this.walkK = 0; this.u = w.to; this.paint(w.to); P.forEach((p) => p.set('idle')); if (this.onWalk) this.onWalk(false); }
      }
      this.place();
    } else if (this.react) { this.react.t -= dt; const r = this.react; P.forEach((p, i) => p.set(r.w == null ? 'cheer' : i === r.w ? 'cheer' : 'sad')); if (r.t <= 0) { this.react = null; P.forEach((p) => p.set('idle')); } this.place(); } else if (this.mode !== 'door') this.place();
    // מבט אחד לשני מדי פעם
    const flirt = Math.max(0, Math.sin(t * 0.5) - 0.35) * 1.5; P.forEach((p, i) => { p.lookX = -7; p.lookY = (i ? 1 : -1) * Math.min(1, flirt) * 34; p.update(dt); });
    // חזרה אוטומטית אחרי גרירה
    this.idle += dt; if (!this.drag) { this.pan += this.panV * dt; this.panV *= Math.exp(-dt * 4); if (this.idle > 5) { this.pan *= Math.exp(-dt * 2.4); this.yaw *= Math.exp(-dt * 2.4); } } this.pan = Math.max(-this.u, Math.min(this.N - 1 - this.u, this.pan));
    if (this.mode !== 'door') this.camera(dt);
    const f = this.at(this.u); const vz = Math.max(0, Math.min(this.N - 1, Math.round(this.u + this.pan))); this.mood(this.zoneOf[vz] ?? 0, dt, this.t < 0.2 || this.snap); this.snap = false;
    const cp = this.cam.position; this.sky.position.copy(cp); this.city.position.set(cp.x, cp.y + 3.2, cp.z); const fc = this.pan ? this.at(this.u + this.pan) : f; this.moon.position.set(cp.x + 8, cp.y + 12, cp.z - 82);
    this.key.position.set(fc.x + 4.5, 11, fc.z + 6.5); this.key.target.position.set(fc.x, 0, fc.z - 1.5); this.rim.position.set(fc.x - 5, 6, fc.z - 8); this.rim.target.position.set(fc.x, 1, fc.z); this.lamp.position.set(f.x + 0.3, 2.7, f.z + 1.5);
    // אזורים רחוקים לא מצוירים
    this.zones.forEach((z) => { const a = cp.z - z.z0; const b = cp.z - z.z1; z.mesh.visible = b > -1 && a < 42; });
    this.arcs.forEach((a) => { const d = fc.z - a.position.z; a.material.opacity = Math.max(0, Math.min(1, (d - 0.3) / 1.5)) * 0.9; a.visible = a.material.opacity > 0.01; });
    // פרטים חיים
    this.spin.forEach((o) => { o.rotation.y = t * 0.8 + o.userData.ph; o.position.y = o.userData.y + Math.sin(t * 1.2 + o.userData.ph) * 0.14; }); if (this.g.mat) this.g.mat.uniforms.t.value = t; this.portal.material.uniforms.t.value = t; this.doorHeart.rotation.y = Math.sin(t * 1.1) * 0.5; this.doorHeart.scale.setScalar(0.42 * (1 + Math.max(0, Math.sin(t * 4.2)) * 0.09));
    const calm = this.mode === 'duo' || this.mode === 'door'; this.badges.forEach((b, i) => { const n = this.nodes[i]; const cur = i === this.pos; const ahead = f.z - n.z; const here = Math.abs(ahead) < 1.2; b.visible = !(calm && ahead < GAP * 0.6) && (cur ? true : !here) && (this.pan < -0.2 || ahead > -1.2); b.position.y = (cur && here && !this.walk ? 2.55 : i < this.pos ? 0.62 : 1.05) + Math.sin(t * 1.9 + i) * 0.06; b.position.x = n.x; });
    const cn = this.at(this.painted ?? 0); this.beam.position.set(cn.x, 1.38, cn.z); this.beam.material.uniforms.a.value = 0.26 + Math.sin(t * 2.6) * 0.07; this.beam.visible = this.mode === 'map';
    if (this.mode !== 'door' && this.doorOpen === 0) this.setDoor(0.0);
    this.r.render(this.scene, this.cam); this.measure(dt);
  }

  camera(dt) {
    const u = this.u + this.pan; const c = this.at(u); const far = this.w / this.h; const duo = this.mode === 'duo'; let dist; let hgt; let ly;
    if (duo) { dist = Math.max(3.9, 3.1 / Math.min(1.2, far) + 1.2); hgt = 1.75; ly = 1.12; } else { const usable = 1 - (this.insets.top + this.insets.bottom) / this.h; dist = Math.max(6.6, 4.1 / Math.max(0.42, far)) / Math.max(0.62, Math.min(1, usable * 1.35)); hgt = 2.75; ly = 1.62; }
    if (this.w > this.h) dist = duo ? 4.6 : 7.4;
    const yw = this.yaw; const want = V(c.x * 0.72 + Math.sin(yw) * dist, hgt, c.z + Math.cos(yw) * dist); const look = V(c.x * 0.86, ly, c.z - (duo ? 0 : 0.9));
    const k = this.camPos ? 1 - Math.exp(-dt * (this.walk ? 5 : 9)) : 1; if (!this.camPos) { this.camPos = want.clone(); this.look.copy(look); this.snap = true; } this.camPos.lerp(want, k); this.look.lerp(look, k);
    this.cam.position.copy(this.camPos); this.cam.lookAt(this.look);
    // המרכז הפנוי של המסך הוא בין הכרטיס למטה לפס למעלה
    const off = duo ? 0 : (this.insets.bottom - this.insets.top) / 2; this.cam.fov = 36; if (Math.abs(off) > 1) this.cam.setViewOffset(this.w, this.h, 0, off, this.w, this.h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix();
  }

  cinema(dt) {
    const c = this.cine; c.t += dt; const t = c.t; const p = this.nodes[this.N - 1]; const dz = this.doorG.position.z;
    const open = smooth((t - 0.9) / 1.3); this.setDoor(Math.max(0.0001, open)); const go = smooth((t - 1.6) / 1.9); const z = lerp(p.z + 0.55, dz - 0.45, go); const sp = go > 0.001 && go < 0.999 ? 1 : 0; this.walkK = 1;
    this.players.forEach((q, i) => { const s = i ? -1 : 1; q.speed = sp; q.lookIn = t < 1.5 ? 42 : 12; q.set('hold'); q.root.position.set(p.x + s * lerp(0.37, 0.33, go), 0.1, z); q.root.rotation.y = Math.PI; q.root.visible = go < 0.985; });
    const k = smooth(t / 3.5); const far = this.w / this.h; const d = Math.max(5.4, 3.3 / Math.max(0.42, far)); this.cam.clearViewOffset(); this.cam.fov = 36; this.cam.position.set(p.x + lerp(0.9, 0, k), lerp(1.9, 1.6, k), dz + lerp(d + 4.2, d - 0.4, k)); this.cam.lookAt(p.x, lerp(1.75, 1.65, k), dz); this.cam.updateProjectionMatrix(); this.camPos = null;
    const a = this.sparkPts.geometry.attributes.position; this.spark.forEach(([an, v, ph], i) => { const l = (t - 0.9 + ph * 0.5) * 0.55; const q = l > 0 ? l % 1.2 : 0; a.setXYZ(i, Math.cos(an) * v * q, 1.8 + Math.sin(an) * v * q, 0.2 + q * 2.4 * ph); }); a.needsUpdate = true; this.sparkPts.material.opacity = t > 0.9 ? Math.max(0, 1 - (t - 0.9) / 2.6) : 0;
    this.r.toneMappingExposure = 1.12 + smooth((t - 2.6) / 1.0) * 1.7; if (t > 3.6 && c.done) { const f = c.done; c.done = null; this.r.toneMappingExposure = 1.12; f(); }
  }

  endCinema() { this.r.toneMappingExposure = 1.12; this.sparkPts.material.opacity = 0; this.setDoor(0); }

  // הסתגלות לטלפון חלש: קודם רזולוציה, אחר כך צללים
  measure() {
    const now = performance.now(); const f = this.fps; const d = now - (f.last || now); f.last = now; if (d <= 0 || d > 1500) return; f.sum += d; if (++f.n < 45) return; const avg = f.sum / f.n; f.n = 0; f.sum = 0; if (avg < 27 || f.level > 3) return;
    f.level++; if (f.level === 1) this.dpr = Math.min(this.dpr, 1.35); else if (f.level === 2) this.dpr = 1; else if (f.level === 3) { this.r.shadowMap.enabled = false; this.key.castShadow = false; this.scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } else this.dpr = 0.8;
    this.resize(this.w, this.h);
  }

  project(v) { const p = v.clone().project(this.cam); return { x: ((p.x + 1) / 2) * this.w, y: ((1 - p.y) / 2) * this.h, z: p.z }; }

  // נקודת מגע על הגוף בסצנת הדמות הבודדת (מטרים), עם סימון אזורים ששמורים לחדר
  soloHit(x, y) {
    const p = this.players[this.opt.p]; if (!p) return null;
    p.root.updateMatrixWorld(true); this.ray = this.ray || new T.Raycaster();
    this.ray.setFromCamera(new T.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.soloCam);
    const hit = p.raycast(this.ray); if (!hit) return null;
    const q = hit.point; const at = (n) => p.bones[p.by[n]].getWorldPosition(V(0, 0, 0)); const neck = at('Neck'); const head = at('Head'); const hips = at('Hips'); const ax = Math.abs(q.x - hips.x);
    let zone = null; if (q.y > neck.y - 0.035 && q.y < head.y - 0.045 && Math.abs(q.x - neck.x) < 0.12) zone = 'neck'; else if (ax < 0.15 && q.y < hips.y + 0.08 && q.y > hips.y - 0.2) zone = 'private'; else if (p.sex === 'f' && Math.abs(q.x - neck.x) < 0.17 && q.y < neck.y - 0.07 && q.y > neck.y - 0.3) zone = 'private';
    return { x: q.x, y: q.y, z: q.z, zone };
  }

  soloPoint(pt) { const v = V(pt.x, pt.y, pt.z || 0).project(this.soloCam); return { x: ((v.x + 1) / 2) * this.w, y: ((1 - v.y) / 2) * this.h }; }

  // מה נמצא מתחת לאצבע
  pick(x, y) {
    let best = null; const test = (kind, data, v, r) => { const p = this.project(v); if (p.z > 1) return; const d = Math.hypot(p.x - x, p.y - y); if (d < r && (!best || d / r < best.k)) best = { kind, data, k: d / r }; };
    const px = (v, m) => { const a = this.project(v); const b = this.project(v.clone().add(V(0, m, 0))); return Math.abs(a.y - b.y); };
    this.players.forEach((p, i) => { const c = p.root.position.clone(); c.y = 1.05; test('person', i, c, Math.max(30, px(c, 0.85))); });
    this.badges.forEach((b, i) => { if (b.visible) test(i === this.pos ? 'play' : 'node', i, b.position, Math.max(28, px(b.position, 0.6))); }); const d = this.doorG.position.clone(); d.y = 1.8; test('door', null, d, Math.max(26, px(d, 1.5))); const n = this.nodes[this.pos ?? 0].clone(); if (!best) test('play', this.pos, n, Math.max(40, px(n, 1)));
    return best;
  }
}
