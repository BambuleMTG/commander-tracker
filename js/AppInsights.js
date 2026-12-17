(function(){
  /* Tiefere Auswertungen: Spiel-Detail, Deck-Detail, Zeitfilter, Vergleich, Meta, Rekorde */
  var u = App.u, C = App.C;

  function fdate(d){ d = String(d || ''); return d.length >= 10 ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : d; }
  function gameById(id){ return App.D.games.filter(function(g){ return g.GameID === id; })[0]; }
  function partsOf(id){ return (App.S.byGame[id] || []).slice().sort(function(a, b){ return a.Seat - b.Seat; }); }
  function sec(t){ return '<div class="pfsec">' + t + '</div>'; }
  function pct(a, b){ return b ? u.pct(a / b) : '–'; }
  function sgn(x){ x = Math.round(x); return x > 0 ? '+' + x : x < 0 ? '−' + (-x) : '0'; }
  function hdmg(k){ return k === 'dmg' || String(k).indexOf('cmd') === 0; }   /* Lebens- und Commander-Schaden */

  /* ---------- Liniendiagramm als SVG (passt sich der Breite an) ---------- */
  function niceStep(r){ var p = Math.pow(10, Math.floor(Math.log(r) / Math.LN10)), f = r / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; }
  App.lineChart = function(series, o){
    o = o || {};
    var W = 600, H = o.h || 230, L = 40, R = 22, T = 12, B = 26, xs = [], ys = [];
    series.forEach(function(s){ s.pts.forEach(function(p){ xs.push(p[0]); ys.push(p[1]); }); });
    if(!xs.length) return '';
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    if(o.zero) y0 = Math.min(0, y0);
    if(x1 === x0) x1 = x0 + 1;
    if(y1 === y0){ y0 -= 1; y1 += 1; }
    var st = niceStep((y1 - y0) / 4); y0 = Math.floor(y0 / st) * st; y1 = Math.ceil(y1 / st) * st;
    function X(v){ return L + (v - x0) / (x1 - x0) * (W - L - R); }
    function Y(v){ return T + (1 - (v - y0) / (y1 - y0)) * (H - T - B); }
    var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img">';
    for(var y = y0; y <= y1 + st / 2; y += st){
      h += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(y) + '" y2="' + Y(y) + '"/><text x="' + (L - 6) + '" y="' + (Y(y) + 4) + '" text-anchor="end">' + Math.round(y) + '</text>';
    }
    if(o.base !== undefined && o.base > y0 && o.base < y1) h += '<line class="bl" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(o.base) + '" y2="' + Y(o.base) + '"/>';
    var xst = Math.max(1, Math.ceil((x1 - x0) / 8));
    for(var x = x0; x <= x1; x += xst) h += '<text x="' + X(x) + '" y="' + (H - 6) + '" text-anchor="' + (x === x0 ? 'start' : x + xst > x1 ? 'end' : 'middle') + '">' + esc(o.xl ? o.xl(x) : x) + '</text>';
    series.forEach(function(s){
      if(!s.pts.length) return;
      h += '<polyline fill="none" style="stroke:' + s.color + '" stroke-width="' + (s.w || 3) + '" stroke-linejoin="round" stroke-linecap="round" points="' +
        s.pts.map(function(p){ return X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1); }).join(' ') + '"/>';
      var last = s.pts[s.pts.length - 1];
      h += '<circle cx="' + X(last[0]) + '" cy="' + Y(last[1]) + '" r="5" style="fill:' + s.color + '"/>';
    });
    h += '</svg>';
    var leg = series.length > 1 ? '<div class="lcleg">' + series.map(function(s){
      return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span>';
    }).join('') + '</div>' : '';
    return '<div class="lchart">' + h + leg + '</div>';
  };

  /* ---------- Farbtabelle „von → an“ ---------- */
  function matrix(names, cell, note){
    var max = 0, vals = {};
    names.forEach(function(a){ names.forEach(function(b){ if(a !== b){ var c = cell(a, b); vals[a + '|' + b] = c; if(c && c.v > max) max = c.v; } }); });
    return '<div class="mxwrap"><table class="mx"><tr><th class="mxc">von ↓<br>an →</th>' + names.map(function(n){
        return '<th title="' + esc(n) + '">' + App.avatar(n, 'sm') + '</th>';
      }).join('') + '</tr>' + names.map(function(a){
        return '<tr><th><div class="mxr">' + App.avatar(a, 'sm') + '<span class="mxn">' + esc(a) + '</span></div></th>' + names.map(function(b){
          if(a === b) return '<td class="self"></td>';
          var c = vals[a + '|' + b];
          if(!c || (!c.v && !c.k)) return '<td class="mut">·</td>';
          var al = max ? 0.12 + 0.6 * c.v / max : 0;
          return '<td style="background:rgba(255,59,212,' + al.toFixed(2) + ')"><b>' + c.t + '</b>' + (c.k ? '<small>' + App.ic('skull') + c.k + '</small>' : '') + (c.x ? '<small>' + c.x + '</small>' : '') + '</td>';
        }).join('') + '</tr>';
      }).join('') + '</table></div>' + (note ? '<div class="hint" style="margin:8px 0 0">' + note + '</div>' : '');
  }

  /* ====================================================================
     Spiel-Detail (Historie, Rekorde, Deck-Fenster: alles mit data-gd)
     ==================================================================== */
  App.gameDetail = function(id){
    var g = gameById(id); if(!g) return;
    var ps = partsOf(id), gp = App.gamePlaces(ps), dur = App.gameDur(id), names = ps.map(function(p){ return p.Player; });
    var first = +g.First && ps[+g.First - 1] ? ps[+g.First - 1].Player : '';
    var rows = ps.map(function(p, i){ return {p:p, pl:gp.places[i]}; }).sort(function(a, b){ return a.pl - b.pl || a.p.Seat - b.p.Seat; });
    function eloD(n){
      var v = App.S.P[n]; if(!v) return null;
      for(var i = 0; i < v.hist.length; i++) if(v.hist[i].gid === id) return v.hist[i].d;
      return null;
    }
    var h = '<h2>Spiel vom ' + esc(fdate(g.Date)) + '</h2><div class="sumhead">' +
      '<div><b>' + ps.length + '</b><span>Spieler</span></div>' +
      '<div><b>' + (g.Rounds ? esc(g.Rounds) : '–') + '</b><span>Runden</span></div>' +
      '<div><b>' + (dur ? App.gdur(dur) : '–') + '</b><span>Dauer</span></div>' +
      '<div><b>' + (first ? esc(first) : '–') + '</b><span>Begonnen</span></div></div>';

    h += sec(App.ic('finish') + ' Ergebnis') + rows.map(function(r){
      var p = r.p, d = App.deck(p.DeckID), de = eloD(p.Player);
      var medal = gp.known ? App.place(r.pl) : (p.Result === 'win' || p.Result === 'draw' ? App.ic('trophy') : '');
      return '<div class="gdrow"><span class="pl">' + medal + '</span>' + App.avatar(p.Player, 'sm') +
        '<span class="nm" data-prof="' + esc(p.Player) + '"><b>' + esc(p.Player) + '</b><small>' + esc(d ? d.Name : '(gelöschtes Deck)') + ' · Sitz ' + esc(p.Seat) +
        (p.Player === first ? ' · ' + App.ic('dice') + ' begann' : '') + '</small></span>' +
        (de !== null ? '<span class="de ' + (de >= 0 ? 'pos' : 'neg') + '">' + sgn(de) + ' Elo</span>' : '') + '</div>';
    }).join('');

    h += sec(App.ic('heart') + ' Lebensverlauf') + '<div id="gdlife"><div class="empty">Lade …</div></div>';

    /* Zugzeiten dieses Spiels */
    var T = (App.D.turns || []).filter(function(t){ return t[0] === id && +t[2] > 0 && +t[2] <= C.TURN_MAX; });
    if(T.length){
      var per = {}, byR = {};
      T.forEach(function(t){
        var x = per[t[1]] = per[t[1]] || {n:0, s:0, m:0}; x.n++; x.s += +t[2]; if(+t[2] > x.m) x.m = +t[2];
        byR[+t[3]] = (byR[+t[3]] || 0) + +t[2];
      });
      var rk = Object.keys(byR).map(Number).sort(function(a, b){ return a - b; });
      h += sec(App.ic('clock') + ' Zugzeiten') + '<table><tr><th>Spieler</th><th class="n">Züge</th><th class="n">Ø</th><th class="n">Längster</th><th class="n">Gesamt</th></tr>' +
        names.filter(function(n){ return per[n]; }).sort(function(a, b){ return per[b].s / per[b].n - per[a].s / per[a].n; }).map(function(n){
          var x = per[n];
          return '<tr><td>' + App.pname(n) + '</td><td class="n">' + x.n + '</td><td class="n"><b>' + App.dur(x.s / x.n) + '</b></td><td class="n">' + App.dur(x.m) + '</td><td class="n">' + App.dur(x.s) + '</td></tr>';
        }).join('') + '</table>';
      if(rk.length > 1){
        var mx = Math.max.apply(null, rk.map(function(r){ return byR[r]; }));
        h += '<div class="mut" style="font-size:12.5px;margin:12px 0 6px">Dauer pro Runde</div><div class="rbars">' + rk.map(function(r){
          var lab = rk.length <= 10 || r === 1 || r % 5 === 0 || r === rk[rk.length - 1];
          return '<div class="rb" title="Runde ' + r + ': ' + App.dur(byR[r]) + '"><i style="height:' + Math.max(4, Math.round(byR[r] / mx * 100)) + '%"></i>' + (lab ? '<span>' + r + '</span>' : '') + (rk.length <= 8 ? '<small>' + App.dur(byR[r]) + '</small>' : '') + '</div>';
        }).join('') + '</div>';
      }
    }

    /* Schaden dieses Spiels */
    var Dm = (App.D.damage || []).filter(function(r){ return r[0] === id; });
    if(Dm.length){
      var agg = {}, poi = {}, kills = [];
      Dm.forEach(function(r){
        var k = r[1] + '|' + r[2], n = +r[4] || 0;
        if(r[3] === 'kill') kills.push(r);
        else if(r[3] === 'poi') poi[k] = (poi[k] || 0) + n;
        else if(hdmg(r[3])) agg[k] = (agg[k] || 0) + n;
      });
      h += sec(App.ic('burst') + ' Schaden') + matrix(names, function(a, b){
        var v = agg[a + '|' + b] || 0, p = poi[a + '|' + b] || 0, k = kills.filter(function(x){ return x[1] === a && x[2] === b; }).length;
        return {v:v + p * C.NEM_POI, t:(v || '') + (p ? (v ? ' ' : '') + p + App.ic('flask') : '') || '–', k:k};
      }, 'Zeile = wer austeilt, Spalte = wer abbekommt. ' + App.ic('flask') + ' = Gift, ' + App.ic('skull') + ' = rausgenommen.');
    }
    var Ia = Dm.filter(function(r){ return r[3] === 'ctr' || r[3] === 'grl' || r[3] === 'rev'; });
    if(Ia.length){
      var IC = {ctr:[App.ic('nein'), 'countert', 'no'], grl:[App.ic('salt'), 'ist salzig wegen', 'rg'], rev:[App.ic('swords','ky'), 'rächt sich an', 'rv']};
      h += sec(App.ic('masks') + ' Interaktionen') + '<div class="gdia">' + Ia.sort(function(a, b){ return 'ctr grl rev'.indexOf(a[3]) - 'ctr grl rev'.indexOf(b[3]); }).map(function(r){
        var c = IC[r[3]], n = +r[4] || 1;
        var x1 = r[3] === 'grl' ? r[2] : r[1], x2 = r[3] === 'grl' ? r[1] : r[2];
        return '<div class="gdir ' + c[2] + '"><span class="gdii">' + c[0] + '</span><span><b>' + esc(x1) + '</b> ' + c[1] + ' <b>' + esc(x2) + '</b></span>' +
          (n > 1 ? '<span class="gdin">×' + n + '</span>' : '') + '</div>';
      }).join('') + '</div>';
    }
    if(g.Notes) h += '<div class="hint" style="margin-top:12px">' + App.ic('notes') + ' ' + esc(g.Notes) + '</div>';
    if(!T.length && !Dm.length) h += '<div class="hint" style="margin-top:12px">Zugzeiten und Schaden gibt es nur bei Spielen, die mit dem Lebenszähler gespielt wurden.</div>';
    if(App.shareGame) h += '<button type="button" class="btn sec gdshare" data-shgame="' + esc(id) + '">' + App.ic('share','cur') + ' Als Bild teilen</button>';

    App.sheet.open(h, {key:'gd'});
    App.call('getLifelog', [id]).then(function(l){
      var b = $('#gdlife'); if(!b || App.sheet.key() !== 'gd') return;
      if(!l || !l.r || l.r.length < 2){
        b.innerHTML = '<div class="hint" style="margin:0">Kein Lebensverlauf. Er wird seit Dezember 2026 aufgezeichnet, wenn mit dem Lebenszähler gespielt wird.</div>';
        return;
      }
      var series = l.p.map(function(n, j){
        return {name:n, color:App.pcolor(n), pts:l.r.map(function(x){ return [x[0], x[j + 1]]; })};
      });
      b.innerHTML = App.lineChart(series, {zero:true, xl:function(x){ return x ? 'R' + x : 'Start'; }});
    }, function(){ var b = $('#gdlife'); if(b) b.innerHTML = '<div class="hint" style="margin:0">Lebensverlauf konnte nicht geladen werden.</div>'; });
  };
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-gd]');
    if(!b || e.target.closest('button,[data-prof],a,select,input')) return;
    App.gameDetail(b.getAttribute('data-gd'));
  });

  /* ====================================================================
     Deck-Detail (wird ins Deck-Fenster eingefügt)
     ==================================================================== */
  App.deckExtra = function(id){
    var S = App.S, v = S.K[id]; if(!v || !v.games) return '';
    var my = App.D.participants.filter(function(p){ return p.DeckID === id; });
    var h = '';
    if(v.hist.length > 1){
      var pts = [[0, 1000]].concat(v.hist.map(function(x, i){ return [i + 1, x.elo]; }));
      h += sec(App.ic('trendup') + ' Elo-Verlauf') + App.lineChart([{name:'Elo', color:'var(--acc)', pts:pts}], {h:170, base:1000, xl:function(x){ return x ? 'Sp. ' + x : 'Start'; }});
    }
    /* Kennzahlen */
    var td = App.turnData().deck[id], sumPl = 0, nPl = 0, dealt = 0, recv = 0, kills = 0, dmgG = {}, seats = {}, pilots = {}, vs = {};
    my.forEach(function(p){
      var ps = partsOf(p.GameID), gp = App.gamePlaces(ps), i = ps.indexOf(p), pl = gp.places[i];
      if(gp.known){ sumPl += pl; nPl++; }
      var s = seats[p.Seat] = seats[p.Seat] || {g:0, w:0}; s.g++; if(p.Result === 'win') s.w++;
      pilots[p.Player] = (pilots[p.Player] || 0) + 1;
      ps.forEach(function(q, j){
        if(q === p) return;
        var x = vs[q.Player] = vs[q.Player] || {g:0, a:0};
        x.g++; if(pl < gp.places[j]) x.a++; else if(pl === gp.places[j]) x.a += 0.5;
      });
      (App.D.damage || []).forEach(function(r){
        if(r[0] !== p.GameID) return;
        dmgG[p.GameID] = 1;
        if(r[1] === p.Player){ if(r[3] === 'kill') kills += +r[4] || 0; else if(hdmg(r[3])) dealt += +r[4] || 0; }
        else if(r[2] === p.Player && hdmg(r[3])) recv += +r[4] || 0;
      });
    });
    var dg = Object.keys(dmgG).length;
    h += sec(App.ic('bars') + ' Kennzahlen') + '<div class="pfgrid">' +
      '<div><b>' + (nPl ? (sumPl / nPl).toFixed(1) : '–') + '</b><span>Ø Platz</span></div>' +
      '<div><b>' + (td ? App.dur(td.sum / td.n) : '–') + '</b><span>Ø Zugzeit</span></div>' +
      '<div><b>' + (dg ? Math.round(dealt / dg) : '–') + '</b><span>Ø Schaden ausgeteilt</span></div>' +
      '<div><b>' + (dg ? Math.round(recv / dg) : '–') + '</b><span>Ø Schaden erhalten</span></div>' +
      '<div><b>' + kills + '</b><span>Rausgenommen</span></div>' +
      '<div><b>' + Object.keys(pilots).length + '</b><span>Verschiedene Spieler</span></div></div>';
    /* Gegen wen läuft es? */
    var opp = Object.keys(vs).sort(function(a, b){ return vs[b].a / vs[b].g - vs[a].a / vs[a].g; });
    if(opp.length) h += sec(App.ic('swords') + ' Gegen die Mitspieler') + '<table><tr><th>Gegner</th><th class="n">Spiele</th><th class="n">Vor ihm</th></tr>' + opp.map(function(n){
      var x = vs[n];
      return '<tr><td>' + App.pname(n) + '</td><td class="n">' + x.g + '</td><td class="n">' + u.pct(x.a / x.g) + App.bar(x.a / x.g) + '</td></tr>';
    }).join('') + '</table><div class="hint" style="margin:6px 0 0">„Vor ihm“ = wie oft das Deck besser platziert war.</div>';
    /* Sitzplatz */
    var sk = Object.keys(seats).sort(function(a, b){ return a - b; });
    if(sk.length > 1) h += sec(App.ic('seat') + ' Nach Sitzplatz') + '<table><tr><th>Sitz</th><th class="n">Spiele</th><th class="n">Siegquote</th></tr>' + sk.map(function(s){
      return '<tr><td>' + s + '</td><td class="n">' + seats[s].g + '</td><td class="n">' + pct(seats[s].w, seats[s].g) + App.bar(seats[s].w / seats[s].g) + '</td></tr>';
    }).join('') + '</table>';
    /* Letzte Spiele */
    var gm = {}; App.D.games.forEach(function(g){ gm[g.GameID] = g; });
    var last = my.filter(function(p){ return gm[p.GameID]; }).sort(function(a, b){
      return (gm[b.GameID].Date + gm[b.GameID].CreatedAt).localeCompare(gm[a.GameID].Date + gm[a.GameID].CreatedAt);
    }).slice(0, 5);
    if(last.length) h += sec(App.ic('history') + ' Letzte Spiele') + last.map(function(p){
      var ps = partsOf(p.GameID), gp = App.gamePlaces(ps), pl = gp.places[ps.indexOf(p)];
      return '<div class="gdrow link" data-gd="' + esc(p.GameID) + '"><span class="pl">' + (gp.known ? App.place(pl) : (p.Result === 'win' ? App.ic('trophy') : '')) + '</span>' +
        '<span class="nm"><b>' + esc(fdate(gm[p.GameID].Date)) + '</b><small>' + esc(p.Player) + ' · ' + ps.length + ' Spieler</small></span><span class="mut">›</span></div>';
    }).join('');
    return h;
  };

  /* ====================================================================
     Zeitfilter für den Tab „Spieler & Stats“
     ==================================================================== */
  var PER = App.store.get('ct_per') || 'all';
  var PLIST = [['all', 'Alle Spiele'], ['year', 'Dieses Jahr'], ['last10', 'Letzte 10 Spiele'], ['night', 'Letzter Spieleabend']];
  App.period = {
    list:PLIST,
    cur:function(){ return PER; },
    set:function(p){ PER = p; App.store.set('ct_per', p === 'all' ? null : p); },
    label:function(){ for(var i = 0; i < PLIST.length; i++) if(PLIST[i][0] === PER) return PLIST[i][1]; return ''; }
  };
  function filtered(D, p){
    var gs = D.games.slice().sort(function(a, b){ return (a.Date + a.CreatedAt).localeCompare(b.Date + b.CreatedAt); });
    if(p === 'year'){ var y = String(new Date().getFullYear()); gs = gs.filter(function(g){ return String(g.Date).slice(0, 4) === y; }); }
    else if(p === 'last10') gs = gs.slice(-10);
    else if(p === 'night'){ var ld = gs.length ? gs[gs.length - 1].Date : ''; gs = gs.filter(function(g){ return g.Date === ld; }); }
    var ids = {}; gs.forEach(function(g){ ids[g.GameID] = 1; });
    return Object.assign({}, D, {games:gs,
      participants:D.participants.filter(function(x){ return ids[x.GameID]; }),
      turns:(D.turns || []).filter(function(t){ return ids[t[0]]; }),
      damage:(D.damage || []).filter(function(r){ return ids[r[0]]; })});
  }
  /* Rendert fn mit gefilterten Daten und stellt danach alles wieder her */
  App.withPeriod = function(fn){
    if(PER === 'all' || !App.computeStats) return fn();
    var D0 = App.D, S0 = App.S;
    try { App.D = filtered(D0, PER); App.S = App.computeStats(App.D); return fn(); }
    finally { App.D = D0; App.S = S0; }
  };

  /* ====================================================================
     Vergleich: Direktvergleich + „Wer haut wen“
     ==================================================================== */
  var CMP = {a:'', b:''};
  function active(){ var S = App.S; return Object.keys(S.P).filter(function(n){ return S.P[n].games > 0 && App.playerExists(n); }).sort(function(a, b){ return S.P[b].games - S.P[a].games; }); }
  App.pcard(15, function(){
    var S = App.S, act = active();
    if(act.length < 2) return '<div class="card"><h2>' + App.ic('swords') + ' Direktvergleich</h2><div class="empty">Zu wenige Spiele in diesem Zeitraum.</div></div>';
    if(act.indexOf(CMP.a) < 0) CMP.a = act[0];
    if(act.indexOf(CMP.b) < 0 || CMP.b === CMP.a) CMP.b = act.filter(function(n){ return n !== CMP.a; })[0];
    var A = CMP.a, B = CMP.b, r = {g:0, a:0, b:0, wa:0, wb:0, da:0, db:0, ka:0, kb:0};
    Object.keys(S.byGame).forEach(function(id){
      var ps = S.byGame[id].slice().sort(function(x, y){ return x.Seat - y.Seat; });
      var ia = -1, ib = -1; ps.forEach(function(p, i){ if(p.Player === A) ia = i; if(p.Player === B) ib = i; });
      if(ia < 0 || ib < 0) return;
      var gp = App.gamePlaces(ps); r.g++;
      if(gp.places[ia] < gp.places[ib]) r.a++; else if(gp.places[ib] < gp.places[ia]) r.b++;
      if(ps[ia].Result === 'win') r.wa++; if(ps[ib].Result === 'win') r.wb++;
    });
    (App.D.damage || []).forEach(function(x){
      var n = +x[4] || 0;
      if(x[1] === A && x[2] === B){ if(x[3] === 'kill') r.ka += n; else if(hdmg(x[3])) r.da += n; }
      if(x[1] === B && x[2] === A){ if(x[3] === 'kill') r.kb += n; else if(hdmg(x[3])) r.db += n; }
    });
    /* Sichtbar ist ein zentrierter Knopf; die echte Auswahl liegt unsichtbar darüber (Browser zentrieren <select>-Text nicht zuverlässig) */
    function opt(id, cur){ return '<label class="cmpsel"><span>' + esc(cur) + '</span><select id="' + id + '" aria-label="Spieler wählen">' + act.map(function(n){ return '<option' + (n === cur ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>'; }
    function duel(label, a, b, fa, fb){
      var t = a + b, wa = t ? a / t : .5;
      return '<div class="duel"><b class="da' + (a > b ? ' win' : a < b ? ' lose' : '') + '">' + (fa || a) + '</b><div class="dmid"><span>' + label + '</span><div class="dbar"><i style="width:' +
        Math.round(wa * 100) + '%"></i></div></div><b class="db' + (b > a ? ' win' : b < a ? ' lose' : '') + '">' + (fb || b) + '</b></div>';
    }
    var pa = S.P[A], pb = S.P[B];
    return '<div class="card"><h2>' + App.ic('swords') + ' Direktvergleich</h2><div class="cmphead"><div class="ca">' + App.avatar(A, 'lg') + opt('cmpa', A) + '</div><span class="vs">VS</span><div class="cb">' +
      App.avatar(B, 'lg') + opt('cmpb', B) + '</div></div>' +
      (r.g ? '<div class="hint" style="text-align:center">' + r.g + ' gemeinsame Spiele</div>' +
        duel('Vor dem anderen', r.a, r.b) + duel('Siege', r.wa, r.wb) +
        duel('Schaden aneinander', r.da, r.db) + duel('Rausgenommen', r.ka, r.kb)
        : '<div class="empty">Noch kein gemeinsames Spiel.</div>') +
      duel('Elo', Math.round(pa.elo), Math.round(pb.elo)) +
      duel('Siegquote gesamt', pa.wins / pa.games, pb.wins / pb.games, u.pct(pa.wins / pa.games), u.pct(pb.wins / pb.games)) + '</div>';
  }, function(sec){
    ['cmpa', 'cmpb'].forEach(function(k){
      var s = $('#' + k, sec); if(s) s.onchange = function(){ CMP[k === 'cmpa' ? 'a' : 'b'] = s.value; App.refreshTab('players'); };
    });
  }, 'v');

  var MXM = App.store.get('ct_mxm') || 'dmg';
  function mxSeg(){
    return '<div class="mxseg">' + [['dmg', App.ic('burst','cur') + ' Schaden'], ['ctr', App.ic('nein','cur') + ' Counter'], ['grl', App.ic('salt','cur') + ' Salz']].map(function(x){
      return '<button type="button" class="' + (MXM === x[0] ? 'on' : '') + '" data-mxm="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';
  }
  App.pcard(25, function(){
    if(MXM !== 'dmg'){
      var cnt = {}, rev = {}, any = false;
      (App.D.damage || []).forEach(function(r){
        var k = r[1] + '|' + r[2], n = +r[4] || 0;
        if(r[3] === MXM){ cnt[k] = (cnt[k] || 0) + n; any = true; }
        if(MXM === 'grl' && r[3] === 'rev'){ var k2 = r[2] + '|' + r[1]; rev[k2] = (rev[k2] || 0) + n; }
      });
      var nm = App.D.players.map(function(p){ return p.Name; }).filter(App.playerExists).sort(function(a, b){ return a.localeCompare(b); });
      if(!any) return '<div class="card"><h2>' + App.ic('target') + ' Wer haut wen?</h2>' + mxSeg() + '<div class="empty">Noch keine ' + (MXM === 'ctr' ? 'Counter' : 'Salz-Einträge') +
        ' erfasst. Sie entstehen über die Knöpfe ' + App.ic('nein') + ' NEIN! und ' + App.ic('salt') + ' SALZ im Lebenszähler.</div></div>';
      return '<div class="card"><h2>' + App.ic('target') + ' Wer haut wen?</h2>' + mxSeg() + matrix(nm, function(a, b){
        var v = cnt[a + '|' + b] || 0, rv = rev[a + '|' + b] || 0;
        if(!v) return null;
        return {v:v, t:v, k:0, x:rv ? App.ic('swords','ky') + rv : ''};
      }, MXM === 'ctr' ? 'Zeile = wer countert, Spalte = wer gecountert wird. Anzahl über alle Spiele.' :
        'Zeile = wer etwas angetan hat, Spalte = wer deshalb salzig ist. ' + App.ic('swords','ky') + ' = so oft hat sich das Opfer gerächt.') + '</div>';
    }
    var s = App.dmgStats();
    if(!s.games) return '<div class="card"><h2>' + App.ic('target') + ' Wer haut wen?</h2>' + mxSeg() + '<div class="empty">Noch keine Schadensdaten in diesem Zeitraum.</div></div>';
    var pair = {}, shared = {}, inG = {};
    (App.D.damage || []).forEach(function(r){ inG[r[0]] = 1; });
    Object.keys(inG).forEach(function(id){
      var ps = (App.S.byGame[id] || []).map(function(p){ return p.Player; });
      ps.forEach(function(a){ ps.forEach(function(b){ if(a !== b) shared[a + '|' + b] = (shared[a + '|' + b] || 0) + 1; }); });
    });
    (App.D.damage || []).forEach(function(r){
      var k = r[1] + '|' + r[2], x = pair[k] = pair[k] || {d:0, k:0}, n = +r[4] || 0;
      if(r[3] === 'kill') x.k += n; else if(r[3] === 'poi') x.d += n * C.NEM_POI; else if(hdmg(r[3])) x.d += n;
    });
    var names = Object.keys(s.P).filter(App.playerExists).sort(function(a, b){ return a.localeCompare(b); });
    return '<div class="card"><h2>' + App.ic('target') + ' Wer haut wen?</h2>' + mxSeg() + matrix(names, function(a, b){
      var x = pair[a + '|' + b], sh = shared[a + '|' + b] || 0;
      if(!x || !sh) return null;
      var av = x.d / sh;
      return {v:av, t:Math.round(av), k:x.k};
    }, 'Ø Schaden pro gemeinsamem Spiel (Gift zählt ' + C.NEM_POI + '-fach). ' + App.ic('skull') + ' = so oft rausgenommen. Je kräftiger die Farbe, desto mehr.') + '</div>';
  }, function(sec){
    $$('[data-mxm]', sec).forEach(function(b){ b.onclick = function(){ MXM = b.getAttribute('data-mxm'); App.store.set('ct_mxm', MXM); App.refreshTab('players'); }; });
  }, 'v');

  /* ====================================================================
     Meta: Farben, Bracket, Startspieler
     ==================================================================== */
  function metaRows(get){
    var R = {};
    App.D.participants.forEach(function(p){
      var n = (App.S.byGame[p.GameID] || []).length; if(n < 2) return;
      get(p).forEach(function(k){
        var x = R[k] = R[k] || {g:0, w:0, e:0};
        x.g++; x.e += 1 / n; if(p.Result === 'win') x.w++;
      });
    });
    return R;
  }
  function metaTable(R, keys, label){
    keys = keys.filter(function(k){ return R[k]; });
    if(!keys.length) return '<div class="empty">Keine Daten.</div>';
    return '<table><tr><th>' + label + '</th><th class="n">Spiele</th><th class="n">Siege</th><th class="n">Δ Zufall</th></tr>' + keys.map(function(k){
      var x = R[k], wr = x.w / x.g, ex = x.e / x.g;
      return '<tr><td>' + k + '</td><td class="n">' + x.g + '</td><td class="n">' + u.pct(wr) + '</td><td class="n ' + (wr >= ex ? 'pos' : 'neg') + '">' + u.sign(wr - ex) + '</td></tr>';
    }).join('') + '</table>';
  }
  var CN = {W:App.pip('W') + ' Weiss', U:App.pip('U') + ' Blau', B:App.pip('B') + ' Schwarz', R:App.pip('R') + ' Rot', G:App.pip('G') + ' Grün'};
  App.pcard(12, function(){
    var col = metaRows(function(p){ var d = App.deck(p.DeckID); return App.colorKey(d && d.Colors).split('').filter(Boolean).map(function(c){ return CN[c]; }); });
    var cnt = metaRows(function(p){ var d = App.deck(p.DeckID), n = App.colorKey(d && d.Colors).length; return [n ? n + (n === 1 ? ' Farbe' : ' Farben') : 'Farblos']; });
    return '<div class="card"><h2>' + App.ic('palette') + ' Farben</h2>' + metaTable(col, ['W', 'U', 'B', 'R', 'G'].map(function(c){ return CN[c]; }), 'Farbe im Deck') +
      '<div style="height:12px"></div>' + metaTable(cnt, ['Farblos', '1 Farbe', '2 Farben', '3 Farben', '4 Farben', '5 Farben'], 'Anzahl Farben') +
      '<div class="hint" style="margin:8px 0 0">Δ Zufall = Siegquote minus Zufallswert (z. B. 25 % im 4er-Spiel). Plus heisst: läuft besser als der Zufall.</div></div>';
  }, null, 'm');
  App.pcard(14, function(){
    if(!App.bracketOf) return '';
    var R = metaRows(function(p){ var b = App.bracketOf(p.DeckID); return [b ? 'Bracket ' + b : 'ohne Bracket']; });
    return '<div class="card"><h2>' + App.ic('bracket') + ' Bracket</h2>' + metaTable(R, ['Bracket 1', 'Bracket 2', 'Bracket 3', 'Bracket 4', 'Bracket 5', 'ohne Bracket'], 'Stärke') +
      '<div class="hint" style="margin:8px 0 0">Bracket aus der Deckliste (geschätzt oder selbst gesetzt).</div></div>';
  }, null, 'm');
  App.pcard(16, function(){
    var n = 0, w = 0, e = 0;
    App.D.games.forEach(function(g){
      var f = +g.First; if(!f) return;
      var ps = partsOf(g.GameID), p = ps[f - 1]; if(!p) return;
      n++; e += 1 / ps.length; if(p.Result === 'win') w++;
    });
    return '<div class="card"><h2>' + App.ic('dice') + ' Startspieler-Vorteil</h2>' + (n
      ? '<div class="pfgrid"><div><b>' + n + '</b><span>Spiele mit Startspieler</span></div><div><b>' + u.pct(w / n) + '</b><span>Siegquote Startspieler</span></div>' +
        '<div><b class="' + (w / n >= e / n ? 'pos' : 'neg') + '">' + u.sign(w / n - e / n) + '</b><span>gegenüber Zufall</span></div></div>' +
        (n < 10 ? '<div class="hint" style="margin:8px 0 0">Noch wenige Spiele, die Zahl schwankt stark.</div>' : '')
      : '<div class="empty">Wird ab jetzt erfasst: beim Spielen mit dem Lebenszähler automatisch, beim Nachtragen unter „Wer hat begonnen?“.</div>') + '</div>';
  }, null, 'm');

  /* ====================================================================
     Rekorde
     ==================================================================== */
  App.pcard(10, function(){
    var S = App.S, D = App.D, td = App.turnData(), R = [], gm = {};
    D.games.forEach(function(g){ gm[g.GameID] = g; });
    function add(ic, t, val, who, gid, sub){ R.push({ic:ic, t:t, v:val, w:who, g:gid, s:sub}); }
    function winner(id){ var p = (S.byGame[id] || []).filter(function(x){ return x.Result === 'win'; })[0]; return p ? p.Player : ''; }
    function when(id){ return gm[id] ? fdate(gm[id].Date) : ''; }

    if(td.longest) add(App.ic('mountain'), 'Längstes Spiel', App.gdur(td.longest.s), winner(td.longest.id) ? 'Sieg: ' + winner(td.longest.id) : '', td.longest.id);
    var sh = null;
    D.games.forEach(function(g){ var s = +g.Duration; if(s >= 300 && (!sh || s < sh.s)) sh = {s:s, id:g.GameID}; });
    if(sh) add(App.ic('bolt'), 'Kürzestes Spiel', App.gdur(sh.s), winner(sh.id) ? 'Sieg: ' + winner(sh.id) : '', sh.id);
    var fw = null;
    D.games.forEach(function(g){ var r = parseInt(g.Rounds, 10); if(r >= 1 && winner(g.GameID) && (!fw || r < fw.r)) fw = {r:r, id:g.GameID}; });
    if(fw) add(App.ic('rocket'), 'Schnellster Sieg', fw.r + (fw.r === 1 ? ' Runde' : ' Runden'), winner(fw.id), fw.id);
    if(td.rec) add(App.ic('snail'), 'Längster Zug', App.dur(td.rec.s), td.rec.p, td.rec.g && td.rec.g.GameID, 'Runde ' + td.rec.r);

    var dg = {}, kg = {};
    (D.damage || []).forEach(function(r){
      var k = r[0] + '|' + r[1], n = +r[4] || 0;
      if(r[3] === 'kill') kg[k] = (kg[k] || 0) + n; else if(hdmg(r[3])) dg[k] = (dg[k] || 0) + n;
    });
    function best(o){ var b = null; Object.keys(o).forEach(function(k){ if(!b || o[k] > o[b]) b = k; }); return b ? {v:o[b], id:b.split('|')[0], p:b.split('|').slice(1).join('|')} : null; }
    var bd = best(dg); if(bd) add(App.ic('burst'), 'Meister Schaden in einem Spiel', bd.v, bd.p, bd.id);
    var pg = {}, lg = {}, cg = {};
    (D.damage || []).forEach(function(r){
      var k = r[0] + '|' + r[1], n = +r[4] || 0;
      if(r[3] === 'poi') pg[k] = (pg[k] || 0) + n;
      else if(r[3] === 'll') lg[k] = (lg[k] || 0) + n;
      else if(String(r[3]).indexOf('cmd') === 0) cg[k] = (cg[k] || 0) + n;
    });
    var bp = best(pg); if(bp) add(App.ic('flask'), 'Meiste Gift-Marken in einem Spiel', bp.v, bp.p, bp.id);
    var bl = best(lg); if(bl) add(App.ic('drop'), 'Meiste Lifelink-Heilung in einem Spiel', '+' + bl.v, bl.p, bl.id);
    var bcm = best(cg); if(bcm) add(App.ic('swords'), 'Meister Commander-Schaden in einem Spiel', bcm.v, bcm.p, bcm.id);
    /* Salz (grl): From hat To etwas angetan → To ist salzig */
    var sz = {}, ms = {};
    (D.damage || []).forEach(function(r){ if(r[3] === 'grl'){ var n = +r[4] || 0; sz[r[2]] = (sz[r[2]] || 0) + n; ms[r[1]] = (ms[r[1]] || 0) + n; } });
    function top(o){   /* bei Gleichstand alle Namen */
      var b = null; Object.keys(o).forEach(function(k){ if(!b || o[k] > o[b]) b = k; });
      return b ? {n:Object.keys(o).filter(function(k){ return o[k] === o[b]; }).sort().join(' & '), v:o[b]} : null;
    }
    var s1 = top(sz); if(s1) add(App.ic('salt'), 'Salzigster Spieler', s1.v + '× salzig', s1.n);
    var s2 = top(ms); if(s2) add(App.ic('target'), 'Macht am meisten salzig', s2.v + '× Salz verursacht', s2.n);
    var bk = best(kg); if(bk && bk.v > 1) add(App.ic('skull'), 'Meiste Kills in einem Spiel', bk.v, bk.p, bk.id);

    var up = null, dn = null;
    Object.keys(S.P).forEach(function(n){
      S.P[n].hist.forEach(function(h){
        if(!up || h.d > up.d) up = {d:h.d, n:n, id:h.gid};
        if(!dn || h.d < dn.d) dn = {d:h.d, n:n, id:h.gid};
      });
    });
    if(up) add(App.ic('trendup'), 'Grösster Elo-Gewinn', sgn(up.d), up.n, up.id);
    if(dn) add(App.ic('trenddn'), 'Grösster Elo-Verlust', sgn(dn.d), dn.n, dn.id);

    var ws = null, ls = null;
    Object.keys(S.P).forEach(function(n){
      var cw = 0, cl = 0;
      S.P[n].form.forEach(function(f){
        cw = f === 'W' ? cw + 1 : 0; cl = f === 'W' ? 0 : cl + 1;
        if(cw && (!ws || cw > ws.v)) ws = {v:cw, n:n};
        if(cl && (!ls || cl > ls.v)) ls = {v:cl, n:n};
      });
    });
    if(ws && ws.v > 1) add(App.ic('flame'), 'Längste Siegesserie', ws.v + ' Siege', ws.n);
    if(ls && ls.v > 2) add(App.ic('rain'), 'Längste Durststrecke', ls.v + ' Spiele ohne Sieg', ls.n);
    var bdk = null;
    Object.keys(S.K).forEach(function(id){ var v = S.K[id]; if(App.deck(id) && v.wins && (!bdk || v.wins > bdk.v.wins)) bdk = {id:id, v:v}; });
    if(bdk) add(App.ic('cards'), 'Erfolgreichstes Deck', bdk.v.wins + ' Siege', App.deck(bdk.id).Name + ' · ' + App.deck(bdk.id).Owner);

    if(!R.length) return '<div class="card"><h2>' + App.ic('trophy') + ' Rekorde</h2><div class="empty">Noch keine Spiele in diesem Zeitraum.</div></div>';
    return '<div class="card"><h2>' + App.ic('trophy') + ' Rekorde</h2><div class="recs">' + R.map(function(r){
      return '<div class="rec' + (r.g ? ' link" data-gd="' + esc(r.g) : '') + '"><span class="ric">' + r.ic + '</span><div class="rt"><small>' + esc(r.t) + '</small><b>' + esc(String(r.v)) + '</b>' +
        '<span>' + esc(r.w || '') + (r.s ? ' · ' + esc(r.s) : '') + (r.g && when(r.g) ? ' · ' + esc(when(r.g)) : '') + '</span></div>' + (r.g ? '<span class="mut">›</span>' : '') + '</div>';
    }).join('') + '</div><div class="hint" style="margin:10px 0 0">Antippen öffnet das Spiel.</div></div>';
  }, null, 'r');
})();
