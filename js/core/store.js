// שמירת מצב מלאה ב-localStorage
const KEY = 'shaket-bamirpeset-v1';

function freshStats() {
  return [
    { sips: 0, shots: 0, vouchers: 0 },
    { sips: 0, shots: 0, vouchers: 0 },
  ];
}

export function defaults() {
  return {
    v: 1,
    setupDone: false,
    players: [
      { name: '', g: 'm' },
      { name: '', g: 'f' },
    ],
    intensity: 1.5,
    heat: 'mix',
    mode: 'free',
    journey: { stage: 0, rounds: 0, finished: false, lastGame: null },
    stats: freshStats(),
    rounds: 0,
    nextSurprise: 3,
    streak: { p: null, n: 0 },
    vibrate: true,
    sound: false,
    foreheadCustom: [],
    voucherCustom: [],
    decks: {},
    gameMem: {},
    redeemed: [],
    log: [], // משחקים שהסתיימו הערב: {g, w, t}
    nightStart: 0,
    custom: { taboo: [], bottle: [], knowme: [] }, // תוכן משלכם
    water: true, // הפסקת מים כל כמה סיבובים
    nextWater: 0,
    rivalry: { nights: [], gameWins: {} }, // נשמר בין ערבים
  };
}

function load() {
  const base = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return base;
    const merged = { ...base, ...saved };
    merged.players = [0, 1].map((i) => ({ ...base.players[i], ...(saved.players?.[i] || {}) }));
    merged.players[0].g = 'm';
    merged.players[1].g = 'f';
    merged.stats = [0, 1].map((i) => ({ ...base.stats[i], ...(saved.stats?.[i] || {}) }));
    merged.journey = { ...base.journey, ...(saved.journey || {}) };
    merged.streak = { ...base.streak, ...(saved.streak || {}) };
    if (![1, 1.5, 2].includes(merged.intensity)) merged.intensity = 1.5;
    if (!['calm', 'comp', 'spicy', 'mix'].includes(merged.heat)) merged.heat = 'mix';
    if (!Array.isArray(merged.foreheadCustom)) merged.foreheadCustom = [];
    if (!Array.isArray(merged.voucherCustom)) merged.voucherCustom = [];
    merged.voucherCustom = merged.voucherCustom.filter((t) => typeof t === 'string' && t.trim()).slice(-40);
    if (!Array.isArray(merged.redeemed)) merged.redeemed = [];
    if (!Array.isArray(merged.log)) merged.log = [];
    const c = saved.custom && typeof saved.custom === 'object' ? saved.custom : {};
    merged.custom = { taboo: Array.isArray(c.taboo) ? c.taboo : [], bottle: Array.isArray(c.bottle) ? c.bottle : [], knowme: Array.isArray(c.knowme) ? c.knowme : [] };
    const r = saved.rivalry && typeof saved.rivalry === 'object' ? saved.rivalry : {};
    merged.rivalry = { nights: Array.isArray(r.nights) ? r.nights.slice(-200) : [], gameWins: r.gameWins && typeof r.gameWins === 'object' ? r.gameWins : {} };
    merged.water = saved.water !== false;
    return merged;
  } catch {
    return base;
  }
}

export const state = load();

const listeners = new Set();
export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* אחסון מלא או חסום — ממשיכים בלי שמירה */
  }
  listeners.forEach((fn) => {
    try { fn(state); } catch (e) { console.error(e); }
  });
}

// "איפוס ערב חדש": משאיר שמות, הגדרות ורשימה אישית
// סוגר את הערב בטבלת היריבות: מי ניצח יותר משחקים הערב
export function closeNight(st) {
  const r = st.rivalry && typeof st.rivalry === 'object' ? st.rivalry : { nights: [], gameWins: {} };
  const nights = Array.isArray(r.nights) ? r.nights.slice() : [];
  const log = Array.isArray(st.log) ? st.log : [];
  if (log.length) {
    const w = [0, 0];
    log.forEach((e) => { if (e.w === 0 || e.w === 1) w[e.w] += 1; });
    nights.push({ d: st.nightStart || log[0].t || Date.now(), w, champ: w[0] === w[1] ? null : (w[0] > w[1] ? 0 : 1) });
  }
  return { nights: nights.slice(-200), gameWins: r.gameWins && typeof r.gameWins === 'object' ? r.gameWins : {} };
}

export function resetEvening() {
  const keep = {
    players: state.players,
    setupDone: state.setupDone,
    intensity: state.intensity,
    vibrate: state.vibrate,
    sound: state.sound,
    foreheadCustom: state.foreheadCustom,
    voucherCustom: state.voucherCustom,
    heat: state.heat,
    custom: state.custom,
    water: state.water,
    rivalry: closeNight(state),
  };
  const fresh = defaults();
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh, keep);
  save();
}

export function resetAll() {
  const fresh = defaults();
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  save();
}

export function gameMem(id) {
  if (!state.gameMem[id]) state.gameMem[id] = {};
  return state.gameMem[id];
}
