// מפת המסע: שביל מתפתל, שתי דמויות הולכות עליו ביחד, וכל צומת הוא משחק.
import { h, clear, btn, buzz, HAPTIC } from './ui.js';
import { avatarEl } from './avatar.js';

export const ZONES = [
  { name: 'המרפסת', emoji: '🌙', bg: '#10243a' },
  { name: 'עיר בלילה', emoji: '🏙️', bg: '#251541' },
  { name: 'הג׳ונגל', emoji: '🌴', bg: '#0f2f24' },
  { name: 'גשר הכוכבים', emoji: '🌌', bg: '#2a1038' },
  { name: 'הדלת האדומה', emoji: '🚪', bg: '#3a0b18' },
];

const W = 360;
const STEP = 96;
const TOP = 90;

export function nodeCount(stages) {
  return stages.reduce((n, s) => n + s.rounds, 0) + 1; // + הדלת
}
export function posOf(stages, journey) {
  if (journey.finished) return nodeCount(stages) - 1;
  let n = 0;
  for (let i = 0; i < journey.stage; i++) n += stages[i].rounds;
  return n + Math.min(journey.rounds, stages[journey.stage].rounds - 1);
}
function pt(i) {
  return { x: W / 2 + 108 * Math.sin(i * 0.82 + 0.4), y: TOP + i * STEP };
}
function stageOfNode(stages, idx) {
  let n = 0;
  for (let s = 0; s < stages.length; s++) {
    if (idx < n + stages[s].rounds) return s;
    n += stages[s].rounds;
  }
  return stages.length - 1;
}

// opts: { stages, journey, game (אובייקט המשחק הבא), onPlay, onReroll, onDoor, scrollEl }
export function renderMap(host, opts) {
  const { stages, journey, game, onPlay, onReroll, onDoor, scrollEl, lastWin } = opts;
  const N = nodeCount(stages);
  const pos = posOf(stages, journey);
  const height = TOP + (N - 1) * STEP + 130;
  const pts = Array.from({ length: N }, (_, i) => pt(i));

  // שביל חלק
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < N; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const my = (a.y + b.y) / 2;
    d += ` C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
  }

  const ns = 'http://www.w3.org/2000/svg';
  let bands = '';
  let n = 0;
  stages.forEach((s, si) => {
    const z = ZONES[si] || ZONES[ZONES.length - 1];
    const y0 = si === 0 ? 0 : pts[n].y - STEP / 2;
    const cnt = s.rounds + (si === stages.length - 1 ? 1 : 0);
    const y1 = si === stages.length - 1 ? height : pts[n + s.rounds].y - STEP / 2;
    bands += `<rect x="0" y="${y0}" width="${W}" height="${y1 - y0}" fill="${z.bg}"/>`;
    bands += `<text x="${W / 2}" y="${y0 + 26}" text-anchor="middle" fill="#fff" opacity=".55" font-size="15" font-weight="800">${z.emoji} ${z.name}</text>`;
    n += s.rounds;
    void cnt;
  });

  let nodes = '';
  pts.forEach((p, i) => {
    const isDoor = i === N - 1;
    const done = i < pos;
    const cur = i === pos;
    if (isDoor) {
      nodes += `<g data-node="${i}"><rect x="${p.x - 26}" y="${p.y - 40}" width="52" height="78" rx="12" fill="#1a0509" stroke="#e11d48" stroke-width="3"/><text x="${p.x}" y="${p.y + 10}" text-anchor="middle" font-size="34">🚪</text></g>`;
      return;
    }
    const emoji = cur && game ? game.emoji : done ? '✓' : '?';
    const r = cur ? 27 : 19;
    nodes += `<g data-node="${i}" class="${cur ? 'map-cur' : ''}"><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${done ? '#22e39a' : cur ? '#ff4fd8' : '#26263a'}" stroke="#fff" stroke-opacity="${cur ? 1 : 0.25}" stroke-width="3"/><text x="${p.x}" y="${p.y + (cur ? 10 : 7)}" text-anchor="middle" font-size="${cur ? 28 : 18}" fill="${done ? '#062418' : '#fff'}">${emoji}</text></g>`;
  });

  const stage = h('div', { class: 'map-stage', style: { width: `${W}px`, height: `${height}px` } });
  stage.innerHTML = `<svg viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" xmlns="${ns}">${bands}
<path id="map-path" d="${d}" fill="none" stroke="#000" stroke-opacity=".45" stroke-width="16" stroke-linecap="round"/>
<path d="${d}" fill="none" stroke="#ffe9a8" stroke-width="7" stroke-linecap="round" stroke-dasharray="2 14"/>${nodes}</svg>`;
  const pathEl = stage.querySelector('#map-path');
  const total = pathEl.getTotalLength();

  // אורך על השביל לכל צומת
  const lens = pts.map((p) => {
    let best = 0;
    let bd = Infinity;
    for (let L = 0; L <= total; L += 3) {
      const q = pathEl.getPointAtLength(L);
      const dd = (q.x - p.x) ** 2 + (q.y - p.y) ** 2;
      if (dd < bd) { bd = dd; best = L; }
    }
    return best;
  });

  const a0 = avatarEl(0, { size: 84, walking: false });
  const a1 = avatarEl(1, { size: 84, walking: false });
  a0.classList.add('map-av');
  a1.classList.add('map-av');
  stage.append(a0, a1);
  function place(L, moving) {
    const q = pathEl.getPointAtLength(Math.max(0, Math.min(total, L)));
    const q2 = pathEl.getPointAtLength(Math.min(total, L + 4));
    const dx = q2.x - q.x;
    // שתי הדמויות זו לצד זו, בניצב לכיוון ההליכה
    const off = 26;
    const x0 = q.x - off - 26;
    const x1 = q.x + off - 26;
    a0.style.transform = `translate(${x0}px, ${q.y - 84}px)`;
    a1.style.transform = `translate(${x1}px, ${q.y - 84}px)`;
    a0.classList.toggle('walking', !!moving);
    a1.classList.toggle('walking', !!moving);
    a0.style.zIndex = a1.style.zIndex = '3';
    void dx;
  }

  const shown = typeof journey.shown === 'number' ? journey.shown : pos;
  place(lens[Math.min(shown, N - 1)], false);
  if (shown < pos) {
    // הליכה מהצומת הקודם ליעד
    const from = lens[shown];
    const to = lens[pos];
    const t0 = performance.now();
    const dur = Math.min(2600, 700 + (to - from) * 5);
    buzz([20, 40, 20]);
    const step = (t) => {
      if (!stage.isConnected) return;
      const k = Math.min(1, (t - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2;
      place(from + (to - from) * e, k < 1);
      if (k < 1) requestAnimationFrame(step);
      else buzz(HAPTIC.ok);
    };
    requestAnimationFrame(step);
  }
  journey.shown = pos;
  // תגובות: המנצח קופץ, המפסיד מושפל (רק אם המשחק נגמר ממש עכשיו)
  if (lastWin && Date.now() - lastWin.t < 20000 && (lastWin.w === 0 || lastWin.w === 1)) {
    const win = lastWin.w === 0 ? a0 : a1;
    const lose = lastWin.w === 0 ? a1 : a0;
    win.classList.add('react-win');
    lose.classList.add('react-lose');
  }

  // לחיצה על הדלת
  stage.querySelector(`[data-node="${N - 1}"]`)?.addEventListener('click', () => onDoor && onDoor());

  const cur = stages[stageOfNode(stages, pos)];
  const header = h('div', { class: 'card glow stack center' },
    journey.finished || pos === N - 1
      ? [h('h2', null, '🚪 הגעתם לדלת'), h('p', { class: 'muted' }, 'המרפסת מאחוריכם. מכאן נכנסים פנימה.'), btn('🚪 נכנסים פנימה', () => onDoor && onDoor(), 'primary huge block')]
      : [
        h('div', { class: 'small muted' }, `${ZONES[stageOfNode(stages, pos)]?.emoji || ''} ${ZONES[stageOfNode(stages, pos)]?.name || ''} · ${cur.name}`),
        h('h2', null, `שניכם הולכים ל${game ? game.emoji + ' ' + game.title : '...'}`),
        h('div', { class: 'small muted' }, 'שני השחקנים משחקים את אותו משחק, ביחד'),
        btn('▶ יוצאים לדרך', () => onPlay && onPlay(), 'primary huge block'),
        btn('🎲 משחק אחר בצומת הזה', () => onReroll && onReroll(), 'ghost sm'),
      ]);

  clear(host);
  host.append(header, h('div', { class: 'map-wrap' }, stage));
  if (scrollEl) {
    const y = pts[Math.min(pos, N - 1)].y;
    requestAnimationFrame(() => { scrollEl.scrollTop = Math.max(0, y - 200 + (host.firstChild?.offsetHeight || 0)); });
  }
}
