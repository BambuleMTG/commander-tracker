/* Service Worker: macht die App installierbar und startet sie schneller.
   - Seite (index.html): zuerst Netz, ohne Netz die gespeicherte Version
   - js/css/icons und Firebase-SDK: aus dem Speicher (Dateien tragen ?v=N, neue Version = neue Adresse)
   - Daten (Firebase, Scryfall, Helfer) laufen nie über den Speicher */
var CACHE = 'ct-1';
var SDK = /^https:\/\/www\.gstatic\.com\/firebasejs\//;

self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(ks){
    return Promise.all(ks.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

function put(req, res){
  if(!res || !res.ok) return res;
  var copy = res.clone();
  caches.open(CACHE).then(function(c){
    var u = new URL(req.url);
    /* ältere Versionen derselben Datei wegräumen */
    c.keys().then(function(ks){
      ks.forEach(function(k){ var x = new URL(k.url); if(x.pathname === u.pathname && x.search !== u.search && x.origin === u.origin) c.delete(k); });
    });
    c.put(req, copy);
  });
  return res;
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var u = new URL(req.url), same = u.origin === self.location.origin;

  if(req.mode === 'navigate'){
    e.respondWith(fetch(req).then(function(res){
      if(res.ok){ var copy = res.clone(); caches.open(CACHE).then(function(c){ c.put('./', copy); }); }
      return res;
    }).catch(function(){ return caches.match('./'); }));
    return;
  }
  if((same && /\/(js|css|icons)\//.test(u.pathname)) || SDK.test(req.url)){
    e.respondWith(caches.match(req).then(function(hit){
      return hit || fetch(req).then(function(res){ return put(req, res); });
    }));
  }
});
