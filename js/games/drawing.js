// 🎨 ציור שנעלם — דיו נעלם (כל קו דוהה תוך 3 שניות) או ציור עיוור
import { h, clear, btn, buzz, HAPTIC, makeTimer, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import WORDS from '../data/drawing.js';

const ROUND_SEC = 30;
const FADE_MS = 3000;

export function drawingResult(drawer, guesser, guessedAt) {
  if (guessedAt == null) {
    return {
      winner: null,
      entries: [
        { p: 0, sips: 3, reason: 'לא ניחשתם בזמן' },
        { p: 1, sips: 3, reason: 'לא ניחשתם בזמן' },
        { p: drawer, shots: 1, reason: "הצייר/ת מוריד/ה צ'ייסר" },
      ],
    };
  }
  if (guessedAt < 10) {
    return { winner: guesser, entries: [{ p: drawer, sips: 4, alt: true, reason: `ניחוש בזק (${guessedAt.toFixed(1)} שנ׳) — ${name(guesser)} ${g(guesser, 'מחלק', 'מחלקת')} לך` }] };
  }
  return { winner: null, entries: [0, 1].map((p) => ({ p, sips: 2, reason: `ניחשתם על הקשקש (${guessedAt.toFixed(1)} שנ׳)` })) };
}

export default {
  id: 'drawing',
  emoji: '🎨',
  title: 'ציור שנעלם',
  desc: 'פיקשנרי שיכור: הדיו נעלם או שמציירים בעיוורון',
  start(ctx) {
    const root = ctx.root;
    const drawer = ctx.starter();
    const guesser = 1 - drawer;
    const mem = ctx.mem;
    if (!mem.mode) mem.mode = 'fade';

    function setup() {
      clear(root);
      const modeCard = (id, em, tt, ds) => h('button', { type: 'button', class: `gcard ${mem.mode === id ? 'card glow' : ''}`, onclick: () => { mem.mode = id; ctx.saveMem(); buzz(HAPTIC.tap); setup(); } },
        h('div', { class: 'em' }, em), h('div', { class: 'tt' }, tt), h('div', { class: 'ds' }, ds));
      root.append(
        h('div', { class: 'grid' },
          modeCard('fade', '👻', 'דיו נעלם', 'כל קו דוהה ונעלם תוך 3 שניות'),
          modeCard('blind', '🙈', 'ציור עיוור', 'לא רואים כלום עד הסוף או עד "חשוף"')),
        h('div', { class: 'card small' },
          h('p', null, `${name(drawer)} ${g(drawer, 'מצייר', 'מציירת')}, ${name(guesser)} ${g(guesser, 'מנחש', 'מנחשת')}. ${ROUND_SEC} שניות.`),
          h('ul', { class: 'muted' },
            h('li', null, "לא ניחשתם בזמן → שניכם 3 שלוקים + הצייר/ת מוריד/ה צ'ייסר"),
            h('li', null, `ניחוש מתחת ל-10 שניות → ${name(guesser)} ${g(guesser, 'מחלק', 'מחלקת')} 4 שלוקים לצייר/ת`))),
        btn('🎨 מתחילים', () => passPhone(root, drawer, `${name(guesser)} — עיניים למטה!`).then(showWord), 'primary huge block'),
      );
    }

    function showWord() {
      // שתי מילים לבחירה, כדי שאף פעם לא נתקעים עם משהו שלא יודעים לצייר
      const two = ctx.drawMany('drawing', WORDS, 2).map((x) => x.w);
      clear(root);
      root.append(
        h('p', { class: 'center muted' }, `רק ${name(drawer)} ${g(drawer, 'מסתכל', 'מסתכלת')}. ${g(drawer, 'בחר', 'בחרי')} מה לצייר, והשעון מתחיל:`),
        ...two.map((w) => btn(w, () => draw(w), 'primary huge block')),
      );
    }

    function draw(word) {
      clear(root);
      const blind = mem.mode === 'blind';
      const canvas = h('canvas');
      const wrap = h('div', { class: `canvas-wrap ${blind ? 'blind' : ''}` }, canvas, blind ? h('div', { class: 'blind-cover' }, '🙈 מציירים בעיוורון...') : null);
      let guessedAt = null;
      let over = false;
      const timer = makeTimer(ctx, ROUND_SEC, { onEnd: () => end(null) });
      const guessBtn = btn('✅ ניחשו!', () => end(timer.elapsed()), 'good huge');
      const revealBtn = blind ? btn('👀 חשוף', () => reveal(), 'sm') : null;
      root.append(timer.el, h('div', { class: 'center small muted' }, `${name(drawer)} ${g(drawer, 'מצייר', 'מציירת')} · ${name(guesser)} ${g(guesser, 'מנחש', 'מנחשת')} בקול רם... בלחישה 🤫`), wrap, h('div', { class: 'row' }, guessBtn, revealBtn));

      const c2d = canvas.getContext('2d');
      let W = 0;
      let H = 0;
      let dpr = 1;
      function resize() {
        const r = wrap.getBoundingClientRect();
        dpr = Math.min(window.devicePixelRatio || 1, 3);
        W = Math.max(1, r.width);
        H = Math.max(1, r.height);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        if (c2d) c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      resize();
      ctx.on(window, 'resize', resize);

      const strokes = [];
      const active = new Map();
      const pos = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() };
      };
      ctx.on(canvas, 'pointerdown', (e) => {
        if (over) return;
        e.preventDefault();
        try { canvas.setPointerCapture(e.pointerId); } catch { /* */ }
        const s = { pts: [pos(e)] };
        strokes.push(s);
        active.set(e.pointerId, s);
      });
      ctx.on(canvas, 'pointermove', (e) => {
        const s = active.get(e.pointerId);
        if (!s || over) return;
        e.preventDefault();
        s.pts.push(pos(e));
      });
      const up = (e) => { active.delete(e.pointerId); };
      ctx.on(canvas, 'pointerup', up);
      ctx.on(canvas, 'pointercancel', up);
      ctx.on(canvas, 'touchstart', (e) => e.preventDefault(), { passive: false });
      ctx.on(canvas, 'touchmove', (e) => e.preventDefault(), { passive: false });

      function render() {
        if (!c2d) return;
        const now = performance.now();
        c2d.clearRect(0, 0, W, H);
        c2d.lineCap = 'round';
        c2d.lineJoin = 'round';
        c2d.lineWidth = 6;
        const accent = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#ff4fd8';
        for (const s of strokes) {
          for (let i = 1; i < s.pts.length; i++) {
            const a = s.pts[i - 1];
            const b = s.pts[i];
            let alpha = 1;
            if (!blind && !over) {
              alpha = 1 - (now - b.t) / FADE_MS;
              if (alpha <= 0) continue;
            }
            c2d.globalAlpha = Math.max(0, Math.min(1, alpha));
            c2d.strokeStyle = accent;
            c2d.beginPath();
            c2d.moveTo(a.x, a.y);
            c2d.lineTo(b.x, b.y);
            c2d.stroke();
          }
        }
        c2d.globalAlpha = 1;
      }
      function loop() {
        render();
        if (!over) ctx.raf(loop);
      }
      ctx.raf(loop);

      function reveal() {
        wrap.classList.remove('blind');
        const cover = wrap.querySelector('.blind-cover');
        if (cover) cover.remove();
        if (revealBtn) revealBtn.disabled = true;
      }

      function end(at) {
        if (over) return;
        over = true;
        guessedAt = at;
        timer.stop();
        active.clear();
        reveal();
        render();
        buzz(at == null ? HAPTIC.bad : HAPTIC.ok);
        guessBtn.disabled = true;
        const res = drawingResult(drawer, guesser, guessedAt);
        root.append(
          h('div', { class: 'card center' }, h('div', { class: 'small muted' }, 'המילה הייתה:'), h('div', { class: 'bigword' }, word)),
          btn('לתוצאה 🥃', () => ctx.finish({ title: guessedAt == null ? `"${word}" — לא ניחשתם` : `"${word}" — ניחשתם ב-${guessedAt.toFixed(1)} שנ׳`, winner: res.winner, entries: res.entries }), 'primary huge block'),
        );
      }

      timer.start();
    }

    setup();
  },
};
