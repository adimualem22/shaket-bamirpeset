// 🎯 רולטת צ'ייסרים: מגש מסתובב עם שש כוסות, אחת מהן טעונה. לשתות או לשלם ולהעביר
import { h, clear, buzz, HAPTIC, btn } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { intro, scoreLine, wait } from './kit.js';

export const GLASSES = 6;
export const odds = (gone) => Math.round(100 / (GLASSES - gone));

export default {
  id: 'roulette',
  emoji: '🥃',
  title: "רולטת צ'ייסרים",
  desc: "שש כוסות על מגש, אחת טעונה. בכל תור מרימים כוס, או משלמים שלוק ומעבירים",
  start(ctx) {
    const root = ctx.root;
    const pts = [0, 0];
    let first = ctx.starter();

    async function round() {
      const loaded = Math.floor(Math.random() * GLASSES);
      ctx.dbg = { loaded };
      let i = 0; // הכוס הבאה
      let pot = 2;
      let turn = first;
      let passed = false; // אם העבירו אליך, אי אפשר להחזיר
      const debt = [0, 0];
      clear(root);
      const glasses = Array.from({ length: GLASSES }, (_, k) => h('div', { class: 'shot', style: { transform: `rotate(${k * 60}deg) translateY(-104px) rotate(${-k * 60}deg)` } }, h('span', null, '🥃')));
      const tray = h('div', { class: 'tray' }, glasses);
      const who = h('h2', { class: 'center' });
      const mid = h('div', { class: 'tray-mid' });
      const msg = h('p', { class: 'center muted' });
      const up = btn('🥃 מרימים את הכוס', () => lift(), 'primary huge block');
      const pay = btn('', () => pass(), 'gold block');
      root.append(scoreLine(pts), who, h('div', { class: 'tray-wrap' }, h('div', { class: 'tray-arrow' }, '▼'), tray, mid), msg, up, pay);
      const lock = (v) => { up.disabled = v; pay.disabled = v || passed; };
      const spin = (deg, ms) => { tray.style.transition = `transform ${ms}ms cubic-bezier(.15,.8,.2,1)`; tray.style.transform = `rotate(${deg}deg)`; tray.style.setProperty('--r', `${-deg}deg`); };
      let rot = 0;
      const paint = () => {
        clear(who); who.append(h('span', { class: `who${turn}` }, name(turn)), g(turn, ', תורך', ', תורך'));
        clear(mid); mid.append(h('b', null, String(pot)), h('small', null, 'שלוקים בקופה'));
        msg.textContent = i === GLASSES - 1 ? 'נשארה כוס אחת. היא הטעונה.' : `סיכוי של ${odds(i)}% שהכוס הזו טעונה`;
        pay.textContent = passed ? 'העבירו אליך, אין ברירה' : '💸 משלמים שלוק ומעבירים';
        lock(false);
      };
      paint(); lock(true); msg.textContent = 'מסובבים את המגש...';
      buzz([15, 90, 15, 110, 15, 140, 15, 190, 15, 260, 15]);
      await wait(ctx, 60); rot = -1440; spin(rot, 1900); await wait(ctx, 2000);
      paint();

      function pass() {
        debt[turn] += 1; pot += 1; passed = true; turn = 1 - turn; buzz(HAPTIC.tap); paint();
      }
      async function lift() {
        lock(true);
        const p = turn; const el = glasses[i];
        el.classList.add('up'); msg.textContent = '...'; buzz([20, 170, 20, 170, 20, 170, 20]);
        await wait(ctx, 1150);
        el.classList.remove('up');
        if (i !== loaded) {
          el.classList.add('empty'); buzz(HAPTIC.ok); msg.textContent = 'נקייה!';
          i += 1; pot += 1; passed = false; turn = 1 - turn;
          await wait(ctx, 500); rot -= 60; spin(rot, 600); await wait(ctx, 620); paint();
          return;
        }
        el.classList.add('boom'); buzz(HAPTIC.timerEnd); msg.textContent = '🔥 טעונה!';
        await wait(ctx, 1300);
        const w = 1 - p; pts[w] += 1;
        const entries = [{ p, sips: pot, alt: true, reason: 'הכוס הטעונה: כל הקופה' }];
        [0, 1].forEach((q) => { if (debt[q]) entries.push({ p: q, sips: debt[q], raw: true, reason: `שילמת ${debt[q]} על העברות` }); });
        await ctx.drink({ title: `🔥 ${name(p)} ${g(p, 'הרים', 'הרימה')} את הטעונה`, winner: w, entries });
        if (!ctx.alive) return;
        first = p;
        if (pts[w] === 2) ctx.finish({ title: `רולטת צ'ייסרים · ${name(0)} ${pts[0]} · ${name(1)} ${pts[1]}`, winner: w, entries: [{ p, shots: 1, reason: "הפסד במשחק: צ'ייסר" }] }); else round();
      }
    }

    intro(ctx, '🥃', ['שש כוסות על מגש מסתובב, ורק אחת טעונה. בתורך: מרימים את הכוס, או משלמים שלוק ומעבירים אותה לשני.', 'כל כוס נקייה מגדילה את הקופה. מי שמרים את הטעונה שותה את כולה.'], "העבירו אליך? אי אפשר להחזיר. ראשון לשני ניצחונות, והמפסיד מוריד צ'ייסר.", 'לסובב 🥃', round);
  },
};
