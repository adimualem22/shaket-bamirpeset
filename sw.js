// Service Worker קליל: שומר את כל האפליקציה במטמון לעבודה גם בלי רשת
const VERSION = 'shaket-v3.1.0';
const ASSETS = [
  './',
  './css/styles.css',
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
  './js/data/bedroom.js',
  './js/data/bomb.js',
  './js/data/bottle.js',
  './js/data/drawing.js',
  './js/data/escape.js',
  './js/data/forehead.js',
  './js/data/fresh.js',
  './js/data/journey.js',
  './js/data/knowme.js',
  './js/data/looks.js',
  './js/data/nolaugh.js',
  './js/data/reverse.js',
  './js/data/sprint.js',
  './js/data/story.js',
  './js/data/taboo.js',
  './js/data/trivia.js',
  './js/data/typing.js',
  './js/data/vote.js',
  './js/data/vouchers.js',
  './js/games/balloon.js',
  './js/games/battleship.js',
  './js/games/bomb.js',
  './js/games/bottle.js',
  './js/games/changed.js',
  './js/games/clock.js',
  './js/games/drawing.js',
  './js/games/escape.js',
  './js/games/forehead.js',
  './js/games/index.js',
  './js/games/knowme.js',
  './js/games/nolaugh.js',
  './js/games/reflex.js',
  './js/games/reverse.js',
  './js/games/rhythm.js',
  './js/games/safe.js',
  './js/games/simon.js',
  './js/games/sprint.js',
  './js/games/steady.js',
  './js/games/story.js',
  './js/games/taboo.js',
  './js/games/tower.js',
  './js/games/trivia.js',
  './js/games/truths.js',
  './js/games/twister.js',
  './js/games/typing.js',
  './js/games/vote.js',
  './js/vendor/three.js',
  './js/w3/assets.js',
  './js/w3/person.js',
  './js/w3/world.js',
  './manifest.json',
  './models/world.dat',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' עוקף את מטמון הדפדפן, כדי שגרסה חדשה לא תישמר עם קבצים ישנים
  e.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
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
