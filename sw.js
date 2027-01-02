/* Jubail Supply Info — offline cache.
   First online visit caches the pages + supplier lists; later visits
   work offline. When online, pages and lists are network-first so the
   cache is refreshed with the newest version automatically. */
var CACHE = 'jubail-supply-v517-20270102';
var CORE = [
  './',
  './index.html',
  './submit/',
  './submit/index.html',
  './channel/',
  './channel/index.html',
  './supply/',
  './supply/index.html',
  './supply/header-bg.css?v=20270102-v5223',
  './404.html',
  './channel-qr.svg?v=20261231-logo',
  './channel-qr-plain.svg?v=20261231-plain',
  './privacy/',
  './privacy/index.html',
  './terms/',
  './terms/index.html',
  './supplylist/good.js?v=20270102-v5223',
  './supplylist/bad.js?v=20270102-v5223',
  './supplylist/unknown.js?v=20270102-v5223',
  './changelog/',
  './changelog/index.html',
  './changelog.txt',
  './manifest.webmanifest',
  './icon.svg?v=20261231-logo',
  './supply-web-qr.svg?v=20261231-logo',
  './supplier-card.js?v=20270102-v5223'
];
var FONT_HOSTS = ['fonts.googleapis.com','fonts.gstatic.com','fonts.maateen.me','cdn.jsdelivr.net','fonts.cdnfonts.com'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(CORE.map(function (u) {
        /* no-cache: GitHub Pages sends max-age=600, so a plain fetch can
           precache the previous version for up to 10 minutes. */
        return fetch(u, { cache: 'no-cache' }).then(function (res) {
          return res && res.ok ? c.put(u, res) : null;
        }).catch(function () { /* one miss must not block install */ });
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
    }).then(trimCache).then(function () { return self.clients.claim(); })
  );
});

function put(req, res) {
  /* Never cache opaque (no-cors cross-origin) responses: Chrome pads each
     opaque entry by ~7 MB in storage accounting, which ballooned site data
     to 30 MB. Only same-origin (basic) and CORS responses are stored. */
  if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
    var len = Number(res.headers.get('content-length') || 0);
    if (!len || len <= 2000000) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
    }
  }
  return res;
}

/* Drop stale entries from the current cache: opaque leftovers, old
   ?v= list variants and private pages. Runs on every activation. */
function trimCache() {
  return caches.open(CACHE).then(function (c) {
    return c.keys().then(function (reqs) {
      return Promise.all(reqs.map(function (req) {
        var url = new URL(req.url);
        if (url.pathname.indexOf('/admin/') !== -1 || url.pathname.indexOf('/analytics/') !== -1) {
          return c.delete(req);
        }
        if (url.pathname.indexOf('/supplylist/') !== -1 &&
            CORE.indexOf('.' + url.pathname + url.search) === -1 &&
            CORE.indexOf(url.pathname.replace(/^\//, './') + url.search) === -1) {
          return c.delete(req);
        }
        return c.match(req).then(function (res) {
          return res && res.type === 'opaque' ? c.delete(req) : null;
        });
      }));
    });
  }).catch(function () { /* trimming must never block activation */ });
}

/* Network-first: fresh when online (and cache updated), cache when offline. */
function networkFirst(req) {
  /* no-cache revalidates with the server (ETag) instead of trusting the
     10-minute HTTP cache GitHub Pages sends, so a new push shows on the
     next refresh instead of up to 10 minutes later. */
  return fetch(req, { cache: 'no-cache' }).then(function (res) { return put(req, res); })
    .catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match(new URL(req.url).pathname.indexOf('/supply/') !== -1 ? './supply/index.html' : './index.html');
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
  /* Private pages are never cached. */
  if (url.pathname.indexOf('/admin/') !== -1 || url.pathname.indexOf('/analytics/') !== -1) return;
  if (req.mode === 'navigate' && /^\/supply\/[A-Za-z0-9]{5}\/?$/.test(url.pathname)) {
    /* Clean SID link /supply/<sid>: serve the supply page, URL stays clean. */
    e.respondWith(networkFirst(new Request(url.origin + '/supply/index.html')));
  } else if (req.mode === 'navigate' || url.pathname.indexOf('/supplylist/') !== -1 || url.pathname.endsWith('/changelog.txt')) {
    e.respondWith(networkFirst(req));
  } else if (url.origin === self.location.origin) {
    e.respondWith(staleWhileRevalidate(req));
  } else if (FONT_HOSTS.indexOf(url.hostname) !== -1 &&
             (req.destination === 'font' || /\.(woff2?|ttf|otf)$/i.test(url.pathname))) {
    /* Cross-origin: cache font files only (CORS). Font CSS and CDN scripts
       are opaque no-cors responses; the browser HTTP cache handles them. */
    e.respondWith(staleWhileRevalidate(req));
  }
});

/* v5.0.17 new-supply alerts (Muaz 01 Jan 2027): Periodic Background Sync
   where Chrome allows it + notification click opens the site. No server
   push: true push needs a VAPID backend, not faked here. */
var ALERT_CACHE = 'jubail-alerts-state';
function parseList(text){
  var m = text.match(/=\s*(\[[\s\S]*\])\s*;?\s*$/);
  if(!m) return [];
  try { return JSON.parse(m[1]); } catch(e){ return []; }
}
function alertState(){
  return caches.open(ALERT_CACHE).then(function(c){ return c.match('./alerts-state.json'); })
    .then(function(r){ return r ? r.json() : null; }).catch(function(){ return null; });
}
function saveAlertState(names){
  return caches.open(ALERT_CACHE).then(function(c){
    return c.put('./alerts-state.json', new Response(JSON.stringify(names), {headers:{'Content-Type':'application/json'}}));
  }).catch(function(){});
}
function checkNewSupplies(){
  return Promise.all(['good','bad'].map(function(sec){
    return fetch('./supplylist/' + sec + '.js', {cache:'no-cache'}).then(function(r){ return r.text(); })
      .then(function(t){ return parseList(t).map(function(e){ return {name:e[0], section:sec, sid:e[11]||''}; }); })
      .catch(function(){ return []; });
  })).then(function(parts){
    var all = parts[0].concat(parts[1]);
    return alertState().then(function(seen){
      var names = all.map(function(x){ return x.section + ':' + x.name; });
      if(!seen){ return saveAlertState(names); }
      var fresh = all.filter(function(x){ return seen.indexOf(x.section + ':' + x.name) === -1; });
      return saveAlertState(names).then(function(){
        return Promise.all(fresh.slice(0,5).map(function(x){
          return self.registration.showNotification('New supply added', {
            body: x.name + ' — ' + (x.section === 'good' ? 'Good' : 'Bad') + ' list. Tap to check.',
            icon: './icon.svg?v=20261231-logo', badge: './icon.svg?v=20261231-logo',
            tag: 'supply-' + (x.sid || x.name),
            data: { url: x.sid ? './supply/' + x.sid : './' }
          });
        }));
      });
    });
  });
}
self.addEventListener('periodicsync', function(e){
  if(e.tag === 'jubail-new-supply') e.waitUntil(checkNewSupplies());
});
self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'jubail-check-supplies') checkNewSupplies();
  if(e.data && e.data.type === 'jubail-alert-baseline' && Array.isArray(e.data.names)) saveAlertState(e.data.names);
});
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({type:'window', includeUncontrolled:true}).then(function(list){
    for(var i=0;i<list.length;i++){ if('focus' in list[i]){ list[i].navigate(url); return list[i].focus(); } }
    return clients.openWindow(url);
  }));
});
