// 🧱 מגדל — בתורות מפילים קוביה על המגדל בזמן הנכון. מי שמפיל את המגדל שותה, וככל שהוא גבוה יותר זה כבד יותר.
import { h, clear, btn, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { tone } from '../core/sfx.js';

export const START_W = 0.6; // רוחב הקוביה הראשונה, חלק מרוחב המסך

// כמה מהקוביה נשאר על המגדל: חפיפה בין [x, x+w] ל-[topX, topX+topW]
export function overlap(x, w, topX, topW) {
  const a = Math.max(x, topX);
  const b = Math.min(x + w, topX + topW);
  return Math.max(0, b - a);
}

export function towerResult(loser, height) {
  const winner = 1 - loser;
  const entries = [{ p: loser, sips: Math.min(8, 2 + Math.floor(height / 3)), reason: `המגדל נפל בקומה ${height}`, alt: true }];
  if (height >= 12) entries.push({ p: loser, shots: 1, reason: 'הפלת מגדל ענק 🏙️' });
  return { winner, entries };
}

export default {
  id: 'tower',
  emoji: '🧱',
  title: 'מגדל',
  desc: 'בתורות, עוצרים קוביה שזזה בדיוק מעל המגדל. מי שמפיל, שותה',
  full: true,
  start(ctx) {
    const root = ctx.root;
    let turn = ctx.starter();

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🧱'),
        h('p', null, 'קוביה זזה מצד לצד. לוחצים כדי להפיל אותה על המגדל. מה שבולט מעבר למגדל נחתך, והקוביה הבאה קטנה יותר.'),
        h('p', null, 'משחקים בתורות על אותו מגדל. מי שמפספס לגמרי, מפיל את המגדל ושותה. ככל שהמגדל גבוה יותר, העונש כבד יותר.'),
        btn('מתחילים 🧱', play, 'primary huge block')));
    }

    function play() {
      clear(root);
      const who = h('h2', { class: 'center' });
      const arena = h('div', { style: { position: 'relative', height: '62vh', overflow: 'hidden', borderRadius: '18px', background: 'rgba(255,255,255,.04)', touchAction: 'manipulation' } });
      const info = h('div', { class: 'small muted center' }, 'לחיצה בכל מקום על המגדל מפילה את הקוביה');
      root.append(h('div', { class: 'stack' }, who, arena, info));
      const BH = 26; // גובה קוביה בפיקסלים
      const stack = [{ x: (1 - START_W) / 2, w: START_W }];
      const blocks = [];
      const base = h('div', { style: { position: 'absolute', height: `${BH}px`, borderRadius: '6px', background: 'var(--accent)' } });
      arena.append(base);
      blocks.push(base);
      const mover = h('div', { style: { position: 'absolute', height: `${BH}px`, borderRadius: '6px' } });
      arena.append(mover);
      let mx = 0; let dir = 1; let speed = 0.45; let last = performance.now(); let running = true;

      function layout() {
        const H = arena.clientHeight;
        const shift = Math.max(0, (stack.length + 2) * BH - H * 0.7);
        stack.forEach((s, i) => {
          const el = blocks[i];
          el.style.left = `${s.x * 100}%`;
          el.style.width = `${s.w * 100}%`;
          el.style.bottom = `${i * BH - shift}px`;
        });
        const top = stack[stack.length - 1];
        mover.style.width = `${top.w * 100}%`;
        mover.style.bottom = `${stack.length * BH - shift}px`;
        mover.style.background = `var(--p${turn})`;
        who.innerHTML = '';
        who.append(`התור של `, h('b', { class: `who${turn}` }, name(turn)), ` · קומה ${stack.length}`);
      }

      function frame(now) {
        if (!running) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const w = stack[stack.length - 1].w;
        mx += dir * speed * dt;
        if (mx < 0) { mx = 0; dir = 1; }
        if (mx > 1 - w) { mx = 1 - w; dir = -1; }
        mover.style.left = `${mx * 100}%`;
        ctx.raf(frame);
      }

      ctx.on(arena, 'pointerdown', (e) => {
        e.preventDefault();
        if (!running) return;
        const top = stack[stack.length - 1];
        const ov = overlap(mx, top.w, top.x, top.w);
        if (ov < 0.015) return fall();
        const nx = Math.max(mx, top.x);
        stack.push({ x: nx, w: ov });
        const el = h('div', { style: { position: 'absolute', height: `${BH}px`, borderRadius: '6px', background: `var(--p${turn})` } });
        arena.insertBefore(el, mover);
        blocks.push(el);
        const perfect = Math.abs(ov - top.w) < 0.01;
        buzz(perfect ? HAPTIC.ok : 15);
        tone(perfect ? 880 : 440, 0.07);
        if (perfect) stack[stack.length - 1] = { x: top.x, w: top.w }; // מכה מושלמת לא מקטינה
        speed = Math.min(1.3, speed + 0.05);
        mx = Math.random() < 0.5 ? 0 : 1 - stack[stack.length - 1].w;
        dir = mx === 0 ? 1 : -1;
        turn = 1 - turn;
        layout();
      });

      function fall() {
        running = false;
        ctx.offAll(arena);
        buzz(HAPTIC.timerEnd);
        tone(140, 0.3);
        mover.animate([{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(60vh) rotate(40deg)' }], { duration: 700, fill: 'forwards' });
        const height = stack.length - 1;
        const res = towerResult(turn, height);
        ctx.timeout(() => {
          clear(root);
          root.append(h('div', { class: 'card stack center' },
            h('div', { class: 'bigword' }, '💥'),
            h('p', null, `${name(turn)} ${g(turn, 'הפיל', 'הפילה')} את המגדל בקומה ${height}.`)),
            btn('לתוצאה 🥃', () => ctx.finish({ title: 'מגדל', winner: res.winner, entries: res.entries }), 'primary huge block'));
        }, 800);
      }

      layout();
      mx = 0;
      last = performance.now();
      ctx.raf(frame);
    }

    intro();
  },
};
