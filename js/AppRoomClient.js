(function(){
  /* Eigenes Handy: hört live auf den Spielstand (rooms/{CODE}/s) und schreibt seine Aktionen nach rooms/{CODE}/q/{Sitz} */
  var u = App.u, LF = App.LF, R = App.rooms, STALE = 15000, BEAT = 5000;
  var ROWS = {1:[1], 2:[2], 3:[3], 4:[2,2], 5:[3,2], 6:[3,3], 7:[4,3]};
  var RC = null, RD = null, RDL = null, RS = null, IV = null, WL = null;
  var PT = {}, CANCEL = [], STUCK = 0, BOOTED = false, TTL = 6 * 3600000;
  var el = document.createElement('div'); el.id = 'rmc'; document.body.appendChild(el);
  var FX = document.createElement('div'); FX.id = 'rcfx'; document.body.appendChild(FX);
  var FXT = null;
  function vibr(p){ try { if(navigator.vibrate) navigator.vibrate(p); } catch(e){} }
  function fxHide(){ clearTimeout(FXT); FX.className = ''; FX.innerHTML = ''; }
  /* Ausscheiden / Sieg erkennen: nur bei einer Änderung, nicht beim ersten Stand nach dem Verbinden */
  function fxCheck(){
    var s = RC.st; if(!s || !s.p || s.lobby || s.ended) return;
    var me = s.p[RC.seat]; if(!me) return;
    var out = !!me.out, win = s.win ? s.win.i : -1;
    if(!RC.fx){ RC.fx = {out:out, win:win}; return; }
    if(out && !RC.fx.out && win < 0) fxShow('ko');
    if(win >= 0 && win !== RC.fx.win) fxShow(win === RC.seat ? 'win' : 'lose');
    if(win < 0 && RC.fx.win >= 0) fxHide();
    RC.fx = {out:out, win:win};
  }
  /* ---------- Interaktionen: NEIN!, RACHE, Rache ist süss ---------- */
  var STEL = document.createElement('div'); STEL.id = 'rcstamps'; document.body.appendChild(STEL);
  var EMEL = document.createElement('div'); EMEL.id = 'rcemos'; document.body.appendChild(EMEL);   /* Emotes: unter den Fenstern */
  /* Salz: wie salzig ist Spieler j (j ist das Opfer) */
  function grl(v, j){ return (v.ia || []).filter(function(e){ return e[2] === 'grl' && e[1] === j; }).length; }
  function nein(){
    var v = view();
    /* 1. Tipp: Ziel wählen (Gegner antippen); 2. Tipp auf NEIN! = Spieler am Zug */
    if(RC.pick === 'ctr' && v.act !== RC.seat && v.p[v.act] && !v.p[v.act].out){ pickEnd(); return sendIa('ctr', v.act); }
    pickStart('ctr');
  }
  /* SALZ: 1. Tipp = Ziel wählen (Gegner oder „Alle Gegner“); 2. Tipp = Spieler am Zug */
  function salz(){
    var v = view();
    if(RC.pick === 'grl' && v.act !== RC.seat && v.p[v.act] && !v.p[v.act].out){ pickEnd(); return sendIa('grl', v.act); }
    pickStart('grl');
  }
  function sendIa(k, to){ act({t:k, to:to}); vibr(40); }
  /* Antippen der eigenen Salz-Anzeige: wegen wem bin ich salzig? */
  function saltSheet(){
    var v = view(), c = {};
    (v.ia || []).forEach(function(e){ if(e[2] === 'grl' && e[1] === RC.seat && v.p[e[0]]) c[e[0]] = (c[e[0]] || 0) + 1; });
    var ks = Object.keys(c).sort(function(a, b){ return c[b] - c[a]; });
    App.sheet.open('<h2>' + App.ic('salt') + ' Du bist salzig wegen …</h2>' + (ks.length ? ks.map(function(j){
      return '<div class="rcsl"><span class="pdot" style="background:' + App.pcolor(v.p[j].n) + '"></span><b>' + esc(v.p[j].n) + '</b><span>' + App.ic('salt') + ' ' + c[j] + '</span></div>';
    }).join('') : '<div class="empty">Noch nichts.</div>') + '<div class="hint">Nimmst du einen davon raus: ' + App.ic('swords','ky') + ' Rache ist süss!</div>', {key:'rc-salt'});
  }
  function pickStart(k){
    RC.pick = k; RC.html = ''; paint();
    clearTimeout(RC.pickT); RC.pickT = setTimeout(pickEnd, 8000);
  }
  function pickEnd(){ if(!RC) return; clearTimeout(RC.pickT); RC.pick = null; RC.html = ''; paint(); }
  /* Salz auf alle Gegner (z. B. Wipe) */
  function pickAll(){
    var v = view(), js = [];
    v.p.forEach(function(p, j){ if(j !== RC.seat && !p.out) js.push(j); });
    pickEnd();
    js.forEach(function(j){ act({t:'grl', to:j, all:1}); });   /* all = nicht mit NEIN! zusammenlegen */
    vibr(40);
  }
  /* Antippen eines Gegners im Auswahl-Modus = Ziel */
  document.addEventListener('click', function(e){
    if(!RC || !RC.pick || !e.target.closest) return;
    if(RC.pick === 'grl' && e.target.closest('#rmc .rcall')){ e.stopPropagation(); return pickAll(); }   /* Salz an alle Gegner */
    var o = e.target.closest('#rmc .rco[data-oi]:not(.rcall)'); if(!o) return;
    var j = +o.getAttribute('data-oi'), v = view();
    if(!v.p[j] || v.p[j].out) return;
    e.stopPropagation();
    var k = RC.pick; pickEnd(); sendIa(k, j);
  }, true);
  function iaCheck(){
    var s = RC.st; if(!s || !s.p || s.lobby || s.rolling || s.mul) return;
    var list = s.ia || [], first = !RC.iaSeen;
    if(first) RC.iaSeen = {};
    list.forEach(function(e){
      if(RC.iaSeen[e[3]]) return;
      RC.iaSeen[e[3]] = true;
      if(!first){ if(e[2] === 'rev') setTimeout(function(){ iaDuel(e, s); }, 1300); else iaStamp(e, s); }
    });
    if(!App.store.get('ct_iaintro')) setTimeout(iaIntro, 600);
  }
  /* ---------- Emotes (AppEmotes.js) ---------- */
  function emoCheck(){
    var s = RC.st; if(!s || !s.p || s.lobby) return;
    var first = !RC.emSeen; if(first) RC.emSeen = {};
    (s.em || []).forEach(function(e){
      if(RC.emSeen[e[2]]) return;
      RC.emSeen[e[2]] = true;
      if(!first && R.now() - e[3] < 8000) emoShow(e[0], e[1]);   /* nichts Altes nachholen (App war im Hintergrund) */
    });
  }
  function emoShow(i, k){
    var tile = i === RC.seat ? $('#rmc .rcme') : $('#rmc .rco[data-oi="' + i + '"]'), p = RC.st.p[i];
    if(!tile || !p) return;
    var r = tile.getBoundingClientRect(), z = tile.querySelector('.lf,.olf');
    App.emotes.show(EMEL, k, p.n, r.width, r.height, z ? z.getBoundingClientRect().width : 0, i, r.left, r.top);
  }
  function emoSheet(){
    App.sheet.open('<h2>Emote</h2>' + App.emotes.grid(RC.n, function(k){ return 'data-rce="' + k + '"'; }), {key:'rc-emo'});
  }
  /* Eigenes Emote sofort zeigen; das Anzeige-Gerät verteilt es an die anderen */
  function emoSend(k){
    App.sheet.close();
    if(!RC.st || !RC.st.p || Date.now() - (RC.emAt || 0) < 1200) return;
    RC.emAt = Date.now();
    var a = {t:'emo', e:k, at:R.now()};
    act(a); vibr(20);
    if(!RC.emSeen) RC.emSeen = {};
    RC.emSeen[RC.dev + ':' + a.id] = true;
    emoShow(RC.seat, k);
  }
  function iaStamp(e, s){
    var on = e[1];   /* Stempel immer auf dem Getroffenen */
    var tile = on === RC.seat ? $('#rmc .rcme') : $('#rmc .rco[data-oi="' + on + '"]');
    var info = App.LF && App.LF.stampHtml ? App.LF.stampHtml({f:e[0], t:e[1], k:e[2]}, s.p) : null;
    if(!tile || !info) return;
    var r = tile.getBoundingClientRect(), d = App.LF.makeStamp(info, r.width, on === RC.seat ? 46 : 30, 'rcstamp', r.height);
    d.style.left = r.left + 'px'; d.style.top = r.top + 'px'; d.style.width = r.width + 'px'; d.style.height = r.height + 'px';   /* nicht cssText: sonst gehen --fs/--pt verloren */
    STEL.appendChild(d);
    if(on === RC.seat) vibr([60, 40, 60]);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, e[2] === 'grl' ? 2600 : 1900);
  }
  function iaDuel(e, s){
    var a = s.p[e[0]], b = s.p[e[1]]; if(!a || !b) return;
    if(e[0] === RC.seat) vibr([100, 60, 100, 60, 300]);
    App.LF.showDuel(a, b);
  }
  /* Kurzanleitung beim ersten Mal */
  function iaIntro(){
    if(App.store.get('ct_iaintro') || App.sheet.isOpen()) return;
    App.store.set('ct_iaintro', '1');
    App.sheet.open('<div class="rcintro"><h2>Neue Knöpfe</h2>' +
      '<div class="rcir"><div class="rcik rcno">' + App.ic('nein','cur') + ' NEIN!</div><p>Du <b>counterst</b> oder verhinderst etwas. Danach den Spieler antippen, den du counterst, oder <b>NEIN! nochmals</b> für den Spieler am Zug.</p></div>' +
      '<div class="rcir"><div class="rcik rcrg">' + App.ic('salt','cur') + ' SALZ</div><p>Du hast etwas <b>zerstört, geklaut, exiliert</b> oder abwerfen lassen. Danach den <b>betroffenen Spieler</b> antippen, <b>SALZ nochmals</b> für den Spieler am Zug oder „Alle Gegner“, z. B. bei einem Wipe.</p></div>' +
      '<div class="rcir"><div class="rcik rctop">' + App.ic('undo') + ' ' + App.ic('pause') + '</div><p>Oben: <b>' + App.ic('undo') + '</b> macht die <b>letzte Aktion im Spiel</b> rückgängig, egal von wem, <b>' + App.ic('pause') + '</b> pausiert das Spiel für alle.</p></div>' +
      '<div class="hint">Wer wegen dir salzig ist und dich später rausnimmt: ' + App.ic('swords','ky') + ' Rache ist süss!</div>' +
      '<button type="button" class="btn" data-shx="1" style="width:100%">Verstanden</button></div>', {key:'rc-intro'});
  }

  function fxShow(k){
    var s = RC.st, me = s.p[RC.seat];
    clearTimeout(FXT);
    if(k === 'ko'){
      vibr([300, 100, 300]);
      FX.className = 'on ko';
      FX.innerHTML = '<div class="fxko"><div class="fxsk">' + App.ic('skull','cur') + '</div><b>Ausgeschieden</b><span>' + esc(me.why || '') + '</span></div>';
      FXT = setTimeout(fxHide, 2800);
      return;
    }
    var w = s.p[s.win.i];
    if(k === 'win'){
      var kills = s.p.filter(function(q){ return q.k === w.n; }).length;
      vibr([100, 60, 100, 60, 300]);
      FX.className = 'on';
      FX.innerHTML = App.champHtml({n:w.n, deck:w.deck, art:w.art, alt:!s.win.auto, round:s.round, time:u.clock(s.tot || 0), kills:kills,
        btns:'<button type="button" class="btn" data-rcfx="close">Schliessen</button>'});
      App.confetti(FX.querySelector('.chcf'), [App.pcolor(w.n), '#00e0ff', '#ff3bd4', '#ffffff'], 5000);
      return;
    }
    vibr(200);
    FX.className = 'on lose';
    FX.innerHTML = '<div class="fxlose"><div>' + App.ic('trophy') + '</div><b>' + esc(w.n) + ' gewinnt</b></div>';
    FXT = setTimeout(fxHide, 3200);
  }
  FX.addEventListener('click', function(e){ if(e.target.closest('[data-rcfx]') || FX.classList.contains('lose')) fxHide(); });

  function hideToast(){ var t = $('#toast'); if(t) t.style.display = 'none'; }
  function saved(){ return App.store.json('ct_rc', null); }
  function setSaved(o){ App.store.setJson('ct_rc', o); }
  function devId(){ var a = 'abcdefghijklmnopqrstuvwxyz0123456789', s = ''; for(var i = 0; i < 12; i++) s += a.charAt(Math.floor(Math.random() * 36)); return s; }
  function wake(){ try { if(navigator.wakeLock) navigator.wakeLock.request('screen').then(function(w){ WL = w; }).catch(function(){}); } catch(e){} }
  function gcd(a, b){ return b ? gcd(b, a % b) : a; }

  /* ---------- Beitreten ---------- */
  function join(pref){
    var sv = saved();
    var box = App.sheet.open('<h2>' + App.ic('join') + ' Spiel beitreten</h2>' +
      '<button type="button" class="btn rcqrbtn" data-rc="scan">' + App.ic('camera','cur') + ' QR-Code scannen</button><div id="rcscan"></div>' + photoBtn('') +
      '<div class="rcor"><span>oder Code eingeben</span></div>' +
      '<input id="rcin" class="rcin" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" value="' + esc(pref || '') + '">' +
      '<button type="button" class="btn sec" data-rc="peek" style="width:100%;margin-top:10px">Beitreten</button>' +
      (sv && sv.code && !RC ? '<button type="button" class="opt" data-rcjoin="again" style="margin-top:12px">' + App.ic('recycle') + ' Wieder verbinden mit Raum ' + esc(sv.code) + (sv.n ? ' als ' + esc(sv.n) : '') + '</button>' : '') +
      '<div class="hint" style="margin-top:12px">Den Code und den QR-Code zeigt das Anzeige-Handy in der Lobby oder im Menü unter „Handys verbinden“.</div>',
      {key:'rc-join', onClose:stopScan});
    var i = $('#rcin', box);
    i.onkeydown = function(e){ if(e.key === 'Enter') peek(); };
    i.oninput = function(){ var c = i.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if(c !== i.value) i.value = c; if(c.length === 4) peek(); };
    if(pref && pref.length === 4) peek();
  }
  App.joinGame = function(code){ join(typeof code === 'string' ? code : ''); };
  /* Raum, mit dem dieses Handy gerade in einem laufenden Spiel verbunden ist ('' nach Spielende) */
  App.joinGame.code = function(){ return RC && !RC.gone && !(RC.st && RC.st.ended) ? RC.code : ''; };
  /* Dieses Handy zeigt noch das Ende einer Runde und am gleichen Tisch ist eine neue Lobby offen: von selbst mitkommen.
     true = wird geprüft oder verbunden (kein Banner nötig) */
  var FOL = {};
  App.joinGame.follow = function(code, name){
    if(!RC || !RC.st || !RC.st.ended || RC.code === code || FOL[code] === 'no') return false;
    if(FOL[code]) return true;
    var me = RC; FOL[code] = 'wait';
    R.peek(code).then(function(r){
      if(RC === me && r && r.s && r.s.lobby && r.s.prev === me.code){ fxHide(); vibr(40); start(code, -1, me.n || name); }
      else FOL[code] = 'no';
    }, function(){ delete FOL[code]; });
    return true;
  };
  /* Direkt als „name“ beitreten (Lobby-Banner); klappt das nicht, öffnet sich die normale Auswahl */
  App.joinGame.as = function(code, name){
    App.busy(true, 'Verbinde …');
    R.peek(code).then(function(r){
      App.busy(false);
      var p = r && r.s && !r.s.ended && r.s.p ? r.s.p : [], i = -1;
      p.forEach(function(x, k){ if(x.n === name) i = k; });
      if(r && r.s && !r.s.ended && r.s.lobby && App.playerExists(name)) return start(code, i, name);   /* Lobby: Platz wählt man am Tisch */
      if(i >= 0 && !(r.s.con || {})[i]) return start(code, i, name);
      join(code);
    }, function(){ App.busy(false); join(code); });
  };

  /* ---------- QR-Code scannen: BarcodeDetector (Android/Chrome), sonst jsQR (wird nur dann geladen) ---------- */
  var SCAN = null;
  function codeFrom(txt){
    txt = String(txt || '').trim();
    var m = /[?&]join=([A-Za-z0-9]{4})/.exec(txt);
    if(m) return m[1].toUpperCase();
    return /^[A-Za-z0-9]{4}$/.test(txt) ? txt.toUpperCase() : '';
  }
  function loadJsQR(){
    if(window.jsQR) return Promise.resolve(window.jsQR);
    return new Promise(function(ok, bad){
      var sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
      sc.onload = function(){ ok(window.jsQR); };
      sc.onerror = function(){ bad(new Error('QR-Leser konnte nicht geladen werden (Internet?).')); };
      document.head.appendChild(sc);
    });
  }
  function nativeQR(){
    try { return window.BarcodeDetector ? new window.BarcodeDetector({formats:['qr_code']}) : null; } catch(e){ return null; }
  }
  /* Bild (Video, Foto) auf eine Leinwand zeichnen und mit jsQR lesen */
  function jsqrRead(src, w, h, max, both){
    return loadJsQR().then(function(q){
      if(!w || !h) return '';
      var c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently:true});
      var s = Math.min(1, max / Math.max(w, h)); c.width = Math.round(w * s); c.height = Math.round(h * s);
      x.drawImage(src, 0, 0, c.width, c.height);
      var r = q(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, {inversionAttempts:both ? 'attemptBoth' : 'dontInvert'});
      return r ? r.data : '';
    });
  }
  function detector(){
    var bd = nativeQR();
    if(bd) return Promise.resolve(function(v){ return bd.detect(v).then(function(r){ return r && r[0] ? r[0].rawValue : ''; }); });
    return loadJsQR().then(function(){ return function(v){ return jsqrRead(v, v.videoWidth, v.videoHeight, 640, false); }; });
  }

  /* ---------- QR-Code aus einem Foto: braucht keine Kamera-Erlaubnis (Handy-Kamera-App macht das Foto) ---------- */
  function photoBtn(cls){
    return '<label class="btn rcphoto ' + (cls || 'sec') + '">' + App.ic('camera','cur') + ' Foto vom QR-Code aufnehmen<input type="file" accept="image/*" capture="environment" data-rcfile hidden></label>';
  }
  function bitmap(file){
    if(window.createImageBitmap) return createImageBitmap(file);
    return new Promise(function(ok, bad){
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function(){ ok(im); }; im.onerror = function(){ bad(new Error('Foto konnte nicht gelesen werden.')); };
      im.src = u;
    });
  }
  function readPhoto(file){
    if(!file) return;
    App.busy(true, 'Lese QR-Code …');
    bitmap(file).then(function(img){
      var w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, bd = nativeQR();
      var first = bd ? bd.detect(img).then(function(r){ return r && r[0] ? r[0].rawValue : ''; }, function(){ return ''; }) : Promise.resolve('');
      return first.then(function(t){ return codeFrom(t) ? t : jsqrRead(img, w, h, 1200, true); })
        .then(function(t){ return codeFrom(t) ? t : jsqrRead(img, w, h, 700, true); });
    }).then(function(txt){
      App.busy(false);
      var c = codeFrom(txt);
      if(!c) return App.toast('Kein QR-Code erkannt. Nochmals näher und gerade fotografieren oder den Code eintippen.', true);
      try { if(navigator.vibrate) navigator.vibrate(40); } catch(e){}
      if(App.sheet.key() !== 'rc-join') join(c);
      else { var i = $('#rcin'); if(i) i.value = c; peek(); }
    }, function(e){ App.busy(false); App.toast(App.err(e), true); });
  }
  document.addEventListener('change', function(e){
    var t = e.target;
    if(t && t.hasAttribute && t.hasAttribute('data-rcfile')){ var f = t.files && t.files[0]; t.value = ''; readPhoto(f); }
  });
  function stopScan(){
    if(!SCAN) return;
    SCAN.on = false;
    try { SCAN.stream.getTracks().forEach(function(t){ t.stop(); }); } catch(e){}
    SCAN = null;
    var b = $('#rcscan'); if(b){ b.innerHTML = ''; b.classList.remove('on'); }
  }
  function scan(){
    if(SCAN) return stopScan();
    var box = $('#rcscan'); if(!box) return;
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return App.toast('Keine Kamera verfügbar. Nimm die Kamera-App oder gib den Code ein.', true);
    box.classList.add('on'); box.innerHTML = '<div class="empty">Kamera startet …</div>';
    var me = SCAN = {on:true, stream:null};
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}, audio:false}).then(function(stream){
      me.stream = stream;
      if(!me.on){ stream.getTracks().forEach(function(t){ t.stop(); }); return; }
      return detector().then(function(det){
        if(!me.on) return;
        box.innerHTML = '<video playsinline muted autoplay></video><span class="rcframe"></span><small>QR-Code vom Anzeige-Handy in den Rahmen halten</small>';
        var v = box.querySelector('video'); v.srcObject = stream;
        try { v.play(); } catch(e){}
        (function loop(){
          if(!me.on) return;
          det(v).then(function(txt){
            if(!me.on) return;
            var c = codeFrom(txt);
            if(c){
              try { if(navigator.vibrate) navigator.vibrate(40); } catch(e){}
              stopScan();
              var i = $('#rcin'); if(i) i.value = c;
              return peek();
            }
            setTimeout(loop, 250);
          }, function(){ setTimeout(loop, 400); });
        })();
      });
    }).catch(function(e){
      stopScan();
      if(!/Permission|NotAllowed|Security/i.test(String(e && (e.name || e.message)))) return App.toast(App.err(e), true);
      var apk = /; wv\)/.test(navigator.userAgent);   /* Android-App (WebView) */
      var pwa = !apk && window.matchMedia && matchMedia('(display-mode: standalone)').matches;
      App.sheet.open('<h2>' + App.ic('camera') + ' Live-Kamera nicht erlaubt</h2>' +
        '<div class="hint">Kein Problem: Mach einfach ein Foto vom QR-Code. Dafür braucht die App keine Erlaubnis.</div>' + photoBtn('rcbig') +
        '<button type="button" class="btn sec" data-rcjoin="new" style="width:100%;margin-top:8px">' + App.ic('keyboard','cur') + ' Code eintippen</button>' +
        '<div class="hint" style="margin-top:14px">Live-Kamera dauerhaft freigeben: ' + (apk
          ? 'Android-Einstellungen → Apps → Commander Tracker → Berechtigungen → Kamera.'
          : pwa ? 'App-Symbol lange drücken → App-Info (ⓘ) → Berechtigungen bzw. Website-Einstellungen → Kamera → Erlauben. iPhone: Einstellungen → Safari → Kamera.'
          : 'Neben der Adresse aufs Schloss-Symbol tippen → Berechtigungen → Kamera erlauben, Seite neu laden. iPhone: Einstellungen → Safari → Kamera.') + '</div>', {key:'rc-cam'});
    });
  }
  function peek(){
    var code = String(($('#rcin') || {}).value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if(code.length !== 4) return App.toast('Der Code hat 4 Zeichen.');
    App.busy(true, 'Suche Raum …');
    R.peek(code).then(function(r){
      App.busy(false);
      if(!r || !r.s || r.s.ended || !r.s.p || (!r.s.p.length && !r.s.lobby)) return App.toast('Raum nicht gefunden oder das Spiel läuft noch nicht.', true);
      var me = App.me ? App.me() : null;
      var lob = r.s.lobby, list = lob ? App.names().map(function(n){ return {n:n}; }) : r.s.p;
      App.sheet.open('<h2>Wer bist du?</h2><div class="hint">Raum ' + esc(code) + '</div>' + list.map(function(p, i){
        if(lob) i = -1;
        return '<button type="button" class="opt' + (p.n === me ? ' sel' : '') + '" data-rcseat="' + i + '" data-rccode="' + esc(code) +
          '" data-rcname="' + esc(p.n) + '"><span class="ot">' + esc(p.n) + '<small>' + esc(p.deck || '') +
          ((lob ? (r.s.here || []).indexOf(p.n) >= 0 : (r.s.con || {})[i]) ? (lob ? '' : ' · ') + 'bereits ein Handy verbunden' : '') + '</small></span></button>';
      }).join(''), {key:'rc-seat'});
    }, function(e){ App.busy(false); App.toast(App.err(e), true); });
  }
  function start(code, seat, name){
    App.sheet.close();
    if(RC) unsub();
    RC = {code:code, seat:seat, dev:devId(), seq:0, pend:[], st:null, v:0, recvAt:0, ts:0, busy:false, again:false,
          sentAt:0, err:'', online:true, gone:false, wasAct:false, drag:false, hold:false, html:'', off:[], n:name || '', wid:0, ws:-1};
    setSaved({code:code, seat:seat, n:name || '', on:true, ts:Date.now()});
    if(name && App.setMe && App.playerExists(name)) App.setMe(name);
    el.classList.add('on'); document.body.style.overflow = 'hidden';
    App.layers.push('rmc', function(){ leave(false); });
    wake(); paint();
    var me = RC;
    RC.off.push(R.watchState(code, function(r){ if(RC === me) state(r); }));
    RC.off.push(R.online(function(on){ if(RC !== me) return; RC.online = on; if(on) send(); paint(); }));
    clearInterval(IV); IV = setInterval(beat, 1000);
    send();
  }
  function unsub(){ if(RC) RC.off.forEach(function(f){ try { f(); } catch(e){} }); }
  function leave(forget){
    if(!RC) return;
    if(RC.st && RC.st.lobby && !RC.gone) R.wait(RC.code, RC.dev, null).catch(function(){});   /* Lobby: sofort als weg anzeigen */
    unsub(); clearInterval(IV);
    if(forget) setSaved(null);
    else { var sv = saved(); if(sv){ sv.on = false; setSaved(sv); } }   /* ✕: kein Auto-Verbinden, Knopf bleibt */
    RC = null; RD = null; RS = null; fxHide(); STEL.innerHTML = EMEL.innerHTML = '';
    if(App.sheet.isOpen()) App.sheet.close();
    el.classList.remove('on'); el.innerHTML = ''; document.body.style.overflow = '';
    if(WL){ try { WL.release(); } catch(e){} WL = null; }
    App.layers.drop('rmc');
    App.refreshTab('new');
  }

  /* ---------- Synchronisieren ---------- */
  function lag(){ return RC && RC.ts ? R.now() - RC.ts : 0; }
  /* Neuer Spielstand vom Anzeige-Gerät (oder null = Raum weg) */
  function state(r){
    if(!r || !r.j){
      if(r === null){
        if(RC.resumed && !RC.st){ hideToast(); return leave(true); }   /* altes Spiel ist vorbei: nichts anzeigen */
        RC.gone = true; paint();
      }
      return;
    }
    RC.ts = Number(r.ts) || 0;
    if(r.v !== RC.v || !RC.st){
      try { RC.st = JSON.parse(r.j); } catch(e){ return; }
      /* Wiederverbinden nach dem Öffnen: Spiel ist schon länger vorbei → still vergessen statt „Spiel beendet“ */
      if(RC.resumed && RC.st.ended && !RC.v && R.now() - RC.ts > 600000){ hideToast(); return leave(true); }
      RC.v = r.v; RC.recvAt = Date.now();
    }
    var lobby = !!RC.st.lobby, first = RC.lob === undefined;
    if(RC.st.p && !RC.st.ended){
      /* Platz über den Namen bestimmen: in der Lobby kann er jederzeit wechseln */
      if(!RC.n && RC.st.p[RC.seat]) RC.n = RC.st.p[RC.seat].n;
      var seat = -1; RC.st.p.forEach(function(p, i){ if(p.n === RC.n) seat = i; });
      if(seat !== RC.seat){
        if(lobby && seat >= 0 && !first) vibr(40);
        RC.seat = seat;
        var sv = saved(); if(sv && sv.code === RC.code){ sv.seat = seat; setSaved(sv); }
      }
      if(RC.lob && !lobby && /^e(pick|new)$/.test(App.sheet.key() || '')) App.sheet.close();   /* Spiel startet: Deckwahl zu */
      if(first || RC.lob !== lobby){ RC.lob = lobby; send(); }
    }
    fxCheck(); iaCheck(); emoCheck();
    var ack = ((RC.st.acks || {})[RC.seat] || {})[RC.dev] || 0;
    RC.pend = RC.pend.filter(function(a){ return a.id > ack; });
    if(!RC.st.ended && RC.st.p){
      var p = RC.st.p[RC.seat], act = !!p && RC.st.act === RC.seat && !RC.st.win && !p.out && !RC.st.lobby && !RC.st.rolling;
      if(RC.st.mul) act = App.mull.cur(RC.st.mul) === RC.seat ? 'mul' : false;   /* mit Mulligan-Frage dran */
      if(act && act !== RC.wasAct){ try { if(navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch(e){} RC.flash = Date.now(); }
      RC.wasAct = act;
    }
    paint();
  }
  /* Offene Aktionen schreiben (ersetzt die Liste dieses Sitzes). Offline wartet Firebase und schreibt beim Wiederverbinden. */
  function send(){
    if(!RC || RC.gone || !RC.st || RC.st.ended || (!RC.st.lobby && RC.seat < 0)) return;
    if(RC.busy){ RC.again = true; return; }
    RC.busy = true; RC.again = false; RC.sentAt = Date.now();
    var me = RC;
    (RC.st.lobby ? R.wait(RC.code, RC.dev, {n:RC.n, id:RC.wid, s:RC.ws, d:RC.wd}) : R.send(RC.code, RC.seat, RC.dev, JSON.stringify(RC.pend.slice(0, 200)))).then(function(){
      if(RC !== me) return;
      RC.busy = false; RC.err = '';
      if(RC.again) send(); else paint();
    }, function(e){
      if(RC !== me) return;
      RC.busy = false; RC.err = App.err(e); paint();
      setTimeout(send, 3000);
    });
  }
  function kick(){ send(); }
  /* Lobby: freien Platz nehmen; eigener Platz = Deck wählen oder aufstehen */
  function sit(i){
    if(!RC || !RC.st || !RC.st.lobby) return;
    if(i >= 0 && i === (RC.st.sl || [])[RC.seat]) return deckPick();
    ask(i, '');
  }
  function ask(i, d){ RC.ws = i; RC.wd = d; RC.wid++; vibr(15); send(); paint(); }
  function deckPick(){
    App.entry.deckFor(RC.st.p.map(function(p){ return {p:p.n, d:p.did || ''}; }), RC.n, function(d){
      var i = RC && RC.st && RC.st.lobby ? (RC.st.sl || [])[RC.seat] : -1;
      if(i >= 0 && d) ask(i, d);
    }, '<button type="button" class="opt" data-rcup="1">' + App.ic('undo') + ' Vom Platz aufstehen</button>');
  }
  /* Jede Sekunde: Uhr und Status auffrischen, alle 5 s Herzschlag ("verbunden" auf dem Anzeige-Gerät) */
  function beat(){
    if(!RC) return;
    if(Date.now() - RC.sentAt > BEAT) send();
    paint();
  }
  function act(a){
    if(!RC || !RC.st || RC.st.ended) return;
    a.id = ++RC.seq; RC.pend.push(a);
    paint(); kick();
  }

  /* ---------- Eigene Aenderungen sofort anzeigen ---------- */
  function local(v, a){
    var me = v.p[RC.seat]; if(!me) return;
    if(a.t === 'life') me.life += a.d;
    else if(a.t === 'mul'){
      if(v.mul && v.mul.n[RC.seat] === a.n && App.mull.open(v.mul, RC.seat) && App.mull.cur(v.mul) !== RC.seat){ v.mul.v = v.mul.v || {}; v.mul.v[RC.seat] = a.k; }   /* im Voraus gewählt */
      else if(v.mul && App.mull.cur(v.mul) === RC.seat && v.mul.n[RC.seat] === a.n && App.mull.step(v.mul, a.k === 'k')){ delete v.mul; v.paused = false; v.el = RC.recvAt - Date.now(); }
    }
    else if(a.t === 'pause'){ if(!v.win){ v.paused = true; v.pb = me.n; } }
    else if(a.t === 'resume') v.paused = false;
    else if(a.t === 'undo'){ if(v.un) v.un[RC.seat] = Math.max(0, (v.un[RC.seat] || 0) - 1); }
    else if(a.t === 'safe') me.safe = !me.safe;
    else if(a.t === 'cnt') me[a.k] = Math.max(0, (me[a.k] || 0) + a.d);
    else if(a.t === 'cmd'){
      var q = v.p[a.j], src = q && (q.src || [])[a.s || 0]; if(!src) return;
      var o = me.cmd[src] || 0, n = Math.max(0, o + a.d);
      me.cmd[src] = n; if(v.cmdLife) me.life -= (n - o);
    } else if(a.t === 'dmg'){
      var tg = a.all ? v.p.map(function(p, j){ return j; }).filter(function(j){ return j !== RC.seat && !v.p[j].out; }) : [a.to];
      var si = a.k.indexOf('cmd') === 0 ? +a.k.slice(3) : -1, s2 = si >= 0 ? (me.src || [])[si] : null;
      tg.forEach(function(j){
        var p = v.p[j]; if(!p) return;
        if(a.k === 'poi') p.poi += a.n;
        else if(s2){ p.cmd[s2] = (p.cmd[s2] || 0) + a.n; if(v.cmdLife) p.life -= a.n; }
        else p.life -= a.n;
        if(a.px && a.k !== 'poi') p.poi += a.px;
      });
      if(a.ll) me.life += a.n * tg.length;
    }
  }
  function view(){ var v = JSON.parse(JSON.stringify(RC.st)); if(v.p) RC.pend.forEach(function(a){ local(v, a); }); return v; }
  function nextAlive(v){ var n = v.p.length; for(var k = 1; k <= n; k++){ var j = ((v.act + (v.rev ? -k : k)) % n + n) % n; if(!v.p[j].out) return j; } return v.act; }
  function elapsed(v){ return v.el + (v.paused ? 0 : Date.now() - RC.recvAt); }
  function stage(v){
    if(v.paused || !LF.opt.rem) return 0;
    var t = elapsed(v), T = LF.opt.rem * 60000;
    return t > 2 * T ? 2 : t > T ? 1 : 0;
  }

  /* ---------- Anzeige ---------- */
  function msg(t, s){
    return '<div class="rcmsg"><div class="card"><h2>' + esc(t) + '</h2>' + (s ? '<p class="mut">' + esc(s) + '</p>' : '') +
      '<button type="button" class="btn" data-rcx="' + (RC.gone || (RC.st && RC.st.ended) ? 'forget' : 'leave') + '">Schliessen</button></div></div>';
  }
  /* Spiel vorbei: mit Ergebnis (wenn es einen Sieger gab), sonst kurze Meldung */
  function ended(fin){
    if(!fin || !fin.w) return msg('Spiel beendet', 'Das Anzeige-Gerät hat das Spiel beendet.');
    var me = RC.n || '', pl = (fin.o || []).indexOf(me) + 1;
    return '<div class="rcmsg"><div class="card rcend"><div class="rcendi">' + (fin.w === me ? App.ic('trophy') : App.ic('finish')) + '</div>' +
      '<h2>' + (fin.w === me ? 'Du hast gewonnen!' : esc(fin.w) + ' gewinnt') + '</h2>' +
      (pl ? '<p class="mut">Du bist auf Platz <b>' + pl + '</b> von ' + fin.o.length + '.</p>' : '') +
      '<p class="mut">Das Ergebnis wird am Anzeige-Gerät gespeichert.</p>' +
      '<button type="button" class="btn" data-rcx="forget">Schliessen</button></div></div>';
  }
  /* Lobby: Tisch mit Platzwahl; danach kurz das Auswürfeln */
  function wait(v){
    if(v.rolling) return '<div class="rcmsg"><div class="card rcwait"><div class="rcdice">' + App.ic('dice') + '</div><h2>Startspieler wird ausgewürfelt …</h2><p class="mut">Schau aufs Anzeige-Handy.</p></div></div>';
    var here = v.here || [], sl = v.sl || [], mine = RC.seat >= 0 ? sl[RC.seat] : -1, at = {};
    sl.forEach(function(k, i){ at[k] = i; });
    var open = RC.wid > ((v.wa || {})[RC.dev] || 0) && !RC.wd ? RC.ws : -1;   /* gewünschter Platz, noch nicht bestätigt */
    var idle = here.filter(function(n){ return n !== RC.n && !v.p.some(function(p){ return p.n === n; }); });
    return '<div class="rclob"><div class="rclh">' + App.avatar(RC.n, 'sm') + '<div><b>' + esc(RC.n) + '</b><small>Raum ' + esc(RC.code) + '</small></div>' +
      '<button type="button" class="btn sec" data-rcx="leave">Verlassen</button></div>' +
      '<h2>' + (mine >= 0 ? 'Du sitzt auf Platz ' + (mine + 1) : 'Wo sitzt du?') + '</h2>' +
      '<p class="mut">' + (RC.err || !RC.online ? 'Keine Verbindung …' : lag() > STALE ? 'Das Anzeige-Gerät antwortet nicht.' : mine >= 0 ? 'Tippe deinen Platz an, um das Deck zu ändern, oder einen freien zum Wechseln.' : 'Tippe einen freien Platz an.') + '</p>' +
      App.board(v.sn || 4, 'big', {plain:true, cell:function(k, c, pos){
        var i = at[k], p = v.p[i];
        if(!p) return '<button type="button" class="tt free' + c + (open === k ? ' want' : '') + '" data-rcsit="' + k + '" style="' + pos + '"><span><b>' + (k + 1) + '</b>' + (open === k ? 'Moment …' : 'Hier sitzen') + '</span></button>';
        return '<button type="button" class="tt' + c + (i === RC.seat ? ' mine' : '') + '" data-rcsit="' + k + '"' + (i === RC.seat ? '' : ' disabled') + ' style="' + pos + ';--pc:' + App.pcolor(p.n) + '">' +
          (p.art ? '<i class="tart" style="' + (p.art2 ? '' : 'background-image:url(\'' + esc(p.art.replace(/'/g, '%27')) + '\')') + '">' + (p.art2 ? App.ppImgs(p.art, p.art2) : '') + '</i>' : '') +
          '<i class="tn">' + (k + 1) + '</i><span class="tx"><b>' + esc(p.n) + '</b><small>' + (p.deck ? esc(p.deck) : i === RC.seat ? 'Deck wählen …' : '') + '</small></span></button>';
      }}) +
      (mine >= 0 ? '<button type="button" class="btn rclobd" data-rcsit="' + mine + '">' + App.ic('cards', 'cur') + ' Deck ändern</button>' : '') +
      (idle.length ? '<p class="mut">Noch ohne Platz: ' + idle.map(esc).join(', ') + '</p>' : '') + '</div>';
  }
  function html(){
    if(RC.gone) return msg('Raum nicht mehr vorhanden', 'Das Anzeige-Gerät hat die Verbindung beendet oder der Raum ist abgelaufen.');
    if(!RC.st) return msg('Verbinde …', '');
    if(RC.st.ended) return RC.st.lob ? msg('Lobby geschlossen', 'Das Anzeige-Gerät hat die Lobby verlassen.') : ended(RC.st.fin);
    var v = view(), me = v.p[RC.seat];
    if(v.lobby) return wait(v);
    if(!me) return msg('Ohne dich gestartet', 'Für dich war kein Platz gewählt, als das Spiel begann.');
    if(v.rolling) return wait(v);
    if(v.mul) return App.mull.phone(v, RC.seat, RC.code, (v.un || [])[RC.seat]);
    var nx = nextAlive(v), act = v.act === RC.seat && !v.win && !me.out && !v.paused;
    var isNext = !act && nx === RC.seat && !me.out && !v.win && !v.paused;
    var stt = RC.err || !RC.online ? ['warn', App.ic('warn','cur') + ' Verbindung'] : lag() > STALE ? ['warn', App.ic('warn','cur') + ' Anzeige-Gerät antwortet nicht'] : RC.pend.length ? ['', App.ic('hourglass')] : ['ok', '●'];

    var un = (v.un || [])[RC.seat] || 0;
    var h = '<div class="rcw' + (RC.pick ? ' rcpick' : '') + '"><div class="rchd"><span>R <b>' + v.round + '</b>' + (v.rev ? ' ' + App.ic('reverse') : '') + (v.tot !== undefined ? ' · ' + App.ic('clock') + ' <b class="rctot"></b>' : '') + '</span>' +
      (!act && !v.win && v.p[v.act] ? '<span class="rcon">' + App.ic('play') + ' <b>' + esc(v.p[v.act].n) + '</b> <span class="rctm"></span></span>' : '') +
      '<span class="' + stt[0] + '">' + stt[1] + '</span><span class="rchb">' +
      '<button type="button" class="x hb" data-rcx="undo" aria-label="Letzte Aktion im Spiel rückgängig"' + (un ? '' : ' disabled') + '>' + App.ic('undo') + '</button>' +
      '<button type="button" class="x hb" data-rcx="pause" aria-label="Pause"' + (v.win || v.paused ? ' disabled' : '') + '>' + App.ic('pause') + '</button>' +
      '<button type="button" class="x" data-rcx="leave" aria-label="Schliessen">✕</button></span></div>';

    if(v.paused && !v.win) h += '<div class="rcpause"><div class="big">' + App.ic('pause') + '</div><b>PAUSE</b><span>' + (v.pb ? 'von ' + esc(v.pb) : 'am Anzeige-Gerät') + '</span>' +
      '<button type="button" class="btn" data-rcx="resume">' + App.ic('play','cur') + ' Weiter</button></div>';
    if(RC.pick) h += '<div class="rcwho ' + RC.pick + '"><span>' + (RC.pick === 'grl' ? App.ic('salt','cur') + ' Wen getroffen?' : App.ic('nein','cur') + ' Wen counterst du?') + '</span>' +
            '<button type="button" data-rcx="pickx" aria-label="Abbrechen">✕</button></div>';
    /* Gegner ohne Luecken verteilen */
    var opp = []; v.p.forEach(function(p, j){ if(j !== RC.seat) opp.push(j); });
    var rows = ROWS[opp.length] || [opp.length], Lc = rows.reduce(function(a, b){ return a * b / gcd(a, b); }, 1), span = [], cols = [];
    rows.forEach(function(c){ for(var k = 0; k < c; k++){ span.push(Lc / c); cols.push(c); } });
    h += '<div class="rcopp" style="grid-template-columns:repeat(' + Lc + ',minmax(0,1fr));grid-template-rows:repeat(' + rows.length + ',minmax(0,1fr))">' +
      opp.map(function(j, x){
        var p = v.p[j], l = App.rings.list(p.cmd, v.p), nar = cols[x] > 2;
        var bg = p.art ? "background-image:url('" + p.art.replace(/'/g, '%27') + "');" + (p.art2 ? "--a2:url('" + p.art2.replace(/'/g, '%27') + "');" : '') : '';
        return '<div class="rco' + (nar ? ' nar' : '') + (p.art2 ? ' pp' : '') + (j === v.act && !v.win ? ' act' : '') + (p.out ? ' out' : '') + '" data-oi="' + j + '" style="' +
          esc(bg + 'grid-column:span ' + (span[x] || 1)) + '">' + App.ppImgs(p.art, p.art2) + '<div class="sh"></div><div class="in"><div class="rgl"><div class="nm">' +
          App.pname(p.n) + (v.mon === j ? App.ic('crown') : '') + (v.ini === j ? App.ic('map') : '') + (p.safe ? App.ic('shield') : '') + ((v.con || {})[j] ? App.ic('phone') : '') +
          (grl(v, j) ? '<span class="rcgrl">' + App.ic('salt','cur') + grl(v, j) + '</span>' : '') + '</div>' +
          '<div class="olf">' + p.life + '</div><div class="rgb">' + App.rings.poison(p.poi, true) + (p.out ? App.ic('skull','cur') : '') + '</div></div>' + App.rings.mini(l, 2) + '</div>' +
          (RC.oo === j && !RC.pick ? App.rings.detail(p, l) : '') + '</div>';
      }).join('') + '</div>';

    var alive = opp.filter(function(j){ return !v.p[j].out; }).length;
    if(!me.out && !v.win && alive >= 2) h += '<div class="rco rcall" data-oi="all" role="button">' + App.ic('target','cur') + ' Alle Gegner</div>';

    /* Eigene Kachel */
    var ml = App.rings.list(me.cmd, v.p), sum = ml.reduce(function(a, e){ return a + e.v; }, 0);
    if(RC.rsum !== undefined && sum > RC.rsum) RC.rt = Date.now() + 4000;   /* neuer Commander-Schaden: kurz von selbst aufklappen (beat() zeichnet jede Sekunde) */
    RC.rsum = sum;
    var band = '';
    if(v.win) band = '<div class="rcinfo">' + App.ic('trophy') + ' ' + esc(v.p[v.win.i].n) + ' gewinnt</div>';
    else if(v.paused) band = '<div class="rcinfo p">' + App.ic('pause') + ' Pausiert</div>';
    else if(act){
      var s = stage(v);
      band = '<button type="button" class="rcband' + (s === 2 ? ' late' : s === 1 ? ' warn' : '') + (RC.flash && Date.now() - RC.flash < 2600 ? ' flash' : '') + '" data-rcx="next"><b>✓ Zug beenden</b>' +
        '<small><span class="rctm"></span> · weiter: ' + esc(v.p[nx].n) + '</small></button>';
    } else if(isNext){
      band = '<button type="button" class="rcband sec" data-rcx="next"><b>' + App.ic('play') + ' Ich bin dran</b><small>' + esc(v.p[v.act].n) + ' ist noch am Zug</small></button>';
    }
    var bg2 = me.art ? "background-image:url('" + me.art.replace(/'/g, '%27') + "')" + (me.art2 ? ";--a2:url('" + me.art2.replace(/'/g, '%27') + "')" : '') : '';
    h += '<div class="rcme' + (me.art2 ? ' pp' : '') + (act ? ' act' : '') + (me.out ? ' out' : '') + (band ? ' band' : '') + '" style="' + esc(bg2) + '">' + App.ppImgs(me.art, me.art2) + '<div class="sh"></div>' +
      '<div class="rcpad m" data-rcl="-1"></div><div class="rcpad p" data-rcl="1"></div>' +
      '<div class="rcmid"><div class="rgc"><div class="rgn"><button type="button" data-rgd data-rcx="menu" aria-label="Menü">' + App.pname(me.n) + (v.mon === RC.seat ? App.ic('crown') : '') + (v.ini === RC.seat ? App.ic('map') : '') + (me.safe ? App.ic('shield') : '') + '<small>⋯</small></button>' +
      (grl(v, RC.seat) ? '<button type="button" class="rcgrl me" data-rcx="salt">' + App.ic('salt','cur') + ' ' + grl(v, RC.seat) + '</button>' : '') + '</div>' +
      '<div class="lf">' + me.life + '</div><div class="rgb">' + App.rings.poison(me.poi) +
      (me.out ? '<div class="why">' + App.ic('skull','cur') + ' ' + esc(me.why) + '</div>' : '') + '</div></div></div>' +
      App.rings.side(me, ml, {open:!!RC.ro || RC.rt > Date.now(), max:3, attr:'data-rcx="rings"'}) + band + '</div>';
    var tgt = v.act !== RC.seat && v.p[v.act] && !v.p[v.act].out ? v.p[v.act].n : '';
    if(!me.out && !v.win && RC.pick === 'ctr' && tgt){   /* NEIN! nochmals = Spieler am Zug */
      h += '<div class="rcact"><button type="button" class="rcno on" data-rcx="ctr"><b>' + App.ic('nein','cur') + ' NEIN! → ' + esc(tgt) + '</b><small>Nochmals tippen = Spieler am Zug</small></button></div>';
    } else if(!me.out && !v.win && RC.pick === 'grl' && tgt){   /* SALZ nochmals = Spieler am Zug */
      h += '<div class="rcact"><button type="button" class="rcrg on" data-rcx="grl"><b>' + App.ic('salt','cur') + ' SALZ → ' + esc(tgt) + '</b><small>Nochmals tippen = Spieler am Zug</small></button></div>';
    } else if(!me.out && !v.win && !RC.pick){
      h += '<div class="rcact"><button type="button" class="rcno" data-rcx="ctr"><b>' + App.ic('nein','cur') + ' NEIN!</b><small>Ich countere …</small></button>' +
        '<button type="button" class="rcrg" data-rcx="grl"><b>' + App.ic('salt','cur') + ' SALZ</b><small>Ich habe was zerstört</small></button>' +
        '<button type="button" class="rcemo" data-rcx="emo" aria-label="Emote zeigen">' + App.ic('smile','cur') + '</button></div>';
    } else if(me.out && !v.win){   /* Ausgeschiedene dürfen weiter mitreden */
      h += '<div class="rcact"><button type="button" class="rcemo wide" data-rcx="emo">' + App.ic('smile','cur') + ' <b>EMOTE</b></button></div>';
    }
    return h + (me.out || v.win ? '' : '<div class="rchint">' + App.ic('burst') + ' Schaden: von deiner Kachel auf einen Gegner ziehen</div>') + '</div>';
  }
  /* Lebenszahlen stehen fest (siehe App.rings.fit), bei allen Gegnern gleich gross und auf gleicher Höhe */
  function fit(){
    var me = $('#rmc .rcme');
    if(me){
      var w = me.clientWidth, h = me.clientHeight, use = h * .78, k = Math.max(.7, Math.min(use / 225, w / 260, 2.2)), n = me.querySelector('.lf').textContent.length;   /* 22 % unten = Zug-Knopf, auch wenn gerade keiner da ist */
      App.rings.fit(me, w, use, {k:k, ls:Math.floor(App.rings.size3(App.rings.size(w, use * .66, 76 * k), w, 62 * k, n)), y:use * .47, digits:Math.max(2, n)});
    }
    $$('#rmc .rgv').forEach(function(e){ for(var k = 1; k > .5; k -= .06){ e.style.setProperty('--rv', k.toFixed(2)); if(e.scrollHeight <= e.clientHeight + 1) break; } });
    var L = $$('#rmc .rco:not(.rcall)').map(function(o){ return {o:o, w:o.clientWidth, h:o.clientHeight, nar:o.classList.contains('nar'), n:o.querySelector('.olf').textContent.length}; });
    if(!L.length) return;
    var ls = Math.min.apply(null, L.map(function(x){ return Math.min(x.h * .56, x.nar ? (x.w - 14) / 1.04 : App.rings.size(x.w, 999, 46), 96); }));
    var l3 = Math.min.apply(null, L.map(function(x){ return Math.min(ls, (x.w - (x.nar ? 12 : 70)) / 1.56); }));
    L.forEach(function(x){
      var o = x.o, s = Math.floor(x.n > 2 ? l3 : ls), y = Math.round(x.h * .43), g = o.querySelector('.rgo'), p = o.querySelector('.rgp');
      o.style.setProperty('--ol', s + 'px'); o.style.setProperty('--yc', y + 'px');
      o.style.setProperty('--nw', (x.w - 10) + 'px');
      if(!g) return;
      var c = g.querySelectorAll('.rgr').length, more = g.querySelector('.rgm') ? 1 : 0, z;
      if(x.nar) z = Math.min(38, x.h - y - ls * .35 - (p ? 17 : 6) - 5, (x.w - 10 - more * 34 - (c - 1) * 4) / c);
      else z = Math.min(44, x.w / 2 - Math.max(2, x.n) * .26 * s - 9, (x.h - 12 - more * 22 - (c - 1) * 4) / c);
      o.style.setProperty('--z', Math.max(16, Math.floor(z)) + 'px');
    });
  }
  /* Nur Geändertes im DOM anpassen (kein Neuaufbau): sonst flackern Commander-Bilder und Animationen starten neu */
  function morph(a, b){
    var ac = a.childNodes, bc = b.childNodes, i;
    for(i = 0; i < bc.length; i++){
      var na = ac[i], nb = bc[i];
      if(!na){ a.appendChild(nb.cloneNode(true)); continue; }
      if(na.nodeType !== nb.nodeType || na.nodeName !== nb.nodeName){ a.replaceChild(nb.cloneNode(true), na); continue; }
      if(na.nodeType !== 1){ if(na.nodeValue !== nb.nodeValue) na.nodeValue = nb.nodeValue; continue; }
      var j, at;
      for(j = na.attributes.length - 1; j >= 0; j--){ at = na.attributes[j].name; if(!nb.hasAttribute(at)){ na.removeAttribute(at); if(at === 'style') delete na._st; } }
      for(j = 0; j < nb.attributes.length; j++){
        at = nb.attributes[j];
        if(at.name === 'style'){   /* fit() ergänzt eigene Werte: nur neu setzen, wenn sich der Stil aus html() geändert hat */
          if(na._st !== at.value || !na.hasAttribute('style')){ na.setAttribute('style', at.value); na._st = at.value; }
          continue;
        }
        if(na.getAttribute(at.name) !== at.value) na.setAttribute(at.name, at.value);
      }
      morph(na, nb);
    }
    while(ac.length > bc.length) a.removeChild(a.lastChild);
  }
  function paint(){
    if(!RC || RC.drag || RC.hold) return;
    var h = html();
    if(h !== RC.html){
      if(RC.html && el.firstChild){ var tpl = document.createElement('div'); tpl.innerHTML = h; morph(el, tpl); }
      else el.innerHTML = h;
      RC.html = h; fit();
      if(RS && App.sheet.key() === 'rc-' + RS) (RS === 'menu' ? menu : cmdSheet)();
    }
    time();
  }
  function time(){
    if(!RC || !RC.st || RC.st.ended || !RC.st.p) return;
    var v = RC.st, t = u.clock(elapsed(v));
    $$('#rmc .rctm').forEach(function(e){ e.textContent = t; });
    var tv = v.tot !== undefined ? u.clock(v.tot + (v.paused ? 0 : Date.now() - RC.recvAt)) : '';
    $$('#rmc .rctot').forEach(function(e){ e.textContent = tv; });
    var b =$('#rmc .rcband:not(.sec)');
    if(b){ var s = stage(v); b.classList.toggle('warn', s === 1); b.classList.toggle('late', s === 2); }
  }
  window.addEventListener('resize', function(){ if(RC) fit(); });

  /* ---------- Mehrere Finger (Zoomen) = laufendes Halten/Ziehen abbrechen ---------- */
  function fingers(){ return Object.keys(PT).length; }
  function cancelAll(){
    CANCEL.forEach(function(f){ try { f(); } catch(e){} });
    if(RC){ RC.drag = false; RC.hold = false; RC.html = ''; paint(); }
  }
  document.addEventListener('pointerdown', function(e){
    PT[e.pointerId] = Date.now();
    if(RC && fingers() > 1) cancelAll();   /* nur auf dem verbundenen Handy */
  }, true);
  document.addEventListener('pointermove', function(e){ if(PT[e.pointerId]) PT[e.pointerId] = Date.now(); }, true);
  ['pointerup', 'pointercancel'].forEach(function(ev){
    document.addEventListener(ev, function(e){ delete PT[e.pointerId]; }, true);
  });
  /* Waechter: haengt Halten/Ziehen ohne Finger auf dem Display > 1 s fest, wird es geloest */
  setInterval(function(){
    var now = Date.now();
    Object.keys(PT).forEach(function(k){ if(now - PT[k] > 8000) delete PT[k]; });
    if(!RC || fingers() || !(RC.drag || RC.hold)){ STUCK = 0; return; }
    if(!STUCK) STUCK = now;
    else if(now - STUCK > 1000){ STUCK = 0; cancelAll(); }
  }, 500);

  /* ---------- Leben: tippen = ±1, halten = ±10 ---------- */
  (function(){
    var P = null;
    function stop(){ if(P){ clearTimeout(P.t); clearInterval(P.r); } P = null; if(RC){ RC.hold = false; } }
    CANCEL.push(stop);
    function step(){
      if(!P || !RC) return;
      RC.pend.push({id:++RC.seq, t:'life', d:10 * P.d});
      var e = $('#rmc .rcmid .lf'); if(e) e.textContent = view().p[RC.seat].life;
      kick();
    }
    document.addEventListener('pointerdown', function(e){
      var p = e.target.closest && e.target.closest('#rmc [data-rcl]');
      if(!p || !RC || !RC.st || RC.st.ended || fingers() > 1) return;
      if(P) stop();
      P = {d:+p.getAttribute('data-rcl'), held:false, x:e.clientX, y:e.clientY, id:e.pointerId};
      RC.hold = true;
      P.t = setTimeout(function(){ if(!P) return; P.held = true; step(); P.r = setInterval(step, 600); }, 450);
    }, true);
    document.addEventListener('pointermove', function(e){
      if(P && e.pointerId === P.id && (Math.abs(e.clientX - P.x) > 25 || Math.abs(e.clientY - P.y) > 25)){ stop(); paint(); }
    }, true);
    document.addEventListener('pointerup', function(e){
      if(!P || e.pointerId !== P.id) return;
      var held = P.held, d = P.d; stop();
      if(RC){ if(held) paint(); else act({t:'life', d:d}); }
    }, true);
    document.addEventListener('pointercancel', function(){ if(P){ stop(); paint(); } }, true);
  })();

  /* ---------- Pfeil: eigene Kachel -> Gegner oder "Alle" ---------- */
  (function(){
    var R = null;
    function clear(){
      var d = $('#dline'); if(d) d.style.display = 'none';
      $$('#rmc .dsrc,#rmc .dtgt').forEach(function(x){ x.classList.remove('dsrc', 'dtgt'); });
    }
    function at(x, y){ var e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('#rmc [data-oi]') : null; }
    CANCEL.push(function(){ R = null; clear(); });
    document.addEventListener('pointerdown', function(e){
      R = null;
      if(!RC || !RC.st || RC.st.ended || RC.gone || !e.target.closest || fingers() > 1) return;
      var me = e.target.closest('#rmc .rcme');
      if(!me || e.target.closest('button:not([data-rgd])')) return;
      var v = view(); if(v.win || v.p[RC.seat].out) return;
      var r = me.getBoundingClientRect();
      R = {id:e.pointerId, sx:e.clientX, sy:e.clientY, cx:r.left + r.width / 2, cy:r.top + r.height * .4, on:false};
    }, true);
    document.addEventListener('pointermove', function(e){
      if(!R || e.pointerId !== R.id) return;
      if(!R.on){
        if(Math.hypot(e.clientX - R.sx, e.clientY - R.sy) < 34) return;
        R.on = true; RC.drag = true;
        var svg = $('#dline'); if(!svg) return;
        svg.style.color = App.pcolor(RC.st.p[RC.seat].n); svg.style.display = 'block';
        var c = $('#dc'); c.setAttribute('cx', R.cx); c.setAttribute('cy', R.cy);
        var me = $('#rmc .rcme'); if(me) me.classList.add('dsrc');
      }
      var l = $('#dl'); if(!l) return;
      l.setAttribute('x1', R.cx); l.setAttribute('y1', R.cy); l.setAttribute('x2', e.clientX); l.setAttribute('y2', e.clientY);
      $$('#rmc .dtgt').forEach(function(x){ x.classList.remove('dtgt'); });
      var t = at(e.clientX, e.clientY); if(t && !t.classList.contains('out')) t.classList.add('dtgt');
    }, true);
    document.addEventListener('pointerup', function(e){
      if(!R || e.pointerId !== R.id) return;
      var d = R; R = null;
      if(!d.on) return;
      var t = at(e.clientX, e.clientY);
      clear(); if(RC){ RC.drag = false; RC.html = ''; paint(); }
      if(t && !t.classList.contains('out')){ var oi = t.getAttribute('data-oi'); dmg(oi === 'all' ? null : +oi, oi === 'all'); }
    }, true);
    document.addEventListener('pointercancel', function(){
      if(R && R.on){ clear(); if(RC){ RC.drag = false; RC.html = ''; paint(); } }
      R = null;
    }, true);
  })();

  /* ---------- Fenster ---------- */
  function row(lbl, val, a, sub){
    return '<div class="lrow"><span>' + lbl + (sub ? '<div class="mut" style="font-size:12px">' + sub + '</div>' : '') + '</span>' +
      '<button type="button" data-rcc="' + a + '|-1">−</button><b>' + val + '</b><button type="button" data-rcc="' + a + '|1">+</button></div>';
  }
  function menu(){
    var v = view(), me = v.p[RC.seat]; RS = 'menu';
    App.sheet.open('<h2>' + esc(me.n) + '</h2>' +
      row(App.ic('flask') + ' Gift', me.poi + '<small class="mut">/10</small>', 'cnt|poi') +
      row(App.ic('tax') + ' Commander gewirkt', me.tax, 'cnt|tax', 'Steuer: +' + (2 * me.tax) + ' Mana') +
      row(App.ic('bolt') + ' Energie', me.en, 'cnt|en') + row(App.ic('spark') + ' Erfahrung', me.exp, 'cnt|exp') + row(App.ic('rad') + ' Rad', me.rad, 'cnt|rad') +
      '<div style="height:10px"></div>' +
      (me.out || v.win ? '' : '<button type="button" class="opt add" data-rcx="dmg">' + App.ic('burst','cur') + ' Schaden austeilen</button>') +
      '<button type="button" class="opt" data-rcx="cmd">' + App.ic('swords') + ' Commander-Schaden erhalten</button>' +
      (me.out ? '' : '<button type="button" class="opt' + (me.safe ? ' sel' : '') + '" data-rcx="safe">' + App.ic('shield') + ' Kann nicht verlieren' + (me.safe ? ' ✓' : '') +
        '<div class="mut" style="font-size:12px;font-weight:400">z. B. Platinum Angel: Leben darf unter 0</div></button>') +
      (me.out === 'auto' ? '' : '<button type="button" class="opt" data-rcx="out">' + (me.out ? App.ic('undo') + ' Wieder ins Spiel' : App.ic('concede') + ' Aufgegeben / ausgeschieden') + '</button>') +
      '<button type="button" class="opt" data-rcx="forget">' + App.ic('plug') + ' Verbindung trennen</button>', {key:'rc-menu', onClose:function(){ RS = null; }});
  }
  function cmdSheet(){
    var v = view(), me = v.p[RC.seat]; RS = 'cmd';
    App.sheet.open('<h2>' + App.ic('swords') + ' Commander-Schaden erhalten</h2>' + v.p.map(function(q, j){
      if(j === RC.seat) return '';
      return (q.src || [q.n]).map(function(src, si){
        return row('von ' + esc(src), ((me.cmd || {})[src] || 0) + '<small class="mut">/21</small>', 'cmd|' + j + '|' + si);
      }).join('');
    }).join('') + (v.cmdLife ? '<div class="hint" style="margin:8px 0 0">Wird auch vom Leben abgezogen.</div>' : ''),
    {key:'rc-cmd', onClose:function(){ RS = null; }});
  }

  /* ---------- Schadensmaske ---------- */
  function targets(v){
    return RD.all ? v.p.map(function(p, j){ return j; }).filter(function(j){ return j !== RC.seat && !v.p[j].out; }) : [RD.to];
  }
  function label(v){
    var n = RD.n, tg = targets(v);
    var what = RD.k === 'poi' ? n + (n === 1 ? ' Gift-Marke' : ' Gift-Marken') : RD.k.indexOf('cmd') === 0 ? n + ' Commander-Schaden' : '−' + n + ' Leben';
    if(RD.px && RD.k !== 'poi') what += ' + ' + RD.px + ' Gift';
    return what + (RD.all ? ' für ' + tg.length + ' Gegner' : ' für ' + v.p[RD.to].n) + (RD.ll && RD.k !== 'poi' ? ' · Lifelink' : '');
  }
  function dmg(to, all){
    var v = view(), me = v.p[RC.seat], opp = [];
    v.p.forEach(function(p, j){ if(j !== RC.seat && !p.out) opp.push(j); });
    if(!opp.length) return App.toast('Kein Gegner mehr im Spiel.');
    var L = Object.assign({n:1, k:'dmg', ll:false, px:0}, RDL || {});
    if(L.k.indexOf('cmd') === 0 && !(me.src || [])[+L.k.slice(3)]) L.k = 'dmg';
    RS = null;
    RD = {to:(to !== null && opp.indexOf(to) >= 0) ? to : opp[0], all:!!all, n:L.n, k:L.k, ll:L.ll, px:L.px ? Math.min(99, L.n) : 0};
    dmgSheet();
  }
  function dmgSheet(){
    var v = view(), me = v.p[RC.seat], tg = targets(v), srcs = me.src || [me.n];
    function ic(key, icon, lbl, cls, on){
      return '<button type="button" class="dm2i' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '" data-rd="' + key + '">' + icon + '<small>' + esc(lbl) + '</small></button>';
    }
    App.sheet.open('<div class="dm2h">' + App.ic('burst') + ' ' + esc(me.n) + ' → ' + (RD.all ? 'alle Gegner' : esc(v.p[RD.to].n)) + '</div>' +
      '<div class="dm2n"><button type="button" data-rdn="-1" aria-label="weniger">−</button><b>' + RD.n + '</b>' +
      '<button type="button" data-rdn="1" aria-label="mehr">+</button></div>' +
      '<div class="dm2seg"><button type="button"' + (RD.k !== 'poi' ? ' class="on"' : '') + ' data-rd="k|dmg">' + App.ic('hurt','cur') + ' Schaden</button>' +
      '<button type="button"' + (RD.k === 'poi' ? ' class="on"' : '') + ' data-rd="k|poi">' + App.ic('flask','cur') + ' Gift-Marken</button></div>' +
      '<div class="dm2row">' + (RD.k === 'poi' ? '' : ic('k|dmg', App.ic('hurt'), 'Schaden', '', RD.k === 'dmg') +
      srcs.map(function(s, si){
        var lbl = srcs.length > 1 ? s.replace(/^.*\(/, '').replace(/\)$/, '') : 'Commander';
        return ic('k|cmd' + si, App.ic('swords'), lbl, '', RD.k === 'cmd' + si);
      }).join('') + '<span class="dm2sep"></span>' +
      ic('px', App.ic('flask'), '+Gift', 'px', !!RD.px) +
      ic('ll', App.ic('drop'), RD.ll ? '+' + (RD.n * tg.length) : 'Lifelink', 'll', RD.ll)) +
      (v.p.length >= 3 ? (RD.k === 'poi' ? '' : '<span class="dm2sep"></span>') + ic('all', App.ic('target'), 'Alle', 'tg', RD.all) : '') +
      (RD.px && RD.k !== 'poi' ? '<div class="dm2p">' + App.ic('flask') + '<span>dazu Gift-Marken</span><button type="button" data-rd="pd|-1" aria-label="weniger Gift">−</button><b>' + RD.px + '</b><button type="button" data-rd="pd|1" aria-label="mehr Gift">+</button></div>' : '') + '</div>' +
      '<div class="dm2t' + (RD.all ? ' off' : '') + '"><span>Ziel:</span>' + v.p.map(function(p, j){
        if(j === RC.seat || p.out) return '';
        return '<button type="button" data-rd="to|' + j + '"' + (!RD.all && j === RD.to ? ' class="on"' : '') + '>' + esc(p.n) + '</button>';
      }).join('') + '</div>' +
      '<div class="dm2go"><button type="button" class="btn" data-rd="go">' + esc(label(v)) + '</button></div>',
      {key:'rc-dmg', onClose:function(){ RD = null; }});
  }
  function inPlace(){
    var v = view();
    if(RD.px) RD.px = Math.min(99, RD.n);   /* Gift folgt dem Schaden */
    var nb = $('#sheetbox .dm2n b'); if(nb) nb.textContent = RD.n;
    var pb = $('#sheetbox .dm2p b'); if(pb) pb.textContent = RD.px;
    var g = $('#sheetbox .dm2go .btn'); if(g) g.textContent = label(v);
    var ll = $('#sheetbox .dm2i.ll small'); if(ll && RD.ll) ll.textContent = '+' + (RD.n * targets(v).length);
  }
  (function(){
    var HD = null, SKIP = false;
    function stop(){ if(!HD) return; clearTimeout(HD.t); clearInterval(HD.r); if(HD.held) SKIP = true; HD = null; }
    CANCEL.push(stop);
    document.addEventListener('pointerdown', function(e){
      var b = e.target.closest && e.target.closest('#sheetbox [data-rdn]'); if(!b || !RD) return;
      stop(); SKIP = false;
      var d = +b.getAttribute('data-rdn'); HD = {held:false};
      HD.t = setTimeout(function(){
        if(!HD) return; HD.held = true; var c = 0;   /* Halten = 10er-Schritte wie beim Leben */
        var step = function(){ if(!HD || !RD || ++c > 100) return stop(); RD.n = Math.max(1, Math.min(999, RD.n + 10 * d)); inPlace(); vibr(8); };
        step(); HD.r = setInterval(step, 600);
      }, 450);
    }, true);
    ['pointerup', 'pointercancel', 'touchend', 'touchcancel'].forEach(function(ev){ document.addEventListener(ev, stop, true); });
    window.addEventListener('blur', stop);
    document.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('#sheetbox [data-rdn]'); if(!b || !RD) return;
      if(SKIP){ SKIP = false; return; }
      RD.n = Math.max(1, Math.min(999, RD.n + (+b.getAttribute('data-rdn')))); inPlace();
    });
  })();

  /* ---------- Klicks ---------- */
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    var b = e.target.closest('[data-rcjoin],[data-rc],[data-rcseat],[data-rcsit],[data-rcup],[data-rcx],[data-rcc],[data-rd],[data-rce],[data-rcm]');
    if(!b || b.disabled) return;
    if(b.hasAttribute('data-rcjoin')){
      var sv = saved();
      if(b.getAttribute('data-rcjoin') === 'again' && sv && sv.code) return start(sv.code, sv.seat, sv.n);
      return join();
    }
    if(b.getAttribute('data-rc') === 'peek') return peek();
    if(b.getAttribute('data-rc') === 'scan') return scan();
    if(b.hasAttribute('data-rcseat')) return start(b.getAttribute('data-rccode'), +b.getAttribute('data-rcseat'), b.getAttribute('data-rcname'));
    if(!RC) return;
    if(b.hasAttribute('data-rcup')){ App.sheet.close(); if(RC.st && RC.st.lobby) ask(-1, ''); return; }
    if(b.hasAttribute('data-rcsit')) return sit(+b.getAttribute('data-rcsit'));
    if(b.hasAttribute('data-rcm')){
      var mv = view(); if(!mv.mul || !App.mull.open(mv.mul, RC.seat) || Date.now() - (RC.mlAt || 0) < 600) return;   /* Doppeltipp */
      RC.mlAt = Date.now(); vibr(20);
      return act({t:'mul', k:b.getAttribute('data-rcm'), n:mv.mul.n[RC.seat]});
    }
    if(b.hasAttribute('data-rce')) return emoSend(b.getAttribute('data-rce'));
    var x = b.getAttribute('data-rcx');
    if(x){
      if(x === 'leave') return leave(false);
      if(x === 'forget') return leave(true);
      if(x === 'next') return act({t:'next'});
      if(x === 'out'){ App.sheet.close(); return act({t:'out'}); }
      if(x === 'safe'){ App.sheet.close(); return act({t:'safe'}); }
      if(x === 'undo'){ vibr(20); return act({t:'undo'}); }
      if(x === 'pause') return act({t:'pause'});
      if(x === 'resume') return act({t:'resume'});
      if(x === 'salt') return saltSheet();
      if(x === 'ctr') return nein();
      if(x === 'grl') return salz();
      if(x === 'emo') return emoSheet();
      if(x === 'pickx') return pickEnd();
            if(x === 'dmg') return dmg(null, false);
      if(x === 'menu') return menu();
      if(x === 'cmd') return cmdSheet();
      if(x === 'rings'){ RC.ro = !(RC.ro || RC.rt > Date.now()); RC.rt = 0; return paint(); }   /* eigenen Commander-Schaden auf-/zuklappen */
      return;
    }
    var c = b.getAttribute('data-rcc');
    if(c !== null){
      var p = c.split('|'), d = +p.pop();
      if(p[0] === 'cnt') act({t:'cnt', k:p[1], d:d}); else act({t:'cmd', j:+p[1], s:+p[2], d:d});
      if(RS && b.closest('#sheetbox')) (RS === 'menu' ? menu : cmdSheet)();
      return;
    }
    var r = b.getAttribute('data-rd');
    if(r !== null && RD){
      var q = r.split('|');
      if(q[0] === 'go'){
        act({t:'dmg', to:RD.to, all:RD.all, n:RD.n, k:RD.k, ll:RD.ll, px:RD.k === 'poi' ? 0 : RD.px});
        RDL = {n:RD.n, k:RD.k, ll:RD.ll, px:RD.px};
        return App.sheet.close();
      }
      if(q[0] === 'k'){ RD.k = q[1]; if(RD.k === 'poi') RD.ll = false; }
      else if(q[0] === 'to'){ RD.to = +q[1]; RD.all = false; }
      else if(q[0] === 'all') RD.all = !RD.all;
      else if(q[0] === 'll') RD.ll = !RD.ll;
      else if(q[0] === 'px') RD.px = RD.px ? 0 : Math.min(99, RD.n);
      else if(q[0] === 'pd') RD.px = Math.max(1, Math.min(99, RD.px + (+q[1])));
      dmgSheet();
    }
  });
  document.addEventListener('click', function(e){
    if(!RC || !e.target.closest) return;
    if(e.target.closest('#rmc .rcall')) return dmg(null, true);
    var o = e.target.closest('#rmc .rco[data-oi]');   /* Gegner antippen: genaue Werte auf-/zuklappen */
    if(o && !RC.pick){ var j = +o.getAttribute('data-oi'); RC.oo = RC.oo === j ? -1 : j; paint(); }
  });

  document.addEventListener('visibilitychange', function(){
    if(RC && document.visibilityState === 'visible'){ wake(); if(!(RC.st && RC.st.ended) && !RC.gone) send(); }
  });
  /* ---------- Start: ?join=CODE oeffnet das Verbinden, sonst nach Neuladen automatisch zurueck ---------- */
  function resume(){
    var sv = saved();
    if(RC || !sv || !sv.on || !sv.code) return;
    if(sv.ts && Date.now() - sv.ts > TTL){ setSaved(null); return; }   /* Raum ist sowieso abgelaufen */
    start(sv.code, sv.seat, sv.n);
    if(RC) RC.resumed = true;
    App.toast('Verbinde wieder mit Raum ' + sv.code + ' …');
  }
  function boot(j){
    if(BOOTED) return; BOOTED = true;
    var sv = saved();
    /* ?join=CODE (z. B. aus einer Push-Nachricht): mit bekanntem Namen direkt beitreten, sonst Auswahl */
    if(j && !(sv && sv.on && sv.code === j)) return setTimeout(function(){
      var done = false;
      function go(){ if(done) return; done = true; var me = App.me && App.me(); if(me) App.joinGame.as(j, me); else join(j); }
      if(App.dataReady) go(); else App.on('data', go);   /* Namen sind erst nach dem Laden bekannt */
    }, 900);
    setTimeout(resume, 900);
  }
  var j = '';
  try { j = new URLSearchParams(location.search).get('join') || ''; } catch(e){}
  boot(j ? String(j).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) : '');
})();
