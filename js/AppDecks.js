(function(){
  var u = App.u, C = App.C;
  C.BNAME = C.BNAME || {1:'Exhibition', 2:'Core', 3:'Upgraded', 4:'Optimized', 5:'cEDH'};
  var SORT = {k:'elo', dir:-1}, ASC = {name:1, owner:1, colors:1, wround:1};
  var SORTS = [['elo','Elo'],['votes','Bewertung'],['bracket','Bracket'],['wr','Siegquote'],['games','Spiele'],['wins','Siege'],
    ['delta','Δ erwartet'],['score','Platz-Score'],['wround','Ø Runden (Siege)'],['name','Deckname'],['owner','Besitzer'],['colors','Farben']];
  var Q = '', HITS = {}, HQ = '', HBUSY = false, HSEQ = 0, HT = null, OWN = '', ADD = false;
  var TABLE_MIN = 1000;    

  function useTable(){ return window.innerWidth >= TABLE_MIN; }

   
  App.artUrl = function(name){
    return 'https://api.scryfall.com/cards/named?format=image&version=art_crop&fuzzy=' +
      encodeURIComponent(String(name).split('//')[0].split(' & ')[0].trim());
  };
  App.hasList = function(id){ return Object.prototype.hasOwnProperty.call(App.D.lists || {}, id); };
  App.bracketOf = function(id){ return App.hasList(id) ? (+App.D.lists[id] || 0) : 0; };
  App.bk = function(n){
    n = +n;
    return n ? '<span class="bk b' + n + '" title="Bracket ' + n + ' – ' + esc(C.BNAME[n] || '') + '">B' + n + '</span>' : '';
  };
  App.cmdShort = function(s){ var p = String(s || '').split(' & '); return p.length > 2 ? p[0] : String(s || ''); };
  App.cmdJoin = function(a, b){ a = String(a || '').trim(); b = String(b || '').trim(); return b ? (a ? a + ' & ' + b : b) : a; };
  App.cmdSplit = function(s){ var p = String(s || '').split(' & '); return [p[0] || '', p.slice(1).join(' & ')]; };
  /* Partner / Background: zweiter Commander, Bilder diagonal geteilt */
  App.cmdParts = function(s){ return String(s || '').split(' & ').map(function(x){ return x.trim(); }).filter(Boolean); };
  App.artStyle = function(cmd){
    var p = App.cmdParts(cmd); if(!p.length) return '';
    var q = function(n){ return "url('" + App.artUrl(n).replace(/'/g, '%27') + "')"; };
    return 'background-image:' + q(p[0]) + (p[1] ? ';--a2:' + q(p[1]) : '');
  };
  /* zwei Bild-Haelften, jedes Bild in seiner Haelfte zentriert (a, b = Bild-Adressen) */
  App.ppImgs = function(a, b){
    if(!a || !b) return '';
    var q = function(x){ return "background-image:url('" + String(x).replace(/'/g, '%27') + "')"; };
    return '<i class="pimg a" style="' + q(a) + '"></i><i class="pimg b" style="' + q(b) + '"></i>';
  };
  App.ppCls = function(cmd){ return App.cmdParts(cmd).length > 1 ? ' pp' : ''; };
  var CMDC = {};
  function isCmdr(t, o){ return (/Legendary/.test(t) && /(Creature|Planeswalker)/.test(t)) || /can be your commander/i.test(o) || /Background/.test(t); }
  /* Scryfall-Pruefung: {ok:true, name, legal} | {ok:false} (nicht gefunden) | {err:true} (nicht erreichbar) */
  App.cmdLookup = function(n){
    var k = String(n).toLowerCase();
    if(CMDC[k]) return Promise.resolve(CMDC[k]);
    return fetch('https://api.scryfall.com/cards/named?fuzzy=' + encodeURIComponent(n)).then(function(r){
      if(r.status === 404 || r.status === 422) return {ok:false};
      if(!r.ok) return {err:true};
      return r.json().then(function(c){
        var f = (c.card_faces && c.card_faces[0]) || {};
        var t = String(c.type_line || f.type_line || '').split(' // ')[0], o = String(c.oracle_text || f.oracle_text || '');
        return {ok:true, name:String(c.name || n).split(' // ')[0], legal:isCmdr(t, o)};
      });
    }).catch(function(){ return {err:true}; }).then(function(r){ if(!r.err) CMDC[k] = r; return r; });
  };
  /* Pruefen beim Speichern: gibt die offiziellen Namen zurueck oder null (nach Fehlermeldung) */
  App.cmdVerify = function(names){
    var todo = names.map(function(n){ return String(n || '').trim(); });
    App.busy(true, 'Prüfe Commander …');
    return Promise.all(todo.map(function(n){ return n ? App.cmdLookup(n) : null; })).then(function(rs){
      App.busy(false);
      var out = [];
      for(var i = 0; i < todo.length; i++){
        var r = rs[i], lab = i ? 'Partner / Background' : 'Commander';
        if(!todo[i]){ out.push(''); continue; }
        if(r.err){ out.push(todo[i]); continue; }   /* Scryfall nicht erreichbar: nicht blockieren */
        if(!r.ok){ App.toast(lab + ' „' + todo[i] + '“ gibt es bei Scryfall nicht. Bitte den englischen Namen prüfen.', true); return null; }
        if(!r.legal){ App.toast(lab + ' „' + r.name + '“ kann nicht Commander sein (keine legendäre Kreatur, kein Partner/Background).', true); return null; }
        out.push(r.name);
      }
      if(out[0] && out[1] && out[0].toLowerCase() === out[1].toLowerCase()){ App.toast('Commander und Partner sind dieselbe Karte', true); return null; }
      if(!out[0] && out[1]){ App.toast('Partner / Background braucht zuerst einen Commander', true); return null; }
      return out;
    }).catch(function(){ App.busy(false); return todo; });
  };
  /* Rahmen gruen/rot, sobald ein Feld verlassen wird */
  App.cmdBind = function(root, ids){
    ids.forEach(function(id){
      var el = $('#' + id, root); if(!el) return;
      el.addEventListener('change', function(){
        el.classList.remove('cmdok', 'cmdbad'); el.title = '';
        var v = el.value.trim(); if(!v) return;
        App.cmdLookup(v).then(function(r){
          if(el.value.trim() !== v || r.err) return;
          if(!r.ok){ el.classList.add('cmdbad'); el.title = 'Nicht bei Scryfall gefunden'; }
          else if(!r.legal){ el.classList.add('cmdbad'); el.title = 'Kann nicht Commander sein'; }
          else { el.classList.add('cmdok'); el.title = r.name; }
        });
      });
    });
  };
  App.colorBoxes = function(cls, cur){
    return C.COLORS.map(function(c){
      return '<label class="c"><input type="checkbox" class="' + cls + '" value="' + c + '"' +
        (String(cur || '').indexOf(c) >= 0 ? ' checked' : '') + '><span class="dot ' + c + '"></span></label>';
    }).join('');
  };
  App.checkedColors = function(root, cls){ return $$('.' + cls + ':checked', root).map(function(c){ return c.value; }).join(''); };
  App.bindColorPreview = function(root, cls, out){
    function upd(){ var n = App.colorName(App.checkedColors(root, cls)); out.textContent = n ? '→ ' + n : ''; }
    $$('.' + cls, root).forEach(function(b){ b.addEventListener('change', upd); });
    upd();
  };
  function openList(id){
    if(typeof App.openList === 'function') return App.hasList(id) ? App.openList(id) : App.openImport(id);
    App.toast('Decklisten kommen in Etappe 4. Bis dahin über die bisherige App.');
  }

   
  function val(r, k){
    var d = r.d, v = r.v;
    switch(k){
      case 'name': return String(d.Name || '').toLowerCase();
      case 'owner': return String(d.Owner || '').toLowerCase();
      case 'colors':
        var key = App.colorKey(d.Colors);
        return key ? key.length + ':' + key.split('').map(function(c){ return C.COLORS.indexOf(c); }).join('') : null;
      case 'elo': return v.games >= App.C.RANK_MIN ? v.elo : null;   /* unter RANK_MIN Spielen: hinten, als „Neu“ */
      case 'games': return v.games;
      case 'wins': return v.wins;
      case 'wr': return v.games ? v.wins / v.games : null;
      case 'delta': return v.games ? (v.wins - v.exp) / v.games : null;
      case 'score': return v.placeN ? v.scoreSum / v.placeN : null;
      case 'wround': return v.winRN ? v.winRSum / v.winRN : null;
      case 'bracket': return App.bracketOf(d.DeckID) || null;
      case 'votes':
        if(!App.voteCounts) return null;
        var c = App.voteCounts(d.DeckID), n = c.like + c.dislike + c.ban;
        return n ? c.like - c.dislike - 2 * c.ban : null;
    }
    return null;
  }
  /* Nach Elo sortiert: Decks mit 1–2 Spielen tragen „Neu“ statt einer Platznummer */
  function isNew(r){ return SORT.k === 'elo' && r.v.games > 0 && r.v.games < App.C.RANK_MIN; }
  function pos(r, i){ return isNew(r) ? 'Neu' : String(i + 1); }
  function sorted(){
    var list = App.D.decks.map(function(d){ return {d:d, v:App.S.K[d.DeckID] || App.mk()}; });
    list.sort(function(a, b){
      var x = val(a, SORT.k), y = val(b, SORT.k), c = 0;
      if(x === null && y !== null) return 1;
      if(y === null && x !== null) return -1;
      if(x !== null && y !== null) c = (typeof x === 'string' ? x.localeCompare(y) : x - y) * SORT.dir;
      return c || ((b.v.games ? 1 : 0) - (a.v.games ? 1 : 0)) || (b.v.elo - a.v.elo) || String(a.d.Name).localeCompare(String(b.d.Name));
    });
    return list;
  }
  function setSort(k){
    if(SORT.k === k) SORT.dir = -SORT.dir; else SORT = {k:k, dir:ASC[k] || -1};
    paintRes();
  }

   
  function cq(){ var q = u.norm(Q).replace(/\s+/g, ' ').trim(); return q.length >= 3 ? q : ''; }
  function hay(d){
    var p = [d.Name, d.Owner, d.Commander, App.colorName(d.Colors)], b = App.bracketOf(d.DeckID);
    if(b) p.push('b' + b, 'bracket ' + b, C.BNAME[b] || '');
    return u.norm(p.join(' | '));
  }
  function visible(list){
    var terms = u.norm(Q).split(/\s+/).filter(function(t){ return t; }), q = cq(), use = !!q && q === HQ;
    return list.filter(function(r){
      if(OWN && r.d.Owner !== OWN) return false;
      r.hit = use ? HITS[r.d.DeckID] : null;
      if(!terms.length) return true;
      var h = hay(r.d);
      return terms.every(function(t){ return h.indexOf(t) >= 0; }) || !!r.hit;
    });
  }
  function runHits(){
    clearTimeout(HT);
    var q = cq();
    if(!q || q === HQ){ HBUSY = false; paintRes(); return; }
    HBUSY = true; paintRes();
    HT = setTimeout(function(){
      var my = ++HSEQ;
      App.call('searchCards', [q]).then(function(r){
        if(my !== HSEQ) return;
        HITS = r || {}; HQ = q; HBUSY = false; paintRes();
      }, function(e){
        if(my !== HSEQ) return;
        HBUSY = false; HITS = {}; HQ = ''; paintRes();
        App.toast('Kartensuche fehlgeschlagen: ' + App.err(e));
      });
    }, 450);
  }
  App.on('reloaded', function(){ HQ = ''; if(Q) runHits(); });

   
  function sortTh(k, label, num){
    var on = SORT.k === k;
    return '<th class="sortable' + (num ? ' n' : '') + (on ? ' on' : '') + '" data-dk="sort" data-k="' + k + '">' +
      label + (on ? (SORT.dir > 0 ? ' ▲' : ' ▼') : '') + '</th>';
  }
  function hitHtml(r){ return r.hit ? '<div class="dshit">' + App.ic('cards') + ' ' + esc(r.hit.join(', ')) + '</div>' : ''; }
  function toolbar(){
    var sl = (SORTS.filter(function(s){ return s[0] === SORT.k; })[0] || ['', SORT.k])[1];
    return '<div class="mtool"><button type="button" class="btn sec" data-dk="msort">↕︎ ' + esc(sl) + (SORT.dir > 0 ? ' ▲' : ' ▼') + '</button>' +
      '<button type="button" class="btn sec" data-dk="mown">' + App.ic('user') + ' ' + (OWN ? esc(OWN) : 'Alle Besitzer') + '</button></div>';
  }

  function table(list){
    return '<div class="card"><h2>Deck-Ranking</h2>' + toolbar() + '<table class="dtable"><tr><th></th>' + sortTh('name', 'Deck') +
      (App.votePills ? sortTh('votes', 'Bewertung') : '') + sortTh('owner', 'Besitzer') +
      sortTh('elo', 'Elo', 1) + sortTh('games', 'Spiele', 1) + sortTh('wr', 'Siegquote', 1) +
      sortTh('score', 'Platz-Score', 1) + sortTh('wround', 'Ø Runden', 1) +
      (App.isAdmin ? '<th></th>' : '') + '</tr>' +
      (list.map(function(r, i){
        var d = r.d, v = r.v, wr = v.games ? v.wins / v.games : 0, ex = v.games ? v.exp / v.games : 0;
        var cn = App.colorName(d.Colors), cmd = App.cmdShort(d.Commander);
        var img = d.Commander ? '<img class="art" alt="" loading="lazy" src="' + esc(App.artUrl(d.Commander)) + '" onerror="this.style.visibility=\'hidden\'">' : '<span class="art"></span>';
        var meta = [App.dots(d.Colors) + (cn ? esc(cn) : ''), cmd ? esc(cmd) : ''].filter(function(x){ return x; }).join(' · ');
        return '<tr><td class="mut">' + pos(r, i) + '</td>' +
          '<td><div class="deckcell">' + img + '<div class="dn"><b class="plink" data-dk="card" data-id="' + esc(d.DeckID) + '">' + esc(d.Name) + '</b>' + App.bk(App.bracketOf(d.DeckID)) +
            (meta ? '<div class="meta">' + meta + '</div>' : '') + hitHtml(r) +
            '<button type="button" class="lnk" data-dk="list" data-id="' + esc(d.DeckID) + '">' +
            (App.hasList(d.DeckID) ? App.ic('book') + ' Deckliste ansehen' : App.ic('save') + ' Deckliste hochladen') + '</button></div></div></td>' +
          (App.votePills ? '<td>' + App.votePills(d.DeckID) + '</td>' : '') +
          '<td>' + esc(d.Owner) + '</td>' +
          '<td class="n"><b style="font-size:16px">' + Math.round(v.elo) + '</b></td>' +
          '<td class="n">' + v.games + '<small class="sub">' + v.wins + ' Siege</small></td>' +
          '<td class="n">' + (v.games ? u.pct(wr) + App.bar(wr) + '<small class="sub ' + (wr >= ex ? 'pos' : 'neg') + '">Δ ' + u.sign(wr - ex) + '</small>' : '–') + '</td>' +
          '<td class="n">' + App.score(v) + '</td>' +
          '<td class="n">' + (v.winRN ? (v.winRSum / v.winRN).toFixed(1) : '–') + '</td>' +
          (App.isAdmin ? '<td class="n" style="white-space:nowrap"><button type="button" class="ico" data-dk="edit" data-id="' + esc(d.DeckID) + '" title="Bearbeiten">' + App.ic('pencil') + '</button>' +
            '<button type="button" class="ico" data-dk="del" data-id="' + esc(d.DeckID) + '" title="Löschen">' + App.ic('trash') + '</button></td>' : '') + '</tr>';
      }).join('') || '<tr><td colspan="10" class="empty">Keine Decks.</td></tr>') + '</table></div>';
  }

  function cards(list){
    return toolbar() + '<div class="dgrid">' + (list.map(function(r, i){
      var d = r.d, v = r.v, wr = v.games ? v.wins / v.games : 0, cn = App.colorName(d.Colors), cmd = App.cmdShort(d.Commander);
      var bg = d.Commander ? "background-image:url('" + App.artUrl(d.Commander).replace(/'/g, '%27') + "')" : '';
      return '<div class="dk" data-dk="card" data-id="' + esc(d.DeckID) + '" style="' + esc(bg) + '"><span class="dpos' + (isNew(r) ? ' nw' : '') + '">' + (isNew(r) ? 'Neu' : '#' + (i + 1)) + '</span>' +
        '<div class="ov"><h3>' + esc(d.Name) + App.bk(App.bracketOf(d.DeckID)) + '</h3>' +
        '<div class="sub">' + esc(d.Owner) + (cn ? ' · ' + esc(cn) : '') + ' ' + App.dots(d.Colors) + '</div>' +
        (cmd ? '<div class="sub">' + esc(cmd) + '</div>' : '') +
        '<div class="nums"><div><b>' + Math.round(v.elo) + '</b><small>Elo</small></div>' +
        '<div><b>' + (v.games ? u.pct(wr) : '–') + '</b><small>Siegquote</small></div>' +
        '<div><b>' + v.games + '</b><small>Spiele</small></div></div>' + hitHtml(r) + '</div>' +
        '<div class="act">' + (App.votePills ? App.votePills(d.DeckID) : '<span></span>') +
        '<button type="button" class="lnk" data-dk="list" data-id="' + esc(d.DeckID) + '">' + (App.hasList(d.DeckID) ? App.ic('book') + ' Liste' : App.ic('save') + ' Liste') + '</button></div></div>';
    }).join('') || '<div class="empty">Keine Decks.</div>') + '</div>';
  }

  var MODE = null;
  function paintRes(){
    var box = $('#dres'); if(!box || !App.S) return;
    var all = sorted(), list = visible(all), terms = Q.trim(), viaCard = list.filter(function(r){ return r.hit; }).length;
    MODE = useTable();
    box.innerHTML = MODE ? table(list) : cards(list);
    var info = $('#dqi'), t = '';
    if(terms){
      t = list.length ? list.length + ' von ' + all.length + ' Decks' + (viaCard ? ' · ' + viaCard + ' mit passender Karte' : '') : 'Kein Deck gefunden.';
      if(HBUSY) t += ' · Suche auch in Decklisten …';
      else if(!cq()) t += ' · Für die Kartensuche mindestens 3 Zeichen';
    }
    if(info){ info.textContent = t; info.style.color = (terms && !list.length && !HBUSY) ? 'var(--warn)' : ''; }
    var x = $('#dqx'); if(x) x.style.visibility = Q ? 'visible' : 'hidden';
  }
   
  window.addEventListener('resize', function(){
    if(App.cur === 'decks' && MODE !== null && MODE !== useTable()) paintRes();
  });

  function addCard(){
    var opts = App.D.players.map(function(p){ return '<option>' + esc(p.Name) + '</option>'; }).join('');
    var card = '<div class="card" id="dadd"' + (App.mobile() && !ADD ? ' style="display:none"' : '') + '><h2>Deck hinzufügen</h2><div class="form">' +
      '<select id="do"><option value="">Besitzer …</option>' + opts + '</select>' +
      '<input id="dn" placeholder="Deckname" autocomplete="off">' +
      '<input id="dc" placeholder="Commander (engl. Name, für Bild)" style="min-width:220px" autocomplete="off">' +
      '<input id="dc2" placeholder="Partner / Background (optional)" style="min-width:220px" autocomplete="off">' +
      App.colorBoxes('dcol') + '<b id="dcprev" class="mut"></b>' +
      '<button type="button" class="btn" data-dk="add">Hinzufügen</button></div>' +
      '<div class="hint" style="margin:10px 0 0">Eine Deckliste kannst du danach hochladen. Farben und Commander werden daraus übernommen.</div></div>';
    return (App.mobile() ? '<button type="button" class="btn sec" data-dk="madd" style="width:100%;margin-bottom:14px">' +
      (ADD ? '− Deck hinzufügen ausblenden' : '+ Deck hinzufügen') + '</button>' : '') + card;
  }

  function render(sec){
    sec.innerHTML = addCard() + (App.voteBanner ? App.voteBanner() : '') +
      '<div class="card"><div class="dsearch"><span class="ic">' + App.ic('search') + '</span>' +
      '<input type="text" id="dq" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" ' +
      'placeholder="Deck, Besitzer, Commander, Farbe, b3 oder Karte …">' +
      '<button type="button" class="x" id="dqx" aria-label="Suche leeren">✕</button></div><div class="dsinfo" id="dqi"></div></div>' +
      '<div id="dres"></div>';
    App.bindColorPreview(sec, 'dcol', $('#dcprev', sec));
    App.cmdBind(sec, ['dc', 'dc2']);
    var inp = $('#dq', sec);
    inp.value = Q;
    inp.addEventListener('input', function(){ Q = inp.value; paintRes(); runHits(); });
    inp.addEventListener('keydown', function(e){
      if(e.key === 'Enter') inp.blur();
      else if(e.key === 'Escape'){ Q = ''; inp.value = ''; runHits(); }
    });
    $('#dqx', sec).onclick = function(){ Q = ''; inp.value = ''; runHits(); inp.focus(); };
    paintRes();
    if(Q && cq() !== HQ && !HBUSY) runHits();
  }

   
  function add(){
    var box = $('#dadd'), owner = $('#do').value, name = $('#dn').value.trim();
    if(!owner || !name) return App.toast('Besitzer und Deckname sind Pflicht');
    App.cmdVerify([$('#dc').value, $('#dc2').value]).then(function(c){
      if(!c) return;
      return App.save('addDeck', [{id:u.newId(), owner:owner, name:name, commander:App.cmdJoin(c[0], c[1]), colors:App.checkedColors(box, 'dcol')}])
        .then(function(d){ if(d){ App.toast('Deck „' + name + '“ angelegt ✓'); ADD = false; } });
    });
  }
  App.editDeck = function(id){
    var d = App.deck(id); if(!d) return;
    var owners = App.D.players.map(function(p){ return '<option' + (p.Name === d.Owner ? ' selected' : '') + '>' + esc(p.Name) + '</option>'; }).join('');
    var box = App.modal.open('<h2>Deck bearbeiten</h2><div class="form form-row"><select id="edo">' + owners + '</select>' +
      '<input id="edn" placeholder="Deckname" value="' + esc(d.Name) + '"><input id="edc" placeholder="Commander (engl. Name)" value="' + esc(App.cmdSplit(d.Commander)[0]) + '">' +
      '<input id="edc2" placeholder="Partner / Background (optional)" value="' + esc(App.cmdSplit(d.Commander)[1]) + '">' +
      App.colorBoxes('ecol', d.Colors) + '<b id="ecprev" class="mut"></b></div>' +
      '<div class="form"><button type="button" class="btn" id="edok">Speichern</button><button type="button" class="btn sec" id="edno">Abbrechen</button></div>');
    App.bindColorPreview(box, 'ecol', $('#ecprev', box));
    App.cmdBind(box, ['edc', 'edc2']);
    $('#edno', box).onclick = function(){ App.modal.close(); };
    $('#edok', box).onclick = function(){
      var name = $('#edn', box).value.trim();
      if(!name) return App.toast('Deckname ist Pflicht');
      var o = $('#edo', box).value, cols = App.checkedColors(box, 'ecol');
      App.cmdVerify([$('#edc', box).value, $('#edc2', box).value]).then(function(c){
        if(!c) return;
        var data = {id:id, owner:o, name:name, commander:App.cmdJoin(c[0], c[1]), colors:cols};
        App.modal.close();
        App.save('updateDeck', [App.PIN, data]).then(function(r){ if(r) App.toast('Deck gespeichert ✓'); });
      });
    };
  };
  App.deleteDeck = function(id){
    var d = App.deck(id); if(!d) return;
    if(App.D.participants.some(function(p){ return p.DeckID === id; }))
      return App.toast('Dieses Deck wird in Spielen verwendet. Ändere oder lösche zuerst diese Spiele.', true);
    App.confirm('Deck „' + d.Name + '“ wirklich löschen?', function(){
      App.save('deleteDeck', [App.PIN, id], 'Lösche …').then(function(r){ if(r){ App.toast('Deck gelöscht ✓'); App.reload(); } });
    }, 'Löschen');
  };

   
  function sortSheet(){
    App.sheet.open('<h2>Sortieren nach</h2>' + SORTS.map(function(s){
      var on = SORT.k === s[0];
      return '<button type="button" class="opt' + (on ? ' sel' : '') + '" data-dk="ms" data-k="' + s[0] + '"><span class="ot">' + esc(s[1]) + '</span>' +
        (on ? '<b style="color:var(--acc)">' + (SORT.dir > 0 ? '▲' : '▼') + '</b>' : '') + '</button>';
    }).join('') + '<div class="hint">Erneut auf die aktive Sortierung tippen dreht die Reihenfolge um.</div>', {key:'dsort'});
  }
  function ownSheet(){
    var owners = [];
    App.D.decks.forEach(function(d){ if(owners.indexOf(d.Owner) < 0) owners.push(d.Owner); });
    owners.sort(function(a, b){ return a.localeCompare(b); });
    App.sheet.open('<h2>Besitzer</h2>' + [''].concat(owners).map(function(o){
      return '<button type="button" class="opt' + (OWN === o ? ' sel' : '') + '" data-dk="mo" data-k="' + esc(o) + '"><span class="ot">' +
        (o ? esc(o) : 'Alle Besitzer') + '</span>' + (OWN === o ? '<b style="color:var(--acc)">✓</b>' : '') + '</button>';
    }).join(''), {key:'down'});
  }
  App.deckSheet = function(id){
    var d = App.deck(id); if(!d) return;
    var v = App.S.K[id] || App.mk(), wr = v.games ? v.wins / v.games : 0, ex = v.games ? v.exp / v.games : 0, cn = App.colorName(d.Colors);
    function row(k, x){ return '<div class="prow"><b>' + k + '</b><span>' + x + '</span></div>'; }
    App.sheet.open('<h2 style="margin-bottom:2px">' + esc(d.Name) + App.bk(App.bracketOf(id)) + '</h2>' +
      '<div class="mut" style="font-size:13px;margin-bottom:8px">' + esc(d.Owner) + (cn ? ' · ' + esc(cn) : '') + ' ' + App.dots(d.Colors) + '</div>' +
      row('Commander', esc(App.cmdShort(d.Commander) || '–')) + row('Elo', '<b>' + Math.round(v.elo) + '</b>') +
      row('Spiele / Siege', v.games + ' / ' + v.wins) + row('Siegquote', v.games ? u.pct(wr) : '–') +
      row('Δ erwartet', v.games ? '<span class="' + (wr >= ex ? 'pos' : 'neg') + '">' + u.sign(wr - ex) + '</span>' : '–') +
      row('Platz-Score', App.score(v)) + row('Ø Runden (Siege)', v.winRN ? (v.winRSum / v.winRN).toFixed(1) : '–') +
      (App.deckExtra ? App.deckExtra(id) : '') +
      '<div style="height:14px"></div>' +
      '<button type="button" class="opt add" data-dk="list" data-id="' + esc(id) + '">' + (App.hasList(id) ? App.ic('book') + ' Deckliste ansehen' : App.ic('save') + ' Deckliste hochladen') + '</button>' +
      (App.openVote ? '<button type="button" class="opt" data-vopen="' + esc(id) + '">' + App.ic('up') + ' Bewerten · wer hat wie abgestimmt?</button>' : '') +
      (App.isAdmin ? '<button type="button" class="opt" data-dk="edit" data-id="' + esc(id) + '">' + App.ic('pencil') + ' Bearbeiten</button>' +
        '<button type="button" class="opt" data-dk="del" data-id="' + esc(id) + '" style="color:var(--bad)">' + App.ic('trash','cur') + ' Löschen</button>' : ''), {key:'deck'});
  };

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-dk]');
    if(!b) return;
    var k = b.getAttribute('data-dk'), id = b.getAttribute('data-id'), x = b.getAttribute('data-k');
    if(k === 'card'){ if(e.target.closest('button')) return; return App.deckSheet(id); }
    if(App.sheet.isOpen() && b.closest('#sheetbox') && (k === 'list' || k === 'edit' || k === 'del')) App.sheet.close();
    if(k === 'sort') setSort(x);
    else if(k === 'msort') sortSheet();
    else if(k === 'mown') ownSheet();
    else if(k === 'ms'){ App.sheet.close(); setSort(x); }
    else if(k === 'mo'){ OWN = x || ''; App.sheet.close(); paintRes(); }
    else if(k === 'madd'){ ADD = !ADD; App.refreshTab('decks'); }
    else if(k === 'add') add();
    else if(k === 'list') openList(id);
    else if(k === 'edit' && App.isAdmin) App.editDeck(id);
    else if(k === 'del' && App.isAdmin) App.deleteDeck(id);
  });

  App.paintDecks = paintRes;
  App.tab('decks', {render:render, keep:function(){
    var a = document.activeElement;
    return !!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && $('#t-decks').contains(a));
  }});
})();
