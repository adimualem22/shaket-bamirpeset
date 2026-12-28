// Service Worker קליל: שומר את כל האפליקציה במטמון לעבודה גם בלי רשת
const VERSION = 'shaket-v4.5.0';
const ASSETS = [
  './',
  './css/styles.css',
  './js/w3/photo.js',
  './js/core/ours.js',
  './models/ph/index.json',
  './models/ph/m_idle.webp',
  './models/ph/f_idle.webp',
  './css/theme.css',
  './fonts/rubik-hebrew-400-normal.woff2',
  './fonts/rubik-hebrew-700-normal.woff2',
  './fonts/rubik-hebrew-900-normal.woff2',
  './fonts/rubik-latin-400-normal.woff2',
  './fonts/rubik-latin-700-normal.woff2',
  './fonts/rubik-latin-900-normal.woff2',
  './fonts/suez-one-hebrew-400-normal.woff2',
  './fonts/suez-one-latin-400-normal.woff2',
  './icons/apple-touch-icon.png',
  './icons/favicon-48.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/icon-maskable.svg',
  './icons/icon.svg',
  './index.html',
  './js/app.js',
  './js/core/avatar.js',
  './js/core/back.js',
  './js/core/bedroom.js',
  './js/core/custom.js',
  './js/core/deck.js',
  './js/core/engine.js',
  './js/core/gender.js',
  './js/core/journey.js',
  './js/core/sfx.js',
  './js/core/stage3d.js',
  './js/core/store.js',
  './js/core/summary.js',
  './js/core/ui.js',
  './js/core/drop.js',
  './js/core/mission.js',
  './js/data/lips.js',
  './js/data/telepathy.js',
  './js/data/pulse.js',
  './js/data/touchwhat.js',
  './js/data/mission.js',
  './js/data/lastline.js',
  './js/games/lips.js',
  './js/games/barman.js',
  './js/games/tictac.js',
  './js/games/snakes.js',
  './js/games/sumo.js',
  './js/games/lastline.js',
  './js/games/heist.js',
  './js/games/telepathy.js',
  './js/games/touchwhat.js',
  './js/games/pulse.js',
  './js/games/mission.js',
  './js/data/auction.js',
  './js/data/backdraw.js',
  './js/data/bedroom.js',
  './js/data/bottle.js',
  './js/data/drawing.js',
  './js/data/escape.js',
  './js/data/forehead.js',
  './js/data/journey.js',
  './js/data/knowme.js',
  './js/data/looks.js',
  './js/data/reverse.js',
  './js/data/scale.js',
  './js/data/taboo.js',
  './js/data/trivia.js',
  './js/data/typing.js',
  './js/data/vouchers.js',
  './js/games/auction.js',
  './js/games/backdraw.js',
  './js/games/balloon.js',
  './js/games/battleship.js',
  './js/games/blindmaze.js',
  './js/games/bottle.js',
  './js/games/brim.js',
  './js/games/catmouse.js',
  './js/games/clock.js',
  './js/games/drawing.js',
  './js/games/escape.js',
  './js/games/fishing.js',
  './js/games/forehead.js',
  './js/games/halves.js',
  './js/games/highlow.js',
  './js/games/hockey.js',
  './js/games/horses.js',
  './js/games/hotcold-flat.js',
  './js/games/hotcold.js',
  './js/games/index.js',
  './js/games/kit.js',
  './js/games/knowme.js',
  './js/games/mines.js',
  './js/games/penalty.js',
  './js/games/poison.js',
  './js/games/reflex.js',
  './js/games/reverse.js',
  './js/games/roulette.js',
  './js/games/scale.js',
  './js/games/simon.js',
  './js/games/steady.js',
  './js/games/taboo.js',
  './js/games/tower.js',
  './js/games/tray.js',
  './js/games/trivia.js',
  './js/games/truths.js',
  './js/games/tug.js',
  './js/games/twister.js',
  './js/games/typing.js',
  './js/games/wire.js',
  './js/vendor/three.js',
  './js/w3/assets.js',
  './js/w3/people.js',
  './js/w3/person.js',
  './js/w3/world.js',
  './manifest.json',
  './models/world.dat',
];

// קבצי הדמויות: מטמון נפרד שנשאר גם אחרי עדכון גרסה. ברירת המחדל יורדת בהתקנה, השאר כשלובשים אותו.
// שיניתם קבצים ב־models/p או models/t? להעלות את המספר כאן.
const MODELS = 'shaket-models-1';
const CORE = [
  './models/p/index.json',
  './models/p/head_m.dat',
  './models/p/body_m.dat',
  './models/p/low-poly_m.dat',
  './models/p/eyelashes01_m.dat',
  './models/p/teeth_front_m.dat',
  './models/p/eyebrow001_m.dat',
  './models/p/short02_m.dat',
  './models/p/male_casualsuit03_m.dat',
  './models/p/shoes05_m.dat',
  './models/p/eye_brown.webp',
  './models/p/eyelashes01.webp',
  './models/p/teeth_front.webp',
  './models/p/eyebrow001.webp',
  './models/p/short02.webp',
  './models/p/male_casualsuit03.webp',
  './models/p/shoes05.webp',
  './models/p/skin_young_caucasian_male.webp',
  './models/p/skin_young_african_male.webp',
  './models/p/mask_beard.webp',
  './models/p/head_f.dat',
  './models/p/body_f.dat',
  './models/p/low-poly_f.dat',
  './models/p/eyelashes01_f.dat',
  './models/p/teeth_front_f.dat',
  './models/p/eyebrow010_f.dat',
  './models/p/long01_f.dat',
  './models/p/toigo_halter_dress_knee_length_f.dat',
  './models/p/toigo_mj_cloth_shoes_f.dat',
  './models/p/eyebrow010.webp',
  './models/p/long01.webp',
  './models/p/toigo_halter_dress_knee_length.webp',
  './models/p/toigo_mj_cloth_shoes.webp',
  './models/p/skin_young_caucasian_female.webp',
  './models/p/skin_young_african_female.webp',
  './models/p/mask_lips.webp',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' עוקף את מטמון הדפדפן, כדי שגרסה חדשה לא תישמר עם קבצים ישנים
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => caches.open(MODELS))
    .then((c) => Promise.all(CORE.map((u) => c.match(u).then((hit) => hit || c.add(new Request(u, { cache: 'reload' }))))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== MODELS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put('./index.html', copy));
          return res;
        })
        .catch(() => caches.match('./index.html', { ignoreSearch: true })),
    );
    return;
  }
  if (/\/models\/[pt]\//.test(url.pathname)) {
    e.respondWith(caches.open(MODELS).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; }))));
    return;
  }
  // stale-while-revalidate
  e.respondWith(
    caches.open(VERSION).then((cache) => cache.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req)
        .then((res) => {
          if (res && res.ok) cache.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })),
  );
});
