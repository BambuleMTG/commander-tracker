(function(){
  var u = App.u, chart = null, range = null, open = {}, libState = 0;
  
  /* Gewertet erst ab C.RANK_MIN Spielen; wer weniger hat, steht unter „Neu dabei“.
     Hat noch niemand genug Spiele (neue Datenbank), werden alle gewertet. */
  function ranked(){
    var all = Object.keys(App.S.P).map(function(k){ return [k, App.S.P[k]]; })
      .filter(function(e){ return e[1].games > 0; })
      .sort(function(a, b){ return b[1].elo - a[1].elo; });
    var min = App.C.RANK_MIN, r = all.filter(function(e){ return e[1].games >= min; });
    if(!r.length) return {r:all, nw:[]};
    return {r:r, nw:all.filter(function(e){ return e[1].games < min; })};
  }
  function left(v){ var k = App.C.RANK_MIN - v.games; return 'noch ' + k + (k === 1 ? ' Spiel' : ' Spiele') + ' bis zur Wertung'; }
  function newbies(nw){
    if(!nw.length) return '';
    return '<div class="card"><h2>Neu dabei</h2>' + nw.map(function(e){
      var n = e[0], v = e[1];
      return '<div class="mr nw" data-prof="' + esc(n) + '"><div class="mrh"><span class="mrk">' + App.ic('sparkles', 'cur') + '</span>' +
        '<div class="mrn"><b>' + App.avatar(n, 'xs') + esc(n) + '</b><small>' + v.wins + ' von ' + v.games + (v.games === 1 ? ' Spiel' : ' Spielen') + ' gewonnen · ' + left(v) + '</small>' +
        '<div style="margin-top:4px">' + App.form(v.form) + '</div></div>' +
        '<div class="mre"><b>' + Math.round(v.elo) + '</b><small>Elo</small></div><span class="chev">›</span></div></div>';
    }).join('') + '</div>';
  }
  function stats(){
    var S = App.S, D = App.D, sizes = {};
    S.games.forEach(function(g){ sizes[g.Players] = (sizes[g.Players] || 0) + 1; });
    var top = Object.keys(sizes).sort(function(a, b){ return sizes[b] - sizes[a]; })[0];
    return '<div class="dstats">' +
      '<div><b>' + S.games.length + '</b><span>Spiele</span></div>' +
      '<div><b>' + D.players.length + '</b><span>Spieler</span></div>' +
      '<div><b>' + D.decks.length + '</b><span>Decks</span></div>' +
      '<div><b>' + (S.rTot.games ? (S.rTot.sum / S.rTot.games).toFixed(1) : '–') + '</b><span>Ø Runden</span></div>' +
      '<div><b>' + (top ? top + 'er' : '–') + '</b><span>Häufigste Grösse</span></div></div>';
  }
  function medal(i){ return App.medal(i + 1) || '<span class="mut" style="font-size:14px">' + (i + 1) + '</span>'; }
  function table(r, nw){
    return '<div class="card"><h2>Rangliste</h2><table><tr><th></th><th>Spieler</th><th class="n">Elo</th><th class="n">Spiele</th>' +
      '<th class="n">Siege</th><th class="n">Siegquote</th><th class="n x" title="Erwartung bei Gleichstand, z. B. 25 % im 4er">Erwartet</th>' +
      '<th class="n x">Δ</th><th class="n" title="100 % = immer Erster, 0 % = immer Letzter, 50 % = Zufallswert">Platz-Score</th><th>Form</th></tr>' +
      (r.map(function(e, i){
        var n = e[0], v = e[1], wr = v.wins / v.games, ex = v.exp / v.games;
        return '<tr><td class="rk">' + medal(i) + '</td><td><span class="plink" data-prof="' + esc(n) + '">' + App.avatar(n, 'xs') + '<b>' + esc(n) + '</b></span></td>' +
          '<td class="n"><b style="font-size:16px">' + Math.round(v.elo) + '</b></td><td class="n">' + v.games + '</td>' +
          '<td class="n">' + v.wins + '</td><td class="n">' + u.pct(wr) + App.bar(wr) + '</td><td class="n mut x">' + u.pct(ex) + '</td>' +
          '<td class="n x ' + (wr >= ex ? 'pos' : 'neg') + '">' + u.sign(wr - ex) + '</td><td class="n">' + App.score(v) + '</td>' +
          '<td>' + App.form(v.form) + '</td></tr>';
      }).join('') || '<tr><td colspan="10" class="empty">Noch keine Spiele eingetragen.</td></tr>') +
      (nw && nw.length ? '<tr class="nwh"><td></td><td colspan="9">Neu dabei · in der Rangliste ab ' + App.C.RANK_MIN + ' Spielen</td></tr>' + nw.map(function(e){
        var n = e[0], v = e[1], wr = v.wins / v.games;
        return '<tr class="nw"><td class="rk">' + App.ic('sparkles', 'cur') + '</td><td><span class="plink" data-prof="' + esc(n) + '">' + App.avatar(n, 'xs') + '<b>' + esc(n) + '</b></span></td>' +
          '<td class="n">' + Math.round(v.elo) + '</td><td class="n">' + v.games + '</td><td class="n">' + v.wins + '</td><td class="n">' + u.pct(wr) + '</td>' +
          '<td class="n mut x"></td><td class="n x"></td><td class="n">' + App.score(v) + '</td><td>' + App.form(v.form) + '</td></tr>';
      }).join('') : '') + '</table></div>';
  }
  function list(r){
    if(!r.length) return '<div class="card"><div class="empty">Noch keine Spiele eingetragen.</div></div>';
    var n0 = r[0][0];
    return '<div class="card rlist"><div class="mr top' + (open[n0] ? ' open' : '') + '" data-mr="' + esc(n0) + '">' + hero(r, true) + det(n0, r[0][1]) + '</div>' +
      (r.slice(1).map(function(e, k){
      var i = k + 1, n = e[0], v = e[1], wr = v.wins / v.games;
      return '<div class="mr' + (open[n] ? ' open' : '') + '" data-mr="' + esc(n) + '"><div class="mrh"><span class="mrk r' + (i + 1) + '">' + (i + 1) + '</span>' +
        '<div class="mrn"><b>' + App.avatar(n, 'xs') + esc(n) + '</b>' +
        '<small>' + u.pct(wr) + ' Siege · ' + v.games + (v.games === 1 ? ' Spiel' : ' Spiele') + '</small><div style="margin-top:4px">' + App.form(v.form) + '</div></div>' +
        '<div class="mre"><b>' + Math.round(v.elo) + '</b><small>Elo</small></div><span class="chev">›</span></div>' +
        det(n, v) + '</div>';
    }).join('')) + '</div>';
  }
  /* Ausklappbare Kennzahlen (Erster und Verfolger gleich) */
  function det(n, v){
    var wr = v.wins / v.games, ex = v.exp / v.games;
    return '<div class="mrd"><div><span>Siege</span><br><b>' + v.wins + '</b></div>' +
      '<div><span>Platz-Score</span><br><b>' + App.score(v) + '</b></div>' +
      '<div><span>Erwartet</span><br><b>' + u.pct(ex) + '</b></div>' +
      '<div><span>Δ zur Erwartung</span><br><b class="' + (wr >= ex ? 'pos' : 'neg') + '">' + u.sign(wr - ex) + '</b></div>' +
      '<div class="full"><button type="button" class="btn sec" data-prof="' + esc(n) + '" style="width:100%">' + App.ic('user','cur') + ' Profil von ' + esc(n) + ' ansehen</button></div>' +
      '<div class="full mut" style="font-size:12px">Erwartet = Siegquote bei gleich starken Spielern (z. B. 25 % im 4er). ' +
      'Platz-Score: 100 % = immer Erster, 0 % = immer Letzter, 50 % = Zufallswert.</div></div>';
  }
  /* Spitzenreiter mit dem Bild seines meistgespielten Decks */
  function favDeck(n){
    var c = {}, best = null;
    App.D.participants.forEach(function(p){ if(p.Player === n && App.deck(p.DeckID)) c[p.DeckID] = (c[p.DeckID] || 0) + 1; });
    Object.keys(c).forEach(function(id){ if(!best || c[id] > c[best]) best = id; });
    return best ? App.deck(best) : null;
  }
  function hero(r, fold){
    if(!r.length) return '';
    var n = r[0][0], v = r[0][1], d = favDeck(n), art = d && d.Commander ? App.artUrl(d.Commander) : '';
    return '<div class="hero' + (fold ? ' mrh' : '') + '"' + (fold ? '' : ' data-prof="' + esc(n) + '"') + (art ? ' style="background-image:url(\'' + esc(art).replace(/'/g, '%27') + '\')"' : '') + '>' +
      '<div class="hsh"></div>' + (fold ? '<span class="chev">›</span>' : '') + '<div class="hin2"><div class="htag">#1 · Spitzenreiter</div>' +
      '<div class="hrow">' + App.avatar(n, 'lg') + '<div class="hname"><b>' + esc(n) + '</b><small>' + (d ? esc(d.Name) : '') + '</small></div></div>' +
      '<div class="hstats"><div><b>' + Math.round(v.elo) + '</b><span>Elo</span></div><div><b>' + u.pct(v.wins / v.games) + '</b><span>Siegquote</span></div>' +
      '<div><b>' + v.games + '</b><span>Spiele</span></div><div class="hform">' + App.form(v.form) + '</div></div></div></div>';
  }
  function chartCard(){
    return '<div class="card"><div class="cardhead"><h2>Elo-Verlauf</h2><div class="seg">' +
      [[0, 'Alle'], [20, 'Letzte 20'], [10, 'Letzte 10']].map(function(x){
        return '<button type="button" data-rg="' + x[0] + '"' + (x[0] === range ? ' class="on"' : '') + '>' + x[1] + '</button>';
      }).join('') + '</div></div><div class="chartbox" id="chartbox"><canvas id="chart"></canvas></div><div class="eleg" id="eleg"></div></div>';
  }
  function render(sec){
    if(range === null) range = App.mobile() ? 20 : 0;
    var rk = ranked(), r = rk.r;
    sec.innerHTML = '<div class="dashgrid"><div>' + (App.mobile() ? list(r) + newbies(rk.nw) : hero(r) + table(r, rk.nw)) + '</div><div>' + chartCard() + '</div></div>' + stats();
    draw();
  }

   
  function loadLib(){
    if(libState) return;
    libState = 1;
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/chart.js@4';
    s.async = true;
    s.onload = function(){ libState = 2; draw(); };
    s.onerror = function(){ libState = 0; };
    document.head.appendChild(s);
  }
  var baseline = {
    id:'baseline',
    beforeDatasetsDraw:function(ch){
      var y = ch.scales && ch.scales.y; if(!y) return;
      var v = y.getPixelForValue(1000); if(v < y.top || v > y.bottom) return;
      var c = ch.ctx; c.save();
      c.strokeStyle = u.css('--line2') || 'rgba(128,128,128,.4)'; c.setLineDash([5, 5]); c.lineWidth = 1;
      c.beginPath(); c.moveTo(ch.chartArea.left, v); c.lineTo(ch.chartArea.right, v); c.stroke(); c.restore();
    }
  };
  function draw(){
    if(App.cur !== 'dash' || !App.S) return;
    var el = $('#chart'); if(!el) return;
    if(typeof Chart === 'undefined'){ loadLib(); return; }
    if(chart){ chart.destroy(); chart = null; }
    var S = App.S, n = S.games.length, from = range > 0 ? Math.max(0, n - range) : 0;
    var full = ['Start'].concat(S.games.map(function(g, i){ return 'Spiel ' + (i + 1) + ' · ' + u.shortDate(g.Date); }));
    var axis = ['Start'].concat(S.games.map(function(g){ return u.shortDate(g.Date); })).slice(from);
    /* Achse: jedes Datum nur einmal (erstes Spiel des Abends), höchstens 6 Beschriftungen gleichmässig verteilt */
    var firsts = []; axis.forEach(function(l, i){ if(!i || l !== axis[i - 1]) firsts.push(i); });
    var step = Math.max(1, Math.ceil(firsts.length / 6)), keep = {};
    firsts.forEach(function(i, k){ if(k % step === 0) keep[i] = 1; });
    axis = axis.map(function(l, i){ return keep[i] ? l : ''; });
    var ds = Object.keys(S.P).filter(function(k){ return S.P[k].games > 0; }).map(function(name){
      var data = []; for(var j = 0; j <= n; j++) data.push(null);
      data[0] = 1000;
      S.P[name].hist.forEach(function(h){ data[h.gi + 1] = Math.round(h.elo); });
      var c = App.pcolor(name);
      return {label:name, data:data.slice(from), borderColor:c, backgroundColor:c, pointBackgroundColor:c, borderWidth:2.5,
              cubicInterpolationMode:'monotone', spanGaps:true, pointRadius:0, pointHoverRadius:5, pointHoverBorderWidth:2,
              pointHoverBorderColor:u.css('--card') || '#fff'};
    });
    if(!ds.length){ $('#chartbox').innerHTML = '<div class="empty">Sobald Spiele eingetragen sind, erscheint hier der Verlauf.</div>'; return; }
    var txt = u.css('--txt'), mut = u.css('--mut'), line = u.css('--line');
    try {
      Chart.defaults.font.family = App.C.FONT; Chart.defaults.font.size = 12;
      chart = new Chart(el, {
        type:'line', data:{labels:axis, datasets:ds}, plugins:[baseline],
        options:{
          responsive:true, maintainAspectRatio:false, interaction:{mode:'index', intersect:false},
          layout:{padding:{top:6, right:8}}, animation:{duration:600, easing:'easeOutQuart'},
          plugins:{
            legend:{display:false},
            tooltip:{
              backgroundColor:'rgba(29,29,31,.92)', titleColor:'#fff', bodyColor:'#fff', cornerRadius:12, padding:12, boxPadding:5,
              usePointStyle:true, titleFont:{weight:'600'},
              filter:function(it){ return it.parsed.y !== null && it.parsed.y !== undefined; },
              itemSort:function(a, b){ return b.parsed.y - a.parsed.y; },
              callbacks:{
                title:function(items){ return full[from + items[0].dataIndex] || ''; },
                label:function(c){ return ' ' + c.dataset.label + ': ' + c.parsed.y; }
              }
            }
          },
          scales:{
            x:{grid:{display:false}, border:{display:false}, ticks:{color:mut, autoSkip:false, maxRotation:0}},
            y:{grace:'10%', grid:{color:line}, border:{display:false}, ticks:{color:mut, padding:8, maxTicksLimit:6, callback:function(v){ return Math.round(v); }}}
          }
        }
      });
      legend();
    } catch(e){}
  }
  /* Legende als HTML: Namen im Neonschild-Stil wie in den Tabellen, Antippen blendet die Linie aus/ein */
  function legend(){
    var box = $('#eleg'); if(!box || !chart) return;
    box.innerHTML = chart.data.datasets.map(function(d, i){
      return '<button type="button" data-i="' + i + '"' + (chart.isDatasetVisible(i) ? '' : ' class="off"') + '>' + App.pname(d.label) + '</button>';
    }).join('');
    box.onclick = function(e){
      var b = e.target.closest('button[data-i]'); if(!b || !chart) return;
      var i = +b.getAttribute('data-i'), v = !chart.isDatasetVisible(i);
      chart.setDatasetVisibility(i, v); chart.update(); b.classList.toggle('off', !v);
    };
  }

   
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    var b = e.target.closest('#t-dash [data-rg]');
    if(b){
      range = +b.getAttribute('data-rg');
      $$('#t-dash [data-rg]').forEach(function(x){ x.classList.toggle('on', x === b); });
      return draw();
    }
    var h = e.target.closest('#t-dash .mrh');
    if(h){ var r = h.parentNode, n = r.getAttribute('data-mr'); open[n] = !open[n]; r.classList.toggle('open', !!open[n]); }
  });
  App.on('show', function(id){ if(id === 'dash') setTimeout(draw, 0); });
  try {
    var mq = window.matchMedia('(prefers-color-scheme: dark)'), f = function(){ draw(); };
    if(mq.addEventListener) mq.addEventListener('change', f); else if(mq.addListener) mq.addListener(f);
  } catch(e){}

  App.tab('dash', {render:render});
})();
