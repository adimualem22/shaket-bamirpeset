// ⏱️ השעון העיוור — Multi-Touch לפי touch.identifier, מסך חצוי
import { h, clear, btn, buzz, HAPTIC, put } from '../core/ui.js';
import { name, g } from '../core/gender.js';

const SHOW_SEC = 2;

export function clockResult(target, times) {
  const diffs = times.map((t) => Math.abs(t - target));
  const entries = [];
  if (Math.abs(diffs[0] - diffs[1]) < 0.0005) {
    [0, 1].forEach((p) => entries.push({ p, sips: 3, reason: `תיקו מושלם (${diffs[p].toFixed(2)} שנ׳)` }));
    return { winner: null, entries, diffs };
  }
  const w = diffs[0] < diffs[1] ? 0 : 1;
  const l = 1 - w;
  const sips = Math.max(3, Math.ceil(diffs[l] / 0.3 - 1e-9));
  entries.push({ p: l, sips, reason: `סטייה של ${diffs[l].toFixed(2)} שנ׳` });
  if (diffs[l] > 1.2) entries.push({ p: l, shots: 1, reason: "סטייה מעל 1.20 — צ'ייסר חובה" });
  if (diffs[w] < 0.15) {
    entries.push({ p: l, shots: 1, reason: `${name(w)} ${g(w, 'פגע', 'פגעה')} כמעט בול — צ'ייסר נוסף` });
    entries.push({ p: w, vouchers: 1, reason: 'פגיעה מתחת ל-0.15 — שובר לחדר' });
  }
  return { winner: w, entries, diffs };
}

export default {
  id: 'clock',
  emoji: '⏱️',
  title: 'השעון העיוור',
  desc: 'שני אגודלים על המסך — מי מרגיש את הזמן הכי מדויק?',
  full: true,
  start(ctx) {
    const root = ctx.root;

    function setupScreen() {
      ctx.setFull(false);
      clear(root);
      const touchOk = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 1;
      put(root, 
        h('div', { class: 'card stack' },
          h('h2', null, '⏱️ איך משחקים'),
          h('p', null, 'מניחים את הטלפון על השולחן ביניכם. כל אחד מחזיק אגודל על העיגול בצד שלו.'),
          h('p', null, 'כששניכם לוחצים — השעון מתחיל. אחרי 2 שניות המספרים נעלמים 🙈 וכל אחד עוזב כשהוא חושב שהגיע ליעד.'),
          h('ul', { class: 'small muted' },
            h('li', null, 'כל 0.30 שנ׳ סטייה = שלוק (מינימום 3 למפסיד)'),
            h('li', null, "סטייה מעל 1.20 שנ׳ = צ'ייסר חובה"),
            h('li', null, "פגיעה מתחת ל-0.15 שנ׳ = צ'ייסר ליריב + שובר לחדר"))),
        touchOk ? null : h('p', { class: 'pen-note center' }, 'המשחק הזה צריך מסך מגע (טלפון).'),
        btn('📱 הטלפון על השולחן — מתחילים', play, 'primary huge block'),
      );
    }

    function play() {
      ctx.setFull(true);
      clear(root);
      const target = Math.round((5 + Math.random() * 7) * 100) / 100;
      let phase = 'wait';
      let t0 = 0;
      const held = [null, null];
      const times = [null, null];
      const owner = new Map();

      const split = h('div', { class: 'split' });
      const halves = [0, 1].map((p) => {
        const pad = h('div', { class: 'pad' }, 'החזיקו כאן');
        const num = h('div', { class: 'clock-num' }, '0.00');
        const info = h('div', { class: 'small muted' }, 'שניכם לוחצים יחד כדי להתחיל');
        const el = h('div', { class: `half h${p} ${p === 1 ? 'top' : ''}` },
          h('div', { class: `who${p}`, style: { fontSize: '20px' } }, name(p)),
          h('div', { class: 'clock-target' }, `🎯 יעד: ${target.toFixed(2)} שניות`),
          num,
          pad,
          info);
        return { el, pad, num, info };
      });
      split.append(halves[1].el, h('div', { class: 'mid' }), halves[0].el);
      root.append(split);

      const zoneOf = (t) => {
        const r = split.getBoundingClientRect();
        return t.clientY < r.top + r.height / 2 ? 1 : 0;
      };

      function render() {
        halves.forEach((hv, p) => {
          hv.pad.classList.toggle('held', held[p] != null && times[p] == null);
          hv.pad.classList.toggle('released', times[p] != null);
          if (phase === 'wait') {
            hv.pad.textContent = held[p] != null ? 'מחזיק/ה ✋' : 'החזיקו כאן';
            hv.info.textContent = held[p] != null ? `מחכים ל${name(1 - p)}...` : 'שניכם לוחצים יחד כדי להתחיל';
          } else if (phase === 'run') {
            hv.pad.textContent = times[p] != null ? 'עזבת ✔' : 'עוד לא...';
            hv.info.textContent = times[p] != null ? `מחכים ל${name(1 - p)}` : 'עזבו כשמרגישים שהגיע הזמן';
          }
        });
      }

      function tick() {
        if (phase !== 'run') return;
        const el = (performance.now() - t0) / 1000;
        halves.forEach((hv, p) => {
          if (times[p] != null) return;
          if (el < SHOW_SEC) hv.num.textContent = el.toFixed(2);
          else if (!hv.num.classList.contains('hide-eyes')) {
            hv.num.textContent = '🙈';
            hv.num.className = 'hide-eyes';
          }
        });
        ctx.raf(tick);
      }

      function startRun() {
        phase = 'run';
        t0 = performance.now();
        buzz(HAPTIC.start);
        ctx.raf(tick);
      }

      function onStart(e) {
        e.preventDefault();
        for (const t of e.changedTouches) {
          const p = zoneOf(t);
          if (phase === 'wait' && held[p] == null) {
            held[p] = t.identifier;
            owner.set(t.identifier, p);
            buzz(HAPTIC.tap);
          }
        }
        if (phase === 'wait' && held[0] != null && held[1] != null) startRun();
        render();
      }

      function onEnd(e) {
        e.preventDefault();
        const now = performance.now();
        for (const t of e.changedTouches) {
          const p = owner.get(t.identifier);
          if (p == null) continue;
          owner.delete(t.identifier);
          if (phase === 'wait') {
            held[p] = null;
          } else if (phase === 'run' && times[p] == null) {
            times[p] = (now - t0) / 1000;
            halves[p].num.className = 'clock-num';
            halves[p].num.textContent = '✔';
            buzz(30);
          }
        }
        if (phase === 'run' && times[0] != null && times[1] != null) finishRun();
        render();
      }

      function finishRun() {
        phase = 'done';
        // ניקוי מאזיני מגע מיד בסיום הסיבוב
        ctx.offAll(split);
        owner.clear();
        const res = clockResult(target, times);
        halves.forEach((hv, p) => {
          hv.pad.classList.remove('held');
          hv.num.className = 'clock-num';
          hv.num.textContent = times[p].toFixed(2);
          hv.pad.textContent = p === res.winner ? '🏆 ניצחת!' : res.winner == null ? '🤝 תיקו' : '🥃 הפסד';
          hv.info.textContent = `עזבת ב-${times[p].toFixed(2)} · סטייה ${res.diffs[p].toFixed(2)} שנ׳`;
        });
        const go = btn('לתוצאה 🥃', () => {
          ctx.finish({ title: `יעד ${target.toFixed(2)} · ${name(0)} ${times[0].toFixed(2)} · ${name(1)} ${times[1].toFixed(2)}`, winner: res.winner, entries: res.entries });
        }, 'primary');
        root.append(h('div', { class: 'split-center' }, go));
        buzz(HAPTIC.ok);
      }

      ctx.on(split, 'touchstart', onStart, { passive: false });
      ctx.on(split, 'touchend', onEnd, { passive: false });
      ctx.on(split, 'touchcancel', onEnd, { passive: false });
      ctx.on(split, 'touchmove', (e) => e.preventDefault(), { passive: false });
      render();
    }

    setupScreen();
  },
};
