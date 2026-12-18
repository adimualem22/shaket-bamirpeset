// 🎈 בלון — מנפחים בתורות (נושפים למיקרופון או מחזיקים כפתור). הבלון מתפוצץ בגודל סודי. מי שמפוצץ, שותה.
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { tone } from '../core/sfx.js';

export const POP_MIN = 0.45; // נקודת הפיצוץ הסודית, חלק מהגודל המקסימלי
export const POP_MAX = 0.98;
export const MIN_TURN = 0.04; // כמה לפחות צריך לנפח בכל תור

export function popPoint(rand = Math.random) {
  return POP_MIN + rand() * (POP_MAX - POP_MIN);
}

// מי שפוצץ שותה, וככל שהבלון היה קטן יותר כשהתפוצץ, מזל רע יותר: פחות שלוקים
export function balloonResult(loser, size) {
  const sips = size >= 0.8 ? 5 : size >= 0.6 ? 4 : 3;
  return { winner: 1 - loser, entries: [{ p: loser, sips, reason: `הבלון התפוצץ אצלך ב-${Math.round(size * 100)}%`, alt: true }] };
}

// עוצמת קול מנורמלת מתוך נתוני גל (0..1)
export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    s += v * v;
  }
  return Math.sqrt(s / (buf.length || 1));
}

export default {
  id: 'balloon',
  emoji: '🎈',
  title: 'בלון',
  desc: 'מנפחים בלון בתורות, בנשיפה למיקרופון או בלחיצה. מי שמפוצץ אותו שותה',
  start(ctx) {
    const root = ctx.root;
    let turn = ctx.starter();
    const pop = popPoint();
    let size = 0.12;
    let mic = null; // { ac, an, buf, stream }

    ctx.addCleanup(() => {
      if (mic) {
        mic.stream.getTracks().forEach((t) => t.stop());
        try { mic.ac.close(); } catch (e) { /* כבר סגור */ }
      }
    });

    async function startMic() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } });
        const AC = window.AudioContext || window.webkitAudioContext;
        const ac = new AC();
        const an = ac.createAnalyser();
        an.fftSize = 512;
        ac.createMediaStreamSource(stream).connect(an);
        mic = { ac, an, buf: new Uint8Array(an.fftSize), stream };
      } catch (e) {
        mic = null;
      }
    }

    function intro() {
      clear(root);
      const canMic = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
      root.append(h('div', { class: 'card stack center' },
        h('div', { class: 'bigword' }, '🎈'),
        h('p', null, 'מנפחים בלון אחד בתורות. בכל תור חייבים לנפח קצת, ואפשר להמשיך כמה שרוצים. בגודל סודי הוא מתפוצץ, ומי שפוצץ שותה.'),
        h('p', { class: 'small muted' }, 'נושפים בעדינות למיקרופון, או מחזיקים את הכפתור. שקט, בלי צעקות.'),
        canMic ? btn('עם נשיפה למיקרופון 🌬️', async () => { await startMic(); play(); }, 'primary huge block') : null,
        btn('רק בלחיצה 👆', play, canMic ? 'block' : 'primary huge block')));
    }

    async function play() {
      await passPhone(root, turn, `התור של ${name(turn)} לנפח.`);
      if (!ctx.alive) return;
      clear(root);
      const startSize = size;
      const ball = h('div', { style: { width: '60vw', height: '60vw', maxWidth: '320px', maxHeight: '320px', margin: '0 auto', display: 'grid', placeItems: 'center', fontSize: '40px', transition: 'transform 60ms linear' } }, '🎈');
      const meter = h('div', { class: 'small muted center' });
      let holding = false;
      let done = false;
      const pump = h('button', { type: 'button', class: 'btn primary huge block', style: { touchAction: 'none' } }, 'מחזיקים לנפח 👆');
      ctx.on(pump, 'pointerdown', (e) => { e.preventDefault(); holding = true; });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => ctx.on(pump, t, () => { holding = false; }));
      const stop = btn('מספיק, תור הבא ✋', () => {
        if (size - startSize < MIN_TURN) { meter.textContent = 'צריך לנפח עוד קצת לפני שמעבירים'; buzz(30); return; }
        done = true;
        turn = 1 - turn;
        play();
      }, 'block');
      root.append(h('div', { class: 'stack center' },
        h('h2', null, `${name(turn)} ${g(turn, 'מנפח', 'מנפחת')}`), ball, meter, pump, stop,
        mic ? h('p', { class: 'small muted' }, 'אפשר גם לנשוף למיקרופון') : null));
      let last = performance.now();
      let lastTick = 0;
      function frame(now) {
        if (done) return;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        let rate = holding ? 0.09 : 0;
        if (mic) {
          mic.an.getByteTimeDomainData(mic.buf);
          const lv = rms(mic.buf);
          if (lv > 0.06) rate = Math.max(rate, Math.min(0.14, lv * 0.9));
        }
        size = Math.min(1, size + rate * dt);
        const scale = 1 + size * 4;
        ball.style.transform = `scale(${scale})`;
        meter.textContent = `נופח בתור הזה: ${Math.round((size - startSize) * 100)}%`;
        if (rate > 0 && now - lastTick > 180) { lastTick = now; buzz(6); }
        if (size >= pop) return burst();
        ctx.raf(frame);
      }
      function burst() {
        done = true;
        ctx.offAll(pump);
        ball.textContent = '💥';
        ball.style.transform = 'scale(5)';
        buzz(HAPTIC.timerEnd);
        tone(120, 0.25, 'square', 0.12);
        const res = balloonResult(turn, size);
        ctx.timeout(() => {
          clear(root);
          root.append(h('div', { class: 'card stack center' },
            h('div', { class: 'bigword' }, '💥'),
            h('p', null, `בום! הבלון התפוצץ אצל ${name(turn)} ב-${Math.round(size * 100)}%.`)),
            btn('לתוצאה 🥃', () => ctx.finish({ title: 'בלון', winner: res.winner, entries: res.entries }), 'primary huge block'));
        }, 900);
      }
      ctx.raf(frame);
    }

    intro();
  },
};
