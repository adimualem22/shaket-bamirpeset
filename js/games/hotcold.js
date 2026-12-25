// 🔥 חם־קר: מסמנים בסתר נקודה על הדמות של עצמך, והשני מחפש לפי הרטט. מצא? נוגעים שם באמת
import { h, clear, buzz, HAPTIC, passPhone, btn, toast, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state } from '../core/store.js';
import { mount, failed, soloHit, soloPoint } from '../core/stage3d.js';
import { flatHit, flatPoint, flatFigure } from './hotcold-flat.js';
import { intro, wait } from './kit.js';

export const TRIES = 6;
export const FOUND = 0.11; // מטרים על הגוף
export const LEVELS = [
  [FOUND, '🎯', 'בדיוק שם!', '#ff2d55'], [0.22, '🔥', 'רותח', '#ff5a36'], [0.4, '♨️', 'חם', '#ff9a3c'], [0.65, '🌤️', 'פושר', '#ffd46b'], [0.95, '❄️', 'קר', '#7fd0ff'], [9, '🧊', 'קפוא', '#4f8dff'],
];
export const heatOf = (d) => LEVELS.findIndex(([m]) => d <= m);
const RUMBLE = [[60, 30, 60, 30, 200], [70, 40, 70, 40, 70, 40, 70], [55, 60, 55, 60, 55], [35, 90, 35], [18], [6]];

export default {
  id: 'hotcold',
  emoji: '🔥',
  title: 'חם־קר',
  desc: 'מסמנים בסתר נקודה על הדמות, והשני מחפש לפי הרטט. מצא? נוגעים שם באמת',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const used = [TRIES + 1, TRIES + 1]; // כמה ניסיונות לקח לכל אחד למצוא

    // דמות עם שכבת מגע מעליה. onPick(נקודה על הגוף)
    function body(p, onPick) {
      const host = h('div', { class: 'hc-host' });
      const box = h('div', { class: 'hc-box' }, host);
      const lay = h('div', { class: 'hc-lay' });
      box.append(lay);
      const sex = state.players[p].g === 'f' ? 'f' : 'm';
      let flat = failed();
      const useFlat = () => { flat = true; clear(host); host.append(flatFigure(sex)); };
      const off = mount(host, 'solo', { p, front: true, bare: true, onFail: () => { host.classList.remove('no3d'); useFlat(); } });
      ctx.addCleanup(off);
      ctx.on(lay, 'click', (e) => {
        const r = lay.getBoundingClientRect(); const x = e.clientX - r.left; const y = e.clientY - r.top;
        const pt = flat ? flatHit(x, y, r.width, r.height) : soloHit(x, y);
        if (pt) onPick(pt); else toast('צריך לגעת בדמות עצמה');
      });
      const dots = [];
      const put = ({ d, pt }) => { const r = lay.getBoundingClientRect(); const q = flat ? flatPoint(pt, r.width, r.height) : soloPoint(pt); d.style.left = `${q.x}px`; d.style.top = `${q.y}px`; };
      const dot = (pt, color, txt = '') => { const d = h('span', { class: 'hc-dot', style: { background: color } }, txt); lay.append(d); const it = { d, pt }; dots.push(it); put(it); return d; };
      // כשהמסגרת משנה גודל (מופיעים כפתורים), הנקודות נשארות על הגוף
      if (typeof ResizeObserver === 'function') { const ro = new ResizeObserver(() => { ctx.timeout(() => dots.forEach(put), 60); ctx.timeout(() => dots.forEach(put), 260); }); ro.observe(lay); ctx.addCleanup(() => ro.disconnect()); }
      ctx.dbg = { lay, at: (pt) => { const r = lay.getBoundingClientRect(); const q = flat ? flatPoint(pt, r.width, r.height) : soloPoint(pt); return { x: r.left + q.x, y: r.top + q.y }; } };
      return { box, dot };
    }

    async function round(k) {
      if (k === 2) { end(); return; }
      const hider = k ? 1 - first : first; const finder = 1 - hider;
      await passPhone(root, hider, `${g(hider, 'סמן', 'סמני')} בסתר איפה ${g(hider, 'אתה רוצה', 'את רוצה')} ש${name(finder)} ${g(finder, 'ייגע', 'תיגע')} בך.`);
      if (!ctx.alive) return;
      const spot = await new Promise((resolve) => {
        clear(root);
        let pick = null; let el = null;
        const ok = btn('נוגעים בדמות כדי לסמן', () => { if (pick) { buzz(HAPTIC.ok); resolve(pick); } }, 'primary huge block');
        ok.disabled = true;
        const b = body(hider, (pt) => {
          if (pt.zone) { toast(pt.zone === 'neck' ? 'הצוואר שמור לחדר 😉' : 'את זה שומרים לחדר 😉'); buzz(HAPTIC.bad); return; }
          pick = pt; if (el) el.remove(); el = b.dot(pt, '#ff2d55'); ok.disabled = false; ok.textContent = 'זה המקום 🤫'; buzz(HAPTIC.tap);
        });
        root.append(h('h2', { class: 'center' }, h('span', { class: `who${hider}` }, name(hider)), ', איפה?'), b.box, ok);
      });
      if (!ctx.alive) return;
      await passPhone(root, finder, `${g(finder, 'מצא', 'מצאי')} את הנקודה הסודית ${g(hider, 'שלו', 'שלה')}. ${TRIES} ניסיונות, והרטט מתחזק כשמתקרבים.`);
      if (!ctx.alive) return;
      seek(k, hider, finder, spot);
    }

    function seek(k, hider, finder, spot) {
      clear(root);
      let n = 0; let over = false;
      const meter = h('div', { class: 'hc-meter' }, h('b', null, '🔍 איפה הנקודה?'), h('span', { class: 'small muted' }, `${TRIES} ניסיונות`));
      const foot = h('div', { class: 'stack' });
      const b = body(hider, async (pt) => {
        if (over) return;
        n += 1;
        const lv = heatOf(Math.hypot(pt.x - spot.x, pt.y - spot.y)); const [, em, word, color] = LEVELS[lv];
        b.dot(pt, color, String(n)); meter.style.setProperty('--hc', color); meter.firstChild.textContent = `${em} ${word}`; meter.lastChild.textContent = `נשארו ${TRIES - n}`; buzz(RUMBLE[lv]);
        if (lv !== 0 && n < TRIES) return;
        over = true;
        if (lv === 0) {
          used[finder] = n;
          const timer = makeTimer(ctx, 10, { onEnd: next });
          meter.lastChild.textContent = `ניסיון ${n}`;
          foot.append(h('div', { class: 'card center' }, h('b', null, `עכשיו ${name(finder)} ${g(finder, 'נוגע', 'נוגעת')} שם באמת. לאט.`)), btn('⏱️ עשר שניות', (e) => { e.currentTarget.replaceWith(timer.el); timer.start(); }, 'gold block'), btn('ממשיכים', () => { timer.stop(); next(); }, 'primary huge block'));
        } else {
          b.dot(spot, '#ff2d55', '❤').classList.add('real');
          meter.firstChild.textContent = '💔 לא מצאת'; meter.lastChild.textContent = 'זה היה כאן ❤';
          foot.append(btn('ממשיכים', next, 'primary huge block'));
        }
        let gone = false;
        async function next() {
          if (gone) return;
          gone = true;
          await ctx.drink(lv === 0 ? { title: `🎯 ${name(finder)} ${g(finder, 'מצא', 'מצאה')} בניסיון ${n}`, winner: finder, entries: [{ p: hider, sips: n <= 2 ? 4 : 3, alt: true, reason: g(hider, 'אתה שקוף לגמרי', 'את שקופה לגמרי') }] } : { title: '💔 הנקודה לא נמצאה', winner: hider, entries: [{ p: finder, sips: 4, alt: true, reason: 'צריך להכיר את הגוף הזה טוב יותר' }] });
          if (!ctx.alive) return;
          await wait(ctx, 50);
          round(k + 1);
        }
      });
      root.append(meter, b.box, foot);
    }

    function end() {
      const w = used[0] === used[1] ? null : used[0] < used[1] ? 0 : 1;
      const t = (p) => (used[p] > TRIES ? 'לא נמצא' : `ניסיון ${used[p]}`);
      ctx.finish({ title: `חם־קר · ${name(0)}: ${t(0)} · ${name(1)}: ${t(1)}`, winner: w, entries: w == null ? [] : [{ p: 1 - w, sips: 2, alt: true, reason: 'הפסד במשחק' }] });
    }

    intro(ctx, '🔥', ['כל אחד מסמן בסתר נקודה על הדמות של עצמו: המקום שבו הוא רוצה שייגעו בו.', `לשני יש ${TRIES} ניסיונות למצוא אותה. ככל שמתקרבים, הרטט מתחזק.`, 'מצאת? נוגעים שם באמת.'], 'במרפסת נשארים מעל הבגדים. את המקומות החמים באמת שומרים לחדר.', 'מתחילים 🔥', () => round(0));
  },
};
