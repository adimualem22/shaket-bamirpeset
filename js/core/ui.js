// עזרי ממשק: יצירת אלמנטים, רטט, חלונות, טיימר שקט, העברת טלפון
import { state } from './store.js';
import { name, g } from './gender.js';
import { sfx } from './sfx.js';

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k === 'dataset') Object.assign(el.dataset, v);
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'text') el.textContent = v;
      else if (k === 'value') el.value = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// append שמדלג על null/false (Element.append היה כותב "null" כטקסט על המסך)
export function put(el, ...kids) {
  el.append(...kids.filter((k) => k != null && k !== false));
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// רטט אנדרואיד + צליל (כל אחד אפשר להשתיק בהגדרות)
export const HAPTIC = {
  tap: 10,
  ok: [18, 40, 18],
  bad: [60, 40, 60],
  timerEnd: [90, 60, 90, 60, 140],
  shot: [40, 40, 160],
  start: 30,
};
function soundFor(pattern) {
  for (const k of Object.keys(HAPTIC)) if (HAPTIC[k] === pattern) return k;
  return pattern === 8 ? 'tick' : 'tap';
}
export function buzz(pattern = 12) {
  sfx(soundFor(pattern));
  if (!state.vibrate) return;
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* לא נתמך */
  }
}

export function playerSpan(i) {
  return h('span', { class: `who${i}` }, name(i));
}

export function btn(label, onClick, cls = '') {
  return h('button', { class: `btn ${cls}`, type: 'button', onclick: onClick }, label);
}

// חלון קופץ
export function overlay(content, { cls = '', dismiss = false } = {}) {
  const card = h('div', { class: 'overlay-card', role: 'dialog' }, content);
  const ov = h('div', { class: `overlay ${cls}` }, card);
  let closed = false;
  const api = {
    dismiss,
    el: ov,
    card,
    close() {
      if (closed) return;
      closed = true;
      ov.classList.remove('show');
      ov.classList.add('closing');
      setTimeout(() => ov.remove(), 220);
      if (api.onclose) api.onclose();
    },
    onclose: null,
  };
  if (dismiss) {
    ov.addEventListener('click', (e) => {
      if (e.target === ov) api.close();
    });
  }
  ov.api = api;
  document.body.append(ov);
  requestAnimationFrame(() => ov.classList.add('show'));
  return api;
}

export function sheet(content) {
  return overlay(content, { cls: 'sheet', dismiss: true });
}

export function confirmBox(text, yes = 'כן', no = 'ביטול') {
  return new Promise((resolve) => {
    let answered = false;
    const o = overlay([
      h('h2', { class: 'center' }, text),
      h('div', { class: 'row' },
        btn(yes, () => { answered = true; o.close(); resolve(true); }, 'primary'),
        btn(no, () => { answered = true; o.close(); resolve(false); }, 'ghost')),
    ], { dismiss: true });
    o.onclose = () => { if (!answered) resolve(null); }; // null = נסגר בלי לענות
  });
}

let toastTimer = null;
export function toast(text, ms = 2200) {
  let t = document.querySelector('.toast');
  if (!t) {
    t = h('div', { class: 'toast', role: 'status' });
    document.body.append(t);
  }
  t.textContent = text;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

// טיימר שקט: פס מתכווץ + פולס אדום ב-5 שניות האחרונות + רטט בסוף. בלי שום צליל.
export function makeTimer(ctx, seconds, { onEnd, onTick } = {}) {
  const fill = h('div', { class: 'tbar-fill' });
  const num = h('span', { class: 'tbar-num' }, String(seconds));
  const el = h('div', { class: 'tbar' }, fill, num);
  let t0 = null;
  let stopped = false;
  let ended = false;
  let lastWhole = seconds;
  function frame() {
    if (stopped || !ctx.alive) return;
    const elapsed = (performance.now() - t0) / 1000;
    const left = Math.max(0, seconds - elapsed);
    fill.style.transform = `scaleX(${left / seconds})`;
    const whole = Math.ceil(left);
    if (whole !== lastWhole) {
      lastWhole = whole;
      num.textContent = String(whole);
      if (whole <= 3 && whole > 0) buzz(8);
    }
    el.classList.toggle('urgent', left <= 5);
    if (onTick) onTick(elapsed, left);
    if (left <= 0) {
      ended = true;
      stopped = true;
      buzz(HAPTIC.timerEnd);
      if (onEnd) onEnd();
      return;
    }
    ctx.raf(frame);
  }
  return {
    el,
    start() {
      t0 = performance.now();
      stopped = false;
      ctx.raf(frame);
      return this;
    },
    stop() {
      stopped = true;
      return t0 ? (performance.now() - t0) / 1000 : 0;
    },
    elapsed() {
      return t0 ? (performance.now() - t0) / 1000 : 0;
    },
    get ended() {
      return ended;
    },
  };
}

// מסך ביניים: "העבירו את הטלפון ל-X" — מונע הצצה
export function passPhone(root, p, text = '') {
  return new Promise((resolve) => {
    clear(root);
    root.append(
      h('div', { class: 'pass' },
        h('div', { class: 'em' }, '📱'),
        h('h2', null, 'העבירו את הטלפון ל', playerSpan(p)),
        text ? h('p', { class: 'muted' }, text) : null,
        btn(`אני ${name(p)}, ${g(p, 'מוכן', 'מוכנה')} ✋`, () => {
          buzz(HAPTIC.tap);
          resolve();
        }, 'primary huge block')),
    );
  });
}

export function seg(options, current, onPick) {
  const wrap = h('div', { class: 'seg', role: 'radiogroup' });
  options.forEach(([val, label]) => {
    const b = h('button', { type: 'button', class: val === current ? 'on' : '', 'aria-pressed': String(val === current) }, label);
    b.addEventListener('click', () => {
      wrap.querySelectorAll('button').forEach((x) => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      b.classList.add('on');
      b.setAttribute('aria-pressed', 'true');
      buzz(HAPTIC.tap);
      onPick(val);
    });
    wrap.append(b);
  });
  return wrap;
}

export function switchEl(on, onToggle) {
  const s = h('button', { type: 'button', class: `switch ${on ? 'on' : ''}`, role: 'switch', 'aria-checked': String(!!on) });
  s.addEventListener('click', () => {
    const v = !s.classList.contains('on');
    s.classList.toggle('on', v);
    s.setAttribute('aria-checked', String(v));
    onToggle(v);
  });
  return s;
}
