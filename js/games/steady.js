// 🫳 יד יציבה — מחזיקים את הטלפון ישר ושומרים את הכדור בתוך העיגול, בזמן ש"רוח" דוחפת אותו. בלי חיישן: עוקבים באצבע אחרי מטרה זזה.
import { h, clear, btn, buzz, HAPTIC, passPhone, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';

export const SECONDS = 15;
export const RING = 0.32; // רדיוס העיגול ביחס לזירה

// אחוז הזמן בתוך העיגול → שלוקים למפסיד
export function steadyResult(pct) {
  const winner = pct[0] >= pct[1] ? 0 : 1;
  const loser = 1 - winner;
  const gap = pct[winner] - pct[loser];
  const entries = [{ p: loser, sips: Math.min(6, 2 + Math.floor(gap / 10)), reason: `${pct[loser]}% בתוך העיגול מול ${pct[winner]}%`, alt: true }];
  if (pct[loser] < 50) entries.push({ p: loser, shots: 1, reason: 'פחות מחצי מהזמן בפנים 🌊' });
  return { winner, entries };
}

export default {
  id: 'steady',
  emoji: '🫳',
  title: 'יד יציבה',
  desc: 'מחזיקים את הטלפון ישר ושומרים את הכדור בעיגול. מי שרועד יותר שותה',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const order = [first, 1 - first];
    const pct = [0, 0];
    let tilt = null; // {beta, gamma} אחרונים מהחיישן
    let sensor = false;

    const onOri = (e) => {
      if (e.beta == null || e.gamma == null) return;
      sensor = true;
      tilt = { b: e.beta, g: e.gamma };
    };
    ctx.on(window, 'deviceorientation', onOri);

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🫳'),
        h('p', null, `כל אחד בתורו מחזיק את הטלפון שטוח ביד אחת, ${SECONDS} שניות. הכדור זז לפי ההטיה, ורוח דוחפת אותו החוצה. צריך להחזיק אותו בתוך העיגול.`),
        h('p', { class: 'small muted' }, "מי שהיה פחות זמן בפנים שותה, ומתחת ל-50% זה גם צ'ייסר. אם לטלפון אין חיישן הטיה, עוקבים באצבע אחרי עיגול שזז."),
        btn('מתחילים 🫳', () => turn(0), 'primary huge block')));
    }

    async function turn(i) {
      if (i >= 2) { end(); return; }
      const p = order[i];
      await passPhone(root, p, 'מחזיקים את הטלפון שטוח, כמו מגש.');
      if (!ctx.alive) return;
      play(p, () => turn(i + 1));
    }

    function play(p, done) {
      clear(root);
      const useSensor = sensor && tilt;
      const base = useSensor ? { ...tilt } : null;
      const arena = h('div', { style: { position: 'relative', width: 'min(78vw, 320px)', aspectRatio: '1', margin: '8px auto', borderRadius: '50%', background: 'radial-gradient(circle, #1b2036, #0b0d18 70%)', boxShadow: '0 0 0 3px var(--line)', touchAction: 'none', overflow: 'hidden' } });
      const ring = h('div', { style: { position: 'absolute', left: '50%', top: '50%', width: `${RING * 200}%`, height: `${RING * 200}%`, transform: 'translate(-50%,-50%)', borderRadius: '50%', border: '4px dashed var(--accent)', transition: 'border-color .15s' } });
      const ball = h('div', { style: { position: 'absolute', width: '34px', height: '34px', marginLeft: '-17px', marginTop: '-17px', borderRadius: '50%', left: '50%', top: '50%', background: `var(--p${p})`, boxShadow: `0 0 18px var(--p${p})` } });
      arena.append(ring, ball);
      const score = h('div', { style: { fontSize: '28px', fontWeight: '900' } }, '100%');
      const timer = makeTimer(ctx, SECONDS, { onEnd: () => stop() });
      root.append(h('div', { class: 'stack center' },
        h('div', null, h('b', { class: `who${p}` }, name(p)), ` ${g(p, 'מחזיק', 'מחזיקה')} ${useSensor ? 'את הטלפון' : 'אצבע על העיגול'}`),
        timer.el, arena, score,
        useSensor ? null : h('div', { class: 'small muted' }, 'אין חיישן הטיה, אז שימו אצבע על הכדור והישארו על העיגול המקווקו בזמן שהוא זז.')));

      let x = 0; let y = 0; // מיקום הכדור, -1..1
      let wx = 0; let wy = 0; // רוח
      let inside = 0; let total = 0; let last = performance.now();
      let finger = null; let running = true; let wasIn = true;
      let tx = 0; let ty = 0; // מרכז המטרה במצב אצבע

      if (!useSensor) {
        const pos = (e) => { const r = arena.getBoundingClientRect(); finger = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 }; };
        ctx.on(arena, 'pointerdown', (e) => { e.preventDefault(); arena.setPointerCapture?.(e.pointerId); pos(e); });
        ctx.on(arena, 'pointermove', (e) => { if (finger) pos(e); });
        ctx.on(arena, 'pointerup', () => { finger = null; });
      }

      function frame(now) {
        if (!running) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const t = timer.elapsed();
        const force = 0.25 + (t / SECONDS) * 0.9; // הרוח מתחזקת
        wx += (Math.random() - 0.5) * dt * 4; wy += (Math.random() - 0.5) * dt * 4;
        wx = Math.max(-1, Math.min(1, wx)); wy = Math.max(-1, Math.min(1, wy));
        let d;
        if (useSensor) {
          const gx = ((tilt.g - base.g) / 25); const gy = ((tilt.b - base.b) / 25);
          x += (gx + wx * force) * dt * 1.6; y += (gy + wy * force) * dt * 1.6;
          x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
          d = Math.hypot(x, y);
        } else {
          tx = Math.sin(t * 0.9) * 0.55 * force + Math.sin(t * 2.3) * 0.15; ty = Math.cos(t * 0.7) * 0.5 * force + Math.cos(t * 1.9) * 0.12;
          ring.style.left = `${50 + tx * 50}%`; ring.style.top = `${50 + ty * 50}%`;
          if (finger) { x = finger.x; y = finger.y; }
          d = finger ? Math.hypot(x - tx, y - ty) : 9;
        }
        ball.style.left = `${50 + x * 50}%`; ball.style.top = `${50 + y * 50}%`;
        const isIn = d <= RING * 2 - 0.02; // רדיוס העיגול ביחידות הזירה (-1..1)
        total += dt; if (isIn) inside += dt;
        if (isIn !== wasIn) { wasIn = isIn; ring.style.borderColor = isIn ? 'var(--accent)' : 'var(--bad, #ff2d55)'; if (!isIn) buzz(8); }
        score.textContent = `${Math.round((inside / Math.max(total, 0.001)) * 100)}%`;
        ctx.raf(frame);
      }

      function stop() {
        running = false;
        pct[p] = Math.round((inside / Math.max(total, 0.001)) * 100);
        buzz(HAPTIC.ok);
        ctx.offAll(arena);
        clear(root);
        root.append(h('div', { class: 'card stack center' },
          h('div', { class: 'bigword' }, `${pct[p]}%`),
          h('p', null, `${name(p)} ${g(p, 'החזיק', 'החזיקה')} את הכדור בפנים ${pct[p]}% מהזמן.`),
          btn('המשך', done, 'primary huge block')));
      }

      timer.start();
      last = performance.now();
      ctx.raf(frame);
    }

    function end() {
      const res = steadyResult(pct);
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, `🫳 ${name(res.winner)}`),
        h('p', null, `${name(0)}: ${pct[0]}% · ${name(1)}: ${pct[1]}%`),
        h('p', null, `${name(res.winner)} ${g(res.winner, 'בעל', 'בעלת')} היד היציבה של הערב.`)),
        btn('לתוצאה 🥃', () => ctx.finish({ title: 'יד יציבה', winner: res.winner, entries: res.entries }), 'primary huge block'));
    }

    intro();
  },
};
