/* ==========================================================================
   FoodWise — Service Worker for Offline PWA Support
   ========================================================================== */

const CACHE_NAME = 'foodwise-pwa-v16';

const APP_SHELL_ASSETS = [
  './',
  './index.html',
  './login.html',
  './register.html',
  './roles.html',
  './references.html',
  './ivr-demo.html',
  './poster.html',
  './tracking.html',
  './donation-details.html',
  './scan.html',
  './camera-mobile.html',
  './donor/camera-mobile.html',
  './firebase-config.js',
  './manifest.json',
  './dialect-dictionary.json',
  './css/style.css',
  './css/dashboard.css',
  './js/storage.js',
  './js/i18n.js',
  './js/pincode.js',
  './js/app.js',
  './js/freshness-analyzer.js',
  './js/donor.js',
  './js/camera-check.js',
  './js/receiver.js',
  './js/ngo.js',
  './js/admin.js',
  './js/tracking.js',
  './images/3d/thali-hero.jpg',
  './images/3d/donor-box.jpg',
  './images/3d/children-care.jpg',
  './images/3d/animal-shelter.jpg',
  './images/3d/camera-scan.jpg',
  './images/hero.jpg',
  './images/orphanage.jpg',
  './images/oldage-home.jpg',
  './images/shelter-home.jpg',
  './images/donor.jpg',
  './images/volunteer.jpg',
  './images/pig-shed.jpg',
  './images/goshala.jpg',
  './images/fresh-1.jpg',
  './images/fresh-2.jpg',
  './images/spoiled-1.jpg',
  './images/spoiled-2.jpg',
  './donor/dashboard.html',
  './donor/add-donation.html',
  './donor/my-donations.html',
  './donor/camera-check.html',
  './receiver/dashboard.html',
  './receiver/request-food.html',
  './receiver/my-requests.html',
  './ngo/dashboard.html',
  './ngo/donations.html',
  './ngo/receivers.html',
  './ngo/matching.html',
  './ngo/pickup-tracking.html',
  './admin/dashboard.html',
  './admin/users.html',
  './admin/reports.html',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/images/bakery.svg',
  './assets/images/default-food.svg',
  './assets/images/fruits.svg',
  './assets/images/non-veg.svg',
  './assets/images/packaged.svg',
  './assets/images/veg-meal.svg'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      return cache.addAll(APP_SHELL_ASSETS).catch(() => Promise.resolve());
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // Skip external APIs (e.g. api.postalpincode.in, Google Fonts) so online/offline fallback works properly
  if (url.origin !== self.location.origin) {
    return;
  }

  // Network-first so phone & laptop always load latest deployed JS/HTML; cache offline fallback
  event.respondWith(
    fetch(req)
      .then(networkRes => {
        if (networkRes && networkRes.status === 200) {
          const copy = networkRes.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy));
        }
        return networkRes;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
