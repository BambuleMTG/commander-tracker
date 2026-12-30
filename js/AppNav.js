(function(){
  var DEF = [
    {id:'dash',    icon:App.ic('trophy'), short:'Rangliste', title:'Rangliste',       stage:2},
    {id:'decks',   icon:App.ic('cards'), short:'Decks',     title:'Decks',           stage:3},
    {id:'new',     icon:App.ic('play'), short:'Spielen',   title:'Spielen',         stage:5, main:true},
    {id:'players', icon:App.ic('users'), short:'Spieler',   title:'Spieler & Stats', stage:2},
    {id:'hist',    icon:App.ic('history'), short:'Historie',  title:'Historie',        stage:5}
  ];
  /* Linien-Icons für die untere Leiste (Farbe = Textfarbe) */
  var ICO = {
    dash:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3"/>',
    new:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 14 2h3v3l-4.5 4.5M5 14l-2 2 4 4 2-2M3 21l2-2"/>',
    decks:'<rect x="7" y="4" width="12" height="16" rx="2"/><path d="M4 7v11a3 3 0 0 0 3 3h8"/>',
    players:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
    hist:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2"/>'
  };
  function ico(id){ return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICO[id] || '') + '</svg>'; }
  ICO['new'] = '<path d="M7 4.5v15l12-7.5z"/>';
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
    App.emit('title', id, $('#pt'));   /* Hook: Module ergänzen die Titelzeile (z. B. eigener Name im Tab Decks) */
    var t = TABS[id];
    if(t && t.render && dirty[id] && App.dataReady && !(soft && t.keep && t.keep())){
      dirty[id] = false;
      try { t.render(section(id)); }
      catch(e){
        if(window.console) console.error(e);
        section(id).innerHTML = '<div class="card errtxt">Anzeigefehler: ' + esc(App.err(e)) + '</div>';
      }
      App.emit('rendered', id, section(id));   /* Hook: Module ergänzen die fertige Ansicht (z. B. Rückblick-Banner) */
    }
    if(changed) App.emit('show', id);
  };

  function renderNav(){
    $('#nav').innerHTML = DEF.map(function(d){ return '<button type="button" data-nav="' + d.id + '">' + d.title + '</button>'; }).join('');
    $('#mnav').innerHTML = DEF.map(function(d){
      return '<button type="button" data-nav="' + d.id + '"' + (d.main ? ' class="navmain"' : '') + '><span>' + (ICO[d.id] ? ico(d.id) : d.icon) + '</span>' + d.short + '</button>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-nav]');
    if(!b) return;
    App.show(b.getAttribute('data-nav'));
    window.scrollTo(0, 0);
  });

   
  /* ---------- Profilbild oben rechts: Menü mit allem, was man selten braucht ----------
     App.menuItem(ordnung, fn): fn liefert {ic, label, sub, dot, run} oder null (nicht anzeigen). dot = Punkt am Profilbild. */
  var MENU = [], SHOWN = [];
  App.menuItem = function(order, fn){ MENU.push({o:order, f:fn}); MENU.sort(function(a, b){ return a.o - b.o; }); };
  function items(){ return MENU.map(function(m){ return m.f(); }).filter(Boolean); }
  function paintMe(){
    var b = $('#meBtn'); if(!b) return;
    var me = App.me && App.me(), dot = items().some(function(x){ return x.dot; });
    b.innerHTML = (me ? '<span class="n">' + esc(me) + '</span>' : App.dataReady ? '<span class="n">Name wählen</span>' : '') +
      '<span class="a">' + (me ? App.avatar(me, 'sm') : '<span class="anon">' + App.ic('user', 'cur') + '</span>') + (dot ? '<i class="mdot"></i>' : '') + '</span>';
  }
  function meMenu(){
    var me = App.me && App.me();
    SHOWN = items();
    App.sheet.open('<div class="mehd">' + (me ? App.avatar(me) : '<span class="anon">' + App.ic('user', 'cur') + '</span>') + '<h2>' + (me ? esc(me) : 'Wer bist du?') + '</h2></div>' +
      SHOWN.map(function(x, i){
        return '<button type="button" class="opt mei" data-mei="' + i + '">' + App.ic(x.ic, 'cur') + '<span class="ot">' + x.label + (x.sub ? '<small>' + x.sub + '</small>' : '') + '</span>' + (x.dot ? '<i class="mdot"></i>' : '') + '</button>';
      }).join(''), {key:'memenu'});
  }
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    if(e.target.closest('#meBtn')) return meMenu();
    var b = e.target.closest('#sheetbox [data-mei]'); if(!b) return;
    var x = SHOWN[+b.getAttribute('data-mei')];
    App.sheet.close();
    if(x) x.run();
  });
  ['me', 'menu', 'data', 'votes'].forEach(function(ev){ App.on(ev, paintMe); });
  App.menuItem(10, function(){ var me = App.me && App.me(); return me && App.profile ? {ic:'user', label:'Mein Profil', run:function(){ App.profile(me); }} : null; });
  App.menuItem(20, function(){
    return App.pickMe ? {ic:'users', label:App.me() ? 'Namen ändern' : 'Namen wählen', run:function(){ App.pickMe(function(){ App.invalidate(); }); }} : null;
  });
  App.menuItem(50, function(){ return {ic:'recycle', label:'Neu laden', sub:'Aktuellen Stand holen', run:function(){ App.reload(); App.emit('refresh'); }}; });
  App.menuItem(60, function(){
    return App.isAdmin ? {ic:'unlock', label:'Admin abmelden', sub:'Du bist als Admin angemeldet', run:function(){ App.logout(); }}
      : {ic:'lock', label:'Admin', sub:'Mit Google anmelden', run:function(){ App.login(); }};
  });
  /* Antippen der unteren Leiste: das Symbol leuchtet kurz auf (Stile in AppTheme.css) */
  document.addEventListener('pointerdown', function(e){
    var b = e.target.closest && e.target.closest('#mnav button'); if(!b) return;
    b.classList.remove('glow'); void b.offsetWidth; b.classList.add('glow');
  });
  document.addEventListener('animationend', function(e){ var b = e.target.closest && e.target.closest('#mnav button.glow'); if(b) b.classList.remove('glow'); });
  /* Überall sonst: Das Angetippte leuchtet in seiner eigenen Form kurz in Cyan auf (statt des eckigen Rechtecks vom Browser).
     Läuft über element.animate, damit bestehende Klassen und Animationen unberührt bleiben. Kacheln im Zähler haben ihr eigenes Leuchten (.lpad/.rcpad). */
  var TAP = null, TAPT = 0;
  function tapTarget(t){
    if(!t || !t.closest || t.closest('#mnav,#pko,input,select,textarea')) return null;
    var b = t.closest('button,a[href],summary,label,[role=button],th.sortable');
    if(b) return b.disabled ? null : b;
    if(t.closest('#life,#rmc') || getComputedStyle(t).cursor !== 'pointer') return null;
    while(t.parentElement && getComputedStyle(t.parentElement).cursor === 'pointer') t = t.parentElement;
    return t;
  }
  function tapGlow(){
    clearTimeout(TAPT);
    var b = TAP && TAP.el; if(!b || TAP.an || !b.animate) return;
    var f = getComputedStyle(b).filter, base = f && f !== 'none' ? f + ' ' : '';
    var on = base + 'drop-shadow(0 0 3px rgba(0,224,255,.95)) drop-shadow(0 0 10px rgba(0,224,255,.6))';
    TAP.an = b.animate([{filter:on}, {filter:on, offset:.15}, {filter:base + 'drop-shadow(0 0 3px rgba(0,224,255,0)) drop-shadow(0 0 10px rgba(0,224,255,0))'}], {duration:750, easing:'ease-out'});
  }
  document.addEventListener('pointerdown', function(e){
    clearTimeout(TAPT); TAP = null;
    if(e.button) return;
    var b = tapTarget(e.target); if(!b) return;
    TAP = {el:b};
    if(e.pointerType === 'touch') TAPT = setTimeout(tapGlow, 70); else tapGlow();   /* kurz warten: beim Scrollen soll nichts aufleuchten */
  }, true);
  document.addEventListener('pointerup', function(){ tapGlow(); TAP = null; }, true);
  document.addEventListener('pointercancel', function(){ clearTimeout(TAPT); if(TAP && TAP.an) TAP.an.cancel(); TAP = null; }, true);
  function adminUI(){
    paintMe();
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
        h += '<div class="card"><h2>Datenstand</h2><div class="grid">' + [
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
    App.sheet.open('<h2>Testfenster</h2><div class="hint">Schliessen mit ✕, nach unten wischen, daneben tippen oder Android-Zurück.</div>' + rows, {key:'test'});
  });

   
  App.start = function(){
    renderNav();
    DEF.forEach(function(d){ section(d.id); if(!TABS[d.id]) TABS[d.id] = {render:placeholder(d)}; dirty[d.id] = true; });
    App.started = true;
    adminUI();
    App.show('new');   /* Startbildschirm = Spielen */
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
