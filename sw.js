/* 아기 단어 놀이 service worker: offline cache */
const VERSION = 'bw-v1.7.0';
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
  "images/animals/zebra.webp",
  "images/animals/hippo.webp",
  "images/animals/rhino.webp",
  "images/animals/koala.webp",
  "images/animals/kangaroo.webp",
  "images/animals/fox.webp",
  "images/animals/deer.webp",
  "images/animals/horse.webp",
  "images/animals/cow.webp",
  "images/animals/pig.webp",
  "images/animals/sheep.webp",
  "images/animals/chicken.webp",
  "images/animals/chick.webp",
  "images/animals/duck.webp",
  "images/animals/penguin.webp",
  "images/animals/owl.webp",
  "images/animals/frog.webp",
  "images/animals/turtle.webp",
  "images/animals/whale.webp",
  "images/animals/dolphin.webp",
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
  "images/fruits/lemon.webp",
  "images/fruits/kiwi.webp",
  "images/fruits/mango.webp",
  "images/fruits/pineapple.webp",
  "images/fruits/cherry.webp",
  "images/fruits/blueberry.webp",
  "images/fruits/coconut.webp",
  "images/fruits/avocado.webp",
  "images/fruits/tomato.webp",
  "images/fruits/melon.webp",
  "images/fruits/plum.webp",
  "images/fruits/pomegranate.webp",
  "images/fruits/chestnut.webp",
  "images/fruits/orange.webp",
  "images/fruits/green_grapes.webp",
  "images/fruits/lime.webp",
  "images/fruits/dragon_fruit.webp",
  "images/fruits/fig.webp",
  "images/fruits/jujube.webp",
  "images/fruits/raspberry.webp",
  "images/vehicles/car.webp",
  "images/vehicles/bus.webp",
  "images/vehicles/train.webp",
  "images/vehicles/airplane.webp",
  "images/vehicles/fire_truck.webp",
  "images/vehicles/police_car.webp",
  "images/vehicles/ambulance.webp",
  "images/vehicles/excavator.webp",
  "images/vehicles/helicopter.webp",
  "images/vehicles/bicycle.webp",
  "images/vehicles/taxi.webp",
  "images/vehicles/truck.webp",
  "images/vehicles/subway.webp",
  "images/vehicles/ktx.webp",
  "images/vehicles/rocket.webp",
  "images/vehicles/cruise_ship.webp",
  "images/vehicles/sailboat.webp",
  "images/vehicles/submarine.webp",
  "images/vehicles/motorcycle.webp",
  "images/vehicles/kick_scooter.webp",
  "images/vehicles/dump_truck.webp",
  "images/vehicles/cement_mixer.webp",
  "images/vehicles/crane.webp",
  "images/vehicles/tractor.webp",
  "images/vehicles/garbage_truck.webp",
  "images/vehicles/school_bus.webp",
  "images/vehicles/hot_air_balloon.webp",
  "images/vehicles/tow_truck.webp",
  "images/vehicles/cable_car.webp",
  "images/vehicles/tricycle.webp",
  "images/dinosaurs/tyrannosaurus.webp",
  "images/dinosaurs/triceratops.webp",
  "images/dinosaurs/brachiosaurus.webp",
  "images/dinosaurs/stegosaurus.webp",
  "images/dinosaurs/velociraptor.webp",
  "images/dinosaurs/pteranodon.webp",
  "images/dinosaurs/ankylosaurus.webp",
  "images/dinosaurs/pachycephalosaurus.webp",
  "images/dinosaurs/spinosaurus.webp",
  "images/dinosaurs/diplodocus.webp"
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
