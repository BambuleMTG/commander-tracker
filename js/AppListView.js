(function(){
  var L = App.L, C = App.C;
  var LV = null, VIEW = 'img', GRP = 'type';
  var lv = document.createElement('div'); lv.id = 'lv'; document.body.appendChild(lv);
  var lb = document.createElement('div'); lb.id = 'lb'; document.body.appendChild(lb);

   
  function close(){
    if(!LV) return;
    LV = null;
    closeCard();
    lv.classList.remove('on'); lv.innerHTML = ''; lv.style.transform = ''; lv.style.opacity = '';
    document.body.style.overflow = '';
    App.layers.drop('lv');
  }
  App.closeList = close;

  App.openList = function(id){
    if(!App.deck(id)) return;
    LV = {id:id, cards:null, ana:null, info:null, combos:undefined, err:''};
    lv.classList.add('on'); lv.scrollTop = 0; document.body.style.overflow = 'hidden';
    App.layers.push('lv', close);
    paint('<div class="empty">Lade Deckliste und Kartenbilder …</div>');
    L.load(id).then(function(res){
      if(!LV || LV.id !== id) return;
      if(!res){ close(); App.toast('Für dieses Deck gibt es noch keine Deckliste.'); return; }
      return L.gcReady().then(function(){
        if(!LV || LV.id !== id) return;
        LV.cards = res.cards; LV.info = res.r; LV.ana = L.analyze(res.cards, null);
        paint(); checkCombos(id);
      });
    }).catch(function(e){
      if(LV && LV.id === id) paint('<div class="errtxt">Deckliste konnte nicht geladen werden: ' + esc(App.err(e)) + '</div>');
    });
  };

   
  function checkCombos(id){
    LV.combos = undefined; LV.err = '';
    L.combos(LV.cards).then(function(list){
      if(!LV || LV.id !== id) return;
      LV.combos = list || []; LV.ana = L.analyze(LV.cards, LV.combos);
      paint(); syncMeta(id);
    }, function(e){
      if(!LV || LV.id !== id) return;
      LV.combos = null; LV.err = App.err(e); paint();
    });
  }
  function syncMeta(id){
    var d = App.deck(id), r = LV.info, a = LV.ana; if(!d || !r) return;
    var cmd = L.cmdNames(LV.cards), broken = !!cmd && String(d.Commander || '').split(' & ').length > 2;
    if(!broken && Number(r.bracket) === a.bracket) return;
    App.call('syncDeckMeta', [id, a.bracket, broken ? cmd : '', broken ? L.colors(LV.cards).colors : null]).then(function(data){
      r.bracket = a.bracket;
      App.D.lists[id] = Number(r.own) || a.bracket;
      App.setData(data);
    }, function(){});
  }
  function shown(){
    var own = LV && LV.info ? Number(LV.info.own) || 0 : 0;
    return own || (LV && LV.ana ? LV.ana.bracket : 0);
  }

   
  function seg(a, b, cur, la, lb2){
    return '<div class="seg"><button type="button" data-lv="' + a + '"' + (cur === a ? ' class="on"' : '') + '>' + la + '</button>' +
      '<button type="button" data-lv="' + b + '"' + (cur === b ? ' class="on"' : '') + '>' + lb2 + '</button></div>';
  }
  function paint(msg){
    if(!LV) return;
    var d = App.deck(LV.id); if(!d) return close();
    var cn = App.colorName(d.Colors), sb = shown();
    var h = '<div class="lvin"><div class="lvhead"><div class="lvt"><h2>' + esc(d.Name) + (sb ? App.bk(sb) : '') + '</h2>' +
      '<div class="mut" style="font-size:13px">' + esc(d.Owner) + (cn ? ' · ' + esc(cn) : '') + ' ' + App.dots(d.Colors) +
      (d.Commander ? ' · ' + esc(App.cmdShort(d.Commander)) : '') + '</div></div><div class="form">';
    if(LV.cards) h += seg('img', 'txt', VIEW, 'Bilder', 'Liste') + seg('type', 'cmc', GRP, 'Typ', 'Manawert');
    h += '<button type="button" class="btn sec" data-lv="repl">Ersetzen</button>' +
      '<button type="button" class="shx" data-lv="close" aria-label="Schliessen">✕</button></div></div>';
    h += msg ? '<div style="padding-top:20px">' + msg + '</div>' : body();
    var y = lv.scrollTop;
    lv.innerHTML = h + '</div>';
    lv.scrollTop = y;
  }

  function descHtml(r){
    var raw = String((r && r.desc) || '');
    if(!raw.trim()) return '<p class="mut">Für dieses Deck gibt es noch keine Beschreibung.</p>';
    return '<div class="desc">' + raw.split(/\r?\n/).filter(function(l){ return l.trim(); }).map(function(l){
      var i = l.indexOf(': ');
      return '<p>' + (i > 0 && i < 24 ? '<b>' + esc(l.slice(0, i)) + ':</b> ' + esc(l.slice(i + 2)) : esc(l)) + '</p>';
    }).join('') + '</div><div class="mut" style="font-size:12px">' +
      (r.src === 'ki' ? App.ic('sparkles','cur') + ' KI-Beschreibung (Gemini)' : 'Automatisch aus der Kartenliste erstellt') + '</div>';
  }
  function checks(a){
    return '<table class="bchk"><tr><th>Kriterium</th><th class="n">Anzahl</th><th>Grenze</th><th></th></tr>' + a.checks.map(function(c){
      var st = c.v === null ? '<span class="mut">?</span>'
        : c.lvl > 2 ? '<span class="bk b' + c.lvl + '" style="margin-left:0">ab B' + c.lvl + '</span>'
        : c.warn ? '<span style="color:var(--warn)">Hinweis</span>' : '<span class="pos">✓</span>';
      return '<tr><td>' + esc(c.k) + (c.list.length ? '<div class="mut" style="font-size:12px">' + esc(L.short(c.list)) + '</div>' : '') + '</td>' +
        '<td class="n">' + (c.v === null ? '–' : c.v) + '</td><td class="mut" style="font-size:12px">' + esc(c.lim) + '</td><td>' + st + '</td></tr>';
    }).join('') + '</table>';
  }
  function analysis(){
    var a = LV.ana, r = LV.info || {}, own = Number(r.own) || 0, sb = own || a.bracket;
    var h = '<div class="card"><div class="anlhead"><span class="bk big b' + sb + '">Bracket ' + sb + '</span><div><b>' + esc(C.BNAME[sb] || '') + '</b>' +
      '<div class="mut" style="font-size:12px">' + (own ? 'Eigene Einstufung · Schätzung der App: Bracket ' + a.bracket : 'Schätzung der App') + '</div></div></div>' +
      '<ul class="why">' + a.reasons.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if(LV.combos === undefined) h += '<div class="hint">' + App.ic('hourglass') + ' Prüfe Combos bei Commander Spellbook …</div>';
    else if(LV.combos === null) h += '<div class="errtxt">Combo-Prüfung fehlgeschlagen: ' + esc(LV.err) + '. Die Einstufung berücksichtigt keine Combos.</div>' +
      '<button type="button" class="btn sec" data-lv="retry" style="margin-bottom:10px">Erneut prüfen</button>';
    h += checks(a) + '<div class="ownb"><span class="mut" style="font-size:13px">Eigene Einstufung:</span>' + [0, 1, 2, 3, 4, 5].map(function(n){
      return '<button type="button" class="btn sec' + (own === n ? ' on' : '') + '" data-lvown="' + n + '">' + (n ? 'B' + n : 'Auto') + '</button>';
    }).join('') + '</div>' + descHtml(r) +
      '<div style="margin-top:12px"><button type="button" class="btn sec" data-lv="regen">' +
      (r.src === 'ki' ? 'Beschreibung neu erstellen' : App.ic('sparkles','cur') + ' KI-Beschreibung erstellen') + '</button></div>' +
      '<div class="anote">' + a.notes.map(esc).join('<br>') + '</div></div>';
    return h;
  }
  function curve(cards){
    var b = [0,0,0,0,0,0,0,0], tot = 0;
    cards.forEach(function(c){ if(c.sec !== 'main' || c.miss || L.isLand(c)) return; b[Math.min(7, Math.round(c.cmc))] += c.q; tot += c.q; });
    var mx = Math.max.apply(null, b) || 1;
    return '<div class="card"><div class="cardhead"><h2>Mana-Kurve</h2><span class="mut">' + tot + ' Nichtländer ohne Commander</span></div><div class="mcurve">' +
      b.map(function(v, i){
        return '<div class="mc"><span class="mcv">' + v + '</span><i class="mcb' + (v ? '' : ' z') + '" style="height:' +
          (v ? Math.max(8, Math.round(v / mx * 150)) : 3) + 'px"></i><span class="mcl">' + (i === 7 ? '7+' : i) + '</span></div>';
      }).join('') + '</div></div>';
  }
  function stats(cards){
    var col = {W:0,U:0,B:0,R:0,G:0,C:0}, tot = 0, lands = 0, spells = 0, miss = 0;
    cards.forEach(function(c){
      if(c.sec !== 'main' && c.sec !== 'commander') return;
      tot += c.q;
      if(c.miss){ miss += c.q; return; }
      if(L.isLand(c)){ lands += c.q; return; }
      spells += c.q;
      if(c.sec !== 'main') return;
      if(!c.co.length) col.C += c.q; else c.co.forEach(function(x){ col[x] += c.q; });
    });
    var cs = C.COLORS.filter(function(x){ return col[x]; }).map(function(x){
      return '<span style="margin-right:14px"><span class="dot ' + x + '"></span>' + col[x] + '</span>';
    }).join('') + (col.C ? '<span><span class="dot" style="background:#aaa"></span>' + col.C + ' farblos</span>' : '');
    var note = [];
    if(tot !== 100) note.push(tot + ' Karten (Commander hat normalerweise 100)');
    if(miss) note.push(miss + ' Karte(n) nicht erkannt');
    return '<div class="card"><div class="form" style="gap:26px;align-items:flex-end">' +
      '<div><span class="lvnum">' + tot + '</span><span class="mut">Karten</span></div>' +
      '<div><span class="lvnum">' + lands + '</span><span class="mut">Länder</span></div>' +
      '<div><span class="lvnum">' + spells + '</span><span class="mut">Nichtländer</span></div></div>' +
      '<div style="margin-top:14px"><span class="mut" style="margin-right:10px">Farbsymbole:</span>' + cs + '</div>' +
      (note.length ? '<div class="hint" style="margin:10px 0 0">' + esc(note.join(' · ')) + '</div>' : '') + '</div>';
  }
  function tile(i){
    var c = LV.cards[i];
    return '<button type="button" class="cimg" data-ci="' + i + '" title="' + esc(c.n) + '">' +
      (c.s ? '<img loading="lazy" alt="' + esc(c.n) + '" src="' + esc(c.s) + '">' : '<span class="cmiss">' + esc(c.n) + (c.miss ? '<br>(nicht erkannt)' : '') + '</span>') +
      (c.q > 1 ? '<b class="cq">×' + c.q + '</b>' : '') + '</button>';
  }
  function row(i){
    var c = LV.cards[i];
    return '<div class="crow" data-ci="' + i + '"><span class="cqty">' + c.q + '×</span><span class="cn">' + esc(c.n) + '</span>' +
      '<span class="mut cmc">' + esc(String(c.mc || '').replace(/\{([^}]+)\}/g, '$1 ').trim()) + '</span></div>';
  }
  function body(){
    var cards = LV.cards, groups = {}, byCmc = GRP === 'cmc';
    cards.forEach(function(c, i){
      var g = L.group(c), k = g;
      if(byCmc && ['Commander','Land','Side','Maybe','Unknown'].indexOf(g) < 0) k = 'cmc' + Math.min(7, Math.round(c.cmc));
      (groups[k] = groups[k] || []).push(i);
    });
    var order = L.G_ORDER;
    if(byCmc){ order = ['Commander']; for(var m = 0; m <= 7; m++) order.push('cmc' + m); order = order.concat(['Land','Unknown','Side','Maybe']); }
    var h = (App.voteBlock ? '<div class="card"><h2>Bewertung</h2>' + App.voteBlock(LV.id) + '</div>' : '') +
      analysis() + curve(cards) + stats(cards);
    order.forEach(function(k){
      var ix = groups[k]; if(!ix) return;
      ix.sort(function(a, b){
        var A = cards[a], B = cards[b];
        var t = byCmc ? L.G_ORDER.indexOf(L.group(A)) - L.G_ORDER.indexOf(L.group(B)) : A.cmc - B.cmc;
        return t || A.n.localeCompare(B.n);
      });
      var sum = 0; ix.forEach(function(i){ sum += cards[i].q; });
      var label = k.indexOf('cmc') === 0 ? 'Manawert ' + k.slice(3) + (k === 'cmc7' ? '+' : '') : L.G_LABEL[k];
      h += '<div class="gh">' + label + '<span>' + sum + '</span></div>' + (VIEW === 'img'
        ? '<div class="cgrid">' + ix.map(tile).join('') + '</div>'
        : '<div class="clist">' + ix.map(row).join('') + '</div>');
    });
    return h;
  }

   
  function closeCard(){
    if(!lb.classList.contains('on')) return;
    lb.classList.remove('on'); lb.innerHTML = '';
    App.layers.drop('lb');
  }
  function openCard(i){
    var c = LV && LV.cards[i]; if(!c || !c.l) return;
    var back = false;
    function draw(){
      lb.innerHTML = '<img alt="' + esc(c.n) + '" src="' + esc(back && c.l2 ? c.l2 : c.l) + '">' +
        (c.l2 ? '<button type="button" class="btn sec" data-flip="1">Umdrehen</button>' : '') + '<div style="color:#ddd">' + esc(c.n) + '</div>';
    }
    lb.onclick = function(e){
      if(e.target.getAttribute && e.target.getAttribute('data-flip')){ back = !back; draw(); return; }
      closeCard();
    };
    draw();
    lb.classList.add('on');
    App.layers.push('lb', closeCard);
  }

   
  function setOwn(n){
    var id = LV.id;
    App.busy(true, 'Speichere Einstufung …');
    App.call('setOwnBracket', [id, n]).then(function(res){
      App.busy(false);
      if(LV && LV.id === id){ LV.info.own = res.own; paint(); }
      App.D.lists[id] = res.own || (LV && LV.ana ? LV.ana.bracket : (App.D.lists[id] || 0));
      App.refreshTab('decks');
      App.toast(res.own ? 'Eigene Einstufung gespeichert ✓' : 'Automatische Einstufung aktiv');
    }, function(e){ App.busy(false); App.toast(App.err(e), true); });
  }
  function regen(){
    var id = LV.id, d = App.deck(id), meta = L.meta(LV.cards, LV.ana, d ? d.Colors : '', L.cmdNames(LV.cards));
    App.busy(true, 'Erstelle Beschreibung …');
    App.call('regenDescription', [id, meta], 60000).then(function(r){
      App.busy(false);
      if(!r || !r.desc) return App.toast('Der Server hat keinen Text zurückgegeben.', true);
      if(LV && LV.id === id){ LV.info.desc = r.desc; LV.info.src = r.src; paint(); }
      App.toast('Beschreibung erstellt ✓');
    }, function(e){ App.busy(false); App.toast(App.err(e), true); });
  }

  lv.addEventListener('click', function(e){
    if(!LV || !e.target.closest) return;
    var b = e.target.closest('[data-lv],[data-lvown],[data-ci]'); if(!b) return;
    if(b.hasAttribute('data-ci')) return openCard(+b.getAttribute('data-ci'));
    if(b.hasAttribute('data-lvown')) return setOwn(+b.getAttribute('data-lvown'));
    var k = b.getAttribute('data-lv');
    if(k === 'close') close();
    else if(k === 'img' || k === 'txt'){ VIEW = k; paint(); }
    else if(k === 'type' || k === 'cmc'){ GRP = k; paint(); }
    else if(k === 'repl'){ var id = LV.id; close(); App.openImport(id); }
    else if(k === 'retry'){ paint(); checkCombos(LV.id); }
    else if(k === 'regen') regen();
  });

  App.on('desc', function(id, r){
    if(LV && LV.id === id && LV.info){ LV.info.desc = r.desc; LV.info.src = r.src; if(LV.cards) paint(); }
  });
  App.on('votes', function(){ if(LV && LV.cards) paint(); });

   
  (function(){
    var s = null;
    lv.addEventListener('touchstart', function(e){
      s = null;
      if(!LV || e.touches.length !== 1 || lb.classList.contains('on')) return;
      if(e.target.closest('input,textarea,select,.seg,.mcurve')) return;
      var t = e.touches[0]; s = {x:t.clientX, y:t.clientY, t:Date.now(), dir:null};
    }, {passive:true});
    lv.addEventListener('touchmove', function(e){
      if(!s) return;
      var t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
      if(!s.dir){
        if(Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        s.dir = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'h' : 'v';
      }
      if(s.dir !== 'h'){ s = null; return; }
      lv.style.transition = 'none';
      lv.style.transform = 'translateX(' + dx + 'px)';
      lv.style.opacity = String(Math.max(.4, 1 - Math.abs(dx) / 600));
    }, {passive:true});
    function end(e){
      if(!s || s.dir !== 'h'){ s = null; return; }
      var dx = e.changedTouches[0].clientX - s.x, ok = Math.abs(dx) >= 70 && Date.now() - s.t < 900;
      s = null;
      lv.style.transition = 'transform .2s ease-out, opacity .2s ease-out';
      if(ok){
        lv.style.transform = 'translateX(' + (dx > 0 ? '' : '-') + '100%)'; lv.style.opacity = '0';
        setTimeout(function(){ lv.style.transition = ''; close(); }, 200);
      } else {
        lv.style.transform = ''; lv.style.opacity = '';
        setTimeout(function(){ lv.style.transition = ''; }, 220);
      }
    }
    lv.addEventListener('touchend', end, {passive:true});
    lv.addEventListener('touchcancel', function(){ s = null; lv.style.transform = ''; lv.style.opacity = ''; }, {passive:true});
  })();
})();
