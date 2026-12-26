// 🍾 סובב את הבקבוק: גלגל עם 12 גזרות. מה שהפקק מצביע עליו הוא מה שקורה.
import { h, clear, btn, buzz, HAPTIC, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state } from '../core/store.js';
import { tone } from '../core/sfx.js';
import TASKS from '../data/bottle.js';
import { withCustom } from '../core/custom.js';
import { voucherFill } from '../core/bedroom.js';
import { dragOnly, wait } from './kit.js';

export const SPINS = 10;
export const REFUSE_SIPS = 2;
export const STEP = 30; // מעלות לגזרה
// הגזרות לפי כיוון השעון, 0 = למעלה (הצד של שחקן 1), 180 = למטה (הצד של שחקן 0).
// התור של כל אחד נמצא בחצי שלו, אז הפקק באמת מצביע על מי שנבחר.
export const WHEEL = [
  { k: 'turn', p: 1 }, { k: 'shot', p: 1 }, { k: 'turn', p: 1 }, { k: 'all' }, { k: 'turn', p: 0 }, { k: 'kiss' },
  { k: 'turn', p: 0 }, { k: 'shot', p: 0 }, { k: 'turn', p: 0 }, { k: 'none' }, { k: 'turn', p: 1 }, { k: 'kiss' },
];
// הגזרה שהזווית נופלת בה. זו הדרך היחידה לקבוע תוצאה: קודם זווית, ואז קוראים מה יש שם
export const sectorAt = (deg) => Math.floor((((deg % 360) + 360 + STEP / 2) % 360) / STEP);
// זווית עצירה אקראית. לא נעצרים על קו בין גזרות, ולא פעמיים ברצף על אותה גזרה
export function stopAngle(last = null, rnd = Math.random) {
  let i = Math.floor(rnd() * WHEEL.length);
  if (i === last) i = (i + 1 + Math.floor(rnd() * (WHEEL.length - 1))) % WHEEL.length;
  return i * STEP + (rnd() * 2 - 1) * (STEP / 2 - 4);
}
// נשיקות למרפסת: פנים ושפתיים בלבד. הצוואר שמור לחדר
export const KISSES = {
  calm: [['נשיקה על השפתיים', 3], ['נשיקה על כל לחי, ואז אחת על השפתיים', 5], ['נשיקה איטית על המצח ואז על השפתיים', 5]],
  comp: [['נשיקה של 5 שניות, בלי לצחוק', 5], ['שלוש נשיקות קצרות ברצף', 5], ['נשיקה בעיניים פקוחות', 5]],
  spicy: [['נשיקה ארוכה של 10 שניות', 10], ['נשיקה צרפתית', 8], ['כמעט נשיקה 5 שניות, ואז נשיקה אמיתית', 10], ['נשיקה הכי איטית שאפשר', 10]],
};

const custom = (p) => !!(state.players[p]?.name || '').trim();
// בלי שמות: "לבן" / "לבת"
const toWho = (p) => (custom(p) ? `ל${name(p)}` : g(p, 'לבן', 'לבת'));
export const LOOK = {
  turn: (p) => ({ e: '🎯', t: name(p), c: p ? '#d9477f' : '#2b8fd0' }),
  shot: (p) => ({ e: '🥃', t: `צ'ייסר ${toWho(p)}`, c: p ? '#a02d6b' : '#1f5fa8' }),
  all: () => ({ e: '🥃🥃', t: "צ'ייסר לכולם", c: '#c8501e' }),
  none: () => ({ e: '😇', t: 'אף אחד לא שותה', c: '#23875f' }),
  kiss: () => ({ e: '💋', t: 'נשיקה', c: '#c2183c' }),
};
const look = (w) => LOOK[w.k](w.p);
const NS = 'http://www.w3.org/2000/svg';
function svg(vb, inner, cls) { const s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', vb); s.setAttribute('class', cls); s.innerHTML = inner; return s; }
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const polar = (deg, r) => { const a = (deg * Math.PI) / 180; return [Math.sin(a) * r, -Math.cos(a) * r]; };
function wheelSvg() {
  const parts = WHEEL.map((w, i) => {
    const o = look(w); const [x, y] = polar(i * STEP - STEP / 2, 192); const [x2, y2] = polar(i * STEP + STEP / 2, 192);
    const [ax, ay] = polar(i * STEP, 164); const words = o.t.length > 9 && o.t.includes(' ') ? [o.t.slice(0, o.t.lastIndexOf(' ')), o.t.slice(o.t.lastIndexOf(' ') + 1)] : [o.t.length > 10 ? `${o.t.slice(0, 9)}…` : o.t];
    // הכיתוב פונה החוצה, למי שיושב בצד הזה של הטלפון
    return `<g class="bw-sec" data-i="${i}"><path d="M0 0L${x} ${y}A192 192 0 0 1 ${x2} ${y2}Z" fill="${o.c}"/><g transform="translate(${ax} ${ay}) rotate(${i * STEP - 180})"><text y="16" font-size="${w.k === 'all' ? 21 : 27}">${o.e}</text>${words.map((t, q) => `<text class="bw-t" y="${(words.length === 1 ? -12 : -26 + q * 15)}">${esc(t)}</text>`).join('')}</g></g>`;
  }).join('');
  return svg('-200 -200 400 400', `<circle r="195" fill="#17113c" stroke="#ffd46b" stroke-width="7"/>${parts}<circle r="98" fill="#17113c" stroke="#ffd46b" stroke-width="3"/>`, 'bw-wheel');
}
// הבקבוק מצויר אנכי, הפקק בדיוק למעלה. בלי אימוג'י: כל טלפון מצייר אותו נטוי לצד אחר
const bottleSvg = () => svg('-100 -100 200 200', `<defs><linearGradient id="bwg" x1="0" x2="1"><stop offset="0" stop-color="#0d4a2c"/><stop offset=".35" stop-color="#3fae6c"/><stop offset="1" stop-color="#0a3a22"/></linearGradient></defs><path d="M-9 -62L-9 -34C-9 -20 -23 -14 -23 6L-23 74Q-23 84 -13 84L13 84Q23 84 23 74L23 6C23 -14 9 -20 9 -34L9 -62Z" fill="url(#bwg)" stroke="#072a18" stroke-width="2"/><path d="M-10.500 -64h21v24h-21z" fill="#ffd46b"/><rect x="-22" y="22" width="44" height="36" rx="3" fill="#fff4dc"/><path d="M0 50C-15 40 -9 28 0 35 9 28 15 40 0 50Z" fill="#e0355f"/><path d="M-16 8C-15 -4 -7 -12 -5 -22" stroke="#d8ffe6" stroke-width="4" fill="none" opacity=".55" stroke-linecap="round"/><path class="bw-cork" d="M-8 -64L-11 -80Q0 -90 11 -80L8 -64Z" fill="#d9a05b" stroke="#7a4d1c" stroke-width="2"/>`, 'bw-bottle');

export function bottleResult(refused, turns = [3, 3]) {
  if (refused[0] === refused[1]) {
    return { winner: null, entries: refused[0] ? [] : [0, 1].map((p) => ({ p, sips: 2, reason: 'אף אחד לא ויתר. לחיים!' })) };
  }
  const winner = refused[0] < refused[1] ? 0 : 1;
  const loser = 1 - winner;
  const entries = turns[loser] >= 2 && refused[loser] >= turns[loser]
    ? [{ p: loser, shots: 1, reason: `ויתרת על הכול: צ'ייסר 🐔` }]
    : [{ p: loser, sips: 3, alt: true, reason: 'ויתרת יותר' }];
  return { winner, entries };
}

export default {
  id: 'bottle',
  emoji: '🍾',
  title: 'סובב את הבקבוק',
  desc: 'הפקק מחליט: אמת או משימה, צ\'ייסר, נשיקה, או שאף אחד לא שותה',
  full: true,
  start(ctx) {
    const root = ctx.root;
    let last = null; // הגזרה הקודמת
    const turns = [0, 0];
    const refused = [0, 0];
    const done = [0, 0];
    const swapped = [false, false]; // החלפה אחת לכל אחד
    let spin = 0;
    let rot = 0;

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🍾'),
        h('p', null, 'מניחים את הטלפון על השולחן ביניכם. מה שהפקק מצביע עליו, זה מה שקורה.'),
        h('p', null, "🎯 השם שלך: אמת או משימה, והשני מקריא ושופט. 🥃 צ'ייסר לאחד מכם או לכולם. 💋 נשיקה. 😇 אף אחד לא שותה."),
        h('p', null, `ויתרתם על אמת או משימה? שותים ${REFUSE_SIPS} שלוקים.`),
        h('p', { class: 'small muted' }, `${SPINS} סיבובים. לכל אחד יש החלפה אחת של שאלה או משימה. בסוף, מי שוויתר יותר שותה עוד.`),
        btn('מתחילים 🍾', table, 'primary huge block')));
    }

    function table() {
      ctx.setFull(true);
      clear(root);
      const label = (p) => h('div', { class: `bw-name ${p ? 'top' : ''} who${p}` }, `${name(p)} · ✅${done[p]} 🐔${refused[p]}`);
      const bottle = bottleSvg();
      bottle.style.transform = `rotate(${rot}deg)`;
      const wheel = wheelSvg();
      const disc = h('div', { class: 'bw-disc', role: 'button', 'aria-label': 'לסובב את הבקבוק' }, wheel, bottle);
      const hint = h('div', { class: 'small muted center' }, `סיבוב ${spin + 1} מתוך ${SPINS} · לחצו או החליקו על הבקבוק`);
      root.append(h('div', { class: 'bw' }, label(1), disc, h('div', null, hint, label(0))));
      ctx.dbg = { get rot() { return rot; }, get last() { return last; }, turns, refused, done };

      const angle = () => { const m = new DOMMatrix(getComputedStyle(bottle).transform); return (Math.atan2(m.b, m.a) * 180) / Math.PI; };
      let spinning = false;
      const go = (power) => {
        if (spinning) return;
        spinning = true;
        hint.textContent = '...';
        const deg = stopAngle(last);
        const cur = ((rot % 360) + 360) % 360;
        rot += (((deg - cur) % 360) + 360) % 360 + 360 * (4 + Math.round(power * 3) + Math.floor(Math.random() * 2));
        const ms = 3000 + power * 900 + Math.random() * 700;
        bottle.style.transition = `transform ${ms}ms cubic-bezier(.12,.75,.15,1)`;
        bottle.style.transform = `rotate(${rot}deg)`;
        buzz(HAPTIC.start);
        // תקתוק ברטט בכל מעבר בין גזרות, לפי המקום האמיתי של הפקק
        let seen = null; let at = 0;
        const tick = (t) => { if (!spinning) return; const i = sectorAt(angle()); if (i !== seen && t - at > 70) { seen = i; at = t; buzz(6); if (state.sound) tone(620, 0.02, 'square', 0.04); } ctx.raf(tick); };
        ctx.raf(tick);
        ctx.timeout(() => { spinning = false; land(); }, ms + 80);
      };
      const land = async () => {
        last = sectorAt(rot);
        const w = WHEEL[last];
        wheel.classList.add('landed');
        wheel.querySelector(`[data-i="${last}"]`).classList.add('hit');
        buzz(HAPTIC.ok);
        const o = look(w); hint.className = 'bw-hit center'; hint.textContent = `${o.e} ${w.k === 'turn' ? `התור של ${custom(w.p) ? name(w.p) : g(w.p, 'הבן', 'הבת')}` : o.t}`;
        await wait(ctx, 1200);
        play(w);
      };
      dragOnly(ctx, disc);
      let from = null;
      ctx.on(disc, 'pointerdown', (e) => { e.preventDefault(); from = { x: e.clientX, y: e.clientY, t: performance.now() }; try { disc.setPointerCapture(e.pointerId); } catch { /* */ } });
      ctx.on(disc, 'pointerup', (e) => { if (!from) return; const v = Math.hypot(e.clientX - from.x, e.clientY - from.y) / Math.max(30, performance.now() - from.t); from = null; go(Math.min(1, v / 1.6)); });
      ctx.on(disc, 'pointercancel', () => { from = null; });
    }

    async function play(w) {
      if (w.k === 'turn') { turns[w.p] += 1; task(w.p); return; }
      if (w.k === 'kiss') { kiss(); return; }
      if (w.k === 'none') { ctx.setFull(false); clear(root); root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, '😇'), h('h2', null, 'אף אחד לא שותה'), h('p', { class: 'muted' }, 'נשמתם? יופי. ממשיכים.')), btn('לסיבוב הבא 🍾', next, 'primary huge block')); return; }
      const who = w.k === 'all' ? [0, 1] : [w.p];
      await ctx.drink({ title: `🍾 ${look(w).t}`, winner: null, entries: who.map((p) => ({ p, shots: 1, reason: 'הפקק החליט' })) });
      if (ctx.alive) next();
    }

    function kiss() {
      ctx.setFull(false); clear(root);
      const { t, n: sec } = ctx.draw('bottle-kiss', Object.entries(KISSES).flatMap(([k, a]) => a.map(([q, n]) => ({ h: k, t: q, n }))));
      let used = false; const once = (fn) => () => { if (used) return; used = true; timer.stop(); fn(); };
      const timer = makeTimer(ctx, sec, { onEnd: () => buzz(HAPTIC.ok) }); const st = btn(`⏱️ ${sec} שניות`, () => { st.replaceWith(timer.el); timer.start(); }, 'gold block');
      root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, '💋'), h('div', { class: 'vq' }, t), st),
        btn('התנשקנו 💋', once(next), 'primary huge block'),
        btn(`🐔 מוותרים, ושניכם שותים ${REFUSE_SIPS}`, once(async () => { await ctx.drink({ title: '💋 ויתרתם על נשיקה?!', winner: null, entries: [0, 1].map((p) => ({ p, sips: REFUSE_SIPS, raw: true, reason: 'בלי נשיקה אין חינם' })) }); if (ctx.alive) next(); }), 'ghost block'));
    }

    // הנבחר בוחר סוג
    function task(p) {
      ctx.setFull(false);
      buzz(HAPTIC.ok);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, `סיבוב ${spin + 1} מתוך ${SPINS}`),
        h('div', { style: { fontSize: '44px' } }, '🍾👉'),
        h('h2', null, 'הבקבוק בחר: ', h('span', { class: `who${p}` }, name(p))),
        h('p', { class: 'muted' }, g(p, 'אז מה אתה לוקח?', 'אז מה את לוקחת?'))),
        btn('💬 אמת', () => show(p, 't'), 'primary huge block'),
        btn('🎯 משימה', () => show(p, 'd'), 'gold huge block'));
    }

    // השני מקריא ושופט
    function show(p, kind) {
      const q = 1 - p;
      // משימות שכתבתם בעצמכם נכנסות לחפיסת המשימות
      const pool = withCustom('bottle', TASKS).filter((x) => (x.k || 'd') === kind);
      const tk = ctx.draw(`bottle-${kind}`, pool);
      clear(root);
      let used = false;
      const once = (fn) => () => { if (used) return; used = true; if (timer) timer.stop(); fn(); };
      const timer = tk.sec ? makeTimer(ctx, tk.sec, { onEnd: () => buzz(HAPTIC.bad) }) : null;
      const startT = timer ? btn(`⏱️ מתחילים ${tk.sec} שניות`, () => { startT.replaceWith(timer.el); timer.start(); }, 'gold block') : null;
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'small muted' }, kind === 't' ? '💬 אמת' : '🎯 משימה', ` · ${name(q)} ${g(q, 'מקריא', 'מקריאה')} בשקט ל־`, h('b', { class: `who${p}` }, name(p))),
        h('div', { class: 'vq' }, voucherFill(tk.t, p)),
        startT),
        btn(kind === 't' ? `✅ ${g(p, 'ענה', 'ענתה')} בכנות` : `✅ ${g(p, 'הצליח', 'הצליחה')}`, once(() => { done[p] += 1; next(); }), 'primary huge block'),
        btn(kind === 't' ? `🐔 ${g(p, 'התחמק ושותה', 'התחמקה ושותה')} ${REFUSE_SIPS}` : `🐔 ${g(p, 'נכשל או ויתר, ושותה', 'נכשלה או ויתרה, ושותה')} ${REFUSE_SIPS}`, once(async () => {
          refused[p] += 1;
          await ctx.drink({ title: '🍾 הבקבוק גובה מחיר', winner: null, entries: [{ p, sips: REFUSE_SIPS, raw: true, alt: true, reason: kind === 't' ? 'לא ענית' : 'לא ביצעת' }] });
          if (ctx.alive) next();
        }), 'ghost block'),
        swapped[p] ? null : btn('🔄 להחליף (פעם אחת)', once(() => { swapped[p] = true; show(p, kind); }), 'ghost sm'));
    }

    function next() {
      spin += 1;
      if (spin >= SPINS) { end(); return; }
      table();
    }

    function end() {
      ctx.setFull(false);
      const res = bottleResult(refused, turns);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, res.winner == null ? '🍾 תיקו' : `🍾 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ✅${done[0]} 🐔${refused[0]} · ${name(1)}: ✅${done[1]} 🐔${refused[1]}`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'סובב את הבקבוק', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
