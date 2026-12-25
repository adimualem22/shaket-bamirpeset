// דמויות SVG שאפשר לעצב: עור, שיער, בגדים, אקססוריז. רמת השכרות משנה את המראה.
import { state, save } from './store.js';
import { name } from './gender.js';
import { h, clear, btn, sheet, buzz, HAPTIC } from './ui.js';

export const SKINS = ['#ffdcb8', '#f1c27d', '#d9a066', '#a8714a', '#6f4a33'];
export const HAIR_COLORS = ['#1b1210', '#4a2c17', '#8b5a2b', '#d9a441', '#c8402a', '#7a5cff', '#ff7ab8', '#e8e8e8'];
export const TOPS = ['#3cc8ff', '#ff6fb5', '#22e39a', '#ffc94d', '#a855f7', '#ff3b5c', '#f4f2ff', '#222a44'];
export const BOTTOMS = ['#1d2a55', '#222222', '#6b4423', '#8a2b5a', '#2a6b55'];
export const HAIR_STYLES = [['short', 'קצר'], ['long', 'ארוך'], ['bun', 'קוקו'], ['curly', 'מתולתל'], ['mohawk', 'מוהוק'], ['bald', 'קירח']];
export const ACCS = [['none', 'בלי'], ['glasses', 'משקפיים'], ['shades', 'שחורים'], ['cap', 'כובע'], ['crown', 'כתר'], ['beard', 'זקן']];
export const DRUNK_LABELS = ['פיכח', 'קצת שיכור', 'מעופף', 'גמור'];

export function defaultAv(p) {
  return p === 0
    ? { skin: 1, hs: 'short', hc: 1, top: 0, bot: 0, acc: 'none' }
    : { skin: 1, hs: 'long', hc: 2, top: 1, bot: 1, acc: 'none' };
}

export function getAv(p) {
  return { ...defaultAv(p), ...(state.players[p]?.av || {}) };
}

export function drunkOf(p) {
  return Math.max(0, Math.min(3, state.players[p]?.drunk || 0));
}

function hair(av, back) {
  const c = HAIR_COLORS[av.hc % HAIR_COLORS.length];
  switch (av.hs) {
    case 'long':
      return back
        ? `<path d="M26 38 Q24 80 30 92 L70 92 Q76 80 74 38 Z" fill="${c}"/>`
        : `<path d="M27 38 Q28 14 50 14 Q72 14 73 38 Q62 26 50 28 Q38 26 27 38 Z" fill="${c}"/>`;
    case 'bun':
      return back ? '' : `<circle cx="50" cy="10" r="9" fill="${c}"/><path d="M27 38 Q28 14 50 14 Q72 14 73 38 Q62 26 50 28 Q38 26 27 38 Z" fill="${c}"/>`;
    case 'curly':
      return back ? '' : [[32, 24], [42, 16], [54, 15], [66, 22], [72, 34], [28, 36]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/>`).join('');
    case 'mohawk':
      return back ? '' : `<path d="M44 20 L46 2 L50 14 L54 2 L56 20 Z" fill="${c}"/>`;
    case 'bald':
      return '';
    default:
      return back ? '' : `<path d="M28 36 Q27 14 50 14 Q73 14 72 36 Q60 24 50 26 Q40 24 28 36 Z" fill="${c}"/>`;
  }
}

function acc(av) {
  switch (av.acc) {
    case 'glasses':
      return '<g fill="none" stroke="#222" stroke-width="2"><circle cx="41" cy="40" r="6"/><circle cx="59" cy="40" r="6"/><path d="M47 40 H53"/></g>';
    case 'shades':
      return '<g fill="#111"><rect x="33" y="35" width="15" height="9" rx="3"/><rect x="52" y="35" width="15" height="9" rx="3"/><rect x="47" y="38" width="6" height="2"/></g>';
    case 'cap':
      return '<path d="M27 30 Q28 10 50 10 Q72 10 73 30 Z" fill="#e11d48"/><rect x="60" y="27" width="22" height="5" rx="2" fill="#b3123a"/>';
    case 'crown':
      return '<path d="M32 22 L36 6 L43 16 L50 4 L57 16 L64 6 L68 22 Z" fill="#ffc94d" stroke="#b8860b" stroke-width="1.5"/>';
    case 'beard':
      return `<path d="M34 50 Q50 78 66 50 Q66 62 50 66 Q34 62 34 50 Z" fill="${HAIR_COLORS[av.hc % HAIR_COLORS.length]}"/>`;
    default:
      return '';
  }
}

export function avatarSvg(p, { drunk = drunkOf(p), av = getAv(p) } = {}) {
  const skin = SKINS[av.skin % SKINS.length];
  const top = TOPS[av.top % TOPS.length];
  const bot = BOTTOMS[av.bot % BOTTOMS.length];
  const eyes = drunk >= 3
    ? '<g stroke="#222" stroke-width="2" fill="none"><path d="M37 37 L45 45 M45 37 L37 45"/><path d="M55 37 L63 45 M63 37 L55 45"/></g>'
    : drunk === 2
      ? '<g fill="none" stroke="#222" stroke-width="2"><circle cx="41" cy="40" r="4"/><circle cx="59" cy="40" r="4"/><circle cx="42" cy="41" r="1.4" fill="#222"/><circle cx="58" cy="39" r="1.4" fill="#222"/></g>'
      : '<g fill="#222"><circle cx="41" cy="40" r="2.6"/><circle cx="59" cy="40" r="2.6"/></g>';
  const mouth = drunk >= 3
    ? '<path d="M40 56 Q45 50 50 56 T60 56" stroke="#7a1830" stroke-width="2.4" fill="none"/><path d="M58 58 Q60 66 56 66 Q54 62 58 58Z" fill="#ff9ec4"/>'
    : drunk >= 1
      ? '<path d="M41 54 Q50 62 59 54" stroke="#7a1830" stroke-width="2.4" fill="none"/>'
      : '<path d="M42 54 Q50 59 58 54" stroke="#7a1830" stroke-width="2.2" fill="none"/>';
  const cheeks = drunk ? `<circle cx="35" cy="49" r="${4 + drunk * 1.2}" fill="#ff4d6d" opacity="${0.25 + drunk * 0.2}"/><circle cx="65" cy="49" r="${4 + drunk * 1.2}" fill="#ff4d6d" opacity="${0.25 + drunk * 0.2}"/>` : '';
  const dress = p === 1 && av.hs !== 'bald' && av.bot === 1 ? '' : '';
  return `<svg class="av-svg" viewBox="0 0 100 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
${hair(av, true)}
<g class="av-body">
<rect x="36" y="124" width="12" height="28" rx="5" fill="${bot}"/><rect x="52" y="124" width="12" height="28" rx="5" fill="${bot}"/>
<rect x="32" y="150" width="18" height="8" rx="4" fill="#111"/><rect x="50" y="150" width="18" height="8" rx="4" fill="#111"/>
<rect x="30" y="80" width="40" height="50" rx="14" fill="${top}"/>
<rect x="18" y="82" width="12" height="38" rx="6" fill="${top}"/><rect x="70" y="82" width="12" height="38" rx="6" fill="${top}"/>
<circle cx="24" cy="122" r="6" fill="${skin}"/><circle cx="76" cy="122" r="6" fill="${skin}"/>
<rect x="44" y="68" width="12" height="14" fill="${skin}"/>
</g>${dress}
<circle cx="50" cy="42" r="24" fill="${skin}"/>
<circle cx="26" cy="44" r="4" fill="${skin}"/><circle cx="74" cy="44" r="4" fill="${skin}"/>
${hair(av, false)}${cheeks}${eyes}${mouth}${acc(av)}
</svg>`;
}

// אלמנט דמות: size בפיקסלים לגובה
export function avatarEl(p, { size = 90, walking = false, drunk } = {}) {
  const d = drunk == null ? drunkOf(p) : drunk;
  const el = h('span', { class: `av av-d${d} ${walking ? 'walking' : ''}`, style: { height: `${size}px`, width: `${Math.round(size * 0.625)}px` } });
  el.innerHTML = avatarSvg(p, { drunk: d });
  return el;
}

// עורך דמות: תצוגה חיה + שם
export function openAvatarEditor(p, onDone) {
  const body = h('div', { class: 'stack' });
  let o = null;
  function row(label, opts, key, isColor) {
    const cur = getAv(p)[key];
    const box = h('div', { class: 'chips' });
    opts.forEach((opt, i) => {
      const val = Array.isArray(opt) ? opt[0] : (typeof opt === 'string' && isColor ? i : opt);
      const lab = Array.isArray(opt) ? opt[1] : '';
      const on = cur === val;
      const b = h('button', {
        type: 'button',
        class: `chip ${on ? 'on' : ''}`,
        style: isColor ? { background: opt, width: '34px', height: '34px', padding: '0', minHeight: '0', borderColor: on ? '#fff' : 'transparent' } : {},
        'aria-label': label,
        onclick: () => {
          state.players[p].av = { ...getAv(p), [key]: val };
          save();
          buzz(HAPTIC.tap);
          render();
        },
      }, lab);
      box.append(b);
    });
    return h('div', { class: 'stack' }, h('b', { class: 'small' }, label), box);
  }
  function render() {
    clear(body);
    const input = h('input', { type: 'text', maxlength: '16', value: state.players[p].name, placeholder: p === 0 ? 'השם שלו' : 'השם שלה', autocomplete: 'off' });
    input.addEventListener('change', () => { state.players[p].name = input.value.trim().slice(0, 16); save(); });
    body.append(
      h('h2', { class: 'center' }, '🎨 עיצוב הדמות'),
      h('div', { class: 'center' }, avatarEl(p, { size: 170 })),
      h('label', { class: 'field' }, 'השם (אפשר להשאיר ריק)', input),
      row('עור', SKINS, 'skin', true),
      row('שיער', HAIR_STYLES, 'hs'),
      row('צבע שיער', HAIR_COLORS, 'hc', true),
      row('חולצה', TOPS, 'top', true),
      row('מכנסיים', BOTTOMS, 'bot', true),
      row('אקססוריז', ACCS, 'acc'),
      btn('סיימתי ✔', () => { state.players[p].name = input.value.trim().slice(0, 16); save(); o.close(); }, 'primary block'));
  }
  o = sheet(body);
  render();
  o.onclose = () => { if (onDone) onDone(); };
}

export const label = (p) => `${name(p)}`;
