// חישובי המסע: צמתים, אזורים ומסלול
export const ZONES = [
  { name: 'המרפסת', emoji: '🌙' },
  { name: 'עיר בלילה', emoji: '🏙️' },
  { name: 'הג׳ונגל', emoji: '🌴' },
  { name: 'גשר הכוכבים', emoji: '🌌' },
  { name: 'הדלת האדומה', emoji: '🚪' },
];
export const nodeCount = (stages) => stages.reduce((n, s) => n + s.rounds, 0) + 1; // + הדלת
export function posOf(stages, journey) {
  if (journey.finished) return nodeCount(stages) - 1;
  let n = 0;
  for (let i = 0; i < journey.stage; i++) n += stages[i].rounds;
  return n + Math.min(journey.rounds, stages[journey.stage].rounds - 1);
}
export function stageOfNode(stages, idx) {
  let n = 0;
  for (let s = 0; s < stages.length; s++) {
    if (idx < n + stages[s].rounds) return s;
    n += stages[s].rounds;
  }
  return stages.length - 1;
}
const mix = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
// מסע חדש: סדר המשחקים בתוך כל שלב מוגרל מחדש בכל פעם
export const newRoute = (stages) => stages.map((s) => mix(s.games));
export const newJourney = (stages, stage = 0, shown) => ({ stage, rounds: 0, finished: false, route: newRoute(stages), skipped: [], shown });
// מסלול שמור מגרסה ישנה, או אחרי שנוסף או נמחק משחק: משלימים בלי לאבד את ההתקדמות
export function fixJourney(stages, j) {
  j.stage = Math.max(0, Math.min(stages.length - 1, Number(j.stage) || 0));
  const ok = Array.isArray(j.route) && j.route.length === stages.length && stages.every((s, i) => Array.isArray(j.route[i]) && j.route[i].length === s.games.length && s.games.every((g) => j.route[i].includes(g)));
  if (!ok) {
    const old = Array.isArray(j.route) ? j.route : [];
    j.route = stages.map((s, i) => { const keep = (Array.isArray(old[i]) ? old[i] : []).filter((g, k, a) => s.games.includes(g) && a.indexOf(g) === k); return keep.concat(mix(s.games.filter((g) => !keep.includes(g)))); });
  }
  j.rounds = Math.max(0, Math.min(stages[j.stage].rounds - 1, Number(j.rounds) || 0));
  if (!Array.isArray(j.skipped)) j.skipped = [];
  return j;
}
export const currentId = (j) => (j.finished ? null : j.route[j.stage][j.rounds]);
// דילוג: המשחק עובר לסוף השלב ומקבלים אחר באותו צומת. true = דילגתם על כל מה שנשאר בשלב.
export function skipCurrent(j) {
  const list = j.route[j.stage];
  const [id] = list.splice(j.rounds, 1);
  list.push(id);
  if (!j.skipped.includes(id)) j.skipped.push(id);
  return list.slice(j.rounds).every((g) => j.skipped.includes(g));
}
