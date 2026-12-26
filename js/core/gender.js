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

// כשלא מילאו שמות, השם הוא "הוא"/"היא". אחרי מילת יחס זה לא עברית: "של הוא" → "שלו", "להיא" → "לה"
const PREP = [['של הוא', 'שלו'], ['של היא', 'שלה'], ['את הוא', 'אותו'], ['את היא', 'אותה'], ['על הוא', 'עליו'], ['על היא', 'עליה'], ['להוא', 'לו'], ['להיא', 'לה']];
export function prep(text) {
  if ([0, 1].every((i) => (state.players[i]?.name || '').trim())) return text;
  return PREP.reduce((s, [a, b]) => s.replace(new RegExp(`(^|[\\s(])${a}(?=[\\s.,!?:;)]|$)`, 'g'), `$1${b}`), text);
}
