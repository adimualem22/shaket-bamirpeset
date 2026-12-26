// אפשרויות העיצוב של הדמויות (בלי תלות בתלת־ממד).
// פריט: [מזהה הקובץ ב־models/p, שם, דגלים]. דגלים: d = מכסה גם את הרגליים (שמלה, חליפה), b = החלק התחתון נצבע לחוד, n = בלי החלפת צבע
export const SKINS = ['#f3cfb4', '#e3b48f', '#c98f66', '#9a6440', '#6b4129', '#eec2a2', '#d6a17a', '#b3794f'];
export const TONES = [0.04, 0.2, 0.42, 0.68, 0.95, 0.12, 0.3, 0.55];
export const HAIR_COLORS = ['#17110f', '#43281a', '#80502b', '#d8a448', '#b23a1e', '#6a4be0', '#ff6fae', '#dcdce4', '#2b1a12', '#5f3a20', '#a8743c', '#efd08a', '#7d1f2c', '#8c8c94', '#1f6fd0', '#1f9a7a'];
export const TOPS = ['#2f8fe6', '#ff5c93', '#1fb889', '#ffb42e', '#8b45e8', '#e52a4b', '#f1ede4', '#20243c', '#0f0f14', '#7d1f2c', '#0f6b5c', '#c8a27a', '#f47b3c', '#8f96a3', '#f3c6cf', '#1d3f8f'];
export const BOTTOMS = ['#27407a', '#1d1d26', '#6e4a2b', '#8a2450', '#256b57', '#d9d2c4', '#5f7fb0', '#8f96a3', '#c9a77c', '#b3202f'];
export const HAIR_DARK = [9, 1, 2, 4, 12, 6, 5, 14, 0]; // צבעים שנראים אמיתיים על שיער כהה בתמונה
export const ORIG = -1; // הצבע המקורי של הבד
export const EYES = ['#5a3a22', '#5f7d4a', '#4f86b8', '#8b959b'];
export const EYE_TEX = ['brown', 'green', 'blue', 'grey'];

export const LOOKS = {
  m: {
    hs: [['short02', 'צד'], ['short01', 'מסודר'], ['short04', 'קצוץ'], ['culturalibre_hair_05', 'שכבות'], ['cortu_short_messy_hair', 'פרוע'], ['afro01', 'סמיך'], ['faydaen_hair_1', 'פרוע ארוך'], ['long01', 'ארוך חלק'], ['ponytail01', 'קוקו'], ['bald', 'קירח']],
    fh: [['none', 'חלק'], ['stubble', 'זיפים'], ['short', 'זקן קצר'], ['beard_goatee', 'צרפתי'], ['beard_short', 'זקן מלא'], ['rehmanpolanski_moustache_viking', 'שפם'], ['rehmanpolanski_beard_viking', 'ויקינג']],
    tp: [['male_casualsuit04', 'טי־שירט וג׳ינס', 'db'], ['male_casualsuit03', 'מכופתרת וג׳ינס', 'db'], ['male_casualsuit05', 'ז׳קט וג׳ינס', 'db'], ['male_casualsuit02', 'ארוכה וג׳ינס', 'db'], ['male_elegantsuit01', 'חליפה', 'db'], ['male_casualsuit01', 'ג׳ינס על ג׳ינס', 'd'], ['male_worksuit01', 'אוברול', 'dn'], ['elvs_crude_t-shirt_male', 'טי־שירט', ''], ['namuhekam_male_polo_shirt', 'פולו', ''], ['toigo_fisherman_sweater', 'סריג', ''], ['mindfront_kimono', 'חלוק', 'd']],
    lg: [['toigo_wool_pants', 'מכנסיים'], ['cortu_cargo_pants', 'קרוע'], ['rehmanpolanski_viking_pants', 'רכיבה']],
    sh: [['shoes05', 'סניקרס'], ['shoes06', 'ספורט'], ['shoes02', 'שטח'], ['shoes01', 'עור חום'], ['shoes03', 'שחורות'], ['shoes04', 'אלגנט'], ['toigo_ankle_boots_male', 'מגפונים'], ['rehmanpolanski_viking_boots', 'מגפיים'], ['none', 'יחף']],
  },
  f: {
    hs: [['long01', 'ארוך'], ['ponytail01', 'קוקו'], ['braid01', 'צמה'], ['faydaen_hair_1', 'אסוף פרוע'], ['toigo_blunt_bob', 'ישר'], ['toigo_blunt_bob_with_bangs', 'פוני'], ['toigo_curled_under_bob', 'קארה מעוגל'], ['toigo_inverted_bob', 'קארה אלכסון'], ['toigo_curled_under_bob_with_bangs', 'מעוגל ופוני'], ['toigo_inverted_bob_with_bangs', 'אלכסון ופוני'], ['cortu_straight_bangs', 'ארוך ופוני'], ['cortu_strawberry_cloud_hair', 'מתולתל'], ['cortu_shaggy_green_hair', 'שאגי'], ['afro01', 'קצר סמיך'], ['short04', 'קצוץ']],
    tp: [['toigo_halter_dress_knee_length', 'שמלת קולר', 'd'], ['toigo_halter_dress_midi', 'שמלת מידי', 'd'], ['toigo_halter_dress_with_fluted_skirt', 'שמלת ערב', 'd'], ['toigo_shift_dress', 'שמלה קטנה', 'd'], ['toigo_cut_out_dress', 'מיני נמר', 'd'], ['toigo_strapless_ruffle_top_dress', 'סטרפלס', 'd'], ['toigo_camisole_dress_with_full_skirt', 'שמלה מסתובבת', 'd'], ['toigo_bodice_dress_with_lace_ruffle_skirt', 'תחרה', 'd'], ['toigo_keyhole_neck_dress', 'זברה', 'd'], ['toigo_dress_with_tiered_skirt', 'קומות', 'd'], ['female_elegantsuit01', 'חולצה וחצאית', 'db'], ['female_casualsuit01', 'טי־שירט וג׳ינס', 'db'], ['female_casualsuit02', 'טי־שירט ושורט', 'db'], ['female_sportsuit01', 'ספורט', 'db'], ['mindfront_kimono', 'קימונו', 'd'], ['joepal_crude_t-shirt_female', 'טי־שירט', ''], ['toigo_camisole_top', 'גופייה', ''], ['toigo_keyhole_tank_top', 'גופיית נמר', ''], ['toigo_turtleneck_halter_top', 'קולר', ''], ['toigo_bodice-style_top', 'מחוך', ''], ['toigo_fisherman_sweater', 'סריג', ''], ['culturalibre_heroine_suit_2', 'גיבורת־על', 'dn']],
    lg: [['toigo_wool_pants', 'מכנסיים'], ['cortu_jeans_shorts', 'שורט ג׳ינס'], ['toigo_tiered_mini_skirt', 'מיני'], ['toigo_skirt_with_lace_ruffle', 'חצאית תחרה'], ['toigo_long_full_skirt', 'חצאית ארוכה']],
    sh: [['toigo_mj_cloth_shoes', 'בובה'], ['toigo_ankle_boots_female', 'מגפונים'], ['shoes05', 'סניקרס'], ['shoes06', 'ספורט'], ['shoes02', 'שטח'], ['culturalibre_heroine_boots_1', 'מגפי ירך'], ['none', 'יחפה']],
  },
};
const ACC = [['none', 'בלי'], ['glasses', 'משקפיים'], ['shades', 'שמש'], ['crown', 'כתר'], ['party', 'כובע מסיבה'], ['devil', 'שטן'], ['halo', 'מלאך'], ['cat', 'אוזני חתול'], ['culturalibre_hero_mask_3', 'מסכה'], ['culturalibre_hero_mask_4', 'עטלף']];
export const ACCS = { m: ACC, f: [ACC[0], ['flower', 'פרח'], ...ACC.slice(1)] };
const flags = (sex, tp) => (LOOKS[sex].tp.find(([k]) => k === tp) || [])[2] || '';
export const coversLegs = (sex, av) => flags(sex, av.tp).includes('d');
export const canTintTop = (sex, av) => !flags(sex, av.tp).includes('n');
export const canTintBottom = (sex, av) => !coversLegs(sex, av) || flags(sex, av.tp).includes('b');

export function defaultLook(sex) {
  return sex === 'f'
    ? { skin: 5, eye: 0, hs: 'long01', hc: 2, tp: 'toigo_halter_dress_knee_length', top: 5, lg: 'toigo_wool_pants', bot: 1, sh: 'toigo_mj_cloth_shoes', acc: 'none' }
    : { skin: 1, eye: 0, hs: 'short02', hc: 1, fh: 'stubble', tp: 'male_casualsuit03', top: 0, lg: 'toigo_wool_pants', bot: 0, sh: 'shoes05', acc: 'none' };
}
// עיצובים שנשמרו בגרסאות קודמות עוברים לפריט הכי דומה
const OLD = {
  m: { hs: { short: 'short02', messy: 'cortu_short_messy_hair', spiky: 'short01', beard: 'short02', mohawk: 'short04', cowboy: 'short02', long: 'faydaen_hair_1', bun: 'ponytail01', curly: 'afro01' }, tp: { tee: 'male_casualsuit04', shirt: 'male_casualsuit03', suit: 'male_elegantsuit01', vest: 'male_casualsuit05', tank: 'elvs_crude_t-shirt_male', hoodie: 'toigo_fisherman_sweater' }, lg: { cargo: 'cortu_cargo_pants' } },
  f: { hs: { long: 'long01', pony: 'ponytail01', bob: 'toigo_blunt_bob', updo: 'braid01', sleek: 'toigo_inverted_bob', side: 'faydaen_hair_1', mohawk: 'short04', witch: 'long01', short: 'toigo_curled_under_bob', bun: 'ponytail01', curly: 'cortu_strawberry_cloud_hair' }, tp: { dress: 'toigo_halter_dress_knee_length', tee: 'female_casualsuit01', crop: 'female_sportsuit01', tank: 'toigo_camisole_top', blazer: 'female_elegantsuit01', witch: 'toigo_halter_dress_with_fluted_skirt' }, lg: {} },
};
export function normLook(sex, av) {
  const d = defaultLook(sex); const a = { ...d, ...(av || {}) }; const L = LOOKS[sex]; const o = OLD[sex];
  const has = (list, v) => list.some(([k]) => k === v);
  if (sex === 'm' && (av?.hs === 'beard' || av?.acc === 'beard')) a.fh = 'short';
  if (!has(L.hs, a.hs)) a.hs = o.hs[a.hs] || d.hs;
  if (!has(L.tp, a.tp)) a.tp = o.tp[a.tp] || d.tp;
  if (!has(L.lg, a.lg)) a.lg = o.lg[a.lg] || d.lg;
  if (!has(L.sh, a.sh)) a.sh = d.sh;
  if (L.fh) { if (!has(L.fh, a.fh)) a.fh = d.fh; } else delete a.fh;
  if (!has(ACCS[sex], a.acc)) a.acc = 'none';
  const idx = (v, arr, def, min = 0) => (Number.isInteger(v) && v >= min && v < arr.length ? v : def);
  a.skin = idx(a.skin, SKINS, d.skin); a.eye = idx(a.eye, EYES, d.eye); a.hc = idx(a.hc, HAIR_COLORS, d.hc); a.top = idx(a.top, TOPS, d.top, ORIG); a.bot = idx(a.bot, BOTTOMS, d.bot, ORIG);
  return a;
}
