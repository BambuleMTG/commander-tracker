(function(){
  var u = App.u, KEY = 'ct_nf2', CUR = null, RR = null;   /* RR = Tab „Spielen“ neu zeichnen */
  var MAXP = 8;

  /* ---------- Zustand ---------- */
  function blank(){ return {mode:'live', step:1, date:u.today(), seats:[], rank:[], tie:{}, rounds:'', notes:'', dur:0, first:'', tried:false}; }
  function empty(s){ return !s.seats.length && !String(s.notes || '').trim() && !String(s.rounds || '').trim(); }
  var NF = (function(){
    var o = App.store.json(KEY, null);
    return (o && o.nf && Array.isArray(o.nf.seats) && Date.now() - o.ts < 43200000) ? o.nf : null;
  })();
  if(NF) NF.step = 1;   /* App-Start: immer beim Startbildschirm (offene Lobby holt html() zurück an den Tisch) */
  var restored = !!(NF && NF.mode === 'post' && !empty(NF));
  if(!NF) NF = blank();
  function persist(st){ if(st === NF) App.store.setJson(KEY, empty(NF) ? null : {ts:Date.now(), nf:NF}); }
  function resetState(st){ var b = blank(); Object.keys(st).forEach(function(k){ delete st[k]; }); Object.assign(st, b); }

  function idx(st, n){ for(var i = 0; i < st.seats.length; i++){ if(st.seats[i].p === n) return i; } return -1; }
  function clean(st){
    if(!st.tie) st.tie = {};
    st.seats = st.seats.filter(function(s){ return App.playerExists(s.p); });
    st.seats.forEach(function(s){ if(s.d && !App.deck(s.d)) s.d = ''; });
    st.rank = st.rank.filter(function(n){ return idx(st, n) >= 0; });
  }
  function defDeck(n){
    var last = App.S && App.S.lastDeck[n];
    if(last && App.deck(last)) return last;
    var own = App.D.decks.filter(function(d){ return d.Owner === n; });
    return own.length === 1 ? own[0].DeckID : '';
  }
  function places(st){
    var out = {}, p = 0;
    st.rank.forEach(function(n, i){ if(!(i && st.tie[n])) p = i + 1; out[n] = p; });
    return out;
  }
  function problems(st){
    var e = {}, miss = false, r = String(st.rounds || '').trim();
    if(!/^\d{4}-\d{2}-\d{2}$/.test(st.date || '')) e.date = 'Bitte ein Datum wählen.';
    if(st.seats.length < 2) e.seats = 'Mindestens 2 Spieler an den Tisch setzen.';
    st.seats.forEach(function(s){ if(!s.d || !App.deck(s.d)){ e['d:' + s.p] = 1; miss = true; } });
    if(miss) e.decks = 'Bitte für jeden Spieler ein Deck wählen.';
    if(st.seats.length >= 2 && st.rank.length !== st.seats.length) e.rank = 'Bitte alle Platzierungen setzen.';
    if(r && !/^[1-9]\d?$/.test(r)) e.rounds = 'Runden: ganze Zahl von 1 bis 99.';
    if(st.dur && !(st.dur > 0 && st.dur <= 86400)) e.dur = 'Dauer: 1 bis 1440 Minuten.';
    return e;
  }
  function fdate(d){ d = String(d || ''); return d.length >= 10 ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : d; }

  /* ---------- Anzeige ---------- */
  function deckBtn(s, E){
    var d = App.deck(s.d), bad = E['d:' + s.p];
    var img = d && d.Commander ? '<img alt="" loading="lazy" src="' + esc(App.artUrl(d.Commander)) + '" onerror="this.style.visibility=\'hidden\'">' : '<span class="ph"></span>';
    return '<button type="button" class="dpick' + (bad ? ' err' : '') + '" data-e="deck" data-n="' + esc(s.p) + '">' + img + '<span class="t">' +
      (d ? '<b>' + esc(d.Name) + '</b><small>' + (d.Owner !== s.p ? 'geliehen von ' + esc(d.Owner) + ' · ' : '') + esc(App.colorName(d.Colors) || '') + '</small>'
         : '<b style="color:var(--mut);font-weight:500">Deck wählen …</b>') + '</span><span class="mut">›</span></button>';
  }
  function live(st, o){ return !o.edit && st.mode !== 'post'; }
  function head(nr, title, extra){
    return '<div class="ehd"><div class="estep">' + nr + ' · ' + title + '</div>' + (extra || '') + '</div>';
  }
  /* Teile des Formulars */
  function playersCard(st, E, nr){
    var names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    return '<div class="card">' + head(nr, 'Wer spielt mit?') + '<div class="hint">' +
      'In Sitzreihenfolge antippen (im Uhrzeigersinn).' + '</div><div class="pchips">' +
      names.map(function(nm){
        var i = idx(st, nm);
        return '<button type="button" class="pc' + (i >= 0 ? ' on' : '') + '" data-e="tp" data-n="' + esc(nm) + '">' +
          (i >= 0 ? '<i>' + (i + 1) + '</i>' : '') + esc(nm) + '</button>';
      }).join('') + '</div>' + (E.seats ? '<div class="errtxt">' + esc(E.seats) + '</div>' : '') + '</div>';
  }
  function seatsCard(st, E, nr){
    var n = st.seats.length, h = '<div class="card">' + head(nr, 'Sitzplätze & Decks');
    if(!n) return h + '<div class="hint" style="margin:0">Zuerst die Spieler antippen.</div></div>';
    h += '<div class="hint">Am Griff ☰ ziehen, um die Reihenfolge zu ändern.' + '</div>' +
      (n >= 2 ? '<span class="etl"><button type="button" class="chipbtn" data-e="shuf">' + App.ic('shuffle') + ' Plätze mischen</button></span>' : '') +
      '<div class="seats">' + st.seats.map(function(s, i){
        return '<div class="seat" data-i="' + i + '"><span class="hdl" data-i="' + i + '" aria-label="Verschieben">☰</span><span class="sn">' + (i + 1) + '</span>' +
          '<div class="sb"><div class="sp"><span class="pdot" style="background:' + App.pcolor(s.p) + '"></span>' + esc(s.p) +
          (st.first === s.p ? ' <small class="mut">hat begonnen</small>' : '') + '</div>' + deckBtn(s, E) + '</div></div>';
      }).join('') + '</div>' + (E.decks ? '<div class="errtxt">' + esc(E.decks) + '</div>' : '');
    return h + '</div>';
  }
  /* ---------- Startbildschirm „Spielen“ ---------- */
  function game(){ return (App.LF && App.LF.G) || null; }
  /* Commander-Bild als eigene Ebene; data-art erlaubt es, beim Neuzeichnen das alte Element weiterzuverwenden (kein Flackern) */
  function art(id){
    var d = App.deck(id), c = d ? App.cmdParts(d.Commander) : []; if(!c.length) return '';
    return '<i class="tart" data-art="' + esc(d.Commander) + '" style="' + esc(c[1] ? '' : App.artStyle(d.Commander)) + '">' + (c[1] ? App.ppImgs(App.artUrl(c[0]), App.artUrl(c[1])) : '') + '</i>';
  }
  /* Raster wie im Zähler; o.cell(i) liefert den Inhalt einer Kachel */
  function board(n, cls, o){
    var LF = App.LF, slots = Math.max(2, n), L = LF.layout(slots), G = game();
    /* Drehung/Richtung wie LF.newGame: nur bei gleicher Spielerzahl übernommen */
    var same = G && G.p.length === slots, off = same ? G.off || 0 : 0, ccw = same && G.ccw, h = '';
    var fr = L.rows.map(parseFloat), sum = fr.reduce(function(a, b){ return a + b; }, 0);
    for(var i = 0; i < slots; i++){
      var k = ccw ? ((off - i) % slots + slots) % slots : (off + i) % slots, p = L.pos[k], full = L.cols === 1 || p.c === '1 / 3', top = 0;
      for(var q = 0; q < p.r - 1; q++) top += fr[q];
      var bottom = (top + fr[p.r - 1]) / sum;
      h += o.cell(i, (full ? ' tful' : p.c.charAt(0) === '2' ? ' trgt' : '') + (bottom > .4 && bottom < .68 ? ' tmid' : ''), 'grid-row:' + p.r + ';grid-column:' + p.c);
    }
    return '<div class="tgrid ' + cls + '" style="grid-template-columns:repeat(' + L.cols + ',minmax(0,1fr));grid-template-rows:' + L.rows.map(function(x){ return 'minmax(0,' + x.replace(/^\./, '0.') + ')'; }).join(' ') + ';--rows:' + sum + '">' + h + '</div>';
  }
  function deckName(id){ var d = App.deck(id); return d ? esc(d.Name) : ''; }
  /* Letzte Runde: gleiche Spieler, Sitze und Decks */
  function lastSeats(){
    var g = App.S && App.S.lastGame; if(!g) return [];
    var a = g.filter(function(p){ return App.playerExists(p.Player); }).map(function(p){ return {p:p.Player, d:App.deck(p.DeckID) ? p.DeckID : ''}; });
    return a.length >= 2 && a.length <= MAXP ? a : [];
  }
  function homeHtml(st){
    var G = game(), h = '', last = lastSeats();
    if(G){
      var ms = (G.pauseAt || Date.now()) - G.t0;
      h += '<div class="hmain"><div class="hmh"><b>' + (G.win ? esc(G.p[G.win.i].n) + ' hat gewonnen' : 'Runde ' + G.round) + '</b><span>' + App.ic('clock', 'cur') + ' ' + u.clock(ms) +
        (G.win || !G.p[G.act] ? '' : ' · ' + esc(G.p[G.act].n) + ' ist dran') + '</span></div>' +
        board(G.p.length, 'mini', {cell:function(i, c, pos){
          var p = G.p[i];
          return '<button type="button" class="tt' + c + (p.out ? ' out' : '') + '" data-e="cont" style="' + pos + ';--pc:' + App.pcolor(p.n) + '">' + art(p.deck) +
            '<em>' + (p.out ? App.ic('skull', 'cur') : p.life) + '</em><span class="tx"><b>' + esc(p.n) + '</b><small>' + deckName(p.deck) + '</small></span></button>';
        }}) +
        '<button type="button" class="btn hgo2" data-e="cont">' + App.ic(G.win ? 'finish' : 'play', 'cur') + (G.win ? ' Zum Ergebnis' : ' Weiterspielen') + '</button></div>';
    } else if(last.length){
      h += '<div class="hmain"><div class="hmh"><b>Gleiche Runde wie zuletzt</b><button type="button" class="lnk" data-e="adjust">Anpassen ›</button></div>' +
        board(last.length, 'mini', {cell:function(i, c, pos){
          var s = last[i];
          return '<button type="button" class="tt' + c + '" data-e="adjust" style="' + pos + ';--pc:' + App.pcolor(s.p) + '">' + art(s.d) +
            '<span class="tx"><b>' + esc(s.p) + '</b><small>' + (deckName(s.d) || 'Deck fehlt') + '</small></span></button>';
        }}) +
        '<button type="button" class="btn hgo2" data-e="again">' + App.ic('play', 'cur') + ' Los geht’s</button></div>';
    } else {
      h += '<div class="hmain"><div class="hmh"><b>Bereit für die erste Runde?</b></div><button type="button" class="btn hgo2" data-e="table">' + App.ic('play', 'cur') + ' Neue Runde</button></div>';
    }
    return '<div class="home">' + h + '<div class="hside"><div class="hact">' +
      '<button type="button" data-e="table">' + App.ic('users', 'cur') + (G || last.length ? 'Andere Runde' : 'Neue Runde') + '</button>' +
      '<button type="button" data-rcjoin="new">' + App.ic('join', 'cur') + 'Beitreten</button></div>' +
      '<div class="epostl"><button type="button" class="lnk" data-e="mode" data-m="post">' + App.ic('pencil', 'cur') + ' Schon gespielt? Ergebnis nachtragen</button></div>' +
      (App.wrapped && App.wrapped.banner ? App.wrapped.banner() : '') + '</div></div>';
  }

  /* ---------- Tisch: Spieler, Sitzplätze, Decks und Regeln auf einem Bild ---------- */
  function rulesText(){ var o = App.LF.opt; return o.life + ' Leben · ' + (o.roll !== false ? 'Start auswürfeln' : 'Sitz 1 beginnt'); }
  function phonesText(){
    var G = game(), R = App.room, n = 0; if(!G || !G.lobby || !R || !R.code()) return 'Handys verbinden';
    G.p.forEach(function(p, i){ if(R.con(i)) n++; });
    return 'Raum ' + esc(R.code()) + ' · ' + n + ' von ' + G.p.length + ' verbunden';
  }
  function tableHtml(st){
    var n = st.seats.length, names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    return '<div class="table"><div class="tleft"><div class="pchips">' + names.map(function(nm){
        return '<button type="button" class="pc' + (idx(st, nm) >= 0 ? ' on' : '') + '" data-e="tp" data-n="' + esc(nm) + '" style="--pc:' + App.pcolor(nm) + '">' + esc(nm) + '</button>';
      }).join('') + (n > 1 ? '<button type="button" class="pc mix" data-e="mix" aria-label="Plätze mischen">' + App.ic('shuffle', 'cur') + ' Mischen</button>' : '') + '</div>' +
      '<div class="tbox">' + board(n, 'big', {cell:function(i, c, pos){
        var s = st.seats[i];
        if(!s) return '<div class="tt free' + c + '" style="' + pos + '"><span>' + (n ? 'Noch jemand?' : 'Namen antippen') + '</span></div>';
        return '<button type="button" class="tt' + c + '" data-e="deck" data-i="' + i + '" data-n="' + esc(s.p) + '" style="' + pos + ';--pc:' + App.pcolor(s.p) + '">' + art(s.d) + '<i class="tn">' + (i + 1) + '</i>' +
          '<span class="tx"><b>' + esc(s.p) + '</b><small>' + (deckName(s.d) || 'Deck wählen …') + '</small></span></button>';
      }}) + '<button type="button" class="tgo' + (n > 4 ? ' sm' : '') + '" data-e="begin"' + (n < 2 ? ' disabled' : '') + '>' + App.ic('play', 'cur') + 'Start</button></div>' +
      '<div class="hint tc">Kachel antippen = Deck wählen, ziehen = Platz tauschen.</div></div>' +
      '<div class="tright"><button type="button" class="topt" data-e="rules">' + App.ic('gear', 'cur') + '<span>' + rulesText() + '</span><u>Ändern</u></button>' +
      '<button type="button" class="topt" data-e="phones"' + (n < 2 ? ' disabled' : '') + '>' + App.ic('phone', 'cur') + '<span id="tphones">' + phonesText() + '</span><u>QR zeigen</u></button></div></div>';
  }
  function rulesSheet(){
    var LF = App.LF, opt = LF.opt;
    var box = App.sheet.open('<h2>Regeln</h2><div class="mut" style="font-size:13px;margin-bottom:6px">Startleben</div><div class="lseg">' +
      [20, 25, 30, 40].map(function(v){ return '<button type="button" data-life="' + v + '"' + (opt.life === v ? ' class="on"' : '') + '>' + v + '</button>'; }).join('') + '</div>' +
      '<label class="lchk"><input type="checkbox" id="trcmd"' + (opt.cmdLife ? ' checked' : '') + '> Commander-Schaden auch vom Leben abziehen</label>' +
      '<label class="lchk"><input type="checkbox" id="trroll"' + (opt.roll !== false ? ' checked' : '') + '> ' + App.ic('dice') + ' Startspieler beim Start auswürfeln</label>' +
      '<div class="hint" style="margin:6px 0 0">Anzeige-Handy flach in die Tischmitte legen und die Bildschirmdrehung sperren.</div>' +
      LF.hooks.setup.map(function(f){ return f() || ''; }).join('') +
      '<button type="button" class="btn" data-shx="1" style="width:100%;margin-top:12px">Fertig</button>', {key:'erules'});
    function done(){ LF.saveOpt(); syncLobby(NF); if(RR) RR(); }
    $$('[data-life]', box).forEach(function(b){
      b.onclick = function(){ opt.life = +b.getAttribute('data-life'); $$('[data-life]', box).forEach(function(x){ x.classList.toggle('on', x === b); }); done(); };
    });
    $('#trcmd', box).onchange = function(){ opt.cmdLife = this.checked; done(); };
    $('#trroll', box).onchange = function(){ opt.roll = this.checked; done(); };
  }
  /* Lobby: Code + QR, wer ist verbunden; wird bei Verbindungsänderungen allein neu gezeichnet */
  function lobbyInner(){
    var G = App.LF && App.LF.G, R = App.room; if(!G || !R) return '';
    if(!R.code() && !R.creating()) R.ensure();
    var code = R.code(), link = R.link(), con = 0;
    G.p.forEach(function(p, i){ if(R.con(i)) con++; });
    return (code ? '<div class="lbtop">' + (link ? '<img class="lbqr" alt="QR-Code zum Beitreten" src="' + esc(App.qrUrl(link, 240)) + '">' : '') +
        '<div class="lbcode"><small>Code</small><b>' + esc(code) + '</b></div></div>'
      : '<div class="empty">' + (R.creating() ? 'Erstelle Raum …' : 'Kein Raum (offline?). Ihr könnt trotzdem ohne Handys starten.') + '</div>') +
      '<div class="hint">Mitspieler: App öffnen → <b>' + App.ic('join') + ' Beitreten</b> → QR-Code scannen oder Code eingeben. Der QR-Code geht auch mit der normalen Kamera-App.</div>' +
      '<div class="lbseats">' + G.p.map(function(p, i){
        var on = R.con(i);
        return '<div class="lbs' + (on ? ' on' : '') + '">' + App.avatar(p.n, 'sm') + '<span class="n">' + esc(p.n) + '</span><b>' + (on ? App.ic('phone') + ' verbunden' : 'wartet …') + '</b></div>';
      }).join('') + '</div>' +
      '<div class="lbcount" data-con="' + con + '">' + con + ' von ' + G.p.length + ' Handys verbunden</div>';
  }
  function phonesSheet(){
    App.sheet.open('<h2>' + App.ic('phone') + ' Handys verbinden</h2><div class="lobby" id="lobbybox">' + lobbyInner() + '</div>' +
      '<button type="button" class="btn" data-shx="1" style="width:100%;margin-top:12px">Zurück zum Tisch</button>', {key:'ephones'});
  }
  App.on('roomCon', function(){
    var b = $('#lobbybox'), t = $('#tphones');
    if(b) b.innerHTML = lobbyInner();
    if(t) t.innerHTML = phonesText();
  });

  /* Welche Ansicht zeigt der Tab: post = Formular, table = Tisch, home = Startbildschirm */
  function view(st){ return st.mode === 'post' ? 'post' : st.step === 2 ? 'table' : 'home'; }
  function title(){ var v = view(NF); return v === 'post' ? 'Ergebnis nachtragen' : v === 'table' ? 'Wer sitzt wo?' : game() ? 'Spiel läuft' : 'Spielen'; }
  /* Titelzeile, untere Leiste und Zurück-Taste passend zur Ansicht */
  var LAYER = false;
  function chrome(){
    var here = App.cur === 'new', v = view(NF), t = here && v === 'table', pt = $('#pt');
    if(here && pt) pt.innerHTML = (v === 'home' ? '' : '<button type="button" class="ptb" data-ehome="1" aria-label="Zurück">‹</button>') + title();
    document.body.classList.toggle('attable', t);
    if(t && !LAYER){ LAYER = true; App.layers.push('table', function(){ LAYER = false; if(RR) goHome(NF, RR); }); }
    else if(!t && LAYER){ LAYER = false; App.layers.drop('table'); }
    if(here) App.emit('entryView', v);
  }
  App.on('title', function(id){ if(id === 'new') chrome(); });
  App.on('show', chrome);
  document.addEventListener('click', function(e){ if(e.target.closest && e.target.closest('[data-ehome]') && RR) goHome(NF, RR); });
  function goHome(st, rr){
    var G = game();
    if(G && G.lobby){ if(App.room) App.room.stop(); App.LF.discard(); }
    st.mode = 'live'; st.step = 1; st.tried = false;
    rr(); window.scrollTo(0, 0);
  }
  function html(st, o){
    var E = st.tried ? problems(st) : {}, pl = places(st), n = st.seats.length, lv = live(st, o), nr = 0;
    var h = '';
    if(o.edit) h += '<div class="ehead"><h2>Spiel bearbeiten</h2><button type="button" class="shx" data-e="cancel" aria-label="Abbrechen">✕</button></div>';

    if(lv){
      var G = game();
      if(G && G.lobby){   /* offener Raum: an den Tisch, auch nach einem Neustart */
        st.step = 2;
        if(names(st) !== G.p.map(function(p){ return p.n; }).join('|')) st.seats = G.p.map(function(p){ return {p:p.n, d:p.deck}; });
      }
      return view(st) === 'table' ? tableHtml(st) : homeHtml(st);
    } else {
      h += playersCard(st, E, ++nr) + seatsCard(st, E, ++nr);
      var open = st.seats.filter(function(s){ return st.rank.indexOf(s.p) < 0; });
      h += '<div class="card">' + head(++nr, 'Platzierung');
      if(n < 2) h += '<div class="hint" style="margin:0">Sobald mindestens 2 Spieler gewählt sind.</div>';
      else h += '<div class="hint">' +
        (st.rank.length ? (open.length ? 'Weiter: Wer wurde ' + (st.rank.length + 1) + '.?' : 'Alle Plätze gesetzt.') : 'Tippe zuerst den Sieger an, dann den Zweiten usw.') + '</div>' +
        (open.length ? '<div class="pchips" style="margin-bottom:10px">' + open.map(function(s){
          return '<button type="button" class="pc" data-e="rk" data-n="' + esc(s.p) + '">' + esc(s.p) + '</button>';
        }).join('') + '</div>' : '') +
        st.rank.map(function(nm, i){
          var p = pl[nm];
          return '<div class="rkrow"><span class="pl">' + App.place(p) + '</span><span class="rn"><span class="pdot" style="background:' +
            App.pcolor(nm) + '"></span>' + esc(nm) + '</span>' +
            (i ? '<button type="button" class="tieb' + (st.tie[nm] ? ' on' : '') + '" data-e="tie" data-n="' + esc(nm) + '">= gleichauf</button>' : '') +
            '<button type="button" class="mv" data-e="unrk" data-n="' + esc(nm) + '" aria-label="entfernen">✕</button></div>';
        }).join('') + (E.rank ? '<div class="errtxt">' + esc(E.rank) + '</div>' : '');
      h += '</div>';

      h += '<div class="card">' + head(++nr, 'Details') + '<div class="egrid">' +
        '<label>Datum<input type="date" data-f="date" value="' + esc(st.date) + '"></label>' +
        '<label>Runden (optional)<input type="number" inputmode="numeric" min="1" max="99" data-f="rounds" value="' + esc(st.rounds) + '"></label>' +
        '<label>Dauer in Min. (optional)<input type="number" inputmode="numeric" min="1" max="1440" data-f="durm" value="' + (st.dur ? Math.max(1, Math.round(st.dur / 60)) : '') + '"></label>' +
        '<label>Wer hat begonnen? (optional)<select data-f="first"><option value="">–</option>' + st.seats.map(function(s){
          return '<option' + (st.first === s.p ? ' selected' : '') + '>' + esc(s.p) + '</option>';
        }).join('') + '</select></label></div>' +
        '<label style="display:block;margin-top:12px">Notizen (optional)<textarea rows="2" data-f="notes" maxlength="500">' + esc(st.notes) + '</textarea></label>' +
        (E.date ? '<div class="errtxt">' + esc(E.date) + '</div>' : '') + (E.rounds ? '<div class="errtxt">' + esc(E.rounds) + '</div>' : '') +
        (E.dur ? '<div class="errtxt">' + esc(E.dur) + '</div>' : '') + '</div>';
      h += '<div class="ebar"><button type="button" class="btn esave" data-e="submit">Weiter zur Zusammenfassung</button></div>';
    }
    if(!o.edit && !empty(st)) h += '<div style="text-align:center;margin-top:10px"><button type="button" class="lnk" data-e="reset">Formular leeren</button></div>';
    return h;
  }

  /* ---------- Raum am Tisch, Spiel starten ---------- */
  function names(st){ return st.seats.map(function(s){ return s.p; }).join('|'); }
  /* Offener Raum am Tisch: Decks und Regeln live nachführen; andere Spieler oder Plätze = Raum zu (neuer QR-Code nötig) */
  function syncLobby(st){
    var LF = App.LF, G = game(); if(!G || !G.lobby) return;
    if(names(st) !== G.p.map(function(p){ return p.n; }).join('|')){
      var had = G.p.some(function(p, i){ return App.room && App.room.con(i); });
      if(App.room) App.room.stop();
      LF.discard();
      if(had) App.toast('Die Plätze haben sich geändert. Bitte den neuen QR-Code scannen.');
      return;
    }
    G.start = LF.opt.life; G.cmdLife = LF.opt.cmdLife !== false;
    G.p.forEach(function(p, i){ p.deck = st.seats[i].d || ''; p.life = G.start; });
    LF.save(); LF.changed(true);
  }
  /* Spiel anlegen (Uhr steht noch); ein anderes laufendes Spiel nur nach Rückfrage verwerfen */
  function prepare(st, next){
    var LF = App.LF, G = game();
    if(st.seats.length < 2) return App.toast('Mindestens 2 Spieler antippen.');
    if(G && G.lobby){ syncLobby(st); if(game()) return next(); G = null; }
    function go(){
      if(App.room && App.room.active()) App.room.stop();   /* alter Raum vom letzten Spiel */
      LF.newGame(st.seats.map(function(s){ return {p:s.p, d:s.d}; }), LF.opt, true);
      next();
    }
    if(G) App.confirm('Es läuft noch ein Spiel (' + G.p.map(function(p){ return p.n; }).join(', ') + '). Verwerfen und neu starten?', go, 'Neu starten');
    else go();
  }
  function openPhones(st, rr){ prepare(st, function(){ rr(); phonesSheet(); }); }
  function begin(st, rr){
    prepare(st, function(){
      var LF = App.LF;
      if(LF.opt.roll !== false) LF.G.rolling = true;   /* Handys warten aufs Auswürfeln, statt Sitz 1 als „dran“ zu melden */
      LF.begin();
      st.step = 1; persist(st); rr();
      LF.show();   /* würfelt selbst, wenn G.rolling gesetzt ist */
      if(App.room) App.room.ensure(true);   /* Raum immer anlegen: Eingeladene bekommen Banner und Push, auch ohne QR-Schritt */
    });
  }

  function tableDrag(box, st, rr){
    var TD = null;
    function tEnd(){
      if(!TD) return;
      TD.el.style.transform = ''; TD.el.classList.remove('drag');
      $$('.tt.drop', box).forEach(function(x){ x.classList.remove('drop'); });
      TD = null;
    }
    box.addEventListener('pointerdown', function(e){
      var t = e.target.closest && e.target.closest('.tgrid.big .tt[data-i]');
      if(!t || TD || (e.button || 0) !== 0 || st.seats.length < 2) return;
      TD = {el:t, i:+t.getAttribute('data-i'), to:-1, id:e.pointerId, x:e.clientX, y:e.clientY, on:false};
    });
    box.addEventListener('pointermove', function(e){
      if(!TD || e.pointerId !== TD.id) return;
      var dx = e.clientX - TD.x, dy = e.clientY - TD.y;
      if(!TD.on){
        if(Math.hypot(dx, dy) < 12) return;
        TD.on = true; TD.el.classList.add('drag');
        try { TD.el.setPointerCapture(TD.id); } catch(x){}
      }
      TD.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(.94)';
      TD.to = -1;
      $$('.tgrid.big .tt[data-i]', box).forEach(function(x){
        var q = x.getBoundingClientRect(), hit = x !== TD.el && e.clientX > q.left && e.clientX < q.right && e.clientY > q.top && e.clientY < q.bottom;
        x.classList.toggle('drop', hit);
        if(hit) TD.to = +x.getAttribute('data-i');
      });
    });
    box.addEventListener('pointerup', function(e){
      if(!TD || e.pointerId !== TD.id) return;
      var d = TD; tEnd();
      if(!d.on) return;
      box._noclick = Date.now() + 350;
      if(d.to < 0) return;
      var x = st.seats[d.i]; st.seats[d.i] = st.seats[d.to]; st.seats[d.to] = x;
      try { if(navigator.vibrate) navigator.vibrate(15); } catch(er){}
      syncLobby(st); rr();
    });
    box.addEventListener('pointercancel', tEnd);
  }

  /* ---------- Formular einbinden (Tab oder Bearbeiten-Dialog) ---------- */
  function mount(box, st, o){
    function rr(){
      clean(st);
      var y = window.scrollY;
      var old = {};
      $$('.tart', box).forEach(function(x){ (old[x.getAttribute('data-art')] = old[x.getAttribute('data-art')] || []).push(x); });
      box.innerHTML = html(st, o);
      $$('.tart', box).forEach(function(x){ var a = old[x.getAttribute('data-art')], y0 = a && a.shift(); if(y0) x.parentNode.replaceChild(y0, x); });
      if(!o.edit) window.scrollTo(0, y);
      $$('[data-f]', box).forEach(function(inp){
        inp.addEventListener('input', function(){
          var k = inp.getAttribute('data-f');
          if(k === 'durm') st.dur = inp.value === '' ? 0 : Math.round(+inp.value * 60) || -1;
          else st[k] = inp.value;
          persist(st);
        });
        if(inp.getAttribute('data-f') === 'first') inp.addEventListener('change', rr);   /* „hat begonnen“ beim Sitz nachführen */
      });
      persist(st);
      if(st === NF) chrome();
    }
    if(st === NF) RR = rr;
    box.onclick = function(e){
      var b = e.target.closest && e.target.closest('[data-e]');
      if(!b || b.disabled || Date.now() < (box._noclick || 0)) return;   /* nach dem Ziehen einer Kachel den Klick schlucken */
      var k = b.getAttribute('data-e'), n = b.getAttribute('data-n'), a = st.seats;
      if(k === 'tp'){
        var j = idx(st, n);
        if(j >= 0){ a.splice(j, 1); st.rank = st.rank.filter(function(x){ return x !== n; }); delete st.tie[n]; }
        else if(a.length >= MAXP) return App.toast('Höchstens ' + MAXP + ' Spieler.');
        else a.push({p:n, d:defDeck(n)});
        if(!o.edit && st.mode !== 'post') syncLobby(st);
        rr();
      }
      else if(k === 'mode'){ st.mode = b.getAttribute('data-m'); st.tried = false; rr(); window.scrollTo(0, 0); }
      else if(k === 'deck'){ CUR = {st:st, n:n, rr:function(){ if(st === NF && st.mode !== 'post') syncLobby(st); rr(); }}; deckSheet(); }
      else if(k === 'rk'){
        if(st.rank.indexOf(n) < 0) st.rank.push(n);
        var rest = a.filter(function(s){ return st.rank.indexOf(s.p) < 0; });
        if(rest.length === 1) st.rank.push(rest[0].p);
        rr();
      }
      else if(k === 'unrk'){ st.rank = st.rank.filter(function(x){ return x !== n; }); delete st.tie[n]; rr(); }
      else if(k === 'tie'){ if(st.tie[n]) delete st.tie[n]; else st.tie[n] = true; rr(); }
      else if(k === 'start' || k === 'shuf') drawSeats(st, k, rr);
      else if(k === 'mix'){ shuffle(a); syncLobby(st); rr(); }
      else if(k === 'table'){ st.step = 2; rr(); window.scrollTo(0, 0); }
      else if(k === 'adjust'){ st.seats = lastSeats(); st.rank = []; st.tie = {}; st.step = 2; rr(); window.scrollTo(0, 0); }
      else if(k === 'again'){ st.seats = lastSeats(); st.rank = []; st.tie = {}; begin(st, rr); }
      else if(k === 'rules') rulesSheet();
      else if(k === 'phones') openPhones(st, rr);
      else if(k === 'begin') begin(st, rr);
      else if(k === 'cont'){ if(App.LF && App.LF.G) App.LF.show(); }
      else if(k === 'submit') submit(st, o, rr);
      else if(k === 'reset') App.confirm('Formular wirklich leeren?', function(){ resetState(st); rr(); }, 'Leeren');
      else if(k === 'cancel') App.modal.close();
    };
    /* Tisch: Kachel auf eine andere ziehen = Plätze tauschen */
    /* der Tab-Bereich bleibt bestehen und wird mehrfach eingebunden: Zuhörer nur einmal anhängen */
    if(!box._drag){ box._drag = true; tableDrag(box, st, rr); }
    /* Sitzplätze per Griff ziehen */
    var DG = null;
    box.onpointerdown = function(e){
      var hd = e.target.closest && e.target.closest('.hdl'); if(!hd) return;
      e.preventDefault();
      var rows = $$('.seat', box), i = +hd.getAttribute('data-i'), r = rows[i]; if(!r) return;
      DG = {i:i, to:i, y:e.clientY, id:e.pointerId, rows:rows, h:r.getBoundingClientRect().height,
        mids:rows.map(function(x){ var q = x.getBoundingClientRect(); return q.top + q.height / 2; })};
      r.classList.add('drag');
      try { hd.setPointerCapture(e.pointerId); } catch(x){}
    };
    box.onpointermove = function(e){
      if(!DG || e.pointerId !== DG.id) return;
      var dy = e.clientY - DG.y, y = DG.mids[DG.i] + dy, to = 0;
      DG.mids.forEach(function(m, k){ if(k !== DG.i && y > m) to++; });
      DG.to = to;
      DG.rows.forEach(function(x, k){
        var t = k === DG.i ? dy : (DG.i < k && k <= to) ? -DG.h : (to <= k && k < DG.i) ? DG.h : 0;
        x.style.transform = t ? 'translateY(' + t + 'px)' : '';
      });
    };
    box.onpointerup = box.onpointercancel = function(e){
      if(!DG || e.pointerId !== DG.id) return;
      var d = DG; DG = null;
      if(d.to !== d.i){ var s = st.seats.splice(d.i, 1)[0]; st.seats.splice(d.to, 0, s); try { if(navigator.vibrate) navigator.vibrate(15); } catch(x){} }
      rr();
    };
    rr();
    return rr;
  }

  /* ---------- Auslosen ---------- */
  function shuffle(a){ for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } }
  function drawSeats(st, kind, rr){
    var a = st.seats;
    if(a.length < 2) return;
    if(kind === 'shuf'){
      shuffle(a);
    } else {
      var r = Math.floor(Math.random() * a.length);
      st.seats = a.slice(r).concat(a.slice(0, r));   /* Reihenfolge im Kreis bleibt */
    }
    rr();
    CUR = {st:st, rr:rr, kind:kind};
    App.sheet.open('<h2>' + (kind === 'shuf' ? App.ic('shuffle') + ' Neue Sitzplätze' : App.ic('dice') + ' Startspieler') + '</h2>' +
      '<div class="lres">' + App.ic('play') + ' ' + esc(st.seats[0].p) + '</div><div class="hint" style="text-align:center">beginnt</div>' +
      st.seats.map(function(s, i){ return '<div class="sumrow"><b>' + (i + 1) + '.</b><span>' + esc(s.p) + '</span></div>'; }).join('') +
      '<div class="form" style="margin-top:14px"><button type="button" class="btn" data-es="again">Nochmal</button>' +
      '<button type="button" class="btn sec" data-shx="1">Passt</button></div>', {key:'edraw'});
  }

  /* ---------- Deck waehlen / anlegen ---------- */
  function deckSheet(){
    var st = CUR.st, n = CUR.n, s = st.seats[idx(st, n)]; if(!s) return;
    var last = (App.S && App.S.deckLast) || {}, used = {};
    st.seats.forEach(function(x){ if(x.p !== n && x.d) used[x.d] = x.p; });
    function lastOf(d){ return last[d.DeckID] !== undefined ? last[d.DeckID] : -1; }
    var mine = App.D.decks.filter(function(d){ return d.Owner === n; })
      .sort(function(a, b){ return lastOf(b) - lastOf(a) || String(a.Name).localeCompare(String(b.Name)); });
    var others = App.D.decks.filter(function(d){ return d.Owner !== n; })
      .sort(function(a, b){ return String(a.Owner).localeCompare(String(b.Owner)) || String(a.Name).localeCompare(String(b.Name)); });
    function opt(d){
      var cn = App.colorName(d.Colors);
      var img = d.Commander ? '<img class="art" alt="" loading="lazy" src="' + esc(App.artUrl(d.Commander)) + '" onerror="this.style.visibility=\'hidden\'">' : '<span class="art"></span>';
      return '<button type="button" class="opt' + (s.d === d.DeckID ? ' sel' : '') + '" data-es="pick" data-id="' + esc(d.DeckID) + '">' + img +
        '<span class="ot">' + esc(d.Name) + App.bk(App.bracketOf(d.DeckID)) + '<small>' + esc(d.Owner) + (cn ? ' · ' + esc(cn) : '') +
        (used[d.DeckID] ? ' · ' + App.ic('warn') + ' schon bei ' + esc(used[d.DeckID]) : '') + '</small></span></button>';
    }
    App.sheet.open('<h2>Deck für ' + esc(n) + '</h2>' +
      (mine.length ? '<div class="hint">Eigene Decks</div>' + mine.map(opt).join('') : '<div class="hint">' + esc(n) + ' hat noch keine eigenen Decks.</div>') +
      '<button type="button" class="opt add" data-es="new">+ Neues Deck für ' + esc(n) + '</button>' +
      (others.length ? '<div class="hint" style="margin-top:14px">Geliehene Decks</div>' + others.map(opt).join('') : ''), {key:'epick'});
  }
  function newDeckSheet(){
    var box = App.sheet.open('<h2>Neues Deck für ' + esc(CUR.n) + '</h2>' +
      '<div class="form-row"><input id="endn" placeholder="Deckname" style="width:100%" autocomplete="off"></div>' +
      '<div class="form-row"><input id="endc" placeholder="Commander (engl. Name, für Bild)" style="width:100%" autocomplete="off"></div>' +
      '<div class="form-row"><input id="endc2" placeholder="Partner / Background (optional)" style="width:100%" autocomplete="off"></div>' +
      '<div class="form form-row">' + App.colorBoxes('encol') + '<b id="enprev" class="mut"></b></div>' +
      '<button type="button" class="btn" data-es="create" style="width:100%">Anlegen und wählen</button>' +
      '<div class="hint" style="margin-top:10px">Die Deckliste kannst du später im Tab „Decks“ hochladen.</div>', {key:'enew'});
    App.bindColorPreview(box, 'encol', $('#enprev', box));
    App.cmdBind(box, ['endc', 'endc2']);
    setTimeout(function(){ var i = $('#endn'); if(i) i.focus(); }, 60);
  }
  function createDeck(){
    var box = App.sheet.box(), name = $('#endn', box).value.trim();
    if(!name) return App.toast('Deckname ist Pflicht');
    var c = CUR, id = u.newId(), cols = App.checkedColors(box, 'encol');
    App.cmdVerify([$('#endc', box).value, $('#endc2', box).value]).then(function(cm){
      if(!cm) return;
      var data = {id:id, owner:c.n, name:name, commander:App.cmdJoin(cm[0], cm[1]), colors:cols};
      App.sheet.close();
      return App.save('addDeck', [data]).then(function(d){
      if(!d) return;
      var s = c.st.seats[idx(c.st, c.n)]; if(s) s.d = id;
      c.rr();
      App.toast('Deck „' + name + '“ angelegt ✓');
      });
    });
  }

  /* ---------- Zusammenfassung & Speichern ---------- */
  function submit(st, o, rr){
    st.tried = true;
    var E = problems(st);
    if(Object.keys(E).length){
      rr(); App.toast(E.date || E.seats || E.decks || E.rank || E.rounds || E.dur);
      if(E.decks && !E.date && !E.seats) setTimeout(function(){   /* gleich zum fehlenden Deck */
        var b = $('#t-new .dpick.err'); if(!b) return;
        b.scrollIntoView({block:'center'});   /* nicht weich: sonst verrutscht die Seite unter dem Fenster */
        setTimeout(function(){ var tt = $('#toast'); if(tt) tt.style.display = 'none'; b.click(); }, 250);
      }, 120);
      return;
    }
    var pl = places(st), n1 = 0;
    Object.keys(pl).forEach(function(k){ if(pl[k] === 1) n1++; });
    CUR = {st:st, o:o, rr:rr};
    var hl = o.edit ? null : highlights(st), rd = String(st.rounds || '').trim();
    if(st.first && idx(st, st.first) < 0) st.first = '';
    var elo = eloPreview(st, pl, n1);
    var winners = st.rank.filter(function(nm){ return pl[nm] === 1; });
    /* Sieger-Karte: Commander-Bild, Neon-Rahmen in Spielerfarbe */
    var w0 = winners[0], wd = w0 ? App.deck(st.seats[idx(st, w0)].d) : null;
    var art = wd && wd.Commander ? App.artUrl(wd.Commander) : '';
    var h = '<h2>' + App.ic('finish') + ' Spielende</h2><div class="sm"><div class="smhero" style="--pc:' + App.pcolor(w0 || '') + '">' +
      (art ? '<div class="smart" style="background-image:url(\'' + esc(art).replace(/'/g, '%27') + '\')"></div>' : '') + '<div class="smsh"></div>' +
      '<div class="smin"><div class="smtag">' + (winners.length > 1 ? 'Unentschieden' : 'Sieger') + '</div>' +
      '<div class="smwin">' + winners.map(function(nm){ return '<span>' + App.avatar(nm, 'md') + '<b>' + esc(nm) + '</b></span>'; }).join('') + '</div>' +
      (winners.length === 1 && wd ? '<div class="smdeck">' + esc(wd.Name) + '</div>' : '') +
      (elo && winners.length === 1 && elo[w0] ? '<div class="smelo">' + sgn(elo[w0]) + ' Elo</div>' : '') + '</div></div>';
    /* Eckdaten */
    h += '<div class="smstats">' +
      '<div><b>' + esc(fdate(st.date)) + '</b><span>Datum</span></div>' +
      '<div><b>' + (rd ? esc(rd) : '–') + '</b><span>Runden</span></div>' +
      '<div><b>' + (st.dur > 0 ? App.gdur(st.dur) : '–') + '</b><span>Dauer</span></div>' +
      '<div><b>' + (st.first ? esc(st.first) : '–') + '</b><span>Begonnen</span></div></div>';
    /* Platzierungen */
    h += '<div class="smlist">' + st.rank.map(function(nm){
      var si = idx(st, nm), d = App.deck(st.seats[si].d), p = pl[nm], x = hl && hl.per[nm], e = elo && typeof elo[nm] === 'number' ? Math.round(elo[nm]) : null;
      return '<div class="smrow p' + Math.min(p, 4) + '" style="--pc:' + App.pcolor(nm) + '"><div class="smpl">' + p + '</div>' + App.avatar(nm, 'sm') +
        '<div class="smnm"><b>' + esc(nm) + '</b><span>' + esc(d ? d.Name : '') + '</span>' +
        '<small>Sitz ' + (si + 1) + (x && x.n ? ' · Ø Zug ' + App.dur(x.s / x.n) : '') + '</small></div>' +
        (e !== null && e !== undefined ? '<div class="smd ' + (e > 0 ? 'up' : e < 0 ? 'dn' : '') + '">' + sgn(e) + '<small>Elo</small></div>' : '') + '</div>';
    }).join('') + '</div>';
    /* Höhepunkte */
    if(hl && hl.cards.length) h += '<div class="smsec">Höhepunkte</div><div class="smhl">' + hl.cards.join('') + '</div>';
    if(String(st.notes || '').trim()) h += '<div class="smnote">' + App.ic('notes') + ' ' + esc(st.notes) + '</div>';
    h += '<div class="smbtn"><button type="button" class="btn esave" data-es="save">' + (o.edit ? 'Änderungen speichern' : App.ic('save','cur') + ' Spiel speichern') + '</button>' +
      '<button type="button" class="btn sec" data-es="edit">' + App.ic('pencil','cur') + ' Noch etwas ändern</button>' +
      (App.shareGame ? '<button type="button" class="btn sec" data-es="share">' + App.ic('share','cur') + ' Als Bild teilen</button>' : '') + '</div></div>';
    App.sheet.open(h, {key:'esum', guard:function(){ unsavedAsk(); return false; }});
  }
  /* Rückfrage beim Schliessen der Zusammenfassung ohne Speichern */
  function unsavedAsk(){
    var c = CUR; if(!c) return;
    var ed = c.o && c.o.edit;
    App.sheet.open('<div class="smask"><div class="smaski">' + App.ic('warn') + '</div><h2>' + (ed ? 'Änderungen nicht gespeichert' : 'Spiel nicht gespeichert') + '</h2>' +
      '<p class="mut">' + (ed ? 'Die Änderungen an diesem Spiel sind noch nicht gespeichert.' : 'Das Spiel ist noch nicht gespeichert und erscheint so nicht in der Rangliste und Historie.') +
      ' Möchtest du wirklich schliessen, ohne zu speichern?</p>' +
      '<div class="smbtn"><button type="button" class="btn esave" data-es="save">' + App.ic('save','cur') + ' Jetzt speichern</button>' +
      '<button type="button" class="btn sec" data-es="back">‹ Zurück zur Zusammenfassung</button>' +
      '<button type="button" class="btn sec smno" data-es="nosave">Ohne Speichern schliessen</button></div></div>',
      {key:'esumq', guard:function(){ reopen(); return false; }});
  }
  function reopen(){ if(CUR) submit(CUR.st, CUR.o, CUR.rr); }
  function sgn(v){ v = Math.round(v); return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v); }
  /* Elo-Änderung vorab: Statistik mit diesem Spiel zusätzlich rechnen */
  /* Kopie der Daten mit diesem Spiel zusätzlich (Elo-Vorschau, Bild zum Teilen vor dem Speichern) */
  function virtualD(st, pl, n1){
      var gid = st.id || '__preview', D = {}, pd = App.store.json('ct_pend2', null);
      if(pd && Date.now() - pd.ts > 86400000) pd = null;
      Object.keys(App.D).forEach(function(k){ D[k] = App.D[k]; });
      D.games = App.D.games.filter(function(g){ return g.GameID !== gid; }).concat([{GameID:gid, Date:st.date, Players:String(st.seats.length), Rounds:String(st.rounds || ''), Notes:'', CreatedAt:new Date().toISOString(),
        Duration:st.dur > 0 ? Math.round(st.dur) : 0, First:st.first && idx(st, st.first) >= 0 ? idx(st, st.first) + 1 : 0}]);
      D.participants = App.D.participants.filter(function(p){ return p.GameID !== gid; }).concat(st.seats.map(function(s, i){
        var p = pl[s.p];
        return {GameID:gid, Player:s.p, DeckID:s.d, Seat:String(i + 1), Result:p === 1 ? (n1 > 1 ? 'draw' : 'win') : 'loss', Place:String(p)};
      }));
      if(pd && !st.id){
        D.turns = (App.D.turns || []).concat((pd.t || []).map(function(x){ return [gid, x.p, x.s, x.r]; }));
        D.damage = (App.D.damage || []).concat((pd.d || []).map(function(x){ return [gid, x.f, x.t, x.k, x.n]; }));
      }
      return {D:D, gid:gid};
  }
  function eloPreview(st, pl, n1){
    try {
      if(!App.computeStats || !App.D) return null;
      var V = virtualD(st, pl, n1), gid = V.gid, D = V.D;
      var S = App.computeStats(D), out = {};
      st.seats.forEach(function(s){
        var P = S.P[s.p], hh = P && P.hist ? P.hist.filter(function(x){ return x.gid === gid; })[0] : null;
        out[s.p] = hh && typeof hh.d === 'number' ? hh.d : null;
      });
      return out;
    } catch(e){ return null; }
  }
  /* Höhepunkte aus den Lebenszähler-Daten (Zugzeiten, Schaden), falls vorhanden */
  function highlights(st){
    var pd = App.store.json('ct_pend2', null), per = {}, lines = [], cards = [];
    function card(ic, label, val, sub){ cards.push('<div class="smc"><span class="smci">' + ic + '</span><span class="smcl">' + label + '</span><b>' + val + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'); }
    if(!pd || Date.now() - pd.ts > 86400000) return {per:per, lines:lines, cards:cards};
    var long = null, dealt = {}, kills = [], ctr = {}, salt = {}, revs = [], poi = {}, ll = {}, cmdd = {};
    (pd.t || []).forEach(function(x){
      var q = per[x.p] = per[x.p] || {n:0, s:0}; q.n++; q.s += x.s;
      if(!long || x.s > long.s) long = x;
    });
    (pd.d || []).forEach(function(x){
      if(x.k === 'kill') kills.push(x);
      else if(x.k === 'poi') poi[x.f] = (poi[x.f] || 0) + x.n;
      else if(x.k === 'll') ll[x.f] = (ll[x.f] || 0) + x.n;
      else if(x.k === 'dmg' || x.k === 'cmd'){ dealt[x.f] = (dealt[x.f] || 0) + x.n; if(x.k === 'cmd') cmdd[x.f] = (cmdd[x.f] || 0) + x.n; }   /* Interaktionen (ctr/grl/rev) sind kein Schaden */
      else if(x.k === 'ctr') ctr[x.f] = (ctr[x.f] || 0) + x.n;
      else if(x.k === 'grl') salt[x.t] = (salt[x.t] || 0) + x.n;
      else if(x.k === 'rev') revs.push(x);
    });
    var top = Object.keys(dealt).sort(function(a, b){ return dealt[b] - dealt[a]; })[0];
    if(long) lines.push('<div>' + App.ic('snail') + ' Längster Zug: <b>' + esc(long.p) + '</b> mit ' + App.dur(long.s) + ' (Runde ' + long.r + ')</div>');
    if(top) lines.push('<div>' + App.ic('burst') + ' Meister Schaden: <b>' + esc(top) + '</b> (' + dealt[top] + ')</div>');
    kills.forEach(function(k){ lines.push('<div>' + App.ic('skull') + ' <b>' + esc(k.f) + '</b> hat ' + esc(k.t) + ' rausgenommen</div>'); });
    if(top) card(App.ic('burst'), 'Meister Schaden', esc(Object.keys(dealt).filter(function(k){ return dealt[k] === dealt[top]; }).join(' & ')), dealt[top] + ' Schaden');
    if(long) card(App.ic('snail'), 'Längster Zug', esc(long.p), App.dur(long.s) + ' · Runde ' + long.r);
    var fast = null;
    Object.keys(per).forEach(function(n){ var q = per[n]; if(q.n && (!fast || q.s / q.n < fast.v)) fast = {n:n, v:q.s / q.n}; });
    if(fast && Object.keys(per).length > 1) card(App.ic('rocket'), 'Schnellster Spieler', esc(fast.n), 'Ø ' + App.dur(fast.v) + ' pro Zug');
    var kc = {};
    kills.forEach(function(k){ (kc[k.f] = kc[k.f] || []).push(k.t); });
    Object.keys(kc).forEach(function(n){ card(App.ic('skull'), kc[n].length > 1 ? 'Killer' : 'Kill', esc(n), 'hat ' + esc(kc[n].join(', ')) + ' rausgenommen'); });
    /* Bester Wert; bei Gleichstand alle Namen („Joel & Nino“) */
    function best(o){ var b = null; Object.keys(o).forEach(function(k){ if(!b || o[k] > o[b]) b = k; }); return b; }
    function who(o, b){ return esc(Object.keys(o).filter(function(k){ return o[k] === o[b]; }).join(' & ')); }
    var bp = best(poi), bl = best(ll), bcm = best(cmdd);
    if(bcm) card(App.ic('swords'), 'Meister Commander-Schaden', who(cmdd, bcm), cmdd[bcm] + ' Commander-Schaden');
    if(bp) card(App.ic('flask'), 'Meiste Gift-Marken', who(poi, bp), poi[bp] + ' verteilt');
    if(bl) card(App.ic('drop'), 'Lifelink', who(ll, bl), '+' + ll[bl] + ' Leben');
    var bc = best(ctr), bs = best(salt);
    if(bc) card(App.ic('nein'), 'Meiste NEIN!', who(ctr, bc), ctr[bc] + '× gecountert');
    if(bs) card(App.ic('salt'), 'Am salzigsten', who(salt, bs), salt[bs] + '× Salz');
    revs.forEach(function(r){ card(App.ic('swords','ky'), 'Rache ist süss', esc(r.f), 'hat sich an ' + esc(r.t) + ' gerächt'); });
    return {per:per, lines:lines, cards:cards};
  }
  function doSave(){
    var c = CUR, st = c.st, o = c.o, pl = places(st), n1 = 0;
    Object.keys(pl).forEach(function(k){ if(pl[k] === 1) n1++; });
    if(!st.id) st.id = u.newId();   /* bleibt gleich, damit doppeltes Speichern erkannt wird */
    var g = {id:st.id, date:st.date, rounds:String(st.rounds || '').trim(), notes:String(st.notes || '').trim(), duration:st.dur > 0 ? Math.round(st.dur) : 0,
      first:st.first && idx(st, st.first) >= 0 ? idx(st, st.first) + 1 : 0,
      players:st.seats.map(function(s, i){
        var p = pl[s.p];
        return {player:s.p, deckId:s.d, seat:i + 1, place:p, result:p === 1 ? (n1 > 1 ? 'draw' : 'win') : 'loss'};
      })};
    App.sheet.close(true);
    App.save('saveGameV2', [App.PIN || '', g, !!o.edit], 'Speichere Spiel …').then(function(d){
      if(!d) return;
      App.toast(o.edit ? 'Spiel geändert ✓' : 'Spiel gespeichert ✓');
      App.emit('gameSaved', g, !!o.edit);
      if(o.edit){ App.modal.close(); return; }
      resetState(st); persist(st);
      App.refreshTab('new');
      App.show('hist'); window.scrollTo(0, 0);
    });
  }

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#sheetbox [data-es]');
    if(!b || !CUR) return;
    var k = b.getAttribute('data-es');
    if(k === 'pick'){
      var s = CUR.st.seats[idx(CUR.st, CUR.n)];
      if(s) s.d = b.getAttribute('data-id');
      App.sheet.close(); CUR.rr();
    }
    else if(k === 'new') newDeckSheet();
    else if(k === 'create') createDeck();
    else if(k === 'again') drawSeats(CUR.st, CUR.kind, CUR.rr);
    else if(k === 'save') doSave();
    else if(k === 'edit' || k === 'nosave'){
      App.sheet.close(true);
      if(k === 'nosave') App.toast(CUR.o && CUR.o.edit ? 'Nicht gespeichert.' : 'Nicht gespeichert. Die Angaben bleiben im Tab „Spielen“, du kannst später noch speichern.');
    }
    else if(k === 'back') reopen();
    else if(k === 'share' && App.shareGame){
      /* Bild aus den Angaben der Zusammenfassung (noch nicht gespeichert); Schliessen führt zurück zur Zusammenfassung */
      var pl = places(CUR.st), n1 = 0;
      Object.keys(pl).forEach(function(x){ if(pl[x] === 1) n1++; });
      var V = virtualD(CUR.st, pl, n1);
      App.shareGame(V.gid, V.D, function(){ setTimeout(reopen, 150); });
    }
  });

  /* ---------- Spiel bearbeiten (Admin) ---------- */
  App.editGame = function(id){
    var g = App.D.games.filter(function(x){ return x.GameID === id; })[0]; if(!g) return;
    var ps = App.D.participants.filter(function(p){ return p.GameID === id; }).sort(function(a, b){ return a.Seat - b.Seat; });
    var gp = App.gamePlaces(ps);
    var order = ps.map(function(p, i){ return {p:p.Player, pl:gp.places[i]}; }).sort(function(a, b){ return a.pl - b.pl; });
    var st = {id:id, edit:true, mode:'post', dur:+g.Duration || 0, tried:false, first:(+g.First && ps[+g.First - 1]) ? ps[+g.First - 1].Player : '', date:String(g.Date || '').slice(0, 10), rounds:String(g.Rounds || ''), notes:String(g.Notes || ''),
      seats:ps.map(function(p){ return {p:p.Player, d:p.DeckID}; }), rank:order.map(function(x){ return x.p; }), tie:{}};
    order.forEach(function(x, i){ if(i && x.pl === order[i - 1].pl) st.tie[x.p] = true; });
    var box = App.modal.open('<div id="egbox"></div>');
    mount($('#egbox', box), st, {edit:true});
  };

  /* ---------- Tab ---------- */
  App.entry = {state:function(){ return NF; }, places:places, home:function(){ return view(NF) === 'home'; }};
  App.tab('new', {
    render:function(sec){
      mount(sec, NF, {});
      if(restored){ restored = false; App.toast('Nicht gespeicherte Eingaben wiederhergestellt ✓'); }
    },
    keep:function(){
      var a = document.activeElement;
      return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $('#t-new').contains(a));
    }
  });
})();
