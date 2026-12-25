// 📱 על המצח — טלפון לרוחב, טקסט ענק, כפתורי צד, הטיית מכשיר אופציונלית
import { h, clear, btn, buzz, HAPTIC, makeTimer, toast, switchEl, put } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { state, save } from '../core/store.js';
import { CATEGORIES } from '../data/forehead.js';

const ROUND_SEC = 60;

export function foreheadResult(guesser, correct, skips) {
  const other = 1 - guesser;
  const entries = [];
  if (skips > 0) entries.push({ p: guesser, sips: 2 * skips, reason: `${skips} דילוגים × 2` });
  if (correct < 4) entries.push({ p: guesser, shots: 1, reason: `רק ${correct} ניחושים — צ'ייסר!` });
  if (correct > 0) entries.push({ p: other, sips: correct, reason: `${correct} הצלחות של ${name(guesser)}` });
  return { winner: correct >= 4 ? guesser : other, entries };
}

export function editPersonalList(container, onDone) {
  function render() {
    clear(container);
    const input = h('input', { type: 'text', placeholder: 'שם של בן משפחה / חבר', maxlength: '40', enterkeyhint: 'done', autocomplete: 'off' });
    const add = () => {
      const v = input.value.trim();
      if (!v) return;
      if (!state.foreheadCustom.includes(v)) state.foreheadCustom.push(v);
      save();
      render();
      const again = container.querySelector('input');
      if (again) again.focus();
    };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    put(container, 
      h('h2', null, '📝 הרשימה האישית'),
      h('p', { class: 'muted small' }, 'שמות של בני משפחה, חברים, אקסים (באחריותכם 😅). נשמר בטלפון.'),
      h('div', { class: 'row' }, input, h('button', { class: 'btn primary', type: 'button', style: { flex: '0 0 auto' }, onclick: add }, 'הוספה')),
      h('div', { class: 'list' }, state.foreheadCustom.length
        ? state.foreheadCustom.map((w, i) => h('div', { class: 'list-item' }, h('span', null, w), h('button', { type: 'button', 'aria-label': 'מחיקה', onclick: () => { state.foreheadCustom.splice(i, 1); save(); render(); } }, '✕')))
        : h('p', { class: 'muted center' }, 'הרשימה עדיין ריקה.')),
      onDone ? btn('סיימתי ✔', onDone, 'block') : null,
    );
  }
  render();
}

export default {
  id: 'forehead',
  emoji: '📱',
  title: 'על המצח',
  desc: 'הטלפון על המצח, שאלות כן/לא בלחישה, 60 שניות',
  start(ctx) {
    const root = ctx.root;
    const guesser = ctx.starter();
    const other = 1 - guesser;
    const mem = ctx.mem;
    if (!mem.cat) mem.cat = 'mix';
    if (mem.tilt == null) mem.tilt = false;

    function itemsFor(cat) {
      const personal = state.foreheadCustom.map((w) => ({ h: 'any', w }));
      if (cat === 'personal') return personal;
      if (cat === 'mix') return CATEGORIES.flatMap((c) => c.items).concat(personal);
      return CATEGORIES.find((c) => c.id === cat)?.items || [];
    }

    function setup() {
      ctx.setFull(false);
      clear(root);
      const cats = [...CATEGORIES.map((c) => [c.id, c.label]), ['personal', `📝 הרשימה האישית (${state.foreheadCustom.length})`], ['mix', '🎲 הכול מעורבב']];
      const chips = h('div', { class: 'chips' });
      cats.forEach(([id, label]) => {
        const c = h('button', { type: 'button', class: `chip ${mem.cat === id ? 'on' : ''}` }, label);
        c.addEventListener('click', () => { mem.cat = id; ctx.saveMem(); buzz(HAPTIC.tap); setup(); });
        chips.append(c);
      });
      root.append(
        h('div', { class: 'card stack' },
          h('h2', null, '📱 איך משחקים'),
          h('p', null, h('b', null, name(guesser)), ` ${g(guesser, 'מצמיד', 'מצמידה')} את הטלפון למצח, לרוחב, עם המסך החוצה. ${name(other)} ${g(other, 'רואה', 'רואה')} את המילה ${g(other, 'ועונה', 'ועונה')} רק כן/לא — בלחישה.`),
          h('ul', { class: 'small muted' },
            h('li', null, `${name(guesser)}: 2 שלוקים על כל דילוג, ופחות מ-4 ניחושים = צ'ייסר`),
            h('li', null, `${name(other)}: שלוק על כל הצלחה`))),
        h('h3', null, 'קטגוריה'),
        chips,
        btn('✏️ עריכת הרשימה האישית', () => { clear(root); editPersonalList(root, setup); }, 'ghost block'),
        h('div', { class: 'card toggle' },
          h('div', null, h('b', null, 'הטיית מכשיר'), h('div', { class: 'small muted' }, 'מסך לרצפה = ניחשתי · מסך לתקרה = דילוג')),
          switchEl(mem.tilt, (v) => { mem.tilt = v; ctx.saveMem(); })),
        btn('📱 על המצח — יאללה!', begin, 'primary huge block'),
      );
    }

    async function begin() {
      const items = itemsFor(mem.cat);
      if (!items.length) { toast('הרשימה האישית ריקה — הוסיפו שמות קודם'); return; }
      if (mem.tilt && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        try { await DeviceMotionEvent.requestPermission(); } catch { /* */ }
      }
      run(items);
    }

    function run(items) {
      ctx.setFull(true);
      clear(root);
      let correct = 0;
      let skips = 0;
      const log = [];
      let current = null;
      let running = false;
      let flip = false;

      const word = h('div', { class: 'fh-word' }, '3');
      const timerSlot = h('div', { style: { width: '100%', display: 'flex', justifyContent: 'center' } });
      const score = h('div', { class: 'small muted' }, `✅ 0 · ❌ 0`);
      const goodBtn = h('button', { class: 'fh-side good', type: 'button' }, h('div', { style: { fontSize: '44px' } }, '✅'), g(guesser, 'ניחשתי!', 'ניחשתי!'));
      const badBtn = h('button', { class: 'fh-side bad', type: 'button' }, h('div', { style: { fontSize: '44px' } }, '❌'), 'דילוג');
      const flipBtn = h('button', { class: 'iconbtn', type: 'button', style: { position: 'absolute', top: '8px' } }, '🔄 הפוך');
      const mid = h('div', { class: 'fh-mid' }, flipBtn, timerSlot, word, score);
      const stage = h('div', { class: 'fh-stage' }, badBtn, mid, goodBtn);
      root.append(stage);
      ctx.addCleanup(() => stage.remove());

      ctx.on(flipBtn, 'click', () => { flip = !flip; stage.classList.toggle('flip', flip); });

      // ניסיון לנעול לרוחב (עובד רק במסך מלא; אחרת הסיבוב ב-CSS מטפל)
      try {
        if (screen.orientation && screen.orientation.lock && document.fullscreenElement) screen.orientation.lock('landscape').catch(() => {});
      } catch { /* */ }

      function next() {
        current = ctx.draw(`forehead-${mem.cat}`, items).w;
        word.textContent = current;
      }

      function mark(ok) {
        if (!running) return;
        log.push({ w: current, ok });
        if (ok) { correct += 1; buzz(HAPTIC.ok); } else { skips += 1; buzz(HAPTIC.bad); }
        score.textContent = `✅ ${correct} · ❌ ${skips}`;
        stage.classList.remove('flash-good', 'flash-bad');
        void stage.offsetWidth;
        stage.classList.add(ok ? 'flash-good' : 'flash-bad');
        next();
      }
      ctx.on(goodBtn, 'click', () => mark(true));
      ctx.on(badBtn, 'click', () => mark(false));

      if (mem.tilt) {
        let armed = true;
        let last = 0;
        ctx.on(window, 'devicemotion', (e) => {
          const z = e.accelerationIncludingGravity && e.accelerationIncludingGravity.z;
          if (z == null || !running) return;
          const now = performance.now();
          if (armed && now - last > 700) {
            if (z < -6.5) { armed = false; last = now; mark(true); } else if (z > 6.5) { armed = false; last = now; mark(false); }
          } else if (Math.abs(z) < 3.5) armed = true;
        });
      }

      // ספירה לאחור שקטה
      let n = 3;
      const count = () => {
        if (n > 0) { word.textContent = String(n); buzz(8); n -= 1; ctx.timeout(count, 800); return; }
        running = true;
        next();
        const timer = makeTimer(ctx, ROUND_SEC, { onEnd: end });
        timer.el.style.width = '80%';
        timerSlot.append(timer.el);
        timer.start();
      };
      count();

      function end() {
        running = false;
        ctx.setFull(false);
        stage.remove();
        clear(root);
        const res = foreheadResult(guesser, correct, skips);
        root.append(
          h('h2', { class: 'center' }, '⏰ נגמר הזמן!'),
          h('div', { class: 'center bigword' }, `✅ ${correct} · ❌ ${skips}`),
          h('div', { class: 'list' }, log.map((l) => h('div', { class: 'list-item' }, h('span', null, l.w), h('span', null, l.ok ? '✅' : '❌')))),
          btn('לתוצאה 🥃', () => ctx.finish({ title: `${name(guesser)} ${g(guesser, 'ניחש', 'ניחשה')} ${correct}, ${g(guesser, 'דילג', 'דילגה')} ${skips}`, winner: res.winner, entries: res.entries }), 'primary huge block'),
        );
      }
    }

    setup();
  },
};
