(function(){
  /* Lobby-Banner: Wird auf einem Anzeige-Gerät eine Lobby erstellt (lobbies/{CODE}, gesetzt in AppRoom.js),
     zeigen alle anderen Handys oben „Du bist eingeladen – Beitreten“.
     Gezeigt wird eine Lobby nur, wenn
       - das Anzeige-Gerät noch lebt (Herzschlag rooms/{CODE}/s/ts jünger als 25 s),
       - dieses Gerät nicht selbst das Anzeige-Gerät ist und nicht schon verbunden ist,
       - der eigene Name (ct_me) in der Lobby steht (oder noch kein Name gewählt ist; der Name des
         Anzeige-Geräts spielt keine Rolle, das kann ein gemeinsames Tablet sein),
       - das Banner für diese Lobby nicht weggeklickt wurde (ct_lobx). */
  var R = App.rooms, ALIVE = 25000;
  var LOBS = {}, BEATS = {}, OFFB = {}, SHOWN = '', OFF = null, VIB = {};
  var el = document.createElement('div');
  el.id = 'lobban'; el.setAttribute('role', 'status');
  document.body.appendChild(el);

  function key(code){ return code; }   /* pro Raum: weggeklickt bleibt weggeklickt, auch wenn das Spiel startet */
  function gone(){ return App.store.json('ct_lobx', {}) || {}; }
  function dismiss(k){
    var g = gone(), now = Date.now();
    Object.keys(g).forEach(function(x){ if(now - g[x] > 6 * 3600000) delete g[x]; });
    g[k] = now; App.store.setJson('ct_lobx', g);
  }

  /* Herzschlag pro Lobby beobachten (nur ein kleiner Zahlenwert) */
  function beats(){
    Object.keys(OFFB).forEach(function(c){ if(!LOBS[c]){ OFFB[c](); delete OFFB[c]; delete BEATS[c]; } });
    Object.keys(LOBS).forEach(function(c){
      if(OFFB[c]) return;
      OFFB[c] = R.watchBeat(c, function(ts){ BEATS[c] = ts; render(); });
    });
  }

  function pick(){
    var me = App.me ? App.me() : null, now = R.now(), skip = gone(), best = null;
    if(App.room && App.room.code()) return null;                 /* dieses Gerät ist selbst Anzeige-Gerät */
    if(App.joinGame && App.joinGame.code && App.joinGame.code()) return null;   /* schon verbunden */
    Object.keys(LOBS).forEach(function(c){
      var l = LOBS[c], names = String(l.p || '').split('|').filter(Boolean);
      if(!names.length || skip[key(c, l)]) return;
      if(!(now - (BEATS[c] || 0) < ALIVE)) return;
      if(me ? names.indexOf(me) < 0 : names[0] === App.TEST) return;   /* Testlobby: nur für den Testspieler */
      if(!best || (l.c || 0) > (best.l.c || 0)) best = {code:c, l:l, names:names, me:me};
    });
    return best;
  }

  function render(){
    var b = pick();
    if(b && b.me && App.joinGame.follow(b.code, b.me)) return;   /* Endbildschirm der letzten Runde: automatisch mit an den Tisch */
    var k = b ? key(b.code, b.l) : '', sig = b ? k + ':' + (b.me || '') : '';   /* neu zeichnen, wenn sich der eigene Name ändert */
    if(sig === SHOWN) return;
    SHOWN = sig;
    if(!b){ el.classList.remove('on'); return; }
    /* Kein Ersteller im Text: oft ist das Anzeige-Gerät ein gemeinsames Tablet, dessen Name nichts bedeutet */
    el.innerHTML = '<span class="lbi">' + App.ic('join', 'cur') + '</span>' +
      '<div class="lbt"><b>Lobby offen</b><small>Raum ' + esc(b.code) + ' · Komm an den Tisch</small></div>' +
      '<button type="button" class="btn lbgo" data-lob="go">Beitreten</button>' +
      '<button type="button" class="lbx" data-lob="x" aria-label="Ausblenden">✕</button>';
    el.dataset.code = b.code; el.dataset.key = k; el.dataset.me = b.me || '';
    var h = document.querySelector('header');
    el.style.top = ((h ? h.getBoundingClientRect().height : 56) + 8) + 'px';
    el.classList.add('on');
    /* Vibrieren erlaubt der Browser erst nach dem ersten Antippen der Seite */
    var ua = navigator.userActivation;
    if(!VIB[k] && document.visibilityState === 'visible' && (!ua || ua.hasBeenActive)){
      VIB[k] = true; try { if(navigator.vibrate) navigator.vibrate([60, 50, 60]); } catch(e){} }
  }

  el.addEventListener('click', function(e){
    var t = e.target.closest('[data-lob]'); if(!t) return;
    var code = el.dataset.code, k = el.dataset.key, me = el.dataset.me;
    if(t.getAttribute('data-lob') === 'x'){ dismiss(k); return render(); }
    el.classList.remove('on'); SHOWN = '-';   /* Beitreten abgebrochen: beim nächsten Prüfen wieder zeigen */
    if(me && App.joinGame.as) App.joinGame.as(code, me); else App.joinGame(code);
  });

  function watch(){
    if(OFF) return;
    OFF = R.watchLobbies(function(all){ LOBS = all || {}; beats(); render(); });
  }
  /* Starten, sobald die Daten (Spielernamen) da sind; Herzschlag-Alter regelmässig neu prüfen */
  if(App.dataReady) watch(); else App.on('data', watch);
  setInterval(render, 4000);
  document.addEventListener('visibilitychange', function(){ if(document.visibilityState === 'visible') render(); });
  App.on('roomCon', render);
})();
