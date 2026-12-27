/* Offline support: always try the network first so updates arrive, fall back to the saved copy. */
var CACHE = 'master-baller-v2';
var FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
/* the cities of the home screen: fetched in the background, a missing one does not stop the install */
var CITIES = ['newyork', 'parijs', 'tokio', 'londen', 'barcelona', 'berlijn', 'denhaag', 'rome', 'manchester', 'alkmaar', 'texel', 'zaandam', 'mariahoeve'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    CITIES.forEach(function (n) { c.add('img/city/' + n + '.png').catch(function () {}); });
    return c.addAll(FILES);
  }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request); }));
});
