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
    journey: { stage: 0, rounds: 0, finished: false, route: null },
    stats: freshStats(),
    rounds: 0,
    nextSurprise: 3,
    streak: { p: null, n: 0 },
    vibrate: true,
    sound: false,
    foreheadCustom: [],
    voucherCustom: [],
    decks: {}, // חבילות ערבוב — נשמרות בין ערבים כדי שתוכן לא יחזור
    seen: {}, // היסטוריית תוכן שכבר יצא (גם מהמחולל), נשמרת בין ערבים
    chem: 0, // מד כימיה משותף 0-100
    lastWin: null, // תגובת הדמויות: {w, t}
    fresh: true, // תוכן חדש בכל ערב
    bedroom: { agree: {}, done: false, lvl: 1 }, // הסכם מיטה — מתאפס בכל ערב
    gameMem: {},
    redeemed: [],
    log: [], // משחקים שהסתיימו הערב: {g, w, t}
    nightStart: 0,
    custom: { taboo: [], bottle: [], knowme: [] }, // תוכן משלכם
    water: false, // הפסקת מים הוסרה
    nextWater: 0,
    rivalry: { nights: [], gameWins: {} }, // נשמר בין ערבים
    escape: { ch: 0, starter: 0, done: false }, // חדר הבריחה — נשמר בין ערבים
    favs: [], // משחקים מועדפים
    played: {}, // כמה פעמים שיחקתם בכל משחק, מכל הערבים
    mission: null, // משימות סודיות פעילות: {left, m:[{t, st}]}, רק לערב הזה
    homeCat: 'all', // סינון במסך הבית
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
    if (!merged.decks || typeof merged.decks !== 'object') merged.decks = {};
    if (!merged.seen || typeof merged.seen !== 'object') merged.seen = {};
    merged.fresh = saved.fresh !== false;
    const bd = saved.bedroom && typeof saved.bedroom === 'object' ? saved.bedroom : {};
    merged.bedroom = { agree: bd.agree && typeof bd.agree === 'object' ? bd.agree : {}, done: !!bd.done, lvl: [1, 2, 3].includes(bd.lvl) ? bd.lvl : 1 };
    if (!Array.isArray(merged.log)) merged.log = [];
    const c = saved.custom && typeof saved.custom === 'object' ? saved.custom : {};
    merged.custom = { taboo: Array.isArray(c.taboo) ? c.taboo : [], bottle: Array.isArray(c.bottle) ? c.bottle : [], knowme: Array.isArray(c.knowme) ? c.knowme : [] };
    const r = saved.rivalry && typeof saved.rivalry === 'object' ? saved.rivalry : {};
    merged.rivalry = { nights: Array.isArray(r.nights) ? r.nights.slice(-200) : [], gameWins: r.gameWins && typeof r.gameWins === 'object' ? r.gameWins : {} };
    merged.water = false;
    const es = saved.escape && typeof saved.escape === 'object' ? saved.escape : {};
    merged.escape = { ch: Number.isInteger(es.ch) && es.ch >= 0 && es.ch <= 15 ? es.ch : 0, starter: es.starter === 1 ? 1 : 0, done: !!es.done };
    merged.favs = Array.isArray(saved.favs) ? saved.favs.filter((x) => typeof x === 'string').slice(0, 60) : [];
    merged.played = saved.played && typeof saved.played === 'object' && !Array.isArray(saved.played) ? saved.played : {};
    if (typeof merged.homeCat !== 'string') merged.homeCat = 'all';
    // שדרוג: אין עדיין היסטוריית משחקים, אז ממלאים מהניצחונות ומהערב הנוכחי
    if (!Object.keys(merged.played).length) {
      Object.entries(merged.rivalry.gameWins).forEach(([id, w]) => {
        const n = Array.isArray(w) ? (Number(w[0]) || 0) + (Number(w[1]) || 0) : 0;
        if (n > 0) merged.played[id] = n;
      });
      merged.log.forEach((e) => { if (e && typeof e.g === 'string' && !merged.played[e.g]) merged.played[e.g] = 1; });
    }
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
    players: state.players.map((pl) => ({ ...pl, drunk: 0 })),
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
    fresh: state.fresh,
    seen: state.seen,
    escape: state.escape,
    favs: state.favs,
    played: state.played,
    homeCat: state.homeCat,
  };
  // "תוכן חדש": חבילות הערבוב נשמרות בין ערבים, כך שמשימות ושאלות לא חוזרות
  // עד שכל התוכן יצא. אפשר לכבות בהגדרות.
  if (state.fresh !== false) keep.decks = state.decks;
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
