(function(){
  var u = App.u, KEY = 'ct_nf2', MED = ['🥇','🥈','🥉'], CUR = null;

  /* ---------- Zustand ---------- */
  function blank(){ return {date:u.today(), seats:[], rank:[], tie:{}, rounds:'', notes:'', tried:false}; }
  function empty(s){ return !s.seats.length && !String(s.notes || '').trim() && !String(s.rounds || '').trim(); }
  var NF = (function(){
    var o = App.store.json(KEY, null);
    return (o && o.nf && Array.isArray(o.nf.seats) && Date.now() - o.ts < 43200000) ? o.nf : null;
  })();
  var restored = !!(NF && !empty(NF));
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
  function html(st, o){
    var E = st.tried ? problems(st) : {}, pl = places(st), n = st.seats.length;
    var names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    var h = o.edit
      ? '<div class="ehead"><h2>Spiel bearbeiten</h2><button type="button" class="shx" data-e="cancel" aria-label="Abbrechen">✕</button></div>'
      : '<div class="card"><div class="etools">' +
        '<button type="button" class="btn sec" data-e="start"' + (n < 2 ? ' disabled' : '') + '>🎲 Startspieler</button>' +
        '<button type="button" class="btn sec" data-e="shuf"' + (n < 2 ? ' disabled' : '') + '>🔀 Sitzplätze mischen</button>' +
        '<button type="button" class="btn" data-e="life">❤️ Lebenszähler</button>' +
(App.entryTools || []).map(function(f){ return f() || ''; }).join('') + '</div></div>';

    h += '<div class="card"><div class="estep">1 · Wer sitzt am Tisch?</div><div class="hint">In Sitzreihenfolge antippen. Sitz 1 beginnt.</div><div class="pchips">' +
      names.map(function(nm){
        var i = idx(st, nm);
        return '<button type="button" class="pc' + (i >= 0 ? ' on' : '') + '" data-e="tp" data-n="' + esc(nm) + '">' +
          (i >= 0 ? '<i>' + (i + 1) + '</i>' : '') + esc(nm) + '</button>';
      }).join('') + '</div>' + (E.seats ? '<div class="errtxt">' + esc(E.seats) + '</div>' : '') + '</div>';

    if(n){
      h += '<div class="card"><div class="estep">2 · Sitzplätze & Decks</div>' + st.seats.map(function(s, i){
        return '<div class="seat"><span class="sn">' + (i + 1) + '</span><span class="sp"><span class="pdot" style="background:' + App.pcolor(s.p) + '"></span>' +
          esc(s.p) + '</span>' + deckBtn(s, E) +
          '<button type="button" class="mv" data-e="up" data-i="' + i + '"' + (i ? '' : ' disabled') + ' aria-label="nach oben">↑</button>' +
          '<button type="button" class="mv" data-e="down" data-i="' + i + '"' + (i < n - 1 ? '' : ' disabled') + ' aria-label="nach unten">↓</button></div>';
      }).join('') + (E.decks ? '<div class="errtxt">' + esc(E.decks) + '</div>' : '') + '</div>';
    }

    if(n >= 2){
      var open = st.seats.filter(function(s){ return st.rank.indexOf(s.p) < 0; });
      h += '<div class="card"><div class="estep">3 · Platzierung</div><div class="hint">' +
        (st.rank.length ? (open.length ? 'Weiter: Wer wurde ' + (st.rank.length + 1) + '.?' : 'Alle Plätze gesetzt.') : 'Tippe zuerst den Sieger an, dann den Zweiten usw.') + '</div>' +
        (open.length ? '<div class="pchips" style="margin-bottom:10px">' + open.map(function(s){
          return '<button type="button" class="pc" data-e="rk" data-n="' + esc(s.p) + '">' + esc(s.p) + '</button>';
        }).join('') + '</div>' : '') +
        st.rank.map(function(nm, i){
          var p = pl[nm];
          return '<div class="rkrow"><span class="pl">' + (MED[p - 1] || p + '.') + '</span><span class="rn"><span class="pdot" style="background:' +
            App.pcolor(nm) + '"></span>' + esc(nm) + '</span>' +
            (i ? '<button type="button" class="tieb' + (st.tie[nm] ? ' on' : '') + '" data-e="tie" data-n="' + esc(nm) + '">= gleichauf</button>' : '') +
            '<button type="button" class="mv" data-e="unrk" data-n="' + esc(nm) + '" aria-label="entfernen">✕</button></div>';
        }).join('') + (E.rank ? '<div class="errtxt">' + esc(E.rank) + '</div>' : '') + '</div>';
    }

    h += '<div class="card"><div class="estep">4 · Details</div><div class="egrid">' +
      '<label>Datum<input type="date" data-f="date" value="' + esc(st.date) + '"></label>' +
      '<label>Runden (optional)<input type="number" inputmode="numeric" min="1" max="99" data-f="rounds" value="' + esc(st.rounds) + '"></label></div>' +
      '<label style="display:block;margin-top:12px">Notizen (optional)<textarea rows="2" data-f="notes" maxlength="500">' + esc(st.notes) + '</textarea></label>' +
      (E.date ? '<div class="errtxt">' + esc(E.date) + '</div>' : '') + (E.rounds ? '<div class="errtxt">' + esc(E.rounds) + '</div>' : '') + '</div>';
    h += '<button type="button" class="btn esave" data-e="submit">Weiter zur Zusammenfassung</button>';
    if(!o.edit && !empty(st)) h += '<div style="text-align:center;margin-top:10px"><button type="button" class="lnk" data-e="reset">Formular leeren</button></div>';
    return h;
  }

  /* ---------- Formular einbinden (Tab oder Bearbeiten-Dialog) ---------- */
  function mount(box, st, o){
    function rr(){
      clean(st);
      var y = window.scrollY;
      box.innerHTML = html(st, o);
      if(!o.edit) window.scrollTo(0, y);
      $$('[data-f]', box).forEach(function(inp){
        inp.addEventListener('input', function(){ st[inp.getAttribute('data-f')] = inp.value; persist(st); });
      });
      persist(st);
    }
    box.onclick = function(e){
      var b = e.target.closest && e.target.closest('[data-e]');
      if(!b || b.disabled) return;
      var k = b.getAttribute('data-e'), n = b.getAttribute('data-n'), i = +b.getAttribute('data-i'), a = st.seats, t;
      if(k === 'tp'){
        var j = idx(st, n);
        if(j >= 0){ a.splice(j, 1); st.rank = st.rank.filter(function(x){ return x !== n; }); delete st.tie[n]; }
        else a.push({p:n, d:defDeck(n)});
        rr();
      }
      else if(k === 'up' && i > 0){ t = a[i]; a[i] = a[i - 1]; a[i - 1] = t; rr(); }
      else if(k === 'down' && i < a.length - 1){ t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; rr(); }
      else if(k === 'deck'){ CUR = {st:st, n:n, rr:rr}; deckSheet(); }
      else if(k === 'rk'){
        if(st.rank.indexOf(n) < 0) st.rank.push(n);
        var rest = a.filter(function(s){ return st.rank.indexOf(s.p) < 0; });
        if(rest.length === 1) st.rank.push(rest[0].p);
        rr();
      }
      else if(k === 'unrk'){ st.rank = st.rank.filter(function(x){ return x !== n; }); delete st.tie[n]; rr(); }
      else if(k === 'tie'){ if(st.tie[n]) delete st.tie[n]; else st.tie[n] = true; rr(); }
      else if(k === 'start' || k === 'shuf') drawSeats(st, k, rr);
      else if(k === 'life'){
        if(typeof App.openLife === 'function') App.openLife(st, rr);
        else App.toast('Der Lebenszähler kommt in Etappe 6. Bis dahin über die bisherige App.');
      }
      else if(k === 'submit') submit(st, o, rr);
      else if(k === 'reset') App.confirm('Formular wirklich leeren?', function(){ resetState(st); rr(); }, 'Leeren');
      else if(k === 'cancel') App.modal.close();
    };
    rr();
    return rr;
  }

  /* ---------- Auslosen ---------- */
  function drawSeats(st, kind, rr){
    var a = st.seats;
    if(a.length < 2) return;
    if(kind === 'shuf'){
      for(var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    } else {
      var r = Math.floor(Math.random() * a.length);
      st.seats = a.slice(r).concat(a.slice(0, r));   /* Reihenfolge im Kreis bleibt */
    }
    rr();
    CUR = {st:st, rr:rr, kind:kind};
    App.sheet.open('<h2>' + (kind === 'shuf' ? '🔀 Neue Sitzplätze' : '🎲 Startspieler') + '</h2>' +
      '<div class="lres">▶ ' + esc(st.seats[0].p) + '</div><div class="hint" style="text-align:center">beginnt</div>' +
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
        (used[d.DeckID] ? ' · ⚠ schon bei ' + esc(used[d.DeckID]) : '') + '</small></span></button>';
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
      '<div class="form form-row">' + App.colorBoxes('encol') + '<b id="enprev" class="mut"></b></div>' +
      '<button type="button" class="btn" data-es="create" style="width:100%">Anlegen und wählen</button>' +
      '<div class="hint" style="margin-top:10px">Die Deckliste kannst du später im Tab „Decks“ hochladen.</div>', {key:'enew'});
    App.bindColorPreview(box, 'encol', $('#enprev', box));
    setTimeout(function(){ var i = $('#endn'); if(i) i.focus(); }, 60);
  }
  function createDeck(){
    var box = App.sheet.box(), name = $('#endn', box).value.trim();
    if(!name) return App.toast('Deckname ist Pflicht');
    var c = CUR, id = u.newId();
    var data = {id:id, owner:c.n, name:name, commander:$('#endc', box).value.trim(), colors:App.checkedColors(box, 'encol')};
    App.sheet.close();
    App.save('addDeck', [data]).then(function(d){
      if(!d) return;
      var s = c.st.seats[idx(c.st, c.n)]; if(s) s.d = id;
      c.rr();
      App.toast('Deck „' + name + '“ angelegt ✓');
    });
  }

  /* ---------- Zusammenfassung & Speichern ---------- */
  function submit(st, o, rr){
    st.tried = true;
    var E = problems(st);
    if(Object.keys(E).length){ rr(); App.toast(E.date || E.seats || E.decks || E.rank || E.rounds); return; }
    var pl = places(st), n1 = 0;
    Object.keys(pl).forEach(function(k){ if(pl[k] === 1) n1++; });
    CUR = {st:st, o:o, rr:rr};
    App.sheet.open('<h2>Zusammenfassung</h2><div class="hint">' + esc(fdate(st.date)) + ' · ' + st.seats.length + ' Spieler' +
      (String(st.rounds || '').trim() ? ' · ' + esc(st.rounds) + ' Runden' : '') + '</div>' +
      st.rank.map(function(nm){
        var si = idx(st, nm), d = App.deck(st.seats[si].d), p = pl[nm];
        return '<div class="sumrow"><b style="width:34px;font-size:18px">' + (MED[p - 1] || p + '.') + '</b><span style="flex:1">' + App.pname(nm) +
          '<div class="mut" style="font-size:12.5px">' + esc(d ? d.Name : '') + ' · Sitz ' + (si + 1) + '</div></span>' +
          (p === 1 && n1 > 1 ? '<span class="mut">Unentschieden</span>' : '') + '</div>';
      }).join('') +
      (String(st.notes || '').trim() ? '<div class="hint" style="margin-top:10px">📝 ' + esc(st.notes) + '</div>' : '') +
      '<button type="button" class="btn esave" data-es="save" style="margin-top:14px">' + (o.edit ? 'Änderungen speichern' : 'Jetzt speichern') + '</button>', {key:'esum'});
  }
  function doSave(){
    var c = CUR, st = c.st, o = c.o, pl = places(st), n1 = 0;
    Object.keys(pl).forEach(function(k){ if(pl[k] === 1) n1++; });
    if(!st.id) st.id = u.newId();   /* bleibt gleich, damit doppeltes Speichern erkannt wird */
    var g = {id:st.id, date:st.date, rounds:String(st.rounds || '').trim(), notes:String(st.notes || '').trim(),
      players:st.seats.map(function(s, i){
        var p = pl[s.p];
        return {player:s.p, deckId:s.d, seat:i + 1, place:p, result:p === 1 ? (n1 > 1 ? 'draw' : 'win') : 'loss'};
      })};
    App.sheet.close();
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
  });

  /* ---------- Spiel bearbeiten (Admin) ---------- */
  App.editGame = function(id){
    var g = App.D.games.filter(function(x){ return x.GameID === id; })[0]; if(!g) return;
    var ps = App.D.participants.filter(function(p){ return p.GameID === id; }).sort(function(a, b){ return a.Seat - b.Seat; });
    var gp = App.gamePlaces(ps);
    var order = ps.map(function(p, i){ return {p:p.Player, pl:gp.places[i]}; }).sort(function(a, b){ return a.pl - b.pl; });
    var st = {id:id, edit:true, tried:false, date:String(g.Date || '').slice(0, 10), rounds:String(g.Rounds || ''), notes:String(g.Notes || ''),
      seats:ps.map(function(p){ return {p:p.Player, d:p.DeckID}; }), rank:order.map(function(x){ return x.p; }), tie:{}};
    order.forEach(function(x, i){ if(i && x.pl === order[i - 1].pl) st.tie[x.p] = true; });
    var box = App.modal.open('<div id="egbox"></div>');
    mount($('#egbox', box), st, {edit:true});
  };

  /* ---------- Tab ---------- */
  App.entry = {state:function(){ return NF; }, places:places};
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
