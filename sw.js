/* Jubail Supply Info — offline cache.
   First online visit caches the pages + supplier lists; later visits
   work offline. When online, pages and lists are network-first so the
   cache is refreshed with the newest version automatically. */
var CACHE = 'jubail-supply-v233-20261227';
var CORE = [
  './',
  './index.html',
  './submit/',
  './submit/index.html',
  './supplylist/good.js?v=20261227-greenexpertapc1',
  './supplylist/bad.js?v=20261227-greenexpertapc1',
  './changelog.txt',
  './manifest.webmanifest',
  './icon.svg',
  './supply-web-qr.svg'
];
var FONT_HOSTS = ['fonts.googleapis.com','fonts.gstatic.com','fonts.maateen.me','cdn.jsdelivr.net','fonts.cdnfonts.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        return c.add(u).catch(function () { /* one miss must not block install */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function put(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); });
  }
  return res;
}

/* Network-first: fresh when online (and cache updated), cache when offline. */
function networkFirst(req) {
  return fetch(req).then(function (res) { return put(req, res); })
    .catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        throw new Error('offline and not cached');
      });
    });
}

/* Stale-while-revalidate: instant from cache, refreshed in background. */
function staleWhileRevalidate(req) {
  return caches.match(req, { ignoreSearch: false }).then(function (hit) {
    var net = fetch(req).then(function (res) { return put(req, res); })
      .catch(function () { return hit; });
    return hit || net;
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  /* Never cache the live view counter or form endpoints. */
  if (url.hostname === 'jubail-supply-views.ahsanhabibmuaz.workers.dev' || url.hostname === 'api.web3forms.com') return;
  if (req.mode === 'navigate' || url.pathname.indexOf('/supplylist/') !== -1 || url.pathname.endsWith('/changelog.txt')) {
    e.respondWith(networkFirst(req));
  } else if (url.origin === self.location.origin || FONT_HOSTS.indexOf(url.hostname) !== -1) {
    e.respondWith(staleWhileRevalidate(req));
  }
});
