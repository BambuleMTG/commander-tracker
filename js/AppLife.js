(function(){
  var LF = App.LF, u = App.u, H = LF.hooks;
  var el = document.createElement('div'); el.id = 'life'; document.body.appendChild(el);
  var SALT = {}, ON = false, TICK = null, WL = null, SH = null, POPROT = 0, REM = {k:'', st:0}, ACX = null, TOOL = '', SETUP = [], FLASH = {i:-1, until:0};

  LF.isOn = function(){ return ON; };

   
  function layout(n){
    if(n <= 2) return {cols:1, rows:['1fr','1fr'], pos:[{r:2, c:'1 / 2', rot:0}, {r:1, c:'1 / 2', rot:180}]};
    var cfg = {3:[0,1,1], 4:[0,0,2], 5:[0,1,2], 6:[1,1,2], 7:[0,1,3], 8:[1,1,3]}[n] || [1,1,3];
    var top = cfg[0], bot = cfg[1], k = cfg[2], rows = [], pos = [], i;
    if(top) rows.push('.8fr');
    for(i = 0; i < k; i++) rows.push('1fr');
    if(bot) rows.push('.8fr');
    var s0 = top ? 2 : 1;
    if(bot) pos.push({r:rows.length, c:'1 / 3', rot:0});
    for(i = k - 1; i >= 0; i--) pos.push({r:s0 + i, c:'1 / 2', rot:90});
    if(top) pos.push({r:1, c:'1 / 3', rot:180});
    for(i = 0; i < k; i++) pos.push({r:s0 + i, c:'2 / 3', rot:-90});
    return {cols:2, rows:rows, pos:pos};
  }
  /* PC oder TV: alle schauen von vorne auf den Bildschirm → alles aufrecht (sonst: Gerät liegt in der Tischmitte).
     LF.opt.view: auto | table | screen (Menü „Ansicht“). Ein auf den TV gespiegeltes Handy ist nicht erkennbar, dort von Hand umstellen */
  function isScreen(){
    var v = LF.opt.view, ua = navigator.userAgent;
    if(v === 'table' || v === 'screen') return v === 'screen';
    if(/Smart-?TV|HbbTV|Web0S|NetCast|VIDAA|Viera|BRAVIA|Roku|CrKey|Google ?TV|Android ?TV|Apple ?TV|\bAFT[A-Z]|Tizen(?!.*Mobile)/i.test(ua)) return true;
    if(/Android|iPhone|iPad|iPod/.test(ua)) return !navigator.maxTouchPoints;   /* Android ohne Touch = TV-Box */
    if(/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) return false;       /* iPad meldet sich als Mac */
    return !navigator.maxTouchPoints || !!(window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches);
  }
  LF.isScreen = isScreen;
  /* Bildschirm: Raster ohne Drehung, Zugreihenfolge im Uhrzeigersinn ab links oben */
  function screenLayout(n){
    var pos = [], i, wide = window.innerWidth >= window.innerHeight;
    if(wide && n <= 3){ for(i = 0; i < n; i++) pos.push({r:1, c:(i + 1) + ' / ' + (i + 2), rot:0}); return {cols:n, rows:['1fr'], pos:pos}; }
    if(wide){
      var a = Math.ceil(n / 2), b = n - a, cols = a * b;   /* z. B. 5 = 3 oben, 2 unten, beide Reihen füllen die Breite */
      for(i = 0; i < a; i++) pos.push({r:1, c:(i * b + 1) + ' / ' + ((i + 1) * b + 1), rot:0});
      for(i = b - 1; i >= 0; i--) pos.push({r:2, c:(i * a + 1) + ' / ' + ((i + 1) * a + 1), rot:0});
      return {cols:cols, rows:['1fr', '1fr'], pos:pos};
    }
    if(n <= 3){ for(i = 0; i < n; i++) pos.push({r:i + 1, c:'1 / 2', rot:0}); return {cols:1, rows:pos.map(function(){ return '1fr'; }), pos:pos}; }
    var k = Math.floor(n / 2), rows = [];
    pos.push({r:1, c:'1 / 2', rot:0});
    for(i = 1; i <= k; i++) pos.push({r:i, c:'2 / 3', rot:0});
    if(n % 2) pos.push({r:k + 1, c:'1 / 3', rot:0});
    for(i = k; i > 1; i--) pos.push({r:i, c:'1 / 2', rot:0});
    for(i = 0; i < k + n % 2; i++) rows.push('1fr');
    return {cols:2, rows:rows, pos:pos};
  }
  LF.layout = layout;   /* der Tisch im Tab „Spielen“ sieht gleich aus */
  function posOf(i, n){ var G = LF.G; return G.ccw ? ((G.off - i) % n + n) % n : (G.off + i) % n; }
  function isAct(i){ var G = LF.G, p = G.p[i]; return i === G.act && !p.out && !G.win && !G.pauseAt; }
  function ppi(d){
    var cp = d ? App.cmdParts(d.Commander) : [];
    return cp[1] ? App.ppImgs(App.artUrl(cp[0]), App.artUrl(cp[1])) : '';
  }
  function cls(i){
    var p = LF.G.p[i];
    var dk = App.deck(p.deck);
    return 'lr' + (LF.G.mul ? ' mu' + (App.mull.cur(LF.G.mul) === i ? ' mnow' : '') : '') + (dk ? App.ppCls(dk.Commander) : '') + (isAct(i) ? ' act' : '') + (p.out ? ' out' : '') +
      (FLASH.i === i && Date.now() < FLASH.until ? ' flash' : '');
  }
  function stage(){
    var G = LF.G; if(!G || G.pauseAt || !LF.opt.rem) return 0;
    var t = Date.now() - G.tt, T = LF.opt.rem * 60000;
    return t > 2 * T ? 2 : t > T ? 1 : 0;
  }
  function tileRot(i){
    var t = $('#life .lt[data-i="' + i + '"]');
    return t ? (+t.getAttribute('data-rot') || 0) : POPROT;
  }

   
  /* Kachel: Mitte (Name = Menü, Leben, Gift) und rechts die Commander-Ringe (AppRings.js) */
  var RO = {}, RT = {}, RSUM = {};   /* aufgeklappt: von Hand (Sitz → true) · von selbst nach neuem Commander-Schaden (Sitz → bis wann) · letzte Summe */
  function pl(){
    return LF.G.p.map(function(q, j){
      var d = App.deck(q.deck), c = d ? App.cmdParts(d.Commander) : [];
      return {n:q.n, src:LF.sources(j), art:c[0] ? App.artUrl(c[0]) : '', art2:c[1] ? App.artUrl(c[1]) : ''};
    });
  }
  /* am Bildschirm sind die genauen Werte von Anfang an offen (ein TV lässt sich nicht antippen), zuklappen geht trotzdem */
  function opened(i){ return RT[i] > Date.now() || (RO[i] === undefined ? el.classList.contains('scr') : RO[i]); }
  function side(i){
    var p = LF.G.p[i], l = App.rings.list(p.cmd, pl()), sum = l.reduce(function(a, e){ return a + e.v; }, 0);
    if(RSUM[i] !== undefined && sum > RSUM[i]){ RT[i] = Date.now() + 4000; setTimeout(function(){ if(ON && LF.G) refresh(true); }, 4050); }
    RSUM[i] = sum;
    return App.rings.side(p, l, {open:opened(i), max:2, attr:'data-lx="rg|' + i + '"'});
  }
  function dyn(i){
    var G = LF.G, p = G.p[i], dl = LF.LD[i];
    var h = '<div class="rgc"><div class="rgn"><button type="button" data-rgd data-lx="pl|' + i + '" aria-label="Menü ' + esc(p.n) + '">' + App.pname(p.n) +
      (G.mon === i ? App.ic('crown') : '') + (G.ini === i ? App.ic('map') : '') + (p.safe ? App.ic('shield') : '') + (G.win && G.win.i === i ? App.ic('trophy') : '') +
      (LF.grudges(i) ? '<span class="lgrl">' + App.ic('salt','cur') + LF.grudges(i) + '</span>' : '') +
      H.badge.map(function(f){ return f(i) || ''; }).join('') + '<small>⋯</small></button></div>' +
      '<div class="lf">' + p.life + '<span class="ldel ' + (dl && dl.v ? (dl.v > 0 ? 'pos' : 'neg') : '') + '">' + (dl && dl.v ? (dl.v > 0 ? '+' : '−') + Math.abs(dl.v) : '') + '</span></div>' +
      '<div class="rgb">' + App.rings.poison(p.poi) + (p.out ? '<div class="lwhy">' + App.ic('skull','cur') + ' ' + esc(p.why) + '</div>' : p.safe ? '<div class="lwhy lsafe">Kann nicht verlieren</div>' : '') + '</div></div>';
    if(G.mul) return h + LF.mulHtml(i);
    if(isAct(i)){
      var st = stage();
      h += '<button type="button" class="lband' + (st === 2 ? ' late' : st === 1 ? ' warn' : '') + '" data-lx="next" aria-label="Zug beenden, weiter: ' +
        esc(G.p[LF.nextAlive()].n) + '"><b>✓ Zug</b><span class="ltm">' + u.clock(Date.now() - G.tt) + '</span></button>';
    }
    return h;
  }
  /* ---------- Champion-Bildschirm und Ausscheiden ---------- */
  var CH = {key:'', html:'', fresh:false}, LOVH = null, OUTS = null;
  function champ(){
    var G = LF.G, i = G.win.i, p = G.p[i], d = App.deck(p.deck), art = d && d.Commander ? App.artUrl(d.Commander) : '';
    var kills = G.p.filter(function(q){ return q.killer === p.n; }).length;
    var t = $('#life .lt[data-i="' + i + '"]'), rot = t && +t.getAttribute('data-rot') === 180 ? 180 : 0;
    return App.champHtml({n:p.n, deck:d ? d.Name : '', art:art, alt:!G.win.auto, round:G.round, time:u.clock((G.pauseAt || Date.now()) - G.t0), kills:kills, rot:rot,
      btns:'<button type="button" class="btn" data-lx="send">' + App.ic('finish') + ' Zur Zusammenfassung</button><button type="button" class="btn sec" data-lx="undo">' + App.ic('undo') + ' Rückgängig</button>'});
  }
  /* Overlay nur neu schreiben, wenn sich etwas geändert hat */
  function paintLov(){
    var o = $('#lov'); if(!o || !LF.G) return;
    var h = overlay();
    if(h !== LOVH){ o.innerHTML = h; LOVH = h; }
    if(CH.fresh && LF.G.win){
      CH.fresh = false;
      var p = LF.G.p[LF.G.win.i];
      vib([100, 60, 100, 60, 300]);
      App.confetti(o.querySelector('.chcf'), [App.pcolor(p.n), '#00e0ff', '#ff3bd4', '#ffffff'], 5000);
    }
  }
  /* Neu ausgeschiedene Spieler: Glitch-Abschaltung (nicht beim Öffnen/Neuladen) */
  function fx(){
    var G = LF.G; if(!G) return;
    var first = OUTS === null; if(first) OUTS = {};
    G.p.forEach(function(p, i){
      if(p.out && !OUTS[i]){ OUTS[i] = true; if(!first) ko(i); }
      else if(!p.out && OUTS[i]) delete OUTS[i];
    });
  }
  var IAS = null;   /* bereits gesehene Interaktionen (id → true) */
  function iaFx(){
    var G = LF.G; if(!G) return;
    var first = IAS === null; if(first) IAS = {};
    (G.ia || []).forEach(function(e){
      if(IAS[e.id]) return;
      IAS[e.id] = true;
      if(!first){ if(e.k === 'rev') setTimeout(function(){ duel(e); }, 1300); else stamp(e); }   /* Rache erst nach der Ausscheide-Animation */
    });
  }
  /* Stempel auf der Kachel: einzeilig, mittig, dreht sich mit der Kachel */
  /* Schrift so wählen, dass der Stempel einzeilig in die Kachel passt (w = ungedrehte Breite) */
  /* w, h = ungedrehte Grösse der Kachel. Breit und niedrig: Porträt neben dem Schriftzug, sonst darüber */
  LF.fitStamp = function(d, w, max, h){
    var B = d.querySelector('b'), big = B.textContent.length + (B.querySelector('svg') ? 3 : 0), pt, fs, cw = d.classList.contains('rg') ? 0.95 : 0.7;   /* SALZ hat weite Buchstabenabstände */
    h = h || w * 2;
    if(w > h * 1.3){
      d.classList.add('row');
      pt = Math.max(34, Math.min(110, h * 0.5));
      fs = Math.min(max, h * 0.28, (w - pt - 80) / (big * cw));
    } else {
      pt = Math.max(34, Math.min(max * 1.9, w * 0.42, h * 0.3));
      fs = Math.min(max, (w - 40) / (big * cw), h * 0.16);
    }
    B.style.fontSize = Math.round(Math.max(13, fs)) + 'px';
    d.style.setProperty('--fs', B.style.fontSize);
    d.style.setProperty('--pt', Math.round(pt) + 'px');
  };
  /* ps = Spieler [{n, art}]. Stempel liegt immer auf dem Getroffenen (e.t), das Porträt zeigt den Verursacher (e.f) */
  LF.stampHtml = function(e, ps){
    var a = ps[e.f] || {}, base = {n:a.n || '', art:a.art || '', col:App.pcolor(a.n || '')};
    if(e.k === 'ctr') return Object.assign(base, {cls:'no', big:'NEIN!', ic:'nein'});
    if(e.k === 'grl') return Object.assign(base, {cls:'rg', big:'SALZ'});
    return Object.assign(base, {cls:'rv', big:'RACHE!', ic:'swords'});
  };
  function players(){
    return LF.G.p.map(function(p){ var d = App.deck(p.deck); return {n:p.n, art:d && d.Commander ? App.artUrl(d.Commander) : ''}; });
  }
  function stamp(e){
    var t = $('#life .lt[data-i="' + e.t + '"] .lr'); if(!t) return;
    var d = LF.makeStamp(LF.stampHtml(e, players()), t.offsetWidth, 52, 'lstamp', t.offsetHeight);
    t.appendChild(d);
    vib([60, 40, 60]);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, e.k === 'grl' ? 2600 : 1900);
  }
  function duel(e){
    var ps = players(); if(!ps[e.f] || !ps[e.t]) return;
    vib([80, 50, 80, 50, 200]);
    LF.showDuel(ps[e.f], ps[e.t]);
  }
  /* Stempel-Element (Anzeige-Gerät und Handys): rundes Commander-Porträt + Schriftzug.
     NEIN!: Porträt knallt auf die Kachel. SALZ: Salzstreuer kommt aus dem Porträt und streut aufs Wort. */
  LF.makeStamp = function(s, w, max, cls, h){
    var d = document.createElement('div');
    d.className = cls + ' ' + s.cls;
    var salt = '';
    if(s.cls === 'rg'){
      salt = '<i class="shk">' + App.ic('salt', 'ko') + '</i>';
      for(var g = 0; g < 18; g++) salt += '<span class="grn" style="left:' + (30 + Math.round(Math.random() * 40)) + '%;animation-delay:' + (0.55 + g * 0.06).toFixed(2) + 's"></span>';
    }
    var bg = s.art ? "background-image:url('" + s.art.replace(/'/g, '%27') + "');" : '';
    d.innerHTML = '<div class="spt" style="' + esc(bg + 'border-color:' + s.col + ';color:' + s.col) + '">' + (s.art ? '' : '<span>' + esc((s.n || '?').charAt(0)) + '</span>') + '</div>' +
      '<div class="sw">' + salt + '<b></b></div>';
    var B = d.querySelector('b'); B.textContent = s.big; if(s.ic) B.insertAdjacentHTML('afterbegin', App.ic(s.ic, 'cur') + ' ');
    LF.fitStamp(d, w, max, h);
    return d;
  };
  /* Rache ist süss: Duell-Einblendung mit beiden Commandern (a rächt sich an b) */
  LF.duelHtml = function(a, b){
    function half(p, c){
      var bg = p.art ? "background-image:url('" + p.art.replace(/'/g, '%27') + "')" : '';
      return '<div class="dh ' + c + '" style="' + esc(bg) + '"><span style="color:' + App.pcolor(p.n) + '">' + esc(p.n) + '</span></div>';
    }
    return '<div class="dwrap">' + half(a, 'a') + half(b, 'b') + '<div class="dx">' + App.ic('swords', 'ky') + '</div>' +
      '<div class="dt"><b>RACHE IST SÜSS</b><small>' + esc(a.n) + ' rächt sich an ' + esc(b.n) + '</small></div></div>';
  };
  LF.showDuel = function(a, b){
    var o = document.createElement('div');
    o.className = 'rduel';
    o.innerHTML = LF.duelHtml(a, b);
    document.body.appendChild(o);
    function rm(){ if(o.parentNode) o.parentNode.removeChild(o); }
    o.addEventListener('click', rm);
    setTimeout(rm, 3000);
  };
  function ko(i){
    var t = $('#life .lt[data-i="' + i + '"]'); if(!t) return;
    t.classList.remove('ko'); void t.offsetWidth; t.classList.add('ko');
    vib([80, 40, 220]);
    setTimeout(function(){ var x = $('#life .lt[data-i="' + i + '"]'); if(x) x.classList.remove('ko'); }, 1300);
  }

  function overlay(){
    var G = LF.G;
    if(G.pauseAt && !G.pauseAuto) return '<div class="lov"><div class="lovc"><div class="big">' + App.ic('pause') + '</div><b>Pausiert</b>' + (G.pb ? '<span class="lpb">von ' + esc(G.pb) + '</span>' : '') +
      '<button type="button" class="btn" data-lx="resume">Weiter</button></div></div>';
    if(G.win){
      var key = G.win.i + '|' + (G.win.auto ? 1 : 0);
      if(CH.key !== key) CH = {key:key, html:champ(), fresh:true};
      return CH.html;
    }
    CH = {key:'', html:'', fresh:false};
    return '';
  }

   
  var VIEW = '';
  function viewKey(){ return isScreen() ? 's' + (window.innerWidth >= window.innerHeight) : 't'; }
  function render(){
    if(!ON) return;
    if(!LF.G) return close();
    LF.gx();
    var G = LF.G, n = G.p.length, scr = isScreen(), L = scr ? screenLayout(n) : layout(n);
    el.classList.toggle('scr', scr); el.classList.toggle('mul', !!G.mul); VIEW = viewKey();
    var h = '<div class="lgrid" style="grid-template-columns:repeat(' + L.cols + ',minmax(0,1fr));grid-template-rows:' + L.rows.join(' ') + '">';
    G.p.forEach(function(p, i){
      var ps = L.pos[posOf(i, n)], d = App.deck(p.deck);
      var bg = d && d.Commander ? App.artStyle(d.Commander) : '';
      h += '<div class="lt" data-i="' + i + '" data-rot="' + ps.rot + '" style="grid-row:' + ps.r + ';grid-column:' + ps.c + '">' +
        '<div class="' + cls(i) + '" style="' + esc(bg) + '">' + ppi(d) + '<div class="sh"></div>' +
        '<div class="lpad m" data-lp="' + i + '" data-d="-1"></div><div class="lpad p" data-lp="' + i + '" data-d="1"></div>' +
        '<div class="ldyn">' + dyn(i) + '</div><div class="lsd">' + side(i) + '</div></div></div>';
    });
    h += '</div><div class="lhub" id="lhub"><button type="button" data-lx="undo" aria-label="Rückgängig">' + App.ic('undo') + '</button>' +
      '<span class="lclk" data-lx="menu"><b>' + u.clock((G.pauseAt || Date.now()) - G.t0) + '</b><small>R ' + G.round + (G.rev ? ' · ' + App.ic('reverse') : '') + '</small></span>' +
      '<button type="button" data-lx="menu" aria-label="Menü">' + App.ic('gear') + '</button>' + H.hub.map(function(f){ return f() || ''; }).join('') + '</div>' +
      '<div id="lov"></div>';
    el.innerHTML = h; LOVH = null;
    size(); hub(); fit(); paintLov(); fx(); iaFx();
  }
  function refresh(noSheet){
    if(!ON) return;
    if(!LF.G) return close();
    var tiles = $$('#life .lt');
    if(tiles.length !== LF.G.p.length || el.classList.contains('mul') !== !!LF.G.mul) return render();
    LF.gx();
    tiles.forEach(function(t){
      var i = +t.getAttribute('data-i'), r = t.firstChild;
      r.className = cls(i);
      r.querySelector('.ldyn').innerHTML = dyn(i);
      var s = r.querySelector('.lsd'), sh = side(i);   /* nur bei Änderung neu, sonst flackern die Bilder */
      if(s._h !== sh){ s.innerHTML = sh; s._h = sh; }
    });
    paintLov();
    clk();
    fit(); fx(); iaFx();
    if(!noSheet && SH && App.sheet.key() === SH.key) reopen();
  }
  function clk(){
    var c = $('#life .lclk'), G = LF.G; if(!c || !G) return;
    c.innerHTML = '<b>' + u.clock((G.pauseAt || Date.now()) - G.t0) + '</b><small>R ' + G.round + (G.rev ? ' · ' + App.ic('reverse') : '') + '</small>';
    c.classList.toggle('rev', !!G.rev);
  }
  LF.render = render; LF.refresh = refresh;
  App.on('life', function(noSheet){ refresh(noSheet); });

  function size(){
    $$('#life .lt').forEach(function(t){
      var w = t.clientWidth, hh = t.clientHeight, rot = +t.getAttribute('data-rot'), r = t.firstChild;
      var side = Math.abs(rot) === 90, iw = side ? hh : w, ih = side ? w : hh;
      r.style.width = iw + 'px'; r.style.height = ih + 'px';
      r.style.transform = 'translate(-50%,-50%) rotate(' + rot + 'deg)';
      r.style.setProperty('--fs', Math.round(Math.max(12, Math.min(ih * .075, iw * .05, 22))) + 'px');
    });
  }
   
  function hub(){
    var hb = $('#lhub'); if(!hb) return;
    if(el.classList.contains('scr')){ hb.style.left = hb.style.top = ''; hb.style.setProperty('--hz', Math.max(.85, Math.min(1.7, window.innerHeight * .07 / 52)).toFixed(2)); return; }   /* eigene Leiste oben (CSS) */
    var side = $$('#life .lt[data-rot="90"],#life .lt[data-rot="-90"]'), els = side.length ? side : $$('#life .lgrid');
    var lr = el.getBoundingClientRect(), t = Infinity, b = -Infinity, l = Infinity, r = -Infinity;
    els.forEach(function(e){
      var x = e.getBoundingClientRect();
      t = Math.min(t, x.top); b = Math.max(b, x.bottom); l = Math.min(l, x.left); r = Math.max(r, x.right);
    });
    var y = (t + b) / 2;
    /* Nur eine Reihe seitlicher Kacheln (z. B. 3 Spieler): Mitte = Lebenszahlen → Leiste auf die Kante zur nächsten Reihe */
    if(side.length){
      var tops = {}; side.forEach(function(e){ tops[Math.round(e.getBoundingClientRect().top)] = 1; });
      var rest = $$('#life .lt').filter(function(e){ return side.indexOf(e) < 0; });
      if(Object.keys(tops).length === 1 && rest.length) { var hh = hb.offsetHeight / 2 - 6; y = rest[0].getBoundingClientRect().top >= b - 2 ? b - hh : t + hh; }
    }
    /* Drei Reihen (7–8 Spieler): Mitte = mittlere Kacheln → Leiste auf die Kante darunter */
    if(side.length === 6) y = Math.max.apply(null, side.map(function(e){ return e.getBoundingClientRect().bottom; }).filter(function(v){ return v < b - 5; })) + 3;
    hb.style.left = ((l + r) / 2 - lr.left) + 'px';
    hb.style.top = (y - lr.top) + 'px';
  }
  LF.placeHub = hub;
   
  /* Grössen: Lebenszahl in allen Kacheln an derselben Stelle und gleich gross, die übrigen Anzeigen passen sich an */
  function fit(){
    var scr = el.classList.contains('scr'), L = $$('#life .lr').map(function(r){
      var w = r.clientWidth, h = r.clientHeight, v = LF.G.p[+r.parentNode.getAttribute('data-i')];
      return {r:r, w:w, h:h, k:scr ? Math.max(.7, Math.min(h / 280, w / 330, 4)) : Math.max(.7, Math.min(h / 186, w / 200, 2.4)), n:String(v ? v.life : '').length};
    }).filter(function(x){ return x.w && x.h; });
    var ls = Math.min.apply(null, L.map(function(x){ return scr ? Math.min(x.h * .46, x.w * .33) : App.rings.size(x.w, x.h * .58, 72 * x.k); }));
    /* dreistellig: alle dreistelligen Zahlen gleich gross */
    var l3 = Math.min.apply(null, L.map(function(x){ return App.rings.size3(ls, x.w, 58 * x.k, 3); }));
    var hb = $('#lhub'), B = hb && hb.getBoundingClientRect();
    L.forEach(function(x){
      var r = x.r, t = r.parentNode, rot = +t.getAttribute('data-rot'), T = t.getBoundingClientRect(), sd = r.querySelector('.rgs');
      r.style.setProperty('--k', x.k.toFixed(3));
      var band = r.querySelector('.lband'), o = {k:x.k, ls:Math.floor(x.n > 2 ? l3 : ls), y:x.h * .45, digits:Math.max(2, x.n), r:0, band:band ? band.offsetWidth : 0};
      App.rings.fit(r, x.w, x.h, o);
      if(!sd || !B || Math.abs(rot) !== 90) return;
      /* Mittelleiste über den Commander-Bildern: diesen Rand freihalten */
      var a = sd.getBoundingClientRect();
      if(a.left < B.right + 3 && a.right > B.left - 3 && a.top < B.bottom + 3 && a.bottom > B.top - 3){
        o.r = Math.max(0, rot === 90 ? T.bottom - B.top + 3 : B.bottom - T.top + 3);
        App.rings.fit(r, x.w, x.h, o);
      }
    });
    if(LF.G.mul) LF.mulFit();
  }
  window.addEventListener('resize', function(){ if(ON) setTimeout(function(){ if(!ON) return; if(VIEW !== viewKey()) return render(); size(); hub(); fit(); }, 50); });

   
  function onClose(){ SH = null; }
  function open(kind, i, html, rot){
    var key = 'lf-' + kind + (i === undefined || i === null ? '' : i), keep = App.sheet.key() === key;
    SH = {key:key, k:kind, i:i};
    if(keep) App.sheet.open(html, {key:key, rotBtn:true, onClose:onClose});
    else App.sheet.open(html, {key:key, rotBtn:true, onClose:onClose,
      rot:rot !== undefined ? rot : (i === undefined || i === null ? POPROT : tileRot(i))});
  }
  LF.open = open;
  LF.sheetKind = function(){ return SH ? SH.k : null; };
  function reopen(){
    if(!SH) return;
    var k = SH.k, i = SH.i;
    if(k === 'p') playerSheet(i);
    else if(k === 'c') cmdSheet(i);
    else if(k === 'menu') menu();
    else if(k === 'tools') tools();
    else if(H.reopen[k]) H.reopen[k](i);
  }
  function row(label, act, val, sub){
    return '<div class="lrow"><span>' + label + (sub ? '<div class="mut" style="font-size:12px">' + sub + '</div>' : '') + '</span>' +
      '<button type="button" data-la="' + act + '|-1">−</button><b>' + val + '</b><button type="button" data-la="' + act + '|1">+</button></div>';
  }
  function playerSheet(i){
    var G = LF.G, p = G.p[i], d = App.deck(p.deck), mine = G.win && G.win.i === i && !G.win.auto;
    open('p', i, '<h2 style="margin-bottom:2px">' + esc(p.n) + '</h2><div class="mut" style="font-size:13px;margin-bottom:6px">' + (d ? esc(d.Name) : '') + '</div>' +
      row(App.ic('heart') + ' Leben', 'life|' + i, p.life) +
      row(App.ic('flask') + ' Gift', 'poi|' + i, p.poi + '<small class="mut">/10</small>') +
      row(App.ic('tax') + ' Commander gewirkt', 'tax|' + i, p.tax, 'Steuer: +' + (2 * p.tax) + ' Mana') +
      row(App.ic('bolt') + ' Energie', 'en|' + i, p.en) + row(App.ic('spark') + ' Erfahrung', 'exp|' + i, p.exp) + row(App.ic('rad') + ' Rad', 'rad|' + i, p.rad) +
      '<div style="height:10px"></div>' + H.player.map(function(f){ return f(i) || ''; }).join('') +
      '<button type="button" class="opt" data-lx="cmd|' + i + '">' + App.ic('swords') + ' Commander-Schaden erhalten</button>' +
      '<button type="button" class="opt' + (G.mon === i ? ' sel' : '') + '" data-lx="mon|' + i + '">' + App.ic('crown') + ' Monarch' + (G.mon === i ? ' ✓' : '') + '</button>' +
      '<button type="button" class="opt' + (G.ini === i ? ' sel' : '') + '" data-lx="ini|' + i + '">' + App.ic('map') + ' Initiative' + (G.ini === i ? ' ✓' : '') + '</button>' +
      '<div class="liarow"><button type="button" class="opt liano" data-lx="iap|ctr|' + i + '">' + App.ic('nein') + ' NEIN!<small>' + esc(p.n) + ' countert …</small></button>' +
      '<button type="button" class="opt liarg" data-lx="iap|grl|' + i + '">' + App.ic('salt') + ' SALZ<small>' + esc(p.n) + ' hat was zerstört …</small></button></div>' +
      '<button type="button" class="opt" data-lx="act|' + i + '">' + App.ic('play') + ' Ist jetzt am Zug</button>' +
      '<button type="button" class="opt' + (p.safe ? ' sel' : '') + '" data-lx="safe|' + i + '">' + App.ic('shield') + ' Kann nicht verlieren' + (p.safe ? ' ✓' : '') +
        '<div class="mut" style="font-size:12px;font-weight:400">z. B. Platinum Angel, Phyrexian Unlife: Leben darf unter 0, kein Ausscheiden</div></button>' +
      '<button type="button" class="opt" data-lx="out|' + i + '">' +
        (p.out === 'manual' ? App.ic('undo') + ' Wieder ins Spiel' : p.out ? App.ic('skull') + ' Ausgeschieden: ' + esc(p.why) : App.ic('concede') + ' Aufgegeben / ausgeschieden') + '</button>' +
      '<button type="button" class="opt" data-lx="win|' + i + '">' + App.ic('trophy') + ' ' + (mine ? 'Sieg zurücknehmen' : 'Hat gewonnen (z. B. Alternativsieg)') + '</button>');
  }
  function cmdSheet(i){
    var G = LF.G, p = G.p[i];
    var h = '<h2>' + App.ic('swords') + ' Schaden an ' + esc(p.n) + '</h2><div class="hint">Commander-Kampfschaden pro Commander. Ab 21 von einem Commander ist ' +
      esc(p.n) + ' raus. ' + (G.cmdLife ? 'Wird auch vom Leben abgezogen.' : 'Wird nicht vom Leben abgezogen (Einstellungen im Menü).') + '</div>';
    G.p.forEach(function(q, j){
      if(j === i) return;
      LF.sources(j).forEach(function(src, s){
        h += row('von ' + esc(src), 'cmd|' + i + '|' + j + '|' + s, (p.cmd[src] || 0) + '<small class="mut">/21</small>');
      });
    });
    open('c', i, h + '<button type="button" class="opt" data-lx="pl|' + i + '" style="margin-top:10px">‹ Zurück zu ' + esc(p.n) + '</button>');
  }
  function tools(){
    function b(k, l){ return '<button type="button" class="btn sec" data-lr="' + k + '">' + l + '</button>'; }
    open('tools', null, '<h2>' + App.ic('dice') + ' Zufall</h2><div class="lres">' + (TOOL || '–') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + b('d6', App.ic('dice') + ' W6') + b('d20', App.ic('tax') + ' W20') + b('coin', App.ic('coin') + ' Münze') + b('pl', App.ic('user') + ' Spieler') + '</div>' +
      (LF.G.round === 1 ? '<button type="button" class="opt add" data-lr="first" style="margin-top:10px">' + App.ic('dice') + ' Startspieler auslosen</button>' : ''));
  }
  function menu(){
    var G = LF.G, rem = LF.opt.rem ? LF.opt.rem + ' Min' : 'aus';
    function q(act, ic, l, on, dis){ return '<button type="button" class="lmq' + (on ? ' on' : '') + '" data-lx="' + act + '"' + (dis ? ' disabled' : '') + '><span>' + ic + '</span>' + l + '</button>'; }
    function sw(act, l, v){ return '<button type="button" class="lsw" data-lx="' + act + '"><span>' + l + '</span><b' + (v === 'aus' ? '' : ' class="on"') + '>' + v + '</b></button>'; }
    open('menu', null, '<h2 style="margin-bottom:4px">Lebenszähler</h2><div class="lmstat"><div><b>' + u.clock((G.pauseAt || Date.now()) - G.t0) + '</b><span>Gesamtzeit</span></div>' +
      '<div><b>' + G.round + '</b><span>Runde</span></div><div><b>' + G.turns.length + '</b><span>Züge</span></div></div>' +
      H.menu.map(function(f){ return f() || ''; }).join('') +
      '<div class="lmgrid">' + q('undo', App.ic('undo'), 'Rückgängig', false, !LF.canUndo()) + q('next', App.ic('play'), 'Zug weiter', false, !!G.mul) +
      q('revdir', App.ic('reverse'), G.rev ? 'Richtung: umgekehrt' : 'Richtung umkehren', G.rev) + q('pause', App.ic('pause'), 'Pause', false, !!G.mul) +
      q('tools', App.ic('dice'), 'Zufall & Start') + q('rot', App.ic('recycle'), 'Sitzplan drehen') + '</div>' +
      '<div class="lmsec">Einstellungen</div>' +
      sw('view', 'Ansicht', {table:'Gerät liegt auf dem Tisch', screen:'PC / TV'}[LF.opt.view] || 'automatisch (' + (isScreen() ? 'PC / TV' : 'Tisch') + ')') +
      sw('dir', 'Sitze gegen den Uhrzeigersinn', G.ccw ? 'an' : 'aus') +
      sw('cmdlife', 'Commander-Schaden zieht Leben ab', G.cmdLife ? 'an' : 'aus') +
      sw('rem', 'Erinnerung nach', rem) + sw('snd', 'Ton bei Erinnerung', LF.opt.snd ? 'an' : 'aus') +
      '<div class="lmsec">Spiel</div>' +
      '<button type="button" class="opt add" data-lx="send">' + App.ic('finish') + ' Spiel beenden → Zusammenfassung</button>' +
      '<button type="button" class="opt" data-lx="hide">' + App.ic('save') + ' Schliessen (Spiel bleibt gespeichert)</button>' +
      '<button type="button" class="opt" data-lx="reset">' + App.ic('recycle') + ' Neu starten (gleiche Spieler)</button>' +
      '<button type="button" class="opt" data-lx="discard" style="color:var(--bad)">' + App.ic('trash','cur') + ' Spiel verwerfen</button>', upright());
  }
  /* Menü nie seitlich gedreht öffnen: sonst ist es auf dem Handy abgeschnitten */
  function upright(){ return POPROT === 180 ? 180 : 0; }
  function confirmIn(text, act){
    open('conf', null, '<h2>' + esc(text) + '</h2><button type="button" class="opt" data-lx="' + act + '" style="color:var(--bad)">Ja</button>' +
      '<button type="button" class="opt" data-lx="menu">Abbrechen</button>', App.sheet.rot());
  }

   
  App.openLife = function(st){
    var G = LF.G, seats = ((st && st.seats) || []).filter(function(s){ return App.playerExists(s.p); });
    var h = '<h2>' + App.ic('heart') + ' Lebenszähler</h2>';
    if(G) h += '<button type="button" class="opt add" data-ls="cont"><span class="ot">' + App.ic('play') + ' Laufendes Spiel fortsetzen<small>' +
      esc(G.p.map(function(p){ return p.n; }).join(', ')) + ' · Runde ' + G.round + '</small></span></button>';
    if(seats.length < 2){
      h += '<div class="errtxt">Für ein neues Spiel zuerst unter „1 · Wer sitzt am Tisch?“ mindestens 2 Spieler antippen.</div>';
    } else {
      h += '<div class="hint" style="margin-top:6px">Neues Spiel: ' + seats.map(function(s, i){ return (i + 1) + '. ' + esc(s.p); }).join(' · ') + ' (Sitz 1 beginnt)</div>' +
        '<div class="mut" style="font-size:13px">Startleben</div><div class="lseg">' + [20, 25, 30, 40].map(function(v){
          return '<button type="button" data-ll="' + v + '"' + (LF.opt.life === v ? ' class="on"' : '') + '>' + v + '</button>';
        }).join('') + '</div>' +
        '<label class="lchk"><input type="checkbox" id="lscmd"' + (LF.opt.cmdLife ? ' checked' : '') + '> Commander-Schaden auch vom Leben abziehen</label>' +
        '<div class="hint">Handy flach in die Tischmitte legen und die Bildschirmdrehung sperren. Sitz 1 sitzt unten bzw. links unten, dann im Uhrzeigersinn. ' +
        'Im Menü (' + App.ic('gear') + ') lässt sich der Sitzplan drehen.</div>' + H.setup.map(function(f){ return f() || ''; }).join('') +
        '<button type="button" class="btn" data-ls="new" style="width:100%;margin-top:8px">' + (G ? 'Neues Spiel starten (altes verwerfen)' : 'Spiel starten') + '</button>';
    }
    SETUP = seats.map(function(s){ return {p:s.p, d:s.d}; });
    App.sheet.open(h, {key:'lf-setup'});
  };

   
  function wake(){ try { if(navigator.wakeLock) navigator.wakeLock.request('screen').then(function(w){ WL = w; }).catch(function(){}); } catch(e){} }
  document.addEventListener('visibilitychange', function(){ if(ON && document.visibilityState === 'visible') wake(); });

  function show(){
    if(!LF.G) return;
    OUTS = null; IAS = null; RO = {}; RT = {}; RSUM = {}; CH = {key:'', html:'', fresh:false};   /* beim Öffnen keine Animationen für alten Stand */
    if(LF.G.lobby){ App.show('new'); return; }   /* Lobby läuft im Tab „Spiel“ */
    if(LF.G.pauseAt && LF.G.pauseAuto) LF.resume();
    ON = true;
    el.classList.add('on'); document.body.style.overflow = 'hidden';
    App.layers.push('life', function(){ close(); });
    render(); wake();
    if(LF.G.rolling){ el.classList.add('rolling'); setTimeout(LF.rollFirst, 400); }   /* Neu geladen mitten im Auswürfeln */
    clearInterval(TICK); TICK = setInterval(tick, 1000);
    App.store.set('ct_lon', '1');   /* merken: Zähler war offen */
    App.emit('lifeShow');
  }
  function close(){
    if(!ON) return;
    if(LF.G) LF.pause(true);
    ON = false; clearInterval(TICK);
    if(SH && App.sheet.isOpen()) App.sheet.close();
    el.classList.remove('on'); el.innerHTML = ''; document.body.style.overflow = '';
    if(WL){ try { WL.release(); } catch(e){} WL = null; }
    App.layers.drop('life');
    App.store.set('ct_lon', null);
    App.emit('lifeHide');
    App.refreshTab('new');
  }
  LF.show = show; LF.close = close;

   
  function beep(times){
    try {
      ACX = ACX || new (window.AudioContext || window.webkitAudioContext)();
      for(var k = 0; k < times; k++){
        var o = ACX.createOscillator(), g = ACX.createGain(), t = ACX.currentTime + k * .25;
        o.frequency.value = 880;
        g.gain.setValueAtTime(.0001, t);
        g.gain.exponentialRampToValueAtTime(.3, t + .02);
        g.gain.exponentialRampToValueAtTime(.0001, t + .18);
        o.connect(g); g.connect(ACX.destination); o.start(t); o.stop(t + .2);
      }
    } catch(e){}
  }
  function remind(st){
    try { if(navigator.vibrate) navigator.vibrate(st === 2 ? [200, 100, 200, 100, 200] : [150, 80, 150]); } catch(e){}
    if(LF.opt.snd) beep(st === 2 ? 3 : 2);
  }
  function tick(){
    if(!ON || !LF.G) return;
    var G = LF.G, tm = $('#life .ltm');
    if(tm) tm.textContent = u.clock(Date.now() - G.tt);
    clk();
    var st = stage(), b = $('#life .lband');
    if(b){ b.classList.toggle('warn', st === 1); b.classList.toggle('late', st === 2); }
    var key = G.round + '|' + G.act + '|' + G.tt;
    if(REM.k !== key) REM = {k:key, st:0};
    if(st > REM.st){ REM.st = st; remind(st); }
  }
  App.on('lifeTurn', function(){
    if(!ON || !LF.G) return;
    FLASH = {i:LF.G.act, until:Date.now() + 1600};
    var r = $('#life .lt[data-i="' + LF.G.act + '"] .lr'); if(r) r.classList.add('flash');
    setTimeout(function(){ var x = $('#life .lr.flash'); if(x && Date.now() >= FLASH.until) x.classList.remove('flash'); }, 1650);
    try { if(navigator.vibrate) navigator.vibrate(60); } catch(e){}
  });

   
  (function(){
    var P = null;
    function stop(){ if(P){ clearTimeout(P.t); clearInterval(P.r); } }
    el.addEventListener('pointerdown', function(e){
      var t = e.target.closest && e.target.closest('.lt');
      if(t) POPROT = +t.getAttribute('data-rot') || 0;
      try {
        if(LF.opt.snd && !ACX) ACX = new (window.AudioContext || window.webkitAudioContext)();
        if(ACX && ACX.state === 'suspended') ACX.resume();
      } catch(x){}
      var pd = e.target.closest && e.target.closest('[data-lp]');
      if(!pd || !LF.G) return;
      e.preventDefault(); stop();
      P = {i:+pd.getAttribute('data-lp'), d:+pd.getAttribute('data-d'), held:false, x:e.clientX, y:e.clientY, id:e.pointerId};
      P.t = setTimeout(function(){
        if(!P) return;
        P.held = true; LF.addLife(P.i, 10 * P.d);
        P.r = setInterval(function(){ if(P) LF.addLife(P.i, 10 * P.d); }, 700);
      }, 450);
    });
    el.addEventListener('pointermove', function(e){
      if(P && e.pointerId === P.id && (Math.abs(e.clientX - P.x) > 25 || Math.abs(e.clientY - P.y) > 25)){ stop(); P = null; }
    });
    el.addEventListener('pointerup', function(e){
      if(!P || e.pointerId !== P.id) return;
      stop(); var h = P; P = null;
      if(!h.held && LF.G){ LF.addLife(h.i, h.d); try { if(navigator.vibrate) navigator.vibrate(8); } catch(x){} }
    });
    el.addEventListener('pointercancel', function(){ stop(); P = null; });
  })();

   
  /* Startspieler auswürfeln: Rahmen leuchten der Reihe nach auf, werden langsamer und bleiben bei einem Spieler stehen */
  var ROLL = false;
  function vib(ms){ try { if(navigator.vibrate) navigator.vibrate(ms); } catch(e){} }
  LF.rollFirst = function(){
    var G = LF.G; if(!ON || !G || ROLL) return;
    var al = LF.alive();
    if(al.length < 2){ if(G.rolling){ delete G.rolling; LF.save(); LF.changed(true); } return; }
    var win = Math.floor(Math.random() * al.length), steps = al.length * 3 + win, k = 0, delay = 70;
    ROLL = true; el.classList.add('rolling');
    if(!G.rolling){ G.rolling = true; LF.save(); LF.changed(true); }   /* Handys zeigen „wird ausgewürfelt“ */
    function clear(){ $$('#life .lt.roll').forEach(function(t){ t.classList.remove('roll'); }); }
    function stop(){
      ROLL = false; clear(); el.classList.remove('rolling', 'rolled');
      if(LF.G && LF.G.rolling){ delete LF.G.rolling; LF.save(); }
    }
    function step(){
      if(!ON || !LF.G){ stop(); if(LF.G && LF.G.mulp) LF.mulStart(); else if(LF.G) LF.changed(true); return; }
      clear();
      var i = al[k % al.length], t = $('#life .lt[data-i="' + i + '"]');
      if(t) t.classList.add('roll');
      vib(k >= steps ? [60, 60, 120] : 8);
      if(k >= steps){
        el.classList.add('rolled');
        return setTimeout(function(){
          stop();
          if(!LF.G) return;
          LF.startWith(i);
          App.toast(LF.G.p[i].n + ' beginnt!');
        }, 1100);
      }
      k++;
      delay = steps - k < 6 ? delay * 1.35 : Math.min(delay * 1.06, 140);
      setTimeout(step, delay);
    }
    step();
  };
  function roll(k){
    if(k === 'first'){ App.sheet.close(); return setTimeout(LF.rollFirst, 250); }
    if(k === 'd6') TOOL = 'W6: ' + (1 + Math.floor(Math.random() * 6));
    else if(k === 'd20') TOOL = 'W20: ' + (1 + Math.floor(Math.random() * 20));
    else if(k === 'coin') TOOL = Math.random() < .5 ? 'Kopf' : 'Zahl';
    else if(k === 'pl'){ var a = LF.alive(); TOOL = a.length ? esc(LF.G.p[a[Math.floor(Math.random() * a.length)]].n) : '–'; }
    tools();
  }
  function action(v){
    var a = v.split('|'), x = a[0], n = +a[1], G = LF.G;
    switch(x){
      case 'rg': RO[n] = !opened(n); RT[n] = 0; return refresh(true);   /* Commander-Schaden auf-/zuklappen */
      case 'pl': return playerSheet(n);
      case 'cmd': return cmdSheet(n);
      case 'menu': return menu();
      case 'tools': return tools();
      case 'undo': return LF.undo();
      case 'next': return LF.next();
      case 'pause': App.sheet.close(); LF.pause(false); return refresh(true);
      case 'resume': LF.resume(); return refresh(true);
      case 'rot': G.off = (G.off + 1) % G.p.length; LF.save(); render(); return menu();
      case 'dir': G.ccw = !G.ccw; LF.save(); render(); return menu();
      case 'revdir': LF.reverse(); App.toast(LF.G.rev ? 'Spielrichtung umgekehrt' : 'Spielrichtung wieder normal'); return menu();
      case 'rem':
        var o = [0, 2, 3, 5, 8];
        LF.opt.rem = o[(o.indexOf(LF.opt.rem) + 1) % o.length]; LF.saveOpt(); refresh(true); return menu();
      case 'view':
        LF.opt.view = {auto:'table', table:'screen', screen:'auto'}[LF.opt.view || 'auto']; LF.saveOpt(); RO = {}; render(); return menu();
      case 'snd': LF.opt.snd = !LF.opt.snd; LF.saveOpt(); if(LF.opt.snd) beep(1); return menu();
      case 'cmdlife': G.cmdLife = !G.cmdLife; LF.save(); return menu();
      case 'send': if(App.sheet.isOpen()) App.sheet.close(); return LF.toForm();
      case 'reset': return confirmIn('Alle Werte zurücksetzen?', 'doreset');
      case 'discard': return confirmIn('Spiel wirklich verwerfen?', 'dodiscard');
      case 'doreset':
        LF.newGame(G.p.map(function(p){ return {p:p.n, d:p.deck}; }), {life:G.start, cmdLife:G.cmdLife});
        App.sheet.close(); return render();
      case 'dodiscard': App.sheet.close(); LF.discard(); App.emit('lifeEnded'); return close();
      case 'hide': return close();
      case 'mon': case 'ini': return LF.toggle(x, n);
      case 'iap': {   /* iap|ctr|i: Gegner auswählen · iap|grl|i: Betroffene auswählen (Mehrfachauswahl) */
        var k = a[1], me = +a[2], q = G.p[me];
        if(k === 'grl' && a.length < 4) SALT = {};
        return open('ia', me, '<h2>' + (k === 'ctr' ? App.ic('nein') + ' Wen countert ' + esc(q.n) + '?' : App.ic('salt') + ' Wen hat ' + esc(q.n) + ' getroffen?') + '</h2>' +
          (k === 'grl' ? '<div class="hint">Alle antippen, die betroffen sind. Sie werden salzig.</div>' : '') +
          G.p.map(function(o, j){
            if(j === me) return '';
            if(k === 'grl') return '<button type="button" class="opt' + (SALT[j] ? ' sel' : '') + '" data-lx="iat|' + me + '|' + j + '"><span class="pdot" style="background:' + App.pcolor(o.n) + '"></span> ' + esc(o.n) + (SALT[j] ? ' ✓' : '') + '</button>';
            return '<button type="button" class="opt" data-lx="iax|' + k + '|' + me + '|' + j + '"><span class="pdot" style="background:' + App.pcolor(o.n) + '"></span> ' + esc(o.n) +
              (j === G.act ? ' <span class="mut">(am Zug)</span>' : '') + '</button>';
          }).join('') + (k === 'grl' ? '<button type="button" class="btn" data-lx="iag|' + me + '" style="width:100%;margin-top:8px">' + App.ic('salt','cur') + ' Salz streuen</button>' : '') +
          '<button type="button" class="opt" data-lx="pl|' + me + '" style="margin-top:8px">‹ Zurück</button>');
      }
      case 'iat': {   /* Betroffenen an-/abwählen */
        var tj = +a[2]; SALT[tj] = !SALT[tj];
        return action('iap|grl|' + a[1] + '|x');
      }
      case 'iag': {   /* Salz auf alle Gewählten */
        var gm = +a[1], any = false, sel = Object.keys(SALT).filter(function(j){ return SALT[j] && +j !== gm; });
        sel.forEach(function(j){ LF.interact(gm, +j, 'grl', null, sel.length > 1); any = true; });   /* mehrere = nie zusammenlegen */
        SALT = {};
        if(!any) return App.toast('Niemanden gewählt.');
        App.sheet.close(); return;
      }
      case 'iax': {
        var k2 = a[1], me2 = +a[2], o2 = +a[3];
        LF.interact(me2, o2, 'ctr');
        App.sheet.close(); return;
      }
      case 'safe':
        LF.toggleSafe(n);
        if(LF.G.p[n].out) App.toast(LF.G.p[n].n + ' ist ausgeschieden (' + LF.G.p[n].why + ').');
        return playerSheet(n);
      case 'act': if(!LF.setAct(n)) return App.toast(G.p[n].n + ' ist ausgeschieden.'); return App.sheet.close();
      case 'out':
        if(!LF.concede(n)) App.toast(G.p[n].n + ' ist ausgeschieden (' + G.p[n].why + '). Zum Korrigieren den Wert ändern oder Rückgängig nutzen.');
        return;
      case 'win': return LF.toggleWin(n);
    }
  }
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    var b = e.target.closest('[data-la],[data-lx],[data-lr],[data-ls],[data-ll]');
    if(!b || b.disabled) return;
    var v;
    if((v = b.getAttribute('data-ll')) !== null){
      LF.opt.life = +v;
      $$('[data-ll]', b.parentNode).forEach(function(x){ x.classList.toggle('on', x === b); });
      return;
    }
    if((v = b.getAttribute('data-ls')) !== null){
      if(v === 'new'){
        var c = $('#lscmd'); LF.opt.cmdLife = c ? c.checked : true; LF.saveOpt();
        if(SETUP.length < 2) return;
        LF.newGame(SETUP, LF.opt);
      }
      App.sheet.close(); show(); return;
    }
    if(!LF.G || !ON) return;
    if((v = b.getAttribute('data-la')) !== null){
      var p = v.split('|'), d = +p.pop(), k = p[0], i = +p[1];
      if(!LF.G.p[i]) return;
      if(k === 'life') LF.addLife(i, d);
      else if(k === 'cmd') LF.addCmd(i, +p[2], +p[3] || 0, d);
      else if(['poi', 'tax', 'en', 'exp', 'rad'].indexOf(k) >= 0) LF.addCnt(i, k, d);
      return;
    }
    if((v = b.getAttribute('data-lr')) !== null) return roll(v);
    if((v = b.getAttribute('data-lx')) !== null) return action(v);
  });

  /* Tab oder App geschlossen, während der Zähler offen war: beim nächsten Start direkt wieder in den Zähler */
  var BACK = false;
  App.on('data', function(){
    if(BACK) return; BACK = true;
    if(!ON && LF.G && App.store.get('ct_lon')) setTimeout(function(){ if(!ON && LF.G) show(); }, 300);
  });

  App.champHtml = function(o){
    return '<div class="champ" style="--pc:' + App.pcolor(o.n) + '"><div class="chbg"' +
      (o.art ? ' style="background-image:url(\'' + esc(o.art.replace(/'/g, '%27')) + '\')"' : '') + '></div><div class="chsh"></div><canvas class="chcf"></canvas>' +
      '<div class="chc" style="transform:rotate(' + (o.rot || 0) + 'deg)"><div class="chtag">Sieg</div>' + App.avatar(o.n, 'lg') +
      '<div class="chname">' + esc(o.n) + '</div>' + (o.deck ? '<div class="chdeck">' + esc(o.deck) + (o.alt ? ' · Alternativsieg' : '') + '</div>' : (o.alt ? '<div class="chdeck">Alternativsieg</div>' : '')) +
      '<div class="chst"><div><b>' + o.round + '</b><span>Runden</span></div><div><b>' + o.time + '</b><span>Spielzeit</span></div><div><b>' + o.kills + '</b><span>Kills</span></div></div>' +
      (o.btns || '') + '</div></div>';
  };
  /* Konfetti auf einer Leinwand; respektiert „Bewegung reduzieren“ */
  App.confetti = function(cv, colors, ms){
    if(!cv || !cv.getContext) return;
    try { if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return; } catch(e){}
    var dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    if(!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr;
    var x = cv.getContext('2d'); x.scale(dpr, dpr);
    var P = [], end = Date.now() + (ms || 4000), N = Math.max(60, Math.min(170, Math.round(W * H / 4500))), k = 0;
    function add(n){
      for(var i = 0; i < n; i++, k++) P.push({x:Math.random() * W, y:-20 - Math.random() * H * 0.6, vx:(Math.random() - .5) * 2.6, vy:1.6 + Math.random() * 3,
        r:Math.random() * 6.28, vr:(Math.random() - .5) * .3, s:5 + Math.random() * 8, c:colors[k % colors.length]});
    }
    add(N);
    (function frame(){
      if(!cv.isConnected) return;
      x.clearRect(0, 0, W, H);
      var now = Date.now();
      if(now < end) add(2);
      P.forEach(function(p){
        p.x += p.vx; p.y += p.vy; p.vy += .025; p.r += p.vr;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore();
      });
      P = P.filter(function(p){ return p.y < H + 30; });
      if(P.length || now < end) requestAnimationFrame(frame); else x.clearRect(0, 0, W, H);
    })();
  };
})();
