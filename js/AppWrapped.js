/* AppWrapped – Halbjahres-Rückblick als Story (wie „Wrapped“).
   Halbjahre: Jan–Jun und Jul–Dez. Ab 1. Juli bzw. 1. Januar 4 Wochen Banner auf der Rangliste, danach im Archiv
   (Spieler & Stats → Rekorde). Admin sieht zusätzlich das laufende Halbjahr als Vorschau.
   Zuerst Folien zur Runde, dann der persönliche Teil (ct_me oder Auswahl), am Ende Bilder zum Teilen.
   App.wrapped.open(key, name): key = "2026-2". ?wrapped=KEY öffnet ihn beim Start (Push-Nachricht). */
(function(){
  var C = App.C, u = App.u, DUR = 6500, BANNER_DAYS = 28, MIN_GAMES = 3;

  /* ---------- Halbjahre ---------- */
  function half(y, h){
    y = +y; h = +h;
    return {y:y, h:h, key:y + '-' + h, from:y + (h === 1 ? '-01-01' : '-07-01'), to:y + (h === 1 ? '-06-30' : '-12-31'),
      label:(h === 1 ? 'Jan–Jun ' : 'Jul–Dez ') + y, end:new Date(h === 1 ? y : y + 1, h === 1 ? 6 : 0, 1).getTime()};
  }
  function byKey(k){ var m = /^(\d{4})-([12])$/.exec(String(k || '')); return m ? half(m[1], m[2]) : null; }
  function current(){ var d = u.today(); return half(d.slice(0, 4), +d.slice(5, 7) <= 6 ? 1 : 2); }
  function gamesIn(H, D){ return (D || App.D).games.filter(function(g){ var d = String(g.Date || '').slice(0, 10); return d >= H.from && d <= H.to; }); }
  /* Abgeschlossene Halbjahre mit Spielen, neuestes zuerst (aus allen Daten, nicht dem Zeitfilter) */
  var LIST = [], CURN = 0;
  function rebuild(){
    var seen = {};
    App.D.games.forEach(function(g){
      var d = String(g.Date || ''); if(d.length < 7) return;
      var k = d.slice(0, 4) + '-' + (+d.slice(5, 7) <= 6 ? 1 : 2);
      seen[k] = (seen[k] || 0) + 1;
    });
    LIST = Object.keys(seen).map(function(k){ var H = byKey(k); H.n = seen[k]; return H; })
      .filter(function(H){ return H.end <= Date.now(); }).sort(function(a, b){ return b.end - a.end; });
    CURN = seen[current().key] || 0;
  }
  App.on('data', rebuild);

  /* ---------- Auswertung ---------- */
  function withD(D, S, fn){
    var D0 = App.D, S0 = App.S;
    try { App.D = D; App.S = S; return fn(); } finally { App.D = D0; App.S = S0; }
  }
  function hdmg(k){ return k === 'dmg' || String(k).indexOf('cmd') === 0; }
  function top(o, min){ var b = null; Object.keys(o).forEach(function(k){ if(o[k] > (min || 0) && (!b || o[k] > o[b])) b = k; }); return b; }
  function ties(o, b){ return Object.keys(o).filter(function(k){ return o[k] === o[b]; }).sort(); }

  function calc(H){
    var D0 = App.D, S0 = App.S, gs = gamesIn(H, D0), ids = {};
    gs.forEach(function(g){ ids[g.GameID] = 1; });
    var Df = Object.assign({}, D0, {games:gs,
      participants:D0.participants.filter(function(p){ return ids[p.GameID]; }),
      turns:(D0.turns || []).filter(function(t){ return ids[t[0]]; }),
      damage:(D0.damage || []).filter(function(r){ return ids[r[0]]; })});
    var Sf = App.computeStats(Df), dm = null, td = null;
    try { dm = withD(Df, Sf, App.dmgStats); } catch(e){}
    try { td = withD(Df, Sf, App.turnData); } catch(e){}
    var R = {H:H, n:gs.length, Df:Df, Sf:Sf, dm:dm, td:td, ids:ids, per:{}};

    /* Zeit, Abende, Runden */
    var secs = 0, timed = 0, nights = {}, longest = null, fastest = null;
    gs.forEach(function(g){
      var s = App.gameDur(g.GameID); if(s){ secs += s; timed++; if(!longest || s > longest.s) longest = {s:s, g:g}; }
      nights[g.Date] = 1;
      var r = parseInt(g.Rounds, 10), w = (Sf.byGame[g.GameID] || []).filter(function(p){ return p.Result === 'win'; })[0];
      if(r >= 1 && w && (!fastest || r < fastest.r)) fastest = {r:r, w:w.Player, g:g};
    });
    R.secs = secs; R.timed = timed; R.nights = Object.keys(nights).length; R.longest = longest; R.fastest = fastest;
    R.rounds = Sf.rTot.games ? Sf.rTot.sum / Sf.rTot.games : 0;

    /* Spieler und Halbjahres-Rangliste (Elo nur aus diesem Halbjahr, wie der Zeitfilter) */
    var act = Object.keys(Sf.P).filter(function(n){ return Sf.P[n].games > 0 && App.playerExists(n); });
    act.sort(function(a, b){ return Sf.P[b].elo - Sf.P[a].elo; });
    var ranked = act.filter(function(n){ return Sf.P[n].games >= C.RANK_MIN; });
    if(!ranked.length) ranked = act.slice();
    R.act = act; R.ranked = ranked; R.champ = ranked[0] || null;

    /* Elo-Reise aus der Gesamtwertung */
    act.forEach(function(n){
      var h = (S0.P[n] || {hist:[]}).hist, start = 1000, pts = [], gain = 0, peak = null;
      for(var i = 0; i < h.length; i++){
        if(ids[h[i].gid]){
          if(!pts.length) pts.push([0, Math.round(h[i].elo - h[i].d)]);
          pts.push([pts.length, Math.round(h[i].elo)]); gain += h[i].d;
          if(peak === null || h[i].elo > peak) peak = h[i].elo;
        } else if(!pts.length) start = h[i].elo;
      }
      R.per[n] = {gain:gain, pts:pts, peak:peak, start:pts.length ? pts[0][1] : Math.round(start), end:pts.length ? pts[pts.length - 1][1] : Math.round(start)};
    });
    var gains = {}; act.forEach(function(n){ gains[n] = R.per[n].gain; });
    R.climber = top(gains, 0);
    var wins = {}; act.forEach(function(n){ wins[n] = Sf.P[n].wins; });
    R.mostWins = top(wins, 0); R.wins = wins;

    /* Decks und Farben */
    var dk = Object.keys(Sf.K).filter(function(id){ return Sf.K[id].games > 0 && App.deck(id); });
    R.decks = dk.length;
    R.topDeck = dk.slice().sort(function(a, b){ return Sf.K[b].games - Sf.K[a].games || Sf.K[b].wins - Sf.K[a].wins; })[0] || null;
    R.bestDeck = dk.filter(function(id){ return Sf.K[id].wins > 0; }).sort(function(a, b){ return Sf.K[b].wins - Sf.K[a].wins || Sf.K[b].wins / Sf.K[b].games - Sf.K[a].wins / Sf.K[a].games; })[0] || null;
    var col = {W:0, U:0, B:0, R:0, G:0}, ident = {}, cn = 0;
    Df.participants.forEach(function(p){
      var d = App.deck(p.DeckID); if(!d) return;
      var k = App.colorKey(d.Colors); cn++;
      k.split('').forEach(function(c){ if(c) col[c]++; });
      if(k) ident[k] = (ident[k] || 0) + 1;
    });
    R.col = col; R.colN = cn; R.ident = top(ident, 0);

    /* Chaos: Salz, NEIN!, Kills, Rache */
    var saltT = {}, saltF = {}, ctr = {}, kills = {}, revs = 0, dealt = {}, poi = 0;
    Df.damage.forEach(function(r){
      var f = r[1], t = r[2], k = r[3], n = +r[4] || 0;
      if(k === 'grl'){ saltT[t] = (saltT[t] || 0) + n; saltF[f] = (saltF[f] || 0) + n; }
      else if(k === 'ctr') ctr[f] = (ctr[f] || 0) + n;
      else if(k === 'kill') kills[f] = (kills[f] || 0) + n;
      else if(k === 'rev') revs += n || 1;
      else if(k === 'poi') poi += n;
      else if(hdmg(k)) dealt[f] = (dealt[f] || 0) + n;
    });
    R.saltT = saltT; R.saltF = saltF; R.ctr = ctr; R.kills = kills; R.revs = revs; R.dealt = dealt; R.poi = poi;
    R.dmgSum = Object.keys(dealt).reduce(function(a, k){ return a + dealt[k]; }, 0);
    R.rival = dm && dm.rival;
    titles(R);
    return R;
  }

  /* Persönliche Werte */
  function me(R, n){
    var Sf = R.Sf, v = Sf.P[n]; if(!v || !v.games) return null;
    var decks = {}, secs = 0, firsts = 0, streak = 0, best = 0;
    Sf.games.forEach(function(g){
      var ps = Sf.byGame[g.GameID] || [], p = ps.filter(function(x){ return x.Player === n; })[0]; if(!p) return;
      decks[p.DeckID] = decks[p.DeckID] || {n:0, w:0}; decks[p.DeckID].n++;
      if(p.Result === 'win'){ decks[p.DeckID].w++; streak++; best = Math.max(best, streak); } else streak = 0;
      secs += App.gameDur(g.GameID);
      if(p.Result === 'win' || p.Result === 'draw') firsts++;
    });
    var dl = Object.keys(decks).filter(function(id){ return App.deck(id); });
    var fav = dl.sort(function(a, b){ return decks[b].n - decks[a].n || decks[b].w - decks[a].w; })[0] || null;
    var tdp = R.td && R.td.per[n];
    return {n:n, v:v, rank:R.ranked.indexOf(n), decks:dl.length, fav:fav, favN:fav ? decks[fav].n : 0, favW:fav ? decks[fav].w : 0,
      secs:secs, best:best, firsts:firsts, turn:tdp && tdp.n ? tdp.sum / tdp.n : 0, turns:tdp ? tdp.n : 0,
      nem:R.dm && R.dm.nem[n], vic:R.dm && R.dm.vic[n], kills:R.kills[n] || 0, salt:R.saltT[n] || 0, salted:R.saltF[n] || 0, ctr:R.ctr[n] || 0,
      per:R.per[n], title:R.title[n]};
  }

  /* Titel: jede Kategorie geht an den Besten, der noch keinen Titel hat */
  function titles(R){
    var Sf = R.Sf, act = R.act, out = {}, M = {};
    function m(name, f){ var o = {}; act.forEach(function(n){ var x = f(n); if(typeof x === 'number' && isFinite(x)) o[n] = x; }); M[name] = o; }
    m('champ', function(n){ return n === R.champ ? 1 : 0; });
    m('kills', function(n){ return R.kills[n] || 0; });
    m('saltF', function(n){ return R.saltF[n] || 0; });
    m('saltT', function(n){ return R.saltT[n] || 0; });
    m('ctr', function(n){ return R.ctr[n] || 0; });
    m('slow', function(n){ var t = R.td && R.td.per[n]; return t && t.n >= 5 ? t.sum / t.n : 0; });
    m('gain', function(n){ return R.per[n].gain; });
    m('fast', function(n){ var t = R.td && R.td.per[n]; return t && t.n >= 5 ? 10000 - t.sum / t.n : 0; });
    m('dealt', function(n){ var g = Sf.P[n].games; return R.dealt[n] ? R.dealt[n] / g : 0; });
    m('decks', function(n){ var d = {}; R.Df.participants.forEach(function(p){ if(p.Player === n) d[p.DeckID] = 1; }); var k = Object.keys(d).length; return k >= 3 ? k : 0; });
    m('wr', function(n){ var v = Sf.P[n]; return v.games >= 3 && v.wins ? v.wins / v.games : 0; });
    m('games', function(n){ return Sf.P[n].games; });
    var T = [
      ['champ', 'Die Krone', function(){ return 'Platz 1 im Halbjahr'; }],
      ['kills', 'Das Fallbeil', function(v){ return v + (v === 1 ? ' Spieler' : ' Spieler') + ' rausgenommen'; }],
      ['saltF', 'Der Salzstreuer', function(v){ return v + '× andere salzig gemacht'; }],
      ['saltT', 'Das Salzfass', function(v){ return v + '× salzig'; }],
      ['ctr', 'Die Mauer', function(v){ return v + '× NEIN!'; }],
      ['slow', 'Die Schnecke', function(v){ return 'Ø ' + App.dur(v) + ' pro Zug'; }],
      ['gain', 'Die Rakete', function(v){ return App.cv.sgn(v) + ' Elo im Halbjahr'; }],
      ['fast', 'Der Blitz', function(v){ return 'Ø ' + App.dur(10000 - v) + ' pro Zug'; }],
      ['dealt', 'Die Kanone', function(v){ return 'Ø ' + Math.round(v) + ' Schaden pro Spiel'; }],
      ['decks', 'Die Bibliothek', function(v){ return v + ' verschiedene Decks'; }],
      ['wr', 'Die Siegmaschine', function(v){ return Math.round(v * 100) + ' % Siege'; }],
      ['games', 'Der Dauerbrenner', function(v){ return v + ' Spiele'; }]
    ];
    T.forEach(function(t){
      var o = M[t[0]], best = null;
      Object.keys(o).forEach(function(n){ if(!out[n] && o[n] > 0 && (!best || o[n] > o[best])) best = n; });
      if(best) out[best] = {t:t[1], s:t[2](o[best])};
    });
    act.forEach(function(n){ if(!out[n]) out[n] = {t:'Die Wundertüte', s:'Unberechenbar wie ein Chaos-Deck'}; });
    R.title = out;
  }

  /* ---------- Folien ---------- */
  function cnt(v, dec, suf){ return '<b class="wrn" data-cnt="' + v + '"' + (dec ? ' data-dec="' + dec + '"' : '') + (suf ? ' data-suf="' + esc(suf) + '"' : '') + '>0</b>'; }
  function av(n, cls){ return '<span class="wrav ' + (cls || '') + '" style="--pc:' + App.pcolor(n) + '">' + App.avatar(n) + '</span>'; }
  function nm(n){ return '<span class="wrnm" style="--pc:' + App.pcolor(n) + '">' + esc(n) + '</span>'; }
  function artOf(id){ var d = App.deck(id); return d && d.Commander ? App.artUrl(App.cmdParts(d.Commander)[0]) : ''; }
  function slide(html, o){ o = o || {}; return {html:html, art:o.art || '', cls:o.cls || '', fin:!!o.fin}; }
  function k(t){ return '<div class="wrk wa">' + t + '</div>'; }
  function hrs(s){ var h = s / 3600; return h >= 10 ? Math.round(h) : Math.round(h * 10) / 10; }
  function tile(ic, label, val, sub, d){
    return '<div class="wrt wa" style="--d:' + (d || 0) + '">' + App.ic(ic) + '<small>' + label + '</small><b>' + val + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>';
  }

  function groupSlides(R){
    var H = R.H, Sf = R.Sf, S = [];
    S.push(slide('<div class="wrlogo wa"><img alt="" src="' + esc(App.cv.logoSrc()) + '"></div>' + k('Rückblick') +
      '<h1 class="wrh wa" style="--d:1">' + esc(H.label) + '</h1><p class="wrp wa" style="--d:2">Euer Commander-Halbjahr in ein paar Folien.<br>Antippen = weiter, gedrückt halten = Pause.</p>', {cls:'intro'}));
    S.push(slide(k('Ihr habt gespielt') + '<div class="wrbig wa" style="--d:1">' + cnt(R.n) + '<span>' + (R.n === 1 ? 'Spiel' : 'Spiele') + '</span></div>' +
      '<div class="wrrow">' +
      (R.secs ? '<div class="wa" style="--d:2">' + cnt(hrs(R.secs), R.secs < 36000 ? 1 : 0) + '<span>Stunden am Tisch</span></div>' : '') +
      '<div class="wa" style="--d:3">' + cnt(R.nights) + '<span>' + (R.nights === 1 ? 'Spiele&shy;abend' : 'Spiele&shy;abende') + '</span></div>' +
      (R.rounds ? '<div class="wa" style="--d:4">' + cnt(Math.round(R.rounds * 10) / 10, 1) + '<span>Ø Runden</span></div>' : '') + '</div>' +
      (R.timed && R.timed < R.n ? '<p class="wrp sm wa" style="--d:5">Stunden aus ' + R.timed + ' von ' + R.n + ' Spielen mit Zeitmessung.</p>' : '')));
    if(R.champ){
      var cv = Sf.P[R.champ], cd = favDeckOf(R, R.champ);
      S.push(slide(k('Champion des Halbjahres') + '<div class="wrhero wa" style="--d:1">' + av(R.champ, 'xl crown') + '</div>' +
        '<h1 class="wrh wa" style="--d:2">' + nm(R.champ) + '</h1>' +
        '<div class="wrrow wa" style="--d:3"><div>' + cnt(Math.round(cv.elo)) + '<span>Halbjahres-Elo</span></div><div>' + cnt(cv.wins) + '<span>' + (cv.wins === 1 ? 'Sieg' : 'Siege') + '</span></div><div>' + cnt(cv.games) + '<span>Spiele</span></div></div>',
        {art:cd ? artOf(cd) : '', cls:'gold'}));
    }
    if(R.ranked.length > 1){
      var mx = Math.max.apply(null, R.ranked.map(function(n){ return Sf.P[n].elo; })), mn = Math.min.apply(null, R.ranked.map(function(n){ return Sf.P[n].elo; }));
      S.push(slide(k('Die Halbjahres-Rangliste') + '<div class="wrrank">' + R.ranked.slice(0, 8).map(function(n, i){
        var v = Sf.P[n], w = mx === mn ? 100 : 35 + 65 * (v.elo - mn) / (mx - mn);
        return '<div class="wrrk wa" style="--d:' + (i + 1) * .6 + ';--pc:' + App.pcolor(n) + '"><span class="p">' + (i + 1) + '</span>' + App.avatar(n, 'xs') +
          '<span class="b"><i style="width:' + w.toFixed(0) + '%"></i><em>' + esc(n) + '</em></span><b>' + Math.round(v.elo) + '</b></div>';
      }).join('') + '</div>' +
        (R.climber && R.climber !== R.champ ? '<p class="wrp wa" style="--d:6">' + App.ic('trendup') + ' Grösster Aufsteiger: ' + nm(R.climber) + ' mit ' + App.cv.sgn(R.per[R.climber].gain) + ' Elo</p>' : '') +
        (R.mostWins && R.mostWins !== R.champ ? '<p class="wrp wa" style="--d:7">' + App.ic('trophy') + ' Meiste Siege: ' + ties(R.wins, R.mostWins).map(nm).join(' & ') + ' (' + R.wins[R.mostWins] + ')</p>' : '')));
    }
    if(R.topDeck){
      var td = App.deck(R.topDeck), tk = Sf.K[R.topDeck], bd = R.bestDeck && R.bestDeck !== R.topDeck ? App.deck(R.bestDeck) : null;
      S.push(slide(k('Meistgespieltes Deck') + '<h1 class="wrh wa" style="--d:1">' + esc(td.Name) + '</h1>' +
        '<p class="wrp wa" style="--d:2">' + esc(App.cmdShort(td.Commander || '')) + ' · von ' + nm(td.Owner) + '</p>' +
        '<div class="wrrow wa" style="--d:3"><div>' + cnt(tk.games) + '<span>Spiele</span></div><div>' + cnt(tk.wins) + '<span>' + (tk.wins === 1 ? 'Sieg' : 'Siege') + '</span></div><div>' + cnt(R.decks) + '<span>Decks im Einsatz</span></div></div>' +
        (bd ? '<div class="wrmini wa" style="--d:5">' + App.ic('trophy') + '<span><small>Erfolgreichstes Deck</small><b>' + esc(bd.Name) + '</b> · ' + Sf.K[R.bestDeck].wins + ' Siege · ' + esc(bd.Owner) + '</span></div>' : ''),
        {art:artOf(R.topDeck)}));
    }
    if(R.colN){
      var NM = {W:'Weiss', U:'Blau', B:'Schwarz', R:'Rot', G:'Grün'}, cs = Object.keys(R.col).sort(function(a, b){ return R.col[b] - R.col[a]; });
      S.push(slide(k('Eure Farben') + (R.ident ? '<h1 class="wrh wa" style="--d:1">' + esc(App.colorName(R.ident) || R.ident) + '</h1><p class="wrp wa" style="--d:2">war die häufigste Farbkombination</p>' : '') +
        '<div class="wrcols">' + cs.map(function(c, i){
          var p = R.col[c] / R.colN;
          return '<div class="wa" style="--d:' + (3 + i * .5) + '"><span class="dot ' + c + '"></span><span class="l">' + NM[c] + '</span><span class="b"><i class="c' + c + '" style="width:' + Math.round(p * 100) + '%"></i></span><b>' + Math.round(p * 100) + ' %</b></div>';
        }).join('') + '</div><p class="wrp sm wa" style="--d:6">Anteil der Spiele, in denen die Farbe im Deck war.</p>'));
    }
    var rec = [];
    if(R.longest) rec.push(tile('mountain', 'Längstes Spiel', App.gdur(R.longest.s), App.cv.fdate(R.longest.g.Date), 1));
    if(R.fastest) rec.push(tile('rocket', 'Schnellster Sieg', R.fastest.r + (R.fastest.r === 1 ? ' Runde' : ' Runden'), esc(R.fastest.w), 2));
    if(R.td && R.td.rec) rec.push(tile('snail', 'Längster Zug', App.dur(R.td.rec.s), esc(R.td.rec.p) + ' · Runde ' + R.td.rec.r, 3));
    if(R.dmgSum) rec.push(tile('burst', 'Schaden verteilt', R.dmgSum, R.poi ? R.poi + ' Gift-Marken dazu' : '', 4));
    if(rec.length) S.push(slide(k('Rekorde') + '<div class="wrtiles">' + rec.join('') + '</div>'));
    var ch = [], b;
    if((b = top(R.saltT))) ch.push(tile('salt', 'Salzfass', ties(R.saltT, b).map(esc).join(' & '), R.saltT[b] + '× salzig', 1));
    if((b = top(R.saltF))) ch.push(tile('target', 'Salzstreuer', ties(R.saltF, b).map(esc).join(' & '), R.saltF[b] + '× Salz verursacht', 2));
    if((b = top(R.ctr))) ch.push(tile('nein', 'NEIN!-Meister', ties(R.ctr, b).map(esc).join(' & '), R.ctr[b] + '× gecountert', 3));
    if((b = top(R.kills))) ch.push(tile('skull', 'Meiste Kills', ties(R.kills, b).map(esc).join(' & '), R.kills[b] + ' rausgenommen', 4));
    if(R.revs) ch.push(tile('swords', 'Rache ist süss', R.revs + '×', 'Rache genommen', 5));
    if(ch.length) S.push(slide(k('Chaos am Tisch') + '<div class="wrtiles">' + ch.join('') + '</div>', {cls:'mag'}));
    if(R.rival){
      S.push(slide(k('Rivalen des Halbjahres') + '<div class="wrvs"><div class="wa" style="--d:1">' + av(R.rival.a, 'lg') + nm(R.rival.a) + '</div><b class="wa" style="--d:2">VS</b><div class="wa" style="--d:3">' + av(R.rival.b, 'lg') + nm(R.rival.b) + '</div></div>' +
        '<p class="wrp wa" style="--d:4">Niemand hat sich gegenseitig so viel Schaden zugefügt.</p>', {cls:'mag'}));
    }
    return S;
  }
  function favDeckOf(R, n){
    var c = {}, b = null;
    R.Df.participants.forEach(function(p){ if(p.Player === n && App.deck(p.DeckID)) c[p.DeckID] = (c[p.DeckID] || 0) + 1; });
    Object.keys(c).forEach(function(id){ if(!b || c[id] > c[b]) b = id; });
    return b;
  }

  function personalSlides(R, n){
    var x = me(R, n), S = [];
    if(!x){
      S.push(slide(k('Und du?') + '<div class="wrhero wa" style="--d:1">' + av(n, 'xl') + '</div><h1 class="wrh wa" style="--d:2">' + nm(n) + '</h1>' +
        '<p class="wrp wa" style="--d:3">In diesem Halbjahr hast du kein Spiel eingetragen. Nächstes Mal bist du dabei!</p>'));
      return S;
    }
    var v = x.v, fd = x.fav && App.deck(x.fav);
    S.push(slide(k('Und jetzt zu dir') + '<div class="wrhero wa" style="--d:1">' + av(n, 'xl') + '</div><h1 class="wrh wa" style="--d:2">' + nm(n) + '</h1>' +
      '<div class="wrrow wa" style="--d:3"><div>' + cnt(v.games) + '<span>Spiele</span></div><div>' + cnt(v.wins) + '<span>' + (v.wins === 1 ? 'Sieg' : 'Siege') + '</span></div><div>' + cnt(Math.round(v.wins / v.games * 100), 0, ' %') + '<span>Siegquote</span></div></div>' +
      '<p class="wrp wa" style="--d:4">' + (x.rank >= 0 ? 'Platz <b>' + (x.rank + 1) + '</b> von ' + R.ranked.length + ' in der Halbjahres-Rangliste' : 'Neu dabei: noch nicht in der Halbjahres-Rangliste') +
      (x.secs ? ' · ' + String(hrs(x.secs)).replace('.', ',') + ' Stunden gespielt' : '') + (x.best > 1 ? ' · ' + x.best + ' Siege in Folge' : '') + '</p>', {cls:'me'}));
    if(fd) S.push(slide(k('Dein Lieblingsdeck') + '<h1 class="wrh wa" style="--d:1">' + esc(fd.Name) + '</h1><p class="wrp wa" style="--d:2">' + esc(App.cmdShort(fd.Commander || '')) + (fd.Owner !== n ? ' · von ' + esc(fd.Owner) : '') + '</p>' +
      '<div class="wrrow wa" style="--d:3"><div>' + cnt(x.favN) + '<span>' + (x.favN === 1 ? 'Spiel' : 'Spiele') + '</span></div><div>' + cnt(x.favW) + '<span>' + (x.favW === 1 ? 'Sieg' : 'Siege') + '</span></div><div>' + cnt(x.decks) + '<span>' + (x.decks === 1 ? 'Deck' : 'Decks') + ' gespielt</span></div></div>',
      {art:artOf(x.fav), cls:'me'}));
    if(x.nem || x.vic){
      S.push(slide(k('Freund und Feind') + '<div class="wrvs">' +
        (x.nem ? '<div class="wa" style="--d:1"><small>' + App.ic('nemesis') + ' Dein Erzfeind</small>' + av(x.nem.p, 'lg') + nm(x.nem.p) + '</div>' : '') +
        (x.vic ? '<div class="wa" style="--d:2"><small>' + App.ic('grave') + ' Dein Lieblingsopfer</small>' + av(x.vic.p, 'lg') + nm(x.vic.p) + '</div>' : '') + '</div>' +
        '<p class="wrp sm wa" style="--d:3">Gemessen an Schaden und Kills pro gemeinsamem Spiel.</p>', {cls:'me'}));
    }
    var fun = [];
    if(x.turns) fun.push(tile('clock', 'Ø Zugzeit', App.dur(x.turn), x.turns + ' Züge', 1));
    if(x.kills) fun.push(tile('skull', 'Rausgenommen', x.kills, x.kills === 1 ? 'Spieler' : 'Spieler', 2));
    if(x.ctr) fun.push(tile('nein', 'NEIN!', x.ctr + '×', 'gecountert', 3));
    if(x.salt) fun.push(tile('salt', 'Salzig', x.salt + '×', 'wegen anderen', 4));
    if(x.salted) fun.push(tile('target', 'Salz gestreut', x.salted + '×', 'andere salzig gemacht', 5));
    if(fun.length) S.push(slide(k('Deine Spielweise') + '<div class="wrtiles">' + fun.join('') + '</div>', {cls:'me'}));
    if(x.per && x.per.pts.length > 1){
      S.push(slide(k('Deine Elo-Reise') + '<div class="wrbig wa" style="--d:1"><b class="wrn ' + (x.per.gain >= 0 ? 'up' : 'dn') + '">' + App.cv.sgn(x.per.gain) + '</b><span>Elo im Halbjahr</span></div>' +
        '<div class="wrchart wa" style="--d:2">' + App.lineChart([{name:n, color:App.pcolor(n), pts:x.per.pts, w:4}], {h:200, base:1000, xl:function(i){ return i ? 'Spiel ' + i : 'Start'; }}) + '</div>' +
        '<p class="wrp wa" style="--d:3">Von ' + x.per.start + ' auf ' + x.per.end + (x.per.peak ? ' · Höchststand ' + Math.round(x.per.peak) : '') + '</p>', {cls:'me'}));
    }
    S.push(slide(k('Dein Titel für ' + esc(R.H.label)) + '<div class="wrhero wa" style="--d:1">' + av(n, 'xl') + '</div>' +
      '<h1 class="wrh wrtitle wa" style="--d:2.5">' + esc(x.title.t) + '</h1><p class="wrp wa" style="--d:3.5">' + esc(x.title.s) + '</p>', {cls:'mag', art:fd ? artOf(x.fav) : ''}));
    return S;
  }

  function finalSlide(R, n){
    var others = R.act.filter(function(p){ return p !== n; });
    return slide(k('Das war ' + esc(R.H.label)) + '<h1 class="wrh wa" style="--d:1">Teilen?</h1>' +
      '<div class="wrbtns wa" style="--d:2">' +
      (n && me(R, n) ? '<button type="button" class="btn" data-wr="me">' + App.ic('share','cur') + ' Mein Rückblick als Bild</button>' : '') +
      '<button type="button" class="btn' + (n && me(R, n) ? ' sec' : '') + '" data-wr="group">' + App.ic('users','cur') + ' Gruppen-Rückblick als Bild</button>' +
      '<button type="button" class="btn sec" data-wr="again">' + App.ic('undo','cur') + ' Nochmal ansehen</button></div>' +
      (others.length ? '<div class="wrsub wa" style="--d:3">Rückblick von anderen ansehen</div><div class="wrchips wa" style="--d:3.5">' + others.map(function(p){
        return '<button type="button" data-wrp="' + esc(p) + '">' + App.avatar(p, 'xs') + esc(p) + '</button>';
      }).join('') + '</div>' : ''), {fin:true});
  }
  function pickSlide(R){
    return slide(k('Und jetzt zu dir') + '<h1 class="wrh wa" style="--d:1">Wer bist du?</h1><p class="wrp wa" style="--d:2">Wähle deinen Namen für deinen persönlichen Rückblick.</p>' +
      '<div class="wrchips big wa" style="--d:3">' + R.act.map(function(p){ return '<button type="button" data-wrp="' + esc(p) + '">' + App.avatar(p, 'xs') + esc(p) + '</button>'; }).join('') + '</div>' +
      '<div class="wrbtns wa" style="--d:4"><button type="button" class="btn sec" data-wr="group">' + App.ic('users','cur') + ' Gruppen-Rückblick als Bild</button></div>', {fin:true});
  }

  /* ---------- Story-Ansicht ---------- */
  var V = null, EL = null, LOOP = false;
  function el(){
    if(EL) return EL;
    EL = document.createElement('div'); EL.id = 'wr';
    EL.innerHTML = '<div class="wrart"></div><div class="wrglow"></div><div class="wrbars"></div><div class="wrtop"><span class="wrlab"></span><button type="button" class="wrx" aria-label="Schliessen">✕</button></div><div class="wrs"></div>';
    document.body.appendChild(EL);
    EL.querySelector('.wrx').onclick = function(){ close(); };
    var down = 0, sx = 0;
    EL.addEventListener('pointerdown', function(e){
      if(e.target.closest('button,a,input,select')) return;
      down = Date.now(); sx = e.clientX; if(V) V.paused = true;
    });
    EL.addEventListener('pointerup', function(e){
      if(!down || !V) return;
      var held = Date.now() - down; down = 0; V.paused = false; V.t0 = Date.now() - V.el;
      if(held > 300) return;
      if(sx < window.innerWidth * .3) go(V.i - 1); else go(V.i + 1);
    });
    EL.addEventListener('pointercancel', function(){ down = 0; if(V){ V.paused = false; V.t0 = Date.now() - V.el; } });
    EL.addEventListener('click', function(e){
      var b = e.target.closest('[data-wr],[data-wrp]'); if(!b || !V) return;
      var a = b.getAttribute('data-wr'), p = b.getAttribute('data-wrp');
      if(p !== null) return person(p);
      if(a === 'again') return go(0);
      if(a === 'me') return shareCard(V.R, V.n);
      if(a === 'group') return shareCard(V.R, null);
    });
    return EL;
  }
  function reduced(){ try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e){ return false; } }
  function open(key, who){
    var H = byKey(key); if(!H) return;
    if(!App.S) return App.toast('Daten werden noch geladen …');
    var R = calc(H);
    if(!R.n) return App.toast('In diesem Halbjahr gibt es keine Spiele.');
    var n = who || (App.me && App.me());
    if(n && R.act.indexOf(n) < 0 && !App.playerExists(n)) n = null;
    var e = el();
    V = {R:R, n:n, g:groupSlides(R), i:0, t0:Date.now(), el:0, paused:false};
    build();
    e.classList.add('on'); document.documentElement.classList.add('wron');
    e.querySelector('.wrlab').textContent = (H.end > Date.now() ? '' : 'Rückblick ') + H.label + (H.end > Date.now() ? ' · Zwischenstand' : '');
    App.layers.push('wr', close);
    seen(H.key);
    show(0);
    if(!LOOP){ LOOP = true; loop(); }
  }
  function build(){
    var R = V.R;
    V.slides = V.g.concat(V.n ? personalSlides(R, V.n).concat([finalSlide(R, V.n)]) : [pickSlide(R)]);
    EL.querySelector('.wrbars').innerHTML = V.slides.map(function(){ return '<i><b></b></i>'; }).join('');
  }
  function person(p){
    if(!V) return;
    V.n = p; build(); show(V.g.length);
  }
  function close(){
    if(!V) return;
    V = null;
    EL.classList.remove('on'); document.documentElement.classList.remove('wron');
    EL.querySelector('.wrs').innerHTML = '';
    App.layers.drop('wr');
    if(App.cur === 'dash') App.refreshTab('dash');
  }
  function go(i){
    if(!V) return;
    if(i < 0) i = 0;
    if(i >= V.slides.length) return;   /* letzte Folie bleibt stehen */
    show(i);
  }
  function show(i){
    var s = V.slides[i], box = EL.querySelector('.wrs');
    V.i = i; V.t0 = Date.now(); V.el = 0;
    $$('.wrbars i', EL).forEach(function(b, k){ b.firstChild.style.width = k < i ? '100%' : '0%'; });
    EL.className = 'on ' + s.cls;
    var art = EL.querySelector('.wrart');
    art.style.backgroundImage = s.art ? "url('" + String(s.art).replace(/'/g, '%27') + "')" : '';
    art.classList.toggle('has', !!s.art);
    box.innerHTML = '<div class="wrc">' + s.html + '</div>';
    box.scrollTop = 0;
    count(box);
  }
  function count(box){
    var els = $$('[data-cnt]', box), t0 = Date.now(), ms = reduced() ? 0 : 1100;
    function fmt(e, p){
      var v = +e.getAttribute('data-cnt'), d = +(e.getAttribute('data-dec') || 0), x = v * p;
      return (d ? x.toFixed(d) : String(Math.round(x))).replace('.', ',') + (e.getAttribute('data-suf') || '');
    }
    (function step(){
      var p = ms ? Math.min(1, (Date.now() - t0 - 250) / ms) : 1; p = Math.max(0, p);
      var ease = 1 - Math.pow(1 - p, 3);
      els.forEach(function(e){ e.textContent = fmt(e, ease); });
      if(p < 1 && V) requestAnimationFrame(step);
    })();
  }
  function loop(){
    if(!V){ LOOP = false; return; }
    var s = V.slides[V.i], bar = EL.querySelectorAll('.wrbars i')[V.i];
    if(!V.paused && !s.fin){
      V.el = Date.now() - V.t0;
      if(bar) bar.firstChild.style.width = Math.min(100, V.el / DUR * 100) + '%';
      if(V.el >= DUR) go(V.i + 1);
    } else if(s.fin && bar) bar.firstChild.style.width = '100%';
    requestAnimationFrame(loop);
  }
  document.addEventListener('keydown', function(e){
    if(!V) return;
    if(e.key === 'ArrowRight' || e.key === ' ') go(V.i + 1);
    else if(e.key === 'ArrowLeft') go(V.i - 1);
  });

  /* ---------- Bilder zum Teilen ---------- */
  function shareCard(R, n){
    var cv = App.cv, H = R.H;
    if(V) V.paused = true;
    var resume = function(){ if(V){ V.paused = false; V.t0 = Date.now() - V.el; } };
    var x = n ? me(R, n) : null;
    App.share.preview(function(){ return n ? drawMe(R, x) : drawGroup(R); },
      'rueckblick-' + H.key + (n ? '-' + String(n).toLowerCase().replace(/[^a-z0-9]+/g, '') : '') + '.png',
      n ? 'Mein Commander-Rückblick ' + H.label + ': ' + x.title.t : 'Unser Commander-Rückblick ' + H.label, resume);
  }
  function head(c, im, R, sub){
    var cv = App.cv;
    cv.brand(c, im.logo, 56, 48, null);
    cv.text(c, 'RÜCKBLICK ' + R.H.label.toUpperCase(), cv.W - 56, 86, {px:28, wt:700, f:cv.HF, col:cv.MG, al:'right', ls:2});
    if(sub) cv.text(c, sub, 56, 160, {px:30, wt:500, col:cv.MUT});
  }
  function artTop(c, img, h){
    var cv = App.cv;
    if(!img) return;
    cv.cover(c, img, 0, 0, cv.W, h, .25);
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(6,8,12,.75)'); g.addColorStop(.4, 'rgba(6,8,12,.35)'); g.addColorStop(1, cv.BG);
    c.fillStyle = g; c.fillRect(0, 0, cv.W, h);
  }
  function stat(c, x, y, w, h, val, lab, col){
    var cv = App.cv;
    cv.box(c, x, y, w, h, 22, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.08)');
    cv.text(c, val, x + w / 2, y + h * .56, {px:58, wt:700, f:cv.HF, col:col || cv.TXT, al:'center', max:w - 30});
    cv.text(c, lab.toUpperCase(), x + w / 2, y + h * .84, {px:20, wt:600, col:cv.MUT, al:'center', ls:2, max:w - 20});
  }
  function drawMe(R, x){
    var cv = App.cv, c0 = cv.canvas(), c = c0.getContext('2d'), n = x.n, col = App.pcolor(n);
    var need = {logo:cv.logoSrc()}; if(x.fav) need.art = artOf(x.fav);
    var s = App.avatarSrc(n); if(s) need.av = s;
    ['nem', 'vic'].forEach(function(k){ if(x[k]){ var q = App.avatarSrc(x[k].p); if(q) need[k] = q; } });
    return cv.loadAll(need).then(function(im){
      var W = cv.W, H = cv.H, fd = x.fav && App.deck(x.fav);
      cv.bg(c, W, H); artTop(c, im.art, 640);
      head(c, im, R);
      cv.avatar(c, n, im.av, W / 2, 360, 120);
      cv.text(c, n, W / 2, 580, {px:110, wt:700, f:cv.HF, col:cv.mix(col, .82), al:'center', glow:cv.alpha(col, .55), gb:26, max:W - 120});
      c.font = '700 40px ' + cv.HF;
      var tw = Math.min(W - 160, c.measureText(x.title.t.toUpperCase()).width + 80);
      cv.box(c, (W - tw) / 2, 616, tw, 68, 34, cv.MG);
      cv.text(c, x.title.t.toUpperCase(), W / 2, 662, {px:40, wt:700, f:cv.HF, col:'#fff', al:'center', ls:3, max:tw - 40});
      cv.text(c, x.title.s, W / 2, 728, {px:28, wt:500, col:cv.TXT, al:'center', max:W - 160});
      var v = x.v, bw = (W - 112 - 32) / 3, y = 780;
      stat(c, 56, y, bw, 150, String(v.games), 'Spiele');
      stat(c, 56 + bw + 16, y, bw, 150, String(v.wins), v.wins === 1 ? 'Sieg' : 'Siege');
      stat(c, 56 + 2 * (bw + 16), y, bw, 150, Math.round(v.wins / v.games * 100) + '%', 'Siegquote');
      y += 166;
      stat(c, 56, y, bw, 150, x.rank >= 0 ? '#' + (x.rank + 1) : 'Neu', 'Rang');
      stat(c, 56 + bw + 16, y, bw, 150, x.per && x.per.pts.length > 1 ? cv.sgn(x.per.gain) : '–', 'Elo', x.per && x.per.gain > 0 ? '#3dffa2' : x.per && x.per.gain < 0 ? '#ff4d6d' : null);
      stat(c, 56 + 2 * (bw + 16), y, bw, 150, x.secs ? String(hrs(x.secs)).replace('.', ',') + ' h' : '–', 'Gespielt');
      y += 182;
      var cells = [];
      if(fd) cells.push(['Lieblingsdeck', fd.Name, null]);
      if(x.nem) cells.push(['Erzfeind', x.nem.p, 'nem']);
      if(x.vic) cells.push(['Lieblingsopfer', x.vic.p, 'vic']);
      if(cells.length){
        var gw = (W - 112 - (cells.length - 1) * 16) / cells.length;
        cells.forEach(function(q, i){
          var gx = 56 + i * (gw + 16);
          cv.box(c, gx, y, gw, 160, 22, 'rgba(255,255,255,.05)', 'rgba(255,59,212,.25)');
          cv.text(c, q[0].toUpperCase(), gx + 24, y + 44, {px:20, wt:600, col:cv.MUT, ls:2, max:gw - 48});
          if(q[2]){
            cv.avatar(c, q[1], im[q[2]], gx + 52, y + 106, 28);
            cv.text(c, q[1], gx + 96, y + 120, {px:42, wt:700, f:cv.HF, col:cv.mix(App.pcolor(q[1]), .82), max:gw - 120});
          } else cv.text(c, q[1], gx + 24, y + 116, {px:38, wt:700, f:cv.HF, col:cv.TXT, max:gw - 48});
        });
      }
      return c0;
    });
  }
  function drawGroup(R){
    var cv = App.cv, c0 = cv.canvas(), c = c0.getContext('2d'), Sf = R.Sf;
    var need = {logo:cv.logoSrc()}; if(R.topDeck) need.art = artOf(R.topDeck);
    R.ranked.slice(0, 6).forEach(function(n){ var s = App.avatarSrc(n); if(s) need['av:' + n] = s; });
    return cv.loadAll(need).then(function(im){
      var W = cv.W, H = cv.H;
      cv.bg(c, W, H); artTop(c, im.art, 560);
      head(c, im, R);
      cv.text(c, 'UNSER HALBJAHR', 56, 230, {px:100, wt:700, f:cv.HF, col:cv.TXT, glow:'rgba(0,224,255,.45)', gb:24, max:W - 112});
      if(R.topDeck){ var td = App.deck(R.topDeck); cv.text(c, 'Meistgespielt: ' + td.Name + ' (' + td.Owner + ')', 58, 284, {px:28, wt:500, col:cv.TXT, max:W - 116}); }
      var bw = (W - 112 - 32) / 3, y = 330;
      stat(c, 56, y, bw, 160, String(R.n), 'Spiele');
      stat(c, 56 + bw + 16, y, bw, 160, R.secs ? String(hrs(R.secs)).replace('.', ',') : '–', 'Stunden');
      stat(c, 56 + 2 * (bw + 16), y, bw, 160, String(R.nights), R.nights === 1 ? 'Abend' : 'Abende');
      y = 540;
      if(R.champ){
        var col = App.pcolor(R.champ);
        cv.box(c, 56, y, W - 112, 190, 26, cv.alpha(col, .1), cv.alpha(col, .5));
        cv.avatar(c, R.champ, im['av:' + R.champ], 160, y + 95, 66);
        cv.text(c, 'CHAMPION', 262, y + 70, {px:26, wt:700, f:cv.HF, col:'#ffd23b', ls:4});
        cv.text(c, R.champ, 260, y + 148, {px:88, wt:700, f:cv.HF, col:cv.mix(col, .82), glow:cv.alpha(col, .5), gb:22, max:W - 520});
        cv.text(c, Math.round(Sf.P[R.champ].elo) + ' Elo', W - 90, y + 110, {px:44, wt:700, f:cv.HF, col:cv.CY, al:'right'});
        cv.text(c, Sf.P[R.champ].wins + ' Siege', W - 90, y + 150, {px:26, wt:500, col:cv.MUT, al:'right'});
      }
      y += 220;
      var rest = R.ranked.slice(1, 6), rh = Math.min(96, (H - 60 - y) / Math.max(1, rest.length));
      rest.forEach(function(n, i){
        var ry = y + i * rh, cy = ry + rh / 2, col = App.pcolor(n);
        if(i % 2 === 0) cv.box(c, 40, ry + 3, W - 80, rh - 6, 18, 'rgba(255,255,255,.035)');
        cv.text(c, String(i + 2), 100, cy + 12, {px:34, wt:700, f:cv.HF, col:cv.MUT, al:'center'});
        cv.avatar(c, n, im['av:' + n], 180, cy, Math.min(30, rh * .32));
        cv.text(c, n, 236, cy + 14, {px:Math.min(44, rh * .46), wt:700, f:cv.HF, col:cv.mix(col, .82), max:520});
        cv.text(c, Math.round(Sf.P[n].elo) + ' Elo', W - 80, cy + 12, {px:34, wt:700, f:cv.HF, col:cv.TXT, al:'right'});
      });
      return c0;
    });
  }

  /* ---------- Banner auf der Rangliste, Archiv-Karte, Gesehen-Merker ---------- */
  function gone(){ return App.store.json('ct_wrx', []) || []; }
  function seen(k){ var a = gone(); if(a.indexOf(k) < 0){ a.push(k); App.store.setJson('ct_wrx', a.slice(-10)); } }
  function bannerHalf(){
    var now = Date.now(), x = gone();
    for(var i = 0; i < LIST.length; i++){
      var H = LIST[i];
      if(now >= H.end && now - H.end < BANNER_DAYS * 86400000 && H.n >= MIN_GAMES && x.indexOf(H.key) < 0) return H;
    }
    return null;
  }
  App.on('rendered', function(id, sec){
    if(id !== 'dash' || !sec) return;
    var H = bannerHalf(); if(!H) return;
    var b = document.createElement('div');
    b.className = 'wrban';
    b.innerHTML = '<span class="wrbi">' + App.ic('gift','cur') + '</span><span class="wrbt"><small>Rückblick ' + esc(H.label) + '</small><b>Euer Halbjahr ist da</b><span>' + H.n + ' Spiele · Wer war Champion?</span></span>' +
      '<button type="button" class="btn" data-wropen="' + H.key + '">Ansehen</button><button type="button" class="wrbx" data-wrx="' + H.key + '" aria-label="Ausblenden">✕</button>';
    sec.insertBefore(b, sec.firstChild);
  });
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    var o = e.target.closest('[data-wropen]');
    if(o) return open(o.getAttribute('data-wropen'));
    var x = e.target.closest('[data-wrx]');
    if(x){ seen(x.getAttribute('data-wrx')); var b = x.closest('.wrban'); if(b) b.remove(); }
  });
  App.pcard(5, function(){
    var cur = current(), curN = CURN, rows = LIST.map(function(H){
      return '<button type="button" class="wrarc" data-wropen="' + H.key + '"><span class="wrbi">' + App.ic('gift','cur') + '</span><span class="t"><b>' + esc(H.label) + '</b><small>' + H.n + (H.n === 1 ? ' Spiel' : ' Spiele') + '</small></span><span class="mut">›</span></button>';
    });
    if(App.isAdmin && curN) rows.unshift('<button type="button" class="wrarc pre" data-wropen="' + cur.key + '"><span class="wrbi">' + App.ic('hourglass','cur') + '</span><span class="t"><b>' + esc(cur.label) + ' · Zwischenstand</b><small>' + curN + (curN === 1 ? ' Spiel' : ' Spiele') + ' · Vorschau nur für Admin</small></span><span class="mut">›</span></button>');
    return '<div class="card"><h2>' + App.ic('gift') + ' Rückblicke</h2>' + (rows.length ? '<div class="wrarcs">' + rows.join('') + '</div>' :
      '<div class="empty">Der erste Rückblick erscheint am ' + (cur.h === 1 ? '1. Juli ' + cur.y : '1. Januar ' + (cur.y + 1)) + ' für ' + esc(cur.label) + '.</div>') + '</div>';
  }, null, 'r');
  App.on('admin', function(){ App.refreshTab('players'); });

  /* Push-Nachricht / Link: ?wrapped=KEY */
  App.wrapped = {open:open, list:function(){ return LIST.slice(); }, current:current};
  function fromUrl(){
    try {
      var q = new URLSearchParams(location.search), k = q.get('wrapped');
      if(!byKey(k)) return;
      q.delete('wrapped');
      history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
      var t = setInterval(function(){ if(App.S && App.dataReady){ clearInterval(t); open(k); } }, 300);
      setTimeout(function(){ clearInterval(t); }, 20000);
    } catch(e){}
  }
  fromUrl();
  if('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', function(e){
    var d = e.data || {};
    if(d.t === 'wrapped' && byKey(d.key)) open(d.key);
  });
})();
