// שקט במרפסת — אפליקציה ראשית
import { state, save, onChange, resetEvening, resetAll, gameMem } from './core/store.js';
import { name, g, fill } from './core/gender.js';
import { h, clear, btn, buzz, HAPTIC, overlay, sheet, confirmBox, toast, seg, switchEl, put } from './core/ui.js';
import { draw as deckDraw, drawMany as deckDrawMany, pick } from './core/deck.js';
import { settle, openWheel, INTENSITY, showPenalty } from './core/engine.js';
import { STAGES } from './data/journey.js';
import VOUCHERS from './data/vouchers.js';
import { sfx } from './core/sfx.js';
import { GAMES, byId } from './games/index.js';
import { editPersonalList } from './games/forehead.js';
import { nightSummary, fmtDuration, rivalryTable, balancePick } from './core/summary.js';
import { editCustomContent, customCount } from './core/custom.js';
import { openBedroom, bedroomBack, voucherPool, voucherFill, agreementDone } from './core/bedroom.js';
import { openAvatarEditor, drunkOf, drunkLabel } from './core/avatar.js';
import { missionChip, missionTick, missionExpire } from './core/mission.js';
import { initBack, armExit } from './core/back.js';
import { posOf, nodeCount, stageOfNode, ZONES, newJourney, fixJourney, currentId, skipCurrent } from './core/journey.js';
import { mount as mount3d, refresh as refresh3d, preload as preload3d, debug as debug3d } from './core/stage3d.js';

const HEATS = [
  ['calm', '😌 רגוע'],
  ['comp', '⚔️ תחרותי'],
  ['spicy', '🔥 מחרמן'],
  ['mix', '🎲 ערבוב'],
];

const app = document.getElementById('app');
const topbar = h('header', { class: 'topbar' });
const navrow = h('nav', { class: 'navrow' });
const main = h('main', { id: 'main' });
clear(app);
app.append(topbar, navrow, main);

let current = null; // ctx של המשחק הפעיל
let swUpdatePending = false; // גרסה חדשה מחכה לטעינה מחדש
let view = 'home';
let gameAt = 0;

// ---------- חום / צבע ניאון ----------
function effectiveHeat() {
  const base = state.mode === 'journey' ? (STAGES[state.journey.stage]?.heat || 'mix') : (state.heat || 'mix');
  // ככל ששיכורים יותר התוכן מתחמם. רק מעלה, אף פעם לא מוריד.
  const lvl = Math.max(drunkOf(0), drunkOf(1));
  const order = ['calm', 'comp', 'spicy'];
  const i = order.indexOf(base);
  if (i < 0 || lvl < 2) return base;
  return order[Math.min(order.length - 1, i + (lvl >= 3 ? 2 : 1))];
}
function applyHeat() {
  document.body.dataset.heat = effectiveHeat();
}

// ---------- בר עליון ----------
function renderTopbar() {
  clear(topbar);
  topbar.classList.toggle('hidden', !state.setupDone);
  if (!state.setupDone) return;
  const chip = (p) => {
    const s = state.stats[p];
    return h('button', { type: 'button', class: `chip-player p${p}`, 'aria-label': `מונים של ${name(p)}`, onclick: () => openAdjust(p) },
      h('div', { class: 'nm' }, name(p)),
      h('div', { class: 'ct' }, h('span', null, `🥤${s.sips}`), h('span', null, `🥃${s.shots}`), h('span', null, `🎟️${s.vouchers}`)));
  };
  put(topbar, chip(0), h('div', { class: 'top-mid' }, h('button', { type: 'button', class: 'btn-chaser', onclick: () => { buzz(HAPTIC.tap); openWheel(); } }, "🥃 צ'ייסר עכשיו"), missionChip(renderTopbar)), chip(1));
}

function openAdjust(p) {
  buzz(HAPTIC.tap);
  const body = h('div', { class: 'stack' });
  function render() {
    clear(body);
    body.append(h('h2', { class: 'center' }, h('span', { class: `who${p}` }, name(p)), ' — תיקון מונים'));
    [['sips', '🥤 שלוקים'], ['shots', "🥃 צ'ייסרים"], ['vouchers', '🎟️ שוברים']].forEach(([k, label]) => {
      body.append(h('div', { class: 'adj' },
        h('span', null, label),
        h('button', { type: 'button', class: 'btn sm', 'aria-label': `פחות ${label}`, onclick: () => { state.stats[p][k] = Math.max(0, state.stats[p][k] - 1); save(); buzz(HAPTIC.tap); render(); } }, '−'),
        h('b', { class: 'val' }, String(state.stats[p][k])),
        h('button', { type: 'button', class: 'btn sm', 'aria-label': `יותר ${label}`, onclick: () => { state.stats[p][k] += 1; save(); buzz(HAPTIC.tap); render(); } }, '+')));
    });
    body.append(btn('סגירה', () => o.close(), 'block'));
  }
  const o = sheet(body);
  render();
}

document.addEventListener('stats-bump', (e) => {
  renderTopbar();
  const ps = new Set(e.detail || []);
  ps.forEach((p) => {
    const el = topbar.querySelector(`.chip-player.p${p}`);
    if (el) {
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    }
  });
});
onChange(() => {
  renderTopbar();
  renderNav();
});

// ---------- ניווט ----------
function renderNav() {
  clear(navrow);
  navrow.classList.toggle('hidden', !state.setupDone || view === 'game');
  if (!state.setupDone || view === 'game') { navrow.style.display = 'none'; return; }
  navrow.style.display = '';
  const total = state.stats[0].vouchers + state.stats[1].vouchers;
  navrow.append(
    view === 'home'
      ? h('button', { type: 'button', class: 'brand', 'aria-label': 'שקט במרפסת, למסך הבית', onclick: () => go('home') },
        h('img', { class: 'brand-mark', src: './icons/icon.svg', alt: '' }),
        h('span', { class: 'brand-word' }, 'שקט במרפסת'))
      : h('button', { type: 'button', class: 'iconbtn backbtn', onclick: () => { buzz(HAPTIC.tap); go('home'); } }, '→ חזור'),
    h('div', { class: 'navbtns' },
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'סיכום הלילה', onclick: () => openSummary() }, '📊'),
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'הולכים למיטה', onclick: () => enterBedroom() }, '🛏️ למיטה'),
      h('button', { type: 'button', class: 'iconbtn', onclick: () => go('vault') }, `🎟️ כספת${total ? ` (${total})` : ''}`),
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': state.sound ? 'להשתיק צלילים' : 'להפעיל צלילים', onclick: () => toggleSound() }, state.sound ? '🔔' : '🔕'),
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'הגדרות', onclick: () => go('settings') }, '⚙️')),
  );
}

function setFull(on) {
  main.classList.toggle('full', !!on);
  topbar.classList.toggle('hidden', !!on || !state.setupDone);
  const shell = main.querySelector('.gshell');
  if (shell) {
    shell.querySelector('.ghead')?.classList.toggle('hidden', !!on);
    shell.querySelector('.groot')?.classList.toggle('full', !!on);
  }
  let fab = document.querySelector('.fab-exit');
  if (on && !fab) {
    fab = h('button', { type: 'button', class: 'fab-exit', 'aria-label': 'יציאה מהמשחק', onclick: () => backFromGame() }, '✕');
    document.body.append(fab);
    // משחק שנפתח ישר במסך מלא: אין כותרת, אז הדילוג צף בצד השני
    if (Date.now() - gameAt < 150) document.body.append(h('button', { type: 'button', class: 'fab-exit fab-skip skipbtn', 'aria-label': 'לדלג למשחק אחר', onclick: () => skipGame() }, h('span', null, '⏭'), 'דלג'));
  } else if (!on) document.querySelectorAll('.fab-exit').forEach((f) => f.remove());
}

function stopGame() {
  if (current) {
    current.dispose();
    current = null;
  }
  setFull(false);
}

// gameAt: מתי התחיל המשחק (מוגדר למעלה)
let asking = false;
async function leaveGame() {
  if (current && current.busy) return;
  stopGame();
  go('home');
}
// באמצע משחק שואלים קודם, כדי שלחיצה בטעות לא תמחק אותו. בהתחלה או בסוף יוצאים מיד.
async function sureToLeave(text, yes) {
  if (!current || current.finished || Date.now() - gameAt < 8000) return true;
  if (asking) return false;
  asking = true;
  const was = current;
  const ok = await confirmBox(text, yes, 'ממשיכים לשחק');
  asking = false;
  return ok && current === was && !was.busy;
}
async function backFromGame() {
  if (current && current.busy) return;
  if (await sureToLeave('לצאת מהמשחק באמצע?', '→ כן, יוצאים')) leaveGame();
}
// "דלג": המשחק לא מעניין, עוברים מיד לאחר. בלי עונש, ובמסע נשארים באותו צומת.
async function skipGame() {
  if (!current || current.busy || current.finished) return;
  if (!(await sureToLeave('לדלג על המשחק הזה ולעבור לאחר?', '⏭ כן, מדלגים'))) return;
  const id = current.id;
  buzz(HAPTIC.start);
  if (state.mode === 'journey' && !state.journey.finished) { const nx = journeySkip(); if (nx) startGame(nx.id); else go('home'); return; }
  skipped.add(id);
  const pool = () => filteredGames().filter((gm) => !skipped.has(gm.id));
  if (!pool().length) { skipped.clear(); skipped.add(id); }
  const list = pool().length ? pool() : GAMES.filter((gm) => gm.id !== 'escape' && gm.id !== id);
  startGame(pick(list).id);
}
const skipped = new Set(); // משחק חופשי: מה שדילגתם עליו לא יחזור עד שייגמרו האחרים

// חזור: סוגר את השכבה העליונה. true = טופל
function handleBack() {
  const ov = [...document.querySelectorAll('.overlay:not(.closing)')].pop();
  if (ov) {
    if (ov.api?.dismiss) ov.api.close();
    else toast('קודם מסיימים עם החלון הזה 😉');
    return;
  }
  if (bedroomBack()) return;
  if (view === 'game') { backFromGame(); return; }
  if (view === 'vault' || view === 'settings') { go('home'); return; }
  toast('ללחוץ שוב על חזור כדי לצאת מהאפליקציה', 2500);
  armExit();
}

// נכנסים פנימה: מצב חדר שינה (מסך מלא, בלי אלכוהול)
function enterBedroom() {
  if (current && current.busy) return;
  if (view === 'game') stopGame();
  buzz(HAPTIC.start);
  openBedroom({ onExit: (r) => { applyHeat(); go(r && r.vault ? 'vault' : 'home'); } });
}

function go(v) {
  if (view === 'game' && v !== 'game') stopGame();
  if (swUpdatePending && v !== 'game') { window.location.reload(); return; }
  view = v;
  main.classList.remove('mapview');
  main.scrollTop = 0;
  applyHeat();
  renderNav();
  renderTopbar();
  if (v === 'setup') renderSetup();
  else if (v === 'home') { renderHome(); missionExpire(renderTopbar); }
  else if (v === 'vault') renderVault();
  else if (v === 'settings') renderSettings();
}

// ---------- מסך פתיחה ----------
function renderSetup() {
  clear(main);
  const setupHost = h('div', { class: 'duo3d' });
  const n0 = h('input', { type: 'text', maxlength: '16', placeholder: 'השם שלו', value: state.players[0].name, autocomplete: 'off', enterkeyhint: 'next' });
  const n1 = h('input', { type: 'text', maxlength: '16', placeholder: 'השם שלה', value: state.players[1].name, autocomplete: 'off', enterkeyhint: 'done' });
  n0.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); n1.focus(); } });
  n1.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); n1.blur(); } });
  main.append(
    h('div', { class: 'hero' },
      setupHost,
      h('h1', null, 'שקט במרפסת'),
      h('p', { class: 'muted' }, 'ערב שתייה לזוג, במרפסת, בלי רעש. 47 מיני-משחקים וחדר בריחה של 15 פרקים, מתחיל רגוע ונגמר בסף רתיחה.')),
    h('div', { class: 'card stack' },
      h('label', { class: 'field' }, '🙋‍♂️ השם שלו', n0),
      h('label', { class: 'field' }, '🙋‍♀️ השם שלה', n1),
      h('div', { class: 'field' }, h('b', null, '🔥 עוצמת שתייה'), seg(INTENSITY, state.intensity, (v) => { state.intensity = v; save(); })),
      h('p', { class: 'small muted' }, '🥤 כוס וודקה-בלו / בלאדי ו-🥃 צ\'ייסרים על השולחן.')),
    btn('יאללה למזוג 🥃', () => {
      state.players[0].name = n0.value.trim().slice(0, 16);
      state.players[1].name = n1.value.trim().slice(0, 16);
      state.setupDone = true;
      save();
      buzz(HAPTIC.start);
      requestWake();
      go('home');
    }, 'primary huge block'),
  );
  mountDuo(setupHost);
}

// ---------- בית ----------
// קטגוריות לסינון במסך הבית
const CATS = [
  ['all', '✨ הכול'],
  ['fav', '⭐ מועדפים'],
  ['talk', '💬 דיבור ודמיון'],
  ['speed', '⚡ מהירות'],
  ['brain', '🧠 ראש וזיכרון'],
  ['touch', '📳 חיישנים ומגע'],
];
const GAME_CAT = {
  story: 'talk', forehead: 'talk', taboo: 'talk', vote: 'talk', knowme: 'talk', truths: 'talk', nolaugh: 'talk', reverse: 'talk', bottle: 'talk', escape: 'talk',
  clock: 'speed', reflex: 'speed', sprint: 'speed', typing: 'speed', rhythm: 'speed',
  simon: 'brain', trivia: 'brain', battleship: 'brain', drawing: 'brain',
  twister: 'touch', steady: 'touch', tower: 'touch', balloon: 'touch',
  brim: 'touch', wire: 'touch', mines: 'talk', hotcold: 'touch', poison: 'brain', horses: 'speed', roulette: 'speed',
  scale: 'talk', auction: 'talk', backdraw: 'touch', blindmaze: 'touch', tray: 'touch', catmouse: 'brain', penalty: 'brain', halves: 'brain', highlow: 'brain', fishing: 'speed', hockey: 'speed', tug: 'speed',
  lips: 'talk', barman: 'brain', tictac: 'brain', snakes: 'speed', sumo: 'speed', lastline: 'brain', heist: 'talk', telepathy: 'talk', touchwhat: 'touch', pulse: 'touch', mission: 'talk',
};
function isFav(id) { return Array.isArray(state.favs) && state.favs.includes(id); }
function toggleFav(id) {
  if (!Array.isArray(state.favs)) state.favs = [];
  const i = state.favs.indexOf(id);
  if (i >= 0) state.favs.splice(i, 1);
  else state.favs.push(id);
  save();
  buzz(HAPTIC.tap);
}

function gameCard(gm, onPick) {
  const played = (state.played && state.played[gm.id]) || 0;
  const star = h('button', { type: 'button', class: `gstar ${isFav(gm.id) ? 'on' : ''}`, 'aria-label': isFav(gm.id) ? `להוריד את ${gm.title} מהמועדפים` : `להוסיף את ${gm.title} למועדפים` }, isFav(gm.id) ? '★' : '☆');
  star.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleFav(gm.id);
    const on = isFav(gm.id);
    star.classList.toggle('on', on);
    star.textContent = on ? '★' : '☆';
    star.setAttribute('aria-label', on ? `להוריד את ${gm.title} מהמועדפים` : `להוסיף את ${gm.title} למועדפים`);
    if (view === 'home' && state.homeCat === 'fav' && !on) renderHomeKeep();
  });
  const card = h('div', { class: `gcard cat-${GAME_CAT[gm.id] || 'talk'}`, role: 'button', tabindex: '0', 'data-id': gm.id, onclick: () => { buzz(HAPTIC.tap); onPick(gm.id); } },
    h('div', { class: 'em' }, gm.emoji),
    h('div', { class: 'tt' }, gm.title),
    h('div', { class: 'ds' }, gm.desc),
    played || Object.keys(state.played || {}).length < 3 ? null : h('span', { class: 'gnew' }, 'חדש'),
    star);
  card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(gm.id); } });
  return card;
}
// רענון מסך הבית בלי לקפוץ לראש הדף
function renderHomeKeep() {
  const y = main.scrollTop;
  renderHome();
  main.scrollTop = y;
}

function modeTabs() {
  const tabs = h('div', { class: 'tabs seg' });
  [['free', '🎲 משחק חופשי'], ['journey', '🧭 מסע']].forEach(([m, label]) => {
    tabs.append(h('button', { type: 'button', class: state.mode === m ? 'on' : '', onclick: () => { state.mode = m; save(); buzz(HAPTIC.tap); go('home'); } }, label));
  });
  return tabs;
}

function renderHome() {
  clear(main);
  if (state.mode === 'journey') { renderJourney(); return; }
  const host = h('div', { class: 'duo3d' });
  main.append(modeTabs(), h('div', { class: 'duo-card' }, host, playersPanel()));
  renderFree();
  main.append(h('div', { class: 'card stack bed-card', style: { marginTop: '16px' } },
    h('b', null, '🚪 מוכנים להיכנס פנימה?'),
    h('div', { class: 'small muted' }, 'מצב חדר שינה: בלי אלכוהול, עם הסכם מיטה (כן/אולי/לא) ושלבים מודרכים. יש כפתור עצירה בכל רגע.'),
    btn(agreementDone() ? '🚪 נכנסים פנימה' : '🤝 הסכם מיטה ונכנסים פנימה', () => enterBedroom(), 'gold block'),
    btn('⏭️ דלג לשלב החם', () => skipToHot(), 'ghost block')));
  mountDuo(host);
}

// שתי הדמויות מקרוב, במקום שבו הן נמצאות במסע
function mountDuo(host, react = null) {
  const j = state.journey;
  const pos = typeof j.shown === 'number' && j.shown < nodeCount(STAGES) ? j.shown : 0;
  mount3d(host, 'duo', { journey: { pos, shown: pos, emoji: '', react }, onTap: (k, p) => { if (k === 'person' && view !== 'game') openAvatarEditor(p, afterEdit); } });
}
const afterEdit = () => go(state.setupDone ? 'home' : 'setup');

// כרטיס מודגש: חדר הבריחה, עם ההתקדמות
function escapeCard() {
  const e = state.escape || { ch: 0, done: false };
  const total = 15;
  const label = e.done ? 'ברחתם! אפשר להתחיל מחדש' : e.ch > 0 ? `נעצרתם בפרק ${e.ch + 1} מתוך ${total}` : '15 פרקים של חידות, קודים ומשימות זוגיות';
  return h('button', { type: 'button', class: 'escape-card', onclick: () => { buzz(HAPTIC.tap); startGame('escape'); } },
    h('div', { class: 'esc-ic' }, '🗝️'),
    h('div', { class: 'esc-txt' },
      h('div', { class: 'esc-kicker' }, 'חדר בריחה בסיפור'),
      h('div', { class: 'esc-name' }, 'ננעלנו במרפסת'),
      h('div', { class: 'small muted' }, label),
      h('div', { class: 'progress' }, h('i', { style: { width: `${Math.round((e.done ? total : e.ch) / total * 100)}%` } }))),
    h('div', { class: 'esc-go' }, e.ch > 0 && !e.done ? '▶' : '🔦'));
}

function filteredGames() {
  const cat = state.homeCat || 'all';
  const list = GAMES.filter((gm) => gm.id !== 'escape');
  if (cat === 'all') return list;
  if (cat === 'fav') return list.filter((gm) => isFav(gm.id));
  return list.filter((gm) => GAME_CAT[gm.id] === cat);
}

function surprise() {
  const list = filteredGames();
  const pool = list.length ? list : GAMES.filter((gm) => gm.id !== 'escape');
  const last = state.log && state.log.length ? state.log[state.log.length - 1].g : null;
  const fresh = pool.filter((gm) => gm.id !== last);
  const pickFrom = fresh.length ? fresh : pool;
  // משחקים שעוד לא שיחקתם מקבלים עדיפות קלה
  const weighted = [];
  pickFrom.forEach((gm) => { const n = (state.played && state.played[gm.id]) || 0; for (let k = 0; k < (n ? 1 : 3); k++) weighted.push(gm); });
  const gm = pick(weighted);
  buzz(HAPTIC.start);
  toast(`🎲 יצא: ${gm.emoji} ${gm.title}`, 1600);
  startGame(gm.id);
}

function renderFree() {
  main.append(escapeCard());
  const chips = h('div', { class: 'chips heat-chips' });
  HEATS.forEach(([k, label]) => {
    chips.append(h('button', { type: 'button', class: `chip ${state.heat === k ? 'on' : ''}`, onclick: () => { state.heat = k; save(); buzz(HAPTIC.tap); renderHomeKeep(); applyHeat(); } }, label));
  });
  const cats = h('div', { class: 'cat-row' });
  CATS.forEach(([k, label]) => {
    const count = k === 'fav' ? (state.favs || []).filter((id) => byId[id]).length : null;
    cats.append(h('button', { type: 'button', class: `cat ${state.homeCat === k ? 'on' : ''}`, onclick: () => { state.homeCat = k; save(); buzz(HAPTIC.tap); renderHomeKeep(); } }, count != null ? `${label} (${count})` : label));
  });
  const list = filteredGames();
  const grid = h('div', { class: 'grid' });
  list.forEach((gm) => grid.append(gameCard(gm, (id) => startGame(id))));
  main.append(
    h('div', { class: 'section-label' }, 'רמת חום לתוכן'), chips,
    h('div', { class: 'free-tools' },
      h('div', { class: 'section-label' }, `המשחקים (${list.length})`),
      btn('🎲 תפתיעו אותנו', () => surprise(), 'sm surprise-btn')),
    cats,
    list.length ? grid : h('div', { class: 'card center muted' }, state.homeCat === 'fav' ? 'עוד אין מועדפים. לוחצים על ☆ בפינה של משחק כדי לשמור אותו כאן.' : 'אין משחקים בקטגוריה הזו.'));
}

// כפתור "דלג לשלב החם": קופצים לשלב האחרון במסע (סף רתיחה)
function skipToHot() {
  state.mode = 'journey';
  state.journey = newJourney(STAGES, STAGES.length - 1, state.journey.shown);
  save();
  buzz(HAPTIC.start);
  toast('קפצנו לשלב החם 🔥');
  go('home');
}

let pendingNote = null;

// המשחק בצומת הנוכחי של המפה. הסדר נקבע מראש במסלול, וכל משחק מופיע במסע פעם אחת.
function journeyNext() {
  const j = fixJourney(STAGES, state.journey);
  const pos = posOf(STAGES, j);
  if (j.balanced !== pos) {
    j.balanced = pos;
    // מאזן חכם: מי שמפגר מקבל קודם משחק שהוא חזק בו, מתוך מה שנשאר בשלב
    const list = j.route[j.stage];
    const bal = balancePick(list.slice(j.rounds).filter((id) => !j.skipped.includes(id)), state.log, state.rivalry?.gameWins);
    if (bal && Math.random() < 0.7) {
      const at = list.indexOf(bal.id);
      [list[j.rounds], list[at]] = [list[at], list[j.rounds]];
      pendingNote = `⚖️ מאזן חכם: ${name(bal.p)} ${g(bal.p, 'מפגר', 'מפגרת')} הערב, אז בחרתי משחק ש${g(bal.p, 'הוא', 'היא')} ${g(bal.p, 'חזק', 'חזקה')} בו`;
    }
    save();
  }
  return byId[currentId(j)];
}

// דלג במסע: משחק אחר באותו צומת, והמשחק הזה יחכה בסוף השלב. דילגתם על כל מה שנשאר? ממשיכים הלאה.
function journeySkip() {
  const j = fixJourney(STAGES, state.journey);
  pendingNote = null;
  if (skipCurrent(j)) {
    const up = stageUp(j);
    toast(up ? `דילגתם על כל מה שנשאר בשלב, ממשיכים ל${ZONES[j.stage].name} ${ZONES[j.stage].emoji}` : 'דילגתם על כל מה שנשאר, הגעתם לדלת 🚪', 2600);
  }
  save();
  applyHeat();
  return j.finished ? null : journeyNext();
}

function stageUp(j) {
  if (j.stage >= STAGES.length - 1) { j.finished = true; return false; }
  j.stage += 1;
  j.rounds = 0;
  j.skipped = [];
  return true;
}

// להתחיל את המסע מהתחלה: סדר משחקים חדש, הכימיה והשכרות מתאפסות. שמות, דמויות, שוברים וניקוד נשארים.
async function restartJourney() {
  buzz(HAPTIC.tap);
  if (!await confirmBox('להתחיל את המסע מהתחלה? חוזרים למרפסת, עם סדר משחקים חדש, ומד הכימיה מתאפס. השמות, הדמויות, השוברים והניקוד נשארים.', '🔄 כן, מהתחלה', 'ביטול')) return false;
  state.mode = 'journey';
  state.journey = newJourney(STAGES, 0, 0);
  state.chem = 0;
  state.chemOpened = false;
  state.players.forEach((p) => { p.drunk = 0; });
  save();
  applyHeat();
  buzz(HAPTIC.start);
  toast('מסע חדש יצא לדרך 🌙');
  go('home');
  return true;
}

function winsOf(p) {
  return state.log.filter((e) => e.w === p).length;
}

// לוח הדמויות: עיצוב, ניקוד וכפתור "אני שיכור" (מסמן בלבד, לא משנה כמות שתייה)
function playersPanel() {
  const box = h('div', { class: 'players-panel' });
  [0, 1].forEach((p) => {
    const drunk = h('button', { type: 'button' });
    const paint = () => {
      const d = drunkOf(p);
      drunk.className = `drunk-btn d${d}`;
      drunk.textContent = d ? `🥴 ${drunkLabel(p)}` : `🥴 אני ${g(p, 'שיכור', 'שיכורה')}`;
    };
    paint();
    drunk.addEventListener('click', () => {
      state.players[p].drunk = (drunkOf(p) + 1) % 4;
      save();
      buzz(HAPTIC.ok);
      applyHeat();
      paint(); // מעדכנים במקום, בלי לצייר את כל המסך מחדש
      refresh3d();
    });
    box.append(h('div', { class: `pcard p${p}` },
      h('div', { class: 'pc-top' },
        h('span', { class: `pname who${p}` }, name(p)),
        h('span', { class: 'small' }, `🏆 ${winsOf(p)}`),
        h('button', { type: 'button', class: 'pc-edit', 'aria-label': `עיצוב הדמות של ${name(p)}`, onclick: () => { buzz(HAPTIC.tap); openAvatarEditor(p, afterEdit); } }, '🎨')),
      drunk));
  });
  return box;
}

function renderJourney() {
  const j = fixJourney(STAGES, state.journey);
  main.classList.add('mapview');
  const pos = posOf(STAGES, j);
  const last = nodeCount(STAGES) - 1;
  const atDoor = j.finished || pos === last;
  const game = atDoor ? null : journeyNext();
  const chem = Math.round(Math.max(0, Math.min(100, state.chem || 0)));
  const si = stageOfNode(STAGES, pos);
  const play = () => { buzz(HAPTIC.start); if (atDoor) enterBedroom(); else startGame(journeyNext().id); };

  const host = h('div', { class: 'map3d' });
  const top = h('div', { class: 'hud-top' },
    modeTabs(),
    h('div', { class: 'chem', role: 'img', 'aria-label': `כימיה משותפת ${chem} אחוז` },
      h('span', null, '💞'), h('div', { class: 'progress' }, h('i', { style: { width: `${chem}%` } })), h('b', null, `${chem}%`)));
  const side = h('div', { class: 'hud-side' },
    h('button', { type: 'button', class: 'hud-btn', onclick: () => stagesSheet() }, h('span', null, '🧭'), 'שלבים'),
    h('button', { type: 'button', class: 'hud-btn', onclick: () => restartJourney() }, h('span', null, '🔄'), 'מהתחלה'),
    h('button', { type: 'button', class: 'hud-btn hot', onclick: () => skipToHot() }, h('span', null, '🔥'), 'לשלב החם'));
  const bottom = h('div', { class: 'hud-bottom' },
    playersPanel(),
    h('div', { class: 'hud-card' },
      h('div', { class: 'hud-zone' }, atDoor ? `${ZONES[si].emoji} עברתם את כל המסע` : `${ZONES[si].emoji} ${ZONES[si].name} · תחנה ${pos + 1} מתוך ${last}`),
      h('div', { class: 'hud-title' }, atDoor ? 'הגעתם לדלת הקסומה' : `שניכם הולכים ל${game.title} ${game.emoji}`),
      h('div', { class: 'hud-play' },
        btn(atDoor ? '🚪 נכנסים פנימה' : '▶ יוצאים לדרך', play, 'primary huge'),
        atDoor ? null : h('button', { type: 'button', class: 'btn hud-dice', 'aria-label': 'לדלג למשחק אחר', onclick: () => { buzz(HAPTIC.tap); journeySkip(); go('home'); } }, h('span', null, '⏭'), 'דלג'))));
  main.append(host, top, side, bottom);

  const shown = typeof j.shown === 'number' ? j.shown : pos;
  j.shown = pos;
  if (shown !== pos) { save(); if (shown < pos) buzz([20, 40, 20]); }
  mount3d(host, 'map', {
    journey: { pos, shown, emoji: game ? game.emoji : '' },
    insets: () => ({ top: top.offsetHeight, bottom: bottom.offsetHeight + 14 }),
    onWalk: (on) => { if (!on) buzz(HAPTIC.ok); },
    onTap: (kind, data) => {
      if (kind === 'person') openAvatarEditor(data, afterEdit);
      else if (kind === 'play') play();
      else if (kind === 'door') enterBedroom();
      else if (kind === 'node') toast(data < pos ? 'כאן כבר הייתם ✓' : 'עוד לא הגעתם לכאן. גוררים כדי להציץ קדימה 👀');
    },
  });
  if (chem >= 100 && !state.chemOpened) {
    state.chemOpened = true;
    save();
    toast('💞 הכימיה מלאה! הדלת נפתחת...', 2600);
    setTimeout(() => { if (view === 'home' && !document.querySelector('.overlay')) enterBedroom(); }, 3000);
  }
}

// קפיצה לשלב
function stagesSheet() {
  buzz(HAPTIC.tap);
  const j = state.journey;
  const body = h('div', { class: 'stack' }, h('h2', { class: 'center' }, '🧭 לאיזה שלב קופצים?'));
  STAGES.forEach((st, i) => {
    body.append(h('button', { type: 'button', class: `btn block stage-row ${i === j.stage && !j.finished ? 'on' : ''}`, onclick: () => {
      state.journey = newJourney(STAGES, i, j.shown);
      save();
      buzz(HAPTIC.ok);
      o.close();
      go('home');
    } }, h('span', { class: 'sr-em' }, ZONES[i].emoji), h('span', null, h('b', null, `${st.name}`), h('small', null, `${ZONES[i].name} · ${st.desc}`))));
  });
  body.append(btn('🔄 להתחיל את המסע מהתחלה', async () => { o.close(); await restartJourney(); }, 'block'), btn('סגירה', () => o.close(), 'ghost block'));
  const o = sheet(body);
}

function journeyAdvance(gameId) {
  if (state.mode !== 'journey' || state.journey.finished) return null;
  const j = fixJourney(STAGES, state.journey);
  if (gameId !== currentId(j)) return null; // סיבוב נוסף של משחק שכבר עברנו לא מקדם
  j.rounds += 1;
  if (j.rounds < STAGES[j.stage].rounds) { save(); return null; }
  const up = stageUp(j);
  save();
  applyHeat();
  return up ? 'up' : 'done';
}

function celebrate(kind) {
  return new Promise((resolve) => {
    const st = STAGES[state.journey.stage];
    buzz(HAPTIC.start);
    const o = overlay([
      h('div', { class: 'surprise-em' }, kind === 'done' ? '🏁' : st.emoji),
      h('div', { class: 'pen-title' }, kind === 'done' ? 'סוף המסע!' : 'עליתם שלב!'),
      h('h2', { class: 'center' }, kind === 'done' ? 'סף רתיחה — הושג 🔥' : `שלב ${state.journey.stage + 1}: ${st.name}`),
      h('p', { class: 'center' }, kind === 'done' ? 'הכספת מלאה בשוברים. לכו לממש.' : st.desc),
      btn('יאללה ▶', () => { o.close(); resolve(); }, 'primary huge block'),
    ], { cls: 'penalty surprise' });
  });
}

// ---------- מעטפת משחק ----------
function makeCtx(gm, root) {
  const listeners = [];
  const timers = new Set();
  const intervals = new Set();
  const rafs = new Set();
  const cleanups = [];
  const mem = gameMem(gm.id);
  const journey = state.mode === 'journey';
  const ctx = {
    id: gm.id,
    root,
    alive: true,
    busy: false,
    mem,
    heat: effectiveHeat(),
    on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts);
      listeners.push({ target, type, fn, opts });
    },
    offAll(target) {
      for (let i = listeners.length - 1; i >= 0; i--) {
        const l = listeners[i];
        if (!target || l.target === target) {
          l.target.removeEventListener(l.type, l.fn, l.opts);
          listeners.splice(i, 1);
        }
      }
    },
    timeout(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); if (ctx.alive) fn(); }, ms);
      timers.add(id);
      return id;
    },
    interval(fn, ms) {
      const id = setInterval(() => { if (ctx.alive) fn(); }, ms);
      intervals.add(id);
      return id;
    },
    raf(fn) {
      const id = requestAnimationFrame((t) => { rafs.delete(id); if (ctx.alive) fn(t); });
      rafs.add(id);
      return id;
    },
    addCleanup(fn) { cleanups.push(fn); },
    dispose() {
      if (!ctx.alive) return;
      ctx.alive = false;
      ctx.offAll();
      timers.forEach((id) => clearTimeout(id));
      intervals.forEach((id) => clearInterval(id));
      rafs.forEach((id) => cancelAnimationFrame(id));
      timers.clear();
      intervals.clear();
      rafs.clear();
      cleanups.splice(0).forEach((fn) => { try { fn(); } catch (e) { console.warn(e); } });
    },
    debugCounts() { return { listeners: listeners.length, timers: timers.size, intervals: intervals.size, rafs: rafs.size }; },
    draw: (key, items) => deckDraw(key, items, ctx.heat),
    drawHeat: (key, items, heat) => deckDraw(key, items, heat),
    drawMany: (key, items, n) => deckDrawMany(key, items, ctx.heat, n),
    starter() {
      mem.starter = mem.starter == null ? (Math.random() < 0.5 ? 0 : 1) : 1 - mem.starter;
      save();
      return mem.starter;
    },
    saveMem: () => save(),
    setFull,
    exit: () => leaveGame(),
    async drink(result) {
      if (!ctx.alive) return;
      ctx.busy = true;
      try { await settle(result, { round: false, journey }); } finally { ctx.busy = false; }
    },
    async finish(result) {
      if (!ctx.alive || ctx.finished) return;
      ctx.finished = true;
      ctx.busy = true;
      ctx.offAll();
      setFull(false);
      try {
        await settle(result, { round: true, journey });
      } finally {
        ctx.busy = false;
      }
      logGame(gm.id, result?.winner);
      missionTick(gm.id);
      renderTopbar();
      const adv = journey ? journeyAdvance(gm.id) : null;
      if (adv) await celebrate(adv);
      if (ctx.alive) endScreen(gm, result, adv);
    },
  };
  return ctx;
}

function startGame(id) {
  const gm = byId[id];
  if (!gm) return;
  stopGame();
  view = 'game';
  main.classList.remove('mapview');
  applyHeat();
  renderNav();
  renderTopbar();
  clear(main);
  main.scrollTop = 0;
  const groot = h('div', { class: 'groot' });
  const shell = h('div', { class: 'gshell' },
    h('div', { class: 'ghead' },
      h('button', { type: 'button', class: 'iconbtn backbtn', 'aria-label': 'חזור, יציאה מהמשחק', onclick: () => backFromGame() }, '→ חזור'),
      h('span', { class: 'tt' }, `${gm.emoji} ${gm.title}`),
      gm.id === 'escape' && state.mode !== 'journey' ? null : h('button', { type: 'button', class: 'iconbtn skipbtn', 'aria-label': 'לדלג למשחק אחר', onclick: () => skipGame() }, '⏭ דלג')),
    groot);
  main.append(shell);
  current = makeCtx(gm, groot);
  gameAt = Date.now();
  requestWake();
  if (pendingNote) { toast(pendingNote, 3800); pendingNote = null; }
  try {
    gm.start(current);
  } catch (e) {
    console.error(e);
    clear(groot);
    groot.append(h('div', { class: 'card center' }, h('h2', null, 'אופס 😵'), h('p', null, 'המשחק נתקע. אפשר לנסות שוב או לבחור משחק אחר.')), btn('חזרה', () => leaveGame(), 'primary block'));
  }
}

function endScreen(gm, result, adv) {
  const root = current?.root;
  if (!root) return;
  clear(root);
  main.querySelector('.skipbtn')?.remove(); // המשחק נגמר, אין על מה לדלג
  const journey = state.mode === 'journey';
  const w = result?.winner;
  const endHost = h('div', { class: 'duo3d end3d' });
  put(root, 
    h('div', { class: 'card glow stack center' },
      endHost,
      h('h2', null, w === 0 || w === 1 ? `${gm.emoji} ${name(w)} ${g(w, 'ניצח', 'ניצחה')}!` : `${gm.emoji} תיקו! שניכם ביחד`),
      result?.title ? h('p', { class: 'muted' }, result.title) : null,
      journey && !state.journey.finished ? h('div', { class: 'small muted' }, `${STAGES[state.journey.stage].emoji} ${STAGES[state.journey.stage].name} · ${state.journey.rounds}/${STAGES[state.journey.stage].rounds}`) : null),
    journey ? btn('🗺️ חזרה למפה, ממשיכים ביחד', () => go('home'), 'primary huge block') : null,
    adv === 'done' ? btn('🎟️ לכספת השוברים', () => go('vault'), 'gold huge block') : null,
    adv === 'done' ? btn('📊 סיכום הלילה', () => openSummary(), 'block') : null,
    adv === 'done' ? btn('🔄 מסע חדש מהתחלה', () => restartJourney(), 'block') : null,
    btn(`🔁 עוד סיבוב של ${gm.title}`, () => startGame(gm.id), `${journey ? '' : 'primary huge '}block`),
    journey ? null : btn('🎮 משחק אחר', () => go('home'), 'ghost block'),
  );
  root.scrollTop = 0;
  main.scrollTop = 0;
  mountDuo(endHost, { w: w === 0 || w === 1 ? w : null });
}

// ---------- סיכום הלילה ----------
function logGame(id, winner) {
  if (!Array.isArray(state.log)) state.log = [];
  if (!state.nightStart) state.nightStart = Date.now();
  state.log.push({ g: id, w: winner === 0 || winner === 1 ? winner : null, t: Date.now() });
  if (!state.played || typeof state.played !== 'object') state.played = {};
  state.played[id] = (state.played[id] || 0) + 1;
  if (winner === 0 || winner === 1) {
    if (!state.rivalry || typeof state.rivalry !== 'object') state.rivalry = { nights: [], gameWins: {} };
    if (!state.rivalry.gameWins) state.rivalry.gameWins = {};
    const gw = state.rivalry.gameWins[id] || [0, 0];
    gw[winner] += 1;
    state.rivalry.gameWins[id] = gw;
  }
  if (state.log.length > 400) state.log.splice(0, state.log.length - 400);
  // מד כימיה: מתמלא לאורך כל המסע, כך שהדלת נפתחת לבד רק לקראת הסוף. תיקו ממלא קצת יותר.
  const tie = !(winner === 0 || winner === 1);
  state.chem = Math.min(100, (state.chem || 0) + (100 / (nodeCount(STAGES) - 1)) * (tie ? 1.2 : 1));
  if (state.chem > 99.5) state.chem = 100;
  state.lastWin = { w: tie ? null : winner, t: Date.now() };
  save();
}

function summaryText(s) {
  const lines = [`🌙 סיכום הלילה בשקט במרפסת`];
  if (s.duration) lines.push(`⏱️ ${fmtDuration(s.duration)} · ${s.games} משחקים`);
  if (s.champ != null) lines.push(`👑 ${g(s.champ, 'אלוף', 'אלופת')} הערב: ${name(s.champ)} (${s.wins[s.champ]}:${s.wins[1 - s.champ]})`);
  else lines.push(`🤝 תיקו בניצחונות: ${s.wins[0]}:${s.wins[1]}`);
  if (s.camel != null) lines.push(`🐪 ${g(s.camel, 'הגמל', 'הגמלה')} של הערב: ${name(s.camel)}`);
  [0, 1].forEach((p) => lines.push(`${name(p)}: 🥤${s.stats[p].sips} 🥃${s.stats[p].shots} 🎟️${s.stats[p].vouchers}`));
  if (s.favorite) lines.push(`🎮 המשחק של הערב: ${byId[s.favorite[0]]?.title || s.favorite[0]} (${s.favorite[1]} פעמים)`);
  const r = rivalryNow(s);
  if (r.total > 1) lines.push(`⚔️ טבלת היריבות: ${name(0)} ${r.nights[0]} · ${name(1)} ${r.nights[1]}${r.ties ? ` · תיקו ${r.ties}` : ''} (מתוך ${r.total} ערבים)`);
  return lines.join('\n');
}

function rivalryNow(s) {
  return rivalryTable(state.rivalry, s.games ? { champ: s.champ } : null);
}

function openSummary() {
  buzz(HAPTIC.tap);
  const s = nightSummary({ log: state.log || [], stats: state.stats, nightStart: state.nightStart, rounds: state.rounds });
  const gname = (id) => (byId[id] ? `${byId[id].emoji} ${byId[id].title}` : id);
  const body = h('div', { class: 'stack' });
  if (!s.games) {
    body.append(h('h2', { class: 'center' }, '📊 סיכום הלילה'), h('p', { class: 'center muted' }, 'עוד לא סיימתם אף משחק הערב. תחזרו לכאן בסוף הלילה 🌙'));
    const o0 = overlay(body, { cls: 'sheet', dismiss: true });
    body.append(btn('סגירה', () => o0.close(), 'ghost block'));
    return;
  }
  put(body, 
    h('div', { class: 'surprise-em' }, '🌙'),
    h('div', { class: 'pen-title' }, 'סיכום הלילה'),
    h('p', { class: 'center muted' }, `${s.duration ? `${fmtDuration(s.duration)} · ` : ''}${s.games} משחקים`),
    h('div', { class: 'pen-note' }, s.champ != null
      ? `👑 ${name(s.champ)} ${g(s.champ, 'אלוף', 'אלופת')} הערב, ${s.wins[s.champ]}:${s.wins[1 - s.champ]} בניצחונות`
      : `🤝 תיקו מושלם בניצחונות, ${s.wins[0]}:${s.wins[1]}`),
    s.camel != null ? h('div', { class: 'pen-note' }, `🐪 ${name(s.camel)} ${g(s.camel, 'הגמל', 'הגמלה')} של הערב, הכי הרבה שתייה`) : null,
    s.favorite ? h('div', { class: 'pen-note' }, `🎮 המשחק של הערב: ${gname(s.favorite[0])}, ${s.favorite[1]} פעמים`) : null,
  );
  const rv = rivalryNow(s);
  if (rv.total > 1) {
    const lead = rv.nights[0] === rv.nights[1] ? null : (rv.nights[0] > rv.nights[1] ? 0 : 1);
    body.append(h('div', { class: 'pen-note' },
      `⚔️ טבלת היריבות (${rv.total} ערבים, כולל הערב): ${name(0)} ${rv.nights[0]} · ${name(1)} ${rv.nights[1]}${rv.ties ? ` · תיקו ${rv.ties}` : ''}`,
      lead == null ? ' · שוויון, הכול פתוח' : ` · ${name(1 - lead)}, יש על מה לנקום 😈`));
  }
  [0, 1].forEach((p) => {
    const st = s.stats[p];
    body.append(h('div', { class: `pen-player p${p}` },
      h('div', { class: 'pen-head' }, h('span', { class: `pen-name who${p}` }, name(p)),
        h('div', { class: 'pen-tot' }, h('span', null, `🏆 ${s.wins[p]}`), h('span', null, `🥤 ${st.sips}`), h('span', null, `🥃 ${st.shots}`), h('span', null, `🎟️ ${st.vouchers}`))),
      s.best[p] ? h('div', { class: 'small' }, `הכי ${g(p, 'חזק', 'חזקה')} ב${gname(s.best[p][0])} (${s.best[p][1]} ניצחונות)`) : null));
  });
  const o = overlay(body, { cls: 'sheet', dismiss: true });
  body.append(
    btn('📤 לשתף את הסיכום', async () => {
      const text = summaryText(s);
      try {
        if (navigator.share) { await navigator.share({ text }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(text); toast('הסיכום הועתק 📋'); } catch { toast('לא הצלחתי להעתיק'); }
    }, 'primary block'),
    btn('🌙 לאפס ולהתחיל ערב חדש', async () => {
      o.close();
      if (await confirmBox('לאפס את הערב? המונים, השוברים וההתקדמות במסע יתאפסו. השמות וההגדרות נשמרים.', 'כן, ערב חדש', 'ביטול')) {
        resetEvening();
        toast('ערב חדש התחיל 🌙');
        go('home');
      }
    }, 'ghost block'),
    btn('סגירה', () => o.close(), 'ghost block'),
  );
}

// ---------- כספת שוברים ----------
const VOUCHER_MAX = 80;

function addCustomVoucher(text) {
  const t = text.trim().replace(/\s+/g, ' ').slice(0, VOUCHER_MAX);
  if (!t) return '';
  const i = state.voucherCustom.indexOf(t);
  if (i >= 0) state.voucherCustom.splice(i, 1);
  state.voucherCustom.push(t);
  if (state.voucherCustom.length > 40) state.voucherCustom.splice(0, state.voucherCustom.length - 40);
  return t;
}

function renderVault() {
  clear(main);
  main.append(h('h2', null, '🎟️ כספת השוברים לחדר'), h('p', { class: 'muted small' }, 'כל שובר שהרווחתם במרפסת נשמר כאן. מממשים כשנכנסים פנימה: כותבים מה יהיה בשובר, או נותנים לאפליקציה להגריל.'));
  [0, 1].forEach((p) => {
    const n = state.stats[p].vouchers;
    main.append(h('div', { class: 'card stack' },
      h('div', { class: 'row' }, h('b', { class: `who${p}`, style: { flex: '1' } }, name(p)), h('span', { class: 'pill' }, `🎟️ ${n}`)),
      n > 0
        ? btn('לממש שובר 🎟️', () => redeem(p), 'gold block')
        : h('div', { class: 'small muted' }, `עוד אין שוברים. ${g(p, 'תנצח', 'תנצחי')} בשלב "סף רתיחה" או במשחקים כדי לאסוף.`)));
  });
  main.append(btn('🚪 נכנסים פנימה (חדר שינה)', () => enterBedroom(), 'primary block'));
  main.append(btn(`✍️ השוברים שכתבנו${state.voucherCustom.length ? ` (${state.voucherCustom.length})` : ''}`, editCustomVouchers, 'ghost block'));
  if (state.redeemed.length) {
    const list = h('div', { class: 'list' });
    state.redeemed.slice().reverse().forEach((r) => list.append(h('div', { class: 'list-item' }, h('span', null, h('b', { class: `who${r.p}` }, name(r.p)), ` · ${r.own ? '✍️ ' : ''}${r.t}`))));
    main.append(h('h3', { style: { marginTop: '16px' } }, 'מומשו הערב'), list);
  }
}

// עריכת רשימת השוברים האישיים (נכנסים גם להגרלה)
function editCustomVouchers() {
  let o = null;
  const body = h('div', { class: 'stack' });
  function render() {
    clear(body);
    const input = h('textarea', { maxlength: String(VOUCHER_MAX), rows: '2', placeholder: 'למשל: ערב סרט שאני בוחר/ת, בלי ויכוחים', autocomplete: 'off', enterkeyhint: 'done' });
    const add = () => {
      if (!addCustomVoucher(input.value)) { toast('כתבו קודם מה יהיה בשובר'); return; }
      save();
      render();
      body.querySelector('textarea')?.focus();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    body.append(
      h('h2', null, '✍️ השוברים שכתבנו'),
      h('p', { class: 'muted small' }, 'שוברים שכתבתם בעצמכם. כשמגרילים שובר בכספת, הם נכנסים להגרלה יחד עם השוברים של האפליקציה. נשמר בטלפון.'),
      input,
      btn('➕ הוספה לרשימה', add, 'primary block'),
      h('div', { class: 'list' }, state.voucherCustom.length
        ? state.voucherCustom.slice().reverse().map((t) => h('div', { class: 'list-item' }, h('span', null, t), h('button', { type: 'button', 'aria-label': 'מחיקה', onclick: () => { const i = state.voucherCustom.indexOf(t); if (i >= 0) state.voucherCustom.splice(i, 1); save(); render(); } }, '✕')))
        : h('p', { class: 'muted center' }, 'עוד לא כתבתם שוברים.')),
      btn('סיימתי ✔', () => o.close(), 'block'),
    );
  }
  render();
  o = sheet([body]);
  o.onclose = () => { if (view === 'vault') renderVault(); };
}

// מימוש: לכתוב שובר משלך או להגריל
function redeem(p) {
  if (state.stats[p].vouchers <= 0) return;
  let o = null;
  let done = false;
  const input = h('textarea', { maxlength: String(VOUCHER_MAX), rows: '3', placeholder: 'מה יהיה בשובר? למשל: עיסוי כפות רגליים עכשיו', autocomplete: 'off', enterkeyhint: 'done' });
  const counter = h('div', { class: 'small muted', style: { textAlign: 'left' } }, `0/${VOUCHER_MAX}`);
  input.addEventListener('input', () => { counter.textContent = `${input.value.length}/${VOUCHER_MAX}`; });
  const writeOwn = () => {
    const t = input.value.trim().replace(/\s+/g, ' ').slice(0, VOUCHER_MAX);
    if (!t) { toast('כתבו קודם מה יהיה בשובר'); input.focus(); return; }
    finish(addCustomVoucher(t), true);
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); writeOwn(); } });
  const drawRandom = () => {
    // שוברים מיניים בלבד; אם יש הסכם מיטה, רק פעולות ששניכם לא אמרתם עליהן "לא"
    const base = voucherPool(VOUCHERS);
    const pool = base.concat(state.voucherCustom.map((t) => ({ h: 'any', t, own: true })));
    const heat = state.mode === 'journey' ? 'mix' : (state.heat || 'mix');
    const v = deckDraw(`vouchers-${agreementDone() ? 'a' : 'x'}`, pool, heat === 'calm' || heat === 'comp' || heat === 'spicy' ? heat : 'mix');
    finish(v.own ? v.t : fill(voucherFill(v.t, p)), !!v.own);
  };
  function finish(text, own) {
    if (done || state.stats[p].vouchers <= 0) return;
    done = true;
    input.blur();
    state.stats[p].vouchers -= 1;
    state.redeemed.push({ p, t: text, own, at: Date.now() });
    save();
    o.onclose = null;
    o.close();
    showVoucher(p, text, own);
  }
  const recent = state.voucherCustom.slice(-6).reverse();
  o = sheet([
    h('h2', null, `🎟️ השובר של ${name(p)}`),
    h('p', { class: 'muted small' }, `${g(p, 'כתוב', 'כתבי')} מה יהיה בשובר, או ${g(p, 'תן', 'תני')} לאפליקציה להגריל.`),
    input,
    counter,
    recent.length ? h('div', { class: 'stack' },
      h('div', { class: 'small muted' }, 'או לבחור שובר שכתבתם פעם:'),
      h('div', { class: 'chips' }, recent.map((t) => h('button', { type: 'button', class: 'chip vc', onclick: () => { input.value = t; counter.textContent = `${t.length}/${VOUCHER_MAX}`; } }, t)))) : null,
    btn('✍️ לממש את השובר שכתבתי', writeOwn, 'gold huge block'),
    btn('🎲 שהאפליקציה תגריל', drawRandom, 'ghost block'),
  ]);
  o.onclose = () => { if (!done && view === 'vault') renderVault(); };
}

function showVoucher(p, text, own) {
  buzz(HAPTIC.start);
  const o = overlay([
    h('div', { class: 'voucher stack' },
      h('div', { class: 'small' }, `שובר של ${name(p)} → ל${name(1 - p)}${own ? ' · ✍️ נכתב ביד' : ''}`),
      h('div', { class: 'vt' }, text),
      h('div', { class: 'small muted' }, 'תקף הלילה בחדר בלבד 😉')),
    btn('סגור ✔', () => { o.close(); renderVault(); }, 'primary huge block'),
  ], { cls: 'penalty surprise' });
}

// ---------- צלילים ----------
function setSound(v) {
  state.sound = !!v;
  save();
  renderNav();
  if (state.sound) sfx('ok');
  toast(state.sound ? '🔔 צלילים פועלים' : '🔕 מצב שקט');
}
function toggleSound() {
  setSound(!state.sound);
  if (view === 'settings') renderSettings();
}

// ---------- הגדרות ----------
let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvt = e;
  if (view === 'settings') renderSettings();
});

function renderSettings() {
  clear(main);
  const n0 = h('input', { type: 'text', maxlength: '16', value: state.players[0].name, placeholder: 'השם שלו', autocomplete: 'off' });
  const n1 = h('input', { type: 'text', maxlength: '16', value: state.players[1].name, placeholder: 'השם שלה', autocomplete: 'off' });
  const saveNames = () => {
    state.players[0].name = n0.value.trim().slice(0, 16);
    state.players[1].name = n1.value.trim().slice(0, 16);
    save();
  };
  n0.addEventListener('change', saveNames);
  n1.addEventListener('change', saveNames);
  const row = (label, el) => h('div', { class: 'toggle' }, h('span', null, label), el);
  main.append(
    h('h2', null, '⚙️ הגדרות'),
    h('div', { class: 'card stack' },
      h('label', { class: 'field' }, '🙋‍♂️ השם שלו', n0),
      h('label', { class: 'field' }, '🙋‍♀️ השם שלה', n1),
      h('div', { class: 'field' }, h('b', null, '🔥 עוצמת שתייה'), seg(INTENSITY, state.intensity, (v) => { state.intensity = v; save(); })),
      row('🔄 תוכן חדש בכל ערב (בלי חזרות)', switchEl(state.fresh !== false, (v) => { state.fresh = v; save(); toast(v ? 'התוכן לא יחזור על עצמו בין ערבים' : 'התוכן יתחיל מחדש בכל ערב'); })),
      h('div', { class: 'small muted' }, `כבר יצאו ${Object.values(state.seen || {}).reduce((n, a) => n + (Array.isArray(a) ? a.length : 0), 0)} משימות ושאלות, והן לא יחזרו עד שהכול ייגמר.`),
      row('📳 רטט', switchEl(state.vibrate, (v) => { state.vibrate = v; save(); if (v) buzz(HAPTIC.ok); })),
      h('div', { class: 'field' }, h('b', null, '🔔 צלילים'), seg([[false, '🔕 שקט'], [true, '🔔 עם צלילים']], state.sound, (v) => setSound(v))),
      h('div', { class: 'small muted' }, 'עם צלילים: צלצול בסוף טיימר, צליל לניצחון, לעונש ולצ׳ייסר. במשחק ההקלטה ההפוכה הצלילים תמיד כבויים כדי שלא ייכנסו להקלטה.')),
    h('div', { class: 'card stack' },
      btn(`📝 הרשימה האישית ל"על המצח" (${state.foreheadCustom.length})`, () => {
        const box = h('div', { class: 'stack' });
        const o = sheet(box);
        editPersonalList(box, () => { o.close(); renderSettings(); });
        o.onclose = () => renderSettings();
      }, 'block'),
      btn(`✍️ התוכן שלנו: טאבו, משימות ושאלות (${customCount()})`, () => {
        const box = h('div', { class: 'stack' });
        const o = sheet(box);
        editCustomContent(box, () => { o.close(); renderSettings(); });
        o.onclose = () => renderSettings();
      }, 'block'),
      installEvt ? btn('📲 התקנה למסך הבית', async () => {
        const e = installEvt;
        installEvt = null;
        try { await e.prompt(); await e.userChoice; } catch { /* */ }
        renderSettings();
      }, 'block') : h('p', { class: 'small muted' }, '📲 להתקנה: בתפריט של כרום ⋮ ← "הוספה למסך הבית".')),
    h('div', { class: 'card stack' },
      btn('📊 סיכום הלילה', () => openSummary(), 'block'),
      btn('🌙 איפוס ערב חדש', async () => {
        if (state.log.length && await confirmBox('לראות את סיכום הלילה לפני שמאפסים?', '📊 כן, תראו לי', 'לא, ישר לאיפוס')) { openSummary(); return; }
        if (await confirmBox('לאפס את הערב? המונים, השוברים וההתקדמות במסע יתאפסו. השמות וההגדרות נשמרים.', 'כן, ערב חדש', 'ביטול')) {
          resetEvening();
          toast('ערב חדש התחיל 🌙');
          go('home');
        }
      }, 'primary block'),
      btn('🧨 איפוס מלא (כולל שמות ורשימה אישית)', async () => {
        if (await confirmBox('למחוק הכול ולהתחיל מאפס?', 'כן, למחוק', 'ביטול')) {
          resetAll();
          go('setup');
        }
      }, 'ghost block')),
    h('p', { class: 'small muted center' }, 'שקט במרפסת · שותים באחריות, ושום נהיגה הלילה 🚕'),
  );
}

// ---------- Android: Wake Lock, מקלדת, תפריט לחיצה ארוכה ----------
let wakeLock = null;
async function requestWake() {
  try {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || wakeLock) return;
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch {
    wakeLock = null;
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') requestWake();
});
document.addEventListener('pointerdown', () => { if (!wakeLock) requestWake(); }, { passive: true });

document.addEventListener('contextmenu', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
  e.preventDefault();
});
document.addEventListener('gesturestart', (e) => e.preventDefault());

function onViewport() {
  const vv = window.visualViewport;
  if (!vv) return;
  const kb = vv.height < window.innerHeight * 0.82;
  document.body.classList.toggle('kb', kb);
  if (kb) document.body.style.setProperty('--app-h', `${Math.round(vv.height)}px`);
  else document.body.style.removeProperty('--app-h');
  const a = document.activeElement;
  if (kb && a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA')) {
    setTimeout(() => a.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  }
}
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', onViewport);
  window.visualViewport.addEventListener('scroll', onViewport);
}

// ---------- Service Worker ----------
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
  // כשגרסה חדשה נכנסת לתוקף: טוענים מחדש, אבל לא באמצע משחק
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || swUpdatePending) return;
    swUpdatePending = true;
    if (view !== 'game') window.location.reload();
    else toast('יש גרסה חדשה. היא תיטען כשתחזרו למסך הבית 🌙', 3500);
  });
}

// ---------- דיבאג (לבדיקות) ----------
window.__shaketDebug = {
  get ctx() { return current; },
  get view() { return view; },
  state,
  go,
  startGame,
  showPenalty,
  get d3() { return debug3d(); },
};

// ---------- הפעלה ----------
document.body.classList.add('ready');
initBack(handleBack);
go(state.setupDone ? 'home' : 'setup');
preload3d();
// קיצור דרך מהאייקון: index.html#escape פותח ישר את חדר הבריחה
if (state.setupDone && location.hash === '#escape') {
  window.history.replaceState(null, '', location.pathname + location.search);
  startGame('escape');
}
