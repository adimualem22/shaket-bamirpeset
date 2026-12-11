// 📖 סיפור בהמשכים — 6 סבבים, טיימר שקט 30 שניות, מילת חובה
import { h, clear, btn, buzz, HAPTIC, makeTimer, playerSpan, toast } from '../core/ui.js';
import { name, g } from '../core/gender.js';
import { OPENINGS, WORDS } from '../data/story.js';

const TURNS = 6;
const TURN_SEC = 30;

export function normalize(s) {
  return String(s || '')
    .replace(/[֑-ׇ]/g, '') // ניקוד
    .replace(/[׳']/g, "'")
    .replace(/[^א-תa-zA-Z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function containsWord(text, word) {
  const t = normalize(text);
  const w = normalize(word);
  if (!w) return true;
  return t.includes(w);
}

export default {
  id: 'story',
  emoji: '📖',
  title: 'סיפור בהמשכים',
  desc: 'בונים סיפור משותף, משפט אחרי משפט, עם מילת חובה',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const penalties = [];
    const lines = [];
    let opening = null;

    function chooseOpening() {
      clear(root);
      let options;
      if (ctx.heat === 'mix') {
        options = ['calm', 'comp', 'spicy'].map((hh) => ctx.drawHeat('story-open', OPENINGS, hh));
      } else {
        options = ctx.drawMany('story-open', OPENINGS, 3);
      }
      root.append(
        h('h2', { class: 'center' }, 'בחרו פתיחה לסיפור'),
        h('p', { class: 'center muted small' }, '6 סבבים · 30 שניות לכל תור · מילת חובה בכל משפט'),
        ...options.map((o) => h('button', { class: 'card', type: 'button', style: { textAlign: 'right', color: 'inherit', font: 'inherit' }, onclick: () => { opening = o; buzz(HAPTIC.tap); turn(0); } },
          h('div', { class: 'pill' }, o.kind),
          h('p', { class: 'phrase', style: { fontSize: '19px', textAlign: 'right' } }, o.t))),
        btn('🔀 פתיחות אחרות', () => chooseOpening(), 'ghost block'),
      );
    }

    function storyBox(final = false) {
      const box = h('div', { class: `story-box ${final ? 'final' : ''}` }, h('span', null, opening.t, ' '));
      lines.forEach((l) => box.append(h('span', { class: `s${l.p}` }, l.text, ' ')));
      return box;
    }

    function turn(k) {
      if (k >= TURNS) { ending(); return; }
      const p = (first + k) % 2;
      const word = ctx.draw('story-word', WORDS).w;
      clear(root);
      root.append(
        h('div', { class: 'row' }, h('span', { class: 'pill accent', style: { flex: '0 0 auto' } }, `סבב ${k + 1}/${TURNS}`), h('span', { class: 'center' }, 'תור ', playerSpan(p))),
        storyBox(),
        h('div', { class: 'card glow center stack' },
          h('div', { style: { fontSize: '44px' } }, '🥤'),
          h('h2', null, 'שלוק להשראה!'),
          h('p', null, `${name(p)}, ${g(p, 'שתה', 'שתי')} שלוק חובה — ואז מתחילים 30 שניות.`)),
        btn('שתיתי — יאללה ⏱️', () => {
          penalties.push({ p, sips: 1, reason: `שלוק להשראה (סבב ${k + 1})`, raw: true });
          write(k, p, word);
        }, 'primary huge block'),
      );
    }

    function write(k, p, word) {
      clear(root);
      let overtime = false;
      const timer = makeTimer(ctx, TURN_SEC, {
        onEnd: () => {
          overtime = true;
          status.textContent = '⏰ נגמר הזמן! סיימו את המשפט — 4 שלוקים על החריגה.';
          status.classList.add('pen-note');
        },
      });
      const input = h('textarea', {
        rows: '2',
        placeholder: 'המשפט הבא בסיפור...',
        enterkeyhint: 'send',
        autocomplete: 'off',
        'aria-label': 'המשפט הבא',
      });
      const status = h('div', { class: 'small muted center' }, 'שלבו את מילת החובה במשפט. בשקט, בלי לצחוק בקול 🤫');
      let laughs = [0, 0];
      const laughRow = h('div', { class: 'row' },
        btn(`😂 ${name(0)} ${g(0, 'צחק', 'צחקה')}`, () => { laughs[0] += 1; buzz(HAPTIC.bad); toast(`${name(0)}: 4 שלוקים על צחוק בקול`); }, 'sm'),
        btn(`😂 ${name(1)} ${g(1, 'צחק', 'צחקה')}`, () => { laughs[1] += 1; buzz(HAPTIC.bad); toast(`${name(1)}: 4 שלוקים על צחוק בקול`); }, 'sm'));
      const submit = btn('הוספתי ✍️', done, 'primary huge block');
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); done(); }
      });
      root.append(
        h('div', { class: 'row' }, h('span', { class: 'pill accent', style: { flex: '0 0 auto' } }, `סבב ${k + 1}/${TURNS}`), h('span', { class: 'center' }, 'כותב/ת: ', playerSpan(p))),
        storyBox(),
        h('div', { class: 'center' }, h('div', { class: 'small muted' }, 'מילת חובה:'), h('div', { class: 'mustword' }, word)),
        timer.el,
        status,
        input,
        submit,
        laughRow,
      );
      timer.start();
      ctx.timeout(() => { try { input.focus({ preventScroll: true }); } catch { input.focus(); } }, 60);

      function done() {
        const text = input.value.trim() || '(...שתיקה מביכה...)';
        timer.stop();
        if (overtime) penalties.push({ p, sips: 4, alt: true, reason: `חריגה מהזמן (סבב ${k + 1})` });
        if (!containsWord(text, word)) penalties.push({ p, sips: 4, alt: true, reason: `שכחת את "${word}" (סבב ${k + 1})` });
        laughs.forEach((n, who) => {
          for (let i = 0; i < n; i++) penalties.push({ p: who, sips: 4, alt: true, reason: `צחוק בקול (סבב ${k + 1})` });
        });
        laughs = [0, 0];
        lines.push({ p, text });
        buzz(HAPTIC.ok);
        input.blur();
        turn(k + 1);
      }
    }

    function ending() {
      clear(root);
      root.append(
        h('h2', { class: 'center' }, '📜 הסיפור השלם'),
        h('p', { class: 'center muted' }, 'קראו ביחד, בשקט. כל צבע — מי שכתב.'),
        storyBox(true),
        btn('🥂 לחיים על היצירה', () => {
          const entries = penalties.concat([0, 1].map((p) => ({ p, sips: 4, alt: true, reason: 'לכבוד היצירה' })));
          ctx.finish({ title: 'הסיפור הושלם!', winner: null, entries });
        }, 'primary huge block'),
      );
    }

    chooseOpening();
  },
};
