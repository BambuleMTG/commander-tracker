/* Münzen, Packs, Profilrahmen und freischaltbare Emotes.
   Münzen werden nie gespeichert, sondern aus den Spielen berechnet: verdient + geschenkt (bonus/{Spieler}, setzt nur der Admin) + zurück für Doppelte − ausgegeben für Packs.
   Gespeichert sind nur geöffnete Packs (packs/{Spieler}/{id} = {t, a, b, c}; Packs bis 31.12.2026 ohne c), der angelegte Rahmen (frames/{Spieler}) und das Gratis-Emote (gifts/{Spieler}, einmal pro Spieler). Persönliche Geschenke: AppPresents.js. */
(function(){
  var C = App.C;
  C.PACK_COST = 100; C.PACK_SIZE = 3; C.COIN_GAME = 50; C.COIN_PLACE = {1:50, 2:30, 3:15};
  var W = {}, REF = null;

  /* Was in Packs steckt: Rahmen und Emotes mit Seltenheit */
  App.itemDef = function(id){ return App.frameDef(id) || App.emotes.drop(id); };
  App.items = function(){ return App.FRAMES.concat(App.emotes.drops()); };

  /* ---------- Guthaben ---------- */
  App.coinsFor = function(place, n){ return C.COIN_GAME + (place < n ? C.COIN_PLACE[place] || 0 : 0); };   /* letzter Platz: nur fürs Mitspielen */
  function calc(){
    var D = App.D, by = {}, sum = {};
    REF = D.packs; W = {};
    D.participants.forEach(function(p){ (by[p.GameID] = by[p.GameID] || []).push(p); });
    Object.keys(by).forEach(function(id){
      var ps = by[id], pl = App.gamePlaces(ps).places; if(ps.length < 2) return;
      ps.forEach(function(p, i){ sum[p.Player] = (sum[p.Player] || 0) + App.coinsFor(pl[i], ps.length); });
    });
    D.players.forEach(function(p){ fill(p.Name, (sum[p.Name] || 0) + ((D.bonus || {})[p.Name] || 0)); });
  }
  function fill(n, earned){
    var own = {}, back = 0, L = App.D.packs[n] || [], g = (App.D.gifts || {})[n], ids;
    if(g && App.emotes.drop(g)) own[g] = 1;
    L.forEach(function(x){ x.f.forEach(function(id){
      var f = App.itemDef(id); if(!f) return;
      if(own[id]) back += App.RAR[f.r].back;
      own[id] = (own[id] || 0) + 1;
    }); });
    ((App.D.presents || {})[n] || []).forEach(function(x){   /* persönliche Geschenke zählen erst nach dem Auspacken */
      var f = x.o && x.i && App.itemDef(x.i); if(x.o && x.c) back += x.c; if(!f) return;
      if(own[x.i]) back += App.RAR[f.r].back;
      own[x.i] = (own[x.i] || 0) + 1;
    });
    ids = Object.keys(own);
    W[n] = {earned:earned, own:own, packs:L.length, num:ids.length, nf:ids.filter(App.frameDef).length, coins:Math.max(0, earned + back - L.length * C.PACK_COST)};
  }
  App.wallet = function(n){
    if(n === App.TEST){   /* Testspieler: alles freigeschaltet, keine Münzen */
      var own = {}, L = App.items(); L.forEach(function(f){ own[f.id] = 1; });
      return {earned:0, own:own, packs:0, num:L.length, nf:App.FRAMES.length, coins:0};
    }
    if(REF !== App.D.packs) calc(); return W[n] || {earned:0, own:{}, packs:0, num:0, nf:0, coins:0}; };
  App.setPacks = function(n, L){ var e = App.wallet(n).earned; App.D.packs[n] = L; fill(n, e); };
  App.setPresent = function(n, id, at){ var e = App.wallet(n).earned; ((App.D.presents || {})[n] || []).forEach(function(x){ if(x.id === id) x.o = at; }); fill(n, e); };
  App.setGift = function(n, id){ var e = App.wallet(n).earned; App.D.gifts[n] = id; fill(n, e); };
  function gift(n){ return !!n && n !== App.TEST && App.dataReady && App.playerExists(n) && !(App.D.gifts || {})[n]; }   /* noch nicht ausgepackt */
  App.on('data', calc);
  /* Angelegter Rahmen; zählt nur, wenn er auch gezogen wurde */
  App.frameOf = function(n){ var id = (App.D.frames || {})[n]; return id && App.frameDef(id) && App.wallet(n).own[id] ? id : ''; };
  function ready(n){ return Math.floor(App.wallet(n).coins / C.PACK_COST); }
  function pk(k){ return k + (k === 1 ? ' Pack' : ' Packs'); }

  /* ---------- Pack als HTML (250 × 424, Abriss bei 51) ---------- */
  var SEG = 14, SW = 250 / SEG;
  function face(n){
    var K = (App.S && App.S.K) || {}, d = App.D.decks.filter(function(x){ return x.Owner === n && x.Commander; })
      .sort(function(a, b){ return ((K[b.DeckID] || {}).games || 0) - ((K[a.DeckID] || {}).games || 0); })[0];
    return d ? '<img class="pkart" alt="" src="' + esc(App.artUrl(d.Commander)) + '" onerror="this.remove()">' : '';
  }
  function packHtml(n){
    var s = '', i, poly = [];
    for(i = 0; i < SEG; i++) s = '<span class="pksg" style="left:' + (i === SEG - 1 ? 250 - SW : -SW) + 'px">' + s + '<span class="pksf" style="background-position:0 0,' + (-i * SW) + 'px 0"></span></span>';
    for(i = 0; i < SEG; i++) poly.push((i * SW).toFixed(1) + 'px 5px', ((i + .5) * SW).toFixed(1) + 'px 0');
    poly.push('250px 5px', '250px 100%', '0 100%');
    return '<span class="pkback"></span><span class="pkbody" style="clip-path:polygon(' + poly.join(',') + ')">' + face(n) + '<span class="pkshade"></span><img class="pklogo" alt="" src="' + esc(App.cv.logoSrc()) + '">' +
      '<span class="pklbl">Arena<br>Pack<small>Rahmen &amp; Emotes</small></span><span class="pkcrimp"></span><span class="pkfoil"></span></span><span class="pkglow"></span><span class="pkstrip">' + s + '</span>';
  }
  function mini(n){ return '<span class="pkmini" aria-hidden="true"><span class="pkp">' + packHtml(n) + '</span></span>'; }

  /* ---------- Karte auf „Spielen“ ---------- */
  function progress(n){
    if(n === App.TEST) return '<small>Alles freigeschaltet</small>';
    var c = App.wallet(n).coins, r = ready(n);
    return r ? '<b class="pkrdy">' + pk(r) + ' bereit</b>' : '<span class="pkbar"><i style="width:' + c + '%"></i></span><small>Noch ' + (C.PACK_COST - c) + ' Münzen bis zum nächsten Pack</small>';
  }
  function tile(){
    var me = App.me && App.me();
    if(!App.dataReady) return '';
    return '<button type="button" class="pktile" data-pk="' + (me ? 'show' : 'who') + '">' + mini(me) + '<span class="pkt"><b>Packs &amp; Sammlung</b>' +
      (me ? '<span class="pkc">' + App.ic('coin') + ' ' + App.wallet(me).coins + ' Münzen</span>' + (gift(me) ? '<b class="pkrdy">Gratis-Emote für dich</b>' : progress(me)) : '<small>Wähle deinen Namen, um deine Münzen zu sehen</small>') + '</span></button>';
  }

  /* ---------- Sammlung ---------- */
  function prev(n, id, anim){
    var s = App.avatarSrc(n);
    return '<span class="pkav"><span class="pkim" style="background:' + App.pcolor(n) + '">' + (s ? '<img alt="" src="' + esc(s) + '" onerror="this.remove()">' : '') + '<i>' + esc(String(n).charAt(0)) + '</i></span>' +
      (id ? anim ? App.frameSvg(id) : '<img class="pffr" alt="" src="' + App.frameSrc(id) + '">' : '') + '</span>';
  }
  var VIEW = 'f';   /* f = Rahmen, e = Emotes */
  function show(n, view){
    var me = App.me && App.me(); n = n || me; if(view) VIEW = view;
    if(!n) return who();
    var w = App.wallet(n), mine = n === me, cur = App.frameOf(n), r = ready(n), h = '', emo = VIEW === 'e', all = emo ? App.emotes.drops() : App.FRAMES, num = emo ? w.num - w.nf : w.nf;
    h += '<h2>' + (mine ? 'Packs &amp; Sammlung' : 'Sammlung von ' + esc(n)) + '</h2>';
    if(mine) h += '<div class="pkhd">' + mini(n) + '<div class="pkt"><span class="pkbal">' + App.ic('coin') + '<b>' + w.coins + '</b> Münzen</span>' + progress(n) +
      (r ? '<button type="button" class="btn" data-pk="open">Pack öffnen</button><small>' + C.PACK_COST + ' Münzen pro Pack</small>' : '') + '</div></div>';
    if(mine) h += App.presents.tile();
    if(mine && gift(n)) h += '<div class="pkgift">' + App.ic('gift', 'cur') + '<span><b>Geschenk für dich</b><small>Ein zufälliges Emote, gratis</small></span><button type="button" class="btn" data-pk="gift">Auspacken</button></div>';
    h += '<div class="pktabs" role="group" aria-label="Sammlung">' + [['f', 'Rahmen', w.nf, App.FRAMES.length], ['e', 'Emotes', w.num - w.nf, App.emotes.drops().length]].map(function(x){
      return '<button type="button" data-pk="tab" data-v="' + x[0] + '" data-n="' + esc(n) + '" aria-pressed="' + (VIEW === x[0]) + '">' + x[1] + ' <small>' + x[2] + ' von ' + x[3] + '</small></button>';
    }).join('') + '</div>' +
      (emo ? '<div class="hint pkhint">' + 'Antippen, um ein Emote gross zu sehen. ' + (mine ? 'Freigeschaltete Emotes kannst du im Spiel zeigen. Die Kobolde hat jeder von Anfang an.' : 'Die Kobolde hat jeder von Anfang an.') + '</div>' :
      mine && num ? '<div class="hint pkhint">Antippen, um einen Rahmen anzulegen. Alle sehen ihn um dein Profilbild.</div>' : '');
    ['m', 'r', 'u', 'c'].forEach(function(k){
      var L = all.filter(function(f){ return f.r === k; }); if(!L.length) return;
      h += '<div class="pkrar" style="--rc:' + App.RAR[k].col + '">' + App.RAR[k].n + '</div><div class="pkgrid">' + L.map(function(f){
        var has = w.own[f.id];
        if(emo) return '<button type="button" class="pkf pke' + (has ? '' : ' no') + '" data-pk="zoom" data-f="' + f.id + '" data-n="' + esc(n) + '" aria-label="' + esc(f.n) + ' gross ansehen">' + App.emotes.svg(f.id, App.pcolor(n)) + '<b>' + esc(f.n) + '</b><small>' + (has ? (has > 1 ? has + '× erhalten' : 'Freigeschaltet') : 'Fehlt noch') + '</small></button>';
        return '<button type="button" class="pkf' + (has ? '' : ' no') + (cur === f.id ? ' on' : '') + '"' + (has && mine ? ' data-pk="set" data-f="' + f.id + '" aria-pressed="' + (cur === f.id) + '"' : ' disabled') + '>' + prev(n, f.id) +
          '<b>' + f.n + '</b><small>' + (cur === f.id ? 'Angelegt' : has ? (has > 1 ? has + '× gezogen' : 'Gesammelt') : 'Fehlt noch') + '</small></button>';
      }).join('') + '</div>';
    });
    if(mine && cur && !emo) h += '<button type="button" class="btn sec pknone" data-pk="set" data-f="">Rahmen ablegen</button>';
    if(mine) h += '<div class="pfsec">So bekommst du Münzen</div><div class="pkrules">' +
      [['Mitspielen', '+' + C.COIN_GAME], ['Platz 1', '+' + C.COIN_PLACE[1]], ['Platz 2', '+' + C.COIN_PLACE[2]], ['Platz 3', '+' + C.COIN_PLACE[3]]].map(function(x){ return '<div class="pffact"><span class="l">' + x[0] + '</span><b>' + x[1] + '</b></div>'; }).join('') +
      '</div><p class="hint">Der letzte Platz bekommt nur die Münzen fürs Mitspielen. Frühere Spiele zählen mit.</p><p class="hint">In jedem Pack sind drei Rahmen oder Emotes, mindestens eines davon ungewöhnlich oder besser. Für doppelte gibt es Münzen zurück: ' +
      ['c', 'u', 'r', 'm'].map(function(k){ return App.RAR[k].n + ' ' + App.RAR[k].back; }).join(', ') + '.</p>';
    App.sheet.open(h, {key:'packs'});
  }
  /* ---------- Emote gross ansehen (aus der Sammlung). Fehlende bleiben abgedunkelt wie in der Liste ---------- */
  var ZM = null, ZB = null;
  function zoom(b){
    var id = b.getAttribute('data-f'), n = b.getAttribute('data-n'), f = App.emotes.drop(id), has = App.wallet(n).own[id], col = App.pcolor(n); if(!f) return;
    if(!ZM){
      ZM = document.createElement('div'); ZM.id = 'pkz'; ZM.setAttribute('role', 'dialog'); ZM.setAttribute('aria-modal', 'true');
      document.body.appendChild(ZM);
      ZM.addEventListener('click', zoomEnd);
      ZM.addEventListener('keydown', function(e){ if(e.key === 'Tab') e.preventDefault(); });   /* ✕ ist der einzige Knopf */
    }
    ZB = b; ZM.setAttribute('aria-label', f.n); ZM.style.setProperty('--rc', App.RAR[f.r].col); ZM.classList.toggle('no', !has);
    ZM.innerHTML = '<button type="button" class="pkx" aria-label="Schliessen">✕</button><div class="pkzi"><span>' + App.emotes.svg(id, col) + '</span><span class="big">' + App.emotes.svg(id, col, 'g') + '</span></div>' +
      '<b>' + esc(f.n) + '</b><span class="pkzr">' + App.RAR[f.r].n + '</span><small>' + (has ? (has > 1 ? has + '× erhalten' : 'Freigeschaltet') : 'Fehlt noch') + '</small>';
    /* Das kleine Bild aus der Liste steht da, bis das grosse geladen ist */
    var I = $('.pkzi', ZM), im = $$('.big image', I), left = im.length;
    function ready(){ if(I.children.length > 1){ I.removeChild(I.firstChild); I.firstChild.className = ''; } }
    if(left) im.forEach(function(x){ x.addEventListener('load', function(){ if(!--left) ready(); }); }); else ready();
    ZM.classList.add('on'); App.layers.push('pkz', zoomEnd); $('.pkx', ZM).focus({preventScroll:true});
  }
  function zoomEnd(){
    if(!ZM || !ZM.classList.contains('on')) return;
    ZM.classList.remove('on'); ZM.innerHTML = ''; App.layers.drop('pkz');
    if(ZB && ZB.isConnected) ZB.focus({preventScroll:true}); ZB = null;
  }
  function who(){ App.pickMe(function(){ App.invalidate(); setTimeout(function(){ if(App.me()) show(); }, 0); }); }
  function redraw(){ App.invalidate(); App.emit('menu'); if(App.sheet.key() === 'packs') show(); }
  function equip(id){
    var me = App.me(); if(!me) return Promise.resolve(false);
    return App.bg('setFrame', [me, id]).then(function(ok){ if(ok) redraw(); return ok; });
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-pk]'); if(!b) return;
    var k = b.getAttribute('data-pk');
    if(k === 'show') show(b.getAttribute('data-n'), 'f');
    else if(k === 'tab') show(b.getAttribute('data-n'), b.getAttribute('data-v'));
    else if(k === 'zoom') zoom(b);
    else if(k === 'gift') openGift(b);
    else if(k === 'who') who();
    else if(k === 'open') open();
    else if(k === 'set') equip(b.getAttribute('data-f'));
  });
  App.menuItem(15, function(){
    var me = App.me && App.me();
    return me && App.dataReady ? {ic:'coin', label:'Packs &amp; Sammlung', sub:App.wallet(me).coins + ' Münzen' + (gift(me) ? ' · Gratis-Emote' : ready(me) ? ' · ' + pk(ready(me)) + ' bereit' : ''), run:function(){ show(); }} : null;
  });
  App.on('gameSaved', function(g, edit){
    var me = App.me && App.me(), p = !edit && me && g.players.filter(function(x){ return x.player === me; })[0];
    if(p) App.toast('Spiel gespeichert ✓ Du bekommst ' + App.coinsFor(p.place, g.players.length) + ' Münzen.');
  });

  /* ---------- Öffnung im Vollbild ---------- */
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var OV, ST, RAYS, FLASH, MSG, NEXT, SKIP, CV, S = null, RUN = 0, PT = [], run = false, drag = null;
  function wait(ms){ return new Promise(function(ok){ setTimeout(ok, calm ? Math.min(ms, 60) : ms); }); }
  function re(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  function buzz(p){ try { if(navigator.vibrate) navigator.vibrate(p); } catch(e){} }

  function spark(x, y, n, col, v, up){
    if(calm) return;
    for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, s = v * (.25 + Math.random()); PT.push({x:x, y:y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - (up || 0), l:1, d:.012 + Math.random() * .022, r:1 + Math.random() * 2.4, c:col[i % col.length]}); }
    if(!run){ run = true; requestAnimationFrame(tick); }
  }
  function tick(){
    var x = CV.getContext('2d'), d = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    if(CV.width !== Math.round(w * d) || CV.height !== Math.round(h * d)){ CV.width = Math.round(w * d); CV.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    PT = PT.filter(function(p){
      p.x += p.vx; p.y += p.vy; p.vx *= .965; p.vy = p.vy * .965 + .07; p.l -= p.d; if(p.l <= 0) return false;
      x.globalAlpha = p.l; x.strokeStyle = p.c; x.lineWidth = p.r * 1.6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); x.stroke(); return true;
    });
    if(PT.length) requestAnimationFrame(tick); else { run = false; x.clearRect(0, 0, w, h); }
  }

  function pick(w){
    var t = 0, k, x; for(k in w) t += w[k]; x = Math.random() * t;
    for(k in w){ x -= w[k]; if(x < 0) break; }
    var l = App.items().filter(function(f){ return f.r === k; }); return l[Math.floor(Math.random() * l.length)];
  }
  function draw(){
    var L = [], f;
    while(L.length < C.PACK_SIZE){   /* letzte Karte: mindestens ungewöhnlich, nie zweimal dasselbe */
      f = pick(L.length < C.PACK_SIZE - 1 ? {c:70, u:24, r:5, m:1} : {u:70, r:24, m:6});
      if(!L.some(function(x){ return x.id === f.id; })) L.push(f);   /* IDs vergleichen: Emotes sind jedes Mal neue Objekte */
    }
    return L.sort(function(x, y){ return 'curm'.indexOf(x.r) - 'curm'.indexOf(y.r); });
  }

  function build(){
    if(OV) return;
    OV = document.createElement('div'); OV.id = 'pko'; OV.setAttribute('role', 'dialog'); OV.setAttribute('aria-modal', 'true'); OV.setAttribute('aria-label', 'Pack öffnen');
    OV.innerHTML = '<div class="pkrays"></div><canvas></canvas><button type="button" class="pkx" aria-label="Schliessen">✕</button><div class="pkstage"></div><div class="pkmsg" aria-live="polite"></div>' +
      '<div class="pkfoot"><button type="button" class="btn"></button><button type="button" class="pkskip">Alle aufdecken</button></div><div class="pkflash"></div>';
    document.body.appendChild(OV);
    ST = $('.pkstage', OV); RAYS = $('.pkrays', OV); FLASH = $('.pkflash', OV); MSG = $('.pkmsg', OV); NEXT = $('.pkfoot .btn', OV); SKIP = $('.pkskip', OV); CV = $('canvas', OV);
    $('.pkx', OV).onclick = close; NEXT.onclick = step; SKIP.onclick = function(){ if(S && S.paid && S.ph !== 'end') end(); };
    OV.addEventListener('keydown', function(e){
      if(e.key !== 'Tab') return;
      var l = $$('button', OV).filter(function(b){ return getComputedStyle(b).visibility !== 'hidden' && !b.disabled; }), i = l.indexOf(document.activeElement);
      e.preventDefault(); if(l.length) l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
    });
    ST.addEventListener('pointerdown', function(e){
      if(!S || e.target.closest('button')) return; drag = {x:e.clientX, y:e.clientY, m:0};
      try { ST.setPointerCapture(e.pointerId); } catch(er){}
    });
    ST.addEventListener('pointermove', move);
    ST.addEventListener('pointerup', up); ST.addEventListener('pointercancel', up);
    ST.addEventListener('pointerleave', function(){ if(S && S.ph === 'front') untilt(S.cards[S.k]); });
    ST.addEventListener('click', function(e){
      var b = e.target.closest('[data-eq]'); if(!b) return;
      b.disabled = true;
      equip(b.getAttribute('data-eq')).then(function(ok){
        $$('[data-eq]', ST).forEach(function(q){ q.disabled = !!ok && q === b; q.textContent = ok && q === b ? 'Angelegt' : 'Anlegen'; });
      });
    });
    window.addEventListener('resize', function(){
      if(!S) return; sizes();
      if(S.ph === 'end') end(true);
    });
  }
  function low(){ return innerHeight < 520; }   /* Handy quer: Knöpfe rechts */
  function cw(){ return Math.round(Math.min(innerWidth * .68, 300, (innerHeight - (low() ? 80 : 250)) / 1.4)); }
  function sizes(){ ST.style.setProperty('--cw', cw() + 'px'); ST.style.setProperty('--ps', Math.min(1.15, (innerHeight - (low() ? 60 : 220)) / 424)); }
  function say(m, b, sk){
    MSG.textContent = m; NEXT.textContent = b || ''; NEXT.style.visibility = b ? '' : 'hidden'; SKIP.style.visibility = sk ? '' : 'hidden';
    if(b && !OV.contains(document.activeElement)) NEXT.focus({preventScroll:true});
  }

  function open(){
    var me = App.me && App.me(); if(!me) return who();
    if(!ready(me)) return App.toast('Dafür fehlen dir noch ' + (C.PACK_COST - App.wallet(me).coins) + ' Münzen.');
    begin(me, draw());
    say('Oben von links nach rechts aufreissen', 'Aufreissen'); NEXT.focus({preventScroll:true});
  }
  /* Gratis-Emote: eine Karte ohne Pack. Zur Auswahl stehen nur seltene und mythische, damit alle gleich beschenkt werden, egal wann sie auspacken */
  function openGift(btn){
    var me = App.me && App.me(); if(!me) return who();
    var L = App.emotes.drops().filter(function(f){ return f.r === 'r' || f.r === 'm'; }), neu = L.filter(function(f){ return !App.wallet(me).own[f.id]; }), had = Object.assign({}, App.wallet(me).own);
    if(neu.length) L = neu;
    if(!L.length || btn.disabled) return;
    var f = L[Math.floor(Math.random() * L.length)]; btn.disabled = true;
    App.call('takeGift', [me, f.id]).then(function(){
      begin(me, [f], had); VIEW = 'e'; S.paid = true; S.pk.style.display = 'none'; stack(); back(); NEXT.focus({preventScroll:true});
    }, function(e){ App.toast(App.err(e), true); redraw(); });
  }
  function begin(me, got, had){
    build(); RUN++; PT = []; drag = null;
    S = {ph:'pack', p:0, k:0, me:me, got:got, last:got.length - 1, id:RUN, had:had || Object.assign({}, App.wallet(me).own)};
    sizes();
    ST.innerHTML = '<div class="pkhalo"></div>' + S.got.map(function(f, i){
      return '<div class="pkcd" data-c="' + i + '" style="--rc:' + App.RAR[f.r].col + ';--sc:.6;opacity:0"><div class="pktl"><div class="pkin"><div class="pksd pkbk"><img alt="" src="' + esc(App.cv.logoSrc()) + '"></div>' +
        '<div class="pksd pkft"><div class="pknm">' + esc(f.n) + '</div>' + (App.frameDef(f.id) ? prev(me, f.id, true) : '<span class="pkemo">' + App.emotes.svg(f.id, App.pcolor(me), true) + '</span>') + '<div class="pkty">' + (App.frameDef(f.id) ? 'Profilrahmen' : 'Emote') + '<br>' + App.RAR[f.r].n + '</div>' + (f.r === 'r' || f.r === 'm' ? '<div class="pkholo"></div>' : '') + '</div></div></div></div>';
    }).reverse().join('') + '<div class="pkp pkbig">' + packHtml(me) + '<span class="pkhand"></span></div>';
    S.cards = S.got.map(function(_, i){ return $('[data-c="' + i + '"]', ST); });
    S.pk = $('.pkbig', ST);
    S.sg = $$('.pksg', S.pk).reverse();   /* 0 = links */
    RAYS.className = 'pkrays'; OV.classList.remove('dark');
    if(!OV.classList.contains('on')){ OV.classList.add('on'); App.layers.push('pko', close); }
  }
  function close(){
    if(!OV || !OV.classList.contains('on')) return;
    var paid = S && S.paid;
    RUN++; S = null; PT = []; OV.classList.remove('on'); ST.innerHTML = '';
    App.layers.drop('pko');
    if(paid) redraw();
  }
  /* Beim Aufreissen wird bezahlt und gespeichert: wer danach die App schliesst, hat seine Karten trotzdem */
  function pay(){
    if(!S.buy) S.buy = App.call('openPack', [S.me, App.u.newId(), S.got.map(function(f){ return f.id; })]);
    return S.buy;
  }
  function tear(p){
    if(p <= S.p) return; S.p = Math.min(1, p);
    S.pk.classList.add('torn'); S.pk.style.setProperty('--p', S.p);
    S.sg.forEach(function(g, i){ var t = Math.max(0, Math.min(1, (S.p * (SEG + 2) - i) / 3)); g.style.transform = 'rotate(' + (t * 8.5) + 'deg)'; g.lastChild.style.setProperty('--sh', t * .28); });
    var r = S.pk.getBoundingClientRect(); spark(r.left + S.p * r.width, r.top + 53 * r.width / 250, 3, ['#fff', '#7df0ff', '#00e0ff'], 4, 1);
  }
  function autoTear(){
    if(S.ph !== 'pack') return; S.ph = 'tear'; say('');
    var id = S.id, p0 = S.p, t0 = performance.now(), D = calm ? 1 : 650 * (1 - p0) + 60;
    pay().then(function(){ if(id === RUN) S.paid = true; else redraw(); }, function(){});
    (function f(t){
      if(id !== RUN) return;
      var k = Math.min(1, Math.max(0, (t - t0) / D)); tear(p0 + (1 - p0) * k * k * (3 - 2 * k));
      if(k < 1) return requestAnimationFrame(f);
      if(!S.paid) MSG.textContent = 'Einen Moment …';
      pay().then(function(){ if(id === RUN) burst(); }, function(e){ if(id === RUN) close(); App.toast('Pack nicht geöffnet: ' + App.err(e), true); App.reload(); });
    })(t0);
  }
  /* Ein Schein hinter allen Karten; jede Karte dreht in ihrem eigenen 3D-Raum (sonst schneiden sich die Flächen) */
  function glow(col){ var h = $('.pkhalo', ST); if(col) h.style.setProperty('--rc', col); h.classList.toggle('on', !!col); h.classList.remove('hot'); }
  function put(c, x, y, sc, r, o){ var s = c.style; s.setProperty('--x', x + 'px'); s.setProperty('--y', y + 'px'); s.setProperty('--sc', sc); s.setProperty('--r', r + 'deg'); s.opacity = o; }
  function stack(){ glow(App.RAR[S.got[S.k].r].col); S.cards.forEach(function(c, i){ var d = i - S.k; if(d >= 0) put(c, 0, -d * 9, 1 - d * .02, d ? 2.5 : 0, 1); }); }
  function burst(){
    var id = S.id, r = S.pk.getBoundingClientRect(); S.ph = 'wait'; say('', '', true); buzz(30); re(FLASH, 'go'); re(ST, 'shake');
    spark(r.left + r.width / 2, r.top + 50, 90, ['#fff', '#7df0ff', '#00e0ff', '#ff3bd4'], 11, 3);
    S.pk.classList.add('gone'); stack();
    wait(750).then(function(){ if(id !== RUN || S.ph !== 'wait') return; S.pk.style.display = 'none'; back(); });
  }
  function back(){ S.ph = 'back'; say(S.last ? 'Karte ' + (S.k + 1) + ' von ' + S.got.length : 'Dein Geschenk', 'Umdrehen', !!S.last); }
  function flip(){
    var id = S.id, c = S.cards[S.k], f = S.got[S.k], col = App.RAR[f.r].col, big = f.r === 'm', mid = f.r === 'r', at = S.k; S.ph = 'wait'; say('', '', !!S.last);
    RAYS.style.setProperty('--rc', col); if(big) OV.classList.add('dark');
    if(big || mid){ c.classList.add('tr'); $('.pkhalo', ST).classList.add('hot'); buzz(big ? [20, 60, 20, 60, 40, 40, 60] : 20); }
    function ok(){ return id === RUN && S.ph === 'wait' && S.k === at; }
    wait(big ? 1300 : mid ? 550 : 0).then(function(){
      if(!ok()) return;
      c.classList.remove('tr'); $('.pkhalo', ST).classList.remove('hot'); c.style.setProperty('--ft', big ? '1.1s' : mid ? '.8s' : '.5s'); if(big || mid) c.style.setProperty('--spin', '360deg'); c.classList.add('up');
      if(big || mid) RAYS.classList.add('on');
      return wait(big ? 620 : mid ? 420 : 230);
    }).then(function(){
      if(!ok()) return;
      var r = c.getBoundingClientRect(); spark(r.left + r.width / 2, r.top + r.height / 2, {c:22, u:45, r:110, m:240}[f.r], [col, '#fff', col, big ? '#ffd66b' : col], {c:7, u:9, r:13, m:19}[f.r]);
      if(big){ re(FLASH, 'go'); re(ST, 'shake'); buzz(120); }
      return wait(big ? 600 : mid ? 480 : 350);
    }).then(function(){
      if(!ok()) return; S.ph = 'front';
      say(f.n + (S.had[f.id] ? ', hast du schon' : ', neu'), S.k < S.last ? 'Nächste Karte' : S.last ? 'Alle ansehen' : 'Weiter', S.k < S.last);
    });
  }
  function untilt(c){ c.style.setProperty('--tx', '0deg'); c.style.setProperty('--ty', '0deg'); c.style.setProperty('--hx', '50%'); }
  function next(){
    var c = S.cards[S.k]; untilt(c); RAYS.classList.remove('on'); OV.classList.remove('dark');
    if(S.k >= S.last) return end();
    put(c, (S.k - (S.last - 1) / 2) * cw() * .3, -innerHeight * .44 + cw() * .19 + 14, .24, 0, low() ? 0 : 1);
    S.k++; stack(); S.ph = 'wait'; say('', '', true);
    var id = S.id; wait(350).then(function(){ if(id === RUN && S.ph === 'wait') back(); });
  }
  function end(again){
    S.ph = 'end'; S.pk.style.display = 'none'; glow(); RAYS.classList.remove('on'); OV.classList.remove('dark');
    var w = cw(), slot = Math.min(270, (ST.clientWidth - 12) / S.got.length), s = Math.min(1, (slot - 10) / w, (innerHeight - (low() ? 190 : 330)) / 1.4 / w), h = w * 1.4 * s, r = S.last && ready(S.me);
    S.cards.forEach(function(c, i){ c.classList.remove('tr'); c.classList.add('up'); untilt(c); put(c, (i - S.last / 2) * slot, -40, s, 0, 1); });
    var on = App.frameOf(S.me);
    $$('.pkcap', ST).forEach(function(x){ x.remove(); });
    ST.insertAdjacentHTML('beforeend', S.got.map(function(f, i){
      var d = S.had[f.id];
      return '<div class="pkcap" style="--x:' + ((i - S.last / 2) * slot) + 'px;--w:' + (slot - 8) + 'px;--ch:' + (h - 80) + 'px"><b>' + esc(f.n) + '</b><small class="' + (d ? '' : 'neu') + '">' + (d ? 'Doppelt, ' + App.RAR[f.r].back + ' Münzen zurück' : 'Neu') + '</small>' +
        (App.frameDef(f.id) ? '<button type="button" data-eq="' + f.id + '"' + (on === f.id ? ' disabled>Angelegt' : '>Anlegen') + '</button>' : '<small>Im Spiel zeigen</small>') + '</div>';
    }).join(''));
    say('', r ? 'Noch ein Pack' : 'Fertig');
    if(r) MSG.textContent = App.wallet(S.me).coins + ' Münzen übrig';
  }
  function step(){
    if(!S) return;
    if(S.ph === 'pack') autoTear(); else if(S.ph === 'back') flip(); else if(S.ph === 'front') next();
    else if(S.ph === 'end'){ if(S.last && ready(S.me)){ redraw(); open(); } else close(); }
  }
  function move(e){
    if(!S) return; if(drag) drag.m = Math.max(drag.m, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
    var r, c = S.cards[S.k];
    if(S.ph === 'pack'){
      r = S.pk.getBoundingClientRect();
      if(drag){ if(drag.m > 6 && drag.x < r.left + r.width * (S.p + .35)){ tear((e.clientX - r.left) / r.width); if(S.p >= .97){ drag = null; autoTear(); } } }
      else { S.pk.style.setProperty('--ry', ((e.clientX / innerWidth - .5) * 26) + 'deg'); S.pk.style.setProperty('--rx', ((.5 - e.clientY / innerHeight) * 16) + 'deg'); }
    } else if(S.ph === 'front'){
      r = c.getBoundingClientRect(); var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      if(Math.abs(x) > .5 || Math.abs(y) > .5) return untilt(c);
      c.style.setProperty('--ty', (x * 22) + 'deg'); c.style.setProperty('--tx', (-y * 18) + 'deg'); c.style.setProperty('--hx', (50 + x * 70) + '%');
    }
  }
  function up(e){
    if(!S || !drag) return; var tap = drag.m < 8; drag = null;
    if(e.type === 'pointercancel') return;
    if(S.ph === 'pack'){
      var r = S.pk.getBoundingClientRect(), hit = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      if(tap ? hit : S.p > .5) autoTear();
    }
    else if(tap && (S.ph === 'back' || S.ph === 'front')) step();
    else if(S.ph === 'front') untilt(S.cards[S.k]);
  }
  App.packs = {tile:tile, show:show, open:open, prev:prev, redraw:redraw};
})();
