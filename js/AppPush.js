(function(){
  /* Push-Nachrichten: Glocke in der Kopfzeile. Einschalten = Erlaubnis fragen, FCM-Token holen und unter
     push/{Spieler}/{k} speichern (ct_push = {n, k}). Erstellt ein Anzeige-Gerät eine Lobby, schickt der
     Apps-Script-Helfer allen eingeladenen Spielern eine Nachricht (sw.js zeigt sie an, Tippen = beitreten).
     iPhone: nur in der installierten App (Startbildschirm), ab iOS 16.4. */
  var ST = App.store.json('ct_push', null), BTN = null;
  /* Zustand des Fensters: ASK = automatische Abfrage, SEL = gewählter Name, MSG = Hinweis im Fenster,
     WANT = Einschalten wurde getippt (weitermachen, sobald die Erlaubnis da ist), DOING = Anmeldung läuft */
  var ASK = false, SEL = null, MSG = '', WANT = false, DOING = false, WAITT = 0, LASTP = '';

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
    var t = 0, stop = new Promise(function(ok, no){ t = setTimeout(function(){ no(new Error('Die Anmeldung dauert zu lange. Prüfe das Internet und versuch es nochmals.')); }, 25000); });
    return Promise.race([navigator.serviceWorker.ready.then(function(reg){
      return firebase.messaging().getToken({serviceWorkerRegistration:reg});
    }), stop]).then(function(x){ clearTimeout(t); return x; }, function(e){ clearTimeout(t); throw e; });
  }

  /* ---------- Einschalten / Ausschalten ---------- */
  function mine(){ return App.sheet.isOpen() && App.sheet.key() === 'push'; }
  function redraw(){ if(mine()) sheet(); }
  function enable(){
    if(DOING || !SEL) return;
    WANT = true; MSG = ''; clearTimeout(WAITT);
    if(perm() === 'granted') return register();
    /* Erlaubnis direkt im Tipp anfordern (iPhone verlangt das). Manche Browser zeigen dabei kein Fenster und
       antworten nie: nach 2,5 s einen Hinweis zeigen, der Knopf bleibt benutzbar. */
    WAITT = setTimeout(function(){ if(WANT && !DOING && perm() !== 'granted'){ MSG = 'wait'; redraw(); } }, 2500);
    var done = function(p){
      clearTimeout(WAITT);
      if(p === 'granted') return register();
      if(DOING) return;
      MSG = p === 'denied' ? 'denied' : 'closed'; redraw();
    };
    try { Promise.resolve(Notification.requestPermission()).then(done, function(){ done(perm()); }); } catch(e){ done(perm()); }
  }
  function register(){
    if(DOING || !WANT || !SEL) return;
    var name = SEL; DOING = true; WANT = false; clearTimeout(WAITT);
    App.busy(true, 'Melde Gerät an …');
    token().then(function(t){
      if(!t) throw new Error('Kein Push-Token erhalten.');
      var k = hash(t), old = ST;
      return App.pushApi.save(name, k, t).then(function(){
        if(old && old.k && (old.k !== k || old.n !== name)) App.pushApi.remove(old.n, old.k);
        if(App.setMe && (!App.me || App.me() !== name)) App.setMe(name);
        save({n:name, k:k});
      });
    }).then(function(){
      DOING = false; MSG = ''; ASK = false; App.busy(false); redraw(); App.toast('Benachrichtigungen sind an.');
    }, function(e){ DOING = false; App.busy(false); MSG = 'Die Erlaubnis ist da, aber die Anmeldung hat nicht geklappt: ' + App.err(e); redraw(); });
  }
  /* Zurück aus den Einstellungen: Ist die Erlaubnis jetzt da, geht es von selbst weiter */
  function check(){
    paintBtn();
    if(!mine() || DOING) return;
    var p = perm();
    if(p === 'granted' && WANT) return register();
    if(p !== LASTP){ MSG = ''; redraw(); }
  }
  function disable(){
    var old = ST;
    try { if(basic()) firebase.messaging().deleteToken().catch(function(){}); } catch(e){}
    if(old && old.k) App.pushApi.remove(old.n, old.k);
    save(null); SEL = old ? old.n : SEL; MSG = ''; redraw(); App.toast('Benachrichtigungen sind aus.');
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
  function copyBtn(){
    return '<button type="button" class="btn pshgo" data-psh="copy">Link kopieren</button><span class="insturl">' + esc(location.origin + location.pathname) + '</span>';
  }
  function hint(){
    if(apk()) return 'Diese Android-App (APK) kann keine Nachrichten empfangen. Öffne den Commander Tracker in <b>Chrome</b>, installiere ihn dort als App und schalte die Glocke ein.' + copyBtn();
    if(iOS() && !standalone()) return 'Auf dem iPhone gehen Push-Nachrichten nur in der installierten App. Hol sie zuerst auf den Home-Bildschirm, öffne sie dort und schalte die Glocke ein. Nötig ist iOS 16.4 oder neuer.<button type="button" class="btn pshgo" data-insthelp>So installierst du die App</button>';
    if(iOS()) return 'Dein iPhone unterstützt Push-Nachrichten nicht. Nötig ist iOS 16.4 oder neuer.';
    return 'Dieser Browser unterstützt keine Push-Nachrichten. Öffne den Commander Tracker in <b>Chrome</b> und schalte die Glocke dort ein.' + copyBtn();
  }
  function browser(){
    var u = navigator.userAgent;
    return /SamsungBrowser/.test(u) ? 'Samsung Internet' : /EdgA?\//.test(u) ? 'Edge' : /Firefox/.test(u) ? 'Firefox' : 'Chrome';
  }
  /* Weg von Hand, wenn der Browser nicht (mehr) fragt */
  function steps(){
    var br = browser(), and = /Android/.test(navigator.userAgent), st;
    if(iOS()) st = ['<b>Einstellungen</b> des iPhones öffnen.', '<b>Mitteilungen → Commander</b> wählen und <b>„Mitteilungen erlauben“</b> einschalten.'];
    else if(and && standalone()) st = ['Auf dem Startbildschirm das Symbol <b>Commander</b> lange drücken und <b>ⓘ (App-Info)</b> antippen.',
      '<b>Benachrichtigungen</b> öffnen und <b>erlauben</b>.<small>Nichts zu finden? Einstellungen → Apps → ' + br + ' → Benachrichtigungen erlauben.</small>'];
    else if(and) st = [br === 'Samsung Internet' ? 'Links neben der Adresse aufs Symbol tippen und <b>Benachrichtigungen</b> erlauben.<small>Nichts zu finden? Menü ☰ → Einstellungen → Benachrichtigungen.</small>'
        : 'Links neben der Adresse aufs Symbol tippen, dann <b>Berechtigungen → Benachrichtigungen</b> erlauben.',
      'In den Handy-Einstellungen <b>Apps → ' + br + ' → Benachrichtigungen</b> prüfen: müssen auch erlaubt sein.'];
    else st = ['Links neben der Adresse aufs Symbol klicken und <b>Benachrichtigungen</b> erlauben.'];
    st.push('Hierher zurückkommen und <b>„Nochmals versuchen“</b> tippen.');
    return '<ol class="insts">' + st.map(function(x, n){ return '<li><span class="n">' + (n + 1) + '</span><div class="t">' + x + '</div></li>'; }).join('') + '</ol>';
  }
  function warn(t){ return '<div class="pshwarn">' + App.ic('warn') + '<div>' + t + '</div></div>'; }
  function goLabel(){ return !SEL ? 'Zuerst Namen wählen' : 'Benachrichtigungen einschalten'; }
  /* von der Glocke (ask = false) oder automatisch (einmal, ask = true) geöffnet */
  function open(ask){
    if(App.sheet.isOpen() && !mine()) return;
    ASK = ask === true; MSG = ''; WANT = false;
    SEL = (App.me && App.me()) || null;
    sheet(true);
  }
  function sheet(fresh){
    supported().then(function(ok){
      if(fresh ? (App.sheet.isOpen() && !mine()) : !mine()) return;
      var ps = ((App.D && App.D.players) || []).map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
      if(SEL && ps.length && ps.indexOf(SEL) < 0) SEL = null;
      var p = perm(), blocked = p === 'denied', h = ASK
        ? '<div class="pshask">' + App.ic('bell', 'cur') + '</div><h2 class="pshaskh">Nie mehr eine Lobby verpassen</h2>'
        : '<h2>' + App.ic('bell') + ' Benachrichtigungen</h2>';
      LASTP = p;
      if(!ok) h += '<div class="hint">' + hint() + '</div>';
      else if(on()){
        h += '<div class="pshon">' + App.ic('bell', 'cur') + '<div><b>An für ' + esc(ST.n) + '</b><small>Du bekommst eine Nachricht, sobald eine Lobby mit dir erstellt wird, auch wenn die App zu ist.</small></div></div>' +
          '<button type="button" class="opt" data-psh="off" style="color:var(--bad)">' + App.ic('belloff', 'cur') + ' Ausschalten</button>';
      } else {
        h += '<div class="pshoff">' + App.ic('belloff', 'cur') + '<b>' + (blocked ? 'Auf diesem Gerät blockiert' : 'Auf diesem Gerät aus') + '</b></div>' +
          '<div class="hint">Erstellt jemand eine Lobby mit dir, kommt eine Nachricht aufs Handy, auch wenn die App zu ist.</div>';
        /* Mit Hinweis: Namensliste einklappen, damit Schritte und Knopf ohne Scrollen näher sind */
        if(SEL && (blocked || MSG)) h += '<div class="pshme">' + App.avatar(SEL) + '<b>' + esc(SEL) + '</b><button type="button" class="pshnever" data-psh="who">Ändern</button></div>';
        else h += '<div class="pshq">Wer bist du?</div>' + (ps.length ? '<div class="pshnames">' + ps.map(function(n){
          return '<button type="button" class="opt' + (n === SEL ? ' sel' : '') + '" data-psh="name" data-pshn="' + esc(n) + '">' + App.avatar(n) + '<span class="ot">' + esc(n) + '</span></button>';
        }).join('') + '</div>' : '<div class="hint">Die Spieler sind noch nicht geladen. Schliess dieses Fenster und versuch es gleich nochmals.</div>');
        if(blocked) h += warn('Das Handy fragt nicht mehr von selbst. So erlaubst du die Nachrichten von Hand:') + steps();
        else if(MSG === 'wait') h += warn('<b>Kein Fenster zum Zulassen zu sehen?</b> Dann hält es der Browser zurück. So erlaubst du die Nachrichten von Hand:') + steps();
        else if(MSG === 'closed') h += warn('Noch nicht erlaubt. Tippe nochmals auf den Knopf und dann auf <b>„Zulassen“</b>. Kommt keine Frage, geht es von Hand:') + steps();
        else if(MSG) h += warn(esc(MSG));
        h += '<button type="button" class="btn pshgo" data-psh="on"' + (SEL ? '' : ' disabled') + '>' + (SEL && (blocked || MSG) ? 'Nochmals versuchen' : goLabel()) + '</button>';
        if(!blocked && !MSG) h += '<div class="hint pshc">Danach fragt das Gerät nach der Erlaubnis: „Zulassen“ tippen.</div>';
        if(ASK) h += '<button type="button" class="btn sec pshgo" data-psh="later">Später</button>' +
          '<button type="button" class="pshnever" data-psh="never">Nicht mehr fragen</button>';
      }
      App.sheet.open(h, {key:'push'});
    });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-psh]'); if(!b) return;
    var a = b.getAttribute('data-psh');
    if(a === 'on') enable();
    else if(a === 'name'){ SEL = b.getAttribute('data-pshn'); redraw(); }
    else if(a === 'who'){ SEL = null; redraw(); }
    else if(a === 'copy'){
      var no = function(){ App.toast('Kopieren geht hier nicht. Den Link darunter gedrückt halten und kopieren.'); };
      try { navigator.clipboard.writeText(location.origin + location.pathname).then(function(){ App.toast('Link kopiert. Jetzt in Chrome einsetzen.'); }, no); } catch(x){ no(); }
    }
    else if(a === 'off') disable();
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
      open(true);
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
    BTN.onclick = function(){ open(false); };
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
  window.addEventListener('focus', check);
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible') check(); });
})();
