(function(){
  /* Anzeige-Gerät: legt den Raum an, schreibt den Spielstand nach Firebase und hört live auf die Aktionen der Handys */
  var LF = App.LF, H = LF.hooks, R = App.rooms;
  var BEAT = 8000, STALE = 15000;
  var RM = null, CREATING = false;
  var PUSH = {busy:false, again:false, sent:0, sig:''}, LIS = {code:'', off:null, q:{}, w:{}};

  function names(){ return LF.G ? LF.G.p.map(function(p){ return p.n; }).join('|') : ''; }
  function save(){
    App.store.setJson('ct_room', RM ? {code:RM.code, url:RM.url, acks:RM.acks, v:RM.v, stop:!!RM.stop, names:RM.names, open:!!RM.open, told:!!RM.told, wacks:RM.wacks, prev:RM.prev || ''} : null);
  }
  (function(){
    var o = App.store.json('ct_room', null);
    if(o && o.code) RM = {code:o.code, url:o.url || '', acks:o.acks || {}, v:o.v || 0, stop:!!o.stop, names:o.names || '', open:!!o.open, told:!!o.told, wacks:o.wacks || {}, prev:o.prev || '', con:{}, here:{}};
  })();
  function active(){ return !!RM && !RM.stop; }
  /* Raum anlegen (falls nötig); für den Tisch im Tab „Spielen“, den Spielstart und das Menü */
  /* quiet = beim Spielstart von selbst angelegt: ohne Netz keine Meldung, der Zähler läuft auch so */
  function ensure(quiet){
    if(active() || CREATING || !LF.G) return;
    CREATING = true;
    R.create().then(function(r){
      CREATING = false;
      RM = {code:r.code, url:r.url || '', acks:{}, v:0, stop:false, names:names(), open:true, told:false, wacks:{}, con:{}, here:{}, prev:App.store.get('ct_lastroom') || ''};
      App.store.set('ct_lastroom', r.code);   /* Handys der letzten Runde erkennen so den neuen Raum am gleichen Tisch */
      PUSH.sig = '';
      save(); push(); listen();
      App.emit('roomCon');
      if(LF.sheetKind() === 'room') hostSheet();
    }, function(e){ CREATING = false; App.emit('roomCon'); if(quiet !== true) App.toast('Raum konnte nicht erstellt werden: ' + App.err(e), true); });
  }
  function stopRoom(){ if(RM){ RM.stop = true; save(); push(); App.emit('roomCon'); } }
  App.room = {active:active, con:function(i){ return !!(active() && RM.con[i]); }, ensure:ensure, stop:stopRoom,
    creating:function(){ return CREATING; },
    /* Lobby: Namen aller verbundenen Handys, mit oder ohne Platz */
    here:function(n){ return active() ? (n === undefined ? Object.keys(RM.here) : !!RM.here[n]) : (n === undefined ? [] : false); },
    code:function(){ return active() ? RM.code : ''; },
    link:function(){ return active() && RM.url ? RM.url + '?join=' + RM.code : ''; }};
  App.qrUrl = function(text, px){
    return 'https://api.qrserver.com/v1/create-qr-code/?size=' + (px || 200) + 'x' + (px || 200) + '&margin=8&data=' + encodeURIComponent(text);
  };

   
  function view(){
    var G = LF.G, now = Date.now(), acks = {};
    Object.keys(RM.acks).forEach(function(i){
      acks[i] = {};
      Object.keys(RM.acks[i]).forEach(function(d){ acks[i][d] = RM.acks[i][d].s; });
    });
    return {v:RM.v, lobby:!!G.lobby, rolling:!!G.rolling, mul:G.mul || undefined, round:G.round, act:G.act, win:G.win, paused:!!G.pauseAt, pb:G.pb || '', un:G.p.map(function(){ return LF.undoCount(); }), el:(G.pauseAt || now) - G.tt, rev:!!G.rev, tot:(G.pauseAt || now) - G.t0,
      cmdLife:G.cmdLife, mon:G.mon, ini:G.ini, acks:acks, con:RM.con, here:G.lobby ? Object.keys(RM.here) : undefined, sn:G.lobby ? G.sn : undefined, sl:G.lobby ? G.sl : undefined, wa:G.lobby ? RM.wacks : undefined, prev:G.lobby ? RM.prev : undefined,
      em:LF.emotes(),
      ia:(G.ia || []).slice(-40).map(function(e){ return [e.f, e.t, e.k, e.id]; }),
      p:G.p.map(function(p, i){
        var d = App.deck(p.deck);
        return {n:p.n, did:G.lobby ? p.deck : undefined, deck:d ? d.Name : '', art:(d && d.Commander) ? App.artUrl(d.Commander) : '', art2:(d && App.cmdParts(d.Commander)[1]) ? App.artUrl(App.cmdParts(d.Commander)[1]) : '', life:p.life,
          poi:p.poi || 0, tax:p.tax || 0, en:p.en || 0, exp:p.exp || 0, rad:p.rad || 0, cmd:p.cmd || {},
          out:p.out || null, why:p.why || '', k:p.killer || '', safe:!!p.safe, src:LF.sources(i)};
      })};
  }
  function sig(v){ var c = Object.assign({}, v); delete c.el; delete c.v; return JSON.stringify(c); }

   
  var APPLYING = false;   /* während Handy-Aktionen angewendet werden: erst senden, wenn auch die Quittung steht */
  function push(){
    if(APPLYING) return;
    if(!RM) return;
    if(PUSH.busy){ PUSH.again = true; return; }
    if(LF.G && (!RM.names || LF.G.lobby)) RM.names = names();   /* in der Lobby darf sich die Runde ändern */
    var end = !LF.G || RM.stop || names() !== RM.names, payload = null, beat = false, v = 0;
    if(end){ v = RM.v + 1; payload = JSON.stringify({v:v, ended:true, p:[], fin:RM.fin || null, lob:!!RM.lob}); }
    else {
      var w = view(), s = sig(w);
      RM.lob = !!LF.G.lobby;
      /* letzter Stand mit Sieger merken: geht beim Beenden als Ergebnis an die Handys */
      RM.fin = LF.G.win ? {w:LF.G.p[LF.G.win.i].n, o:LF.order().map(function(i){ return LF.G.p[i].n; })} : null;
      if(s !== PUSH.sig){ RM.v++; w.v = v = RM.v; PUSH.sig = s; payload = JSON.stringify(w); save(); }
      else if(Date.now() - PUSH.sent > BEAT) beat = true;   /* Herzschlag: Handys sehen, dass das Anzeige-Gerät lebt */
    }
    if(!payload && !beat) return;
    PUSH.busy = true; PUSH.sent = Date.now();
    var code = RM.code;
    (payload ? R.push(code, payload, v) : R.beat(code)).then(function(){
      PUSH.busy = false;
      if(end && RM && RM.code === code){ RM = null; save(); listen(); }
      /* auch nach dem Beenden eines alten Raums: ausstehenden Stand des neuen Raums senden */
      if(PUSH.again || (RM && RM.code !== code)){ PUSH.again = false; push(); }
    }, function(e){
      PUSH.busy = false; PUSH.sig = '';
      if(/Berechtigung/.test(App.err(e))){
        if(RM && RM.code === code){   /* Raum abgelaufen und aufgeräumt */
          /* neuer Raum nur für ein laufendes Spiel; Meldung nur, wenn wirklich Handys verbunden waren
             (sonst kam sie z. B. beim App-Start für ein altes, längst beendetes Spiel im Gerätespeicher) */
          var again = !RM.stop && !end && LF.G && !LF.G.win;
          var had = Object.keys(RM.con || {}).some(function(i){ return RM.con[i]; });
          RM = null; save(); listen(); App.emit('roomCon'); LF.refresh(true);
          if(again){ ensure(); if(had) App.toast('Der Raum war abgelaufen. Es gibt einen neuen Code, bitte neu beitreten.', true); }
          return;
        }
        if(RM && RM.code !== code) return push();   /* Fehler betraf den alten Raum */
        return;
      }
      setTimeout(push, 2000);
    });
  }

  /* Live-Abo auf die Aktionslisten der Handys (rooms/{CODE}/q) */
  function listen(){
    var want = active() && LF.G ? RM.code : '';
    if(want === LIS.code) return;
    if(LIS.off){ LIS.off(); LIS.off = null; }
    LIS.code = want; LIS.q = {}; LIS.w = {};
    if(!want) return;
    var o1 = R.watchQueue(want, function(q){ if(LIS.code !== want) return; LIS.q = q || {}; if(process()) push(); });
    var o2 = R.watchWait(want, function(w){ if(LIS.code !== want) return; LIS.w = w || {}; if(process()) push(); });
    LIS.off = function(){ o1(); o2(); };
  }

  /* Neue Aktionen genau einmal anwenden (Quittung pro Sitz und Gerät), verbundene Handys bestimmen */
  function process(){
    if(!RM || !LF.G) return false;
    var applied = false, con = {}, now = R.now(), q = LIS.q || {};
    APPLYING = true;
    /* Handys in der Lobby: wer ist da, wer möchte auf welchen Platz (AppEntry setzt um) */
    var here = {}, w = LIS.w || {};
    Object.keys(w).forEach(function(d){
      var o = w[d], n = String((o && o.n) || ''); if(!n || !(now - (Number(o.ts) || 0) < STALE)) return;
      here[n] = true;
      if(LF.G.lobby && o.id > (RM.wacks[d] || 0)){ RM.wacks[d] = o.id; applied = true; App.emit('roomSeat', n, Math.round(+o.s), String(o.d || '')); }
    });
    LF.G.p.forEach(function(p, i){ if(here[p.n]) con[i] = true; });
    Object.keys(q).forEach(function(k){
      var i = +k, o = q[k], list = [];
      if(!o || !LF.G || !LF.G.p[i]) return;
      if(now - (Number(o.ts) || 0) < STALE) con[i] = true;
      var dev = String(o.dev || ''); if(!dev) return;
      try { list = JSON.parse(o.a || '[]'); } catch(e){}
      var ak = RM.acks[i] = RM.acks[i] || {}, last = ak[dev] ? ak[dev].s : 0;
      (Array.isArray(list) ? list : []).slice().sort(function(a, b){ return a.id - b.id; }).forEach(function(a){
        if(!a || !(a.id > last) || !LF.G) return;
        try { apply(i, a, dev); } catch(e){ if(window.console) console.error(e); }
        last = a.id; applied = true;
      });
      ak[dev] = {s:last, t:now};
      var ks = Object.keys(ak);
      if(ks.length > 3){ ks.sort(function(x, y){ return ak[x].t - ak[y].t; }); delete ak[ks[0]]; }
    });
    APPLYING = false;
    var changed = JSON.stringify(con) !== JSON.stringify(RM.con) || Object.keys(here).sort().join('|') !== Object.keys(RM.here).sort().join('|');
    RM.con = con; RM.here = here;
    if(applied) save();
    if(changed){
      App.emit('roomCon');
      LF.refresh(true);
      if(LF.sheetKind() === 'room') hostSheet();
    }
    return applied || changed;
  }
  function apply(i, a, dev){
    var G = LF.G, d = Math.max(-999, Math.min(999, Math.round(+a.d) || 0));
    if(a.t === 'life'){ if(d) LF.addLife(i, d); }
    else if(a.t === 'cnt'){ if(d && ['poi', 'tax', 'en', 'exp', 'rad'].indexOf(a.k) >= 0) LF.addCnt(i, a.k, d); }
    else if(a.t === 'cmd'){ var j = +a.j, s = +a.s || 0; if(d && G.p[j] && j !== i) LF.addCmd(i, j, s, d); }
    else if(a.t === 'dmg') LF.deal(i, {to:+a.to, all:!!a.all, n:a.n, k:String(a.k || 'dmg'), ll:!!a.ll, px:+a.px || 0});
    else if(a.t === 'next'){ if(!G.win && (i === G.act || i === LF.nextAlive())) LF.next(); }
    else if(a.t === 'mul') LF.mulAnswer(i, a.k === 'k', +a.n || 0);
    else if(a.t === 'out') LF.concede(i);
    else if(a.t === 'safe') LF.toggleSafe(i);
    else if(a.t === 'ctr'){ if(G.p[+a.to]) LF.interact(i, +a.to, 'ctr', dev + ':' + a.id); }   /* Handy i countert a.to */
    else if(a.t === 'grl'){ if(G.p[+a.to]) LF.interact(i, +a.to, 'grl', dev + ':' + a.id, !!a.all); }   /* Handy i hat a.to getroffen → a.to ist salzig */
    else if(a.t === 'emo'){ if(R.now() - (+a.at || 0) < 15000) LF.emote(i, String(a.e), dev + ':' + a.id); }   /* zu spät angekommen (Funkloch): nicht mehr zeigen */
    else if(a.t === 'unia') LF.unInteract(dev + ':' + a.k);
    else if(a.t === 'undo') LF.undo();   /* letzte Aktion am Tisch, wie am Anzeige-Gerät */
    else if(a.t === 'pause') LF.pauseBy(G.p[i].n);
    else if(a.t === 'resume') LF.resumeBy();
  }

   
  function hostSheet(){
    if(!LF.G) return;
    if(!active()){
      LF.open('room', null, '<h2>' + App.ic('phone') + ' Handys verbinden</h2><div class="empty">Erstelle Raum …</div>');
      return ensure();
    }
    var link = RM.url ? RM.url + '?join=' + RM.code : '';
    LF.open('room', null, '<h2>' + App.ic('phone') + ' Handys verbinden</h2>' +
      '<div class="hint">Auf dem eigenen Handy: App öffnen → „Beitreten“ und diesen Code eingeben' +
      (link ? ' oder den QR-Code scannen' : '') + '.</div><div class="rmcode">' + RM.code + '</div>' +
      (link ? '<div style="text-align:center"><img class="rmqr" alt="QR-Code" src="' + App.qrUrl(link) + '"></div>' : '') +
      LF.G.p.map(function(p, i){
        return '<div class="sumrow"><b>' + (i + 1) + '.</b><span style="flex:1">' + esc(p.n) + '</span><span class="' + (RM.con[i] ? 'pos' : 'mut') + '">' +
          (RM.con[i] ? App.ic('phone') + ' verbunden' : 'nicht verbunden') + '</span></div>';
      }).join('') +
      '<button type="button" class="opt" data-rmh="stop" style="color:var(--bad);margin-top:12px">Verbindung für alle beenden</button>');
  }

   
  H.menu.push(function(){
    var n = active() ? Object.keys(RM.con).length : 0;
    return '<button type="button" class="opt add" data-rmh="open">' + App.ic('phone') + ' Handys verbinden' +
      (active() ? ' · Raum ' + RM.code + ' · ' + n + ' verbunden' : '') + '</button>';
  });
  H.badge.push(function(i){ return App.room.con(i) ? ' ' + App.ic('phone') : ''; });
  H.reopen.room = hostSheet;

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-rmh]');
    if(!b || !LF.G) return;
    if(b.getAttribute('data-rmh') === 'open') return hostSheet();
    if(RM){ RM.stop = true; save(); push(); App.sheet.close(); App.toast('Verbindung beendet.'); LF.refresh(true); }
  });

  App.on('life', function(){ if(RM) push(); });
  /* Herzschlag unabhängig von Änderungen (z. B. in der Lobby, wo lange nichts passiert) */
  setInterval(function(){ if(active() && LF.G) push(); }, BEAT / 2);
  App.on('lifeTurn', function(){ if(RM) push(); });
  App.on('emote', function(){ if(RM) push(); });
  App.on('lifeEnded', function(){ if(RM){ RM.stop = true; save(); push(); } });
  document.addEventListener('visibilitychange', function(){ if(RM && document.visibilityState === 'visible'){ push(); listen(); } });
  /* Offene Runde unter lobbies/{CODE} melden (für Banner und Push auf den anderen Handys): am Tisch und noch 10 Min.
     nach dem Start, bis alle verbunden sind. Danach bleibt sie zu (RM.open = false), auch wenn ein Handy kurz weg ist. */
  var OPEN_MS = 600000;
  function inviting(){
    var G = LF.G; if(!active() || !G) return false;
    if(G.lobby) return true;
    if(!RM.open) return false;
    if(!G.win && Date.now() - G.t0 < OPEN_MS && !G.p.every(function(p, i){ return RM.con[i]; })) return true;
    RM.open = false; save();
    return false;
  }
  var LOB = '', LOBP = '', LT = null;
  function lobbySync(){
    var want = inviting() ? RM.code : '', lob = !!(want && LF.G.lobby);
    if(lob && !App.dataReady) return;
    /* Lobby: alle sind eingeladen und wählen ihren Platz selbst; nach dem Start nur noch die Mitspieler */
    /* Mit dem Testspieler am Tisch (oder als eigenem Namen) wird niemand eingeladen, nur ein Handy des Testspielers sieht das Banner */
    var test = !!want && (App.testGame() || !!(App.me && App.me() === App.TEST));
    var p = !want ? '' : test ? App.TEST : lob ? App.D.players.map(function(x){ return x.Name; }).join('|') : names();
    if(want === LOB && p === LOBP) return;
    if(LOB && LOB !== want) R.lobby(LOB, null);
    LOB = want; LOBP = p; clearTimeout(LT);
    if(!want || !p) return;
    if(test) return void R.lobby(want, {p:p, h:App.TEST});
    /* Push-Nachricht einmal pro Raum; in der Lobby erst nach 4 s, damit ein Fehltipp niemanden stört */
    R.lobby(want, {p:p.slice(0, 400), h:(App.me && App.me()) || ''}).then(function(){
      if(LOB !== want || LOBP !== p || !RM || RM.told) return;
      clearTimeout(LT);
      LT = setTimeout(function(){ if(LOB === want && RM && !RM.told && App.push){ RM.told = true; save(); App.push.lobby(want); } }, lob ? 4000 : 0);
    });
  }
  /* Jede Sekunde: Herzschlag, Abo prüfen, "verbunden"-Anzeige aktualisieren */
  setInterval(function(){ if(RM){ push(); listen(); if(process()) push(); } else listen(); lobbySync(); }, 1000);
})();
