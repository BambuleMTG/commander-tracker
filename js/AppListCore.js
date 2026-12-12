(function(){
  var u = App.u, C = App.C;
  C.BNAME = C.BNAME || {1:'Exhibition', 2:'Core', 3:'Upgraded', 4:'Optimized', 5:'cEDH'};
   
  C.B_GC_MAX3 = 3; C.B_EARLY_MV = 6; C.B_TUTORS = 6; C.B_EXTRA_CHAIN = 3;
  var MLD = ['armageddon','ravages of war','catastrophe','jokulhaups','obliterate','decree of annihilation','devastation',
    'ruination','sunder','boom // bust','wildfire','impending disaster','cataclysm','global ruin','epicenter','winter orb',
    'static orb','stasis','back to basics','blood moon','magus of the moon','hokori, dust drinker','rising waters'];
  var BASICS = ['plains','island','swamp','mountain','forest','wastes'];

  var L = App.L = {cache:{}};
  L.G_ORDER = ['Commander','Creature','Planeswalker','Battle','Instant','Sorcery','Artifact','Enchantment','Land','Other','Unknown','Side','Maybe'];
  L.G_LABEL = {Commander:'Commander', Creature:'Creatures', Planeswalker:'Planeswalkers', Battle:'Battles', Instant:'Instants',
    Sorcery:'Sorceries', Artifact:'Artifacts', Enchantment:'Enchantments', Land:'Lands', Other:'Weitere',
    Unknown:'Nicht erkannt', Side:'Sideboard', Maybe:'Maybeboard'};

   
  function headerSec(line){
    var h = String(line).replace(/^\/\/\s*/, '').replace(/^#+\s*/, '').replace(/[:：]\s*$/, '')
      .replace(/\s*\(\d+\)\s*$/, '').trim().toLowerCase();
    if(!h) return null;
    if(/^(commanders?|cmdr|command zone)$/.test(h)) return 'commander';
    if(/^(sideboard|side ?board|side|sb|companions?)$/.test(h)) return 'side';
    if(/^(maybe|maybeboard|maybe ?board|considering|wishlist)$/.test(h)) return 'maybe';
    if(/^(tokens?|attractions?|stickers?|planes|schemes)$/.test(h)) return 'skip';
    if(/^(deck|main|mainboard|main ?deck|library|99|the 99)$/.test(h)) return 'main';
    if(/^(creatures?|instants?|sorcer(y|ies)|artifacts?|enchantments?|planeswalkers?|lands?|battles?|others?|spells?|ramp|removal|draw|card draw|interaction|win ?cons?|utility)$/.test(h)) return 'main';
    return null;
  }
  function parseLine(line){
    var l = ' ' + line + ' ', tag = '', set = '', cn = '';
    if(/^\s*SB:\s*/i.test(l)){ tag = 'side'; l = l.replace(/^\s*SB:\s*/i, ' '); }
    l = l.replace(/\s\^[^^]*\^(?=\s)/g, ' ');
    l = l.replace(/\s#.*$/, function(m){ if(/commander|cmdr/i.test(m)) tag = 'commander'; return ' '; });
    l = l.replace(/\s\*([A-Za-z]+)\*(?=\s)/g, function(m, t){ if(/^(cmdr|commander)$/i.test(t)) tag = 'commander'; return ' '; });
    l = l.replace(/\s\[([^\]]*)\](?=\s)/g, function(m, t){
      if(/commander|cmdr/i.test(t)){ tag = 'commander'; return ' '; }
      if(/side/i.test(t)){ tag = tag || 'side'; return ' '; }
      if(/maybe|consider/i.test(t)){ tag = tag || 'maybe'; return ' '; }
      if(/^[A-Z0-9]{2,6}$/.test(t) && !/\([A-Za-z0-9]{2,6}\)/.test(l)) return ' (' + t + ') ';
      return ' ';
    });
    l = l.replace(/\s+/g, ' ').trim();
    var q = 1, m = l.match(/^(\d+)\s*[xX]?\s+(.+)$/);
    if(m){ q = parseInt(m[1], 10); l = m[2]; }
    else if(/^\d/.test(l)) return null;
    var sm = l.match(/^(.+?)\s+\(([A-Za-z0-9]{2,6})\)(?:\s+([0-9A-Za-z★\-]+))?$/);
    if(sm){ l = sm[1]; if(sm[3]){ set = sm[2].toLowerCase(); cn = sm[3]; } }
    l = l.replace(/\s+-\s*$/, '').trim();
    if(!l || !/[A-Za-z]/.test(l) || q < 1 || q > 250) return null;
    return {q:q, name:l, set:set, cn:cn, tag:tag};
  }
  L.parse = function(text){
    var entries = [], bad = [], sec = 'main', cmdN = 0, blk = 0, inBlk = false, hasHeader = false;
    String(text || '').replace(/^\uFEFF/, '').split(/\r?\n/).forEach(function(raw){
      var line = raw.replace(/\t/g, ' ').trim();
      if(!line){
        if(sec === 'commander' && cmdN > 0) sec = 'main';
        if(inBlk){ blk++; inBlk = false; }
        return;
      }
      if(line.indexOf('//') === 0){
        var hs = headerSec(line);
        if(!hs){
          var h = line.replace(/^\/\/\s*/, '').toLowerCase();
          hs = /commander/.test(h) ? 'commander' : /side/.test(h) ? 'side' : /maybe/.test(h) ? 'maybe' : 'main';
        }
        sec = hs; hasHeader = true; return;
      }
      if(!/^\d/.test(line) && !/^SB:/i.test(line)){
        var hs2 = headerSec(line);
        if(hs2){ sec = hs2; hasHeader = true; return; }
        if(/\(\d+\)\s*$/.test(line)){ sec = 'main'; hasHeader = true; return; }
        if(line.charAt(0) === '#' || /^about$/i.test(line) || /^name\s/i.test(line)) return;
      }
      var c = parseLine(line);
      if(!c){ bad.push(line); return; }
      if(sec === 'skip') return;
      var s = c.tag || sec;
      if(c.tag) hasHeader = true;
      if(s === 'commander'){ if(cmdN >= 2) s = 'main'; else cmdN++; }
      entries.push({q:c.q, name:c.name, set:c.set, cn:c.cn, sec:s, blk:blk});
      inBlk = true;
    });
    return {entries:entries, bad:bad, hasHeader:hasHeader};
  };
   
  L.normText = function(entries, cards){
    var g = {commander:[], main:[], side:[], maybe:[]};
    entries.forEach(function(e, i){
      var s = (cards && cards[i] && cards[i].sec) || e.sec;
      (g[s] || g.main).push(e.q + ' ' + e.name + (e.set && e.cn ? ' (' + e.set.toUpperCase() + ') ' + e.cn : ''));
    });
    var out = [];
    if(g.commander.length) out.push('// COMMANDER\n' + g.commander.join('\n'));
    out.push('// DECK\n' + g.main.join('\n'));
    if(g.side.length) out.push('// SIDEBOARD\n' + g.side.join('\n'));
    if(g.maybe.length) out.push('// MAYBEBOARD\n' + g.maybe.join('\n'));
    return out.join('\n\n');
  };

   
  var SERVER = false;    
  function post(ids){
    function viaB(a){
      return fetch('https://api.scryfall.com/cards/collection', {
        method:'POST', headers:{'Content-Type':'application/json', 'Accept':'application/json'},
        body:JSON.stringify({identifiers:ids})
      }).then(function(r){
        if((r.status === 429 || r.status >= 500) && a < 2) return u.sleep(800 * (a + 1)).then(function(){ return viaB(a + 1); });
        if(!r.ok) throw new Error('Scryfall antwortet mit Status ' + r.status);
        return r.json();
      });
    }
    if(SERVER) return App.call('sfCollectionServer', [ids], 60000);
    return viaB(0).catch(function(){ SERVER = true; return App.call('sfCollectionServer', [ids], 60000); });
  }
  function batch(ids){
    var out = {data:[]}, i = 0;
    function next(){
      if(i >= ids.length) return Promise.resolve(out);
      var part = ids.slice(i, i + 75); i += 75;
      return post(part).then(function(j){ out.data = out.data.concat((j && j.data) || []); return u.sleep(120).then(next); });
    }
    return next();
  }
  function compact(c){
    var f = (c.card_faces && c.card_faces.length) ? c.card_faces : null;
    var im = c.image_uris || (f && f[0] && f[0].image_uris) || {};
    var im2 = (!c.image_uris && f && f[1] && f[1].image_uris) || {};
    var o = c.oracle_text || (f ? f.map(function(x){ return x.oracle_text || ''; }).join('\n') : '');
    return {n:c.name, t:c.type_line || '', cmc:c.cmc || 0, mc:c.mana_cost || (f && f[0] && f[0].mana_cost) || '',
      ci:c.color_identity || [], co:c.colors || (f && f[0] && f[0].colors) || [],
      o:o, gc:(typeof c.game_changer === 'boolean') ? c.game_changer : null,
      s:im.small || '', l:im.normal || im.large || im.small || '', s2:im2.small || '', l2:im2.normal || im2.small || ''};
  }
  function front(n){ return String(n).split(' // ')[0].trim(); }
  L.resolve = function(entries){
    function keyOf(e){ return e.set ? e.set + '|' + e.cn : 'n|' + e.name.toLowerCase(); }
    var seen = {}, ids = [], byKey = {}, byName = {};
    entries.forEach(function(e){
      var k = keyOf(e); if(seen[k]) return; seen[k] = true;
      ids.push(e.set ? {set:e.set, collector_number:e.cn} : {name:e.name});
    });
    function absorb(res){
      (res.data || []).forEach(function(c){
        var cc = compact(c);
        byKey[String(c.set || '').toLowerCase() + '|' + c.collector_number] = cc;
        byName[c.name.toLowerCase()] = cc;
        byName[front(c.name).toLowerCase()] = cc;
      });
    }
    function find(e){ return byKey[keyOf(e)] || byName[e.name.toLowerCase()] || byName[front(e.name).toLowerCase()]; }
    function missing(){
      var out = [], s = {};
      entries.forEach(function(e){
        if(find(e)) return;
        var f = front(e.name), k = f.toLowerCase();
        if(!s[k]){ s[k] = true; out.push(f); }
      });
      return out;
    }
    return batch(ids).then(absorb).then(function(){
      var retry = missing().map(function(n){ return {name:n}; });
      return retry.length ? batch(retry).then(absorb) : null;
    }).then(function(){
      if(SERVER) return null;    
      var chain = Promise.resolve();
      missing().slice(0, 15).forEach(function(n){
        chain = chain.then(function(){
          return fetch('https://api.scryfall.com/cards/named?fuzzy=' + encodeURIComponent(n))
            .then(function(r){ return r.ok ? r.json() : null; })
            .then(function(c){ if(c && c.object === 'card'){ absorb({data:[c]}); byName[n.toLowerCase()] = compact(c); } })
            .catch(function(){}).then(function(){ return u.sleep(110); });
        });
      });
      return chain;
    }).then(function(){
      return entries.map(function(e){
        var c = find(e);
        if(c) return Object.assign({q:e.q, sec:e.sec}, c);
        return {q:e.q, sec:e.sec, n:e.name, miss:true, t:'', cmc:0, mc:'', ci:[], co:[], o:'', gc:null, s:'', l:'', s2:'', l2:''};
      });
    });
  };

   
  L.isLand = function(c){ return /Land/.test(String(c.t || '').split(' // ')[0]); };
  L.group = function(c){
    if(c.sec === 'commander') return 'Commander';
    if(c.sec === 'side') return 'Side';
    if(c.sec === 'maybe') return 'Maybe';
    if(c.miss) return 'Unknown';
    var t = String(c.t || '').split(' // ')[0];
    if(/Land/.test(t)) return 'Land';
    if(/Creature/.test(t)) return 'Creature';
    if(/Planeswalker/.test(t)) return 'Planeswalker';
    if(/Battle/.test(t)) return 'Battle';
    if(/Instant/.test(t)) return 'Instant';
    if(/Sorcery/.test(t)) return 'Sorcery';
    if(/Artifact/.test(t)) return 'Artifact';
    if(/Enchantment/.test(t)) return 'Enchantment';
    return 'Other';
  };
  L.cmdNames = function(cards){
    return cards.filter(function(c){ return c.sec === 'commander' && !c.miss; }).map(function(c){ return front(c.n); }).join(' & ');
  };
   
  L.colors = function(cards){
    var src = cards.filter(function(c){ return c.sec === 'commander' && !c.miss; }), fromCmd = src.length > 0;
    if(!fromCmd) src = cards.filter(function(c){ return c.sec === 'main' && !c.miss; });
    var set = {};
    src.forEach(function(c){ c.ci.forEach(function(x){ set[x] = true; }); });
    return {colors:C.COLORS.filter(function(x){ return set[x]; }).join(''), fromCmd:fromCmd};
  };
  L.cmdCandidate = function(c){
    if(!c || c.miss || (c.sec !== 'main' && c.sec !== 'commander')) return false;
    var t = String(c.t || ''), o = String(c.o || '');
    return (/Legendary/.test(t) && /(Creature|Planeswalker)/.test(t)) || /can be your commander/i.test(o) || /Background/.test(t);
  };
  L.applyCmd = function(cards, names){
    var used = {};
    return cards.map(function(c){
      var x = Object.assign({}, c);
      if(names.indexOf(c.n) >= 0 && !used[c.n]){ x.sec = 'commander'; used[c.n] = true; }
      else if(c.sec === 'commander') x.sec = 'main';
      return x;
    });
  };
   
  L.guessCmd = function(parsed, cards){
    if(parsed.hasHeader || cards.some(function(c){ return c.sec === 'commander'; })) return null;
    var e = parsed.entries, maxB = 0;
    e.forEach(function(x){ if(x.blk > maxB) maxB = x.blk; });
    if(!e.length || !maxB) return null;
    function block(b){ var r = []; e.forEach(function(x, i){ if(x.blk === b) r.push(i); }); return r; }
    var tries = [block(maxB), block(e[0].blk)];
    for(var k = 0; k < tries.length; k++){
      var ix = tries[k];
      if(ix.length >= 1 && ix.length <= 2 && ix.every(function(i){ return L.cmdCandidate(cards[i]); }))
        return ix.map(function(i){ return cards[i].n; });
    }
    return null;
  };

   
  var GC = null, GCP = null;
  L.gcReady = function(){
    if(GCP) return GCP;
    GCP = new Promise(function(resolve){
      var names = {};
      function add(list){ list.forEach(function(n){ names[String(n).toLowerCase()] = true; names[front(n).toLowerCase()] = true; }); }
      function viaServer(){
        App.call('sfGameChangersServer', [], 60000).then(function(l){ add(l || []); done(); }, done);
      }
      function done(){ GC = Object.keys(names).length ? names : null; resolve(); }
      function page(url){
        fetch(url).then(function(r){ if(!r.ok) throw new Error(); return r.json(); }).then(function(j){
          add((j.data || []).map(function(c){ return c.name; }));
          if(j.has_more && j.next_page) setTimeout(function(){ page(j.next_page); }, 120); else done();
        }).catch(viaServer);
      }
      page('https://api.scryfall.com/cards/search?q=is%3Agamechanger&unique=cards');
    });
    return GCP;
  };
  L.isGC = function(c){ return c.gc === true || !!(GC && GC[String(c.n).toLowerCase()]); };
  L.isMLD = function(c){
    return MLD.indexOf(String(c.n).toLowerCase()) >= 0 ||
      /destroy all (nonbasic )?lands|each player sacrifices[^.]*lands|sacrifices? all lands|untap more than one land|skip their untap step|nonbasic lands are |lands don't untap|lands your opponents control don't untap/i.test(c.o || '');
  };
  L.isFast = function(c){ return !L.isLand(c) && c.cmc <= 1 && /\badd (\{|one mana|two mana|three mana|x mana)/i.test(c.o || ''); };
  L.isTutor = function(o){
    var re = /search your library for ([^.]*)/ig, m, any = false;
    while((m = re.exec(o)) !== null){ if(!/\bland|\bplains\b|\bisland\b|\bswamp\b|\bmountain\b|\bforest\b/i.test(m[1])) any = true; }
    return any;
  };
  function uniq(a){ var o = []; a.forEach(function(x){ if(o.indexOf(x) < 0) o.push(x); }); return o; }
  L.short = function(a){ return a.slice(0, 6).join(', ') + (a.length > 6 ? ' …' : ''); };

   
  L.analyze = function(cards, combos){
    var main = cards.filter(function(c){ return (c.sec === 'main' || c.sec === 'commander') && !c.miss; });
    var byName = {};
    main.forEach(function(c){ byName[c.n.toLowerCase()] = c; byName[front(c.n).toLowerCase()] = c; });
    var gcKnown = !!GC || main.some(function(c){ return c.gc !== null && c.gc !== undefined; });
    var gc = [], extra = [], mld = [], tut = [], fast = [];
    main.forEach(function(c){
      var o = c.o || '';
      if(L.isGC(c)) gc.push(c.n);
      if(/extra turn/i.test(o)) extra.push(c.n);
      if(L.isMLD(c)) mld.push(c.n);
      if(!L.isLand(c) && c.sec === 'main' && L.isTutor(o)) tut.push(c.n);
      if(L.isFast(c)) fast.push(c.n);
    });
    gc = uniq(gc); extra = uniq(extra); mld = uniq(mld); tut = uniq(tut); fast = uniq(fast);

    var early = [], late = [], other = [], checked = Array.isArray(combos);
    (combos || []).forEach(function(cb){
      var label = cb.cards.join(' + ');
      var decisive = (cb.feats || []).some(function(f){ return /infinite|win the game|lose the game|loses the game/i.test(f); });
      if(cb.cards.length === 2 && decisive){
        var mv = 0, cmdPart = false;
        cb.cards.forEach(function(n){ var c = byName[String(n).toLowerCase()]; if(c){ mv += c.cmc; if(c.sec === 'commander') cmdPart = true; } });
        (mv <= C.B_EARLY_MV || cmdPart ? early : late).push(label + ' (MW ' + mv + ')');
      } else other.push(label);
    });
    early = uniq(early); late = uniq(late); other = uniq(other);

    var b = 2, why = [];
    function up(n, t){ if(n > b) b = n; why.push(t); }
    if(gc.length > C.B_GC_MAX3) up(4, gc.length + ' Game Changers (mehr als ' + C.B_GC_MAX3 + '): ' + L.short(gc));
    else if(gc.length) up(3, gc.length + ' Game Changer: ' + L.short(gc));
    if(early.length) up(4, 'Frühe Zwei-Karten-Combo: ' + L.short(early));
    if(late.length) up(3, 'Zwei-Karten-Combo für das spätere Spiel: ' + L.short(late));
    if(mld.length) up(4, 'Landzerstörung oder Landsperre: ' + L.short(mld));
    if(extra.length >= C.B_EXTRA_CHAIN) up(4, extra.length + ' Extrazug-Karten, Verkettung wahrscheinlich: ' + L.short(extra));
    if(tut.length >= C.B_TUTORS) up(3, tut.length + ' Tutor-Effekte: ' + L.short(tut));
    if(!why.length) why.push('Keine Game Changers, keine Zwei-Karten-Combos, keine Landzerstörung und keine verketteten Extrazüge');

    var checks = [
      {k:'Game Changers', v:gcKnown ? gc.length : null, list:gc, lim:'B1–2: keine · B3: höchstens ' + C.B_GC_MAX3 + ' · B4–5: beliebig', lvl:gc.length > C.B_GC_MAX3 ? 4 : gc.length ? 3 : 2},
      {k:'Zwei-Karten-Combos, früh', v:checked ? early.length : null, list:early, lim:'B1–3: keine · ab B4 erlaubt', lvl:early.length ? 4 : 2},
      {k:'Zwei-Karten-Combos, spät', v:checked ? late.length : null, list:late, lim:'B1–2: keine · ab B3 erlaubt', lvl:late.length ? 3 : 2},
      {k:'Landzerstörung / Landsperre', v:mld.length, list:mld, lim:'B1–3: keine · ab B4 erlaubt', lvl:mld.length ? 4 : 2},
      {k:'Extrazüge', v:extra.length, list:extra, lim:'Bis B3 nur wenige und nicht verkettet', lvl:extra.length >= C.B_EXTRA_CHAIN ? 4 : 2, warn:extra.length > 0},
      {k:'Tutoren', v:tut.length, list:tut, lim:'B1–2: selten (Richtwert der App: unter ' + C.B_TUTORS + ')', lvl:tut.length >= C.B_TUTORS ? 3 : 2, warn:tut.length >= 3},
      {k:'Weitere Combos (3+ Karten)', v:checked ? other.length : null, list:other, lim:'Keine feste Grenze, nur Hinweis', lvl:2, warn:other.length > 0},
      {k:'Schnelles Mana (MW ≤ 1)', v:fast.length, list:fast, lim:'Keine Bracket-Regel, Hinweis auf Tempo', lvl:2, warn:fast.length >= 4}
    ];

    var cnt = {}, nl = 0, sum = 0;
    cards.forEach(function(c){
      if(c.sec !== 'main' || c.miss) return;
      var g = L.group(c);
      cnt[g] = (cnt[g] || 0) + c.q;
      if(g !== 'Land'){ nl += c.q; sum += c.cmc * c.q; }
    });
    var avg = nl ? sum / nl : 0;
    var counts = 'Kreaturen ' + (cnt.Creature || 0) + ', Instants ' + (cnt.Instant || 0) + ', Sorceries ' + (cnt.Sorcery || 0) +
      ', Artefakte ' + (cnt.Artifact || 0) + ', Verzauberungen ' + (cnt.Enchantment || 0) + ', Planeswalker ' + (cnt.Planeswalker || 0) +
      ', Länder ' + (cnt.Land || 0) + ', Ø Manawert ' + avg.toFixed(1);

    var notes = [];
    if(!gcKnown) notes.push('Die Game-Changer-Liste konnte nicht geladen werden, diese Karten wurden nicht gezählt.');
    if(b === 2 && checked && !gc.length && !mld.length && !extra.length && tut.length <= 2)
      notes.push('Könnte auch Bracket 1 sein, wenn das Deck bewusst thematisch oder schwach gebaut ist. Das kann die App nicht erkennen.');
    if(b === 4 && (gc.length >= 6 || early.length >= 2) && fast.length >= 5 && avg <= 2.6)
      notes.push('Mehrere cEDH-Merkmale (viele Game Changers oder frühe Combos, viel schnelles Mana, niedrige Kurve). Prüft, ob Bracket 5 passt.');
    notes.push('Als „früh“ gilt eine Zwei-Karten-Combo mit zusammen höchstens ' + C.B_EARLY_MV + ' Manawert oder mit dem Commander als Teil. Das ist eine Annahme der App.');
    notes.push('Brackets hängen auch von der Absicht des Decks ab. Bei Bedarf eine eigene Einstufung setzen.');

    return {bracket:b, bname:C.BNAME[b], reasons:why, notes:notes, checks:checks, checked:checked, cnt:cnt, nl:nl, avg:avg, counts:counts};
  };

   
  L.ruleDesc = function(a, colorNm, cmd){
    var c = a.cnt, sp = (c.Instant || 0) + (c.Sorcery || 0);
    var s = (colorNm ? colorNm + '-Deck' : 'Farbloses Deck') + (cmd ? ' um ' + cmd : '') + '. ';
    s += 'Es enthält ' + a.nl + ' Nichtländer (' + (c.Creature || 0) + ' Kreaturen, ' + sp + ' Instants und Sorceries, ' +
      (c.Artifact || 0) + ' Artefakte, ' + (c.Enchantment || 0) + ' Verzauberungen) und ' + (c.Land || 0) +
      ' Länder bei einem durchschnittlichen Manawert von ' + a.avg.toFixed(1) + '. ';
    if((c.Creature || 0) >= 25) s += 'Der Schwerpunkt liegt auf Kreaturen. ';
    else if(sp >= 25) s += 'Der Schwerpunkt liegt auf Zaubern. ';
    return s + 'Einstufung: Bracket ' + a.bracket + ' (' + a.bname + ').';
  };
  L.meta = function(cards, ana, colors, cmd){
    var names = [], key = [], cmdText = [];
    cards.forEach(function(c){
      if(c.miss) return;
      if(c.sec === 'commander'){ cmdText.push(front(c.n) + ': ' + String(c.o || '').replace(/\s+/g, ' ')); return; }
      if(c.sec !== 'main') return;
      var g = L.group(c);
      if(L.isGC(c) || /extra turn/i.test(c.o || '') || L.isMLD(c) || (g !== 'Land' && L.isTutor(c.o || ''))){ if(key.indexOf(c.n) < 0) key.push(c.n); }
      if(g !== 'Land' && names.indexOf(c.n) < 0) names.push(c.n);
    });
    var cn = App.colorName(colors);
    return {bracket:ana.bracket, bname:ana.bname, commander:cmd, cmdText:cmdText.join(' | ').slice(0, 700), colorName:cn,
            reasons:ana.reasons, counts:ana.counts, key:key.slice(0, 20), names:names.slice(0, 100), fallback:L.ruleDesc(ana, cn, cmd)};
  };

   
  L.load = function(id){
    return App.call('getDecklist', [id], 30000).then(function(r){
      if(!r) return null;
      var c = L.cache[id];
      if(c && c.text === r.text) return {r:r, cards:c.cards};
      return L.resolve(L.parse(r.text).entries).then(function(cards){
        L.cache[id] = {text:r.text, cards:cards};
        return {r:r, cards:cards};
      });
    });
  };
  L.combos = function(cards){
    var cmd = [], main = [];
    cards.forEach(function(c){
      if(c.miss) return;
      if(c.sec === 'commander') cmd.push(c.n);
      else if(c.sec === 'main' && main.indexOf(c.n) < 0 && BASICS.indexOf(c.n.toLowerCase()) < 0 && !/Basic/.test(c.t || '')) main.push(c.n);
    });
    return App.call('findCombos', [cmd, main], 120000);
  };

  L.gcReady();
})();
