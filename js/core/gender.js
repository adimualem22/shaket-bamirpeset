// הטיות מגדר בעברית
import { state } from './store.js';

export function name(i) {
  const n = (state.players[i]?.name || '').trim();
  return n || (i === 0 ? 'הוא' : 'היא');
}

// g(i, 'זכר', 'נקבה')
export function g(i, m, f) {
  return state.players[i]?.g === 'f' ? f : m;
}

// "אתה" / "את" — פנייה לשחקן i
export function you(i) {
  return g(i, 'אתה', 'את');
}

export function other(i) {
  return 1 - i;
}

// ממלא תבנית: {0} / {1} = שמות, [0:זכר|נקבה] / [1:זכר|נקבה] = הטיה לפי שחקן
export function fill(tpl, map = {}) {
  return String(tpl)
    .replace(/\{(\d)\}/g, (_, d) => name(Number(d)))
    .replace(/\[(\d):([^|\]]*)\|([^\]]*)\]/g, (_, d, m, f) => g(Number(d), m, f))
    .replace(/\{(\w+)\}/g, (all, k) => (k in map ? map[k] : all));
}
