// 🗝️ ננעלנו במרפסת — סיפור בהמשכים בתבנית חדר בריחה: 15 פרקים, שלוש מערכות, נשמר בין ערבים
import { h, clear, btn, buzz, HAPTIC, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state, save } from '../core/store.js';
import { CHAPTERS, ACTS } from '../data/escape.js';

export const HINT_SIPS = 2;
export const WRONG_SIPS = 1;

export function letters(s) {
  return String(s || '').replace(/[^א-תa-zA-Z]/g, '').length;
}

// הקשר טקסט לפרק: שמות, מי פותר, הטיות
export function makeP(solver) {
  const o = 1 - solver;
  return {
    n0: name(0),
    n1: name(1),
    s: name(solver),
    o: name(o),
    S: (m, f) => g(solver, m, f),
    O: (m, f) => g(o, m, f),
    len0: letters(name(0)),
    len1: letters(name(1)),
  };
}

export function codeAnswer(lock, P) {
  return String(typeof lock.answer === 'function' ? lock.answer(P) : lock.answer);
}

// drink spec -> entries
export function drinkEntries(spec, solver, reason) {
  if (!spec) return [];
  const who = spec.p === 'both' ? [0, 1] : spec.p === 's' ? [solver] : spec.p === 'o' ? [1 - solver] : [spec.p];
  return who.filter((p) => p === 0 || p === 1).map((p) => ({ p, sips: spec.sips || 0, shots: spec.shots || 0, reason }));
}

export function actOf(ch) {
  return Math.max(0, ACTS.findIndex((a) => ch >= a.from && ch < a.to));
}

export function escapeState() {
  const e = state.escape && typeof state.escape === 'object' ? state.escape : {};
  const ch = Number.isInteger(e.ch) && e.ch >= 0 && e.ch <= CHAPTERS.length ? e.ch : 0;
  state.escape = { ch, starter: e.starter === 1 ? 1 : 0, done: !!e.done && ch >= CHAPTERS.length };
  return state.escape;
}

export default {
  id: 'escape',
  emoji: '🗝️',
  title: 'ננעלנו במרפסת',
  desc: 'חדר בריחה בסיפור: 15 פרקים של חידות, קודים ומשימות זוגיות. נשמר בין ערבים',
  start(ctx) {
    const root = ctx.root;
    // append שמדלג על null (Element.append היה כותב "null" כטקסט)
    const add = (...kids) => root.append(...kids.filter((k) => k != null && k !== false));
    const esc = escapeState();
    let act = actOf(esc.ch);
    const actWrong = [0, 0];

    function progress(i) {
      const pct = Math.round((i / CHAPTERS.length) * 100);
      return h('div', { class: 'esc-prog' },
        h('div', { class: 'small muted' }, `${ACTS[actOf(i)].emoji} מערכה ${actOf(i) + 1} · פרק ${i + 1} מתוך ${CHAPTERS.length}`),
        h('div', { class: 'progress' }, h('i', { style: { width: `${pct}%` } })));
    }

    function intro() {
      clear(root);
      if (esc.done) {
        add(h('div', { class: 'card glow stack center' },
          h('div', { class: 'bigword' }, '🚪✨'),
          h('h2', null, 'כבר ברחתם מהמרפסת!'),
          h('p', { class: 'muted' }, 'כל 15 הפרקים נפתחו. אפשר להתחיל את הסיפור מההתחלה.')),
        btn('🔁 מתחילים מההתחלה', () => restart(), 'primary huge block'));
        return;
      }
      const cont = esc.ch > 0;
      add(h('div', { class: 'card glow stack center' },
        h('div', { class: 'bigword' }, '🗝️'),
        h('h2', null, 'ננעלנו במרפסת'),
        h('p', null, 'הדלת נטרקה והמפתח בפנים. 15 מנעולים בשלוש מערכות מפרידים ביניכם לבין הבית: קודים, חידות, שאלות זוגיות ומשימות שמתחממות לאט.'),
        h('p', { class: 'small muted' }, `כל פרק פותר מישהו אחר. טעות במנעול = ${WRONG_SIPS} שלוק, רמז = ${HINT_SIPS} שלוקים, משימה שמוותרים עליה עולה יותר. ההתקדמות נשמרת, גם לערב הבא.`),
        cont ? h('div', { class: 'pill accent' }, `נעצרתם בפרק ${esc.ch + 1}: ${CHAPTERS[esc.ch].title}`) : null),
      cont
        ? btn(`▶ ממשיכים מפרק ${esc.ch + 1}`, () => beginAct(), 'primary huge block')
        : btn('🔦 מתחילים לחפש', () => { esc.starter = ctx.starter(); save(); beginAct(); }, 'primary huge block'),
      cont ? btn('🔁 להתחיל מההתחלה', () => restart(), 'ghost block') : null);
    }

    function restart() {
      esc.ch = 0;
      esc.done = false;
      esc.starter = ctx.starter();
      act = 0;
      save();
      beginAct();
    }

    function beginAct() {
      act = actOf(esc.ch);
      const a = ACTS[act];
      clear(root);
      buzz(HAPTIC.start);
      add(h('div', { class: 'card stack center esc-act' },
        h('div', { class: 'small muted' }, `מערכה ${act + 1} מתוך ${ACTS.length}`),
        h('div', { class: 'bigword' }, a.emoji),
        h('h2', null, a.name),
        h('p', { class: 'muted' }, `פרקים ${esc.ch + 1} עד ${a.to}`)),
      btn('▶ לפרק', () => chapter(esc.ch), 'primary huge block'));
    }

    function chapter(i) {
      const c = CHAPTERS[i];
      const solver = (esc.starter + i) % 2;
      const P = makeP(solver);
      const pending = [];
      clear(root);
      add(
        progress(i),
        h('div', { class: 'esc-title' }, `${i + 1}. ${c.title}`),
        h('div', { class: 'story-box esc-story' }, c.text(P)));
      if (c.fork) fork(c, P, solver, pending, () => lock(i, c, P, solver, pending));
      else lockIntro(i, c, P, solver, pending);
    }

    function fork(c, P, solver, pending, next) {
      const box = h('div', { class: 'card stack esc-fork' },
        h('div', { class: 'small muted' }, '🔀 מחליטים ביחד'),
        h('b', null, c.fork.q(P)));
      let chosen = false;
      ['a', 'b'].forEach((k) => {
        const opt = c.fork[k];
        box.append(btn(opt.label(P), () => {
          if (chosen) return;
          chosen = true;
          buzz(HAPTIC.tap);
          pending.push(...drinkEntries(opt.drink, solver, 'החלטה בסיפור'));
          clear(box);
          box.append(h('div', { class: 'small muted' }, '🔀 החלטתם'), h('p', null, opt.out(P)),
            btn('▶ ממשיכים', () => next(), 'primary block'));
        }, 'block esc-fork-opt'));
      });
      add(box);
    }

    function lockIntro(i, c, P, solver, pending) {
      add(btn('🔒 למנעול', () => lock(i, c, P, solver, pending), 'primary huge block'));
    }

    function lockHead(i, c, P, solver) {
      clear(root);
      const L = c.lock;
      const whoLine = L.type === 'task' && L.who === 'both'
        ? 'משימה לשניכם'
        : h('span', null, 'פותר עכשיו: ', h('b', { class: `who${solver}` }, P.s));
      add(progress(i),
        h('div', { class: 'esc-title' }, `🔒 ${c.title}`),
        h('div', { class: 'small center muted' }, whoLine),
        h('div', { class: 'card esc-q' }, L.q ? L.q(P) : L.t(P)));
    }

    function lock(i, c, P, solver, pending) {
      lockHead(i, c, P, solver);
      const L = c.lock;
      const solved = () => win(i, c, P, solver, pending);
      const wrong = () => {
        actWrong[solver] += 1;
        pending.push({ p: solver, sips: WRONG_SIPS, reason: 'טעות במנעול 🔒' });
        buzz(HAPTIC.bad);
      };
      let hinted = false;
      const hintBox = h('div', { class: 'esc-hint hidden' });
      const hintBtn = L.hint ? btn(`💡 רמז (${HINT_SIPS} שלוקים ל${P.s})`, () => {
        if (hinted) return;
        hinted = true;
        hintBtn.disabled = true;
        pending.push({ p: solver, sips: HINT_SIPS, reason: 'רמז מהשכן 💡' });
        hintBox.textContent = `💡 ${L.hint(P)}`;
        hintBox.classList.remove('hidden');
        buzz(HAPTIC.tap);
      }, 'ghost block') : null;

      if (L.type === 'code') {
        const ans = codeAnswer(L, P);
        let typed = '';
        const boxes = h('div', { class: 'esc-code' });
        const draw = () => {
          clear(boxes);
          for (let k = 0; k < ans.length; k++) boxes.append(h('span', { class: `esc-digit ${typed[k] != null ? 'on' : ''}` }, typed[k] ?? ''));
        };
        draw();
        const pad = h('div', { class: 'esc-pad' });
        const press = (d) => {
          if (typed.length >= ans.length) return;
          buzz(HAPTIC.tap);
          typed += d;
          draw();
          if (typed.length === ans.length) {
            if (typed === ans) { boxes.classList.add('ok'); buzz(HAPTIC.ok); ctx.timeout(solved, 450); }
            else {
              wrong();
              boxes.classList.remove('shake');
              void boxes.offsetWidth;
              boxes.classList.add('shake');
              ctx.timeout(() => { typed = ''; draw(); }, 450);
            }
          }
        };
        ['1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach((d) => pad.append(btn(d, () => press(d), 'esc-key')));
        pad.append(btn('⌫', () => { typed = typed.slice(0, -1); draw(); }, 'esc-key ghost'), btn('0', () => press('0'), 'esc-key'), h('span'));
        add(boxes, pad, hintBox, hintBtn);
        return;
      }

      if (L.type === 'choice') {
        let done = false;
        const opts = h('div', { class: 'stack' });
        L.o.forEach((o, k) => {
          const b = btn(o, () => {
            if (done || b.disabled) return;
            if (k === L.a) {
              done = true;
              b.classList.add('good');
              buzz(HAPTIC.ok);
              ctx.timeout(solved, 450);
            } else {
              b.disabled = true;
              b.classList.add('bad');
              wrong();
            }
          }, 'block esc-opt');
          opts.append(b);
        });
        add(opts, hintBox, hintBtn);
        return;
      }

      if (L.type === 'ask') {
        const other = 1 - solver;
        add(
          h('p', { class: 'center muted' }, `${P.s} ${P.S('עונה', 'עונה')} בקול. רק ${P.o} ${P.O('יודע', 'יודעת')} אם זה נכון.`),
          h('div', { class: 'center' }, h('b', { class: `who${other}` }, L.judge(P))),
          h('div', { class: 'row' },
            btn('✅ נכון', () => { buzz(HAPTIC.ok); solved(); }, 'good huge'),
            btn('❌ לא נכון', () => {
              wrong();
              pending.push({ p: solver, sips: 1, reason: `${P.s} לא ${P.S('זכר', 'זכרה')} 🙈` });
              solved();
            }, 'bad huge')));
        return;
      }

      // task
      const failEntries = () => drinkEntries(L.failDrink, solver, 'ויתרתם על משימה');
      const decide = () => {
        add(h('div', { class: 'row esc-decide' },
          btn(L.ok(P), () => { buzz(HAPTIC.ok); solved(); }, 'primary huge'),
          btn(L.fail(P), () => {
            buzz(HAPTIC.bad);
            if (L.who !== 'both') actWrong[solver] += 1;
            pending.push(...failEntries());
            solved();
          }, 'ghost huge')));
      };
      if (L.sec) {
        const skipBtn = btn(L.fail(P), () => { pending.push(...failEntries()); if (L.who !== 'both') actWrong[solver] += 1; solved(); }, 'ghost block');
        const startBtn = btn(`▶ מתחילים (${L.sec} שניות)`, () => {
          startBtn.remove();
          skipBtn.remove();
          const t = makeTimer(ctx, L.sec, { onEnd: () => { add(h('div', { class: 'center pen-note' }, 'הזמן נגמר ⏱️')); decide(); } });
          add(t.el);
          t.start();
        }, 'primary huge block');
        add(startBtn, skipBtn);
      } else {
        decide();
      }
    }

    function win(i, c, P, solver, pending) {
      clear(root);
      add(progress(i),
        h('div', { class: 'card glow stack center esc-win' },
          h('div', { class: 'bigword' }, '🔓'),
          h('p', null, c.win(P))));
      let going = false;
      const last = i + 1 >= ACTS[act].to;
      add(btn(last ? '🏁 לסוף המערכה' : '▶ לפרק הבא', async () => {
        if (going) return;
        going = true;
        if (pending.length) await ctx.drink({ title: `פרק ${i + 1}: ${c.title}`, winner: null, entries: pending });
        if (!ctx.alive) return;
        esc.ch = i + 1;
        save();
        if (last) endAct();
        else chapter(i + 1);
      }, 'primary huge block'));
    }

    function endAct() {
      const final = esc.ch >= CHAPTERS.length;
      if (final) { esc.done = true; save(); }
      const entries = [];
      let winner = null;
      if (actWrong[0] !== actWrong[1]) {
        winner = actWrong[0] < actWrong[1] ? 0 : 1;
        const loser = 1 - winner;
        entries.push({ p: loser, sips: 2, reason: `יותר טעויות במערכה (${actWrong[loser]} מול ${actWrong[winner]})` });
      }
      if (final) [0, 1].forEach((p) => entries.push({ p, vouchers: 1, reason: 'ברחתם מהמרפסת 🗝️' }));
      clear(root);
      add(h('div', { class: 'card glow stack center' },
        h('div', { class: 'bigword' }, final ? '🚪✨' : ACTS[act].emoji),
        h('h2', null, final ? 'הדלת נפתחה!' : `סוף מערכה ${act + 1}: ${ACTS[act].name}`),
        h('p', null, final
          ? 'פתחתם את כל 15 המנעולים. כל אחד מקבל שובר לכספת, והדלת פנימה פתוחה.'
          : `המערכה הבאה, "${ACTS[act + 1].name}", מחכה בסיבוב הבא. ההתקדמות נשמרה.`),
        h('div', { class: 'small muted' }, `טעויות במערכה: ${name(0)} ${actWrong[0]} · ${name(1)} ${actWrong[1]}`)),
      btn('לתוצאה 🥃', () => ctx.finish({ title: final ? 'ננעלנו במרפסת: ברחתם!' : `ננעלנו במרפסת: מערכה ${act + 1}`, winner, entries }), 'primary huge block'));
    }

    intro();
  },
};
