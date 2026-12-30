/* Service Worker: macht die App installierbar und startet sie schneller.
   - Seite (index.html): zuerst Netz (immer frisch, ohne Browser-Zwischenspeicher), ohne Netz die gespeicherte Version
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
    /* no-cache: immer beim Server nachfragen (GitHub Pages erlaubt sonst 10 Min. alte Startseiten → Updates kämen verspätet) */
    e.respondWith(fetch(req.url, {cache:'no-cache', credentials:'same-origin'}).then(function(res){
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

/* ---------- Push-Nachrichten (vom Apps-Script-Helfer über Firebase Cloud Messaging) ----------
   Nachricht = {data:{t:'lobby'|'wrapped'|'test', code, key, title, body, tag}}. Jede Nachricht wird angezeigt (iPhone verlangt das). */
self.addEventListener('push', function(e){
  var j = {};
  try { j = e.data ? e.data.json() : {}; } catch(x){ j = {}; }
  var d = j.data || j || {}, n = j.notification || {};
  var title = d.title || n.title || 'Commander Tracker', code = /^[A-Z2-9]{4}$/.test(d.code || '') ? d.code : '';
  var key = d.t === 'wrapped' && /^\d{4}-[12]$/.test(d.key || '') ? d.key : '';   /* Halbjahres-Rückblick */
  var body = d.body || n.body || '';
  if(d.t === 'lobby' && code){ title = 'Lobby offen'; body = 'Raum ' + code + ' · Tippen und an den Tisch setzen.'; }
  e.waitUntil(self.registration.showNotification(title, {
    body:body, tag:d.tag || 'ct', renotify:true,
    icon:'icons/icon-192.png?v=2', badge:'icons/favicon-32.png?v=2',
    vibrate:[80, 60, 80], data:{code:code, key:key}
  }));
});
self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var nd = e.notification.data || {}, code = nd.code || '', key = nd.key || '';
  var url = self.registration.scope + (code ? '?join=' + code : key ? '?wrapped=' + key : '');
  e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(function(list){
    var c = list.filter(function(w){ return w.url.indexOf(self.registration.scope) === 0; })[0];
    if(c){ if(code) c.postMessage({t:'join', code:code}); else if(key) c.postMessage({t:'wrapped', key:key}); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
