// 💣 פצצת זמן — הטלפון עובר ביניכם, טיימר נסתר מתקתק. מי שמחזיק בפיצוץ שותה.
import { h, clear, btn, buzz, HAPTIC } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { sfx } from '../core/sfx.js';
import CATS from '../data/bomb.js';

export const MIN_SEC = 15;
export const MAX_SEC = 45;

export function bombFuse(rand = Math.random) {
  return MIN_SEC + Math.floor(rand() * (MAX_SEC - MIN_SEC + 1));
}

// holder = מי שהחזיק בפיצוץ, passes = כמה העברות היו
export function bombResult(holder, passes) {
  const entries = [{ p: holder, sips: 4, alt: true, reason: 'הפצצה התפוצצה אצלך 💥' }];
  if (passes >= 12) entries.push({ p: holder, shots: 1, reason: `פצצה גדולה: ${passes} העברות 🔥` });
  return { winner: 1 - holder, entries };
}

export default {
  id: 'bomb',
  emoji: '💣',
  title: 'פצצת זמן',
  desc: 'אומרים מילה מהקטגוריה ומעבירים. מי שמחזיק בפיצוץ שותה',
  full: true,
  start(ctx) {
    const root = ctx.root;
    let holder = ctx.starter();
    const cat = ctx.draw('bomb', CATS).t;

    function intro() {
      clear(root);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '💣'),
        h('div', { class: 'small muted' }, 'הקטגוריה'),
        h('div', { class: 'vq' }, cat),
        h('p', null, `אומרים פריט אחד מהקטגוריה בקול, לוחצים "אמרתי" ומעבירים את הטלפון. אסור לחזור על פריט. הטיימר נסתר: בין ${MIN_SEC} ל-${MAX_SEC} שניות.`),
        h('p', { class: 'small muted' }, 'עם צלילים התקתוק נשמע ומאיץ. בלי צלילים הפצצה מהבהבת.'),
        btn(`${name(holder)} ${g(holder, 'מתחיל', 'מתחילה')} — הדליקו את הפתיל 🔥`, run, 'primary huge block')));
    }

    function run() {
      ctx.setFull(true);
      clear(root);
      const fuse = bombFuse() * 1000;
      const t0 = performance.now();
      let passes = 0;
      let over = false;
      const who = h('div', { class: 'bomb-who' });
      const icon = h('div', { class: 'bomb-icon' }, '💣');
      const pass = btn('✅ אמרתי! להעביר', () => {
        if (over) return;
        passes += 1;
        holder = 1 - holder;
        buzz(HAPTIC.tap);
        show();
      }, 'primary huge block bomb-pass');
      const box = h('div', { class: 'bomb stack center' },
        h('div', { class: 'small muted' }, cat),
        icon, who, h('div', { class: 'small muted bomb-count' }), pass);
      root.append(box);
      function show() {
        who.className = `bomb-who who${holder}`;
        who.textContent = `הפצצה אצל ${name(holder)}`;
        box.querySelector('.bomb-count').textContent = `${passes} העברות`;
      }
      show();
      let next = 0;
      function frame(now) {
        if (over) return;
        const left = fuse - (now - t0);
        if (left <= 0) { boom(); return; }
        // מרווח התקתוק מתקצר ככל שהזמן עובר (כולל הזמן הנסתר)
        const frac = (now - t0) / fuse;
        const gap = Math.max(120, 700 - frac * 600);
        if (now >= next) {
          next = now + gap;
          sfx('tick');
          icon.classList.remove('beat');
          void icon.offsetWidth;
          icon.classList.add('beat');
        }
        ctx.raf(frame);
      }
      ctx.raf(frame);

      function boom() {
        over = true;
        pass.disabled = true;
        sfx('bad');
        sfx('shot');
        buzz(HAPTIC.timerEnd);
        icon.textContent = '💥';
        icon.classList.add('boom');
        const res = bombResult(holder, passes);
        ctx.setFull(false);
        clear(root);
        root.append(h('div', { class: 'card stack center' },
          h('div', { class: 'bigword' }, '💥 בום!'),
          h('p', null, `הפצצה התפוצצה אצל `, h('b', { class: `who${holder}` }, name(holder)), ` אחרי ${passes} העברות.`),
          passes >= 12 ? h('div', { class: 'pen-note' }, "פצצה גדולה: יותר מ-12 העברות, צ'ייסר על הדרך") : null),
          btn('לתוצאה 🥃', () => ctx.finish({ title: `פצצת זמן: ${cat}`, winner: res.winner, entries: res.entries }), 'primary huge block'));
      }
    }

    intro();
  },
};
