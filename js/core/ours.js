// התמונות של השחקנים עצמם: נטענות מקובץ, נשמרות רק ב־IndexedDB של הטלפון הזה ולא נשלחות לשום מקום
const DB = 'shaket-ours'; const KEY = 'photos';
const POSES = ['idle', 'back', 'win', 'sad', 'drunk'];
export let rev = 0; // עולה בכל טעינה או מחיקה, כדי שהדמויות ייבנו מחדש
let cache; // undefined = עוד לא נקרא

const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function tx(mode, fn) { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction('kv', mode); const q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }

export async function getOurs() { if (cache === undefined) { try { cache = (await tx('readonly', (s) => s.get(KEY))) || null; } catch { cache = null; } } return cache; }

const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
// קובץ לא תקין לא נוגע במה שכבר שמור
export async function loadFile(file) {
  if (file.size > 40e6) throw new Error('big');
  const d = JSON.parse(await file.text()); if (d?.kind !== 'shaket-photos' || !d.people) throw new Error('kind');
  const out = {};
  for (const sex of ['m', 'f']) {
    const q = d.people[sex]; if (!q) continue; if (!q.poses?.idle || !num(q.tall, 1, 2.3)) throw new Error('idle');
    const poses = {};
    for (const p of POSES) {
      const i = q.poses[p]; if (!i) continue;
      if (![i.w, i.h].every((v) => num(v, 0.1, 4)) || !num(i.ax, 0, 1) || !/^data:image\/(webp|png);base64,/.test(i.img)) throw new Error(p);
      await new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = no; im.src = i.img; });
      poses[p] = { w: i.w, h: i.h, ax: i.ax, img: i.img };
    }
    const marks = {}; for (const [k, v] of Object.entries(q.marks || {})) if (Array.isArray(v) && v.every((n) => num(n, -2, 3))) marks[k] = v;
    out[sex] = { tall: q.tall, marks, poses };
  }
  if (!Object.keys(out).length) throw new Error('empty');
  const all = { ...(await getOurs()), ...out };
  await tx('readwrite', (s) => s.put(all, KEY)); cache = all; rev += 1;
  try { await navigator.storage?.persist?.(); } catch { /* */ }
  return Object.keys(out);
}
export async function clearOurs() { await tx('readwrite', (s) => s.delete(KEY)); cache = null; rev += 1; }
