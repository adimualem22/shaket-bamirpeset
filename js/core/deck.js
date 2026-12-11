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

// key: שם החבילה, items: [{h:'calm'|'comp'|'spicy'|'any', ...}]
export function draw(key, items, heat = 'mix', avoid = null) {
  const pool = poolFor(items, heat);
  const dk = `${key}:${heat}:${items.length}`;
  let bag = Array.isArray(state.decks[dk]) ? state.decks[dk].filter((i) => pool.includes(i)) : [];
  if (!bag.length) {
    bag = shuffle(pool);
    // לא לפתוח חבילה חדשה עם הפריט שיצא הרגע
    if (avoid != null && bag.length > 1 && items[bag[bag.length - 1]] === avoid) bag.unshift(bag.pop());
  }
  const idx = bag.pop();
  state.decks[dk] = bag;
  save();
  return items[idx];
}

export function drawMany(key, items, heat, n) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 6) {
    const it = draw(key, items, heat);
    if (!out.includes(it)) out.push(it);
  }
  return out;
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
