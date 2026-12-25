// תוכן משלכם: מילים לטאבו, משימות לבקבוק ושאלות ל"כמה את/ה מכיר/ה אותי". נשמר בטלפון.
import { state, save } from './store.js';
import { h, clear, btn, toast, put } from './ui.js';

export function customOf(kind) {
  if (!state.custom || typeof state.custom !== 'object') state.custom = { taboo: [], bottle: [], knowme: [] };
  if (!Array.isArray(state.custom[kind])) state.custom[kind] = [];
  return state.custom[kind];
}

// מחבר את התוכן שכתבתם לתוכן הקבוע. פריט שלכם מתאים לכל רמת חום.
export function withCustom(kind, base) {
  const mine = customOf(kind);
  if (kind === 'taboo') return base.concat(mine.map((c) => ({ h: 'any', w: c.w, f: c.f, own: true })));
  if (kind === 'bottle') return base.concat(mine.map((t) => ({ h: 'any', t, own: true })));
  if (kind === 'knowme') return base.concat(mine.map((c) => ({ h: 'any', q: c.q, o: c.o, own: true })));
  return base;
}

export function customCount() {
  return customOf('taboo').length + customOf('bottle').length + customOf('knowme').length;
}

const clean = (s, n) => String(s || '').trim().replace(/\s+/g, ' ').slice(0, n);

// בודק ומנקה פריט לפני שמירה. מחזיר null אם חסר משהו.
export function makeItem(kind, raw) {
  if (kind === 'taboo') {
    const w = clean(raw.w, 30);
    const f = (raw.f || []).map((x) => clean(x, 20)).filter(Boolean).slice(0, 3);
    return w && f.length === 3 ? { w, f } : null;
  }
  if (kind === 'bottle') {
    const t = clean(raw.t, 120);
    return t || null;
  }
  if (kind === 'knowme') {
    const q = clean(raw.q, 100);
    const o = (raw.o || []).map((x) => clean(x, 40)).filter(Boolean).slice(0, 4);
    return q && o.length >= 2 ? { q, o } : null;
  }
  return null;
}

const KINDS = [
  ['taboo', '🚫 טאבו'],
  ['bottle', '🍾 משימות לבקבוק'],
  ['knowme', '💘 כמה את/ה מכיר/ה אותי'],
];

export function editCustomContent(container, onDone) {
  let kind = 'taboo';
  function input(ph, max) {
    return h('input', { type: 'text', placeholder: ph, maxlength: String(max), autocomplete: 'off', enterkeyhint: 'next' });
  }
  function render() {
    clear(container);
    const tabs = h('div', { class: 'chips' });
    KINDS.forEach(([k, label]) => tabs.append(h('button', { type: 'button', class: `chip ${k === kind ? 'on' : ''}`, onclick: () => { kind = k; render(); } }, `${label} (${customOf(k).length})`)));
    const form = h('div', { class: 'stack' });
    let fields = [];
    if (kind === 'taboo') {
      fields = [input('המילה שצריך להסביר', 30), input('מילה אסורה 1', 20), input('מילה אסורה 2', 20), input('מילה אסורה 3', 20)];
    } else if (kind === 'bottle') {
      fields = [input('משימה, למשל: לחקות אותי מתעורר בבוקר', 120)];
    } else {
      fields = [input('השאלה', 100), input('תשובה 1', 40), input('תשובה 2', 40), input('תשובה 3 (לא חובה)', 40), input('תשובה 4 (לא חובה)', 40)];
    }
    form.append(...fields);
    const add = () => {
      const v = fields.map((f) => f.value);
      const raw = kind === 'taboo' ? { w: v[0], f: v.slice(1) } : kind === 'bottle' ? { t: v[0] } : { q: v[0], o: v.slice(1) };
      const item = makeItem(kind, raw);
      if (!item) {
        toast(kind === 'taboo' ? 'צריך מילה ו-3 מילים אסורות' : kind === 'knowme' ? 'צריך שאלה ולפחות 2 תשובות' : 'כתבו משימה');
        return;
      }
      const list = customOf(kind);
      list.push(item);
      if (list.length > 60) list.splice(0, list.length - 60);
      save();
      toast('נוסף ✔');
      render();
      const first = container.querySelector('input');
      if (first) first.focus();
    };
    fields[fields.length - 1].addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
    const list = customOf(kind);
    const label = (it) => (kind === 'taboo' ? `${it.w} (בלי: ${it.f.join(', ')})` : kind === 'bottle' ? it : `${it.q} · ${it.o.join(' / ')}`);
    put(container, 
      h('h2', null, '✍️ התוכן שלנו'),
      h('p', { class: 'muted small' }, 'מה שתכתבו כאן יופיע במשחקים לצד התוכן הקבוע, בכל רמת חום. נשמר רק בטלפון.'),
      tabs,
      form,
      btn('הוספה', add, 'primary block'),
      h('div', { class: 'list' }, list.length
        ? list.slice().reverse().map((it) => h('div', { class: 'list-item' }, h('span', null, label(it)), h('button', { type: 'button', 'aria-label': 'מחיקה', onclick: () => { const i = list.indexOf(it); if (i >= 0) list.splice(i, 1); save(); render(); } }, '✕')))
        : h('p', { class: 'muted center' }, 'עוד אין כאן כלום.')),
      onDone ? btn('סיימתי ✔', onDone, 'block') : null,
    );
  }
  render();
}
