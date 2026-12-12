// 🟢 סיימון של שיכורים — רצף צבעים (וצלילים) שמתארך. תורות מתחלפים, מי שטועה שותה לפי האורך.
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { sfx, tone } from '../core/sfx.js';

export const PADS = [
  { c: 'green', f: 392, label: 'ירוק' },
  { c: 'red', f: 330, label: 'אדום' },
  { c: 'yellow', f: 262, label: 'צהוב' },
  { c: 'blue', f: 196, label: 'כחול' },
];
export const START_LEN = 3;

export function simonResult(loser, len) {
  const sips = Math.min(10, Math.max(2, len));
  const entries = [{ p: loser, sips, reason: `טעות ברצף של ${len} 🎨` }];
  if (len >= 9) entries.push({ p: 1 - loser, sips: 2, reason: 'רצף ארוך מדי — גם המנצח/ת שותה' });
  return { winner: 1 - loser, entries };
}

export default {
  id: 'simon',
  emoji: '🟢',
  title: 'סיימון של שיכורים',
  desc: 'רצף צבעים וצלילים שמתארך. מי שטועה שותה לפי האורך',
  start(ctx) {
    const root = ctx.root;
    let turn = ctx.starter();
    const seq = [];
    while (seq.length < START_LEN - 1) seq.push(Math.floor(Math.random() * 4));

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🟢🔴🟡🔵'),
        h('p', null, 'האפליקציה מראה רצף צבעים. מי שבתור חוזר עליו בלחיצות. כל תור מוסיף צבע אחד, והטלפון עובר.'),
        h('p', null, 'טעות = שותים כמספר הצבעים ברצף (2 עד 10 שלוקים).'),
        h('p', { class: 'small muted' }, 'עם צלילים לכל צבע יש צליל משלו, וזה עוזר לזכור.'),
        btn('מתחילים 🎨', () => nextTurn(true), 'primary huge block')));
    }

    async function nextTurn(first) {
      if (!first) await passPhone(root, turn, `תור של ${name(turn)} — הרצף מתארך`);
      if (!ctx.alive) return;
      seq.push(Math.floor(Math.random() * 4));
      board();
    }

    function board() {
      clear(root);
      const status = h('div', { class: 'center vq' }, 'צפו ברצף...');
      const info = h('div', { class: 'center small muted' }, `${name(turn)} · רצף של ${seq.length}`);
      const pads = PADS.map((pd, i) => h('button', { type: 'button', class: `simon-pad ${pd.c}`, 'aria-label': pd.label, disabled: true, 'data-i': String(i) }));
      const grid = h('div', { class: 'simon' }, pads);
      root.append(info, status, grid);
      const speed = Math.max(260, 620 - seq.length * 30);
      let k = 0;
      function flash(i, ms) {
        pads[i].classList.add('lit');
        tone(PADS[i].f, ms / 1000 * 0.9, 'triangle', 0.18);
        ctx.timeout(() => pads[i].classList.remove('lit'), ms * 0.75);
      }
      function showNext() {
        if (k >= seq.length) { input(); return; }
        flash(seq[k], speed);
        k += 1;
        ctx.timeout(showNext, speed);
      }
      ctx.timeout(showNext, 700);

      function input() {
        status.textContent = `${name(turn)}, ${g(turn, 'תורך', 'תורך')}!`;
        status.classList.add(`who${turn}`);
        pads.forEach((b) => { b.disabled = false; });
        let pos = 0;
        const stop = () => pads.forEach((x) => { x.disabled = true; ctx.offAll(x); });
        pads.forEach((b, i) => ctx.on(b, 'pointerdown', (e) => {
          e.preventDefault();
          if (pos < 0) return;
          flash(i, 260);
          if (i !== seq[pos]) {
            const want = seq[pos];
            pos = -1;
            stop();
            buzz(HAPTIC.bad);
            pads[want].classList.add('hint');
            status.textContent = `טעות! היה צריך ${PADS[want].label}`;
            ctx.timeout(() => lose(), 1300);
            return;
          }
          buzz(HAPTIC.tap);
          pos += 1;
          if (pos === seq.length) {
            pos = -1;
            stop();
            sfx('ok');
            status.textContent = '✔ מושלם';
            turn = 1 - turn;
            ctx.timeout(() => nextTurn(false), 700);
          }
        }));
      }
    }

    function lose() {
      const res = simonResult(turn, seq.length);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, `🎨 ${seq.length}`),
        h('p', null, `${name(turn)} ${g(turn, 'טעה', 'טעתה')} ברצף של ${seq.length} צבעים.`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: `סיימון: רצף ${seq.length}`, winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
