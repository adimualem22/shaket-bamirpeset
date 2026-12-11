// ⌨️ קרב הקלדה שיכורה — 20 שניות לכל אחד, בלי השלמה אוטומטית ובלי הדבקה
import { h, clear, btn, buzz, HAPTIC, makeTimer, passPhone } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import SENTENCES from '../data/typing.js';

const TYPE_SEC = 20;

export function normalizeText(s) {
  return String(s || '')
    .normalize('NFC')
    .replace(/[֑-ׇ]/g, '') // ניקוד וטעמים
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function words(s) {
  const n = normalizeText(s);
  return n ? n.split(' ') : [];
}

// Levenshtein ברמת מילים + שחזור הפעולות
export function wordDiff(target, typed) {
  const a = words(target);
  const b = words(typed);
  const n = a.length;
  const m = b.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
    }
  }
  const ops = [];
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      ops.push(a[i - 1] === b[j - 1] ? { op: 'ok', w: a[i - 1] } : { op: 'sub', w: b[j - 1], want: a[i - 1] });
      i -= 1;
      j -= 1;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      ops.push({ op: 'del', w: a[i - 1] });
      i -= 1;
    } else {
      ops.push({ op: 'ins', w: b[j - 1] });
      j -= 1;
    }
  }
  ops.reverse();
  const count = (k) => ops.filter((o) => o.op === k).length;
  const sub = count('sub');
  const del = count('del');
  const ins = count('ins');
  return { ops, sub, del, ins, errors: sub + del + ins };
}

export function typingResult(diffs, times) {
  const entries = [];
  [0, 1].forEach((p) => {
    const r = diffs[p];
    if (r.sub) entries.push({ p, sips: r.sub, reason: `${r.sub} מילים משובשות` });
    if (r.del) entries.push({ p, sips: 2 * r.del, reason: `${r.del} מילים חסרות × 2` });
    if (r.ins) entries.push({ p, sips: r.ins, reason: `${r.ins} מילים מיותרות` });
    if (r.errors > 5) {
      entries.push({ p, shots: 1, reason: "יותר מ-5 טעויות — צ'ייסר" });
      entries.push({ p, sips: 2, reason: 'ועוד 2 על הדרך' });
    }
  });
  const e0 = diffs[0].errors;
  const e1 = diffs[1].errors;
  let loser = null;
  if (e0 !== e1) loser = e0 > e1 ? 0 : 1;
  else if (Math.abs(times[0] - times[1]) >= 0.05) loser = times[0] > times[1] ? 0 : 1;
  if (loser == null) {
    [0, 1].forEach((p) => entries.push({ p, sips: 1, reason: 'תיקו מוחלט' }));
    return { winner: null, entries, loser };
  }
  entries.push({ p: loser, sips: 3, reason: e0 !== e1 ? 'יותר טעויות — הפסד' : 'אותן טעויות, אבל לאט יותר' });
  return { winner: 1 - loser, entries, loser };
}

function renderDiff(ops) {
  const box = h('div', { class: 'diff', style: { fontSize: '19px', lineHeight: '1.9' } });
  ops.forEach((o) => {
    const title = o.op === 'sub' ? `צריך: ${o.want}` : o.op === 'del' ? 'חסר' : o.op === 'ins' ? 'מיותר' : '';
    box.append(h('span', { class: o.op, title }, o.op === 'sub' ? `${o.w} (${o.want})` : o.w), ' ');
  });
  if (!ops.length) box.append(h('span', { class: 'muted' }, '—'));
  return box;
}

export default {
  id: 'typing',
  emoji: '⌨️',
  title: 'קרב הקלדה שיכורה',
  desc: 'משפט מסובך, 20 שניות, בלי תיקון אוטומטי',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const order = [first, 1 - first];
    const sentence = ctx.draw('typing', SENTENCES).t;
    const typed = ['', ''];
    const times = [TYPE_SEC, TYPE_SEC];

    function intro() {
      clear(root);
      root.append(
        h('div', { class: 'card stack' },
          h('h2', null, '⌨️ איך משחקים'),
          h('p', null, 'שניכם מקלידים את אותו משפט מסובך, כל אחד בתורו, 20 שניות. בלי השלמה אוטומטית ובלי הדבקה.'),
          h('ul', { class: 'small muted' },
            h('li', null, 'מילה משובשת = שלוק, מילה חסרה = 2, מילה מיותרת = שלוק'),
            h('li', null, "יותר מ-5 טעויות = צ'ייסר ועוד 2 שלוקים"),
            h('li', null, 'מי שטעה יותר (או איטי יותר בתיקו) שותה עוד 3'))),
        btn('⌨️ מתחילים', () => turn(0), 'primary huge block'),
      );
    }

    async function turn(k) {
      const p = order[k];
      await passPhone(root, p, k === 0 ? `${name(order[1])} — בלי להציץ במשפט!` : 'אותו משפט בדיוק. בהצלחה 🥴');
      if (!ctx.alive) return;
      clear(root);
      const input = h('textarea', {
        rows: '3',
        dir: 'rtl',
        autocomplete: 'off',
        autocorrect: 'off',
        autocapitalize: 'off',
        spellcheck: 'false',
        inputmode: 'text',
        enterkeyhint: 'done',
        'aria-label': 'הקלדה',
        class: 'input',
        style: { fontSize: '20px', width: '100%' },
      });
      input.spellcheck = false;
      let done = false;
      const timer = makeTimer(ctx, TYPE_SEC, { onEnd: () => submit(TYPE_SEC) });
      const block = (e) => { e.preventDefault(); buzz(HAPTIC.bad); };
      ctx.on(input, 'paste', block);
      ctx.on(input, 'drop', block);
      ctx.on(input, 'beforeinput', (e) => { if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop') block(e); });
      ctx.on(input, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(timer.elapsed()); } });

      function submit(at) {
        if (done) return;
        done = true;
        timer.stop();
        typed[p] = input.value;
        times[p] = Math.min(TYPE_SEC, at);
        input.disabled = true;
        input.blur();
        buzz(HAPTIC.ok);
        if (k === 0) ctx.timeout(() => turn(1), 350);
        else ctx.timeout(results, 350);
      }

      root.append(
        h('div', { class: 'center' }, h('b', { class: `who${p}` }, name(p)), ` ${g(p, 'מקליד', 'מקלידה')}:`),
        timer.el,
        h('div', { class: 'typ-sentence' }, sentence),
        input,
        btn('סיימתי ✔', () => submit(timer.elapsed()), 'primary huge block'),
      );
      timer.start();
      input.focus();
    }

    function results() {
      clear(root);
      const diffs = [0, 1].map((p) => wordDiff(sentence, typed[p]));
      const res = typingResult(diffs, times);
      root.append(h('div', { class: 'typ-sentence' }, sentence));
      [0, 1].forEach((p) => {
        const r = diffs[p];
        root.append(h('div', { class: 'card stack' },
          h('div', null, h('b', { class: `who${p}` }, name(p)), ` · ${r.errors} טעויות · ${times[p].toFixed(1)} שנ׳`),
          renderDiff(r.ops)));
      });
      root.append(
        h('p', { class: 'small muted center' }, 'ירוק = נכון · אדום = משובש · צהוב = חסר · סגול = מיותר'),
        btn('לתוצאה 🥃', () => ctx.finish({ title: `${name(0)}: ${diffs[0].errors} טעויות · ${name(1)}: ${diffs[1].errors} טעויות`, winner: res.winner, entries: res.entries }), 'primary huge block'),
      );
    }

    intro();
  },
};
