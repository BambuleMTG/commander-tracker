/* Persönliche Geschenke: presents/{Spieler}/{id} = {t, i: Emote oder Rahmen | c: Münzen, m?: Text, o?: ausgepackt am}.
   Anlegen darf nur der Admin, auspacken (o setzen) einmal jeder. Zählt erst nach dem Auspacken (App.wallet in AppPacks.js).
   Ein Geschenk mit einem Emote, das diese Version noch nicht kennt, bleibt unsichtbar und erscheint, sobald es das Emote gibt. */
(function(){
  var OV, BX, HOP, SH, OUT, CAP, TOP, NEXT, SEC, CV, FLASH, S = null, RUN = 0, PT = [], run = false, SHOWN = false, HITS = 3;
  var calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function wait(ms){ return new Promise(function(ok){ setTimeout(ok, calm ? Math.min(ms, 40) : ms); }); }
  function re(el, c){ el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  function buzz(p){ try { if(navigator.vibrate) navigator.vibrate(p); } catch(e){} }
  function list(n){ return n && App.dataReady ? ((App.D.presents || {})[n] || []).filter(function(x){ return !x.o && (x.c || App.itemDef(x.i)); }) : []; }

  /* ---------- Teilchen: Funken, Konfetti, Münzen ---------- */
  function add(p){ PT.push(p); if(!run){ run = true; requestAnimationFrame(tick); } }
  function sparks(x, y, n, col, v){
    if(calm) return;
    for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, s = v * (.25 + Math.random()); add({k:0, x:x, y:y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 2, g:.07, f:.965, l:1, d:.012 + Math.random() * .02, r:1 + Math.random() * 2.4, c:col[i % col.length]}); }
  }
  function burst(x, y, n, kind, col){   /* aus der Box nach oben */
    if(calm) return;
    var u = Math.sqrt(innerHeight / 740);
    for(var i = 0; i < n; i++) add({k:kind, x:x + (Math.random() - .5) * 60, y:y, vx:(Math.random() - .5) * 13 * Math.min(1.5, innerWidth / 500), vy:-(9 + Math.random() * 13) * u, g:.34, f:.99, l:1, d:.0045 + Math.random() * .002, r:kind === 2 ? 9 + Math.random() * 7 : 5 + Math.random() * 6, a:Math.random() * 6.283, va:.1 + Math.random() * .22, c:col[i % col.length]});
  }
  function tick(){
    var x = CV.getContext('2d'), d = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight;
    if(CV.width !== Math.round(w * d) || CV.height !== Math.round(h * d)){ CV.width = Math.round(w * d); CV.height = Math.round(h * d); }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
    PT = PT.filter(function(p){
      p.x += p.vx; p.y += p.vy; p.vx *= p.f; p.vy = p.vy * p.f + p.g; p.l -= p.d; if(p.l <= 0 || p.y > h + 40) return false;
      x.globalAlpha = Math.min(1, p.l * 3);
      if(!p.k){ x.globalAlpha = p.l; x.strokeStyle = p.c; x.lineCap = 'round'; x.lineWidth = p.r * 1.6; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 2.5, p.y - p.vy * 2.5); x.stroke(); return true; }
      p.a += p.va; x.save(); x.translate(p.x, p.y);
      if(p.k === 1){ x.rotate(p.a); x.scale(1, Math.cos(p.a * 1.7)); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 3, p.r, p.r * .66); }
      else {   /* Münze dreht sich um die Hochachse, mit Rand */
        var s = Math.cos(p.a), q = Math.max(.08, Math.abs(s));
        x.rotate(p.vx * .02); x.fillStyle = '#9a6410'; x.beginPath(); x.ellipse(s * 2.4, 0, p.r * q + 1, p.r, 0, 0, 6.3); x.fill();
        x.fillStyle = q > .75 ? '#ffe08a' : '#ffc53d'; x.beginPath(); x.ellipse(0, 0, p.r * q, p.r, 0, 0, 6.3); x.fill();
        x.strokeStyle = '#b87a14'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(0, 0, p.r * q * .62, p.r * .62, 0, 0, 6.3); x.stroke();
      }
      x.restore(); return true;
    });
    if(PT.length) requestAnimationFrame(tick); else { run = false; x.clearRect(0, 0, w, h); }
  }

  /* ---------- Aufbau ---------- */
  function boxHtml(){
    function f(c){ return [1, 2, 3, 4].map(function(i){ return '<span class="' + c + ' s' + i + '"></span>'; }).join(''); }
    var B = '<path d="M70 66C52 22 14 6 8 26s22 40 62 40zM70 66c18-44 56-60 62-40s-22 40-62 40z" fill="#ff3bd4" stroke="#ffb3f1" stroke-width="2.5"/><path d="M62 60C48 36 26 24 20 31s14 25 42 29zM78 60c14-24 36-36 42-29s-14 25-42 29z" fill="#7d0d62"/><path d="M66 68 46 84l-2-12-12 2 32-14zM74 68l20 16 2-12 12 2-32-14z" fill="#d51fae" stroke="#ffb3f1" stroke-width="2"/><rect x="58" y="50" width="24" height="22" rx="7" fill="#ff7ae3" stroke="#ffd0f6" stroke-width="2.5"/>';
    return '<span class="prfloor"></span><span class="prhop"><span class="prsh"><span class="prcube">' + f('prf') + '<span class="prin"></span><span class="prgap"></span><span class="prlid">' + f('prl') + '<span class="prl s5"></span><svg class="prbow" viewBox="0 0 140 84" aria-hidden="true">' + B + '</svg></span></span></span></span>';
  }
  function build(){
    if(OV) return;
    OV = document.createElement('div'); OV.id = 'prs'; OV.setAttribute('role', 'dialog'); OV.setAttribute('aria-modal', 'true'); OV.setAttribute('aria-label', 'Geschenk auspacken');
    OV.innerHTML = '<div class="prrays"></div><div class="prbeam"></div><canvas></canvas><div class="prtop"></div><button type="button" class="pkx" aria-label="Schliessen">✕</button><button type="button" class="prbx" tabindex="-1" aria-hidden="true"></button><div class="prout"></div><div class="prcap" aria-live="polite"></div>' +
      '<div class="prfoot"><button type="button" class="btn"></button><button type="button" class="pkskip"></button></div><div class="prflash"></div>';
    document.body.appendChild(OV);
    BX = $('.prbx', OV); OUT = $('.prout', OV); CAP = $('.prcap', OV); TOP = $('.prtop', OV); NEXT = $('.prfoot .btn', OV); SEC = $('.pkskip', OV); CV = $('canvas', OV); FLASH = $('.prflash', OV);
    $('.pkx', OV).onclick = close; BX.onclick = hit;
    NEXT.onclick = function(){ if(!S) return; if(S.ph === 'box') hit(); else if(S.ph === 'end'){ if(!S.demo && list(S.me).length) begin(list(S.me)[0]); else close(); } };
    SEC.onclick = function(){ if(!S) return; var e = S.ph === 'end', v = S.pr.c || App.frameDef(S.pr.i) ? 'f' : 'e'; close(); if(e) setTimeout(function(){ App.packs.show(null, v); }, 60); };
    OV.addEventListener('keydown', function(e){
      if(e.key !== 'Tab') return;
      var l = $$('button', OV).filter(function(b){ return b !== BX && getComputedStyle(b).visibility !== 'hidden'; }), i = l.indexOf(document.activeElement);
      e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
    });
    window.addEventListener('resize', function(){ if(S) sizes(); });
  }
  function sizes(){
    var low = innerHeight < 520;
    OV.style.setProperty('--gs', Math.max(.45, Math.min(1.25, (innerHeight - (low ? 60 : 250)) / 440, innerWidth / 330)));
    OV.style.setProperty('--is', Math.round(Math.min(innerWidth * .8, 420, innerHeight - (low ? 130 : 330))) + 'px');
    OV.style.setProperty('--ry', low ? '38%' : innerHeight < 640 ? '35%' : '40%');
  }
  function btn(a, b){ NEXT.textContent = a || ''; NEXT.style.visibility = a ? '' : 'hidden'; SEC.textContent = b || ''; SEC.style.visibility = b ? '' : 'hidden'; }
  function cap(h){ CAP.innerHTML = h; if(h) re(CAP, 'in'); }

  /* ---------- Ablauf ---------- */
  function begin(pr, demo){
    build(); RUN++; PT = [];
    var d = pr.c ? null : App.itemDef(pr.i), me = App.me();
    S = {ph:'box', n:0, id:RUN, pr:pr, d:d, me:me, demo:demo, had:!!(d && !demo && App.wallet(me).own[d.id]), left:list(me).length};
    OV.classList.remove('open', 'shake'); OV.style.setProperty('--e', 0); OV.style.setProperty('--rc', '#00e0ff');
    sizes(); BX.innerHTML = boxHtml(); HOP = $('.prhop', BX); SH = $('.prsh', BX); OUT.innerHTML = '';
    TOP.style.opacity = 1; TOP.innerHTML = '<b>Geschenk für ' + esc(me || 'dich') + '</b>' + (S.left > 1 && !demo ? '<small>' + S.left + ' Geschenke warten</small>' : '');
    cap(''); btn('Auspacken', 'Später'); CAP.innerHTML = '<small>Tippe auf das Geschenk</small>';
    if(d && App.emotes.drop(d.id)) App.emotes.svg(d.id, '#fff', true);   /* grosses Bild schon laden */
    if(!OV.classList.contains('on')){ OV.classList.add('on'); App.layers.push('prs', close); }
    NEXT.focus({preventScroll:true});
  }
  function close(){
    if(!OV || !OV.classList.contains('on')) return;
    RUN++; S = null; PT = []; OV.classList.remove('on', 'open'); OUT.innerHTML = ''; BX.innerHTML = '';
    App.layers.drop('prs'); App.packs.redraw();
  }
  function mid(){ return {x:innerWidth / 2, y:innerHeight * .58}; }
  function hit(){
    if(!S || S.ph !== 'box') return;
    var m = mid(), s = parseFloat(OV.style.getPropertyValue('--gs')) || 1;
    S.n = calm ? HITS : S.n + 1; OV.style.setProperty('--e', S.n / HITS);
    HOP.style.setProperty('--hr', (S.n % 2 ? 6 : -6) + 'deg'); re(HOP, 'hit'); buzz(15 + S.n * 12);
    sparks(m.x, m.y - 60 * s, 14 + S.n * 14, ['#fff', '#7df0ff', '#00e0ff', '#ff3bd4'], 4 + S.n * 2);
    if(S.n < HITS){ CAP.innerHTML = '<small>' + (S.n === 1 ? 'Nochmals!' : 'Gleich ist es offen!') + '</small>'; return; }
    /* letzter Tipp: speichern, solange zittert die Box */
    var id = S.id, pr = S.pr; S.ph = 'wait'; cap(''); btn(); TOP.style.opacity = 0;
    OV.style.setProperty('--rc', pr.c ? '#ffc53d' : App.RAR[S.d.r].col); buzz([20, 50, 20, 50, 20, 40, 30, 30, 40]);
    setTimeout(function(){ if(id === RUN) SH.classList.add('go'); }, 380);
    Promise.all([S.demo ? true : App.call('openPresent', [S.me, pr.id]), wait(1350)]).then(function(){ if(id === RUN) open(); }, function(e){
      if(id === RUN) close(); App.toast('Geschenk nicht ausgepackt: ' + App.err(e), true); App.reload();
    });
  }
  function open(){
    var id = S.id, m = mid(), pr = S.pr, d = S.d, col = pr.c ? '#ffc53d' : App.RAR[d.r].col, more = !S.demo && list(S.me).length;
    S.ph = 'open'; SH.classList.remove('go'); OV.classList.add('open'); re(FLASH, 'go'); re(OV, 'shake'); buzz(140);
    sparks(m.x, m.y - 40, 120, [col, '#fff', '#7df0ff', '#ff3bd4'], 13);
    if(pr.c){
      burst(m.x, m.y - 40, 46, 2, ['#ffc53d']);
      if(!calm) [160, 320, 480, 640, 800, 960].forEach(function(t){ setTimeout(function(){ if(id === RUN) burst(m.x, m.y - 30, 20, 2, ['#ffc53d']); }, t); });
      OUT.innerHTML = '<div class="prit"><span class="prnum">' + App.ic('coin') + '<span>+0</span></span></div>'; count($('.prnum span', OUT), pr.c, id);
    } else {
      burst(m.x, m.y - 40, 90, 1, ['#00e0ff', '#ff3bd4', '#ffd66b', '#fff', col]);
      OUT.innerHTML = '<div class="prit">' + (App.frameDef(d.id) ? App.packs.prev(S.me, d.id, true) : App.emotes.svg(d.id, App.pcolor(S.me), true)) + '</div>';
    }
    wait(1150).then(function(){
      if(id !== RUN) return; S.ph = 'end';
      var w = App.wallet(S.me), k = Math.floor(w.coins / App.C.PACK_COST);
      cap(pr.c ? '<b>' + pr.c + ' Münzen</b><small>' + (pr.m ? esc(pr.m) + '<br>' : '') + 'Du hast jetzt ' + w.coins + ' Münzen' + (k ? ', das reicht für ' + k + (k === 1 ? ' Pack' : ' Packs') : '') + '.</small>'
        : '<b>' + esc(d.n) + '</b><em>' + App.RAR[d.r].n + (App.frameDef(d.id) ? 'er Profilrahmen' : 'es Emote') + '</em><small>' + (S.had ? 'Hattest du schon, dafür gibt es ' + App.RAR[d.r].back + ' Münzen.' : esc(pr.m || (App.frameDef(d.id) ? 'Anlegen kannst du ihn in der Sammlung.' : 'Zeig es im Spiel über den Emote-Knopf.'))) + '</small>');
      btn(more ? 'Nächstes Geschenk' : 'Fertig', pr.c ? 'Zu den Packs' : 'Zur Sammlung'); NEXT.focus({preventScroll:true});
    });
  }
  function count(el, n, id){
    var t0 = performance.now(), D = calm ? 1 : 1300;
    (function f(t){ if(id !== RUN) return; var k = Math.max(0, Math.min(1, (t - t0) / D)); el.textContent = '+' + Math.round(n * (1 - Math.pow(1 - k, 3))); if(k < 1) requestAnimationFrame(f); })(t0);
  }

  /* ---------- Einstieg: von selbst nach dem Start (einmal pro Öffnen der App), sonst über die Karte auf „Spielen“ ---------- */
  function on(id){ var e = document.getElementById(id); return !!(e && e.classList.contains('on')); }
  function busy(){
    return App.sheet.isOpen() || (App.modal && App.modal.isOpen && App.modal.isOpen()) || ['life', 'rmc', 'pko', 'prs', 'wr'].some(on) || document.body.classList.contains('attable') ||
      (document.getElementById('load') || {style:{}}).style.display === 'flex' || document.visibilityState !== 'visible';
  }
  function auto(){ var me = App.me && App.me(), L = SHOWN ? [] : list(me); if(!L.length || busy()) return; SHOWN = true; begin(L[0]); }
  setTimeout(function(){ auto(); setInterval(auto, 1500); }, 1200);
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-present]'), L; if(!b) return;
    L = list(App.me()); if(!L.length) return;
    SHOWN = true; if(App.sheet.isOpen()) App.sheet.close(); begin(L[0]);
  });
  App.presents = {list:list,
    tile:function(){
      var L = list(App.me && App.me()); if(!L.length) return '';
      return '<button type="button" class="prtile" data-present>' + App.ic('gift', 'cur') + '<span><b>' + (L.length > 1 ? L.length + ' Geschenke für dich' : 'Geschenk für dich') + '</b><small>Antippen und auspacken</small></span></button>';
    },
    demo:function(x){ begin(typeof x === 'number' ? {c:x} : {i:x}, true); }};   /* nur ansehen: App.presents.demo('sjoel') oder demo(300) */
})();
