// מנוע השתייה: עוצמה, רצפים, מסך "שתו!", הפתעות בר, גלגל עונש
import { state, save } from './store.js';
import { waterDue } from './summary.js';
import { name, g } from './gender.js';
import { h, clear, overlay, buzz, HAPTIC, btn } from './ui.js';
import { pick } from './deck.js';
import { STAGES } from '../data/journey.js';

export const INTENSITY = [
  [1, 'רגיל'],
  [1.5, 'כבד 🔥'],
  [2, 'פירוק מוחלט 💀'],
];

export function scaleSips(n) {
  if (!n || n <= 0) return 0;
  return Math.max(1, Math.round(n * state.intensity));
}

const sipWord = (n) => (n === 1 ? 'שלוק' : `${n} שלוקים`);
const shotWord = (n) => (n === 1 ? "צ'ייסר" : `${n} צ'ייסרים`);

// result: { title, winner: 0|1|null, entries: [{p, sips, shots, vouchers, reason, alt, raw}] }
export function buildEntries(result, { round = true, journey = false } = {}) {
  const notes = [];
  const entries = (result.entries || [])
    .filter((e) => e && (e.p === 0 || e.p === 1))
    .map((e) => ({
      p: e.p,
      sips: e.raw ? (e.sips || 0) : scaleSips(e.sips || 0),
      shots: e.shots || 0,
      vouchers: e.vouchers || 0,
      reason: e.reason || '',
      alt: !!e.alt,
      swapped: false,
    }));

  if (round) {
    const w = result.winner;
    if (w === 0 || w === 1) {
      const loser = 1 - w;
      if (state.streak.p === w) state.streak.n += 1;
      else state.streak = { p: w, n: 1 };
      if (state.streak.n === 2) {
        const loserSips = entries.filter((e) => e.p === loser).reduce((s, e) => s + e.sips, 0);
        const extra = Math.max(2, loserSips);
        entries.push({ p: loser, sips: extra, shots: 0, vouchers: 0, reason: 'מכפיל רצף x2 🔥', alt: false });
        notes.push(`🔥 ניצחון שני ברצף של ${name(w)} — השלוקים של ${name(loser)} מוכפלים!`);
      } else if (state.streak.n >= 3) {
        entries.push({ p: loser, sips: 0, shots: 1, vouchers: 0, reason: "רצף שלישי — צ'ייסר חובה! 💀", alt: false });
        notes.push(`💀 ניצחון שלישי ברצף של ${name(w)}! ${name(loser)} ${g(loser, 'מוריד', 'מורידה')} צ'ייסר חובה`);
        state.streak = { p: null, n: 0 };
      }
      if (journey && STAGES[state.journey.stage]?.vouchers) {
        entries.push({ p: w, sips: 0, shots: 0, vouchers: 1, reason: 'ציד שוברים: ניצחון בשלב סף רתיחה 🎟️', alt: false });
      }
    } else {
      state.streak = { p: null, n: 0 };
    }
  }

  // אפס סיבובים יבשים
  const total = entries.reduce((s, e) => s + e.sips + e.shots, 0);
  if (total === 0) {
    entries.push({ p: 0, sips: scaleSips(1), shots: 0, vouchers: 0, reason: 'אין סיבוב יבש 🥤', alt: false });
    entries.push({ p: 1, sips: scaleSips(1), shots: 0, vouchers: 0, reason: 'אין סיבוב יבש 🥤', alt: false });
  }
  return { entries, notes };
}

function totals(entries, p) {
  return entries
    .filter((e) => e.p === p)
    .reduce((t, e) => ({ sips: t.sips + e.sips, shots: t.shots + e.shots, vouchers: t.vouchers + e.vouchers }), { sips: 0, shots: 0, vouchers: 0 });
}

function amountText(e) {
  const parts = [];
  if (e.sips) parts.push(`🥤 ${e.sips}`);
  if (e.shots) parts.push(`🥃 ${e.shots}`);
  if (e.vouchers) parts.push(`🎟️ +${e.vouchers}`);
  return parts.join(' · ');
}

// כרטיס "שתו!" — מחזיר Promise שנפתר כששניהם לוחצים "שתינו! המשך"
export function showPenalty({ title, sub, entries, notes = [], cls = 'penalty', bigTitle = 'שתו! 🥃🥤', emoji = null }) {
  return new Promise((resolve) => {
    const body = h('div', { class: 'stack' });
    let done = false;
    function render() {
      clear(body);
      if (emoji) body.append(h('div', { class: 'surprise-em' }, emoji));
      body.append(h('div', { class: 'pen-title' }, bigTitle));
      if (title) body.append(h('div', { class: 'pen-sub' }, title));
      if (sub) body.append(h('p', { class: 'center' }, sub));
      notes.forEach((n) => body.append(h('div', { class: 'pen-note' }, n)));
      [0, 1].forEach((p) => {
        const t = totals(entries, p);
        const mine = entries.filter((e) => e.p === p);
        const box = h('div', { class: `pen-player p${p}` });
        const tot = h('div', { class: 'pen-tot' });
        if (t.sips) tot.append(h('span', null, `🥤 ${t.sips}`));
        if (t.shots) tot.append(h('span', null, `🥃 ${t.shots}`));
        if (t.vouchers) tot.append(h('span', null, `🎟️ +${t.vouchers}`));
        if (!t.sips && !t.shots && !t.vouchers) tot.append(h('span', { class: 'pen-free' }, `${g(p, 'פטור', 'פטורה')} הפעם 😎`));
        box.append(h('div', { class: 'pen-head' }, h('span', { class: `pen-name who${p}` }, name(p)), tot));
        if (t.sips || t.shots) {
          const said = [];
          if (t.sips) said.push(sipWord(t.sips));
          if (t.shots) said.push(shotWord(t.shots));
          box.append(h('div', { class: 'small' }, `${name(p)} ${g(p, 'שותה', 'שותה')} ${said.join(' + ')}`));
        }
        if (mine.length) {
          const ul = h('ul', { class: 'pen-reasons' });
          mine.forEach((e) => {
            const li = h('li', null, h('span', null, `${e.reason || ''}`), h('span', null, amountText(e)));
            if (e.alt && (e.sips > 0 || e.swapped)) {
              const b = h('button', { class: 'alt', type: 'button' }, e.swapped ? '↩️ חזרה לשלוקים' : "🔁 צ'ייסר במקום");
              b.addEventListener('click', () => {
                if (!e.swapped) {
                  e._sips = e.sips;
                  e.sips = 0;
                  e.shots += 1;
                  e.swapped = true;
                } else {
                  e.sips = e._sips;
                  e.shots -= 1;
                  e.swapped = false;
                }
                buzz(HAPTIC.tap);
                render();
              });
              li.append(b);
            }
            ul.append(li);
          });
          box.append(ul);
        }
        body.append(box);
      });
      body.append(btn('שתינו! המשך ✅', () => {
        if (done) return; // הגנה מלחיצה כפולה
        done = true;
        o.close();
        commit(entries);
        resolve(entries);
      }, 'primary huge block'));
    }
    const o = overlay(body, { cls });
    render();
    const hasShot = entries.some((e) => e.shots > 0);
    buzz(hasShot ? HAPTIC.shot : HAPTIC.ok);
  });
}

export function commit(entries) {
  entries.forEach((e) => {
    const s = state.stats[e.p];
    s.sips = Math.max(0, s.sips + (e.sips || 0));
    s.shots = Math.max(0, s.shots + (e.shots || 0));
    s.vouchers = Math.max(0, s.vouchers + (e.vouchers || 0));
  });
  save();
  document.dispatchEvent(new CustomEvent('stats-bump', { detail: entries.map((e) => e.p) }));
}

// ---------- הפתעות בר ----------
function surprises() {
  const s = state.stats;
  const list = [
    () => ({ em: '🥃', text: "צ'ייסר משותף עכשיו! מרימים ביחד, בשקט.", entries: [0, 1].map((p) => ({ p, shots: 1, reason: "צ'ייסר משותף", raw: true })) }),
    () => ({ em: '🥤', text: 'שליש כוס לשניכם — עד הקו, בלי לרמות!', entries: [0, 1].map((p) => ({ p, sips: 5, reason: 'שליש כוס', raw: true })) }),
    () => {
      const diff = Math.abs(s[0].shots - s[1].shots);
      if (diff === 0) return { em: '🎯', text: "שוויון בצ'ייסרים! אז שניכם משלימים אחד.", entries: [0, 1].map((p) => ({ p, shots: 1, reason: 'משלימים פער', raw: true })) };
      const low = s[0].shots < s[1].shots ? 0 : 1;
      return { em: '🎯', text: `מי שהכי מעט צ'ייסרים עד עכשיו — משלים פער מיד! ${name(low)}, זה ${g(low, 'אתה', 'את')}.`, entries: [{ p: low, shots: Math.min(diff, 2), reason: 'משלימים פער', raw: true }] };
    },
    () => ({ em: '🔄', text: 'מחליפים כוסות לשלוק כפול! כל אחד שותה מהכוס של השני.', entries: [0, 1].map((p) => ({ p, sips: 2, reason: 'החלפת כוסות', raw: true })) }),
    () => {
      const low = s[0].sips <= s[1].sips ? 0 : 1;
      const gap = Math.max(2, Math.ceil(Math.abs(s[0].sips - s[1].sips) / 2));
      return { em: '⚖️', text: `${name(low)} ${g(low, 'שתה', 'שתתה')} הכי מעט שלוקים — ${g(low, 'סוגר', 'סוגרת')} חצי מהפער עכשיו.`, entries: [{ p: low, sips: Math.min(gap, 8), reason: 'סגירת פער', raw: true }] };
    },
    () => ({ em: '👀', text: 'לחיים במבט עיניים: שלוק כפול בלי למצמץ. מי שמצמץ — עוד שלוק.', entries: [0, 1].map((p) => ({ p, sips: 2, reason: 'מבט עיניים', raw: true })) }),
    () => {
      const p = Math.random() < 0.5 ? 0 : 1;
      return { em: '🍸', text: `${name(p)} ${g(p, 'מוזג', 'מוזגת')} צ'ייסר ל${name(1 - p)} ומגיש${g(p, '', 'ה')} ביד, בשקט ובסטייל.`, entries: [{ p: 1 - p, shots: 1, reason: 'צ׳ייסר מוגש', raw: true }] };
    },
    () => ({ em: '💧', text: 'הפסקת מים קטנה: כוס מים לכל אחד — ואז שלוק לכבוד הקאמבק.', entries: [0, 1].map((p) => ({ p, sips: 1, reason: 'שלוק קאמבק', raw: true })) }),
    () => ({ em: '🤝', text: 'שתייה בידיים משולבות, כמו בחתונה: 3 שלוקים כל אחד.', entries: [0, 1].map((p) => ({ p, sips: 3, reason: 'ידיים משולבות', raw: true })) }),
    () => {
      const p = Math.random() < 0.5 ? 0 : 1;
      return { em: '🎰', text: `רולטת הבר בחרה: ${name(p)} ${g(p, 'מוריד', 'מורידה')} צ'ייסר!`, entries: [{ p, shots: 1, reason: 'רולטת הבר', raw: true }] };
    },
    () => {
      const p = Math.random() < 0.5 ? 0 : 1;
      return { em: '🎟️', text: `שובר הפתעה לכספת של ${name(p)}! ו${name(1 - p)} שותה 2 שלוקים מקנאה.`, entries: [{ p, vouchers: 1, reason: 'שובר הפתעה' }, { p: 1 - p, sips: 2, reason: 'קנאה', raw: true }] };
    },
    () => {
      const lead = s[0].sips + s[0].shots * 4 >= s[1].sips + s[1].shots * 4 ? 0 : 1;
      return { em: '👑', text: `${name(lead)} ${g(lead, 'מוביל', 'מובילה')} בשתייה — ${g(lead, 'מקבל', 'מקבלת')} פטור הפעם, ו${name(1 - lead)} שותה 3 שלוקים כדי להדביק.`, entries: [{ p: 1 - lead, sips: 3, reason: 'להדביק את המוביל', raw: true }] };
    },
  ];
  return list;
}

let lastSurprise = -1;
export async function runSurprise() {
  const list = surprises();
  let i = Math.floor(Math.random() * list.length);
  if (i === lastSurprise) i = (i + 1) % list.length;
  lastSurprise = i;
  const s = list[i]();
  const entries = s.entries.map((e) => ({ p: e.p, sips: e.sips || 0, shots: e.shots || 0, vouchers: e.vouchers || 0, reason: e.reason, alt: false }));
  await showPenalty({ entries, title: s.text, bigTitle: 'הפתעת בר! 🎉', emoji: s.em, cls: 'penalty surprise' });
}

// הפסקת מים: בלי שתייה, כדי שהערב יחזיק עד השלב החם
const WATER_IDEAS = [
  'כוס מים לכל אחד, עד הסוף. הגוף יודה לכם בבוקר.',
  'כוס מים ונשנוש קטן: משהו מלוח, פרי או קצת אגוזים.',
  'מים עם קרח ולימון, ושתי דקות להתמתח במרפסת.',
  'כוס מים לכל אחד, ומי שמסיים ראשון בוחר את המשחק הבא.',
];
let lastWater = -1;
export async function waterBreak() {
  let i = Math.floor(Math.random() * WATER_IDEAS.length);
  if (i === lastWater) i = (i + 1) % WATER_IDEAS.length;
  lastWater = i;
  await showPenalty({ entries: [], title: WATER_IDEAS[i], bigTitle: 'הפסקת מים 💧', emoji: '💧', cls: 'penalty surprise' });
}

function surpriseGap() {
  if (state.mode === 'journey' && STAGES[state.journey.stage]?.chaos) return 2;
  return Math.random() < 0.5 ? 3 : 4;
}

// סוגר סיבוב: מסך "שתו!", עדכון מונים, הפתעת בר אם הגיע הזמן
export async function settle(result, { round = true, journey = false } = {}) {
  const { entries, notes } = buildEntries(result, { round, journey });
  save();
  await showPenalty({ title: result.title, sub: result.sub, entries, notes });
  if (round) {
    state.rounds += 1;
    if (!state.nextSurprise || state.nextSurprise < state.rounds) state.nextSurprise = state.rounds + surpriseGap();
    let surprised = false;
    if (state.rounds >= state.nextSurprise) {
      state.nextSurprise = state.rounds + surpriseGap();
      save();
      await runSurprise();
      surprised = true;
    }
    const w = waterDue(state.rounds, state.nextWater, state.water !== false);
    state.nextWater = w.next;
    if (w.due && surprised) state.nextWater = state.rounds + 1; // לא שתי הפתעות ברצף
    else if (w.due) {
      save();
      await waterBreak();
    }
    save();
  }
}

// ---------- גלגל עונש מהיר ----------
const WHEEL_COLORS = ['#2de2c8', '#a855f7', '#ff2d55', '#ffc94d', '#3cc8ff', '#ff6fb5', '#22e39a', '#ff9f1c'];
function wheelOptions() {
  const a = name(0);
  const b = name(1);
  return [
    { label: `${a}: צ'ייסר`, entries: [{ p: 0, shots: 1, reason: 'גלגל העונש' }] },
    { label: 'שניכם: 3 שלוקים', entries: [0, 1].map((p) => ({ p, sips: 3, reason: 'גלגל העונש', raw: true })) },
    { label: `${b}: צ'ייסר`, entries: [{ p: 1, shots: 1, reason: 'גלגל העונש' }] },
    { label: `${a}: 4 שלוקים`, entries: [{ p: 0, sips: 4, reason: 'גלגל העונש', raw: true, alt: true }] },
    { label: "שניכם: צ'ייסר", entries: [0, 1].map((p) => ({ p, shots: 1, reason: 'גלגל העונש' })) },
    { label: `${b}: 4 שלוקים`, entries: [{ p: 1, sips: 4, reason: 'גלגל העונש', raw: true, alt: true }] },
    { label: 'שובר + 2 לשני', entries: null },
    { label: 'שניכם: 2 שלוקים', entries: [0, 1].map((p) => ({ p, sips: 2, reason: 'גלגל העונש', raw: true })) },
  ];
}

export function openWheel() {
  const opts = wheelOptions();
  const n = opts.length;
  const seg = 360 / n;
  const stops = opts.map((_, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(',');
  const wheel = h('div', { class: 'wheel', style: { background: `conic-gradient(${stops})` } });
  opts.forEach((o, i) => {
    const ang = i * seg + seg / 2 - 90;
    wheel.append(h('div', { class: 'lbl', style: { transform: `rotate(${ang}deg)` } }, o.label));
  });
  const resultBox = h('div', { class: 'center pen-note' });
  let spun = false;
  const spinBtn = btn('🎡 סובבו את הגלגל', () => {
    if (spun) return;
    spun = true;
    spinBtn.disabled = true;
    const idx = Math.floor(Math.random() * n);
    // המחוון למעלה; פלח idx צריך להגיע ל-0deg
    const target = 360 * 5 + (360 - (idx * seg + seg / 2));
    wheel.style.transform = `rotate(${target}deg)`;
    buzz(HAPTIC.start);
    setTimeout(async () => {
      const opt = opts[idx];
      resultBox.textContent = `יצא: ${opt.label}`;
      let entries = opt.entries;
      if (!entries) {
        const p = Math.random() < 0.5 ? 0 : 1;
        entries = [{ p, vouchers: 1, reason: 'גלגל: שובר לחדר 🎟️' }, { p: 1 - p, sips: 2, reason: 'גלגל העונש', raw: true }];
      }
      o.close();
      const norm = entries.map((e) => ({ p: e.p, sips: e.sips || 0, shots: e.shots || 0, vouchers: e.vouchers || 0, reason: e.reason, alt: !!e.alt }));
      await showPenalty({ entries: norm, title: `גלגל העונש: ${opt.label}` });
    }, 3400);
  }, 'primary huge block');

  const quick = h('div', { class: 'row' },
    btn(`${name(0)} 🥃`, () => quickShot([0]), 'gold'),
    btn('שניכם 🥃', () => quickShot([0, 1]), 'gold'),
    btn(`${name(1)} 🥃`, () => quickShot([1]), 'gold'));

  function quickShot(ps) {
    o.close();
    showPenalty({ entries: ps.map((p) => ({ p, sips: 0, shots: 1, vouchers: 0, reason: "צ'ייסר עכשיו!" })), title: "בא לכם צ'ייסר? קיבלתם." });
  }

  const o = overlay([
    h('h2', { class: 'center' }, "🥃 צ'ייסר עכשיו"),
    quick,
    h('div', { class: 'muted center small' }, 'או שהגורל יחליט:'),
    h('div', { class: 'wheel-wrap' }, h('div', { class: 'wheel-pin' }), wheel),
    resultBox,
    spinBtn,
  ], { cls: 'sheet', dismiss: true });
}

export { sipWord, shotWord, pick };
