(function(){
  var store = App.store, PKEY = 'ct_pend2';
  var LF = App.LF = {
    G:null, LD:{},
    opt:{life:40, cmdLife:true, rem:3, snd:false},
    hooks:{menu:[], player:[], hub:[], setup:[], badge:[], reopen:{}}
  };
  var UNDO = [], SNAP = {k:'', t:0}, BT = {};

  function changed(noSheet){ App.emit('life', noSheet); }
  LF.changed = changed;

   
  function gx(){
    var G = LF.G; if(!G) return;
    if(!G.turns) G.turns = [];
    if(!G.dmg) G.dmg = [];
    if(!G.ia) G.ia = [];   /* Interaktionen: {f, t (Sitze), k: ctr|grl|rev, r: Runde, id, ts}; f = wer es getan hat */
    if(!G.elim) G.elim = [];
    if(G.off === undefined) G.off = 0;
    if(G.ccw === undefined) G.ccw = false;
    if(G.rev === undefined) G.rev = false;
    if(G.first === undefined) G.first = 0;
    if(!G.log) G.log = [];   /* Lebensverlauf: [Runde, Leben Sitz 1, Sitz 2, …] am Ende jeder Runde */
    if(G.cmdLife === undefined) G.cmdLife = true;
    G.p.forEach(function(p){
      if(!p.vis) p.vis = {};
      if(!p.cmd) p.cmd = {};
      ['poi', 'tax', 'en', 'exp', 'rad'].forEach(function(k){ p[k] = p[k] || 0; });
    });
  }
  LF.gx = gx;
  LF.save = function(){ store.setJson('ct_life', LF.G); };
  LF.saveOpt = function(){ store.setJson('ct_lopt', LF.opt); };
  (function(){
    var g = store.json('ct_life', null);
    LF.G = (g && Array.isArray(g.p) && g.p.length) ? g : null;
    var o = store.json('ct_lopt', null);
    if(o) Object.assign(LF.opt, o);
    gx();
  })();

  /* lobby = Spiel angelegt, Uhr steht, Handys können sich schon verbinden; LF.begin() startet */
  LF.newGame = function(seats, o, lobby){
    o = o || LF.opt;
    var keep = (LF.G && LF.G.p.length === seats.length) ? {off:LF.G.off || 0, ccw:!!LF.G.ccw} : {off:0, ccw:false};
    var now = Date.now();
    LF.G = {start:o.life, cmdLife:o.cmdLife !== false, round:1, act:0, first:0, t0:now, tt:now,
      elim:[], win:null, mon:null, ini:null, off:keep.off, ccw:keep.ccw, rev:false, pauseAt:null, pauseAuto:false, turns:[], dmg:[], ia:[],
      p:seats.map(function(s){
        return {n:s.p, deck:s.d || '', life:o.life, poi:0, tax:0, en:0, exp:0, rad:0, cmd:{}, vis:{}, out:null, why:''};
      })};
    if(lobby){ LF.G.lobby = true; LF.G.pauseAt = now; }
    UNDO = []; SNAP = {k:'', t:0}; LF.LD = {};
    LF.save();
  };
  LF.begin = function(){
    var G = LF.G; if(!G) return;
    var now = Date.now();
    G.lobby = false; G.pauseAt = null; G.pauseAuto = false; G.t0 = G.tt = now;
    LF.save(); changed();
  };
  /* Startspieler setzen (nach dem Auswürfeln) */
  LF.startWith = function(i){
    var G = LF.G; if(!G || !G.p[i] || G.p[i].out) return;
    G.act = G.first = i; G.tt = Date.now();
    LF.save(); changed();
    App.emit('lifeTurn');
  };
  LF.discard = function(){ LF.G = null; UNDO = []; LF.LD = {}; LF.save(); };

   
  LF.snap = function(key){
    var now = Date.now();
    if(key && key === SNAP.k && now - SNAP.t < 1500){ SNAP.t = now; return; }
    SNAP = {k:key || '', t:now};
    UNDO.push(JSON.stringify(LF.G));
    if(UNDO.length > 150) UNDO.shift();
  };
  LF.canUndo = function(){ return UNDO.length > 0; };
  LF.undo = function(){
    if(!UNDO.length) return;
    LF.G = JSON.parse(UNDO.pop()); SNAP = {k:'', t:0}; LF.LD = {};
    gx(); LF.save(); changed();
  };

   
  LF.alive = function(){ var a = []; LF.G.p.forEach(function(p, i){ if(!p.out) a.push(i); }); return a; };
  /* Spielrichtung: G.rev = umgekehrt (z. B. durch eine Karte) */
  function step(G, k){ var n = G.p.length; return ((G.act + (G.rev ? -k : k)) % n + n) % n; }
  LF.nextAlive = function(){
    var G = LF.G, n = G.p.length;
    for(var k = 1; k <= n; k++){ var j = step(G, k); if(!G.p[j].out) return j; }
    return G.act;
  };
  LF.sources = function(j){
    var q = LF.G.p[j], d = App.deck(q.deck), parts = d && d.Commander ? String(d.Commander).split(' & ') : [];
    if(parts.length === 2) return parts.map(function(c){ return q.n + ' (' + c.split(',')[0].trim() + ')'; });
    return [q.n];
  };
  function bump(i, d){
    var now = Date.now(), c = LF.LD[i];
    LF.LD[i] = {v:(c && now - c.t < 1600 ? c.v : 0) + d, t:now};
    clearTimeout(BT[i]);
    BT[i] = setTimeout(function(){ delete LF.LD[i]; changed(true); }, 1700);
  }
  function reason(p){
    if(p.safe) return '';   /* „Kann nicht verlieren“ (z. B. Platinum Angel): kein automatisches Ausscheiden */
    if(p.life <= 0) return 'Leben auf 0';
    if(p.poi >= 10) return '10 Gift-Marken';
    for(var k in p.cmd){ if(p.cmd[k] >= 21) return '21 Commander-Schaden von ' + k; }
    return '';
  }
  function advance(){
    var G = LF.G, n = G.p.length, wrapped = false;
    for(var k = 1; k <= n; k++){
      var j = step(G, k);
      if(j === G.first) wrapped = true;
      if(!G.p[j].out){ G.act = j; break; }
    }
    if(wrapped){ (G.log = G.log || []).push([G.round].concat(G.p.map(function(p){ return p.life; }))); G.round++; }
    G.tt = Date.now();
  }

   
  /* ---------- Interaktionen: NEIN! (Counter), RACHE (Salz), Rache ist süss ---------- */
  var IA_SAME = 30000;   /* NEIN! und RACHE zum selben Paar innerhalb 30 s = ein Ereignis */
  /* f = wer es getan hat, t = wen es traf. k: ctr = gecountert, grl = Salz (t ist salzig wegen f) */
  /* noMerge: Salz an mehrere (z. B. Wipe) wird nie mit einem NEIN! zusammengelegt */
  LF.interact = function(f, t, k, id, noMerge){
    var G = LF.G; if(!G || !G.p[f] || !G.p[t] || f === t || (k !== 'ctr' && k !== 'grl')) return null;
    if(id && G.ia.some(function(e){ return e.id === id; })) return null;
    var now = Date.now();
    /* NEIN! des Täters und RACHE des Opfers zum selben Ereignis = ein Eintrag (Counter ist genauer als Salz).
       Dieselbe Art mehrfach (z. B. zweimal gecountert) zählt jedes Mal. */
    var other = k === 'ctr' ? 'grl' : 'ctr';
    var same = noMerge ? null : G.ia.filter(function(e){ return e.f === f && e.t === t && e.k === other && !e.merged && now - e.ts < IA_SAME; })[0];
    if(same){
      LF.snap(); same.merged = true;
      var was = same.k;
      if(k === 'ctr') same.k = 'ctr';
      LF.save(); changed();
      return {merged:true, id:same.id, was:was};
    }
    LF.snap();
    var e = {f:f, t:t, k:k, r:G.round, id:id || ('c' + now.toString(36)), ts:now};
    G.ia.push(e);
    LF.save(); changed();
    return e;
  };
  LF.unInteract = function(id){
    var G = LF.G; if(!G || !id) return;
    var n = G.ia.length;
    G.ia = G.ia.filter(function(e){ return e.id !== id; });
    if(G.ia.length !== n){ LF.snap(); LF.save(); changed(); }
  };
  /* Salz: wie salzig ist Spieler i (Einträge, in denen i das Opfer ist) */
  LF.grudges = function(i){ return (LF.G && LF.G.ia || []).filter(function(e){ return e.k === 'grl' && e.t === i; }).length; };
  /* i ist ausgeschieden: war der Killer salzig wegen i? → Rache ist süss */
  function revenge(i){
    var G = LF.G, p = G.p[i], ki = -1;
    G.p.forEach(function(q, j){ if(q.n === p.killer) ki = j; });
    if(ki < 0 || ki === i) return;
    var had = G.ia.some(function(e){ return e.k === 'grl' && e.f === i && e.t === ki; });
    if(had && !G.ia.some(function(e){ return e.k === 'rev' && e.f === ki && e.t === i; }))
      G.ia.push({f:ki, t:i, k:'rev', r:G.round, id:'r' + Date.now().toString(36) + i, ts:Date.now()});
  }
  function unRevenge(i){ var G = LF.G; G.ia = G.ia.filter(function(e){ return !(e.k === 'rev' && e.t === i); }); }

  LF.check = function(){
    var G = LF.G;
    G.p.forEach(function(p, i){
      var r = reason(p);
      if(r && !p.out){ p.out = 'auto'; p.why = r; G.elim.push(i); if(p.lastBy) p.killer = p.lastBy; revenge(i); }
      else if(!r && p.out === 'auto'){ p.out = null; p.why = ''; delete p.killer; G.elim = G.elim.filter(function(x){ return x !== i; }); unRevenge(i); }
      else if(r && p.out === 'auto') p.why = r;
    });
    var al = LF.alive();
    if(!G.win || G.win.auto) G.win = (al.length === 1 && G.p.length > 1) ? {i:al[0], auto:true} : null;
    if(G.p[G.act] && G.p[G.act].out && al.length) advance();
    LF.save(); changed();
  };

   
  LF.addLife = function(i, d){ LF.snap('l' + i); LF.G.p[i].life += d; bump(i, d); LF.check(); };
  LF.addCnt = function(i, k, d){
    var p = LF.G.p[i];
    LF.snap(k + i);
    p[k] = Math.max(0, (p[k] || 0) + d);
    if(d > 0) p.vis[k] = 1;
    LF.check();
  };
   
  LF.addCmd = function(i, j, s, d){
    var G = LF.G, p = G.p[i]; if(!p || !G.p[j] || i === j) return;
    var src = LF.sources(j)[s || 0]; if(!src) return;
    var old = p.cmd[src] || 0, v = Math.max(0, old + d), real = v - old;
    if(!real) return;
    LF.snap('c' + i + src);
    p.cmd[src] = v;
    if(d > 0) p.vis['c:' + src] = j + '|' + (s || 0);
    G.dmg.push({f:G.p[j].n, t:p.n, n:real, k:'cmd', r:G.round});
    if(real > 0) p.lastBy = G.p[j].n;
    if(G.cmdLife){ p.life -= real; bump(i, -real); }
    LF.check();
  };
   
  LF.targets = function(from, a){
    return a.all ? LF.alive().filter(function(j){ return j !== from; })
                 : [a.to].filter(function(j){ return LF.G.p[j] && j !== from; });
  };
  LF.deal = function(from, a){
    var G = LF.G, att = G && G.p[from]; if(!att || G.win) return false;
    var tg = LF.targets(from, a); if(!tg.length) return false;
    var n = Math.max(1, Math.min(999, Math.round(+a.n) || 1)), k = String(a.k || 'dmg');
    var px = k === 'poi' ? 0 : Math.max(0, Math.min(99, Math.round(+a.px) || 0));   /* Gift zusätzlich zum Schaden (Toxic, Poisonous) */
    var si = k.indexOf('cmd') === 0 ? +k.slice(3) : -1, src = si >= 0 ? LF.sources(from)[si] : null;
    LF.snap();
    var x = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    tg.forEach(function(j){
      var p = G.p[j];
      if(k === 'poi'){ p.poi += n; p.vis.poi = 1; }
      else if(src){
        p.cmd[src] = (p.cmd[src] || 0) + n;
        p.vis['c:' + src] = from + '|' + si;
        if(G.cmdLife){ p.life -= n; bump(j, -n); }
      } else { p.life -= n; bump(j, -n); }
      G.dmg.push({f:att.n, t:p.n, n:n, k:k === 'poi' ? 'poi' : src ? 'cmd' : 'dmg', r:G.round, x:x});
      if(px){ p.poi += px; p.vis.poi = 1; G.dmg.push({f:att.n, t:p.n, n:px, k:'poi', r:G.round, x:x}); }
      p.lastBy = att.n;
    });
    if(a.ll && k !== 'poi'){
      att.life += n * tg.length; bump(from, n * tg.length);
      G.dmg.push({f:att.n, t:att.n, n:n * tg.length, k:'ll', r:G.round, x:x});   /* Lebensgewinn durch Lifelink (f = t) */
    }
    LF.check();
    return {t:'dmg', x:x, tg:tg, n:n, kk:k === 'poi' ? 'poi' : src ? 'cmd' : 'dmg', src:src || '', cl:!!G.cmdLife, ll:!!a.ll && k !== 'poi', px:px};
  };
  function unDeal(i, op){
    var G = LF.G, att = G.p[i];
    LF.snap();
    op.tg.forEach(function(j){
      var p = G.p[j]; if(!p) return;
      if(op.kk === 'poi') p.poi = Math.max(0, (p.poi || 0) - op.n);
      else if(op.kk === 'cmd'){ p.cmd[op.src] = Math.max(0, (p.cmd[op.src] || 0) - op.n); if(!p.cmd[op.src]) delete p.cmd[op.src]; if(op.cl){ p.life += op.n; bump(j, op.n); } }
      else { p.life += op.n; bump(j, op.n); }
      if(op.px) p.poi = Math.max(0, (p.poi || 0) - op.px);
    });
    if(op.ll && att){ att.life -= op.n * op.tg.length; bump(i, -op.n * op.tg.length); }
    G.dmg = G.dmg.filter(function(e){ return e.x !== op.x; });
    LF.check();
  }

  /* ---------- Rückgängig pro Spieler (Handy): nur die eigenen Aktionen, Schritt für Schritt ---------- */
  LF.track = function(i, op){
    var G = LF.G; if(!G || !op) return;
    var ub = G.ub = G.ub || {}, L = ub[i] = ub[i] || [], last = L[L.length - 1], now = Date.now();
    op.ts = now;
    var same = last && now - last.ts < 2000 && (op.t === 'life' || op.t === 'cnt' || op.t === 'cmd') &&
      last.t === op.t && last.k === op.k && last.j === op.j && last.s === op.s;
    if(same){ last.d += op.d; last.ts = now; if(!last.d) L.pop(); }   /* schnelle Tipps = ein Schritt */
    else L.push(op);
    if(L.length > 30) L.shift();
    LF.save();
  };
  LF.undoCount = function(i){ var G = LF.G; return G && G.ub && G.ub[i] ? G.ub[i].length : 0; };
  LF.turnState = function(){ var G = LF.G; return {act:G.act, tt:G.tt, round:G.round, tl:G.turns.length, ll:(G.log || []).length}; };
  LF.undoBy = function(i){
    var G = LF.G, L = G && G.ub && G.ub[i]; if(!L || !L.length) return false;
    var op = L.pop();
    if(op.t === 'life') LF.addLife(i, -op.d);
    else if(op.t === 'cnt') LF.addCnt(i, op.k, -op.d);
    else if(op.t === 'cmd') LF.addCmd(i, op.j, op.s, -op.d);
    else if(op.t === 'dmg') unDeal(i, op);
    else if(op.t === 'ia') LF.unInteract(op.id);
    else if(op.t === 'iam'){
      var e = G.ia.filter(function(x){ return x.id === op.id; })[0];
      if(e){ LF.snap(); e.merged = false; e.k = op.was; LF.save(); changed(); }
    }
    else if(op.t === 'out') LF.concede(i);
    else if(op.t === 'safe') LF.toggleSafe(i);
    else if(op.t === 'next'){
      var pr = op.pre;
      if(G.act === op.post && !G.win){   /* nur solange niemand weitergeschaltet hat */
        LF.snap();
        G.act = pr.act; G.tt = pr.tt; G.round = pr.round; G.turns.length = pr.tl; if(G.log) G.log.length = pr.ll;
        LF.save(); changed(); App.emit('lifeTurn');
      } else { LF.save(); changed(); }
    }
    return true;
  };

   
  LF.pause = function(auto){ var G = LF.G; if(!G || G.pauseAt) return; G.pauseAt = Date.now(); G.pauseAuto = !!auto; delete G.pb; LF.save(); };
  /* Pause von einem Handy: alle sehen, wer pausiert hat */
  LF.pauseBy = function(n){ var G = LF.G; if(!G || G.pauseAt || G.win || G.lobby) return; LF.pause(false); G.pb = String(n || ''); LF.save(); changed(); };
  LF.resumeBy = function(){ var G = LF.G; if(!G || !G.pauseAt) return; LF.resume(); changed(); };
  LF.resume = function(){
    var G = LF.G; if(!G || !G.pauseAt) return;
    var d = Date.now() - G.pauseAt;
    G.tt += d; G.t0 += d; G.pauseAt = null; G.pauseAuto = false; delete G.pb;
    LF.save();
  };
  LF.next = function(){
    var G = LF.G; if(!G || G.win || !LF.alive().length) return;
    if(G.pauseAt) LF.resume();
    LF.snap();
    var p = G.p[G.act], s = Math.round((Date.now() - G.tt) / 1000);
    if(p && !p.out && s >= 3) G.turns.push({p:p.n, r:G.round, s:s});
    advance();
    LF.save(); changed();
    App.emit('lifeTurn');
  };
  LF.setAct = function(i){
    var G = LF.G; if(G.p[i].out) return false;
    LF.snap(); G.act = i; G.tt = Date.now(); LF.save(); changed();
    return true;
  };
  LF.drawFirst = function(){
    var al = LF.alive(); if(!al.length) return null;
    var r = al[Math.floor(Math.random() * al.length)];
    LF.snap(); LF.G.act = LF.G.first = r; LF.G.tt = Date.now(); LF.save(); changed();
    return r;
  };
  LF.concede = function(i){
    var G = LF.G, p = G.p[i];
    if(p.out === 'auto') return false;
    LF.snap();
    if(p.out){ p.out = null; p.why = ''; G.elim = G.elim.filter(function(x){ return x !== i; }); }
    else { p.out = 'manual'; p.why = 'aufgegeben / ausgeschieden'; G.elim.push(i); }
    LF.check();
    return true;
  };
  LF.toggleWin = function(i){
    var G = LF.G; LF.snap();
    G.win = (G.win && G.win.i === i && !G.win.auto) ? null : {i:i, auto:false};
    if(!G.win) LF.check(); else { LF.save(); changed(); }
  };
  LF.reverse = function(){ var G = LF.G; if(!G) return; LF.snap(); G.rev = !G.rev; LF.save(); changed(); };
  /* Schutz an/aus; beim Ausschalten wird sofort geprüft (Leben ≤ 0 → scheidet aus) */
  LF.toggleSafe = function(i){ var p = LF.G.p[i]; if(!p) return; LF.snap(); p.safe = !p.safe; if(!p.safe) delete p.safe; LF.check(); };
  LF.toggle = function(k, i){ LF.snap(); LF.G[k] = LF.G[k] === i ? null : i; LF.save(); changed(); };

   
   
  LF.order = function(){
    var G = LF.G, seen = {}, out = [];
    function add(i){ if(i !== null && i !== undefined && !seen[i]){ seen[i] = true; out.push(i); } }
    add(G.win ? G.win.i : null);
    LF.alive().sort(function(a, b){ return G.p[b].life - G.p[a].life; }).forEach(add);
    G.elim.slice().reverse().forEach(add);
    G.p.forEach(function(p, i){ add(i); });
    return out;
  };
  function pendingData(){
    var G = LF.G, t = G.turns.slice(), p = G.p[G.act], s = Math.round(((G.pauseAt || Date.now()) - G.tt) / 1000);
    if(p && s >= 3) t.push({p:p.n, r:G.round, s:s});
    var agg = {}, rows = [];
    G.dmg.forEach(function(e){ var k = e.f + '|' + e.t + '|' + e.k; agg[k] = (agg[k] || 0) + e.n; });
    Object.keys(agg).forEach(function(k){ if(agg[k] > 0){ var x = k.split('|'); rows.push({f:x[0], t:x[1], k:x[2], n:agg[k]}); } });
    G.p.forEach(function(q){ if(q.out && q.killer && q.killer !== q.n) rows.push({f:q.killer, t:q.n, k:'kill', n:1}); });
    var ia = {};
    (G.ia || []).forEach(function(e){ if(!G.p[e.f] || !G.p[e.t]) return; var k = G.p[e.f].n + '|' + G.p[e.t].n + '|' + e.k; ia[k] = (ia[k] || 0) + 1; });
    Object.keys(ia).forEach(function(k){ var x = k.split('|'); rows.push({f:x[0], t:x[1], k:x[2], n:ia[k]}); });
    var lr = [[0].concat(G.p.map(function(){ return G.start; }))].concat(G.log || []);
    lr.push([G.round].concat(G.p.map(function(q){ return q.life; })));
    return {ts:Date.now(), t:t, d:rows, l:{p:G.p.map(function(q){ return q.n; }).join('|'), r:lr}};
  }
  LF.toForm = function(){
    var G = LF.G; if(!G || !App.entry) return;
    var st = App.entry.state(), cur = {};
    st.seats.forEach(function(s){ cur[s.p] = s.d; });
    store.setJson(PKEY, pendingData());
    st.seats = G.p.filter(function(p){ return App.playerExists(p.n); }).map(function(p){
      var id = cur[p.n] || p.deck;
      return {p:p.n, d:(id && App.deck(id)) ? id : ''};
    });
    st.rank = LF.order().map(function(i){ return G.p[i].n; }).filter(App.playerExists);
    st.tie = {}; st.rounds = String(G.round); st.tried = false; st.mode = 'post';
    st.first = G.p[G.first] && App.playerExists(G.p[G.first].n) ? G.p[G.first].n : '';
    st.dur = Math.max(1, Math.round(((G.pauseAt || Date.now()) - G.t0) / 1000));
    st.date = App.u.today();
    LF.discard();
    App.emit('lifeEnded');
    if(LF.close) LF.close();
    App.show('new'); App.refreshTab('new'); window.scrollTo(0, 0);
    setTimeout(function(){ var b = $('#t-new [data-e="submit"]'); if(b) b.click(); }, 300);
  };

   
  App.on('gameSaved', function(g, edit){
    if(edit) return;
    var pd = store.json(PKEY, null); if(!pd) return;
    store.set(PKEY, null);
    if(Date.now() - pd.ts > 86400000) return;
    var names = g.players.map(function(p){ return p.player; });
    var t = (pd.t || []).filter(function(x){ return names.indexOf(x.p) >= 0; });
    var d = (pd.d || []).filter(function(x){ return names.indexOf(x.f) >= 0 && names.indexOf(x.t) >= 0; });
    if(t.length) App.call('saveTurns', [g.id, t], 60000).then(function(l){
      if(Array.isArray(l)){ App.D.turns = l; App.invalidate(['players']); }
    }, function(e){ App.toast('Zugzeiten nicht gespeichert: ' + App.err(e), true); });
    if(d.length) App.call('saveDamage', [g.id, d], 60000).then(function(l){
      if(Array.isArray(l)){ App.D.damage = l; App.invalidate(['players']); }
    }, function(e){ App.toast('Schadensdaten nicht gespeichert: ' + App.err(e), true); });
    if(pd.l && Array.isArray(pd.l.r) && pd.l.r.length > 1) App.call('saveLifelog', [g.id, pd.l], 60000)
      .catch(function(e){ App.toast('Lebensverlauf nicht gespeichert: ' + App.err(e), true); });
  });
})();
