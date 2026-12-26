// הדמויות: עיצוב, רמת שכרות ועורך עם תצוגה תלת־ממדית חיה
import { state, save } from './store.js';
import { name, g } from './gender.js';
import { h, clear, btn, sheet, buzz, HAPTIC, toast, confirmBox } from './ui.js';
import { getOurs, loadFile, clearOurs, outfitOf } from './ours.js';
import { mount, refresh, setOpt } from './stage3d.js';
import { LOOKS, ACCS, SKINS, HAIR_COLORS, TOPS, BOTTOMS, EYES, ORIG, HAIR_DARK, normLook, coversLegs, canTintTop, canTintBottom } from '../data/looks.js';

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
  // בגד שעוד לא ירד לטלפון: מראים שטוענים, ואם אין אינטרנט אומרים את זה
  let turn = 0;
  const wear = () => {
    const my = ++turn; host.querySelector('.busy3d')?.remove();
    const t = setTimeout(() => { if (my === turn) host.append(h('div', { class: 'busy3d' }, 'מתלבשים...')); }, 250);
    refresh().then((ok) => { clearTimeout(t); if (my !== turn) return; host.querySelector('.busy3d')?.remove(); if (!ok) toast('הפריט הזה עוד לא ירד לטלפון. צריך אינטרנט בפעם הראשונה.', 2600); });
  };
  const pickIt = (key, val, focus) => {
    state.players[p].av = { ...getAv(p), [key]: val };
    save(); buzz(HAPTIC.tap); setOpt({ focus }); wear();
    render();
  };
  const strip = (label, items) => h('div', { class: 'ed-row' }, h('b', { class: 'small' }, label), h('div', { class: 'ed-strip' }, items));
  // פריטים עם תמונה קטנה של איך זה נראה
  const pics = (label, opts, key, focus) => strip(label, opts.map(([v, t]) => h('button', { type: 'button', class: `ed-pic ${getAv(p)[key] === v ? 'on' : ''}`, 'aria-pressed': String(getAv(p)[key] === v), onclick: () => pickIt(key, v, focus) },
    h('img', { src: `./models/t/${sexOf(p)}_${key}_${v}.webp`, alt: '', loading: 'lazy', decoding: 'async', width: '64', height: '64' }), h('span', null, t))));
  const colors = (label, opts, key, focus, orig) => strip(label, [...(orig ? [ORIG] : []), ...opts.keys()].map((i) => h('button', { type: 'button', class: `dot ${i === ORIG ? 'orig' : ''} ${getAv(p)[key] === i ? 'on' : ''}`, style: i === ORIG ? {} : { background: opts[i] }, 'aria-label': i === ORIG ? `${label}: מקורי` : `${label} ${i + 1}`, 'aria-pressed': String(getAv(p)[key] === i), onclick: () => pickIt(key, i, focus) }, i === ORIG ? 'מקורי' : null)));
  let restore = () => {};
  function render() {
    const keep = [...rows.querySelectorAll('.ed-strip')].map((e) => e.scrollLeft);
    const y = rows.scrollTop;
    restore = () => { rows.querySelectorAll('.ed-strip').forEach((e, i) => { if (keep[i]) e.scrollLeft = keep[i]; }); rows.scrollTop = y; };
    clear(rows);
    const x = sexOf(p); const L = LOOKS[x]; const av = getAv(p); const real = av.photo !== false;
    rows.append(h('div', { class: 'seg ed-style' }, [[true, '📸 מצולם'], [false, '🧍 תלת־ממד לעיצוב']].map(([v, t]) => h('button', { type: 'button', class: real === v ? 'on' : '', 'aria-pressed': String(real === v), onclick: () => { if (real !== v) pickIt('photo', v, 'body'); } }, t))));
    if (real) { ours(); return; }
    rows.append(pics('שיער', L.hs, 'hs', 'head'), colors('צבע שיער', HAIR_COLORS, 'hc', 'head'));
    if (L.fh) rows.append(pics('זקן', L.fh, 'fh', 'head'));
    rows.append(colors('גוון עור', SKINS, 'skin', 'head'), colors('עיניים', EYES, 'eye', 'head'), pics('אביזר', ACCS[x], 'acc', 'head'), pics('בגדים', L.tp, 'tp', 'body'));
    if (canTintTop(x, av)) rows.append(colors('צבע הבגד', TOPS, 'top', 'body', true));
    if (!coversLegs(x, av)) rows.append(pics('למטה', L.lg, 'lg', 'body'));
    if (canTintBottom(x, av)) rows.append(colors('צבע תחתון', BOTTOMS, 'bot', 'body', true));
    rows.append(pics('נעליים', L.sh, 'sh', 'body'));
    restore();
  }
  // התמונות שלכם: קובץ אחד לשניכם, נשמר רק בטלפון
  let drawn = 0;
  function ours() {
    const box = h('div', { class: 'stack' }); const my = ++drawn;
    const file = h('input', { type: 'file', hidden: true, 'aria-label': 'קובץ התמונות' });
    file.addEventListener('change', async () => {
      const f = file.files[0]; if (!f) return;
      try { await loadFile(f); buzz(HAPTIC.ok); toast('זה אתם! התמונות נשמרו בטלפון הזה בלבד 📸', 2800); wear(); render(); } catch (e) { console.warn('ours:', e && e.message); buzz(HAPTIC.bad); toast(e?.name === 'QuotaExceededError' ? 'אין מספיק מקום פנוי בטלפון' : 'זה לא קובץ התמונות של המשחק', 2800); }
      file.value = '';
    });
    getOurs().then((o) => {
      if (my !== drawn || getAv(p).photo === false) return;
      const q = o?.[sexOf(p)];
      if (q) {
        const av = getAv(p); const now = outfitOf(q, av);
        if (q.outfits.length > 1) rows.append(strip('לבוש', q.outfits.map((f) => h('button', { type: 'button', class: `ed-pic ed-fit ${now === f ? 'on' : ''}`, 'aria-pressed': String(now === f), onclick: () => pickIt('pf', f.id, 'body') }, h('img', { src: f.th, alt: '' }), h('span', null, f.name)))));
        const dots = (label, list, all, key, focus) => strip(label, [ORIG, ...list].map((i) => { const on = (av[key] ?? ORIG) === i; return h('button', { type: 'button', class: `dot ${i === ORIG ? 'orig' : ''} ${on ? 'on' : ''}`, style: i === ORIG ? {} : { background: all[i] }, 'aria-label': i === ORIG ? `${label}: מקורי` : `${label} ${i + 1}`, 'aria-pressed': String(on), onclick: () => pickIt(key, i, focus) }, i === ORIG ? 'מקורי' : null); }));
        if (now.dye) rows.append(dots('צבע הבגד', [...TOPS.keys()], TOPS, 'pt', 'body'));
        if (now.poses.idle.mask) rows.append(dots('צבע שיער', HAIR_DARK, HAIR_COLORS, 'ph', 'head'));
      }
      rows.append(box); restore();
      box.append(btn(o ? '📂 החלפת התמונות שלנו' : '📂 טעינת התמונות שלנו', () => file.click(), 'gold block'), file,
        h('p', { class: 'small muted center' }, 'התמונות נשמרות רק בטלפון הזה ולא עולות לאינטרנט.'));
      if (o) box.append(btn('חזרה לדמויות של המשחק', async () => { if (!(await confirmBox('למחוק את התמונות שלכם מהמשחק?', 'כן, למחוק'))) return; await clearOurs(); wear(); render(); }, 'ghost block'));
    });
  }
  const body = h('div', { class: 'ed' }, host, h('div', { class: 'row ed-name' }, input, btn('סיימתי ✔', () => { keepName(); save(); o.close(); }, 'primary')), rows);
  const o = sheet(body);
  o.card.classList.add('ed-card');
  render();
  const off = mount(host, 'solo', { p, focus: 'body', onTap: () => {} });
  o.onclose = () => { keepName(); save(); off(); if (onDone) onDone(); };
}

export const label = (p) => `${name(p)}`;
