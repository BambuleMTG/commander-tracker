(function(){
  var ALLOW_OWN = false;    
  var VT = {like:{i:App.ic('up'), l:'Gefällt mir'}, dislike:{i:App.ic('down'), l:'Gefällt mir nicht'}, ban:{i:App.ic('nein'), l:'Bitte bannen!'}};
  var KEYS = ['like', 'dislike', 'ban'], VM = {}, ME = App.store.get('ct_me'), VOPEN = null, PICK = null;

  function rebuild(){
    VM = {};
    (App.D.votes || []).forEach(function(x){ (VM[x.d] = VM[x.d] || {})[x.p] = x.v; });
  }
  App.on('data', rebuild);

  App.me = function(){ return ME && App.playerExists(ME) ? ME : null; };
  App.setMe = function(n){ ME = n; App.store.set('ct_me', n); };
  App.voteCounts = function(id){
    var c = {like:0, dislike:0, ban:0}, v = VM[id] || {};
    Object.keys(v).forEach(function(p){ if(c[v[p]] !== undefined && App.playerExists(p)) c[v[p]]++; });
    return c;
  };
  function ownDeck(id){ var d = App.deck(id), me = App.me(); return !ALLOW_OWN && !!me && !!d && d.Owner === me; }
  function mine(id){ var me = App.me(); return me ? (VM[id] || {})[me] || '' : ''; }

   
  App.votePills = function(id){
    var m = mine(id), own = ownDeck(id), c = App.voteCounts(id);
    return '<div class="vpills">' + KEYS.map(function(k){
      return '<button type="button" class="vp ' + k + (m === k ? ' on' : '') + '" data-vote="' + k + '" data-vd="' + esc(id) + '"' +
        ' title="' + (own ? 'Eigenes Deck' : VT[k].l) + '"' + (own ? ' disabled' : '') + '>' + VT[k].i +
        ' <b' + (k === 'ban' && c.ban ? ' class="hot"' : '') + '>' + c[k] + '</b></button>';
    }).join('') + '<button type="button" class="vp more" data-vopen="' + esc(id) + '" title="Wer hat wie abgestimmt?">⋯</button></div>';
  };
  function who(id){
    var v = VM[id] || {}, by = {like:[], dislike:[], ban:[]};
    Object.keys(v).forEach(function(p){ if(by[v[p]] && App.playerExists(p)) by[v[p]].push(p); });
    var rows = KEYS.filter(function(k){ return by[k].length; }).map(function(k){
      return '<div>' + VT[k].i + ' ' + by[k].sort().map(esc).join(', ') + '</div>';
    });
    return '<div class="vwho">' + (rows.join('') || '<span class="mut">Noch keine Bewertungen.</span>') + '</div>';
  }
  App.voteBlock = function(id){
    var me = App.me(), m = mine(id), own = ownDeck(id), c = App.voteCounts(id);
    return '<div class="mut" style="font-size:13px">' + (me
      ? 'Du stimmst ab als <b>' + esc(me) + '</b> · <button type="button" class="lnk" data-vme="1" style="padding:0">ändern</button>'
      : '<button type="button" class="lnk" data-vme="1" style="padding:0">Wer bist du? Namen wählen</button>') + '</div>' +
      '<div class="vbtns">' + KEYS.map(function(k){
        return '<button type="button" class="vbtn ' + k + (m === k ? ' on' : '') + '" data-vote="' + k + '" data-vd="' + esc(id) + '"' +
          (own ? ' disabled' : '') + '><span>' + VT[k].i + '</span>' + VT[k].l + '<small>' + c[k] + '</small></button>';
      }).join('') + '</div>' + (own ? '<div class="hint">Eigene Decks kannst du nicht bewerten.</div>' : '') + who(id);
  };
  /* Ohne gewählten Namen: Karte mit allen Spielern zum direkten Antippen. Mit Namen: nichts (Name steht oben rechts im Titel). */
  App.voteBanner = function(){
    if(App.me()) return '';
    var names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    return '<div class="card vbanner"><div class="vbt"><b>Wer bist du?</b><span>Wähle deinen Namen, dann kannst du Decks mit ' +
      App.ic('up') + ' ' + App.ic('down') + ' ' + App.ic('nein') + ' bewerten. Das Gerät merkt ihn sich.</span></div>' +
      '<div class="vwho2">' + names.map(function(n){
        return '<button type="button" class="vme" data-vpick="' + esc(n) + '" style="--pc:' + App.pcolor(n) + '">' +
          App.avatar(n) + '<span>' + esc(n) + '</span></button>';
      }).join('') + '</div></div>';
  };
  /* Titelzeile im Tab Decks: eigener Name rechts, Antippen = Namen ändern */
  function titleChip(id, pt){
    if(id !== 'decks' || !pt) return;
    var old = pt.querySelector('.vmechip'); if(old) old.remove();
    var me = App.me(); if(!me) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'vmechip'; b.setAttribute('data-vme', '1'); b.title = 'Namen ändern';
    b.style.setProperty('--pc', App.pcolor(me));
    b.innerHTML = App.avatar(me) + '<span>' + esc(me) + '</span>';
    pt.appendChild(b);
  }
  App.on('title', titleChip);
  App.on('votes', function(){ if(App.cur === 'decks') titleChip('decks', document.getElementById('pt')); });
  App.on('data', function(){ if(App.cur === 'decks') titleChip('decks', document.getElementById('pt')); });

   
  App.openVote = function(id){
    var d = App.deck(id); if(!d) return;
    VOPEN = id;
    App.sheet.open('<h2 style="margin-bottom:2px">' + esc(d.Name) + '</h2><div class="mut" style="font-size:13px;margin-bottom:10px">von ' +
      esc(d.Owner) + '</div>' + App.voteBlock(id), {key:'vote', onClose:function(){ VOPEN = null; }});
  };
  App.pickMe = function(cb){
    PICK = cb || null;
    var names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    App.sheet.open('<h2>Wer bist du?</h2><div class="hint">Deine Auswahl wird auf diesem Gerät gemerkt.</div>' + names.map(function(n){
      return '<button type="button" class="opt' + (n === ME ? ' sel' : '') + '" data-vpick="' + esc(n) + '"><span class="ot">' + esc(n) + '</span></button>';
    }).join(''), {key:'me'});
  };

  function refresh(){
    App.refreshTab('decks');
    if(VOPEN && App.sheet.key() === 'vote') App.openVote(VOPEN);
    App.emit('votes');
  }

   
  function vote(id, k){
    var me = App.me(); if(!me) return;
    var nv = mine(id) === k ? '' : k;
    App.D.votes = (App.D.votes || []).filter(function(x){ return !(x.d === id && x.p === me); });
    if(nv) App.D.votes.push({d:id, p:me, v:nv});
    rebuild(); refresh();
    App.pending++; App.sync('Speichere …');
    App.call('setVote', [id, me, nv]).then(function(list){
      App.pending--; App.sync();
      if(Array.isArray(list)){ App.D.votes = list; rebuild(); refresh(); }
    }, function(e){
      App.pending--; App.sync();
      App.toast('Bewertung fehlgeschlagen: ' + App.err(e), true);
      App.reload();
    });
  }

  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    var t = e.target.closest('[data-vote],[data-vopen],[data-vme],[data-vpick]');
    if(!t || t.disabled) return;
    var inSheet = !!t.closest('#sheetbox');
    if(t.hasAttribute('data-vopen')) return App.openVote(t.getAttribute('data-vopen'));
    if(t.hasAttribute('data-vote')){
      var id = t.getAttribute('data-vd'), k = t.getAttribute('data-vote');
      if(App.me()) return vote(id, k);
      return App.pickMe(function(){ if(inSheet) App.openVote(id); if(!ownDeck(id)) vote(id, k); });
    }
    if(t.hasAttribute('data-vme')){
      var back = VOPEN;
      return App.pickMe(function(){ if(inSheet && back) App.openVote(back); else refresh(); });
    }
    if(t.hasAttribute('data-vpick')){
      App.setMe(t.getAttribute('data-vpick'));
      App.sheet.close();
      var cb = PICK; PICK = null;
      if(cb) cb(); else refresh();
    }
  });
})();
