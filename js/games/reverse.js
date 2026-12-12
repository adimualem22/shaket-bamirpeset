// 🎙️ הקלטה הפוכה — הקלטה אמיתית, היפוך ב-Web Audio API, חיקוי והיפוך חוזר
import { h, clear, btn, buzz, HAPTIC, passPhone, playerSpan, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import PHRASES from '../data/reverse.js';
import { holdSfx } from '../core/sfx.js';

const MAX_REC_SEC = 7;
const VOLUME = 0.35; // ווליום נמוך — מצמידים לאוזן

export function pickMime() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  for (const m of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4']) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch {
      /* ממשיכים לבא בתור */
    }
  }
  return '';
}

export function supportProblem() {
  if (!window.isSecureContext) return 'המיקרופון עובד רק בכתובת מאובטחת (HTTPS). ב-GitHub Pages זה מסתדר לבד — פתחו את האתר בכתובת https.';
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'הדפדפן הזה לא מאפשר הקלטה. נסו ב-Chrome לאנדרואיד.';
  if (typeof MediaRecorder === 'undefined') return 'הדפדפן הזה לא תומך בהקלטת אודיו (MediaRecorder). נסו ב-Chrome לאנדרואיד.';
  if (!(window.AudioContext || window.webkitAudioContext)) return 'הדפדפן הזה לא תומך ב-Web Audio. נסו ב-Chrome לאנדרואיד.';
  return null;
}

// הופך כל ערוץ בנפרד — עובד נכון גם במונו וגם בסטריאו
export function reverseBuffer(actx, buf) {
  const out = actx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const src = buf.getChannelData(c);
    const dst = out.getChannelData(c);
    const n = src.length;
    for (let i = 0; i < n; i++) dst[i] = src[n - 1 - i];
  }
  return out;
}

// חיתוך שקט בקצוות כדי שההשמעה תתחיל מיד
export function trimSilence(actx, buf, threshold = 0.015) {
  const n = buf.length;
  let start = n;
  let end = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) if (Math.abs(d[i]) > threshold) { if (i < start) start = i; break; }
    for (let i = n - 1; i >= 0; i--) if (Math.abs(d[i]) > threshold) { if (i > end) end = i; break; }
  }
  if (start >= end) return buf;
  const pad = Math.floor(buf.sampleRate * 0.08);
  start = Math.max(0, start - pad);
  end = Math.min(n - 1, end + pad);
  const len = end - start + 1;
  const out = actx.createBuffer(buf.numberOfChannels, len, buf.sampleRate);
  for (let c = 0; c < buf.numberOfChannels; c++) out.getChannelData(c).set(buf.getChannelData(c).subarray(start, end + 1));
  return out;
}

export default {
  id: 'reverse',
  emoji: '🎙️',
  title: 'הקלטה הפוכה',
  desc: 'לוחשים משפט, שומעים אותו הפוך ומנסים לחקות',
  start(ctx) {
    holdSfx(true);
    ctx.addCleanup(() => holdSfx(false));
    const A = ctx.starter();
    const B = 1 - A;
    const phrase = ctx.draw('reverse', PHRASES).t;
    let actx = null;
    let stream = null;
    let recorder = null;
    let source = null;
    const bufs = {};

    ctx.addCleanup(() => {
      try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch { /* */ }
      try { if (source) source.stop(); } catch { /* */ }
      if (stream) stream.getTracks().forEach((t) => t.stop());
      if (actx && actx.state !== 'closed') actx.close().catch(() => {});
    });

    const root = ctx.root;

    function errorScreen(msg) {
      clear(root);
      root.append(
        h('div', { class: 'card stack center' },
          h('div', { style: { fontSize: '56px' } }, '🎙️🚫'),
          h('h2', null, 'אין גישה למיקרופון'),
          h('p', null, msg),
          btn('לנסות שוב', () => intro(), 'primary block'),
          btn('לבחור משחק אחר', () => ctx.exit(), 'ghost block')),
      );
    }

    function explainError(err) {
      const n = err && err.name;
      if (n === 'NotAllowedError' || n === 'SecurityError') {
        return 'צריך לאשר גישה למיקרופון: לחצו על סמל המנעול ליד הכתובת ← הרשאות ← מיקרופון ← לאפשר. ואז "לנסות שוב".';
      }
      if (n === 'NotFoundError' || n === 'OverconstrainedError') return 'לא נמצא מיקרופון במכשיר.';
      if (n === 'NotReadableError') return 'אפליקציה אחרת משתמשת במיקרופון כרגע. סגרו אותה ונסו שוב.';
      return 'משהו השתבש בהקלטה. ודאו שהאתר פתוח ב-https ושאישרתם מיקרופון.';
    }

    // נקרא רק מתוך לחיצה של המשתמש
    async function ensureAudio() {
      if (!actx || actx.state === 'closed') {
        const AC = window.AudioContext || window.webkitAudioContext;
        actx = new AC();
      }
      if (actx.state === 'suspended') await actx.resume();
      if (!stream) {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        });
      }
    }

    function decode(blob) {
      return blob.arrayBuffer().then((ab) => new Promise((resolve, reject) => {
        const p = actx.decodeAudioData(ab, resolve, reject);
        if (p && typeof p.then === 'function') p.then(resolve, reject);
      }));
    }

    function play(buf) {
      if (!buf || !actx) return;
      try { if (source) source.stop(); } catch { /* */ }
      if (actx.state === 'suspended') actx.resume();
      const src = actx.createBufferSource();
      src.buffer = buf;
      const gain = actx.createGain();
      gain.gain.value = VOLUME;
      src.connect(gain);
      gain.connect(actx.destination);
      src.start();
      source = src;
      buzz(HAPTIC.tap);
    }

    // מסך הקלטה גנרי
    function recordStep({ who, heading, body, onDone }) {
      clear(root);
      const status = h('div', { class: 'whisper' }, '🤫 לחשו קרוב למיקרופון. בסוף מצמידים את הטלפון לאוזן.');
      const timerSlot = h('div');
      const recBtn = btn('🎙️ התחילו הקלטה', start, 'primary huge block');
      root.append(
        h('div', { class: 'center' }, h('span', { class: 'pill accent' }, `תור `, playerSpan(who))),
        h('h2', { class: 'center' }, heading),
        body,
        status,
        timerSlot,
        recBtn,
      );
      let timer = null;
      let recording = false;
      async function start() {
        if (recording) { stop(); return; }
        recBtn.disabled = true;
        try {
          await ensureAudio();
        } catch (err) {
          errorScreen(explainError(err));
          return;
        }
        if (!ctx.alive) return;
        const mime = pickMime();
        let r;
        try {
          r = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        } catch {
          r = new MediaRecorder(stream);
        }
        const chunks = [];
        r.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
        r.onstop = async () => {
          recording = false;
          const blob = new Blob(chunks, { type: r.mimeType || mime || 'audio/webm' });
          status.textContent = '⏳ הופכים את ההקלטה...';
          try {
            const raw = await decode(blob);
            if (!ctx.alive) return;
            const fwd = trimSilence(actx, raw);
            onDone(fwd, reverseBuffer(actx, fwd));
          } catch {
            if (ctx.alive) errorScreen('לא הצלחנו לפענח את ההקלטה. נסו להקליט שוב, קצת יותר ארוך.');
          }
        };
        recorder = r;
        r.start();
        recording = true;
        buzz(HAPTIC.start);
        recBtn.disabled = false;
        recBtn.textContent = '⏹️ סיום הקלטה';
        recBtn.classList.remove('primary');
        recBtn.classList.add('bad');
        status.replaceChildren(h('span', { class: 'rec-dot' }), ' מקליטים... (עד 7 שניות)');
        timer = makeTimer(ctx, MAX_REC_SEC, { onEnd: () => stop() });
        timerSlot.replaceChildren(timer.el);
        timer.start();
      }
      function stop() {
        if (timer) timer.stop();
        recBtn.disabled = true;
        try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch { /* */ }
      }
    }

    function intro() {
      const problem = supportProblem();
      if (problem) { errorScreen(problem); return; }
      passPhone(root, A, `רק ${name(A)} ${g(A, 'רואה', 'רואה')} את המשפט.`).then(stepRecordOriginal);
    }

    function stepRecordOriginal() {
      recordStep({
        who: A,
        heading: 'לחשו את המשפט הזה למיקרופון:',
        body: h('div', { class: 'card glow phrase' }, phrase),
        onDone: (fwd, rev) => {
          bufs.orig = fwd;
          bufs.origRev = rev;
          stepCheckOriginal();
        },
      });
    }

    function stepCheckOriginal() {
      clear(root);
      root.append(
        h('h2', { class: 'center' }, '✅ הוקלט והתהפך'),
        h('p', { class: 'center muted' }, 'רוצים לשמוע איך זה נשמע הפוך לפני שמעבירים?'),
        btn('🔊 השמע הפוך (בשקט, לאוזן)', () => play(bufs.origRev), 'block'),
        btn('🔁 להקליט מחדש', () => stepRecordOriginal(), 'ghost block'),
        btn(`להעביר ל${name(B)} ▶`, () => passPhone(root, B, 'בלי להציץ במשפט!').then(stepImitate), 'primary huge block'),
      );
    }

    function stepImitate() {
      const listen = btn(`🔊 ${g(B, 'שמע', 'שמעי')} את ההקלטה ההפוכה`, () => play(bufs.origRev), 'gold block');
      recordStep({
        who: B,
        heading: `${g(B, 'הקשב', 'הקשיבי')} לג'יבריש ההפוך — ו${g(B, 'חקה', 'חקי')} אותו בדיוק:`,
        body: h('div', { class: 'stack' }, listen, h('p', { class: 'muted center small' }, 'אפשר לשמוע כמה פעמים שרוצים. ואז מקליטים חיקוי.')),
        onDone: (fwd, rev) => {
          bufs.imit = fwd;
          bufs.imitRev = rev;
          stepCompare();
        },
      });
    }

    function stepCompare() {
      clear(root);
      const reveal = h('div', { class: 'card glow phrase', style: { display: 'none' } }, phrase);
      root.append(
        h('h2', { class: 'center' }, '🎧 רגע האמת'),
        h('p', { class: 'center muted' }, 'החיקוי הפוך שוב — עכשיו הוא אמור להישמע כמו המשפט המקורי.'),
        btn('🔊 החיקוי, הפוך בחזרה', () => play(bufs.imitRev), 'gold block'),
        btn('🔊 ההקלטה המקורית', () => play(bufs.orig), 'block'),
        btn('👀 לחשוף את המשפט', (e) => { reveal.style.display = ''; e.currentTarget.remove(); }, 'ghost block'),
        reveal,
        h('h3', { class: 'center' }, 'איך יצא?'),
        btn(`🎯 ${name(B)} ${g(B, 'פגע', 'פגעה')} בול!`, () => judge('bull'), 'good huge block'),
        btn('🤪 יצא הזוי / לא קרוב', () => judge('far'), 'bad huge block'),
        btn('😂 כל כך גרוע ששנינו צחקנו', () => judge('laugh'), 'huge block'),
      );
    }

    function judge(kind) {
      const title = `"${phrase}"`;
      if (kind === 'bull') {
        ctx.finish({ title, winner: B, entries: [{ p: A, shots: 1, reason: `${name(B)} ${g(B, 'פגע', 'פגעה')} בול — ${name(A)} ${g(A, 'מוריד', 'מורידה')} צ'ייסר` }] });
      } else if (kind === 'far') {
        ctx.finish({ title, winner: A, entries: [{ p: B, sips: 4, alt: true, reason: 'חיקוי הזוי' }] });
      } else {
        ctx.finish({ title, winner: null, entries: [0, 1].map((p) => ({ p, sips: 3, reason: 'צחקתם — שניכם שותים' })) });
      }
    }

    // מסך פתיחה — יוצר AudioContext רק בלחיצה
    clear(root);
    root.append(
      h('div', { class: 'card stack' },
        h('h2', null, '🎙️ איך משחקים'),
        h('p', null, h('b', null, name(A)), ' ', g(A, 'מקבל', 'מקבלת'), ' משפט ולוחש', g(A, '', 'ת'), ' אותו למיקרופון. האפליקציה הופכת אותו.'),
        h('p', null, h('b', null, name(B)), ' ', g(B, 'שומע', 'שומעת'), ' את הג׳יבריש ההפוך, ', g(B, 'מחקה', 'מחקה'), ' אותו בהקלטה — ואז הופכים שוב ומשווים למקור.'),
        h('p', { class: 'whisper' }, '🤫 ווליום נמוך — מצמידים את הטלפון לאוזן. שקט במרפסת.'),
        h('ul', { class: 'small muted' },
          h('li', null, "פגיעה בול → המקליט/ה הראשון/ה מוריד/ה צ'ייסר"),
          h('li', null, "לא קרוב → המחקה שותה 4 שלוקים (או צ'ייסר)"),
          h('li', null, 'צחקתם → שניכם 3 שלוקים'))),
      btn('🎙️ יאללה, מתחילים', () => intro(), 'primary huge block'),
    );
  },
};
