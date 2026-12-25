// הדמויות: עיצוב, רמת שכרות ועורך עם תצוגה תלת־ממדית חיה
import { state, save } from './store.js';
import { name, g } from './gender.js';
import { h, clear, btn, sheet, buzz, HAPTIC } from './ui.js';
import { mount, refresh, setOpt } from './stage3d.js';
import { LOOKS, ACCS, SKINS, HAIR_COLORS, TOPS, BOTTOMS, normLook, wearsDress } from '../data/looks.js';

const sexOf = (p) => (state.players[p]?.g === 'f' ? 'f' : 'm');
export function getAv(p) { return normLook(sexOf(p), state.players[p]?.av); }
export function drunkOf(p) { return Math.max(0, Math.min(3, state.players[p]?.drunk || 0)); }
export function drunkLabel(p) { return ['', g(p, 'קצת שיכור', 'קצת שיכורה'), g(p, 'מעופף', 'מעופפת'), g(p, 'גמור לגמרי', 'גמורה לגמרי')][drunkOf(p)]; }

export function openAvatarEditor(p, onDone) {
  const host = h('div', { class: 'ed3d' });
  const rows = h('div', { class: 'ed-rows stack' });
  const input = h('input', { type: 'text', maxlength: '16', value: state.players[p].name, placeholder: 'השם (אפשר להשאיר ריק)', 'aria-label': 'שם', autocomplete: 'off' });
  const keepName = () => { state.players[p].name = input.value.trim().slice(0, 16); };
  input.addEventListener('change', () => { keepName(); save(); });
  const pickIt = (key, val, focus) => {
    state.players[p].av = { ...getAv(p), [key]: val };
    save(); buzz(HAPTIC.tap); refresh(); setOpt({ focus });
    render();
  };
  const words = (label, opts, key, focus) => h('div', { class: 'ed-row' }, h('b', { class: 'small' }, label), h('div', { class: 'ed-strip' }, opts.map(([v, t]) => h('button', { type: 'button', class: `chip ${getAv(p)[key] === v ? 'on' : ''}`, 'aria-pressed': String(getAv(p)[key] === v), onclick: () => pickIt(key, v, focus) }, t))));
  const colors = (label, opts, key, focus) => h('div', { class: 'ed-row' }, h('b', { class: 'small' }, label), h('div', { class: 'ed-strip' }, opts.map((c, i) => h('button', { type: 'button', class: `dot ${getAv(p)[key] === i ? 'on' : ''}`, style: { background: c }, 'aria-label': `${label} ${i + 1}`, 'aria-pressed': String(getAv(p)[key] === i), onclick: () => pickIt(key, i, focus) }))));
  function render() {
    const keep = [...rows.querySelectorAll('.ed-strip')].map((e) => e.scrollLeft);
    const y = rows.scrollTop;
    clear(rows);
    const L = LOOKS[sexOf(p)];
    rows.append(
      words('שיער', L.hs, 'hs', 'head'), colors('צבע שיער', HAIR_COLORS, 'hc', 'head'), colors('גוון עור', SKINS, 'skin', 'head'), words('אביזר', ACCS, 'acc', 'head'),
      words('למעלה', L.tp, 'tp', 'body'), colors('צבע עליון', TOPS, 'top', 'body'));
    if (!wearsDress(getAv(p))) rows.append(words('למטה', L.lg, 'lg', 'body'), colors('צבע תחתון', BOTTOMS, 'bot', 'body'));
    rows.querySelectorAll('.ed-strip').forEach((e, i) => { if (keep[i]) e.scrollLeft = keep[i]; });
    rows.scrollTop = y;
  }
  const body = h('div', { class: 'ed' }, host, h('div', { class: 'row ed-name' }, input, btn('סיימתי ✔', () => { keepName(); save(); o.close(); }, 'primary')), rows);
  const o = sheet(body);
  o.card.classList.add('ed-card');
  render();
  const off = mount(host, 'solo', { p, focus: 'body', onTap: () => {} });
  o.onclose = () => { keepName(); save(); off(); if (onDone) onDone(); };
}

export const label = (p) => `${name(p)}`;
