(function(){
  /* Push-Nachrichten: Glocke in der Kopfzeile. Einschalten = Erlaubnis fragen, FCM-Token holen und unter
     push/{Spieler}/{k} speichern (ct_push = {n, k}). Erstellt ein Anzeige-Gerät eine Lobby, schickt der
     Apps-Script-Helfer allen eingeladenen Spielern eine Nachricht (sw.js zeigt sie an, Tippen = beitreten).
     iPhone: nur in der installierten App (Startbildschirm), ab iOS 16.4. */
  var ST = App.store.json('ct_push', null), BTN = null, BUSY = false;

  function iOS(){ return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function standalone(){ return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
  function apk(){ return /; wv\)/.test(navigator.userAgent); }
  function basic(){ return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!(window.firebase && firebase.messaging); }
  function supported(){
    if(!basic()) return Promise.resolve(false);
    try { return Promise.resolve(firebase.messaging.isSupported()).catch(function(){ return false; }); } catch(e){ return Promise.resolve(false); }
  }
  function perm(){ return 'Notification' in window ? Notification.permission : 'default'; }
  function on(){ return !!(ST && ST.k && perm() === 'granted'); }
  function save(o){ ST = o; App.store.setJson('ct_push', o); paintBtn(); }
  /* kurzer, stabiler Schlüssel aus dem Token (Firebase-Schlüssel dürfen keine . # $ [ ] / enthalten) */
  function hash(s){
    var a = 0x811c9dc5, b = 0x01000193;
    for(var i = 0; i < s.length; i++){ var c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = Math.imul(b ^ c, 2246822519) >>> 0; }
    return 'k' + ('000000' + a.toString(36)).slice(-7) + ('000000' + b.toString(36)).slice(-7);
  }
  function token(){
    return navigator.serviceWorker.ready.then(function(reg){
      return firebase.messaging().getToken({serviceWorkerRegistration:reg});
    });
  }

  /* ---------- Einschalten / Ausschalten ---------- */
  function enable(name){
    if(BUSY) return; BUSY = true;
    /* Erlaubnis zuerst und direkt im Tipp (iPhone verlangt das) */
    Promise.resolve(Notification.requestPermission()).then(function(p){
      if(p !== 'granted') throw new Error(p === 'denied' ? 'Benachrichtigungen sind blockiert. Erlaube sie in den Einstellungen (siehe Hinweis).' : 'Keine Erlaubnis erteilt.');
      App.busy(true, 'Melde Gerät an …');
      return token();
    }).then(function(t){
      if(!t) throw new Error('Kein Push-Token erhalten.');
      var k = hash(t), old = ST;
      return App.pushApi.save(name, k, t).then(function(){
        if(old && old.k && (old.k !== k || old.n !== name)) App.pushApi.remove(old.n, old.k);
        if(App.setMe && (!App.me || App.me() !== name)) App.setMe(name);
        save({n:name, k:k});
      });
    }).then(function(){
      BUSY = false; App.busy(false); sheet(); App.toast('Benachrichtigungen sind an.');
    }, function(e){ BUSY = false; App.busy(false); sheet(); App.toast(App.err(e), true); });
  }
  function disable(){
    var old = ST;
    try { if(basic()) firebase.messaging().deleteToken().catch(function(){}); } catch(e){}
    if(old && old.k) App.pushApi.remove(old.n, old.k);
    save(null); sheet(); App.toast('Benachrichtigungen sind aus.');
  }
  function test(){
    if(!on()) return;
    App.busy(true, 'Sende Test …');
    App.pushApi.test(ST.k).then(function(){ App.busy(false); App.toast('Test gesendet. Die Nachricht sollte gleich erscheinen.'); },
      function(e){ App.busy(false); App.toast(App.err(e), true); });
  }
  /* Beim Start: Token auffrischen (kann sich ändern), Erlaubnis entzogen = Eintrag entfernen */
  function refresh(){
    if(!ST || !ST.k) return;
    if(perm() !== 'granted'){ App.pushApi.remove(ST.n, ST.k); save(null); return; }
    supported().then(function(ok){
      if(!ok) return;
      return token().then(function(t){
        if(!t) return;
        var k = hash(t), old = ST;
        return App.pushApi.save(old.n, k, t).then(function(){
          if(k !== old.k){ App.pushApi.remove(old.n, old.k); save({n:old.n, k:k}); }
        });
      });
    }).catch(function(){});
  }

  /* ---------- Fenster ---------- */
  function hint(){
    if(apk()) return 'In der Android-App gehen Push-Nachrichten nicht. Öffne den Commander Tracker im Browser (Chrome) und installiere ihn dort als App.';
    if(iOS() && !standalone()) return 'Auf dem iPhone gehen Push-Nachrichten nur in der installierten App: In Safari auf Teilen → „Zum Home-Bildschirm“, dann die App über das neue Symbol öffnen und hier einschalten. Nötig ist iOS 16.4 oder neuer.';
    if(iOS()) return 'Dein iPhone unterstützt Push-Nachrichten nicht. Nötig ist iOS 16.4 oder neuer.';
    return 'Dieser Browser unterstützt keine Push-Nachrichten. Nimm Chrome (Android) oder die installierte App.';
  }
  function deniedHint(){
    if(iOS()) return 'iPhone: Einstellungen → Mitteilungen → Commander → Mitteilungen erlauben.';
    if(standalone()) return 'App-Symbol lange drücken → App-Info (ⓘ) → Benachrichtigungen → erlauben.';
    return 'Neben der Adresse aufs Schloss-Symbol tippen → Berechtigungen → Benachrichtigungen → Erlauben.';
  }
  /* ask = automatische Abfrage (einmal): eigener Titel, unten „Später“ / „Nicht mehr fragen“ */
  function sheet(ask){
    ask = ask === true;
    if(App.sheet.isOpen() && App.sheet.key() !== 'push') return;
    supported().then(function(ok){
      var me = App.me ? App.me() : null, h = ask
        ? '<div class="pshask">' + App.ic('bell', 'cur') + '</div><h2 class="pshaskh">Nie mehr eine Lobby verpassen</h2>'
        : '<h2>' + App.ic('bell') + ' Benachrichtigungen</h2>';
      if(!ok) h += '<div class="hint">' + hint() + '</div>';
      else if(on()){
        h += '<div class="pshon">' + App.ic('bell', 'cur') + '<div><b>An für ' + esc(ST.n) + '</b><small>Du bekommst eine Nachricht, sobald eine Lobby mit dir erstellt wird, auch wenn die App zu ist.</small></div></div>' +
          '<button type="button" class="btn" data-psh="test" style="width:100%">Test-Nachricht senden</button>' +
          '<button type="button" class="opt" data-psh="off" style="margin-top:10px;color:var(--bad)">' + App.ic('belloff', 'cur') + ' Ausschalten</button>';
      } else {
        h += '<div class="hint">Erstellt jemand eine Lobby mit dir, kommt eine Nachricht aufs Handy, auch wenn die App zu ist. Ein Tipp darauf, und du bist im Spiel.</div>';
        if(perm() === 'denied') h += '<div class="pshwarn">' + App.ic('warn') + ' Benachrichtigungen sind für diese App blockiert. ' + deniedHint() + '</div>';
        else h += '<div class="pshq">Wer bist du?</div><div class="pshnames">' + App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); }).map(function(n){
          return '<button type="button" class="opt' + (n === me ? ' sel' : '') + '" data-psh="on" data-pshn="' + esc(n) + '">' + App.avatar(n) + '<span class="ot">' + esc(n) + '</span></button>';
        }).join('') + '</div><div class="hint" style="margin-top:10px">Danach fragt das Handy, ob die App Mitteilungen senden darf: „Zulassen“ tippen.</div>';
        if(ask) h += '<div class="pshlater"><button type="button" class="btn sec" data-psh="later">Später</button>' +
          '<button type="button" class="btn sec" data-psh="never">Nicht mehr fragen</button></div>' +
          '<div class="hint" style="text-align:center">Jederzeit über die Glocke oben einschaltbar.</div>';
      }
      if(App.sheet.isOpen() && App.sheet.key() === 'push') App.sheet.close(true);
      App.sheet.open(h, {key:'push'});
    });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-psh]'); if(!b) return;
    var a = b.getAttribute('data-psh');
    if(a === 'on') enable(b.getAttribute('data-pshn'));
    else if(a === 'off') disable();
    else if(a === 'test') test();
    else if(a === 'later'){ App.store.set('ct_pushask', String(Date.now() + 3 * 86400000)); App.sheet.close(true); }
    else if(a === 'never'){ App.store.set('ct_pushask', 'nie'); App.sheet.close(true); }
  });

  /* ---------- Einmal von selbst fragen ----------
     Wenn dieses Gerät nicht angemeldet ist und noch keine Erlaubnis hat: Abfrage zeigen, sobald gerade nichts
     anderes offen ist (z. B. direkt nach der Einführung „Neue Knöpfe“), nie mitten in Zähler oder Handy-Spiel.
     „Später“ = in 3 Tagen wieder, „Nicht mehr fragen“ = nie mehr. Abgelehnt (denied) = nicht fragen, das Handy
     würde die Erlaubnis ohnehin nicht nochmals anbieten. */
  var ASKED = false;
  function busyUi(){
    var on = function(id){ var e = document.getElementById(id); return !!(e && e.classList.contains('on')); };
    return App.sheet.isOpen() || (App.modal && App.modal.isOpen && App.modal.isOpen()) || on('life') || on('rmc') ||
      (document.getElementById('load') || {style:{}}).style.display === 'flex' ||
      document.visibilityState !== 'visible';
  }
  function maybeAsk(){
    if(ASKED || !App.dataReady || on() || perm() !== 'default' || busyUi()) return;
    var v = App.store.get('ct_pushask');
    if(v === 'nie' || (v && Date.now() < +v)) return;
    ASKED = true;
    supported().then(function(ok){
      if(!ok || busyUi()){ ASKED = false; return; }
      App.store.set('ct_pushask', String(Date.now() + 3 * 86400000));   /* einfach wegklicken zählt wie „Später“ */
      sheet(true);
    });
  }
  setTimeout(function(){ maybeAsk(); setInterval(maybeAsk, 2000); }, 2500);

  /* ---------- Glocke in der Kopfzeile ---------- */
  function paintBtn(){
    if(!BTN) return;
    var x = on();
    BTN.innerHTML = App.ic(x ? 'bell' : 'belloff', 'cur') + (x ? '' : '<i class="pshdot"></i>');
    BTN.title = x ? 'Benachrichtigungen an (' + ST.n + ')' : 'Benachrichtigungen einschalten';
    BTN.classList.toggle('on', x);
  }
  (function(){
    var r = document.querySelector('header .right'); if(!r) return;
    BTN = document.createElement('button');
    BTN.type = 'button'; BTN.id = 'pushBtn'; BTN.className = 'iconbtn pshbtn';
    BTN.onclick = sheet;
    var j = document.getElementById('joinBtn');
    r.insertBefore(BTN, j ? j.nextSibling : r.firstChild);
    paintBtn();
  })();

  /* ---------- Tippen auf eine Nachricht, während die App schon offen ist (sw.js schickt {t:'join', code}) ---------- */
  if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function(e){
    var d = e.data || {};
    if(d.t !== 'join' || !/^[A-Z2-9]{4}$/.test(String(d.code || ''))) return;
    var me = App.me && App.me();
    if(App.joinGame.code && App.joinGame.code() === d.code) return;
    if(me && App.joinGame.as) App.joinGame.as(d.code, me); else App.joinGame(d.code);
  });

  /* ---------- Anzeige-Gerät: neue Lobby → Helfer schickt die Nachrichten (pro Lobby einmal) ---------- */
  App.push = {
    on:on,
    lobby:function(code){
      App.pushApi.lobby(code, ST && ST.k).then(function(r){
        if(window.console && r) console.log('Push für Lobby ' + code + ':', r);
      }, function(e){ if(window.console) console.warn('Push für Lobby ' + code + ' fehlgeschlagen:', App.err(e)); });
    }
  };

  if(App.dataReady) refresh(); else App.on('data', function once(){ if(once.done) return; once.done = true; refresh(); });
  window.addEventListener('focus', paintBtn);
})();
