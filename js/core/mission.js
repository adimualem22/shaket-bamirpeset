// המשימה הסודית: מצב שנשמר ורץ ברקע של המשחקים הבאים. m[p] = {t, st: 'on' | 'win' | 'caught' | 'late'}
import { state, save } from './store.js';
import { name, g, prep } from './gender.js';
import { h, clear, btn, buzz, HAPTIC, sheet, overlay, toast } from './ui.js';
import { showPenalty, scaleSips } from './engine.js';

export const SPAN = 3;
const live = () => state.mission && Array.isArray(state.mission.m) && state.mission.m.length === 2;
export const missionOn = () => !!live() && state.mission.m.some((x) => x?.st === 'on');
export function setMission(got) { state.mission = { left: SPAN, m: got.map((t) => ({ t, st: 'on' })) }; save(); }
// נקרא בסוף כל משחק אחר
export function missionTick(id) { if (id === 'mission' || !missionOn()) return; state.mission.left = Math.max(0, state.mission.left - 1); save(); }

export function missionChip(refresh) {
  if (!missionOn()) return null;
  return h('button', { type: 'button', class: 'spy-chip', 'aria-label': 'המשימה הסודית', onclick: () => { buzz(HAPTIC.tap); openMission(refresh); } }, `🕵️ משימה · עוד ${state.mission.left}`);
}

async function settleOne(p, st, refresh) {
  const x = state.mission.m[p]; x.st = st; save(); const loser = st === 'win' ? 1 - p : p;
  await showPenalty({ emoji: st === 'win' ? '🕵️' : st === 'caught' ? '🚨' : '⌛', bigTitle: st === 'win' ? 'המשימה הושלמה!' : st === 'caught' ? 'נתפסת על חם!' : 'נגמר הזמן', title: prep(`המשימה של ${name(p)}: ${x.t}`), entries: [{ p: loser, sips: scaleSips(st === 'late' ? 2 : 3), shots: 0, vouchers: 0, reason: st === 'win' ? 'נפלת בפח' : st === 'caught' ? 'נתפסת על חם' : 'המשימה לא בוצעה', alt: true }] });
  if (!missionOn()) state.mission = null; save(); refresh?.();
}

function openMission(refresh) {
  const body = h('div', { class: 'stack' }); const o = sheet(body); const run = (p, st) => { o.close(); settleOne(p, st, refresh); };
  const main = () => { clear(body); body.append(h('h2', { class: 'center' }, '🕵️ המשימות הסודיות'), h('p', { class: 'small muted center' }, state.mission.left ? `נשארו ${state.mission.left} משחקים` : 'זה הסוף, מגלים את המשימות')); [0, 1].forEach((p) => { if (state.mission.m[p].st !== 'on') return; body.append(h('div', { class: `spy-row p${p}` }, h('b', { class: `who${p}` }, name(p)), btn("הצלחתי ✅", () => sure(p), 'sm primary'), btn(`${g(p, 'תפסו אותו', 'תפסו אותה')} 🚨`, () => caught(p), 'sm'), btn('👀 להציץ', () => peek(p), 'sm ghost'))); }); body.append(btn('סגירה', () => o.close(), 'ghost block')); };
  const back = () => btn('חזרה', main, 'ghost block');
  const sure = (p) => { clear(body); body.append(h('h2', { class: 'center' }, `${name(p)} ${g(p, 'טוען שהצליח', 'טוענת שהצליחה')}`), h('div', { class: 'lips-say center' }, state.mission.m[p].t), h('p', { class: 'center' }, prep(`${name(1 - p)}, זה באמת קרה?`)), btn('כן, נפלתי בפח 🥤', () => run(p, 'win'), 'primary huge block'), btn('לא קרה, המשימה נשרפה 🚨', () => run(p, 'caught'), 'block'), back()); };
  const caught = (p) => { clear(body); body.append(h('h2', { class: 'center' }, prep(`${name(1 - p)}, מה לדעתך המשימה של ${name(p)}?`)), h('p', { class: 'center' }, `קודם אומרים ניחוש בלחש, ואז ${name(p)} מגלה אם זה נכון.`), btn('ניחוש נכון, תפסתי 🚨', () => run(p, 'caught'), 'primary huge block'), btn('ניחוש לא נכון, ממשיכים', () => { o.close(); toast('המשימה ממשיכה 😏'); }, 'block'), back()); };
  const peek = (p) => { clear(body); body.append(h('h2', { class: 'center' }, `רק ${name(p)} ${g(p, 'מסתכל', 'מסתכלת')} עכשיו`), btn(`אני ${name(p)}, להראות לי 👀`, () => { clear(body); body.append(h('div', { class: 'lips-say center' }, state.mission.m[p].t), btn('הסתרתי', main, 'primary huge block')); }, 'primary huge block'), back()); };
  main();
}

// הזמן נגמר: מגלים מה נשאר. נקרא כשחוזרים למסך הבית
let busy = false;
export async function missionExpire(refresh) {
  if (busy || !missionOn() || state.mission.left > 0) return; busy = true;
  try {
    for (const p of [0, 1]) {
      if (!live() || state.mission.m[p].st !== 'on') continue; const t = state.mission.m[p].t;
      const ok = await new Promise((res) => { const o = overlay(h('div', { class: 'stack center' }, h('div', { class: 'bigword' }, '⌛'), h('h2', null, 'נגמר הזמן למשימה'), h('p', null, prep(`המשימה הסודית של ${name(p)} הייתה:`)), h('div', { class: 'lips-say' }, t), btn('זה קרה! ✅', () => { o.close(); res(true); }, 'primary huge block'), btn('לא קרה', () => { o.close(); res(false); }, 'block'))); });
      await settleOne(p, ok ? 'win' : 'late');
    }
  } finally { busy = false; refresh?.(); }
}
