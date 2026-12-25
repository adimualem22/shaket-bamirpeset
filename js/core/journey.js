// חישובי המסע: צמתים ואזורים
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
