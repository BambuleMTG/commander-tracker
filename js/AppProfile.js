(function(){
  var u = App.u, CURN = '';

  /* ---------- Daten eines Spielers sammeln ---------- */
  function collect(n){
    var S = App.S, v = S.P[n] || App.mk(), decks = {}, cols = {}, colN = 0, games = [], streak = 0, best = 0, seats = {};
    S.games.forEach(function(g, gi){
      var ps = (S.byGame[g.GameID] || []).slice().sort(function(a, b){ return a.Seat - b.Seat; });
      var i = -1; ps.forEach(function(p, k){ if(p.Player === n) i = k; });
      if(i < 0 || ps.length < 2) return;
      var me = ps[i], pl = App.gamePlaces(ps).places[i], d = App.deck(me.DeckID), win = me.Result === 'win';
      var x = decks[me.DeckID] = decks[me.DeckID] || {id:me.DeckID, n:0, w:0};
      x.n++; if(win) x.w++;
      App.colorKey(d && d.Colors).split('').forEach(function(c){ if(c){ cols[c] = (cols[c] || 0) + 1; } });
      if(d && App.colorKey(d.Colors)) colN++;
      var se = seats[me.Seat] = seats[me.Seat] || {n:0, w:0}; se.n++; if(win) se.w++;
      streak = win ? streak + 1 : 0; best = Math.max(best, streak);
      games.push({g:g, pl:pl, d:d, win:win, draw:me.Result === 'draw', n:ps.length});
    });
    var dl = Object.keys(decks).map(function(k){ return decks[k]; }).filter(function(x){ return App.deck(x.id); });
    var fav = dl.slice().sort(function(a, b){ return b.n - a.n || b.w - a.w; })[0];
    var top = dl.filter(function(x){ return x.n >= 2; }).sort(function(a, b){ return b.w / b.n - a.w / a.n || b.n - a.n; })[0];
    var td = null, dm = null;
    try { td = App.turnData().per[n]; } catch(e){}
    try { dm = App.dmgStats(); } catch(e){}
    var played = Object.keys(S.P).filter(function(k){ return S.P[k].games > 0; }).sort(function(a, b){ return S.P[b].elo - S.P[a].elo; });
    var ranked = played.filter(function(k){ return S.P[k].games >= App.C.RANK_MIN; });
    if(!ranked.length) ranked = played;   /* wie in der Rangliste: ohne genug Spiele werden alle gewertet */
    var durs = games.map(function(x){ return App.gameDur(x.g.GameID); }).filter(function(s){ return s > 0; });
    return {v:v, decks:dl, fav:fav, top:top, cols:cols, colN:colN, games:games, best:best, cur:streak, seats:seats, td:td,
      nem:dm && dm.nem[n], vic:dm && dm.vic[n], dmg:dm && dm.P[n], rank:ranked.indexOf(n),
      dur:durs.length ? durs.reduce(function(a, b){ return a + b; }, 0) / durs.length : 0,
      own:App.D.decks.filter(function(d){ return d.Owner === n; }).length};
  }

  function deckRow(x, label){
    var d = App.deck(x.id);
    var img = d.Commander ? '<img alt="" loading="lazy" src="' + esc(App.artUrl(d.Commander)) + '" onerror="this.style.visibility=\'hidden\'">' : '<span class="ph"></span>';
    return '<div class="pfdeck">' + img + '<span class="t"><small>' + label + '</small><b>' + esc(d.Name) + '</b><small>' +
      x.n + (x.n === 1 ? ' Spiel · ' : ' Spiele · ') + x.w + (x.w === 1 ? ' Sieg · ' : ' Siege · ') + u.pct(x.w / x.n) + (d.Owner !== CURN ? ' · von ' + esc(d.Owner) : '') + '</small></span></div>';
  }

  /* ---------- Profil-Ansicht ---------- */
  App.profile = function(n){
    if(!App.S || !App.playerExists(n)) return;
    CURN = n;
    var x = collect(n), v = x.v, h = '';
    h += '<div class="pfhd"><button type="button" class="pfavbtn" data-avpick="' + esc(n) + '" aria-label="Bild ändern">' + App.avatar(n) + '<span class="cam">' + App.ic('camera') + '</span></button>' +
      '<div class="pfn"><h2>' + esc(n) + '</h2><div class="mut">' + (x.rank >= 0 ? (x.rank < 3 ? App.medal(x.rank + 1) + ' ' : '') + (x.rank + 1) + '. Platz in der Rangliste' : x.v && x.v.games ? 'Neu dabei · in der Rangliste ab ' + App.C.RANK_MIN + ' Spielen' : 'Noch keine Spiele') +
      '</div></div><div class="pfelo"><b>' + (v.games ? Math.round(v.elo) : '–') + '</b><span>Elo</span></div></div>';
    if(App.packs) h += '<button type="button" class="pflink" data-pk="show" data-n="' + esc(n) + '">' + App.ic('sparkles', 'cur') + '<span>Sammlung</span><b>' + App.wallet(n).num + ' von ' + App.items().length + '</b></button>';
    if(!v.games) return App.sheet.open(h + '<div class="empty">' + esc(n) + ' hat noch keine Spiele.</div>', {key:'prof'});

    h += '<div class="pfgrid">' +
      '<div><b>' + v.games + '</b><span>Spiele</span></div>' +
      '<div><b>' + v.wins + '</b><span>Siege</span></div>' +
      '<div><b>' + u.pct(v.wins / v.games) + '</b><span>Siegquote</span></div>' +
      '<div><b>' + App.score(v) + '</b><span>Platz-Score</span></div>' +
      '<div><b>' + x.best + '</b><span>Längste Siegesserie</span></div>' +
      '<div><b>' + x.own + '</b><span>Eigene Decks</span></div></div>';
    h += '<div class="pfform"><span class="mut">Form</span> ' + App.form(v.form) + '</div>';

    if(x.fav) h += deckRow(x.fav, App.ic('heart') + ' Lieblingsdeck');
    if(x.top && (!x.fav || x.top.id !== x.fav.id)) h += deckRow(x.top, App.ic('trophy') + ' Erfolgreichstes Deck');

    var ck = Object.keys(x.cols).sort(function(a, b){ return x.cols[b] - x.cols[a]; });
    if(ck.length){
      var NM = {W:'Weiss', U:'Blau', B:'Schwarz', R:'Rot', G:'Grün'};
      h += '<div class="pfsec">' + App.ic('palette') + ' Lieblingsfarben</div><div class="pfcols">' + ck.map(function(c){
        var p = x.colN ? x.cols[c] / x.colN : 0;
        return '<div class="pfc"><span class="dot ' + c + '"></span><span class="l">' + NM[c] + '</span>' + App.bar(p) + '<span class="mut">' + u.pct(p) + '</span></div>';
      }).join('') + '</div><div class="hint" style="margin:4px 0 0">Anteil der Spiele, in denen die Farbe im Deck war.</div>';
    }

    var facts = [];
    if(x.td && x.td.n) facts.push([App.ic('clock'), 'Ø Zugzeit', App.dur(x.td.sum / x.td.n) + ' <span class="mut">(' + x.td.n + ' Züge)</span>']);
    if(x.dur) facts.push([App.ic('hourglass'), 'Ø Spieldauer', App.gdur(x.dur)]);
    if(v.winRN) facts.push([App.ic('target'), 'Ø Siegrunde', (v.winRSum / v.winRN).toFixed(1)]);
    var bs = Object.keys(x.seats).filter(function(s){ return x.seats[s].n >= 2; }).sort(function(a, b){ return x.seats[b].w / x.seats[b].n - x.seats[a].w / x.seats[a].n; })[0];
    if(bs) facts.push([App.ic('seat'), 'Bester Sitzplatz', 'Sitz ' + bs + ' <span class="mut">(' + u.pct(x.seats[bs].w / x.seats[bs].n) + ' Siege)</span>']);
    if(x.nem) facts.push([App.ic('nemesis'), 'Erzfeind', esc(x.nem.p)]);
    if(x.vic) facts.push([App.ic('grave'), 'Lieblingsopfer', esc(x.vic.p)]);
    if(x.dmg && x.dmg.games) facts.push([App.ic('burst'), 'Ø Schaden ausgeteilt', Math.round(x.dmg.dealt / x.dmg.games) + ' <span class="mut">· ' + App.ic('skull') + ' ' + x.dmg.kills + ' rausgenommen</span>']);
    if(facts.length) h += '<div class="pfsec">' + App.ic('bars') + ' Weitere Werte</div>' + facts.map(function(f){
      return '<div class="pffact"><span>' + f[0] + '</span><span class="l">' + f[1] + '</span><b>' + f[2] + '</b></div>';
    }).join('');

    if(x.decks.length > 1){
      h += '<div class="pfsec">' + App.ic('cards') + ' Gespielte Decks</div><table class="pftab"><tr><th>Deck</th><th class="n">Spiele</th><th class="n">Siege</th></tr>' +
        x.decks.sort(function(a, b){ return b.n - a.n; }).map(function(d){
          var dk = App.deck(d.id);
          return '<tr><td>' + esc(dk.Name) + ' ' + App.dots(dk.Colors) + '</td><td class="n">' + d.n + '</td><td class="n">' + d.w + '</td></tr>';
        }).join('') + '</table>';
    }

    h += '<div class="pfsec">' + App.ic('history') + ' Letzte Spiele</div>' + x.games.slice(-5).reverse().map(function(r){
      return '<div class="pfgame"><span class="pl">' + App.place(r.pl) + '</span><span class="t"><b>' + esc(r.d ? r.d.Name : '(gelöschtes Deck)') +
        '</b><small>' + esc(u.shortDate(r.g.Date)) + ' · ' + r.n + ' Spieler' + (r.g.Rounds ? ' · ' + esc(r.g.Rounds) + ' Runden' : '') + '</small></span></div>';
    }).join('');
    App.sheet.open(h, {key:'prof'});
  };

  /* Überall, wo ein Element data-prof hat, öffnet ein Tippen das Profil */
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-prof]');
    if(!b) return;
    e.stopPropagation();
    App.profile(b.getAttribute('data-prof'));
  }, true);

  /* Karte im Tab "Spieler": Profile zum Antippen */
  App.pcard(5, function(){
    var S = App.S, names = App.D.players.map(function(p){ return p.Name; })
      .sort(function(a, b){ return ((S.P[b] || {}).elo || 0) - ((S.P[a] || {}).elo || 0) || a.localeCompare(b); });
    return '<div class="card"><h2>Spielerprofile</h2><div class="pfchips">' + names.map(function(n){
      var v = S.P[n];
      return '<button type="button" class="pfchip" data-prof="' + esc(n) + '">' + App.avatar(n, 'sm') + '<span><b>' + esc(n) + '</b><small>' + (v && v.games ? Math.round(v.elo) + ' Elo · ' + Math.round(100 * v.wins / v.games) + '%' : 'keine Spiele') +
        '</small></span></button>';
    }).join('') + '</div></div>';
  });
})();
