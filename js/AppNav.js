(function(){
  var DEF = [
    {id:'dash',    icon:'🏆', short:'Rangliste', title:'Rangliste',       stage:2},
    {id:'new',     icon:'➕', short:'Spiel',     title:'Neues Spiel',     stage:5},
    {id:'decks',   icon:'🃏', short:'Decks',     title:'Decks',           stage:3},
    {id:'players', icon:'👥', short:'Spieler',   title:'Spieler & Stats', stage:2},
    {id:'hist',    icon:'🕘', short:'Historie',  title:'Historie',        stage:5}
  ];
  var TABS = {}, dirty = {};

   
  App.tab = function(id, o){
    TABS[id] = Object.assign(TABS[id] || {}, o);
    dirty[id] = true;
    if(App.started && App.cur === id) App.show(id);
  };
  App.invalidate = function(ids){
    (ids || DEF.map(function(d){ return d.id; })).forEach(function(k){ dirty[k] = true; });
    if(App.started) App.show(App.cur, true);
  };
  App.refreshTab = function(id){ dirty[id] = true; if(App.cur === id) App.show(id, true); };

  function section(id){
    var s = $('#t-' + id);
    if(!s){ s = document.createElement('section'); s.id = 't-' + id; s.className = 'tab'; $('#tabs').appendChild(s); }
    return s;
  }

   
  App.show = function(id, soft){
    var d = DEF.filter(function(x){ return x.id === id; })[0] || DEF[0];
    id = d.id;
    var changed = App.cur !== id;
    App.cur = id;
    DEF.forEach(function(x){ section(x.id).classList.toggle('on', x.id === id); });
    $$('[data-nav]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-nav') === id); });
    $('#pt').textContent = d.title;
    var t = TABS[id];
    if(t && t.render && dirty[id] && App.dataReady && !(soft && t.keep && t.keep())){
      dirty[id] = false;
      try { t.render(section(id)); }
      catch(e){
        if(window.console) console.error(e);
        section(id).innerHTML = '<div class="card errtxt">Anzeigefehler: ' + esc(App.err(e)) + '</div>';
      }
    }
    if(changed) App.emit('show', id);
  };

  function renderNav(){
    $('#nav').innerHTML = DEF.map(function(d){ return '<button type="button" data-nav="' + d.id + '">' + d.title + '</button>'; }).join('');
    $('#mnav').innerHTML = DEF.map(function(d){
      return '<button type="button" data-nav="' + d.id + '"><span>' + d.icon + '</span>' + d.short + '</button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-nav]');
    if(!b) return;
    App.show(b.getAttribute('data-nav'));
    window.scrollTo(0, 0);
  });

   
  function adminUI(){
    var b = $('#adminBtn'), m = App.mobile();
    b.textContent = App.isAdmin ? (m ? '🔓' : '🔓 Admin (abmelden)') : (m ? '🔒' : '🔒 Admin');
    b.classList.toggle('on', App.isAdmin);
  }
  /* Admin = mit Google angemeldet und in der Datenbank unter /admins/{uid} eingetragen.
     App.PIN bleibt nur als Merker, die Rechte prüft die Datenbank. */
  function setAdmin(on){
    on = !!on;
    if(on === App.isAdmin) return;
    App.PIN = on ? 'google' : null;
    App.isAdmin = on;
    adminUI();
    App.emit('admin', App.isAdmin);
    App.invalidate();
  }
  App.logout = function(silent){
    setAdmin(false);
    App.auth.signOut().catch(function(){});
    if(!silent) App.toast('Abgemeldet.');
  };
  function notAdmin(u){
    var box = App.sheet.open('<h2>Kein Admin</h2><p class="mut">Das Konto <b>' + esc(u.email || u.displayName || '') + '</b> ist nicht als Admin eingetragen.</p>' +
      '<div class="hint">Zum Freischalten in der Firebase-Konsole unter Realtime Database bei <b>admins</b> diesen Eintrag anlegen: ' +
      'Schlüssel = Benutzer-ID, Wert = <b>true</b> (ohne Anführungszeichen).</div>' +
      '<div class="form"><input id="uidIn" readonly value="' + esc(u.uid) + '" style="flex:1;font-family:monospace;font-size:13px">' +
      '<button type="button" class="btn sec" id="uidCp">Kopieren</button></div>', {key:'login'});
    $('#uidCp', box).onclick = function(){
      var i = $('#uidIn', box); i.select();
      try { navigator.clipboard.writeText(u.uid).then(function(){ App.toast('Benutzer-ID kopiert ✓'); }); }
      catch(e){ try { document.execCommand('copy'); App.toast('Benutzer-ID kopiert ✓'); } catch(er){} }
    };
    App.auth.signOut().catch(function(){});
  }
  App.login = function(){
    App.busy(true, 'Anmelden mit Google …');
    App.auth.signIn().then(function(u){
      if(!u){ App.busy(false); return; }   /* Weiterleitung läuft */
      return App.auth.isAdmin(u).then(function(ok){
        App.busy(false);
        if(!ok) return notAdmin(u);
        setAdmin(true); App.toast('Als Admin angemeldet ✓');
      });
    }).catch(function(e){ App.busy(false); App.toast(App.err(e), true); });
  };
  function restoreLogin(){
    App.auth.onChange(function(u){
      if(!u) return setAdmin(false);
      App.auth.isAdmin(u).then(function(ok){ setAdmin(ok); });
    });
  }

   
  function placeholder(d){
    return function(sec){
      var D = App.D, h = '';
      if(d.id === 'dash'){
        h += '<div class="card"><h2>✅ v2 läuft</h2><div class="grid">' + [
          [D.games.length, 'Spiele'], [D.players.length, 'Spieler'], [D.decks.length, 'Decks'],
          [D.votes.length, 'Bewertungen'], [D.turns.length, 'Zugzeiten'], [D.damage.length, 'Schadenseinträge'],
          [Object.keys(D.lists).length, 'Decklisten']
        ].map(function(x){ return '<div class="stat"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') +
        '</div><div class="hint">Alle Zahlen kommen aus einem einzigen Start-Aufruf.</div></div>';
      }
      h += '<div class="card"><h2>' + esc(d.title) + '</h2><div class="empty">Kommt in Etappe ' + d.stage +
        '. Bis dahin nutzt ihr die bisherige App über den normalen Link.</div>' +
        '<div class="form" style="justify-content:center"><button type="button" class="btn sec" data-test="sheet">Fenster testen</button>' +
        '<button type="button" class="btn sec" data-test="confirm">Rückfrage testen</button></div></div>';
      sec.innerHTML = h;
    };
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-test]');
    if(!b) return;
    if(b.getAttribute('data-test') === 'confirm') return App.confirm('Nur ein Test. Passiert nichts.', function(){ App.toast('Bestätigt ✓'); });
    var rows = '';
    for(var i = 1; i <= 25; i++) rows += '<button type="button" class="opt"><span class="ot">Zeile ' + i + '<small>Zum Testen von Scrollen und Wischen</small></span></button>';
    App.sheet.open('<h2>Testfenster</h2><div class="hint">Schließen mit ✕, nach unten wischen, daneben tippen oder Android-Zurück.</div>' + rows, {key:'test'});
  });

   
  App.start = function(){
    renderNav();
    DEF.forEach(function(d){ section(d.id); if(!TABS[d.id]) TABS[d.id] = {render:placeholder(d)}; dirty[d.id] = true; });
    App.started = true;
    adminUI();
    $('#adminBtn').onclick = function(){ if(App.isAdmin) App.logout(); else App.login(); };
    $('#refreshBtn').onclick = function(){ App.reload(); App.emit('refresh'); };
    App.show('dash');
    if(window.INIT){ App.setData(window.INIT); App.busy(false); }
    else {
      App.busy(true, 'Lade Daten …');
      App.call('getStartData', [], 60000).then(function(d){ App.busy(false); App.setData(d); },
        function(e){ $('#loadtxt').textContent = 'Fehler beim Laden: ' + App.err(e); });
    }
    restoreLogin();
    if(window.matchMedia){
      var mq = window.matchMedia('(max-width: 760px)'), f = function(){ adminUI(); App.invalidate(); };
      if(mq.addEventListener) mq.addEventListener('change', f); else if(mq.addListener) mq.addListener(f);
    }
    App.emit('start');
  };
})();
