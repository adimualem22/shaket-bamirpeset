// חדר השינה: הסכם מיטה (כן/אולי/לא) ושלבי הלילה המודרכים.
// lvl: 1 = 🕯️ עדין · 2 = 🔥 חם · 3 = 🌋 לוהט

export const LEVELS = [
  { lvl: 1, emoji: '🕯️', name: 'עדין' },
  { lvl: 2, emoji: '🔥', name: 'חם' },
  { lvl: 3, emoji: '🌋', name: 'לוהט' },
];

export const ACTIONS = [
  { id: 'eyes', lvl: 1, emoji: '👁️', t: 'מבט בעיניים ארוך ושקט' },
  { id: 'kiss', lvl: 1, emoji: '💋', t: 'נשיקות ארוכות ואיטיות' },
  { id: 'caress', lvl: 1, emoji: '🪶', t: 'ליטוף איטי של הגוף' },
  { id: 'massage', lvl: 1, emoji: '💆', t: 'עיסוי בשמן' },
  { id: 'whisper', lvl: 1, emoji: '🗣️', t: 'לחישות באוזן' },
  { id: 'shower', lvl: 1, emoji: '🚿', t: 'מקלחת משותפת' },
  { id: 'lingerie', lvl: 1, emoji: '👙', t: 'ללבוש משהו מיוחד ולהראות' },
  { id: 'neck', lvl: 2, emoji: '😘', t: 'נשיקות בצוואר ובעורף' },
  { id: 'undress', lvl: 2, emoji: '👕', t: 'להפשיט אחד את השני לאט' },
  { id: 'strip', lvl: 2, emoji: '💃', t: 'סטריפטיז פרטי' },
  { id: 'tease', lvl: 2, emoji: '😈', t: 'פיתוי ואסור לגעת חזרה' },
  { id: 'blindfold', lvl: 2, emoji: '🙈', t: 'עיניים קשורות' },
  { id: 'ice', lvl: 2, emoji: '🧊', t: 'קרח, שוקולד חם או נוצה על הגוף' },
  { id: 'bite', lvl: 2, emoji: '🦷', t: 'נשיכות עדינות' },
  { id: 'dirty_talk', lvl: 2, emoji: '🔥', t: 'שיחה מלוכלכת בלחישה' },
  { id: 'mirror', lvl: 2, emoji: '🪞', t: 'מול מראה' },
  { id: 'oral_give', lvl: 3, emoji: '👄', t: 'לפנק בפה' },
  { id: 'oral_get', lvl: 3, emoji: '✨', t: 'לקבל פינוק בפה' },
  { id: 'control', lvl: 3, emoji: '🎛️', t: 'אחד שולט והשני מציית' },
  { id: 'roleplay', lvl: 3, emoji: '🎭', t: 'משחק תפקידים' },
  { id: 'edge', lvl: 3, emoji: '⏳', t: 'קרוב ועוצרים, שוב ושוב' },
  { id: 'fantasy', lvl: 3, emoji: '💭', t: 'לממש פנטזיה' },
  { id: 'position', lvl: 3, emoji: '🔄', t: 'לנסות תנוחה חדשה' },
  { id: 'quiet', lvl: 3, emoji: '🤫', t: 'הכול בשקט מוחלט' },
];

// need: אילו פעולות מההסכם חייבות להיות "לא־לא" כדי שהשלב ייכנס.
// swap: אחרי שהראשון סיים, מחליפים תפקידים. תבניות: {d}=מבצע/ת, {r}=מקבל/ת.
export const STEPS = [
  { id: 'breathe', lvl: 1, need: [], both: true, emoji: '🌬️', title: 'נושמים יחד', sec: 60,
    text: 'יושבים קרוב. מבט בעיניים, בלי מילים ובלי נגיעות. נושמים באותו קצב. הלילה אף אחד לא ממהר.' },
  { id: 'kiss', lvl: 1, need: ['kiss'], both: true, emoji: '💋', title: 'נשיקות איטיות', sec: 90,
    text: 'רק שפתיים. לאט, בלי ידיים, כאילו זו הנשיקה הראשונה שלכם.' },
  { id: 'caress', lvl: 1, need: ['caress'], swap: true, emoji: '🪶', title: 'ליטוף', sec: 60,
    text: '{d} מלטף[d:|ת] את {r} בקצות האצבעות: ידיים, זרועות, פנים, צוואר. {r} עוצם[r:|ת] עיניים ורק מרגיש[r:|ה].' },
  { id: 'whisper', lvl: 1, need: ['whisper'], swap: true, emoji: '🗣️', title: 'לחישה באוזן', sec: 45,
    text: '{d} לוחש[d:|ת] ל{r} באוזן מה {d} רוצה שיקרה הלילה. {r} לא עונה במילים, רק בנשימה.' },
  { id: 'neck', lvl: 2, need: ['neck'], swap: true, emoji: '😘', title: 'נשיקות בצוואר', sec: 90,
    text: '{d} מנשק[d:|ת] את הצוואר והעורף של {r}, לאט. {r} לא נוגע[r:|ת] בחזרה.' },
  { id: 'massage', lvl: 2, need: ['massage'], swap: true, emoji: '💆', title: 'עיסוי', sec: 120,
    text: '{d} מעסה את {r} בשמן: גב, כתפיים, ירכיים. {r} שוכב[r:|ת] ומרפה, בלי לדבר.' },
  { id: 'undress', lvl: 2, need: ['undress'], swap: true, emoji: '👕', title: 'פריט אחד, לאט', sec: 90,
    text: '{d} מסיר[d:|ה] פריט לבוש אחד מ{r}, לאט מאוד, ומנשק[d:|ת] כל מקום שנחשף. {r} לא עוזר[r:|ת].' },
  { id: 'tease', lvl: 2, need: ['tease'], swap: true, emoji: '😈', title: 'אסור לגעת חזרה', sec: 60,
    text: '{d} מפתה את {r} בנגיעות קלות, ו{r} חייב[r:|ת] להישאר שקט[r:|ה] ולא לגעת חזרה. מי שנשבר[r:|ת] מפסיד[r:|ה].' },
  { id: 'blindfold', lvl: 2, need: ['blindfold'], swap: true, emoji: '🙈', title: 'עיניים קשורות', sec: 90,
    text: '{r} עם עיניים קשורות (צעיף, חולצה). {d} בוחר[d:|ת] מה קורה, ו{r} מנחש[r:|ת] איפה הנגיעה הבאה.' },
  { id: 'mirror', lvl: 2, need: ['mirror'], both: true, emoji: '🪞', title: 'מול המראה', sec: 60,
    text: 'עומדים מול מראה. מסתכלים אחד על השני דרכה, ונוגעים לאט.' },
  { id: 'strip', lvl: 3, need: ['strip'], swap: true, emoji: '💃', title: 'מופע פרטי', sec: 90,
    text: '{d} מפשיט[d:|ה] את עצמ[d:ו|ה] לאט מול {r}, ו{r} רק מסתכל[r:|ת]. אסור לגעת עד שהשיר נגמר.' },
  { id: 'ice', lvl: 3, need: ['ice'], swap: true, emoji: '🧊', title: 'חושים', sec: 90,
    text: '{d} עובר[d:|ת] עם קרח, נוצה או שוקולד חם על הגוף של {r}, ואחר כך מנשק[d:|ת] את אותם מקומות.' },
  { id: 'dirty', lvl: 3, need: ['dirty_talk'], both: true, emoji: '🔥', title: 'שיחה מלוכלכת', sec: 90,
    text: 'בלחישה בלבד: כל אחד אומר מה הוא רוצה לעשות עכשיו, ובתורו השני מוסיף עוד אחד.' },
  { id: 'fantasy', lvl: 3, need: ['fantasy'], special: 'fantasy', emoji: '💭', title: 'פנטזיה סודית', sec: 0,
    text: 'כל אחד כותב פנטזיה אחת בסוד, ואז חושפים שתיהן. בוחרים יחד מה מממשים הלילה.' },
  { id: 'oral', lvl: 3, need: ['oral_give', 'oral_get'], swap: true, emoji: '👄', title: 'פינוק', sec: 150,
    text: '{d} מפנק[d:|ת] את {r}, בלי למהר. {r} מנחה בלחישה או בנשימה. אחרי הטיימר מחליפים.' },
  { id: 'edge', lvl: 3, need: ['edge'], swap: true, emoji: '⏳', title: 'קרוב ועוצרים', sec: 120,
    text: '{d} מביא[d:|ה] את {r} קרוב ועוצר[d:|ת]. שלוש פעמים. {r} מצביע[r:|ה] כשמוכן[r:|ה] לעצירה.' },
];

// חישוב הצעדים שנכנסים לפי ההסכם והרמה
export function planSteps(agree, startLvl) {
  const ok = (id) => !!agree[id];
  return STEPS.filter((s) => s.lvl >= startLvl && s.need.every(ok));
}

// שאלות ללבבות לפנטזיה / תחילת נשימה — מוגרלות כדי שלא יחזרו בין ערבים
export const WHISPER_PROMPTS = [
  'משהו שאני אוהב/ת בגוף שלך ולא אמרתי מספיק',
  'איפה הכי אני רוצה שתיגע/י בי עכשיו',
  'מה אני רוצה שנעשה בדקות הקרובות',
  'הרגע הכי חם שלנו, לפי מה שאני זוכר/ת',
  'מה אני רוצה שיקרה אחרי הטיימר הבא',
  'מילה אחת שמתארת איך אני מרגיש/ה עכשיו',
];
