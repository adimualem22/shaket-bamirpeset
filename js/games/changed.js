// 🔍 מה השתנה? — אחד מצלם את השולחן, השני מסתכל ומסתובב, הראשון משנה משהו אחד. מוצאים מה השתנה?
import { h, clear, btn, buzz, HAPTIC, passPhone, makeTimer } from '../core/ui.js';
import { name, g } from '../core/gender.js';

export const LOOK = 20; // שניות להסתכל לפני שמסתובבים
export const GUESS = 45; // שניות למצוא

export const IDEAS = [
  'להזיז כוס למקום אחר',
  'להפוך פריט אחד על השולחן',
  'להוריד או להוסיף פריט קטן',
  'להחליף בין שני פריטים',
  'לשנות משהו קטן בבגדים או בשיער',
  'להזיז כרית או כיסא',
];

export function changedResult(rounds) {
  // rounds: [{ changer, found }]
  const score = [0, 0];
  const entries = [];
  rounds.forEach(({ changer, found }) => {
    const finder = 1 - changer;
    if (found) { score[finder] += 1; entries.push({ p: changer, sips: 3, reason: 'מצאו לך את השינוי' }); }
    else { score[changer] += 1; entries.push({ p: finder, sips: 3, reason: 'לא מצאת מה השתנה', alt: true }); }
  });
  const winner = score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1;
  return { winner, entries };
}

export default {
  id: 'changed',
  emoji: '🔍',
  title: 'מה השתנה?',
  desc: 'מסתכלים על השולחן, מסתובבים, השני משנה משהו אחד. מוצאים מה השתנה',
  start(ctx) {
    const root = ctx.root;
    const first = ctx.starter();
    const rounds = [];
    let photoUrl = null;
    ctx.addCleanup(() => { if (photoUrl) URL.revokeObjectURL(photoUrl); });

    function photoInput(onPhoto) {
      const input = h('input', { type: 'file', accept: 'image/*', capture: 'environment', style: { display: 'none' } });
      ctx.on(input, 'change', () => {
        const f = input.files && input.files[0];
        if (!f) return;
        if (photoUrl) URL.revokeObjectURL(photoUrl);
        photoUrl = URL.createObjectURL(f);
        onPhoto(photoUrl);
      });
      return input;
    }

    function step(html) {
      clear(root);
      root.append(html);
    }

    function round(changer) {
      return new Promise((resolve) => {
        const finder = 1 - changer;
        if (photoUrl) { URL.revokeObjectURL(photoUrl); photoUrl = null; }
        const preview = h('div');
        const input = photoInput((url) => {
          clear(preview);
          preview.append(h('img', { src: url, alt: 'התמונה לפני', style: { width: '100%', borderRadius: '14px' } }));
          go.textContent = 'יש תמונה, ממשיכים ▶';
        });
        const go = btn('בלי תמונה, ממשיכים ▶', look, 'primary huge block');
        step(h('div', { class: 'card stack center' },
          h('h2', null, `${name(changer)} ${g(changer, 'משנה', 'משנה')}, ${name(finder)} ${g(finder, 'מחפש', 'מחפשת')}`),
          h('p', null, `${name(changer)}, ${g(changer, 'צלם', 'צלמי')} את השולחן או את עצמך לפני השינוי. התמונה תעזור לבדוק בסוף.`),
          input, preview,
          btn('📷 לצלם', () => input.click(), 'block'),
          go));

        function look() {
          const timer = makeTimer(ctx, LOOK, { onEnd: turn });
          step(h('div', { class: 'card stack center' },
            h('div', { class: 'bigword' }, '👀'),
            h('p', null, `${name(finder)}, ${g(finder, 'תסתכל', 'תסתכלי')} טוב על השולחן ועל ${name(changer)}. בעוד ${LOOK} שניות ${g(finder, 'מסתובב', 'מסתובבת')}.`),
            timer.el,
            btn('ראיתי מספיק ▶', () => { timer.stop(); turn(); }, 'block')));
          timer.start();
        }

        function turn() {
          buzz(HAPTIC.ok);
          const idea = IDEAS[Math.floor(Math.random() * IDEAS.length)];
          step(h('div', { class: 'card stack center' },
            h('div', { class: 'bigword' }, '🙈'),
            h('p', null, `${name(finder)}, ${g(finder, 'תסתובב', 'תסתובבי')} עכשיו.`),
            h('p', null, `${name(changer)}, ${g(changer, 'שנה', 'שני')} דבר אחד בשקט. רעיון: ${idea}.`),
            btn('שיניתי, אפשר להסתכל ✅', hunt, 'primary huge block')));
        }

        function hunt() {
          const timer = makeTimer(ctx, GUESS, { onEnd: () => judge() });
          step(h('div', { class: 'card stack center' },
            h('div', { class: 'bigword' }, '🔍'),
            h('p', null, `${name(finder)}, מה השתנה? ${g(finder, 'תגיד', 'תגידי')} בקול.`),
            timer.el,
            btn('אמרתי, לבדוק ▶', () => { timer.stop(); judge(); }, 'primary huge block')));
          timer.start();
        }

        function judge() {
          step(h('div', { class: 'card stack center' },
            h('h2', null, `${name(changer)}, ${name(finder)} ${g(finder, 'צדק', 'צדקה')}?`),
            photoUrl ? h('img', { src: photoUrl, alt: 'התמונה לפני', style: { width: '100%', borderRadius: '14px' } }) : null,
            photoUrl ? h('p', { class: 'small muted' }, 'ככה זה נראה לפני') : null,
            btn(`${g(finder, 'מצא', 'מצאה')} 🎯`, () => { rounds.push({ changer, found: true }); resolve(); }, 'primary huge block'),
            btn(`לא ${g(finder, 'מצא', 'מצאה')} 🙈`, () => { rounds.push({ changer, found: false }); resolve(); }, 'block')));
        }
      });
    }

    async function run() {
      await round(first);
      if (!ctx.alive) return;
      await round(1 - first);
      if (!ctx.alive) return;
      const res = changedResult(rounds);
      ctx.finish({ title: 'מה השתנה?', winner: res.winner, entries: res.entries });
    }

    step(h('div', { class: 'card stack center' },
      h('div', { class: 'bigword' }, '🔍'),
      h('p', null, 'אחד מסתכל טוב על השולחן, מסתובב, והשני משנה משהו אחד קטן. יש 45 שניות למצוא מה השתנה. אפשר לצלם לפני, כדי לבדוק בסוף.'),
      h('p', { class: 'small muted' }, 'שני סיבובים, כל אחד משנה פעם אחת.'),
      btn('מתחילים 🔍', run, 'primary huge block')));
  },
};
