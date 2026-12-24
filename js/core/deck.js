// חבילות תוכן: ערבוב חכם ללא חזרות עד שהחבילה נגמרת
import { state, save } from './store.js';

export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function poolFor(items, heat) {
  const all = items.map((_, i) => i);
  if (!heat || heat === 'mix') return all;
  const p = all.filter((i) => !items[i].h || items[i].h === heat || items[i].h === 'any');
  return p.length ? p : all;
}

const SEEN_MAX = 400;

function textOf(it) {
  return String((it && (it.t || it.q || it.w || it.r)) || '');
}

function markSeen(key, it) {
  const t = textOf(it);
  if (!t) return;
  const arr = Array.isArray(state.seen[key]) ? state.seen[key] : (state.seen[key] = []);
  if (!arr.includes(t)) {
    arr.push(t);
    if (arr.length > SEEN_MAX) arr.splice(0, arr.length - SEEN_MAX);
  }
}

// key: שם החבילה, items: [{h:'calm'|'comp'|'spicy'|'any', ...}]
// gen: מחולל אופציונלי (heat) => פריט חדש. כשכל החבילה כבר יצאה (גם בערבים קודמים)
// במקום לחזור על אותם פריטים מייצרים פריט חדש שעוד לא נראה.
export function draw(key, items, heat = 'mix', avoid = null, gen = null) {
  const pool = poolFor(items, heat);
  const dk = `${key}:${heat}:${items.length}`;
  let bag = Array.isArray(state.decks[dk]) ? state.decks[dk].filter((i) => pool.includes(i)) : [];
  if (!bag.length && typeof gen === 'function' && state.fresh !== false) {
    const seen = Array.isArray(state.seen[key]) ? state.seen[key] : [];
    for (let n = 0; n < 40; n++) {
      const cand = gen(heat);
      if (cand && textOf(cand) && !seen.includes(textOf(cand))) {
        markSeen(key, cand);
        state.decks[dk] = [];
        save();
        return cand;
      }
    }
  }
  if (!bag.length) {
    bag = shuffle(pool);
    // לא לפתוח חבילה חדשה עם הפריט שיצא הרגע
    if (avoid != null && bag.length > 1 && items[bag[bag.length - 1]] === avoid) bag.unshift(bag.pop());
  }
  const idx = bag.pop();
  state.decks[dk] = bag;
  markSeen(key, items[idx]);
  save();
  return items[idx];
}

export function drawMany(key, items, heat, n, gen = null) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 6) {
    const it = draw(key, items, heat, null, gen);
    if (!out.includes(it)) out.push(it);
  }
  return out;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
