(function(){
  /* Emotes: kleine bewegte Figur in der Spielerfarbe, erscheint für ein paar Sekunden auf der Kachel des Absenders
     (Anzeige-Gerät und alle Handys). Gehört nicht zum Spielstand: kein Rückgängig, keine Statistik, wird nicht gespeichert.
     Weg: Handy → Aktion t:'emo' → LF.emote() auf dem Anzeige-Gerät → Raum-Stand em:[[Sitz, Emote, id, Zeit]] → Handys */
  var LF = App.LF, MS = 3200, K = '#0b0f16';

  /* ---------- Zeichnung ---------- */
  var HEAD = 'M60 36c20 0 31 12 31 28 0 19-14 31-31 31S29 83 29 64c0-16 11-28 31-28z',
      EL = 'M34 55C23 46 12 44 3 46c4 15 15 26 30 27z', ER = 'M86 55c11-9 22-11 31-9-4 15-15 26-30 27z',
      HAIR = 'M50 39l-4-13 10 7 5-14 5 14 10-6-5 13z';
  function p(d, a){ return '<path d="' + d + '" ' + (a || '') + '/>'; }
  function line(d, w, c){ return p(d, 'fill="none" stroke="' + (c || K) + '" stroke-width="' + (w || 3.2) + '" stroke-linecap="round" stroke-linejoin="round"'); }
  function g(c, h){ return '<g class="' + c + '">' + h + '</g>'; }
  function dot(x, y, r, f, a){ return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '" ' + (a || '') + '/>'; }
  var OUT = 'stroke="' + K + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  /* Kopf mit weissem Aufkleber-Rand; face = Gesicht, over = vor dem Kopf (bewegt sich mit) */
  function head(face, over){
    return g('hd',
      '<g fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round">' + p(HEAD) + p(HAIR) + g('el', p(EL)) + g('er', p(ER)) + '</g>' +
      g('el', p(EL, 'fill="var(--ec)" ' + OUT) + p('M31 60c-7-5-13-7-19-8 4 7 11 12 19 14z', 'fill="var(--ed)"')) +
      g('er', p(ER, 'fill="var(--ec)" ' + OUT) + p('M89 60c7-5 13-7 19-8-4 7-11 12-19 14z', 'fill="var(--ed)"')) +
      p(HAIR, 'fill="var(--ed)" ' + OUT) + p(HEAD, 'fill="var(--ec)" ' + OUT) +
      p('M33 73c4 13 15 20 27 20s23-7 27-20c-5 8-15 13-27 13s-22-5-27-13z', 'fill="var(--ed)" opacity=".55"') +
      p('M39 49c4-6 10-9 17-9', 'fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".55"') +
      face + p('M56 68c1-3 7-3 8 0 1 4-9 4-8 0z', 'fill="var(--ed)"') + (over || ''));
  }
  function eye(x, y, r, px, py, pr){ return dot(x, y, r, '#fff', 'stroke="' + K + '" stroke-width="2.6"') + g('pu', dot(x + (px || 0), y + (py || 0), pr || r * .45, K) + dot(x + (px || 0) - 1.2, y + (py || 0) - 1.4, 1.3, '#fff')); }
  function hand(x, y, a){ return '<circle cx="' + x + '" cy="' + y + '" r="9" fill="var(--ec)" ' + OUT + ' ' + (a || '') + '/>'; }
  function heart(x, y, s, f){ return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 7C-11-1-7-9-3-8c2 0 3 2 3 3 0-1 1-3 3-3 4-1 8 7-3 15z" fill="' + (f || '#ff3b6b') + '" stroke="' + K + '" stroke-width="2" stroke-linejoin="round"/>'; }
  function txt(x, y, s, t, f, c){ return '<text class="' + (c || '') + '" x="' + x + '" y="' + y + '" font-size="' + s + '" fill="' + f + '" stroke="' + K + '" stroke-width="4" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">' + t + '</text>'; }
  function tear(x, y, s, c){ return '<path class="' + c + '" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-7c5 6 5 11 0 11s-5-5 0-11z" fill="#5fd4ff" stroke="' + K + '" stroke-width="2"/>'; }
  function wrap(c, h){ return '<g class="' + c + '">' + h + '</g>'; }

  var E = {
    lach:['Haha', function(){
      return head(line('M39 62c2-6 9-6 11 0', 3.6) + line('M70 62c2-6 9-6 11 0', 3.6) +
        g('mo', p('M42 73h36c0 12-8 18-18 18s-18-6-18-18z', 'fill="#5a1026" ' + OUT) + p('M49 86c5-5 17-5 22 0-5 5-17 5-22 0z', 'fill="#ff6b8d"') + p('M45 74.5h30v4H45z', 'fill="#fff"'))) +
        wrap('t1', tear(30, 60, 1.1, '')) + wrap('t2', tear(90, 60, 1.1, ''));
    }],
    wein:['Heul', function(){
      return head(line('M38 59c4 4 9 4 12 1', 3.6) + line('M70 60c3 3 8 3 12-1', 3.6) + line('M37 52l11-4M83 52l-11-4', 3) +
        g('st', p('M40 63h8v31c-3 2-6 1-8-1zM72 63h8v30c-2 2-5 3-8 1z', 'fill="#5fd4ff" stroke="' + K + '" stroke-width="2"') + p('M44 64v28M76 64v28', 'class="fl" fill="none" stroke="#e6f9ff" stroke-width="2.4" stroke-dasharray="6 6"')) +
        g('mo', p('M51 86c1-9 17-9 18 0-5-3-13-3-18 0z', 'fill="#5a1026" ' + OUT))) +
        '<ellipse class="pf" cx="60" cy="106" rx="36" ry="6" fill="#5fd4ff" stroke="' + K + '" stroke-width="2.6"/>' + wrap('t1', tear(36, 98, .9, '')) + wrap('t2', tear(84, 98, .9, ''));
    }],
    wut:['Wut', function(){
      return head(p(HEAD, 'class="rd" fill="#ff2a2a" opacity=".85"') + eye(45, 61, 7, 1.5, 1, 2.8) + eye(75, 61, 7, -1.5, 1, 2.8) + p('M34 49l19 9M86 49l-19 9', 'stroke="' + K + '" stroke-width="5.5" stroke-linecap="round"') +
        g('mo', p('M45 77h30v10H45z', 'fill="#fff" ' + OUT) + line('M52.5 77v10M60 77v10M67.5 77v10M45 82h30', 1.8))) +
        wrap('s1', dot(20, 38, 7, '#fff', 'stroke="' + K + '" stroke-width="2.4"') + dot(12, 32, 5, '#fff', 'stroke="' + K + '" stroke-width="2.4"')) + wrap('s2', dot(100, 38, 7, '#fff', 'stroke="' + K + '" stroke-width="2.4"') + dot(108, 32, 5, '#fff', 'stroke="' + K + '" stroke-width="2.4"')) +
        wrap('vn', line('M80 28l5 5 5-5M80 44l5-5 5 5M77 31l5 5-5 5M93 31l-5 5 5 5', 6.5) + line('M80 28l5 5 5-5M80 44l5-5 5 5M77 31l5 5-5 5M93 31l-5 5 5 5', 2.8, '#ff3b3b'));
    }],
    schock:['Was?!', function(){
      return head(g('ey', eye(44, 58, 10.5, 0, 0, 3) + eye(76, 58, 10.5, 0, 0, 3)) + line('M35 43c3-4 9-5 13-3M85 43c-3-4-9-5-13-3', 3) +
        g('mo', '<ellipse cx="60" cy="83" rx="8.5" ry="9.5" fill="#5a1026" ' + OUT + '/><path d="M54 88c3-3 9-3 12 0-3 4-9 4-12 0z" fill="#ff6b8d"/>')) +
        wrap('x1', txt(20, 34, 32, '!', '#ffd23b')) + wrap('x2', txt(100, 34, 32, '!', '#ffd23b'));
    }],
    denk:['Hmm', function(){
      return head(eye(45, 59, 8, 2, -3) + eye(75, 59, 8, 2, -3) + g('br', line('M66 46c5-4 12-4 17 0', 3.4)) + line('M37 49h15', 3.4) + line('M51 81c6-3 12-2 17 1', 3.6), g('hn', p('M44 101c-3-9 3-13 9-13l14-3c5-1 6 5 2 6l-7 2c7 0 8 12-1 14z', 'fill="var(--ec)" ' + OUT))) +
        wrap('b1', dot(88, 36, 3.6, '#fff', 'stroke="' + K + '" stroke-width="2.2"')) + wrap('b2', dot(95, 27, 5, '#fff', 'stroke="' + K + '" stroke-width="2.4"')) + wrap('b3', dot(103, 14, 11, '#fff', 'stroke="' + K + '" stroke-width="2.6"') + '<text x="103" y="20" font-size="17" fill="' + K + '" text-anchor="middle">?</text>');
    }],
    schlaf:['Gähn', function(){
      return head(line('M37 61c3 4 10 4 13 0M70 61c3 4 10 4 13 0', 3.6) + g('mo', '<ellipse cx="60" cy="82" rx="6" ry="4.5" fill="#5a1026" ' + OUT + '/>'), '<g class="bu"><circle cx="72" cy="74" r="9" fill="#bdf0ff" fill-opacity=".85" stroke="' + K + '" stroke-width="2.2"/><circle cx="69" cy="71" r="2.2" fill="#fff"/></g>') +
        txt(86, 36, 17, 'Z', '#00e0ff', 'z1') + txt(98, 24, 21, 'Z', '#00e0ff', 'z2') + txt(109, 34, 13, 'Z', '#00e0ff', 'z3');
    }],
    gut:['Stark!', function(){
      return head(eye(45, 60, 8, 1, 0) + g('wk', line('M69 60c3-5 10-5 13 0', 3.6)) + p('M43 75c8 5 25 5 33-1-1 11-8 16-17 16-8 0-15-6-16-15z', 'fill="#5a1026" ' + OUT) + p('M46 77.5c8 3 19 3 27-.6l-1 3.6c-8 3-17 3-25 .4z', 'fill="#fff"')) +
        g('th', '<path d="M82 88V77c4-3 6-8 6-13 0-6 9-5 9 2 0 4-1 6-2 8h13c6 0 6 7 2 8 4 2 3 8-1 8 2 3 1 7-3 7 1 4-1 6-5 6H94c-5 0-8-2-12-4z" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round"/><path d="M82 88V77c4-3 6-8 6-13 0-6 9-5 9 2 0 4-1 6-2 8h13c6 0 6 7 2 8 4 2 3 8-1 8 2 3 1 7-3 7 1 4-1 6-5 6H94c-5 0-8-2-12-4z" fill="var(--ec)" ' + OUT + '/>' + line('M99 82h9M99 90h8M98 97h7', 2)) +
        wrap('sp', p('M106 44l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z', 'fill="#ffd23b" stroke="' + K + '" stroke-width="2"'));
    }],
    pop:['Popcorn', function(){
      function c(x, y){ return '<path transform="translate(' + x + ' ' + y + ')" d="M-5 1c-3-4 1-7 4-5 1-4 7-3 6 1 4 1 3 7-1 6-1 4-7 3-6 0-1 1-3 0-3-2z" fill="#fff3c4" stroke="' + K + '" stroke-width="1.8"/>'; }
      return head(g('ey', eye(45, 58, 8.5, 0, 1) + eye(75, 58, 8.5, 0, 1)) + g('mo', '<ellipse cx="60" cy="80" rx="8" ry="6" fill="#5a1026" ' + OUT + '/>')) +
        g('bk', wrap('c3', c(43, 90) + c(53, 87) + c(64, 86) + c(74, 89) + c(58, 91) + c(69, 92)) + '<path d="M37 92h46l-5 25H42z" fill="#fff" ' + OUT + '/>' + p('M46 93.5h7l1 22h-5zM62 93.5h7l-3 22h-5zM78 93.5h3.5l-4.5 22h-3z', 'fill="#ff2f55"') ) +
        wrap('c1', c(48, 86)) + wrap('c2', c(70, 86)) + hand(35, 102) + hand(85, 102);
    }],
    engel:['Ich doch nicht', function(){
      return head(g('ey', eye(45, 60, 8.5, 3, -3) + eye(75, 60, 8.5, 3, -3)) + line('M37 48c3-3 8-4 12-2M83 48c-3-3-8-4-12-2', 3) + g('mo', '<circle cx="60" cy="81" r="4.2" fill="#5a1026" ' + OUT + '/>') + '<ellipse cx="38" cy="73" rx="5" ry="3" fill="#ff7aa8" opacity=".7"/><ellipse cx="82" cy="73" rx="5" ry="3" fill="#ff7aa8" opacity=".7"/>') +
        g('ha', '<ellipse cx="60" cy="14" rx="23" ry="6.5" fill="none" stroke="' + K + '" stroke-width="9"/><ellipse cx="60" cy="14" rx="23" ry="6.5" fill="none" stroke="#ffd23b" stroke-width="4.5"/>') +
        wrap('n1', p('M94 88v-13l9-2v12', 'fill="none" stroke="' + K + '" stroke-width="6"') + p('M94 88v-13l9-2v12', 'fill="none" stroke="#00e0ff" stroke-width="2.6"') + dot(91.5, 88, 3.4, '#00e0ff', 'stroke="' + K + '" stroke-width="1.5"') + dot(100.5, 85.5, 3.4, '#00e0ff', 'stroke="' + K + '" stroke-width="1.5"')) +
        wrap('n2', p('M108 100v-12l5 3', 'fill="none" stroke="' + K + '" stroke-width="6"') + p('M108 100v-12l5 3', 'fill="none" stroke="#ff3bd4" stroke-width="2.6"') + dot(105.5, 100, 3.4, '#ff3bd4', 'stroke="' + K + '" stroke-width="1.5"'));
    }],
    cool:['Easy', function(){
      return head(line('M39 60h11M70 60h11', 3.6) + line('M49 80c8 4 17 3 24-4', 3.6) ) +
        g('gl', p('M28 53h64l-2 7c-2 9-20 10-24 0l-2-3h-8l-2 3c-4 10-22 9-24 0z', 'fill="' + K + '" stroke="#fff" stroke-width="2"') + p('M35 56h11l-7 9c-3-1-5-4-4-9zM69 56h11l-7 9c-3-1-5-4-4-9z', 'fill="#00e0ff" opacity=".55"') +
        wrap('gt', p('M86 44l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', 'fill="#fff"')));
    }],
    herz:['Liebe', function(){
      return head('<g class="h1">' + heart(45, 60, 1.35) + '</g><g class="h2">' + heart(75, 60, 1.35) + '</g>' + p('M44 75c8 4 24 4 32 0-1 10-7 15-16 15s-15-5-16-15z', 'fill="#5a1026" ' + OUT) + p('M51 86c4-4 14-4 18 0-4 4-14 4-18 0z', 'fill="#ff6b8d"')) +
        wrap('f1', heart(20, 40, 1)) + wrap('f2', heart(101, 34, 1.3)) + wrap('f3', heart(88, 20, .8));
    }],
    frech:['Ätsch', function(){
      return head(eye(45, 59, 8.5, 1, 1) + g('wk', line('M69 56l12 4-12 4', 3.6)) + line('M45 76c9 6 22 6 31-1', 3.6) + g('zu', p('M54 79c5 2 11 2 16 0l1 13c0 11-16 11-16 1z', 'fill="#ff5f86" ' + OUT) + line('M62.5 82v9', 2, '#b52a50'))) +
        g('l1', hand(17, 82) + line('M10 77l-5-6M15 74l-2-8M21 75l2-7', 5.5) + line('M10 77l-5-6M15 74l-2-8M21 75l2-7', 3, 'var(--ec)')) + g('l2', hand(103, 82) + line('M110 77l5-6M105 74l2-8M99 75l-2-7', 5.5) + line('M110 77l5-6M105 74l2-8M99 75l-2-7', 3, 'var(--ec)'));
    }]
  };
  function has(k){ return Object.prototype.hasOwnProperty.call(E, k); }
  /* live = wird gerade gezeigt (Spiel, Pack-Öffnung), 'g' = Vollbild in der Sammlung (grosse Bilder), sonst Vorschau in einer Liste */
  function svg(k, col, live){
    if(!has(k)) return '';
    return '<svg class="emo e-' + k + '" viewBox="0 0 120 120" style="--ec:' + esc(col || '#5fe08a') + '" aria-hidden="true">' + E[k][1](live) + '</svg>';
  }

  /* ---------- Anzeigen ---------- */
  /* Kasten der Figur: links neben der Lebenszahl, wo Platz ist; auf schmalen Kacheln unten links */
  function box(w, h, life){
    var free = (w - life) / 2 - 4, s = Math.min(free, h * .8, 190);
    if(s >= 62) return {s:s, x:(free - s) / 2 + 3, y:(h - s) / 2};
    s = Math.min(w * .7, h * .62, 96);
    return {s:s, x:2, y:h - s - 2};
  }
  /* host = Element, in das die Figur kommt; dx/dy = Versatz (Handy: Kachel im Fenster). Pro Absender nur eine Figur */
  function show(host, k, name, w, h, life, key, dx, dy){
    if(!has(k) || !host || !w || !h) return;
    $$('.emob[data-ek="' + key + '"]', host).forEach(function(x){ x.parentNode.removeChild(x); });
    var b = box(w, h, life), d = document.createElement('div');
    d.className = 'emob'; d.setAttribute('data-ek', key); d.setAttribute('role', 'img'); d.setAttribute('aria-label', name + ': ' + E[k][0]);
    d.style.cssText = 'left:' + Math.round((dx || 0) + b.x) + 'px;top:' + Math.round((dy || 0) + b.y) + 'px;width:' + Math.round(b.s) + 'px;height:' + Math.round(b.s) + 'px';
    var ms = E[k][3] || MS; if(ms !== MS) d.style.animationDuration = ms + 'ms';
    d.innerHTML = svg(k, App.pcolor(name), true);
    host.appendChild(d);
    setTimeout(function(){ if(d.parentNode) d.parentNode.removeChild(d); }, ms);
  }
  /* Favoriten: pro Spieler auf diesem Gerät gespeichert, ct_emofav = {Name: [Emote, …]} */
  function favs(name){ var o = App.store.json('ct_emofav', {}); return Array.isArray(o[name]) ? o[name] : []; }
  function favSet(name, k){
    var o = App.store.json('ct_emofav', {}), L = favs(name), on = L.indexOf(k) < 0;
    o[name] = on ? L.concat(k) : L.filter(function(x){ return x !== k; });
    if(!o[name].length) delete o[name];
    App.store.setJson('ct_emofav', o);
    return on;
  }
  /* Auswahl: Favoriten, dann freigeschaltete, dann die Kobolde; attr(k) = Attribut der Knöpfe. Gedrückt halten = Favorit an/aus */
  var GR = null;   /* offene Auswahl: {n: Name, attr} */
  function grid(name, attr){ GR = {n:name, attr:attr}; return '<div class="emow">' + cells(name, attr) + '</div>'; }
  function cells(name, attr){
    var own = App.wallet(name).own, all = Object.keys(E), drop = all.filter(function(k){ return E[k][2]; }),
        mine = drop.filter(function(k){ return own[k]; }), rest = drop.length - mine.length,
        list = mine.concat(all.filter(function(k){ return !E[k][2]; })),
        fav = favs(name).filter(function(k){ return list.indexOf(k) >= 0; });
    function block(L, f){
      return '<div class="emog' + (f ? ' fav' : '') + '">' + L.map(function(k){
        return '<button type="button" data-ef="' + k + '" ' + attr(k) + '>' + (f ? App.ic('star') : '') + svg(k, App.pcolor(name)) + '<small>' + esc(E[k][0]) + '</small></button>';
      }).join('') + '</div>';
    }
    var more = list.filter(function(k){ return fav.indexOf(k) < 0; });
    return '<p class="hint emoh">Gedrückt halten: ' + (fav.length ? 'Favorit hinzufügen oder entfernen' : 'als Favorit oben anheften') + '</p>' +
      (fav.length ? '<h3 class="emot">Favoriten</h3>' + block(fav, true) + (more.length ? '<h3 class="emot">Alle anderen</h3>' : '') : '') +
      (more.length ? block(more) : '') +
      (rest ? '<p class="hint">' + (rest === 1 ? 'Ein weiteres Emote steckt' : rest + ' weitere Emotes stecken') + ' in den Packs.</p>' : '');
  }
  /* Gedrückt halten */
  var HOLD = null, HELD = false;
  function holdEnd(){ if(HOLD){ clearTimeout(HOLD.t); HOLD.b.classList.remove('hold'); HOLD = null; } }
  function holdFire(){
    var k = HOLD.k, w = $('#sheetbox .emow'); holdEnd();
    if(!w || !GR) return;
    HELD = true;
    var box = $('#sheetbox'), y = box.scrollTop, h = w.offsetHeight, on = favSet(GR.n, k);
    w.innerHTML = cells(GR.n, GR.attr);
    if(y > 40) box.scrollTop = y + w.offsetHeight - h;   /* weiter unten: die Liste soll nicht unter dem Finger wegspringen */
    var b = w.querySelector('[data-ef="' + k + '"]'); if(b) b.classList.add('pop');
    try { if(navigator.vibrate) navigator.vibrate(30); } catch(e){}
    App.toast(E[k][0] + (on ? ' ist jetzt ein Favorit.' : ' ist kein Favorit mehr.'));
  }
  document.addEventListener('pointerdown', function(e){
    holdEnd(); HELD = false;
    var b = e.isPrimary && !e.button && e.target.closest && e.target.closest('.emow [data-ef]'); if(!b) return;
    HOLD = {b:b, k:b.getAttribute('data-ef'), x:e.clientX, y:e.clientY, t:setTimeout(holdFire, 500)};
    b.classList.add('hold');
  }, true);
  document.addEventListener('pointermove', function(e){ if(HOLD && Math.abs(e.clientX - HOLD.x) + Math.abs(e.clientY - HOLD.y) > 12) holdEnd(); }, true);
  ['pointerup', 'pointercancel'].forEach(function(t){ document.addEventListener(t, function(){ holdEnd(); if(HELD) setTimeout(function(){ HELD = false; }, 400); }, true); });
  window.addEventListener('click', function(e){ if(HELD){ HELD = false; e.stopPropagation(); e.preventDefault(); } }, true);   /* Loslassen nach dem Halten sendet kein Emote */
  document.addEventListener('contextmenu', function(e){ if(e.target.closest && e.target.closest('.emow')) e.preventDefault(); }, true);

  /* Freischaltbare Emotes (mit Seltenheit) als Gegenstände für die Packs: {id, n, r} */
  function drop(k){ return has(k) && E[k][2] ? {id:k, n:E[k][0], r:E[k][2]} : null; }
  App.emotes = {keys:Object.keys(E), has:has, svg:svg, show:show, grid:grid, drop:drop,
    drops:function(){ return Object.keys(E).map(drop).filter(Boolean); },
    add:function(o){ Object.keys(o).forEach(function(k){ E[k] = o[k]; }); App.emotes.keys = Object.keys(E); }};   /* weitere Emotes: {name:[Titel, Funktion → SVG-Inhalt, Seltenheit c|u|r|m, Dauer in ms (sonst 3200)]}; ohne Seltenheit = Basis, hat jeder. Namen: a–z0–9, 2–16 Zeichen, nicht wie ein Rahmen */

  /* ---------- Anzeige-Gerät ---------- */
  var LOG = [], N = 0;   /* die letzten Emotes für die Handys: [Sitz, Emote, id, Zeit] */
  LF.emotes = function(){ return LOG; };
  LF.emote = function(i, k, id){
    var G = LF.G; if(!G || !G.p[i] || G.lobby || !has(k)) return;
    LOG.push([i, k, id || 'e' + Date.now().toString(36) + (++N), App.rooms.now()]);
    LOG = LOG.slice(-8);
    var t = document.querySelector('#life .lt[data-i="' + i + '"] .lr');
    if(t) show(t, k, G.p[i].n, t.clientWidth, t.clientHeight, t.querySelector('.lf').offsetWidth, i);
    App.emit('emote');
  };
  function sheet(i){
    var p = LF.G && LF.G.p[i]; if(!p) return;
    LF.open('emo', i, '<h2>Emote · ' + esc(p.n) + '</h2>' + grid(p.n, function(k){ return 'data-emo="' + i + '|' + k + '"'; }));
  }
  LF.hooks.player.push(function(i){ return '<button type="button" class="opt" data-emo="' + i + '">' + App.ic('smile') + ' Emote zeigen</button>'; });
  LF.hooks.reopen.emo = sheet;
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-emo]'); if(!b || !LF.G) return;
    var v = b.getAttribute('data-emo').split('|');
    if(v.length < 2) return sheet(+v[0]);
    App.sheet.close(); LF.emote(+v[0], v[1]);
  });
})();
