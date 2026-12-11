// 🚢 צוללות שלוקים 4×4 — כל אחד מחביא 3 צ'ייסרים, 3 פצצות ו-2 שוברים
import { h, clear, btn, buzz, HAPTIC, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { shuffle } from '../core/deck.js';

export const SIZE = 16;
export const PIECES = { shot: 3, bomb: 3, voucher: 2 };
const ICON = { shot: '🥃', bomb: '💥', voucher: '🎟️' };
const LABEL = { shot: "צ'ייסר", bomb: 'פצצה', voucher: 'שובר' };
const TOTAL = PIECES.shot + PIECES.bomb + PIECES.voucher;

export function randomBoard() {
  const cells = new Array(SIZE).fill(null);
  const kinds = [];
  Object.entries(PIECES).forEach(([k, n]) => { for (let i = 0; i < n; i++) kinds.push(k); });
  const idx = shuffle([...Array(SIZE).keys()]);
  kinds.forEach((k, i) => { cells[idx[i]] = k; });
  return cells;
}

// תוצאת ירייה של attacker על הלוח של defender
export function shotEntries(kind, attacker) {
  const defender = 1 - attacker;
  switch (kind) {
    case 'shot': return [{ p: defender, shots: 1, reason: "🥃 פגיעה בצ'ייסר" }];
    case 'bomb': return [{ p: defender, sips: 4, reason: '💥 פגיעה בפצצה' }];
    case 'voucher': return [{ p: attacker, vouchers: 1, reason: '🎟️ מצאת שובר' }, { p: defender, sips: 2, reason: 'השובר נגנב ממך' }];
    default: return [{ p: attacker, sips: 2, reason: '🌊 החטאה' }];
  }
}

export function endResult(hits) {
  if (hits[0] === hits[1]) return { winner: null, entries: [0, 1].map((p) => ({ p, sips: 2, reason: `תיקו ${hits[0]}:${hits[1]}` })) };
  const w = hits[0] > hits[1] ? 0 : 1;
  return { winner: w, entries: [{ p: 1 - w, sips: 3, reason: `הפסד במלחמה ${hits[w]}:${hits[1 - w]}` }] };
}

export default {
  id: 'battleship',
  emoji: '🚢',
  title: 'צוללות שלוקים',
  desc: "4×4: מחביאים צ'ייסרים, פצצות ושוברים ומפציצים",
  start(ctx) {
    const root = ctx.root;
    const boards = [null, null];
    const shots = [new Array(SIZE).fill(false), new Array(SIZE).fill(false)]; // shots[p] = תאים בלוח של p שהופצצו
    const hits = [0, 0]; // hits[p] = מה ש-p מצא
    let attacker = ctx.starter();

    function intro() {
      clear(root);
      root.append(
        h('div', { class: 'card stack' },
          h('h2', null, '🚢 איך משחקים'),
          h('p', null, "כל אחד מחביא בסתר בלוח שלו 3 צ'ייסרים 🥃, 3 פצצות 💥 ו-2 שוברים 🎟️. אחר כך מפציצים לסירוגין את הלוח של השני."),
          h('ul', { class: 'small muted' },
            h('li', null, "🥃 פגיעה: היריב מוריד צ'ייסר"),
            h('li', null, '💥 פגיעה: היריב שותה 4 שלוקים'),
            h('li', null, '🎟️ פגיעה: את/ה מקבל/ת שובר לחדר והיריב שותה 2'),
            h('li', null, '🌊 החטאה: את/ה שותה 2 שלוקים'),
            h('li', null, 'מי שמוצא ראשון את כל 8 → היריב שותה עוד 3'))),
        btn('🚢 מתחילים', () => setupFor(0), 'primary huge block'),
      );
    }

    async function setupFor(p) {
      await passPhone(root, p, `${name(1 - p)} — לא להציץ!`);
      if (!ctx.alive) return;
      const cells = new Array(SIZE).fill(null);
      let sel = 'shot';
      const left = () => {
        const used = { shot: 0, bomb: 0, voucher: 0 };
        cells.forEach((c) => { if (c) used[c] += 1; });
        return Object.fromEntries(Object.entries(PIECES).map(([k, n]) => [k, n - used[k]]));
      };

      function render() {
        clear(root);
        const l = left();
        const pal = h('div', { class: 'palette' });
        Object.keys(PIECES).forEach((k) => {
          pal.append(btn(`${ICON[k]} ${LABEL[k]} (${l[k]})`, () => { sel = k; buzz(HAPTIC.tap); render(); }, `sm ${sel === k ? 'primary' : ''}`));
        });
        const board = h('div', { class: 'board' });
        cells.forEach((c, i) => {
          board.append(h('button', {
            type: 'button',
            class: `cell ${c ? `rev-${c === 'shot' ? 'shot' : c === 'bomb' ? 'bomb' : 'voucher'}` : ''}`,
            'aria-label': `תא ${i + 1}`,
            onclick: () => {
              if (cells[i]) cells[i] = null;
              else if (left()[sel] > 0) cells[i] = sel;
              else { buzz(HAPTIC.bad); return; }
              buzz(HAPTIC.tap);
              render();
            },
          }, c ? ICON[c] : ''));
        });
        const placed = cells.filter(Boolean).length;
        const done = btn(placed === TOTAL ? 'סיימתי להחביא ✔' : `נשארו ${TOTAL - placed} להחביא`, () => {
          boards[p] = cells.slice();
          if (p === 0) setupFor(1);
          else ctx.timeout(battle, 0);
        }, 'primary huge block');
        done.disabled = placed !== TOTAL;
        root.append(
          h('div', { class: 'center' }, h('b', { class: `who${p}` }, name(p)), ` ${g(p, 'מחביא', 'מחביאה')} בסתר 🤫`),
          pal,
          board,
          h('div', { class: 'row' },
            btn('🎲 פיזור אקראי', () => { randomBoard().forEach((c, i) => { cells[i] = c; }); buzz(HAPTIC.tap); render(); }, 'sm'),
            btn('🧹 ניקוי', () => { cells.fill(null); render(); }, 'sm ghost')),
          done,
        );
      }
      render();
    }

    async function battle() {
      if (!ctx.alive) return;
      await passPhone(root, attacker, 'מעכשיו אין סודות — רק מפציצים 💣');
      if (!ctx.alive) return;
      renderTurn();
    }

    function renderTurn() {
      clear(root);
      const defender = 1 - attacker;
      let busy = false;
      const board = h('div', { class: 'board' });
      boards[defender].forEach((c, i) => {
        const hit = shots[defender][i];
        const cls = !hit ? '' : c ? `rev-${c}` : 'miss';
        const cell = h('button', { type: 'button', class: `cell ${cls}`, 'aria-label': `תא ${i + 1}` }, hit ? (c ? ICON[c] : '🌊') : '');
        if (!hit) {
          cell.addEventListener('click', async () => {
            if (busy || !ctx.alive) return;
            busy = true;
            shots[defender][i] = true;
            if (c) hits[attacker] += 1;
            cell.className = `cell hit ${c ? `rev-${c}` : 'miss'}`;
            cell.textContent = c ? ICON[c] : '🌊';
            buzz(c ? HAPTIC.ok : HAPTIC.bad);
            await new Promise((r) => ctx.timeout(r, 550));
            if (!ctx.alive) return;
            await ctx.drink({ title: c ? `${name(attacker)} ${g(attacker, 'פגע', 'פגעה')} ב${LABEL[c]}!` : `${name(attacker)} ${g(attacker, 'החטיא', 'החטיאה')}`, winner: null, entries: shotEntries(c, attacker) });
            if (!ctx.alive) return;
            if (hits[attacker] >= TOTAL) { finishGame(); return; }
            attacker = defender;
            renderTurn();
          });
        }
        board.append(cell);
      });
      root.append(
        h('div', { class: 'center' }, 'התור של ', h('b', { class: `who${attacker}` }, name(attacker)), ` — ${g(attacker, 'בחר', 'בחרי')} תא בלוח של `, h('b', { class: `who${defender}` }, name(defender))),
        h('div', { class: 'center small muted' }, `נמצאו: ${name(0)} ${hits[0]}/${TOTAL} · ${name(1)} ${hits[1]}/${TOTAL}`),
        board,
        btn('🏁 סיום מוקדם (מי שמצא יותר מנצח)', finishGame, 'sm ghost block'),
      );
    }

    function finishGame() {
      const res = endResult(hits);
      ctx.finish({ title: `סוף המלחמה · ${name(0)} ${hits[0]} · ${name(1)} ${hits[1]}`, winner: res.winner, entries: res.entries });
    }

    intro();
  },
};
