(function(){
  /* Mulligan-Runde zwischen Startspieler und Zug 1: Alle entscheiden ab dem Startspieler der Reihe nach, die Uhr steht.
     Wer Mulligan sagt, zieht neu, sobald alle entschieden haben, und wird in der nächsten Runde wieder gefragt.
     G.mul = {o: Reihenfolge (Sitze), q: noch zu fragen, m: Mulligan in dieser Runde, n: Anzahl Mulligans pro Sitz, r: Runde,
              v: am Handy im Voraus gewählt (Sitz → 'k'|'m'), gilt von selbst, sobald der Sitz an der Reihe ist}
     G.mulp = nach dem Auswürfeln folgt die Mulligan-Runde. Während G.mul gilt G.pauseAt mit pauseAuto (Uhr steht ohne Pause-Fenster). */
  var LF = App.LF, MAX = 8;   /* 8. Mulligan = 7 Karten unter die Bibliothek */
  var M = App.mull = {};

  M.cur = function(m){ return m && m.q.length ? m.q[0] : -1; };
  /* Eine Entscheidung anwenden (Anzeige-Gerät und Vorschau am Handy). true = alle haben behalten */
  M.step = function(m, keep){
    var i = m.q.shift(); if(i === undefined) return true;
    if(!keep){ m.m.push(i); m.n[i]++; }
    if(!m.q.length){ m.q = m.m; m.m = []; m.r++; }
    return !m.q.length;
  };
  function cards(n){ return n === 1 ? '1 Karte' : n + ' Karten'; }
  /* wait = sagt Mulligan und wartet aufs Ziehen · ask = ist dran · draw = zieht neu und kommt noch dran · look = erste Hand · ok = behalten */
  M.state = function(m, i){
    return M.cur(m) === i ? 'ask' : m.m.indexOf(i) >= 0 ? 'wait' : m.q.indexOf(i) >= 0 ? (m.n[i] ? 'draw' : 'look') : 'ok';
  };
  /* Darf der Sitz am Handy wählen (jetzt oder im Voraus)? */
  M.open = function(m, i){ return m.q.indexOf(i) >= 0; };
  M.pre = function(m, i){ return (m.v && m.v[i]) || ''; };
  M.label = function(m, i){
    if(M.pre(m, i)) return 'hat gewählt';
    return {ask:'entscheidet', wait:'Mulligan ' + m.n[i], draw:'zieht neu', look:'wartet', ok:'Bereit'}[M.state(m, i)];
  };
  /* Was der Spieler mit seinen Karten tun muss */
  M.hint = function(m, i){
    var n = m.n[i], low = n > 1 ? cards(n - 1) + ' unter die Bibliothek' : '';
    switch(M.state(m, i)){
      case 'wait': return 'Neu ziehen, sobald alle entschieden haben';
      case 'ok': return low ? low + ' legen' : '';
      case 'look': return '7 Karten anschauen';
      default: return n ? '7 neue Karten' + (low ? ', beim Behalten ' + low : '') : 'Erste Hand: 7 Karten';
    }
  };
  M.next = function(m, i){ return m.n[i] ? cards(m.n[i]) + ' weniger' : 'gratis'; };
  M.can = function(m, i){ return m.n[i] < MAX; };
  M.buttons = function(m, i, attr, sel){   /* sel = im Voraus gewählt */
    function c(k){ return sel ? (sel === k ? ' on' : ' off') : ''; }
    return '<div class="mlb"><button type="button" class="mlk' + c('k') + '" ' + attr('k') + '><b>Behalten</b></button>' +
      '<button type="button" class="mlm' + c('m') + '" ' + attr('m') + (M.can(m, i) ? '' : ' disabled') + '><b>Mulligan</b><small>' + M.next(m, i) + '</small></button></div>';
  };

  /* ---------- Anzeige-Gerät ---------- */
  LF.mulStart = function(){
    var G = LF.G; if(!G) return;
    delete G.mulp;
    var n = G.p.length, o = [], k;
    for(k = 0; k < n; k++){ var j = (G.first + k) % n; if(!G.p[j].out) o.push(j); }
    if(o.length < 2 || G.win) return;
    G.mul = {o:o, q:o.slice(), m:[], n:G.p.map(function(){ return 0; }), r:1};
    G.t0 = G.tt = G.pauseAt = Date.now(); G.pauseAuto = true; delete G.pb;
    LF.save(); LF.changed();
  };
  /* Alle bereit: Uhr und Zug 1 laufen ab jetzt */
  LF.mulEnd = function(){
    var G = LF.G; if(!G || !G.mul) return;
    delete G.mul;
    G.act = G.first; LF.resume(); G.tn = (G.tn || 0) + 1; G.tt = Date.now();
    LF.save(); LF.changed();
    App.emit('lifeTurn');
  };
  var LAST = {i:-1, t:0};
  /* n = Anzahl Mulligans, die der Absender gesehen hat (Handy): verhindert, dass eine alte Antwort doppelt zählt */
  LF.mulAnswer = function(i, keep, n){
    var G = LF.G, m = G && G.mul; if(!m || !M.open(m, i) || (!keep && !M.can(m, i))) return;
    if(M.cur(m) !== i){   /* noch nicht dran: Wahl merken (nur vom Handy) */
      if(n !== m.n[i]) return;
      m.v = m.v || {}; m.v[i] = keep ? 'k' : 'm';
      LF.save(); return LF.changed();
    }
    if(n !== undefined ? n !== m.n[i] : i === LAST.i && Date.now() - LAST.t < 600) return;   /* Doppeltipp: Bei nur einem Spieler folgt sofort die nächste Frage */
    LAST = {i:i, t:Date.now()};
    for(;;){   /* danach gleich alle, die schon gewählt haben */
      LF.snap();
      if(M.step(m, keep)) return LF.mulEnd();
      i = M.cur(m); if(!M.pre(m, i)) break;
      keep = m.v[i] === 'k'; delete m.v[i];   /* vor dem snap(): ↶ fragt den Spieler neu */
    }
    LF.save(); LF.changed();
  };
  LF.mulAll = function(){ if(!LF.G || !LF.G.mul) return; LF.snap(); LF.mulEnd(); };
  LF.mulHtml = function(i){
    var G = LF.G, m = G.mul, s = M.state(m, i), h = M.hint(m, i);
    return '<div class="mlt ' + s + '"><div class="mln">' + App.pname(G.p[i].n) + '</div>' +
      (s === 'ask' ? '<b class="mlq">Hand behalten?</b>' : '<b class="mls">' + (s === 'ok' ? '✓ ' : '') + M.label(m, i) + '</b>') +
      (h ? '<small>' + h + '</small>' : '') +
      (s === 'ask' ? M.buttons(m, i, function(k){ return 'data-ml="' + k + '|' + i + '"'; }) : '') + '</div>';
  };
  /* Mittelleiste über einer seitlichen Kachel: diesen Rand freihalten (oben/unten am Bildschirm = links/rechts in der Kachel) */
  LF.mulFit = function(){
    var hb = document.querySelector('#lhub'), B = hb && hb.getBoundingClientRect(); if(!B) return;
    Array.prototype.forEach.call(document.querySelectorAll('#life .mlt'), function(e){
      var t = e.closest('.lt'), rot = +t.getAttribute('data-rot'), T = t.getBoundingClientRect(), up = 0, dn = 0;
      if(Math.abs(rot) === 90 && T.left < B.right && T.right > B.left && T.top < B.bottom && T.bottom > B.top){
        if(B.top + B.bottom < T.top + T.bottom) up = B.bottom - T.top + 5; else dn = T.bottom - B.top + 5;
      }
      e.style.paddingLeft = Math.max(10, rot === 90 ? up : dn) + 'px'; e.style.paddingRight = Math.max(10, rot === 90 ? dn : up) + 'px';
    });
  };
  LF.hooks.hub.push(function(){ return LF.G && LF.G.mul ? '<button type="button" class="mla" data-ml="all">Alle bereit</button>' : ''; });
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-ml]'); if(!b || b.disabled) return;
    var v = b.getAttribute('data-ml').split('|');
    if(v[0] === 'all') return LF.mulAll();
    try { if(navigator.vibrate) navigator.vibrate(20); } catch(x){}
    LF.mulAnswer(+v[1], v[0] === 'k');
  });

  /* ---------- Handy ---------- */
  M.phone = function(v, me, code, un){
    var m = v.mul, s = M.state(m, me), c = M.cur(m), h = M.hint(m, me), pre = M.pre(m, me);
    var t = {ask:'Behältst du deine Hand?', wait:'Mulligan angesagt', draw:'Zieh 7 neue Karten', look:'Behältst du deine Hand?', ok:'Du bist bereit'}[s];
    return '<div class="rclob rcml"><div class="rclh">' + App.avatar(v.p[me].n, 'sm') + '<div><b>' + esc(v.p[me].n) + '</b><small>Raum ' + esc(code) + '</small></div>' +
      '<button type="button" class="btn sec" data-rcx="undo" aria-label="Letzte Entscheidung rückgängig"' + (un ? '' : ' disabled') + '>' + App.ic('undo', 'cur') + '</button>' +
      '<button type="button" class="btn sec" data-rcx="leave">Verlassen</button></div>' +
      '<h2>' + t + '</h2><p class="mut">' + (h && s !== 'draw' && s !== 'look' ? h + '.' : '') + (s === 'draw' && m.n[me] > 1 ? 'Beim Behalten kommt ' + cards(m.n[me] - 1) + ' unter die Bibliothek.' : '') +
      (s === 'ask' ? '' : ' ' + esc(v.p[c].n) + ' entscheidet gerade.' + (pre ? ' Deine Wahl gilt, sobald du dran bist.' : M.open(m, me) ? ' Du kannst schon wählen.' : '')) + '</p>' +
      (M.open(m, me) ? M.buttons(m, me, function(k){ return 'data-rcm="' + k + '"'; }, pre) : '') +
      '<div class="mll">' + m.o.map(function(i){
        return '<div class="mlr ' + M.state(m, i) + '">' + App.avatar(v.p[i].n, 'sm') + '<span class="mlx">' + App.pname(v.p[i].n) + '</span><b>' + M.label(m, i) + '</b></div>';
      }).join('') + '</div></div>';
  };
})();
