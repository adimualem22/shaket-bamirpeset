// מצב חדר שינה: שער כניסה, הסכם מיטה (כן/אולי/לא, סודי), ושלבים מודרכים עם טיימר שקט ורטט.
// בלי אלכוהול ובלי תחרות. כפתור "עצירה" זמין תמיד, ואפשר לדלג ישר לשלב החם.
import { state, save } from './store.js';
import { name, g } from './gender.js';
import { h, clear, btn, buzz, HAPTIC, toast, makeTimer, passPhone, seg, confirmBox } from './ui.js';
import { draw as deckDraw } from './deck.js';
import { mount as mount3d, ready as ready3d } from './stage3d.js';
import { ACTIONS, LEVELS, WHISPER_PROMPTS, planSteps } from '../data/bedroom.js';

const LVL_BY = Object.fromEntries(LEVELS.map((l) => [l.lvl, l]));

// תבנית {d}/{r} + הטיות [d:זכר|נקבה]
export function stepFill(tpl, d, r) {
  return String(tpl)
    .replace(/\{d\}/g, name(d))
    .replace(/\{r\}/g, name(r))
    .replace(/\[d:([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => g(d, m, f))
    .replace(/\[r:([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => g(r, m, f));
}

// תבנית לשוברים: {me} = מי שמממש/ת, {you} = מי שמבצע/ת
export function voucherFill(tpl, p) {
  return String(tpl)
    .replace(/\{me\}/g, name(p))
    .replace(/\{you\}/g, name(1 - p))
    .replace(/\[me:([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => g(p, m, f))
    .replace(/\[you:([^|\]]*)\|([^\]]*)\]/g, (_, m, f) => g(1 - p, m, f));
}

// מחשב את תוצאת ההסכם משתי רשימות תשובות: {id: 'y'|'m'|'n'} לכל שחקן.
// נשמרות רק הפעולות שאף אחד לא אמר עליהן "לא" (y = שניהם כן, m = לפחות אחד "אולי").
export function mergeAgreement(a0, a1) {
  const out = {};
  ACTIONS.forEach((a) => {
    const x = a0[a.id];
    const y = a1[a.id];
    if (!x || !y || x === 'n' || y === 'n') return;
    out[a.id] = x === 'y' && y === 'y' ? 'y' : 'm';
  });
  return out;
}

export function agreementDone() {
  return !!state.bedroom?.done;
}

// שוברים: רק פעולות שהוסכמו (אם נעשה הסכם)
export function voucherPool(all) {
  if (!agreementDone()) return all;
  const ag = state.bedroom.agree || {};
  const pool = all.filter((v) => !v.a || ag[v.a]);
  return pool.length ? pool : all.filter((v) => !v.a);
}

let active = null;
let onBackKey = null; // מה "חזור" עושה במסך הנוכחי של החדר

// נקרא מכפתור "חזור" של הטלפון. true = החדר פתוח וטיפל בזה
export function bedroomBack() {
  if (!active) return false;
  if (onBackKey) onBackKey();
  return true;
}

function mkCtx() {
  const rafs = new Set();
  const ctx = {
    alive: true,
    raf(fn) {
      const id = requestAnimationFrame((t) => { rafs.delete(id); if (ctx.alive) fn(t); });
      rafs.add(id);
      return id;
    },
    dispose() {
      ctx.alive = false;
      rafs.forEach((id) => cancelAnimationFrame(id));
      rafs.clear();
    },
  };
  return ctx;
}

// ---------- הסכם מיטה ----------
async function runAgreement(root, leaveIt) {
  const answers = [{}, {}];
  const quit = async () => {
    if (!Object.keys(answers[0]).length || await confirmBox('לצאת מההסכם? התשובות שסימנתם לא יישמרו.', 'כן, לצאת', 'ממשיכים לסמן')) leaveIt();
  };
  for (const p of [0, 1]) {
    onBackKey = quit;
    await passPhone(root, p, `${g(p, 'סמן', 'סמני')} לכל דבר כן / אולי / לא. זה סודי: ${name(1 - p)} לא רואה מה ענית, רק מה ששניכם הסכמתם עליו.`);
    for (let i = 0; i < ACTIONS.length; i++) {
      const a = ACTIONS[i];
      const ans = await new Promise((resolve) => {
        clear(root);
        const pick = (v) => { buzz(HAPTIC.tap); resolve(v); };
        // חזור = השאלה הקודמת של אותו שחקן בלבד (אי אפשר לחזור לתשובות של השני)
        onBackKey = () => { if (i > 0) pick('back'); else quit(); };
        root.append(h('div', { class: 'pass' },
          h('div', { class: 'small muted' }, `${name(p)} · ${i + 1} מתוך ${ACTIONS.length} · ${LVL_BY[a.lvl].emoji} ${LVL_BY[a.lvl].name}`),
          h('div', { class: 'progress', style: { width: '100%' } }, h('i', { style: { width: `${((i) / ACTIONS.length) * 100}%` } })),
          h('div', { class: 'em' }, a.emoji),
          h('h2', null, a.t),
          h('div', { class: 'stack', style: { width: '100%' } },
            btn('✅ כן', () => pick('y'), 'good huge block'),
            btn('🤔 אולי', () => pick('m'), 'gold block'),
            btn('⛔ לא', () => pick('n'), 'bad block')),
          i > 0 ? btn('→ לשאלה הקודמת', () => pick('back'), 'ghost sm') : null));
      });
      if (ans === 'back') { i -= 2; continue; }
      answers[p][a.id] = ans;
    }
  }
  const agree = mergeAgreement(answers[0], answers[1]);
  state.bedroom.agree = agree;
  state.bedroom.done = true;
  save();
  return agree;
}

function agreementSummary(root, agree, onBack) {
  clear(root);
  const yes = ACTIONS.filter((a) => agree[a.id] === 'y');
  const maybe = ACTIONS.filter((a) => agree[a.id] === 'm');
  const list = (arr) => h('div', { class: 'chips' }, arr.map((a) => h('span', { class: 'chip on' }, `${a.emoji} ${a.t}`)));
  root.append(h('div', { class: 'bed-body stack' },
    h('h2', null, '🤝 ההסכם שלכם'),
    h('p', { class: 'muted small' }, 'רק מה ששניכם לא אמרתם עליו "לא". אי אפשר לדעת מי ענה מה. תמיד אפשר לעצור או לדלג, גם על "כן".'),
    yes.length ? h('div', { class: 'stack' }, h('b', null, `✅ שניכם כן (${yes.length})`), list(yes)) : null,
    maybe.length ? h('div', { class: 'stack' }, h('b', null, `🤔 לפחות אחד "אולי" (${maybe.length}), רק אם מרגיש טוב`), list(maybe)) : null,
    !yes.length && !maybe.length ? h('p', { class: 'center' }, 'לא הסכמתם על כלום הלילה, וזה בסדר גמור. אפשר פשוט להיות ביחד. 🤍') : null,
    btn('חוזרים ✔', onBack, 'primary huge block')));
}

// ---------- מסכי החדר ----------
export function openBedroom({ onExit } = {}) {
  if (active) return;
  const ctx = mkCtx();
  const prevHeat = document.body.dataset.heat;
  document.body.dataset.heat = 'bed';
  const root = h('div', { class: 'bed-root' });
  const screen = h('div', { class: 'bed-screen' }, root);
  document.body.append(screen);
  requestAnimationFrame(() => screen.classList.add('show'));
  active = { ctx, screen };
  let curTimer = null;
  const stopTimer = () => { if (curTimer) { curTimer.stop(); curTimer = null; } };

  function leave(arg) {
    onBackKey = null;
    stopTimer();
    ctx.dispose();
    screen.remove();
    active = null;
    document.body.dataset.heat = prevHeat || 'mix';
    if (onExit) onExit(arg);
  }

  const topBar = (step) => h('div', { class: 'bed-top' },
    h('button', { type: 'button', class: 'iconbtn', onclick: stop, 'aria-label': 'עצירה' }, '🛑 עצירה'),
    step ? h('span', { class: 'small muted' }, step) : h('span'),
    h('button', { type: 'button', class: 'iconbtn', onclick: () => gate(), 'aria-label': 'תפריט' }, '☰'));

  async function stop() {
    buzz(HAPTIC.bad);
    stopTimer();
    clear(root);
    root.append(h('div', { class: 'pass' },
      h('div', { class: 'em' }, '🤍'),
      h('h2', null, 'עוצרים. בכיף.'),
      h('p', { class: 'muted' }, 'אין צורך להסביר שום דבר. תודה שהקשבתם אחד לשני. אפשר להתחבק, לדבר, או לסיים את הערב.'),
      btn('🤍 ממשיכים לשבת ולדבר', () => gate(), 'primary huge block'),
      btn('🌙 סיימנו להערב', () => leave(), 'ghost block')));
  }

  // שער: הסכם, בחירת רמה, התחלה
  function gate() {
    stopTimer();
    clear(root);
    onBackKey = () => leave();
    const lvl = state.bedroom.lvl || 1;
    root.append(h('div', { class: 'bed-body stack' },
      h('div', { class: 'center', style: { fontSize: '64px' } }, '🚪'),
      h('h1', { class: 'center' }, 'נכנסים פנימה'),
      h('p', { class: 'center muted' }, 'המרפסת נשארת מאחור. כאן בלי אלכוהול, בלי תחרות, בלי ספירה. רק שניכם.'),
      h('div', { class: 'card stack' },
        h('b', null, agreementDone() ? '🤝 יש לכם הסכם מיטה' : '🤝 קודם ההסכם'),
        h('div', { class: 'small muted' }, agreementDone()
          ? 'השלבים והשוברים מותאמים למה שהסכמתם. אפשר לעדכן אותו בכל רגע.'
          : 'כל אחד מסמן בסוד כן / אולי / לא. רק מה ששניכם לא אמרתם עליו "לא" ייכנס.'),
        btn(agreementDone() ? '🔁 מעדכנים הסכם' : '🤝 עושים הסכם מיטה', async () => {
          await runAgreement(root, gate);
          onBackKey = gate;
          agreementSummary(root, state.bedroom.agree, gate);
        }, agreementDone() ? 'block' : 'primary huge block')),
      h('div', { class: 'card stack' },
        h('b', null, 'מאיפה מתחילים?'),
        seg(LEVELS.map((l) => [l.lvl, `${l.emoji} ${l.name}`]), lvl, (v) => { state.bedroom.lvl = v; save(); }),
        btn('▶ מתחילים את הלילה', () => begin(state.bedroom.lvl || 1), 'primary huge block'),
        btn('⏭️ דלג ישר לשלב החם', () => begin(3), 'gold block')),
      btn('↩ חוזרים למרפסת', () => leave(), 'ghost block')));
  }

  async function begin(startLvl) {
    if (!agreementDone()) {
      const go = await confirmBox('אין עדיין הסכם מיטה. לעשות אותו עכשיו? זה לוקח כמה דקות ושומר על שניכם.', '🤝 כן, בואו נעשה', 'לא, אפשר להתחיל');
      if (go === null) return; // לחצו חזור: לא מתחילים בלי החלטה
      if (go) {
        await runAgreement(root, gate);
        onBackKey = gate;
        agreementSummary(root, state.bedroom.agree, () => begin(startLvl));
        return;
      }
    }
    onBackKey = gate;
    const agree = agreementDone() ? state.bedroom.agree : Object.fromEntries(ACTIONS.map((a) => [a.id, 'm']));
    const plan = planSteps(agree, startLvl);
    if (!plan.length) {
      clear(root);
      root.append(h('div', { class: 'pass' },
        h('div', { class: 'em' }, '🤍'),
        h('h2', null, 'אין שלבים שמתאימים להסכם'),
        h('p', { class: 'muted' }, 'לא נשאר שלב שאף אחד לא אמר עליו "לא". אפשר לעדכן את ההסכם, או פשוט להיות ביחד.'),
        btn('חזרה', () => gate(), 'primary huge block')));
      return;
    }
    runStep(plan, 0, Math.random() < 0.5 ? 0 : 1);
  }

  // מריץ שלב אחד; swapped = האם זה כבר התור השני
  function runStep(plan, i, first, phase = 0) {
    if (i >= plan.length) { finale(); return; }
    const s = plan[i];
    const lv = LVL_BY[s.lvl];
    const head = `${lv.emoji} ${lv.name} · שלב ${i + 1} מתוך ${plan.length}`;
    const nextStep = () => runStep(plan, i + 1, 1 - first, 0);
    const skip = () => { buzz(HAPTIC.tap); nextStep(); };

    if (s.special === 'fantasy') { fantasy(plan, i, head); return; }

    const d = phase === 0 ? first : 1 - first;
    const r = 1 - d;
    stopTimer();
    clear(root);
    const timerBox = h('div', { class: 'stack' });
    const startBtn = btn('▶ מתחילים', () => {
      startBtn.remove();
      const tm = makeTimer(ctx, s.sec, {
        onEnd: () => {
          timerBox.append(h('p', { class: 'center muted' }, 'הזמן נגמר, אפשר להמשיך כמה שרוצים.'));
          done();
        },
      });
      timerBox.append(tm.el);
      curTimer = tm;
      tm.start();
    }, 'primary huge block');
    const doneBtns = h('div', { class: 'stack' });
    function done() {
      clear(doneBtns);
      doneBtns.append(
        s.swap && phase === 0
          ? btn(`🔁 מחליפים: עכשיו ${name(r)} ${g(r, 'מבצע', 'מבצעת')}`, () => runStep(plan, i, first, 1), 'primary huge block')
          : btn('הבא ▶', nextStep, 'primary huge block'));
    }
    const whisper = s.id === 'whisper'
      ? deckDraw('bed-whisper', WHISPER_PROMPTS.map((t) => ({ h: 'any', t })), 'mix').t
      : null;
    root.append(
      topBar(head),
      h('div', { class: 'bed-body stack center' },
        h('div', { style: { fontSize: '72px' } }, s.emoji),
        h('h1', null, s.title),
        s.both ? null : h('div', { class: 'pill accent' }, `${name(d)} → ${name(r)}`),
        h('p', { class: 'bed-text' }, stepFill(s.text, d, r)),
        whisper ? h('p', { class: 'small muted' }, `רעיון ללחישה: ${whisper}`) : null,
        timerBox,
        startBtn,
        doneBtns,
        h('div', { class: 'row', style: { marginTop: '8px' } },
          btn('⏭️ דלג על השלב', skip, 'ghost sm'),
          btn('⏭️ לשלב החם', () => jumpHot(plan), 'ghost sm'))));
    // שלב בלי טיימר מובנה (לא אמור לקרות) — אפשר להמשיך מיד
    if (!s.sec) done();
  }

  function jumpHot(plan) {
    const idx = plan.findIndex((s) => s.lvl === 3);
    buzz(HAPTIC.start);
    if (idx < 0) { toast('אין שלב לוהט שמתאים להסכם'); return; }
    runStep(plan, idx, Math.random() < 0.5 ? 0 : 1);
  }

  // פנטזיה סודית: כל אחד כותב, ואז חושפים
  async function fantasy(plan, i, head) {
    stopTimer();
    const texts = ['', ''];
    for (const p of [0, 1]) {
      await passPhone(root, p, `${g(p, 'כתוב', 'כתבי')} פנטזיה אחת שמתאימה להסכם שלכם. ${name(1 - p)} לא רואה עד החשיפה.`);
      await new Promise((resolve) => {
        clear(root);
        const input = h('textarea', { rows: '4', maxlength: '140', placeholder: 'מה הייתי רוצה שיקרה הלילה...' });
        root.append(h('div', { class: 'pass' },
          h('h2', null, `${name(p)}, מה היית רוצה שיקרה הלילה?`),
          input,
          btn('שמרתי 🔒', () => { texts[p] = input.value.trim().slice(0, 140) || '(בחר/י הפתעה)'; resolve(); }, 'primary huge block')));
      });
    }
    clear(root);
    root.append(
      topBar(head),
      h('div', { class: 'bed-body stack center' },
        h('div', { style: { fontSize: '64px' } }, '💭'),
        h('h1', null, 'החשיפה'),
        h('div', { class: 'card' }, h('b', { class: 'who0' }, name(0)), h('p', null, texts[0])),
        h('div', { class: 'card' }, h('b', { class: 'who1' }, name(1)), h('p', null, texts[1])),
        h('p', { class: 'muted' }, 'בוחרים יחד אחת, או משלבים. מממשים כמה שנוח ללב.'),
        btn('הבא ▶', () => runStep(plan, i + 1, Math.random() < 0.5 ? 0 : 1), 'primary huge block'),
        btn('⏭️ דלג', () => runStep(plan, i + 1, Math.random() < 0.5 ? 0 : 1), 'ghost sm')));
  }

  function finale() {
    buzz(HAPTIC.start);
    stopTimer();
    clear(root);
    root.append(h('div', { class: 'pass' },
      h('div', { class: 'em' }, '🌙'),
      h('h1', null, 'מכאן אתם לבד'),
      h('p', { class: 'muted' }, 'אין יותר שלבים. ממשיכים בקצב שלכם, בלי אפליקציה ובלי טיימר.'),
      btn('🌑 מכבים את המסך', () => blackout(), 'primary huge block'),
      btn('🎟️ לכספת השוברים', () => leave({ vault: true }), 'gold block'),
      btn('🔁 עוד סבב', () => gate(), 'ghost block')));
  }

  function blackout() {
    clear(root);
    onBackKey = () => { onBackKey = gate; finale(); };
    const dark = h('div', { class: 'bed-dark', role: 'button', 'aria-label': 'להחזיר את המסך' }, h('span', null, 'ללחוץ פעמיים בשביל להחזיר'));
    let last = 0;
    dark.addEventListener('click', () => {
      const now = Date.now();
      if (now - last < 600) { buzz(HAPTIC.tap); onBackKey = gate; finale(); }
      last = now;
    });
    root.append(dark);
  }

  // דלת קסמים שנפתחת בכניסה: הזוג נכנס ביחד. נגיעה מדלגת.
  let doorEl;
  let offDoor = null;
  const endDoor = () => {
    if (!doorEl || doorEl.classList.contains('out')) return;
    const el = doorEl;
    el.classList.add('out');
    setTimeout(() => { if (offDoor) offDoor(); el.remove(); }, 420);
  };
  const flatDoor = () => h('div', { class: 'magic-door' },
    h('div', { class: 'md-glow' }),
    h('div', { class: 'md-panel md-l' }),
    h('div', { class: 'md-panel md-r' }),
    h('div', { class: 'md-sparks' }, Array.from({ length: 14 }, (_, i) => h('i', { style: { '--i': String(i) } }))),
    h('div', { class: 'md-text' }, '🚪✨'));
  if (ready3d()) {
    doorEl = h('div', { class: 'door3d', role: 'button', 'aria-label': 'לדלג על הפתיחה' });
    doorEl.addEventListener('click', endDoor); // רק click: סגירה כבר ב־pointerup הייתה מעבירה את הלחיצה לכפתור שמתחת
    screen.append(doorEl);
    offDoor = mount3d(doorEl, 'door', { onDone: endDoor });
    setTimeout(endDoor, 7000); // רשת ביטחון: הדלת אף פעם לא נשארת מעל הכפתורים
  } else {
    doorEl = flatDoor();
    screen.append(doorEl);
    setTimeout(() => doorEl.remove(), 2600);
  }
  buzz([30, 60, 30, 60, 120]);
  gate();
}
