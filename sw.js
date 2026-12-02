/* 아기 단어 놀이 service worker: offline cache */
const VERSION = 'bw-v1.4.0';
const SHELL = [
  "./",
  "index.html",
  "style.css",
  "app.js",
  "words.json",
  "manifest.webmanifest",
  "icons/apple-touch-icon.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "images/animals/dog.webp",
  "images/animals/cat.webp",
  "images/animals/rabbit.webp",
  "images/animals/bear.webp",
  "images/animals/lion.webp",
  "images/animals/tiger.webp",
  "images/animals/elephant.webp",
  "images/animals/giraffe.webp",
  "images/animals/monkey.webp",
  "images/animals/panda.webp",
  "images/fruits/apple.webp",
  "images/fruits/pear.webp",
  "images/fruits/banana.webp",
  "images/fruits/grapes.webp",
  "images/fruits/strawberry.webp",
  "images/fruits/watermelon.webp",
  "images/fruits/tangerine.webp",
  "images/fruits/peach.webp",
  "images/fruits/persimmon.webp",
  "images/fruits/korean_melon.webp",
  "images/vehicles/car.webp",
  "images/vehicles/bus.webp",
  "images/vehicles/train.webp",
  "images/vehicles/airplane.webp",
  "images/vehicles/fire_truck.webp",
  "images/vehicles/police_car.webp",
  "images/vehicles/ambulance.webp",
  "images/vehicles/excavator.webp",
  "images/vehicles/helicopter.webp",
  "images/vehicles/bicycle.webp"
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const sameOrigin = url.origin === location.origin;
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!sameOrigin && !isFont) return;
  // network first for app code/data so updates arrive; cache first for images and fonts
  const networkFirst = sameOrigin && /\.(html|js|css|json|webmanifest)$|\/$/.test(url.pathname);
  if (networkFirst) {
    e.respondWith(fetch(req).then((res) => {
      const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })));
  } else {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
      return res;
    })));
  }
});
