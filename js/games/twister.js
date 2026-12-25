// 🖐️ טוויסטר אצבעות — כל אחד מחזיק 2-3 עיגולים שזזים ומצליבים ידיים, 25 שניות
import { h, clear, btn, buzz, HAPTIC, put } from '../core/ui.js';
import { name, g } from '../core/gender.js';

const RUN_SEC = 25;
const COUNTDOWN_MS = 1500;

export function twisterResult(failedP, atSec) {
  if (failedP == null) {
    return {
      winner: null,
      entries: [0, 1].flatMap((p) => [
        { p, sips: 4, alt: true, reason: 'שרדתם את כל 25 השניות 🤸' },
        { p, vouchers: 1, reason: 'פרס הישרדות — שובר לחדר' },
      ]),
    };
  }
  const entries = [{ p: failedP, sips: 4, reason: `עזבת עיגול אחרי ${atSec.toFixed(1)} שנ׳` }];
  if (atSec < 10) entries.push({ p: failedP, shots: 1, reason: "נפלת לפני 10 שניות — צ'ייסר" });
  return { winner: 1 - failedP, entries };
}

// מיקום עיגול בזמן t (0..1) — שורות שזזות זו מול זו ומצליבות ידיים
export function dotPos(p, i, f, t, W, H, R, wob) {
  const spacing = R * 2.6;
  const rowW = (f - 1) * spacing;
  const margin = R + 10;
  const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  const leftX = margin;
  const rightX = Math.max(margin, W - margin - rowW);
  const startX = p === 0 ? leftX : rightX;
  const endX = p === 0 ? rightX : leftX;
  const x0 = startX + (endX - startX) * ease;
  const yStart = p === 0 ? 0.74 : 0.26;
  const yEnd = p === 0 ? 0.6 : 0.4;
  const y = H * (yStart + (yEnd - yStart) * ease);
  const sec = t * RUN_SEC;
  return {
    x: x0 + i * spacing + Math.sin(sec * 1.3 + wob) * R * 0.35,
    y: y + Math.cos(sec * 1.1 + wob * 2) * R * 0.45,
  };
}

export default {
  id: 'twister',
  emoji: '🖐️',
  title: 'טוויסטר אצבעות',
  desc: 'אצבעות על עיגולים שזזים — מי עוזב ראשון?',
  full: true,
  start(ctx) {
    const root = ctx.root;
    const mem = ctx.mem;
    if (!mem.fingers) mem.fingers = 2;

    function setup() {
      ctx.setFull(false);
      clear(root);
      const touchOk = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 1;
      const chips = h('div', { class: 'chips' });
      [2, 3].forEach((n) => {
        const c = h('button', { type: 'button', class: `chip ${mem.fingers === n ? 'on' : ''}` }, `${n} אצבעות לכל אחד`);
        c.addEventListener('click', () => { mem.fingers = n; ctx.saveMem(); buzz(HAPTIC.tap); setup(); });
        chips.append(c);
      });
      put(root, 
        h('div', { class: 'card stack' },
          h('h2', null, '🖐️ איך משחקים'),
          h('p', null, 'הטלפון על השולחן. כל אחד שם אצבע על כל עיגול בצבע שלו: ', h('b', { class: 'who0' }, name(0)), ' בכחול, ', h('b', { class: 'who1' }, name(1)), ' בורוד.'),
          h('p', null, 'כשכל העיגולים מוחזקים — הם מתחילים לזוז ולהצליב לכם ידיים, 25 שניות. אסור לעזוב ואסור לברוח מהעיגול.'),
          h('ul', { class: 'small muted' },
            h('li', null, "מי שעוזב ראשון שותה 4 שלוקים, ולפני 10 שניות גם צ'ייסר"),
            h('li', null, 'שרדתם שניכם? 4 שלוקים לכל אחד ושובר לחדר לכל אחד'))),
        chips,
        touchOk ? null : h('p', { class: 'pen-note center' }, 'המשחק הזה צריך מסך מגע (טלפון).'),
        btn('🖐️ מתחילים', play, 'primary huge block'),
      );
    }

    function play() {
      ctx.setFull(true);
      clear(root);
      const f = mem.fingers;
      const arena = h('div', { class: 'arena' });
      const msg = h('div', { class: 'arena-msg' });
      arena.append(msg);
      root.append(arena);

      const rect = () => arena.getBoundingClientRect();
      let W = 360;
      let H = 640;
      let R = 36;
      function measure() {
        const r = rect();
        W = r.width || W;
        H = r.height || H;
        R = Math.max(30, Math.min(46, Math.min(W, H) * 0.075));
      }
      measure();

      const dots = [];
      [0, 1].forEach((p) => {
        for (let i = 0; i < f; i++) {
          const el = h('div', { class: `tw-dot p${p}` }, String(i + 1));
          arena.append(el);
          dots.push({ p, i, el, touch: null, wob: Math.random() * Math.PI * 2, x: 0, y: 0 });
        }
      });

      const touches = new Map(); // identifier -> {x,y}
      let phase = 'place';
      let t0 = 0;
      let cdTimer = null;

      function place(t) {
        dots.forEach((d) => {
          const pos = dotPos(d.p, d.i, f, t, W, H, R, d.wob);
          d.x = pos.x;
          d.y = pos.y;
          d.el.style.width = `${R * 2}px`;
          d.el.style.height = `${R * 2}px`;
          d.el.style.transform = `translate(${d.x - R}px, ${d.y - R}px)`;
          d.el.classList.toggle('on', d.touch != null);
        });
      }

      function setMsg(big, small) {
        clear(msg);
        if (big) msg.append(h('div', { class: 'big' }, big));
        if (small) msg.append(h('div', { class: 'small' }, small));
      }

      function local(t) {
        const r = rect();
        return { x: t.clientX - r.left, y: t.clientY - r.top };
      }

      function placeMsg() {
        const left = dots.filter((d) => d.touch == null).length;
        setMsg(left ? `${left}` : '', left ? 'עיגולים פנויים — שימו אצבעות' : '');
      }

      function tryStart() {
        if (phase !== 'place') return;
        if (dots.every((d) => d.touch != null)) {
          phase = 'count';
          setMsg('מוכנים...', 'לא לזוז!');
          buzz(HAPTIC.tap);
          cdTimer = ctx.timeout(() => {
            if (phase !== 'count') return;
            phase = 'run';
            t0 = performance.now();
            buzz(HAPTIC.start);
            ctx.raf(frame);
          }, COUNTDOWN_MS);
        }
      }

      function fail(p) {
        if (phase !== 'run') return;
        const at = (performance.now() - t0) / 1000;
        end(p, at);
      }

      function frame() {
        if (phase !== 'run') return;
        const sec = (performance.now() - t0) / 1000;
        const t = Math.min(1, sec / RUN_SEC);
        place(t);
        setMsg(String(Math.ceil(RUN_SEC - sec)), '');
        // בדיקת סבולת: האצבע חייבת להישאר בטווח R*1.6 ממרכז העיגול
        for (const d of dots) {
          const pt = touches.get(d.touch);
          if (!pt || Math.hypot(pt.x - d.x, pt.y - d.y) > R * 1.6) {
            fail(d.p);
            return;
          }
        }
        if (sec >= RUN_SEC) {
          end(null, RUN_SEC);
          return;
        }
        ctx.raf(frame);
      }

      function onStart(e) {
        e.preventDefault();
        for (const t of e.changedTouches) {
          const pt = local(t);
          touches.set(t.identifier, pt);
          if (phase !== 'place') continue;
          let best = null;
          let bestD = Infinity;
          for (const d of dots) {
            if (d.touch != null) continue;
            const dist = Math.hypot(pt.x - d.x, pt.y - d.y);
            if (dist < R * 1.3 && dist < bestD) { best = d; bestD = dist; }
          }
          if (best) { best.touch = t.identifier; buzz(10); }
        }
        place(0);
        placeMsg();
        tryStart();
      }
      function onMove(e) {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (touches.has(t.identifier)) touches.set(t.identifier, local(t));
        }
      }
      function onEnd(e) {
        e.preventDefault();
        for (const t of e.changedTouches) {
          touches.delete(t.identifier);
          const d = dots.find((x) => x.touch === t.identifier);
          if (!d) continue;
          if (phase === 'run') { fail(d.p); return; }
          d.touch = null;
          if (phase === 'count') {
            phase = 'place';
            if (cdTimer) clearTimeout(cdTimer);
            buzz(HAPTIC.bad);
          }
        }
        if (phase === 'place') { place(0); placeMsg(); }
      }

      function end(failedP, at) {
        phase = 'done';
        ctx.offAll(arena);
        touches.clear();
        dots.forEach((d) => { d.touch = null; d.el.classList.remove('on'); });
        const res = twisterResult(failedP, at);
        buzz(failedP == null ? HAPTIC.ok : HAPTIC.bad);
        if (failedP == null) setMsg('🏆', 'שרדתם את שתי הידיים המוצלבות!');
        else setMsg('💥', `${name(failedP)} ${g(failedP, 'עזב', 'עזבה')} אחרי ${at.toFixed(1)} שנ׳`);
        msg.style.pointerEvents = 'auto';
        msg.append(btn('לתוצאה 🥃', () => ctx.finish({
          title: failedP == null ? 'שניכם שרדתם 25 שניות' : `${name(failedP)} ${g(failedP, 'נפל ראשון', 'נפלה ראשונה')}`,
          winner: res.winner,
          entries: res.entries,
        }), 'primary huge block'));
      }

      ctx.on(arena, 'touchstart', onStart, { passive: false });
      ctx.on(arena, 'touchmove', onMove, { passive: false });
      ctx.on(arena, 'touchend', onEnd, { passive: false });
      ctx.on(arena, 'touchcancel', onEnd, { passive: false });
      ctx.on(window, 'resize', () => { measure(); if (phase !== 'run') place(0); });
      place(0);
      placeMsg();
    }

    setup();
  },
};
