// אפשרויות העיצוב של הדמויות (בלי תלות בתלת־ממד)
export const SKINS = ['#ffdcc0', '#f2c49b', '#d9a273', '#a9724a', '#6d4530'];
export const HAIR_COLORS = ['#17110f', '#43281a', '#80502b', '#d8a448', '#b23a1e', '#6a4be0', '#ff6fae', '#dcdce4'];
export const TOPS = ['#2f8fe6', '#ff5c93', '#1fb889', '#ffb42e', '#8b45e8', '#e52a4b', '#f1ede4', '#20243c'];
export const BOTTOMS = ['#27407a', '#1d1d26', '#6e4a2b', '#8a2450', '#256b57', '#d9d2c4'];

export const LOOKS = {
  m: {
    hs: [['short', 'מסודר'], ['messy', 'פרוע'], ['spiky', 'קוצים'], ['beard', 'זקן'], ['mohawk', 'מוהוק'], ['bald', 'קירח'], ['cowboy', 'בוקר']],
    tp: [['tee', 'טי־שירט'], ['shirt', 'מכופתרת'], ['suit', 'חליפה'], ['vest', 'רוקר'], ['tank', 'גופייה'], ['hoodie', 'קפוצ׳ון']],
    lg: [['jeans', 'ג׳ינס'], ['suit', 'מחויט'], ['ripped', 'קרוע'], ['cargo', 'דגמ״ח'], ['shorts', 'קצר'], ['swim', 'בגד ים']],
  },
  f: {
    hs: [['long', 'ארוך'], ['pony', 'קוקו'], ['bob', 'קארה'], ['updo', 'אסוף'], ['sleek', 'חלק'], ['side', 'צד'], ['mohawk', 'מוהוק'], ['witch', 'מכשפה']],
    tp: [['dress', 'שמלה'], ['tee', 'טי־שירט'], ['crop', 'ז׳קט קצר'], ['tank', 'גופייה'], ['blazer', 'בלייזר'], ['witch', 'שמלת קסם']],
    lg: [['pants', 'צמוד'], ['ripped', 'קרוע'], ['suit', 'מחויט'], ['cargo', 'דגמ״ח']],
  },
};
export const ACCS = [['none', 'בלי'], ['glasses', 'משקפיים'], ['shades', 'שמש'], ['crown', 'כתר'], ['party', 'כובע מסיבה'], ['flower', 'פרח']];
export const DRESS = new Set(['dress', 'witch']);

export function defaultLook(sex) {
  return sex === 'f'
    ? { skin: 1, hs: 'long', hc: 2, tp: 'dress', top: 5, lg: 'pants', bot: 1, acc: 'none' }
    : { skin: 1, hs: 'short', hc: 1, tp: 'shirt', top: 0, lg: 'jeans', bot: 0, acc: 'none' };
}
// עיצובים שנשמרו בגרסה הקודמת עוברים לערכים החדשים
const OLD_HS = { m: { long: 'messy', bun: 'spiky', curly: 'messy' }, f: { short: 'sleek', bun: 'updo', curly: 'side', bald: 'sleek' } };
export function normLook(sex, av) {
  const d = defaultLook(sex);
  const a = { ...d, ...(av || {}) };
  const L = LOOKS[sex];
  const has = (list, v) => list.some(([k]) => k === v);
  if (a.acc === 'beard') { if (sex === 'm') a.hs = 'beard'; a.acc = 'none'; }
  if (!has(L.hs, a.hs)) a.hs = OLD_HS[sex][a.hs] || d.hs;
  if (!has(L.tp, a.tp)) a.tp = d.tp;
  if (!has(L.lg, a.lg)) a.lg = d.lg;
  if (!has(ACCS, a.acc)) a.acc = 'none';
  const idx = (v, arr, def) => (Number.isInteger(v) && v >= 0 && v < arr.length ? v : def);
  a.skin = idx(a.skin, SKINS, d.skin); a.hc = idx(a.hc, HAIR_COLORS, d.hc); a.top = idx(a.top, TOPS, d.top); a.bot = idx(a.bot, BOTTOMS, d.bot);
  return a;
}
export const wearsDress = (av) => DRESS.has(av.tp);
