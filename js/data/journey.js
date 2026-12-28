// מצב מסע: 5 שלבים מתגברים במרפסת.
// כל משחק מופיע בשלב אחד בדיוק, והמסע עובר בכולם. משחק חדש? להוסיף אותו לשלב אחד כאן, והמפה מתארכת לבד.
export const STAGES = [
  {
    name: 'רגוע וחימום',
    emoji: '🌙',
    heat: 'calm',
    desc: 'מתיישבים, מוזגים, צוחקים קצת.',
    games: ['forehead', 'trivia', 'steady', 'horses', 'simon', 'scale', 'halves', 'lips', 'barman'],
  },
  {
    name: 'תחרותי ואגרסיבי',
    emoji: '⚔️',
    heat: 'comp',
    desc: 'עכשיו זה אישי. רצפים, נקמות, בלי רחמים.',
    games: ['taboo', 'clock', 'typing', 'tower', 'battleship', 'penalty', 'hockey', 'highlow', 'mission', 'tictac', 'snakes', 'sumo'],
  },
  {
    name: 'כאוס שיכור',
    emoji: '🌀',
    heat: 'mix',
    chaos: true,
    desc: 'הפתעות בר כל שני סיבובים. הכול מעורבב.',
    games: ['brim', 'balloon', 'roulette', 'reflex', 'escape', 'tug', 'fishing', 'tray', 'lastline', 'heist'],
  },
  {
    name: 'קרוב ומפלירטט',
    emoji: '💞',
    heat: 'spicy',
    desc: 'הכיסאות מתקרבים, התוכן מתחמם.',
    games: ['reverse', 'drawing', 'wire', 'mines', 'poison', 'catmouse', 'blindmaze', 'telepathy', 'touchwhat'],
  },
  {
    name: 'סף רתיחה',
    emoji: '🔥',
    heat: 'spicy',
    vouchers: true,
    desc: 'מחרמן במרפסת + ציד שוברים לחדר: כל ניצחון = שובר לכספת.',
    games: ['twister', 'knowme', 'truths', 'hotcold', 'bottle', 'backdraw', 'auction', 'pulse'],
  },
];
STAGES.forEach((s) => { s.rounds = s.games.length; });
