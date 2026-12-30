(function(){
  /* Profilbilder: App.D.avatars[Name] = "art:Commander" | "gen:farben-motiv" | "data:image/jpeg;base64,..." */
  var MANA = {w:['#fff6d8', '#e9d59a'], u:['#7cc4f5', '#1f6fb5'], b:['#7a6a80', '#1d1720'], r:['#ff8a65', '#c62828'], g:['#7fd18b', '#1b6e3a'], c:['#d0d0d6', '#7d7d86']};
  var MOTIF = ['🐉', '🧙', '⚔️', '🛡️', '👑', '🦉', '🐺', '💀', '🔥', '🌳', '💧', '☀️', '⚡', '🌙', '🗡️', '🧪', '🕷️', '🦁'];
  /* Motive, die zu den Farben passen (Index in MOTIF) */
  var FIT = {w:[11, 3, 17, 4], u:[10, 5, 1, 12], b:[7, 16, 13, 14], r:[8, 0, 12, 2], g:[9, 6, 17, 0], c:[2, 3, 1, 15]};

  function gen(id){
    var m = String(id).match(/^([wubrgc]{1,5})-(\d{1,2})$/); if(!m) return '';
    var cols = m[1].split(''), mo = MOTIF[+m[2] % MOTIF.length], stops = '';
    cols.forEach(function(c, i){
      var p = cols.length === 1 ? [0, 100] : [i / (cols.length - 1) * 100];
      p.forEach(function(o, k){ stops += '<stop offset="' + o + '%" stop-color="' + (cols.length === 1 ? MANA[c][k] : MANA[c][1]) + '"/>'; });
    });
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' + stops +
      '</linearGradient><radialGradient id="s" cx=".5" cy=".38" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="100" height="100" fill="url(#g)"/><rect width="100" height="100" fill="url(#s)"/>' +
      '<circle cx="50" cy="50" r="40" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2.5"/>' +
      '<text x="50" y="52" font-size="44" text-anchor="middle" dominant-baseline="middle">' + mo + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function src(v){
    v = String(v || '');
    if(v.indexOf('art:') === 0) return App.artUrl(v.slice(4));
    if(v.indexOf('gen:') === 0) return gen(v.slice(4));
    if(v.indexOf('data:image/') === 0) return v;
    return '';
  }
  App.avatarSrc = function(n){ return src((App.D.avatars || {})[n]); };
  /* Rundes Bild; ohne Bild der Anfangsbuchstabe auf der Spielerfarbe */
  App.avatar = function(n, cls){
    var s = App.avatarSrc(n), fr = App.frameOf ? App.frameOf(n) : '';
    /* Mit Rahmen (AppPacks.css): gross bewegt, in Listen als stehendes Bild */
    if(fr) return '<span class="pfav fx' + (cls ? ' ' + cls : '') + '"><span class="pfin" style="background:' + App.pcolor(n) + '">' +
      (s ? '<img alt="" loading="lazy" src="' + esc(s) + '" onerror="this.remove()">' : '') + '<i>' + esc(String(n).charAt(0)) + '</i></span>' +
      (cls === 'lg' ? App.frameSvg(fr) : '<img class="pffr" alt="" src="' + App.frameSrc(fr) + '">') + '</span>';
    return '<span class="pfav' + (cls ? ' ' + cls : '') + '" style="background:' + App.pcolor(n) + '">' +
      (s ? '<img alt="" loading="lazy" src="' + esc(s) + '" onerror="this.remove()">' : '') + '<i>' + esc(String(n).charAt(0)) + '</i></span>';
  };

  /* ---------- Auswahl ---------- */
  var WHO = '';
  function decksOf(n){
    var own = App.D.decks.filter(function(d){ return d.Owner === n; }), seen = {};
    (App.S ? App.D.participants : []).forEach(function(p){
      if(p.Player === n){ var d = App.deck(p.DeckID); if(d && d.Owner !== n && own.indexOf(d) < 0) own.push(d); }
    });
    return own.filter(function(d){ var k = d.Commander; if(!k || seen[k]) return false; seen[k] = 1; return true; });
  }
  function opt(v, label){
    var cur = (App.D.avatars || {})[WHO] === v;
    return '<button type="button" class="avopt' + (cur ? ' on' : '') + '" data-av="' + esc(v) + '" title="' + esc(label || '') + '">' +
      '<img alt="" loading="lazy" src="' + esc(src(v)) + '" onerror="this.parentNode.style.display=\'none\'">' +
      (label ? '<small>' + esc(label) + '</small>' : '') + '</button>';
  }
  App.avatarPick = function(n){
    if(!App.playerExists(n)) return;
    WHO = n;
    var decks = decksOf(n), combos = [];
    App.D.decks.filter(function(d){ return d.Owner === n; }).forEach(function(d){
      var k = (App.colorKey(d.Colors) || 'C').toLowerCase();
      if(combos.indexOf(k) < 0) combos.push(k);
    });
    if(!combos.length) combos = ['w', 'u', 'b', 'r', 'g'];
    var gens = [];
    combos.slice(0, 5).forEach(function(k){
      var first = k.charAt(0) === 'c' ? 'c' : k.charAt(0), mix = k.length > 1 ? FIT[k.charAt(1)] || [] : [];
      FIT[first].concat(mix).filter(function(x, i, a){ return a.indexOf(x) === i; }).slice(0, 4).forEach(function(mi){ gens.push(k + '-' + mi); });
    });
    var has = !!(App.D.avatars || {})[n];
    App.sheet.open('<h2>Bild für ' + esc(n) + '</h2>' +
      '<div class="avcur">' + App.avatar(n, 'lg') + '<div class="hint" style="margin:0">Das Bild sehen alle in der Rangliste und im Profil.</div></div>' +
      '<label class="btn sec avup">' + App.ic('camera','cur') + ' Eigenes Foto wählen<input type="file" accept="image/*" id="avfile" hidden></label>' +
      (decks.length ? '<div class="pfsec">' + App.ic('cards') + ' Commander aus den Decks</div><div class="avgrid">' + decks.map(function(d){
        return opt('art:' + String(d.Commander).split(' & ')[0].trim(), d.Name);
      }).join('') + '</div>' : '') +
      '<div class="pfsec">' + App.ic('sparkles') + ' Vorlagen in den Deckfarben</div><div class="avgrid sm">' + gens.map(function(g){ return opt('gen:' + g); }).join('') + '</div>' +
      (App.packs && n === App.me() ? '<button type="button" class="pflink" data-pk="show" style="margin-top:14px">' + App.ic('sparkles', 'cur') + '<span>Rahmen wählen</span><b>' + App.wallet(n).num + ' von ' + App.FRAMES.length + '</b></button>' : '') +
      (has ? '<button type="button" class="opt" data-av="" style="margin-top:14px;color:var(--bad)">' + App.ic('trash','cur') + ' Bild entfernen (Buchstabe anzeigen)</button>' : ''),
      {key:'avpick'});
  };

  function save(v){
    var n = WHO;
    App.busy(true, 'Speichere Bild …');
    App.call('setAvatar', [n, v], 30000).then(function(){
      App.busy(false);
      App.toast(v ? 'Bild gespeichert ✓' : 'Bild entfernt');
      App.invalidate();
      App.profile(n);
    }, function(e){ App.busy(false); App.toast(App.err(e), true); });
  }
  /* Foto quadratisch zuschneiden und klein rechnen (max. ~60 kB, passt in die Datenbank) */
  function shrink(file){
    return new Promise(function(ok, bad){
      if(!/^image\//.test(file.type)) return bad(new Error('Bitte ein Bild wählen.'));
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function(){
        var S = 192, c = document.createElement('canvas'), x = c.getContext('2d'), w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h);
        c.width = S; c.height = S;
        x.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, S, S);
        URL.revokeObjectURL(url);
        var q = .85, out = c.toDataURL('image/jpeg', q);
        while(out.length > 58000 && q > .3){ q -= .15; out = c.toDataURL('image/jpeg', q); }
        if(out.length > 58000) return bad(new Error('Das Bild ist zu gross.'));
        ok(out);
      };
      img.onerror = function(){ URL.revokeObjectURL(url); bad(new Error('Das Bild konnte nicht gelesen werden.')); };
      img.src = url;
    });
  }
  document.addEventListener('change', function(e){
    if(!e.target || e.target.id !== 'avfile' || !e.target.files || !e.target.files[0]) return;
    shrink(e.target.files[0]).then(save, function(er){ App.toast(App.err(er), true); });
  });
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#sheetbox [data-av]');
    if(b) save(b.getAttribute('data-av'));
    var p = e.target.closest && e.target.closest('[data-avpick]');
    if(p) App.avatarPick(p.getAttribute('data-avpick'));
  });
})();
