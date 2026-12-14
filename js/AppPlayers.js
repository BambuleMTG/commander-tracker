(function(){
  var u = App.u, C = App.C, placeSize = 4, seatSize = 4;

   
  var CARDS = [];
  /* Unterbereiche: p = Spieler, v = Vergleich, m = Meta, r = Rekorde (bestehende Karten nach Reihenfolge zugeordnet) */
  var GROUPS = [['p', 'Spieler'], ['v', 'Vergleich'], ['m', 'Meta'], ['r', 'Rekorde']], GRP = 'p';
  var OLD = {5:'p', 10:'p', 40:'p', 60:'p', 30:'v', 20:'m', 50:'m', 70:'m'};
  App.pcard = function(order, html, bind, grp){ CARDS.push({o:order, html:html, bind:bind, g:grp || OLD[order] || 'p'}); App.refreshTab('players'); };
  function stnav(){
    var P = App.period;
    return '<div class="stnav"><div class="seg stseg">' + GROUPS.map(function(x){
        return '<button type="button" data-stg="' + x[0] + '"' + (x[0] === GRP ? ' class="on"' : '') + '>' + x[1] + '</button>';
      }).join('') + '</div>' +
      (P ? '<select id="stper" aria-label="Zeitraum">' + P.list.map(function(x){
        return '<option value="' + x[0] + '"' + (x[0] === P.cur() ? ' selected' : '') + '>' + x[1] + '</option>';
      }).join('') + '</select>' : '') + '</div>' +
      (P && P.cur() !== 'all' ? '<div class="stinfo">' + App.ic('hourglass') + ' ' + esc(P.label()) + ' · ' + App.S.games.length + ' Spiele · Elo und Werte nur aus diesem Zeitraum</div>' : '');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#t-players [data-stg]');
    if(b){ GRP = b.getAttribute('data-stg'); App.refreshTab('players'); window.scrollTo(0, 0); }
  });

  function sizes(){
    var a = [];
    App.S.games.forEach(function(g){ var s = +g.Players; if(a.indexOf(s) < 0) a.push(s); });
    return a.sort(function(x, y){ return x - y; });
  }
  function sel(id, list, cur){
    return '<label>Spielgrösse <select id="' + id + '" style="margin-left:6px">' +
      list.map(function(s){ return '<option' + (s == cur ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>';
  }

   
  App.pcard(10, function(){
    var S = App.S, D = App.D;
    var names = D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    return '<div class="card"><h2>Alle Spieler (' + names.length + ')</h2><table><tr><th>Spieler</th><th class="n">Decks</th>' +
      '<th class="n">Spiele</th><th class="n">Siege</th><th class="n">Siegquote</th><th class="n">Platz-Score</th><th class="n">Elo</th></tr>' +
      (names.map(function(n){
        var v = S.P[n] || App.mk(), dc = D.decks.filter(function(d){ return d.Owner === n; }).length;
        return '<tr><td><span class="plink" data-prof="' + esc(n) + '">' + App.pname(n) + '</span></td><td class="n">' + dc + '</td><td class="n">' + v.games + '</td><td class="n">' + v.wins + '</td>' +
          '<td class="n">' + (v.games ? u.pct(v.wins / v.games) : '–') + '</td><td class="n">' + App.score(v) + '</td>' +
          '<td class="n">' + (v.games ? '<b>' + Math.round(v.elo) + '</b>' : '–') + '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="empty">Noch keine Spieler angelegt.</td></tr>') + '</table></div>';
  });

   
  App.pcard(20, function(){
    var td = App.turnData();
    if(!td.n) return '<div class="card"><h2>' + App.ic('clock') + ' Zugzeiten</h2><div class="empty">Noch keine Zugzeiten. Sie werden erfasst, wenn ihr mit dem ' +
      'Lebenszähler spielt und das Ergebnis über „Übernehmen“ speichert.</div></div>';
    var names = Object.keys(td.per).sort(function(a, b){ return td.per[a].sum / td.per[a].n - td.per[b].sum / td.per[b].n; });
    var h = '<div class="card"><h2>' + App.ic('clock') + ' Zugzeiten pro Spieler</h2>' +
      (td.rec ? '<div class="hint">' + App.ic('snail') + ' Längster Zug aller Zeiten: <b>' + esc(td.rec.p) + '</b> mit <b>' + App.dur(td.rec.s) +
        '</b> (Runde ' + td.rec.r + ', ' + esc(u.shortDate(td.rec.g.Date)) + ')</div>' : '') +
      '<table><tr><th>Spieler</th><th class="n">Züge</th><th class="n">Ø</th><th class="n">Median</th><th class="n">Längster</th></tr>' +
      names.map(function(p){
        var x = td.per[p];
        return '<tr><td>' + App.pname(p) + '</td><td class="n">' + x.n + '</td><td class="n"><b>' + App.dur(x.sum / x.n) + '</b></td>' +
          '<td class="n">' + App.dur(App.median(x.arr)) + '</td><td class="n">' + App.dur(x.max) + '</td></tr>';
      }).join('') + '</table><div class="hint" style="margin:10px 0 0">' + td.n + ' Züge aus ' + td.games + ' Spielen. Züge über ' +
      Math.round(C.TURN_MAX / 60) + ' Minuten zählen nicht.</div></div>';

    var sz = Object.keys(td.bySize).map(Number).sort(function(a, b){ return a - b; });
    h += '<div class="card"><h2>' + App.ic('hourglass') + ' Spieldauer</h2>';
    if(td.longest){
      var w = App.D.participants.filter(function(p){ return p.GameID === td.longest.id && p.Result === 'win'; })[0];
      h += '<div class="hint">' + App.ic('mountain') + ' Längstes Spiel: <b>' + App.gdur(td.longest.s) + '</b> am ' + esc(u.shortDate(td.longest.g.Date)) +
        ' · ' + esc(td.longest.g.Players) + ' Spieler' + (w ? ' · Sieger: <b>' + esc(w.Player) + '</b>' : '') + '</div>';
    }
    h += sz.length ? '<table><tr><th>Spielgrösse</th><th class="n">Spiele</th><th class="n">Ø Dauer</th><th class="n">Ø pro Runde</th>' +
      '<th class="n">Kürzestes</th><th class="n">Längstes</th></tr>' + sz.map(function(s){
        var b = td.bySize[s];
        return '<tr><td>' + s + ' Spieler</td><td class="n">' + b.n + '</td><td class="n"><b>' + App.gdur(b.sum / b.n) + '</b></td>' +
          '<td class="n">' + (b.rn ? App.dur(b.rs / b.rn) : '–') + '</td><td class="n">' + App.gdur(b.min) + '</td><td class="n">' + App.gdur(b.max) + '</td></tr>';
      }).join('') + '</table>' : '<div class="empty">Noch keine auswertbaren Spiele.</div>';
    h += '<div class="hint" style="margin:10px 0 0">Dauer = gemessene Spielzeit im Lebenszähler (ohne Pausen); bei älteren Spielen die Summe der erfassten Züge.</div></div>';

    var ids = Object.keys(td.deck).sort(function(a, b){ return td.deck[b].sum / td.deck[b].n - td.deck[a].sum / td.deck[a].n; });
    h += '<div class="card"><h2>' + App.ic('cards') + ' Zugzeit pro Deck</h2><div class="hint">Welches Deck spielt sich am langsamsten?</div>' +
      '<table><tr><th>Deck</th><th class="n">Züge</th><th class="n">Ø</th><th class="n">Median</th><th class="n">Längster</th></tr>' +
      ids.map(function(id){
        var x = td.deck[id], d = App.deck(id), few = x.n < C.DECK_MIN, cn = App.colorName(d.Colors);
        return '<tr' + (few ? ' style="opacity:.5"' : '') + '><td><b>' + esc(d.Name) + '</b><div class="mut" style="font-size:12px">' +
          esc(d.Owner) + (cn ? ' · ' + esc(cn) : '') + '</div></td><td class="n">' + x.n + '</td><td class="n"><b>' + App.dur(x.sum / x.n) + '</b></td>' +
          '<td class="n">' + App.dur(App.median(x.arr)) + '</td><td class="n">' + App.dur(x.max) + '</td></tr>';
      }).join('') + '</table><div class="hint" style="margin:10px 0 0">Ausgegraut: weniger als ' + C.DECK_MIN + ' erfasste Züge.</div></div>';
    return h;
  });

   
  App.pcard(30, function(){
    var s = App.dmgStats(), h = '<div class="card"><h2>' + App.ic('nemesis') + ' Erzfeinde & Schaden</h2>';
    if(!s.games) return h + '<div class="empty">Noch keine Schadensdaten. Im Lebenszähler eine Linie von deiner Kachel zum Gegner ziehen, ' +
      'am Ende „Übernehmen“ und das Spiel speichern.</div></div>';
    if(s.rival) h += '<div class="hint">' + App.ic('flame') + ' Grösste Rivalität: <b>' + esc(s.rival.a) + '</b> ↔ <b>' + esc(s.rival.b) + '</b></div>';
    var names = Object.keys(s.P).sort(function(a, b){ return s.P[b].dealt / s.P[b].games - s.P[a].dealt / s.P[a].games; });
    return h + '<table><tr><th>Spieler</th><th class="n">Spiele</th><th class="n">Ø ausgeteilt</th><th class="n">Ø erhalten</th>' +
      '<th class="n">' + App.ic('skull') + ' Rausgenommen</th><th>' + App.ic('nemesis') + ' Erzfeind</th><th>' + App.ic('target') + ' Lieblingsopfer</th></tr>' +
      names.map(function(n){
        var x = s.P[n], nm = s.nem[n], vc = s.vic[n];
        return '<tr><td>' + App.pname(n) + '</td><td class="n">' + x.games + '</td><td class="n"><b>' + Math.round(x.dealt / x.games) + '</b></td>' +
          '<td class="n">' + Math.round(x.recv / x.games) + '</td><td class="n">' + x.kills + '</td>' +
          '<td>' + (nm ? esc(nm.p) : '<span class="mut">–</span>') + '</td><td>' + (vc ? esc(vc.p) : '<span class="mut">–</span>') + '</td></tr>';
      }).join('') + '</table><div class="hint" style="margin:10px 0 0">Erzfeind = wer dir pro gemeinsamem Spiel am meisten zusetzt: Schaden plus ' +
      C.NEM_KILL + ' Punkte pro Mal, dass er dich rausgenommen hat. Gift zählt ' + C.NEM_POI + '-fach. Erst ab ' + C.NEM_MIN +
      ' gemeinsamen Spielen mit Schadensdaten. ' + s.games + ' Spiele mit Schadensdaten.</div></div>';
  });

   
  App.pcard(40, function(){
    var sz = sizes();
    if(sz.length && sz.indexOf(placeSize) < 0) placeSize = sz[0];
    var head = ''; for(var i = 1; i <= placeSize; i++) head += '<th class="n">' + i + '.</th>';
    var rows = Object.keys(App.S.P).filter(function(k){ return App.S.P[k].places[placeSize]; }).map(function(n){
      var pc = App.S.P[n].places[placeSize], cnt = 0, sum = 0, cells = '';
      for(var k = 1; k <= placeSize; k++){ var c = pc[k] || 0; cnt += c; sum += c * k; cells += '<td class="n' + (c ? '' : ' mut') + '">' + c + '</td>'; }
      return {n:n, avg:sum / cnt, cnt:cnt, cells:cells};
    }).sort(function(a, b){ return a.avg - b.avg; });
    return '<div class="card"><div class="cardhead"><h2>Platzierungen</h2>' + sel('psz', sz, placeSize) + '</div>' +
      '<table><tr><th>Spieler</th><th class="n">Spiele</th>' + head + '<th class="n">Ø Platz</th></tr>' +
      (rows.map(function(r){ return '<tr><td>' + App.pname(r.n) + '</td><td class="n">' + r.cnt + '</td>' + r.cells +
        '<td class="n"><b>' + r.avg.toFixed(2) + '</b></td></tr>'; }).join('') ||
       '<tr><td colspan="' + (placeSize + 3) + '" class="empty">Noch keine Spiele mit Platzierung in dieser Spielgrösse.</td></tr>') + '</table></div>';
  }, function(sec){ var s = $('#psz', sec); if(s) s.onchange = function(){ placeSize = +s.value; App.refreshTab('players'); }; });

   
  App.pcard(50, function(){
    var R = App.S.rounds, rs = Object.keys(R).map(Number).sort(function(a, b){ return a - b; });
    return '<div class="card"><h2>Spieldauer (Runden)</h2><table><tr><th>Spielgrösse</th><th class="n">Spiele</th><th class="n">Ø Runden</th>' +
      '<th class="n">Kürzestes</th><th class="n">Längstes</th></tr>' + (rs.map(function(s){
        var r = R[s];
        return '<tr><td>' + s + ' Spieler</td><td class="n">' + r.games + '</td><td class="n"><b>' + (r.sum / r.games).toFixed(1) + '</b></td>' +
          '<td class="n">' + r.min + '</td><td class="n">' + r.max + '</td></tr>';
      }).join('') || '<tr><td colspan="5" class="empty">Noch keine Spiele mit Rundenangabe.</td></tr>') + '</table></div>';
  });
  App.pcard(60, function(){
    var sz = sizes(), act = Object.keys(App.S.P).filter(function(k){ return App.S.P[k].games > 0; });
    return '<div class="card"><h2>Siegquote nach Spielgrösse</h2><table><tr><th>Spieler</th>' +
      sz.map(function(s){ return '<th class="n">' + s + 'er</th>'; }).join('') + '</tr>' + (act.map(function(n){
        var v = App.S.P[n];
        return '<tr><td>' + App.pname(n) + '</td>' + sz.map(function(s){
          var b = v.bySize[s];
          return '<td class="n">' + (b ? u.pct(b.wins / b.games) + ' <span class="mut">(' + b.wins + '/' + b.games + ')</span>' : '–') + '</td>';
        }).join('') + '</tr>';
      }).join('') || '<tr><td class="empty">Noch keine Daten.</td></tr>') + '</table></div>';
  });
  App.pcard(70, function(){
    var sz = sizes();
    if(sz.length && sz.indexOf(seatSize) < 0) seatSize = sz[0];
    var sd = App.S.seats[seatSize] || {};
    return '<div class="card"><div class="cardhead"><h2>Siegquote nach Sitzplatz</h2>' + sel('ssz', sz, seatSize) + '</div>' +
      '<table><tr><th>Platz</th><th class="n">Spiele</th><th class="n">Siege</th><th class="n">Siegquote</th></tr>' +
      (Object.keys(sd).map(function(s){
        var v = sd[s];
        return '<tr><td>' + s + (s == 1 ? ' (Start)' : '') + '</td><td class="n">' + v.games + '</td><td class="n">' + v.wins + '</td>' +
          '<td class="n">' + u.pct(v.wins / v.games) + App.bar(v.wins / v.games) + '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="empty">Keine Daten.</td></tr>') + '</table></div>';
  }, function(sec){ var s = $('#ssz', sec); if(s) s.onchange = function(){ seatSize = +s.value; App.refreshTab('players'); }; });

   
  App.tab('players', {render:function(sec){
    var list = CARDS.filter(function(c){ return c.g === GRP; }).sort(function(a, b){ return a.o - b.o; });
    function paint(){
      sec.innerHTML = stnav() + list.map(function(c){
        try { return c.html() || ''; }
        catch(e){ if(window.console) console.error(e); return '<div class="card errtxt">Anzeigefehler: ' + esc(App.err(e)) + '</div>'; }
      }).join('');
      list.forEach(function(c){ if(c.bind) try { c.bind(sec); } catch(e){} });
    }
    if(App.withPeriod) App.withPeriod(paint); else paint();
    var s = $('#stper', sec);
    if(s) s.onchange = function(){ App.period.set(s.value); App.refreshTab('players'); };
  }});
})();
