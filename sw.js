// Network first so pushes show up, cached copy when Wi-Fi is down or slow.
var C = 'wall-v3';
var FILES = ['./', 'timetable.js', 'logic.js', 'fonts/amiri.css', 'fonts/amiri-arabic-400.woff2', 'fonts/amiri-arabic-700.woff2',
  'fonts/amiri-latin-400.woff2', 'fonts/amiri-latin-700.woff2', 'fonts/amiri-latin-ext-400.woff2', 'fonts/amiri-latin-ext-700.woff2'];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILES); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { if (k !== C) return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || e.request.url.indexOf(self.registration.scope) !== 0) return;
  // no-cache: GitHub Pages lets browsers reuse files for 10 minutes, which could mix old and new versions
  var net = fetch(e.request.url, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { var copy = r.clone(); caches.open(C).then(function (c) { c.put(e.request.url.split('?')[0], copy); }); }
    return r;
  });
  var cached = function () { return caches.match(e.request, { ignoreSearch: true }); };
  var slow = new Promise(function (ok) { setTimeout(ok, 4000); }).then(cached).then(function (r) { return r || net; });
  e.respondWith(Promise.race([net, slow]).catch(function () { return cached().then(function (r) { return r || Response.error(); }); }));
});
