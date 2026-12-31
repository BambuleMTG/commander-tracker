(function(){
  var u = App.u;
  var C = App.C = {
    COLORS:['W','U','B','R','G'], ELO_K:80, RANK_MIN:3, TURN_MAX:1800, DECK_MIN:5, NEM_KILL:15, NEM_POI:4, NEM_MIN:2,
    PAL:['#00e0ff','#3dffa2','#ffb020','#b46bff','#ff4d6d','#7aa2ff','#ffe14d','#ff3bd4','#c9a77a','#9fb0c3'],   /* Spielerfarben in Neon (gleiche Farbtöne wie früher) */
    FONT:'Saira,-apple-system,"Segoe UI",Roboto,sans-serif',
    NAMES:{
      'W':'Mono-White','U':'Mono-Blue','B':'Mono-Black','R':'Mono-Red','G':'Mono-Green',
      'WU':'Azorius','UB':'Dimir','BR':'Rakdos','RG':'Gruul','WG':'Selesnya',
      'WB':'Orzhov','UR':'Izzet','BG':'Golgari','WR':'Boros','UG':'Simic',
      'WUB':'Esper','UBR':'Grixis','BRG':'Jund','WRG':'Naya','WUG':'Bant',
      'WBG':'Abzan','WUR':'Jeskai','UBG':'Sultai','WBR':'Mardu','URG':'Temur',
      'WUBR':'Yore-Tiller','UBRG':'Glint-Eye','WBRG':'Dune-Brood','WURG':'Ink-Treader','WUBG':'Witch-Maw',
      'WUBRG':'Five-Color'
    }
  };

   
  App.colorKey = function(c){ return C.COLORS.filter(function(x){ return String(c || '').indexOf(x) >= 0; }).join(''); };
  App.colorName = function(c){ return C.NAMES[App.colorKey(c)] || ''; };
  App.dots = function(c){ return App.colorKey(c).split('').map(function(x){ return '<span class="dot ' + x + '"></span>'; }).join(''); };
  App.pcolor = function(n){
    if(n === App.TEST) return C.PAL[C.PAL.length - 1];
    for(var i = 0; i < App.D.players.length; i++){ if(App.D.players[i].Name === n) return C.PAL[i % C.PAL.length]; }
    return C.PAL[0];
  };
  /* Name im Neonschild-Stil in der Spielerfarbe (CSS .pnn in AppTheme.css) */
  App.pname = function(n){ return '<b class="pnn" style="--pc:' + App.pcolor(n) + '">' + esc(n) + '</b>'; };
  App.bar = function(x){ return '<span class="bar"><i style="width:' + Math.max(0, Math.min(100, Math.round(x * 100))) + '%"></i></span>'; };
  App.form = function(f){
    return f.slice(-5).map(function(x){ return '<span class="f ' + (x === 'W' ? 'fw' : x === 'L' ? 'fl' : 'fd') + '">' + x + '</span>'; }).join('');
  };
  App.score = function(v){ return v.placeN ? u.pct(v.scoreSum / v.placeN) : '–'; };
  App.median = function(a){
    var b = a.slice().sort(function(x, y){ return x - y; }), m = Math.floor(b.length / 2);
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  };
  App.dur = function(s){ s = Math.round(s); var m = Math.floor(s / 60), x = s % 60; return m + ':' + (x < 10 ? '0' : '') + x; };
  App.gdur = function(s){
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.round(s % 3600 / 60);
    if(m === 60){ h++; m = 0; }
    return h ? h + ' h ' + (m < 10 ? '0' : '') + m + ' min' : Math.max(1, m) + ' min';
  };

   
  function mk(){
    return {games:0, wins:0, exp:0, elo:1000, form:[], bySize:{}, hist:[], placeN:0, scoreSum:0, places:{}, winRSum:0, winRN:0};
  }
  App.mk = mk;
  function pairScore(a, b){ return a < b ? 1 : (a === b ? 0.5 : 0); }
  function eloDeltas(ratings, places){
    var n = ratings.length, pairs = n * (n - 1) / 2;
    return ratings.map(function(Ri, i){
      var e = 0, s = 0;
      for(var j = 0; j < n; j++){
        if(j === i) continue;
        e += 1 / (1 + Math.pow(10, (ratings[j] - Ri) / 400));
        s += pairScore(places[i], places[j]);
      }
      return C.ELO_K * (s / pairs - e / pairs);
    });
  }
   
  App.gamePlaces = function(ps){
    var known = ps.every(function(p){ return p.Place !== '' && !isNaN(+p.Place); });
    var firsts = ps.filter(function(p){ return p.Result === 'win' || p.Result === 'draw'; }).length;
    var pl = ps.map(function(p){
      if(p.Place !== '' && !isNaN(+p.Place)) return +p.Place;
      return (p.Result === 'win' || p.Result === 'draw') ? 1 : Math.max(firsts, 1) + 1;
    });
    return {places:pl, known:known};
  };

  /* D = App.D oder eine gefilterte Kopie (Zeitfilter im Tab „Spieler & Stats“) */
  function compute(D){
    D = D || App.D;
    var games = D.games.slice().sort(function(a, b){ return (a.Date + a.CreatedAt).localeCompare(b.Date + b.CreatedAt); });
    var byGame = {};
    D.participants.forEach(function(p){ (byGame[p.GameID] = byGame[p.GameID] || []).push(p); });
    var P = {}, K = {}, seats = {}, rounds = {}, rTot = {games:0, sum:0};
    var lastDeck = {}, lastIdx = {}, deckLast = {}, lastGame = null;
    D.players.forEach(function(p){ P[p.Name] = mk(); });
    D.decks.forEach(function(d){ K[d.DeckID] = mk(); });

    games.forEach(function(g, gi){
      var ps = (byGame[g.GameID] || []).sort(function(a, b){ return a.Seat - b.Seat; });
      var n = ps.length; if(n < 2) return;
      var gp = App.gamePlaces(ps), pl = gp.places;
      var res = ps.map(function(p){ return p.Result; });
      var rd = parseInt(g.Rounds, 10); if(isNaN(rd) || rd < 1) rd = null;
      if(rd !== null){
        var rb = rounds[n] = rounds[n] || {games:0, sum:0, min:rd, max:rd};
        rb.games++; rb.sum += rd; rb.min = Math.min(rb.min, rd); rb.max = Math.max(rb.max, rd);
        rTot.games++; rTot.sum += rd;
      }
      function upd(obj, keys){
        var items = keys.map(function(k){ return obj[k] || (obj[k] = mk()); });
        var d = eloDeltas(items.map(function(x){ return x.elo; }), pl);
        items.forEach(function(x, i){
          x.games++; x.exp += 1 / n;
          var w = res[i] === 'win';
          if(w){ x.wins++; if(rd !== null){ x.winRSum += rd; x.winRN++; } }
          x.form.push(w ? 'W' : res[i] === 'draw' ? 'D' : 'L');
          var bs = x.bySize[n] = x.bySize[n] || {games:0, wins:0}; bs.games++; if(w) bs.wins++;
          if(gp.known){
            x.placeN++; x.scoreSum += (n - pl[i]) / (n - 1);
            var pc = x.places[n] = x.places[n] || {};
            pc[pl[i]] = (pc[pl[i]] || 0) + 1;
          }
          x.elo += d[i]; x.hist.push({gi:gi, elo:x.elo, d:d[i], gid:g.GameID});
        });
      }
      upd(P, ps.map(function(p){ return p.Player; }));
      upd(K, ps.map(function(p){ return p.DeckID; }));
      ps.forEach(function(p){
        var s = seats[n] = seats[n] || {};
        var e = s[p.Seat] = s[p.Seat] || {games:0, wins:0};
        e.games++; if(p.Result === 'win') e.wins++;
        lastDeck[p.Player] = p.DeckID; lastIdx[p.Player] = gi; deckLast[p.DeckID] = gi;
      });
      lastGame = ps;
    });
    return {P:P, K:K, seats:seats, games:games, byGame:byGame, rounds:rounds, rTot:rTot,
            lastDeck:lastDeck, lastIdx:lastIdx, deckLast:deckLast, lastGame:lastGame};
  }
  App.computeStats = compute;
  App.recompute = function(){ App.S = compute(); App.invalidate(); };
  App.on('data', function(){ App.S = compute(); });

   
  App.turnData = function(){
    var D = App.D, gm = {}, pd = {}, per = {}, deck = {}, games = {}, rec = null, n = 0;
    D.games.forEach(function(g){ gm[g.GameID] = g; });
    D.participants.forEach(function(p){ pd[p.GameID + '|' + p.Player] = p.DeckID; });
    function add(o, k, s){
      var x = o[k] = o[k] || {n:0, sum:0, max:0, arr:[]};
      x.n++; x.sum += s; x.arr.push(s); if(s > x.max) x.max = s;
    }
    (D.turns || []).forEach(function(t){
      var g = t[0], p = t[1], s = +t[2], r = +t[3];
      if(!gm[g] || s < 1) return;
      var gg = games[g] = games[g] || {sum:0, n:0, over:false};
      if(s > C.TURN_MAX){ gg.over = true; return; }
      gg.sum += s; gg.n++; n++;
      if(App.playerExists(p)){ add(per, p, s); if(!rec || s > rec.s) rec = {p:p, s:s, g:gm[g], r:r}; }
      var did = pd[g + '|' + p];
      if(did && App.deck(did)) add(deck, did, s);
    });
    var bySize = {}, longest = null;
    var timed = 0;
    D.games.forEach(function(g){
      var id = g.GameID, x = games[id], s = +g.Duration || (x && !x.over && x.n ? x.sum : 0);
      if(!s) return;
      timed++;
      var sz = +g.Players, b = bySize[sz] = bySize[sz] || {n:0, sum:0, min:s, max:s, rs:0, rn:0};
      b.n++; b.sum += s; b.min = Math.min(b.min, s); b.max = Math.max(b.max, s);
      var rd = parseInt(g.Rounds, 10);
      if(rd >= 1){ b.rs += s / rd; b.rn++; }
      if(!longest || s > longest.s) longest = {s:s, g:g, id:id};
    });
    return {per:per, deck:deck, rec:rec, n:n, games:Object.keys(games).length, timed:timed, bySize:bySize, longest:longest};
  };

   
  /* Spieldauer in Sekunden: gespeichert (Duration) oder Summe der Zugzeiten */
  App.gameDur = function(id){
    var g = App.D.games.filter(function(x){ return x.GameID === id; })[0];
    if(g && +g.Duration) return +g.Duration;
    var s = 0;
    (App.D.turns || []).forEach(function(t){ if(t[0] === id && +t[2] > 0 && +t[2] <= C.TURN_MAX) s += +t[2]; });
    return s;
  };

  App.dmgStats = function(){
    var D = App.D, gm = {}, tracked = {}, inG = {}, P = {}, pair = {}, shared = {};
    D.games.forEach(function(g){ gm[g.GameID] = g; });
    function isDmg(k){ return k === 'dmg' || k === 'poi' || k === 'kill' || String(k).indexOf('cmd') === 0; }   /* ctr/grl/rev = Interaktionen, kein Schaden */
    (D.damage || []).forEach(function(r){ if(gm[r[0]] && isDmg(r[3])) tracked[r[0]] = 1; });
    D.participants.forEach(function(p){ if(tracked[p.GameID]) (inG[p.GameID] = inG[p.GameID] || []).push(p.Player); });
    function pl(n){ return P[n] = P[n] || {games:0, dealt:0, recv:0, kills:0, deaths:0}; }
    function pr(a, b){ var k = a + '|' + b; return pair[k] = pair[k] || {dmg:0, kills:0}; }
    Object.keys(inG).forEach(function(g){
      var ps = inG[g].filter(App.playerExists);
      ps.forEach(function(a){
        pl(a).games++;
        ps.forEach(function(b){ if(a !== b){ var k = a + '|' + b; shared[k] = (shared[k] || 0) + 1; } });
      });
    });
    (D.damage || []).forEach(function(r){
      var g = r[0], f = r[1], t = r[2], k = r[3], n = +r[4] || 0;
      if(!tracked[g] || !App.playerExists(f) || !App.playerExists(t) || f === t) return;
      if(k === 'kill'){ pl(f).kills += n; pl(t).deaths += n; pr(f, t).kills += n; return; }
      if(!isDmg(k)) return;
      if(k === 'poi'){ pr(f, t).dmg += n * C.NEM_POI; return; }   /* Gift-Marken sind kein Schaden: nur fürs Erzfeind-Gewicht */
      pl(f).dealt += n; pl(t).recv += n; pr(f, t).dmg += n;
    });
    function score(a, b){
      var s = shared[a + '|' + b] || 0, x = pair[a + '|' + b];
      if(s < C.NEM_MIN || !x) return 0;
      return (x.dmg + C.NEM_KILL * x.kills) / s;
    }
    var names = Object.keys(P), res = {P:P, games:Object.keys(inG).length, nem:{}, vic:{}, rival:null};
    names.forEach(function(x){
      var bn = null, bv = null;
      names.forEach(function(y){
        if(x === y) return;
        var sn = score(y, x), sv = score(x, y);
        if(sn > 0 && (!bn || sn > bn.s)) bn = {p:y, s:sn};
        if(sv > 0 && (!bv || sv > bv.s)) bv = {p:y, s:sv};
      });
      res.nem[x] = bn; res.vic[x] = bv;
    });
    for(var i = 0; i < names.length; i++) for(var j = i + 1; j < names.length; j++){
      var r2 = score(names[i], names[j]) + score(names[j], names[i]);
      if(r2 > 0 && (!res.rival || r2 > res.rival.s)) res.rival = {a:names[i], b:names[j], s:r2};
    }
    return res;
  };
  App.nemesisOf = function(name){ try { var n = App.dmgStats().nem[name]; return n ? n.p : null; } catch(e){ return null; } };
})();
