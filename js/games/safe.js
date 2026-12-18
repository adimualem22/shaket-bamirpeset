// 🔐 פורץ הכספות — מסובבים חוגה באצבע, מרגישים ברטט מתי מגיעים למספר הנכון. מי שפורץ מהר יותר מנצח.
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state } from '../core/store.js';
import { sfx, tone } from '../core/sfx.js';

export const DIGITS = 40; // מספרים על החוגה
export const CODE_LEN = 3;
export const WRONG_PENALTY = 5; // שניות על נעילה שגויה

export function makeCode() {
  const c = [];
  while (c.length < CODE_LEN) {
    const n = Math.floor(Math.random() * DIGITS);
    if (!c.some((x) => Math.abs(x - n) < 6)) c.push(n);
  }
  return c;
}

// מרחק מעגלי בין שני מספרים על החוגה
export function dialDist(a, b) {
  const d = Math.abs(a - b) % DIGITS;
  return Math.min(d, DIGITS - d);
}

// times: שניות לכל שחקן (כולל עונשים)
export function safeResult(times) {
  const winner = times[0] <= times[1] ? 0 : 1;
  const loser = 1 - winner;
  const gap = times[loser] - times[winner];
  const sips = Math.min(6, 2 + Math.floor(gap / 5));
  const entries = [{ p: loser, sips, reason: `כספת נפרצה ${Math.round(gap)} שניות אחרי`, alt: true }];
  if (times[loser] >= times[winner] * 2) entries.push({ p: loser, shots: 1, reason: 'לקח לך פי 2 זמן 🐌' });
  return { winner, entries };
}

export default {
  id: 'safe',
  emoji: '🔐',
  title: 'פורץ הכספות',
  desc: 'מסובבים חוגה ומרגישים ברטט את הקוד. מי שפורץ מהר יותר מנצח',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const order = [first, 1 - first];
    const times = [0, 0];
    const feel = !!navigator.vibrate && state.vibrate;

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🔐'),
        h('p', null, `לכל אחד יש כספת עם קוד של ${CODE_LEN} מספרים. מסובבים את החוגה באצבע, לאט.`),
        h('p', null, feel
          ? 'כשמתקרבים למספר הנכון הטלפון רוטט חזק יותר, ובמספר עצמו יש רטט ארוך. אז לוחצים "🔓 נעילה".'
          : 'הרטט כבוי, אז מד החום מראה כמה קרוב אתם. במספר הנכון לוחצים "🔓 נעילה".'),
        h('p', { class: 'small muted' }, `נעילה על מספר לא נכון מוסיפה ${WRONG_PENALTY} שניות. מי שפורץ לאט יותר שותה, ופי 2 זמן זה צ'ייסר.`),
        btn('מתחילים 🔐', () => turn(0), 'primary huge block')));
    }

    async function turn(i) {
      if (i >= 2) { end(); return; }
      const p = order[i];
      await passPhone(root, p, 'רק את/ה מסתכל/ת על המסך. הטיימר מתחיל כשלוחצים.');
      if (!ctx.alive) return;
      crack(p, () => turn(i + 1));
    }

    function crack(p, done) {
      clear(root);
      const code = makeCode();
      let step = 0;
      let penalty = 0;
      let angle = 0; // מעלות, 0 = מספר 0 למעלה
      let lastNum = 0;
      let t0 = performance.now();
      let finished = false;

      const lights = code.map(() => h('span', { style: { width: '18px', height: '18px', borderRadius: '50%', display: 'inline-block', margin: '0 5px', background: 'var(--line)' } }));
      const clock = h('div', { style: { fontSize: '30px', fontWeight: '900', fontVariantNumeric: 'tabular-nums' } }, '0.0');
      const numEl = h('div', { style: { fontSize: '40px', fontWeight: '900' } }, '0');
      const heat = h('div', { style: { height: '100%', width: '0%', background: 'linear-gradient(90deg,#3cc8ff,#ffc94d,#ff2d55)', transition: 'width .12s' } });
      const heatBar = h('div', { style: { height: '12px', borderRadius: '8px', overflow: 'hidden', background: 'var(--line)', margin: '4px 0' } }, heat);
      const ticks = [];
      for (let k = 0; k < DIGITS; k += 5) {
        ticks.push(h('div', { style: { position: 'absolute', left: '50%', top: '50%', transform: `rotate(${(k / DIGITS) * 360}deg) translate(0,-118px) translate(-50%,-50%)`, fontSize: '13px', fontWeight: '800', opacity: '.8' } }, String(k)));
      }
      const dial = h('div', { style: { position: 'relative', width: '260px', height: '260px', borderRadius: '50%', margin: '6px auto', background: 'radial-gradient(circle at 50% 40%, #2a2f45, #0d1020 70%)', boxShadow: '0 0 0 6px #1b1f33, 0 0 30px color-mix(in srgb, var(--accent) 35%, transparent)', touchAction: 'none' } },
        ...ticks,
        h('div', { style: { position: 'absolute', left: '50%', top: '50%', width: '90px', height: '90px', transform: 'translate(-50%,-50%)', borderRadius: '50%', background: '#161a2c', boxShadow: 'inset 0 0 0 2px var(--line)' } }),
        h('div', { style: { position: 'absolute', left: '50%', top: '14px', width: '6px', height: '26px', transform: 'translateX(-50%)', borderRadius: '3px', background: 'var(--accent)' } }));
      const pointer = h('div', { style: { width: 0, height: 0, margin: '0 auto', borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '16px solid var(--gold)' } });
      const stepEl = h('span', null, `מספר 1 מתוך ${CODE_LEN}`);
      const lockBtn = btn('🔓 נעילה', () => lock(), 'primary huge block');

      root.append(h('div', { class: 'stack center' },
        h('div', null, h('b', { class: `who${p}` }, name(p)), ` ${g(p, 'פורץ', 'פורצת')} · `, stepEl),
        h('div', null, ...lights),
        clock,
        pointer,
        dial,
        numEl,
        feel ? null : heatBar,
        lockBtn));

      function num() {
        const a = ((-angle % 360) + 360) % 360;
        return Math.round((a / 360) * DIGITS) % DIGITS;
      }
      function render() {
        dial.style.transform = `rotate(${angle}deg)`;
        const n = num();
        numEl.textContent = String(n);
        const d = dialDist(n, code[step]);
        heat.style.width = `${Math.max(0, 100 - d * 9)}%`;
        if (n !== lastNum) {
          lastNum = n;
          if (d === 0) { if (feel) navigator.vibrate(140); if (state.sound) tone(1400, 0.08, 'square', 0.1); }
          else if (d <= 2) { if (feel) navigator.vibrate(45); if (state.sound) tone(900, 0.04, 'square', 0.07); }
          else if (d <= 5) { if (feel) navigator.vibrate(15); }
          else if (feel) navigator.vibrate(4);
        }
      }

      let prevA = null;
      const center = () => { const r = dial.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      ctx.on(dial, 'pointerdown', (e) => { e.preventDefault(); dial.setPointerCapture?.(e.pointerId); const [cx, cy] = center(); prevA = Math.atan2(e.clientY - cy, e.clientX - cx); });
      ctx.on(dial, 'pointermove', (e) => {
        if (prevA == null) return;
        const [cx, cy] = center();
        const a = Math.atan2(e.clientY - cy, e.clientX - cx);
        let da = a - prevA;
        if (da > Math.PI) da -= 2 * Math.PI;
        if (da < -Math.PI) da += 2 * Math.PI;
        prevA = a;
        angle += (da * 180) / Math.PI;
        render();
      });
      const up = () => { prevA = null; };
      ctx.on(dial, 'pointerup', up);
      ctx.on(dial, 'pointercancel', up);

      ctx.interval(() => {
        if (finished) return;
        clock.textContent = ((performance.now() - t0) / 1000 + penalty).toFixed(1);
      }, 100);

      function lock() {
        if (finished) return;
        if (num() === code[step]) {
          lights[step].style.background = 'var(--good)';
          lights[step].style.boxShadow = '0 0 14px var(--good)';
          buzz(HAPTIC.ok);
          step += 1;
          stepEl.textContent = `מספר ${Math.min(step + 1, CODE_LEN)} מתוך ${CODE_LEN}`;
          if (step >= CODE_LEN) {
            finished = true;
            times[p] = (performance.now() - t0) / 1000 + penalty;
            clock.textContent = times[p].toFixed(1);
            sfx('shot');
            lockBtn.disabled = true;
            ctx.offAll(dial);
            ctx.timeout(() => {
              clear(root);
              root.append(h('div', { class: 'card stack center' },
                h('div', { class: 'bigword' }, '💰'),
                h('h2', null, `${name(p)} ${g(p, 'פרץ', 'פרצה')} את הכספת!`),
                h('p', null, `${times[p].toFixed(1)} שניות${penalty ? ` (כולל ${penalty} שניות עונש)` : ''}`),
                btn('המשך', done, 'primary huge block')));
            }, 900);
          } else {
            render();
          }
        } else {
          penalty += WRONG_PENALTY;
          buzz(HAPTIC.bad);
          lockBtn.textContent = `❌ לא זה · +${WRONG_PENALTY} שניות`;
          ctx.timeout(() => { if (!finished) lockBtn.textContent = '🔓 נעילה'; }, 900);
        }
      }

      t0 = performance.now();
      render();
    }

    function end() {
      const res = safeResult(times);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, `🔐 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ${times[0].toFixed(1)} שניות · ${name(1)}: ${times[1].toFixed(1)} שניות`),
        h('p', null, `${name(res.winner)} ${g(res.winner, 'הפורץ', 'הפורצת')} של הערב.`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'פורץ הכספות', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
