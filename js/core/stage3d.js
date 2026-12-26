// גשר בין האפליקציה לעולם התלת־ממדי: קנבס אחד שעובר בין מסכים.
// כל הכפתורים הם HTML רגיל, כך שהאפליקציה עובדת גם אם התלת־ממד לא נטען.
import { state } from './store.js';
import { getAv, drunkOf } from './avatar.js';
import { STAGES } from '../data/journey.js';
import { h } from './ui.js';
import { rev } from './ours.js';

let W = null; // World
let canvas = null;
let status = 'idle'; // idle | loading | ready | failed
let boot = null;
let cur = null; // {host, mode, opts}
let raf = 0;
let last = 0;

const people = () => [0, 1].map((p) => ({ sex: state.players[p].g === 'f' ? 'f' : 'm', av: getAv(p), drunk: drunkOf(p), photo: getAv(p).photo !== false, rev }));

export const ready = () => status === 'ready';
export const failed = () => status === 'failed';

export function preload() {
  if (boot) return boot;
  status = 'loading';
  boot = (async () => {
    const [{ loadAssets }, { World }] = await Promise.all([import('../w3/assets.js'), import('../w3/world.js')]);
    const [{ loadIndex }, { prepare }] = await Promise.all([import('../w3/people.js'), import('../w3/person.js')]);
    const { loadPhotos } = await import('../w3/photo.js');
    await Promise.all([loadAssets(), loadIndex()]);
    // עיצוב שלא ירד (אין אינטרנט) מוחלף בברירת המחדל, ששמורה בטלפון
    await Promise.all(people().map((o) => (o.photo ? loadPhotos(o.sex, o.av) : prepare(o.sex, o.av).catch(() => prepare(o.sex, null)))));
    try { await Promise.race([document.fonts.load('900 60px Rubik', 'אב1'), new Promise((r) => setTimeout(r, 1200))]); } catch { /* */ }
    canvas = h('canvas', { class: 'c3d', 'aria-hidden': 'true' });
    W = new World(canvas);
    W.build(STAGES.map((s) => s.rounds));
    W.setPlayers(people());
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
    canvas.addEventListener('webglcontextrestored', () => { if (cur) kick(); });
    bindTouch();
    status = 'ready';
    if (cur) attach();
  })().catch((e) => {
    console.warn('3D unavailable:', e && e.message);
    status = 'failed';
    W = null;
    if (cur) { cur.host.classList.remove('loading'); cur.host.classList.add('no3d'); if (cur.opts.onFail) cur.opts.onFail(); }
  });
  return boot;
}

// mode: 'map' | 'duo' | 'solo' | 'door'
export function mount(host, mode, opts = {}) {
  cur = { host, mode, opts };
  host.classList.add('host3d');
  if (status === 'ready') attach();
  else if (status === 'failed') { host.classList.add('no3d'); if (opts.onFail) opts.onFail(); } else { host.classList.add('loading'); preload(); }
  return () => { if (cur && cur.host === host) { cur = null; cancelAnimationFrame(raf); raf = 0; } };
}

function attach() {
  const { host, mode, opts } = cur;
  host.classList.remove('loading');
  host.prepend(canvas);
  canvas.style.touchAction = mode === 'map' || mode === 'door' ? 'none' : 'pan-y';
  W.setPlayers(people());
  W.endCinema();
  if (opts.journey) W.setJourney(opts.journey);
  W.setMode(mode, opts);
  if (opts.journey && opts.journey.react && mode === 'duo') W.react = { ...opts.journey.react, t: 4.2 };
  W.onWalk = opts.onWalk || null;
  measure();
  if (ro) { ro.disconnect(); ro.observe(host); }
  kick();
}

const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { if (cur && W) { measure(); draw(performance.now()); } }) : null;
function measure() {
  const r = cur.host.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return;
  W.resize(r.width, r.height, cur.opts.insets ? cur.opts.insets() : { top: 0, bottom: 0 });
}

// מחזיר true כשהעיצוב החדש כבר על המסך, false אם הקבצים לא ירדו
export function refresh() { if (!W) return Promise.resolve(true); W.setPlayers(people()); return Promise.all(W.players.map((p) => p.pending)).then((a) => !a.includes(false)); }
export function setOpt(o) { if (cur) { Object.assign(cur.opts, o); if (W) Object.assign(W.opt || {}, o); } }

function kick() { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }
let tick = 0;
let covered = false;
function loop(now) {
  if (!cur || !W || !cur.host.isConnected) { raf = 0; return; }
  raf = requestAnimationFrame(loop);
  if (now - last < 13.5) return; // עד 60 תמונות בשנייה, גם במסך 120 הרץ (סוללה וחום)
  // לא מציירים מתחת לחלון קופץ או לחדר השינה
  if (tick++ % 12 === 0) covered = [...document.querySelectorAll('.overlay, .bed-screen')].some((o) => !o.contains(cur.host) && !o.classList.contains('closing'));
  if (covered || document.hidden) { last = now; return; }
  draw(now);
}
function draw(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  try { W.frame(dt); } catch (e) { console.error(e); cancelAnimationFrame(raf); raf = 0; cur.host.classList.add('no3d'); return; }
  if (cur && cur.opts.onFrame) cur.opts.onFrame(W);
}

function bindTouch() {
  let id = null; let x0 = 0; let y0 = 0; let lx = 0; let ly = 0; let moved = false; let lt = 0;
  canvas.addEventListener('pointerdown', (e) => { if (id != null) return; id = e.pointerId; x0 = lx = e.clientX; y0 = ly = e.clientY; moved = false; lt = e.timeStamp; W.drag = true; W.panV = 0; W.idle = 0; try { canvas.setPointerCapture(id); } catch { /* */ } });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - lx; const dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (!moved && Math.hypot(lx - x0, ly - y0) < 9) return;
    moved = true; W.idle = 0;
    if (W.mode === 'solo') { W.soloYaw += dx * 0.011; return; }
    if (W.mode === 'door' || W.walk) return;
    W.yaw = Math.max(-0.65, Math.min(0.65, W.yaw - dx * 0.005));
    if (W.mode === 'map') { const d = (dy / W.h) * 3.4; W.pan += d; W.panV = (d / Math.max(0.008, (e.timeStamp - lt) / 1000)) * 0.6; }
    lt = e.timeStamp;
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null; W.drag = false; W.idle = 0;
    if (e.type === 'pointercancel' || !cur) return;
    if (!moved && cur.opts.onTap) { const r = canvas.getBoundingClientRect(); const hit = W.mode === 'solo' || W.mode === 'door' ? { kind: 'any' } : W.pick(e.clientX - r.left, e.clientY - r.top); if (hit) cur.opts.onTap(hit.kind, hit.data); }
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
}

// חם־קר: נקודה על גוף הדמות מתוך מגע, וחזרה למסך
export function soloHit(x, y) { return W && W.mode === 'solo' ? W.soloHit(x, y) : null; }
export function soloPoint(pt) { return W ? W.soloPoint(pt) : { x: 0, y: 0 }; }

export function debug() { return { status, W, cur }; }
