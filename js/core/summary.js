// סיכום הלילה: מי ניצח, מי שתה, איזה משחק היה של הערב, וכמה זמן זה נמשך
export function drinkScore(s) {
  return (s.sips || 0) + (s.shots || 0) * 4;
}

export function fmtDuration(ms) {
  const min = Math.max(0, Math.round(ms / 60000));
  const hh = Math.floor(min / 60);
  const mm = min % 60;
  if (!hh) return `${mm} דקות`;
  if (!mm) return hh === 1 ? 'שעה' : hh === 2 ? 'שעתיים' : `${hh} שעות`;
  return `${hh === 1 ? 'שעה' : hh === 2 ? 'שעתיים' : `${hh} שעות`} ו-${mm} דקות`;
}

// log: [{g, w, t}], stats: [{sips, shots, vouchers}x2]
export function nightSummary({ log = [], stats, nightStart = 0, rounds = 0 }, now = Date.now()) {
  const wins = [0, 0];
  const perGame = {};
  const winsByGame = [{}, {}];
  log.forEach((e) => {
    perGame[e.g] = (perGame[e.g] || 0) + 1;
    if (e.w === 0 || e.w === 1) {
      wins[e.w] += 1;
      winsByGame[e.w][e.g] = (winsByGame[e.w][e.g] || 0) + 1;
    }
  });
  const top = (obj) => Object.entries(obj).sort((a, b) => b[1] - a[1])[0] || null;
  const start = nightStart || (log[0] && log[0].t) || 0;
  const champ = wins[0] === wins[1] ? null : wins[0] > wins[1] ? 0 : 1;
  const d0 = drinkScore(stats[0]);
  const d1 = drinkScore(stats[1]);
  const camel = d0 === d1 ? null : d0 > d1 ? 0 : 1;
  return {
    games: log.length,
    rounds,
    duration: start ? now - start : 0,
    wins,
    champ,
    camel,
    favorite: top(perGame), // [gameId, count]
    best: [top(winsByGame[0]), top(winsByGame[1])],
    stats,
  };
}

// טבלת יריבות: כמה ערבים כל אחד ניצח, כולל הערב הנוכחי אם כבר יש מנצח
export function rivalryTable(rivalry, tonight) {
  const t = { nights: [0, 0], ties: 0, total: 0 };
  const nights = (rivalry && Array.isArray(rivalry.nights)) ? rivalry.nights.slice() : [];
  if (tonight) nights.push(tonight);
  nights.forEach((n) => {
    t.total += 1;
    if (n.champ === 0 || n.champ === 1) t.nights[n.champ] += 1;
    else t.ties += 1;
  });
  return t;
}

// מאזן חכם: כשאחד מפגר ב-3 ניצחונות ומעלה הערב, בוחרים משחק שהוא חזק בו
export function balancePick(options, log, gameWins, minGap = 3) {
  const w = [0, 0];
  (log || []).forEach((e) => { if (e.w === 0 || e.w === 1) w[e.w] += 1; });
  if (Math.abs(w[0] - w[1]) < minGap) return null;
  const behind = w[0] < w[1] ? 0 : 1;
  let best = null;
  let bestRate = -1;
  options.forEach((id) => {
    const gw = (gameWins && gameWins[id]) || [0, 0];
    const played = gw[0] + gw[1];
    if (played < 2) return;
    const rate = gw[behind] / played;
    if (rate > bestRate) { bestRate = rate; best = id; }
  });
  if (best == null || bestRate < 0.5) return null;
  return { id: best, p: behind };
}

// הפסקת מים: כל כמה סיבובים, אם לא כובתה
export const WATER_GAP = 6;
export function waterDue(rounds, nextWater, on) {
  if (!on) return { due: false, next: nextWater };
  let next = nextWater && nextWater > 0 ? nextWater : rounds + WATER_GAP;
  if (rounds >= next) return { due: true, next: rounds + WATER_GAP };
  return { due: false, next };
}
