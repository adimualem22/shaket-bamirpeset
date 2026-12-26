// 🎣 הדייג: מחכים לרטט הארוך של דג אמיתי, ומתעלמים מנגיסות קצרות
import { h, clear, buzz, HAPTIC, passPhone, btn } from '../core/ui.js';
import { name } from '../core/gender.js';
import { intro, wait, canvasLoop, endBy } from './kit.js';

export const CASTS = 5;
const WINDOW = 1000;
export const REAL = [260, 60, 260];
export const NIBBLE = 28;
// לכל הטלה: מתי נגיסות סרק ומתי הדג האמיתי (באלפיות שנייה). הדג תמיד אחרון.
export function plan(rnd = Math.random) { const n = Math.floor(rnd() * 4); let t = 900 + rnd() * 1300; const fake = []; for (let i = 0; i < n; i++) { fake.push(Math.round(t)); t += 800 + rnd() * 1500; } return { fake, real: Math.round(t + rnd() * 900) }; }
export const kilos = (ms) => Math.round((9 - Math.min(1, ms / WINDOW) * 7.5) * 10) / 10; // מהיר יותר = דג גדול יותר
const FISH = ['🐟', '🐠', '🐡', '🦑', '🐙', '🦈'];

export default {
  id: 'fishing',
  emoji: '🎣',
  title: 'הדייג',
  desc: 'מחכים לרטט הארוך של דג אמיתי. מושכים על נגיסה קצרה? הדג ברח ושותים',
  start(ctx) {
    const root = ctx.root; const first = ctx.starter(); const kg = [0, 0]; const bad = [0, 0];
    async function turn(i) {
      if (i === 2) { end(); return; }
      const p = i ? 1 - first : first; await passPhone(root, p, 'הטלפון ביד אחת, האצבע של היד השנייה מוכנה למשוך.'); if (!ctx.alive) return;
      clear(root); let n = 0; let P = null; let t0 = 0; let st = 'idle'; let fi = 0; let dip = 0; let ring = 0; let caught = null; const bag = [];
      const say = h('h2', { class: 'center' }, ''); const list = h('div', { class: 'fish-bag' }, '🧺'); const wrap = h('div', { class: 'canvas-wrap pond' }); const pull = h('button', { type: 'button', class: 'btn primary huge block' }, 'למשוך! 🎣'); root.append(h('div', { class: 'kit-score' }, h('span', { class: `who${p}` }, name(p)), h('span', null, `הטלה 1 מתוך ${CASTS}`)), say, wrap, list, pull); const cnt = root.querySelector('.kit-score').lastChild;
      ctx.dbg = { get st() { return st; }, get P() { return P; }, p };
      const cast = () => { n += 1; cnt.textContent = `הטלה ${Math.min(n, CASTS)} מתוך ${CASTS}`; P = plan(); fi = 0; t0 = performance.now(); st = 'wait'; caught = null; say.textContent = 'מחכים...'; pull.disabled = false; };
      const loop = canvasLoop(ctx, wrap, (c, W, H, t) => {
        const el = performance.now() - t0;
        if (st === 'wait' && fi < P.fake.length && el >= P.fake[fi]) { fi += 1; dip = 0.3; ring = 1; buzz(NIBBLE); }
        if (st === 'wait' && el >= P.real) { st = 'bite'; dip = 1; ring = 1; buzz(REAL); }
        if (st === 'bite' && el > P.real + WINDOW) miss('late');
        if (st !== 'bite') dip = Math.max(0, dip - 0.03); ring = Math.max(0, ring - 0.018); paint(c, W, H, t, dip, ring, caught, st);
      });
      const next = async () => { await wait(ctx, 1150); if (!ctx.alive) return; if (n >= CASTS) { loop.stop(); between2(); } else cast(); };
      const miss = (why) => { st = 'done'; pull.disabled = true; bad[p] += 1; bag.push('💨'); list.textContent = `🧺 ${bag.join(' ')}`; say.textContent = why === 'late' ? 'איטי מדי, הדג ברח' : 'זו הייתה סתם נגיסה!'; buzz(HAPTIC.bad); next(); };
      ctx.on(pull, 'pointerdown', (e) => { e.preventDefault(); if (st === 'wait') { miss('early'); return; } if (st !== 'bite') return; st = 'done'; pull.disabled = true; const w = kilos(performance.now() - t0 - P.real); kg[p] = Math.round((kg[p] + w) * 10) / 10; const f = FISH[Math.min(FISH.length - 1, Math.floor(w / 1.6))]; caught = { f, w, t: performance.now() }; bag.push(f); list.textContent = `🧺 ${bag.join(' ')}`; say.textContent = `${f} ${w} ק״ג!`; buzz(HAPTIC.ok); next(); });
      const between2 = () => { clear(root); root.append(h('div', { class: 'card stack center' }, h('div', { class: 'bigword' }, `${kg[p]} ק״ג`), h('div', { style: { fontSize: '30px' } }, bag.join(' ')), h('p', null, bad[p] ? `${bad[p] === 1 ? 'דג אחד ברח' : `${bad[p]} דגים ברחו`}` : 'אף דג לא ברח! 👏')), btn(i ? 'לתוצאה 🎣' : 'מעבירים את החכה 🎣', () => turn(i + 1), 'primary huge block')); };
      say.textContent = 'זורקים חכה...'; await wait(ctx, 700); if (ctx.alive) cast();
    }
    function end() { endBy(ctx, 'הדייג, בק״ג', kg, 2, [0, 1].filter((p) => bad[p]).map((p) => ({ p, sips: bad[p], raw: true, alt: true, reason: `דגים שברחו: ${bad[p]}` }))); }
    intro(ctx, '🎣', ['רטט קצר ומצוף שרק רועד: סתם נגיסה, לא נוגעים.', 'רטט ארוך וחזק והמצוף צולל: דג אמיתי. מושכים מיד! ככל שמהר יותר, הדג גדול יותר.'], `${CASTS} הטלות לכל אחד. כל דג שברח הוא שלוק, ומי שדג פחות קילוגרמים שותה עוד.`, 'זורקים חכה 🎣', () => turn(0));
  },
};

function paint(c, W, H, t, dip, ring, caught, st) {
  const y0 = H * 0.46; const sky = c.createLinearGradient(0, 0, 0, y0); sky.addColorStop(0, '#120c38'); sky.addColorStop(1, '#3a2a78'); c.fillStyle = sky; c.fillRect(0, 0, W, y0);
  c.fillStyle = '#ffefb8'; c.beginPath(); c.arc(W * 0.8, H * 0.15, 20, 0, 7); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 24; i++) { c.globalAlpha = 0.3 + 0.4 * Math.abs(Math.sin(t + i)); c.fillRect((i * 97) % W, (i * 53) % (y0 * 0.8), 2, 2); } c.globalAlpha = 1;
  const wg = c.createLinearGradient(0, y0, 0, H); wg.addColorStop(0, '#1f6f9c'); wg.addColorStop(1, '#0a2545'); c.fillStyle = wg; c.beginPath(); c.moveTo(0, H); c.lineTo(0, y0); for (let x = 0; x <= W; x += 12) c.lineTo(x, y0 + Math.sin(x * 0.03 + t * 1.6) * 3); c.lineTo(W, H); c.fill();
  c.strokeStyle = 'rgba(255,239,184,.25)'; c.lineWidth = 3; for (let i = 0; i < 6; i++) { const y = y0 + 14 + i * 16; c.beginPath(); c.moveTo(W * 0.8 - 22 + Math.sin(t * 2 + i) * 8, y); c.lineTo(W * 0.8 + 22 + Math.sin(t * 2 + i) * 8, y); c.stroke(); }
  c.fillStyle = 'rgba(8,20,45,.5)'; for (let i = 0; i < 3; i++) { const x = ((t * (14 + i * 7) + i * 140) % (W + 80)) - 40; const y = y0 + 60 + i * 34; c.beginPath(); c.ellipse(x, y, 20, 8, 0, 0, 7); c.moveTo(x - 18, y); c.lineTo(x - 32, y - 8); c.lineTo(x - 32, y + 8); c.fill(); }
  const x = W * 0.42; const jit = dip > 0 ? Math.sin(t * 50) * 3 * dip : 0; const y = y0 + 26 + Math.sin(t * 2) * 2.5 + dip * 34;
  if (ring > 0) { c.strokeStyle = `rgba(255,255,255,${ring * 0.7})`; c.lineWidth = 2; [1, 1.7].forEach((k) => { c.beginPath(); c.ellipse(x, y0 + 32, (1 - ring) * 60 * k + 12, (1 - ring) * 18 * k + 4, 0, 0, 7); c.stroke(); }); }
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(W * 0.02, H * 0.05); c.quadraticCurveTo(W * 0.3, H * (st === 'bite' ? 0.1 : 0.34), x + jit, y - 16); c.stroke(); c.strokeStyle = '#c98a4a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, H * 0.2); c.lineTo(W * 0.02, H * 0.05); c.stroke();
  c.save(); c.translate(x + jit, y); c.rotate(jit * 0.05); c.globalAlpha = 1 - Math.max(0, dip - 0.5) * 1.3; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 14, 0, 7); c.fill(); c.fillStyle = '#ff4f6e'; c.beginPath(); c.arc(0, 0, 14, Math.PI, 0); c.fill(); c.fillStyle = '#ff4f6e'; c.fillRect(-2, -24, 4, 12); c.restore();
  if (st === 'bite') { c.font = '900 40px system-ui'; c.textAlign = 'center'; c.fillStyle = '#ffd46b'; c.fillText('!', x, y0 - 22 + Math.sin(t * 30) * 3); }
  if (caught) { const a = Math.min(1, (performance.now() - caught.t) / 600); c.font = `${40 + caught.w * 6}px "Noto Color Emoji",system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(caught.f, x, y0 + 30 - Math.sin(a * Math.PI * 0.6) * H * 0.3); c.textBaseline = 'alphabetic'; }
}
