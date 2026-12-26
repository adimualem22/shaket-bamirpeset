// התמונות של השחקנים עצמם: נטענות מקובץ, נשמרות רק ב־IndexedDB של הטלפון הזה ולא נשלחות לשום מקום
const DB = 'shaket-ours'; const KEY = 'photos';
const POSES = ['idle', 'back', 'win', 'sad', 'drunk'];
export let rev = 0; // עולה בכל טעינה או מחיקה, כדי שהדמויות ייבנו מחדש
let cache; // undefined = עוד לא נקרא

const open = () => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function tx(mode, fn) { const db = await open(); try { return await new Promise((ok, no) => { const t = db.transaction('kv', mode); const q = fn(t.objectStore('kv')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } }

export async function getOurs() { if (cache === undefined) { try { cache = (await tx('readonly', (s) => s.get(KEY))) || null; if (cache) Object.values(cache).forEach((q) => { if (!q.outfits) q.outfits = [{ id: 'one', name: '', dye: false, th: q.poses.idle.img, poses: q.poses }]; }); } catch { cache = null; } } return cache; }

const IMG = /^data:image\/(webp|png);base64,/;
const num = (v, a, b) => typeof v === 'number' && v >= a && v <= b;
// קובץ לא תקין לא נוגע במה שכבר שמור
export async function loadFile(file) {
  if (file.size > 40e6) throw new Error('big');
  const d = JSON.parse(await file.text()); if (d?.kind !== 'shaket-photos' || !d.people) throw new Error('kind');
  const out = {};
  for (const sex of ['m', 'f']) {
    const q = d.people[sex]; if (!q) continue; const list = q.outfits || [{ id: 'one', name: '', poses: q.poses }]; // קובץ מגרסה ראשונה = לבוש אחד
    if (!num(q.tall, 1, 2.3) || !Array.isArray(list) || !list.length || list.length > 40) throw new Error('outfits');
    const outfits = [];
    for (const o of list) {
      if (!o.poses?.idle || !/^[a-z0-9_-]{1,20}$/i.test(o.id)) throw new Error('idle');
      const poses = {};
      for (const p of POSES) {
        const i = o.poses[p]; if (!i) continue;
        if (![i.w, i.h].every((v) => num(v, 0.1, 4)) || !num(i.ax, 0, 1) || !IMG.test(i.img) || (i.mask && (!IMG.test(i.mask) || !Array.isArray(i.ref) || !i.ref.every((v) => num(v, 0, 1))))) throw new Error(p);
        for (const src of [i.img, i.mask]) if (src) await new Promise((ok, no) => { const im = new Image(); im.onload = ok; im.onerror = () => no(new Error('img')); im.src = src; });
        poses[p] = { w: i.w, h: i.h, ax: i.ax, img: i.img, ...(i.mask ? { mask: i.mask, ref: i.ref } : {}) };
      }
      outfits.push({ id: o.id, name: String(o.name || '').slice(0, 24), dye: !!o.dye, th: IMG.test(o.th) ? o.th : poses.idle.img, poses });
    }
    const marks = {}; for (const [k, v] of Object.entries(q.marks || {})) if (Array.isArray(v) && v.every((n) => num(n, -2, 3))) marks[k] = v;
    out[sex] = { tall: q.tall, marks, outfits };
  }
  if (!Object.keys(out).length) throw new Error('empty');
  const all = { ...(await getOurs()), ...out };
  await tx('readwrite', (s) => s.put(all, KEY)); cache = all; rev += 1;
  try { await navigator.storage?.persist?.(); } catch { /* */ }
  return Object.keys(out);
}
export async function clearOurs() { await tx('readwrite', (s) => s.delete(KEY)); cache = null; rev += 1; }
// מה לובשים: הלבוש שנבחר, או הראשון אם הוא כבר לא בקובץ
export const outfitOf = (q, av) => q.outfits.find((o) => o.id === av?.pf) || q.outfits[0];
