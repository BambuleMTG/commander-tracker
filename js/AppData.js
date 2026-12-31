/* Datenschicht: Firebase Realtime Database statt Google Sheet.
   Stellt dieselben Funktionen bereit wie früher der Apps-Script-Server (Aufruf über App.call),
   wandelt die Daten in die Formen um, die die Oberfläche erwartet, und kümmert sich um den Google-Login. */
(function(){
  var CFG = {
    apiKey: "AIzaSyDFiljcYFHlpVux6E4tl9Ckvjd25Fi7uO0",
    authDomain: "commander-tracker-368d9.firebaseapp.com",
    databaseURL: "https://commander-tracker-368d9-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "commander-tracker-368d9",
    storageBucket: "commander-tracker-368d9.firebasestorage.app",
    messagingSenderId: "767787560337",
    appId: "1:767787560337:web:c4cc38a34f762543c07e30"
  };
  firebase.initializeApp(CFG);
  var db = firebase.database(), auth = firebase.auth();
  /* Nur lokal: ?emu=1 nutzt den Firebase-Emulator (firebase emulators:start) statt der echten Datenbank */
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]emu\b/.test(location.search)) db.useEmulator('127.0.0.1', 9000);
  App.fb = {db:db, auth:auth};

  var A = App.api;
  var ID_RE = /^[a-z0-9]{6,12}$/, VOTES = ['like', 'dislike', 'ban'], DMG = ['dmg', 'cmd', 'poi', 'kill', 'ctr', 'grl', 'rev', 'll'];
  var VOTE_ALLOW_OWN = false, LIST_MAX = 30000, NAME_BAD = /[.#$\[\]\/|]/;
  var START = ['players', 'decks', 'games', 'turns', 'damage', 'votes', 'listmeta', 'avatars', 'packs', 'frames', 'bonus', 'gifts', 'presents'], EXTRA = ['packs', 'frames', 'bonus', 'gifts', 'presents'];

  /* ---------- Hilfen ---------- */
  var AV_RE = /^(art:.{1,120}|gen:[a-z0-9-]{1,30}|data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]{20,})$/;
  function key(n){ return String(n).replace(/[.#$\[\]\/]/g, '_'); }
  function str(x){ return x === undefined || x === null ? '' : String(x); }
  function vals(o){ return !o ? [] : Array.isArray(o) ? o.filter(function(x){ return x != null; }) : Object.keys(o).map(function(k){ return o[k]; }); }
  function nice(e){
    var m = App.err(e);
    if(/permission[_ ]denied/i.test(m))
      return new Error(App.isAdmin ? 'Keine Berechtigung: Die Datenbank hat die Änderung abgelehnt.' : 'Keine Berechtigung. Dafür musst du als Admin angemeldet sein (Schloss oben rechts).');
    if(/network|offline|disconnected/i.test(m)) return new Error('Keine Verbindung zur Datenbank. Bitte Internet prüfen und nochmal versuchen.');
    return e instanceof Error ? e : new Error(m);
  }
  function get(p){
    return db.ref(p).get().then(function(s){ return s.val(); }, function(e){
      if(/permission[_ ]denied/i.test(App.err(e)))
        throw new Error('Lesen nicht erlaubt (' + p + '). Sind die Sicherheitsregeln aus database.rules.json in der Firebase-Konsole veröffentlicht?');
      throw nice(e);
    });
  }
  function write(up){ return db.ref().update(up).catch(function(e){ throw nice(e); }); }
  function getAll(names){
    return Promise.all(names.map(get)).then(function(r){ var o = {}; names.forEach(function(n, i){ o[n] = r[i] || {}; }); return o; });
  }
  function needAdmin(){ if(!App.isAdmin) throw new Error('Nur für Admin. Bitte oben rechts beim Schloss anmelden.'); }
  function cleanName(n){ return String(n || '').trim().replace(/\s+/g, ' '); }
  function checkName(n){
    if(!n) throw new Error('Name fehlt');
    if(n.length > 40) throw new Error('Der Name ist zu lang (max. 40 Zeichen)');
    if(n.toLowerCase() === App.TEST.toLowerCase()) throw new Error('Dieser Name ist für den Testspieler reserviert');
    if(NAME_BAD.test(n)) throw new Error('Diese Zeichen sind im Namen nicht erlaubt: . # $ [ ] / |');
  }
  function playerList(P){
    return Object.keys(P).map(function(k){ return {k:k, Name:str(P[k] && P[k].Name) || k, Order:Number(P[k] && P[k].Order) || 0}; })
      .sort(function(a, b){ return (a.Order || 9999) - (b.Order || 9999); });
  }
  function colors(c){ return c == null ? null : String(c).toUpperCase().replace(/[^WUBRG]/g, ''); }

  /* ---------- Datenbank → Formen der Oberfläche ---------- */
  function presentsFront(o){
    return Object.keys(o || {}).map(function(id){ var x = o[id] || {}; return {id:id, t:Number(x.t) || 0, i:str(x.i), c:Number(x.c) || 0, m:str(x.m), o:Number(x.o) || 0}; }).sort(function(a, b){ return a.t - b.t; });
  }
  function toFront(R){
    var d = {players:[], decks:[], games:[], participants:[], votes:[], turns:[], damage:[], lists:{}, avatars:{}, packs:{}, frames:{}, bonus:{}, gifts:{}, presents:{}};
    d.players = playerList(R.players).map(function(p){ return {Name:p.Name}; });
    Object.keys(R.decks).forEach(function(id){
      var x = R.decks[id] || {};
      d.decks.push({DeckID:id, Owner:str(x.Owner), Name:str(x.Name), Commander:str(x.Commander), Colors:str(x.Colors)});
    });
    Object.keys(R.games).map(function(id){ return {id:id, g:R.games[id] || {}}; })
      .sort(function(a, b){ return (str(a.g.Date) + str(a.g.CreatedAt)).localeCompare(str(b.g.Date) + str(b.g.CreatedAt)); })
      .forEach(function(x){
        var g = x.g;
        d.games.push({GameID:x.id, Date:str(g.Date), Players:str(g.Players), Rounds:str(g.Rounds), Notes:str(g.Notes), CreatedAt:str(g.CreatedAt), Duration:+g.Duration || 0, First:+g.First || 0});
        vals(g.parts).slice().sort(function(a, b){ return (+a.Seat || 0) - (+b.Seat || 0); }).forEach(function(p){
          d.participants.push({GameID:x.id, Player:str(p.Player), DeckID:str(p.DeckID), Seat:str(p.Seat), Result:str(p.Result), Place:str(p.Place)});
        });
      });
    d.turns = turnsFront(R.turns);
    d.damage = damageFront(R.damage);
    d.votes = votesFront(R.votes);
    Object.keys(R.listmeta).forEach(function(id){ d.lists[id] = Number(R.listmeta[id]) || 0; });
    playerList(R.players).forEach(function(p){ var a = R.avatars[p.k]; if(a && AV_RE.test(str(a.v))) d.avatars[p.Name] = str(a.v); });
    playerList(R.players).forEach(function(p){ d.packs[p.Name] = packsFront(R.packs[p.k]); if(R.frames[p.k]) d.frames[p.Name] = str(R.frames[p.k]); if(R.bonus[p.k]) d.bonus[p.Name] = Number(R.bonus[p.k]) || 0; if(R.gifts[p.k]) d.gifts[p.Name] = str(R.gifts[p.k]); d.presents[p.Name] = presentsFront(R.presents[p.k]); });
    /* Testspieler: nur Bild und Rahmen (schreiben darf sie laut Regeln nur der Admin) */
    var ta = R.avatars[App.TEST];
    if(ta && AV_RE.test(str(ta.v))) d.avatars[App.TEST] = str(ta.v);
    if(R.frames[App.TEST]) d.frames[App.TEST] = str(R.frames[App.TEST]);
    return d;
  }
  /* packs/{Spieler}/{id} = {t, a, b, c} → [{id, t, f:[a, b, c]}], älteste zuerst; ältere Packs haben kein c */
  function packsFront(x){
    return Object.keys(x || {}).map(function(id){ return {id:id, t:Number(x[id].t) || 0, f:[x[id].a, x[id].b, x[id].c].filter(Boolean).map(str)}; }).sort(function(a, b){ return a.t - b.t || a.id.localeCompare(b.id); });
  }
  /* DB: [Spieler, Runde, Sekunden] → Oberfläche: [GameID, Spieler, Sekunden, Runde] */
  function turnsFront(T){
    var out = [];
    Object.keys(T || {}).forEach(function(id){ vals(T[id]).forEach(function(r){ out.push([id, str(r[0]), Number(r[2]) || 0, Number(r[1]) || 0]); }); });
    return out;
  }
  function damageFront(D){
    var out = [];
    Object.keys(D || {}).forEach(function(id){ vals(D[id]).forEach(function(r){ out.push([id, str(r[0]), str(r[1]), str(r[2]), Number(r[3]) || 0]); }); });
    return out;
  }
  function votesFront(V){
    var out = [];
    Object.keys(V || {}).forEach(function(id){
      Object.keys(V[id] || {}).forEach(function(k){
        var x = V[id][k] || {};
        if(VOTES.indexOf(x.v) >= 0) out.push({d:id, p:str(x.p), v:x.v});
      });
    });
    return out;
  }

  /* ---------- Laden ---------- */
  A.getStartData = function(){
    /* Packs und Rahmen sind Beiwerk: fehlt dafür die Leseregel, startet die App trotzdem */
    return Promise.all(START.map(function(n){ return EXTRA.indexOf(n) >= 0 ? get(n).catch(function(){ return null; }) : get(n); }))
      .then(function(r){ var o = {}; START.forEach(function(n, i){ o[n] = r[i] || {}; }); return toFront(o); });
  };
  A.refreshStartData = A.getStartData;

  /* ---------- Spiele ---------- */
  A.saveGameV2 = function(pin, g, edit){
    if(edit) needAdmin();
    g = g || {};
    var id = str(g.id), date = str(g.date);
    if(!ID_RE.test(id)) throw new Error('Ungültige Spiel-ID');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Ungültiges Datum');
    var rounds = str(g.rounds).trim();
    if(rounds && !/^[1-9]\d?$/.test(rounds)) throw new Error('Runden: ganze Zahl von 1 bis 99');
    var notes = str(g.notes).trim().slice(0, 500);
    var dur = Math.round(Number(g.duration) || 0);
    if(dur < 0 || dur > 86400) throw new Error("Ungültige Spieldauer");
    var ps = Array.isArray(g.players) ? g.players : [];
    if(ps.length < 2 || ps.length > 8) throw new Error('Ein Spiel braucht 2 bis 8 Spieler');
    var first = Math.round(Number(g.first) || 0);
    if(first < 0 || first > ps.length) throw new Error('Ungültiger Startspieler');

    return getAll(['players', 'decks']).then(function(R){
      var names = {}, n = ps.length, known = playerList(R.players).map(function(p){ return p.Name; });
      var parts = ps.map(function(p, i){
        var name = str(p.player), deck = str(p.deckId), place = Math.round(Number(p.place)), res = str(p.result);
        if(known.indexOf(name) < 0) throw new Error('Unbekannter Spieler: ' + name);
        if(names[name]) throw new Error('Spieler doppelt: ' + name);
        names[name] = true;
        if(!R.decks[deck]) throw new Error('Unbekanntes Deck bei ' + name);
        if(!(place >= 1 && place <= n)) throw new Error('Ungültiger Platz bei ' + name);
        if(['win', 'draw', 'loss'].indexOf(res) < 0) throw new Error('Ungültiges Ergebnis bei ' + name);
        return {Player:name, DeckID:deck, Seat:i + 1, Result:res, Place:place};
      });
      if(!parts.some(function(p){ return p.Place === 1; })) throw new Error('Es fehlt ein Erster');

      return get('games/' + id).then(function(old){
        if(old && !edit){
          /* Gleiches Spiel nochmal gesendet (z. B. nach Zeitüberschreitung): als gespeichert behandeln */
          if(sig(vals(old.parts)) === sig(parts)) return null;
          throw new Error('Dieses Spiel ist schon gespeichert.');
        }
        if(!old && edit) throw new Error('Spiel nicht gefunden');
        var rec = {Date:date, Players:n, CreatedAt:(old && old.CreatedAt) || new Date().toISOString(), parts:parts};
        if(rounds) rec.Rounds = Number(rounds);
        if(notes) rec.Notes = notes;
        if(dur > 0) rec.Duration = dur;
        if(first > 0) rec.First = first;
        var up = {};
        up['games/' + id] = rec;
        if(!old) return up;
        /* Bearbeiten: Zugzeiten und Schaden entfernter Spieler löschen */
        var gone = vals(old.parts).map(function(p){ return str(p.Player); }).filter(function(nm){ return !names[nm]; });
        if(!gone.length) return up;
        return getAll(['turns/' + id, 'damage/' + id]).then(function(X){
          var t = vals(X['turns/' + id]).filter(function(r){ return gone.indexOf(str(r[0])) < 0; });
          var dm = vals(X['damage/' + id]).filter(function(r){ return gone.indexOf(str(r[0])) < 0 && gone.indexOf(str(r[1])) < 0; });
          up['turns/' + id] = t.length ? t : null;
          up['damage/' + id] = dm.length ? dm : null;
          return up;
        });
      });
    }).then(function(up){ return up ? write(up) : null; }).then(A.getStartData);
  };

  function sig(parts){
    return parts.map(function(p){ return [p.Player, p.DeckID, p.Seat, p.Result, p.Place].join('|'); }).join('#');
  }

  A.deleteGame = function(pin, id){
    needAdmin();
    id = str(id);
    var up = {};
    up['games/' + id] = null; up['turns/' + id] = null; up['damage/' + id] = null; up['lifelog/' + id] = null;
    return write(up).then(A.getStartData);
  };

  /* Lebensverlauf: {p:"Name|Name|…" (Sitzreihenfolge), r:[[Runde, Leben…], …]} → lifelog/{GameID} (nur einmal pro Spiel, wird erst in der Spielansicht geladen) */
  A.saveLifelog = function(gameId, l){
    gameId = str(gameId);
    if(!ID_RE.test(gameId)) throw new Error('Ungültige Spiel-ID');
    var p = str(l && l.p).slice(0, 500), n = p.split('|').length;
    var r = (l && Array.isArray(l.r) ? l.r : []).slice(0, 120).map(function(x){
      return (Array.isArray(x) ? x : []).slice(0, n + 1).map(function(v){ return Math.max(-9999, Math.min(9999, Math.round(Number(v)) || 0)); });
    }).filter(function(x){ return x.length === n + 1; });
    if(r.length < 2) return Promise.resolve(null);
    return get('lifelog/' + gameId).then(function(have){
      if(have) return null;
      var up = {}; up['lifelog/' + gameId] = {p:p, r:r};
      return write(up);
    });
  };
  A.getLifelog = function(gameId){
    gameId = str(gameId);
    if(!ID_RE.test(gameId)) return Promise.resolve(null);
    return get('lifelog/' + gameId).then(function(v){
      if(!v || !v.r) return null;
      return {p:str(v.p).split('|'), r:vals(v.r).map(function(x){ return vals(x).map(Number); })};
    });
  };

  /* Zugzeiten: [{p, r, s}] → turns/{GameID} = [[Spieler, Runde, Sekunden], ...] (nur einmal pro Spiel) */
  A.saveTurns = function(gameId, turns){
    gameId = str(gameId);
    if(!ID_RE.test(gameId)) throw new Error('Ungültige Spiel-ID');
    return getAll(['players', 'turns/' + gameId]).then(function(R){
      var known = playerList(R.players).map(function(p){ return p.Name; });
      var rows = (Array.isArray(turns) ? turns : []).slice(0, 600).map(function(t){
        return [str(t && t.p).slice(0, 60), Math.round(Number(t && t.r)) || 0, Math.round(Number(t && t.s)) || 0];
      }).filter(function(r){ return known.indexOf(r[0]) >= 0 && r[1] >= 1 && r[1] <= 999 && r[2] >= 1 && r[2] <= 14400; });
      var have = R['turns/' + gameId];
      if(!rows.length || (have && vals(have).length)) return null;
      var up = {}; up['turns/' + gameId] = rows;
      return write(up);
    }).then(function(){ return get('turns').then(turnsFront); });
  };

  /* Schaden: [{f, t, k, n}] → damage/{GameID} = [[Von, An, Typ, Menge], ...] */
  A.saveDamage = function(gameId, rows){
    gameId = str(gameId);
    if(!ID_RE.test(gameId)) throw new Error('Ungültige Spiel-ID');
    return getAll(['players', 'damage/' + gameId]).then(function(R){
      var known = playerList(R.players).map(function(p){ return p.Name; });
      var data = (Array.isArray(rows) ? rows : []).slice(0, 400).map(function(r){
        return [str(r && r.f).slice(0, 60), str(r && r.t).slice(0, 60), str(r && r.k), Math.round(Number(r && r.n)) || 0];
      }).filter(function(r){
        return known.indexOf(r[0]) >= 0 && known.indexOf(r[1]) >= 0 && (r[0] !== r[1] || r[2] === 'll') && DMG.indexOf(r[2]) >= 0 && r[3] >= 1 && r[3] <= 9999;
      });
      var have = R['damage/' + gameId];
      if(!data.length || (have && vals(have).length)) return null;
      var up = {}; up['damage/' + gameId] = data;
      return write(up);
    }).then(function(){ return get('damage').then(damageFront); });
  };

  /* ---------- Spieler (Admin) ---------- */
  A.addPlayer = function(pin, name){
    needAdmin();
    name = cleanName(name); checkName(name);
    return get('players').then(function(P){
      var list = playerList(P || {});
      if(list.some(function(p){ return p.Name.toLowerCase() === name.toLowerCase(); })) throw new Error('Spieler existiert bereits');
      var max = list.reduce(function(m, p){ return Math.max(m, p.Order); }, list.length);
      var up = {}; up['players/' + key(name)] = {Name:name, Order:max + 1};
      return write(up);
    }).then(A.getStartData);
  };

  A.renamePlayer = function(pin, oldName, newName){
    needAdmin();
    oldName = str(oldName).trim(); newName = cleanName(newName);
    checkName(newName);
    if(newName === oldName) throw new Error('Der Name ist unverändert');
    return getAll(['players', 'decks', 'games', 'votes', 'turns', 'damage', 'avatars'].concat(EXTRA)).then(function(R){
      var list = playerList(R.players), me = list.filter(function(p){ return p.Name === oldName; })[0];
      if(!me) throw new Error('Spieler nicht gefunden');
      if(list.some(function(p){ return p !== me && p.Name.toLowerCase() === newName.toLowerCase(); })) throw new Error('Diesen Namen gibt es schon');
      var up = {}, nk = key(newName);
      up['players/' + me.k] = null;
      up['players/' + nk] = {Name:newName, Order:me.Order || list.length + 1};
      if(R.avatars[me.k]){ up['avatars/' + me.k] = null; up['avatars/' + nk] = R.avatars[me.k]; }
      EXTRA.forEach(function(n){ if(R[n][me.k]){ up[n + '/' + me.k] = null; up[n + '/' + nk] = R[n][me.k]; } });
      Object.keys(R.decks).forEach(function(id){ if(R.decks[id] && R.decks[id].Owner === oldName) up['decks/' + id + '/Owner'] = newName; });
      Object.keys(R.games).forEach(function(id){
        var parts = (R.games[id] || {}).parts;
        Object.keys(parts || {}).forEach(function(i){ if(parts[i] && parts[i].Player === oldName) up['games/' + id + '/parts/' + i + '/Player'] = newName; });
      });
      Object.keys(R.votes).forEach(function(id){
        var v = R.votes[id] || {};
        Object.keys(v).forEach(function(k){
          if(!v[k] || v[k].p !== oldName) return;
          up['votes/' + id + '/' + k] = null;
          up['votes/' + id + '/' + nk] = {p:newName, v:v[k].v, t:v[k].t || new Date().toISOString()};
        });
      });
      Object.keys(R.turns).forEach(function(id){
        var t = R.turns[id] || {};
        Object.keys(t).forEach(function(i){ if(t[i] && t[i][0] === oldName) up['turns/' + id + '/' + i + '/0'] = newName; });
      });
      Object.keys(R.damage).forEach(function(id){
        var d = R.damage[id] || {};
        Object.keys(d).forEach(function(i){
          if(!d[i]) return;
          if(d[i][0] === oldName) up['damage/' + id + '/' + i + '/0'] = newName;
          if(d[i][1] === oldName) up['damage/' + id + '/' + i + '/1'] = newName;
        });
      });
      return write(up);
    }).then(A.getStartData);
  };

  A.deletePlayer = function(pin, name){
    needAdmin();
    name = str(name).trim();
    return getAll(['players', 'decks', 'games', 'votes']).then(function(R){
      var me = playerList(R.players).filter(function(p){ return p.Name === name; })[0];
      if(!me) throw new Error('Spieler nicht gefunden');
      var played = Object.keys(R.games).some(function(id){ return vals((R.games[id] || {}).parts).some(function(p){ return p.Player === name; }); });
      if(played) throw new Error('Dieser Spieler hat Spiele. Er kann nur umbenannt werden.');
      if(Object.keys(R.decks).some(function(id){ return R.decks[id] && R.decks[id].Owner === name; }))
        throw new Error('Dieser Spieler besitzt Decks. Lösche oder übertrage zuerst die Decks.');
      var up = {}; up['players/' + me.k] = null; up['avatars/' + me.k] = null; EXTRA.forEach(function(n){ up[n + '/' + me.k] = null; });
      Object.keys(R.votes).forEach(function(id){
        var v = R.votes[id] || {};
        Object.keys(v).forEach(function(k){ if(v[k] && v[k].p === name) up['votes/' + id + '/' + k] = null; });
      });
      return write(up);
    }).then(A.getStartData);
  };

  /* ---------- Profilbild: art:Commander, gen:Vorlage oder data:image/... (klein, max. 60 kB) ---------- */
  A.setAvatar = function(name, v){
    name = str(name).trim(); v = str(v);
    if(!App.playerExists(name)) throw new Error('Spieler nicht gefunden');
    if(v && (!AV_RE.test(v) || v.length > 60000)) throw new Error('Ungültiges oder zu grosses Bild');
    var up = {}; up['avatars/' + key(name)] = v ? {v:v, t:new Date().toISOString()} : null;
    return write(up).then(function(){
      if(v) App.D.avatars[name] = v; else delete App.D.avatars[name];
      return true;
    });
  };

  /* ---------- Packs und Rahmen ---------- */
  /* Vor dem Speichern die Packs neu lesen: ein zweites Gerät könnte das Guthaben schon ausgegeben haben */
  A.openPack = function(name, id, f){
    name = str(name).trim(); id = str(id);
    if(!App.playerExists(name)) throw new Error('Spieler nicht gefunden');
    if(!ID_RE.test(id) || !Array.isArray(f) || f.length !== App.C.PACK_SIZE || !f.every(App.itemDef)) throw new Error('Ungültiges Pack');
    return get('packs/' + key(name)).then(function(x){
      App.setPacks(name, packsFront(x));
      if(App.wallet(name).coins < App.C.PACK_COST) throw new Error('Dafür reichen die Münzen nicht mehr. Wurde auf einem anderen Gerät ein Pack geöffnet?');
      var up = {}; up['packs/' + key(name) + '/' + id] = {t:TS(), a:f[0], b:f[1], c:f[2]};
      return write(up);
    }).then(function(){
      App.setPacks(name, App.D.packs[name].concat([{id:id, t:Date.now(), f:f.slice()}]));
      return true;
    });
  };
  A.setFrame = function(name, id){
    name = str(name).trim(); id = str(id);
    if(!App.playerExists(name)) throw new Error('Spieler nicht gefunden');
    if(id && !(App.frameDef(id) && App.wallet(name).own[id])) throw new Error('Diesen Rahmen hast du noch nicht.');
    var up = {}; up['frames/' + key(name)] = id || null;
    return write(up).then(function(){
      if(id) App.D.frames[name] = id; else delete App.D.frames[name];
      return true;
    });
  };

  /* Persönliches Geschenk auspacken: setzt nur o. Hat es ein anderes Gerät schon ausgepackt, gilt das */
  A.openPresent = function(name, id){
    name = str(name).trim(); id = str(id);
    if(!App.playerExists(name)) throw new Error('Spieler nicht gefunden');
    if(!ID_RE.test(id)) throw new Error('Ungültiges Geschenk');
    var p = 'presents/' + key(name) + '/' + id;
    return get(p).then(function(x){
      if(!x) throw new Error('Dieses Geschenk gibt es nicht mehr.');
      if(x.o){ App.setPresent(name, id, x.o); throw new Error('Dieses Geschenk ist schon ausgepackt.'); }
      var up = {}; up[p + '/o'] = TS();
      return write(up);
    }).then(function(){ App.setPresent(name, id, Date.now()); return true; });
  };

  /* Gratis-Emote: einmal pro Spieler. Wurde es schon auf einem anderen Gerät ausgepackt, gilt das gespeicherte */
  A.takeGift = function(name, id){
    name = str(name).trim(); id = str(id);
    if(!App.playerExists(name)) throw new Error('Spieler nicht gefunden');
    if(!App.emotes.drop(id)) throw new Error('Ungültiges Emote');
    return get('gifts/' + key(name)).then(function(x){
      if(x){ App.setGift(name, str(x)); throw new Error('Du hast dein Gratis-Emote schon ausgepackt.'); }
      var up = {}; up['gifts/' + key(name)] = id;
      return write(up);
    }).then(function(){ App.setGift(name, id); return true; });
  };

  /* ---------- Decks ---------- */
  function deckRec(d){
    if(!d || !d.owner || !str(d.name).trim()) throw new Error('Besitzer und Deckname sind Pflicht');
    var r = {Owner:str(d.owner), Name:str(d.name).trim().slice(0, 80)};
    var c = str(d.commander).trim().slice(0, 120), col = colors(d.colors);
    if(c) r.Commander = c;
    if(col) r.Colors = col;
    return r;
  }
  A.addDeck = function(d){
    var rec = deckRec(d), id = str(d.id);
    if(!/^[a-z0-9]{6,12}$/.test(id)) throw new Error('Ungültige Deck-ID');
    return get('players').then(function(P){
      if(!playerList(P || {}).some(function(p){ return p.Name === rec.Owner; })) throw new Error('Unbekannter Besitzer');
      return get('decks/' + id);
    }).then(function(old){
      if(old) throw new Error('Dieses Deck gibt es schon.');
      var up = {}; up['decks/' + id] = rec;
      return write(up);
    }).then(A.getStartData);
  };
  A.updateDeck = function(pin, d){
    needAdmin();
    var rec = deckRec(d), id = str(d.id);
    return get('decks/' + id).then(function(old){
      if(!old) throw new Error('Deck nicht gefunden');
      var up = {}; up['decks/' + id] = rec;
      return write(up);
    }).then(A.getStartData);
  };
  A.deleteDeck = function(pin, id){
    needAdmin();
    id = str(id);
    return get('games').then(function(G){
      var used = Object.keys(G || {}).some(function(g){ return vals((G[g] || {}).parts).some(function(p){ return p.DeckID === id; }); });
      if(used) throw new Error('Dieses Deck wird in Spielen verwendet. Ändere oder lösche zuerst diese Spiele.');
      var up = {};
      ['decks', 'lists', 'listmeta', 'votes'].forEach(function(n){ up[n + '/' + id] = null; });
      return write(up);
    }).then(A.getStartData);
  };

  /* ---------- Bewertungen ---------- */
  A.setVote = function(deckId, player, vote){
    deckId = str(deckId); player = str(player).trim(); vote = str(vote);
    if(vote && VOTES.indexOf(vote) < 0) throw new Error('Ungültige Bewertung');
    return getAll(['decks/' + deckId, 'players']).then(function(R){
      var deck = R['decks/' + deckId];
      if(!deck || !deck.Owner) throw new Error('Deck nicht gefunden');
      if(!playerList(R.players).some(function(p){ return p.Name === player; })) throw new Error('Spieler nicht gefunden');
      if(!VOTE_ALLOW_OWN && deck.Owner === player) throw new Error('Eigene Decks kannst du nicht bewerten.');
      var up = {}; up['votes/' + deckId + '/' + key(player)] = vote ? {p:player, v:vote, t:new Date().toISOString()} : null;
      return write(up);
    }).then(function(){ return get('votes').then(votesFront); });
  };

  /* ---------- Decklisten ---------- */
  function deckFields(up, id, cmd, cols){
    if(cmd) up['decks/' + id + '/Commander'] = cmd;
    if(cols !== null && cols !== undefined) up['decks/' + id + '/Colors'] = cols || null;
  }
  function metaNum(L){ return Number(L && L.Own) || Number(L && L.Bracket) || 0; }

  A.getDecklist = function(id){
    return get('lists/' + str(id)).then(function(r){
      if(!r) return null;
      return {text:str(r.Text), updated:str(r.Updated), bracket:Number(r.Bracket) || 0, desc:str(r.Desc), src:str(r.Src), own:Number(r.Own) || 0};
    });
  };

  /* Speichert sofort; Beschreibung zuerst nach Regeln, die KI-Beschreibung kommt später (describeLater) */
  A.saveDecklistFast = function(id, text, cols, cmd, meta){
    id = str(id); text = str(text).trim();
    if(!text) throw new Error('Die Deckliste ist leer');
    if(text.length > LIST_MAX) throw new Error('Die Deckliste ist zu lang (max. ' + LIST_MAX + ' Zeichen)');
    cols = colors(cols);
    cmd = str(cmd).trim().slice(0, 120);
    var m = meta || {}, b = Math.min(5, Math.max(0, Math.round(Number(m.bracket)) || 0));
    var desc = str(m.fallback).replace(/[\r\n]+/g, ' ').slice(0, 800);
    return getAll(['decks/' + id, 'lists/' + id]).then(function(R){
      if(!R['decks/' + id] || !R['decks/' + id].Owner) throw new Error('Deck nicht gefunden');
      var old = R['lists/' + id] || {}, own = Number(old.Own) || 0;
      var rec = {Text:text, Updated:new Date().toISOString()};
      if(b) rec.Bracket = b;
      if(own) rec.Own = own;
      if(desc){ rec.Desc = desc; rec.Src = 'regel'; }
      var up = {};
      up['lists/' + id] = rec;
      up['listmeta/' + id] = own || b || 0;
      deckFields(up, id, cmd, cols);
      return write(up);
    }).then(A.getStartData);
  };

  /* Schätzung der App nachziehen; bei kaputten Alt-Daten auch Commander und Farben */
  A.syncDeckMeta = function(id, bracket, cmd, cols){
    id = str(id);
    var b = Math.round(Number(bracket)) || 0;
    cmd = str(cmd).trim().slice(0, 120);
    cols = colors(cols);
    return get('lists/' + id).then(function(L){
      var up = {};
      if(L && b >= 1 && b <= 5){
        up['lists/' + id + '/Bracket'] = b;
        up['listmeta/' + id] = Number(L.Own) || b;
      }
      deckFields(up, id, cmd, cols);
      return Object.keys(up).length ? write(up) : null;
    }).then(A.getStartData);
  };

  /* Eigene Einstufung (1–5), 0 = zurück auf die Schätzung der App */
  A.setOwnBracket = function(id, n){
    id = str(id);
    n = Math.round(Number(n)) || 0;
    if(n < 0 || n > 5) throw new Error('Ungültiges Bracket');
    return get('lists/' + id).then(function(L){
      if(!L) throw new Error('Deckliste nicht gefunden');
      var up = {};
      up['lists/' + id + '/Own'] = n || null;
      up['listmeta/' + id] = n || Number(L.Bracket) || 0;
      return write(up);
    }).then(function(){ return {own:n}; });
  };

  /* Kartensuche in allen Decklisten (ab 3 Zeichen) */
  A.searchCards = function(q){
    var query = App.u.norm(q).replace(/\s+/g, ' ').trim();
    if(query.length < 3) return {};
    return get('lists').then(function(L){
      var out = {};
      Object.keys(L || {}).forEach(function(id){
        var hits = [];
        str(L[id] && L[id].Text).split(/\r?\n/).forEach(function(line){
          var l = line.trim();
          if(!/^(SB:\s*)?\d/i.test(l)) return;
          l = l.replace(/^SB:\s*/i, '').replace(/^\d+\s*x?\s+/i, '').replace(/\s+\([A-Za-z0-9]{2,6}\).*$/, '')
               .replace(/\s+\[[^\]]*\].*$/, '').replace(/\s+\*[A-Za-z]+\*.*$/, '').replace(/\s+#.*$/, '').trim();
          if(l && App.u.norm(l).indexOf(query) >= 0 && hits.indexOf(l) < 0) hits.push(l);
        });
        if(hits.length) out[id] = hits.slice(0, 5);
      });
      return out;
    });
  };

  /* ---------- Apps-Script-Helfer (apps-script/Helfer.gs): Gemini, Spellbook, Scryfall-Ersatz ----------
     Text-POST ohne eigene Header, damit der Browser keine CORS-Vorabfrage schickt. */
  App.helperUrl = 'https://script.google.com/macros/s/AKfycbzIJl0pda-bCO8-jy46D67PSXPLw-prZp-_j1TZuf2sThp4LQ4Snhb0dlBFaSQCOeszJA/exec';
  function helper(fn, args, what){
    var HELPER = App.helperUrl;
    if(/HELFER_URL_FEHLT/.test(HELPER)) return Promise.reject(new Error(what + ' ist noch nicht eingerichtet (Apps-Script-Helfer fehlt)'));
    return fetch(HELPER, {method:'POST', body:JSON.stringify({fn:fn, args:args || []})}).then(function(r){
      if(!r.ok) throw new Error(what + ': Helfer antwortet mit Status ' + r.status);
      return r.json();
    }, function(){ throw new Error(what + ': Helfer nicht erreichbar. Bist du online?'); }).then(function(j){
      if(!j || !j.ok) throw new Error((j && j.error) || (what + ': unbekannter Fehler'));
      return j.r;
    });
  }
  /* Beschreibung in die Deckliste schreiben (nur wenn die Deckliste existiert) */
  function saveDesc(id, r){
    return get('lists/' + id).then(function(L){
      if(!L) throw new Error('Deckliste nicht gefunden');
      var up = {}, b = Math.round(Number(r.bracket)) || 0;
      up['lists/' + id + '/Desc'] = str(r.desc).slice(0, 2000);
      up['lists/' + id + '/Src'] = r.src === 'ki' ? 'ki' : 'regel';
      if(b >= 1 && b <= 5){ up['lists/' + id + '/Bracket'] = b; up['listmeta/' + id] = Number(L.Own) || b; }
      return write(up);
    }).then(function(){ return {desc:r.desc, src:r.src, bracket:r.bracket}; });
  }
  /* Nach dem Speichern im Hintergrund: Regel-Text steht schon drin, nur eine KI-Beschreibung ersetzt ihn */
  A.describeLater = function(id, meta){
    id = str(id);
    return helper('describe', [meta, false], 'Die KI-Beschreibung').then(function(r){
      return r && r.src === 'ki' && r.desc ? saveDesc(id, r) : r;
    });
  };
  /* Knopf „Beschreibung neu erstellen“: Fehler werden angezeigt */
  A.regenDescription = function(id, meta){
    id = str(id);
    return helper('describe', [meta, true], 'Die KI-Beschreibung').then(function(r){
      if(!r || !r.desc) throw new Error('Der Helfer hat keinen Text zurückgegeben.');
      return saveDesc(id, r);
    });
  };
  A.findCombos = function(cmd, main){ return helper('combos', [cmd, main], 'Die Combo-Prüfung'); };
  A.sfCollectionServer = function(ids){ return helper('sfCollection', [ids], 'Die Scryfall-Ersatzabfrage'); };
  A.sfGameChangersServer = function(){ return helper('sfGameChangers', [], 'Die Scryfall-Ersatzabfrage'); };

  /* ---------- Backup als Datei (Admin) ---------- */
  A.exportAll = function(){
    needAdmin();
    return getAll(['meta', 'players', 'decks', 'games', 'turns', 'damage', 'votes', 'lists', 'listmeta', 'avatars', 'lifelog'].concat(EXTRA));
  };

  /* ---------- Räume für die Handy-Verbindung (Lebenszähler) ----------
     rooms/{CODE}/c         Erstellzeit (Serverzeit, ms)
     rooms/{CODE}/s         {v, j, ts}  Spielstand vom Anzeige-Gerät; j = JSON-Text, ts = letzter Herzschlag
     rooms/{CODE}/q/{Sitz}  {dev, ts, a} Aktionen eines Handys; a = JSON-Text der offenen Aktionen
     rooms/{CODE}/w/{Gerät} {n, ts, id, s, d?} Handy in der Lobby: Name, Herzschlag, laufende Nummer, gewünschter Platz (-1 = aufstehen), d = Deckwahl
     Als JSON-Text gespeichert, weil Commander-Namen (Schlüssel in cmd) Zeichen wie "." enthalten können. */
  var ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', ROOM_TTL = 6 * 3600000;
  var INFO = false, OFF = 0, ONL = {known:false, on:false, f:[]};
  function TS(){ return firebase.database.ServerValue.TIMESTAMP; }
  function info(){
    if(INFO) return; INFO = true;
    db.ref('.info/serverTimeOffset').on('value', function(s){ OFF = Number(s.val()) || 0; });
    db.ref('.info/connected').on('value', function(s){
      ONL.known = true; ONL.on = !!s.val();
      ONL.f.forEach(function(f){ try { f(ONL.on); } catch(e){} });
    });
  }
  function rref(code, p){ return db.ref('rooms/' + code + (p ? '/' + p : '')); }
  function cleanup(){
    db.ref('rooms').orderByChild('c').endAt(App.rooms.now() - ROOM_TTL).once('value').then(function(s){
      s.forEach(function(c){ c.ref.remove().catch(function(){}); });
    }).catch(function(){});
    db.ref('lobbies').orderByChild('c').endAt(App.rooms.now() - 3 * 3600000).once('value').then(function(s){
      s.forEach(function(c){ c.ref.remove().catch(function(){}); });
    }).catch(function(){});
  }
  App.rooms = {
    now:function(){ info(); return Date.now() + OFF; },
    create:function(){
      info();
      var tries = 0;
      function one(){
        if(++tries > 20) return Promise.reject(new Error('Kein freier Raumcode gefunden, bitte nochmal versuchen.'));
        var code = '';
        for(var i = 0; i < 4; i++) code += ROOM_CHARS.charAt(Math.floor(Math.random() * ROOM_CHARS.length));
        return rref(code).transaction(function(cur){ return cur === null ? {c:App.rooms.now()} : undefined; }, null, false)
          .then(function(r){ return r.committed ? code : one(); });
      }
      return one().then(function(code){
        cleanup();
        return {code:code, url:location.origin + location.pathname};
      }, function(e){ throw nice(e); });
    },
    push:function(code, json, v){ return rref(code, 's').set({v:v, j:json, ts:TS()}).catch(function(e){ throw nice(e); }); },
    beat:function(code){ return rref(code, 's/ts').set(TS()).catch(function(e){ throw nice(e); }); },
    peek:function(code){
      return rref(code, 's').once('value').then(function(x){
        var v = x.val();
        if(!v || !v.j) return null;
        return {s:JSON.parse(v.j)};
      }, function(e){ throw nice(e); });
    },
    /* cb({v, j, ts}) bei jeder Änderung, cb(null) wenn der Raum weg ist */
    watchState:function(code, cb){
      info();
      var r = rref(code, 's'), f = r.on('value', function(x){ cb(x.val()); }, function(){ cb(null); });
      return function(){ r.off('value', f); };
    },
    watchQueue:function(code, cb){
      info();
      var r = rref(code, 'q'), f = r.on('value', function(x){ cb(x.val() || {}); });
      return function(){ r.off('value', f); };
    },
    send:function(code, seat, dev, json){
      return rref(code, 'q/' + seat).set({dev:dev, ts:TS(), a:json}).catch(function(e){ throw nice(e); });
    },
    watchWait:function(code, cb){
      var r = rref(code, 'w'), f = r.on('value', function(x){ cb(x.val() || {}); });
      return function(){ r.off('value', f); };
    },
    /* o = {n, id, s, d?} oder null (Lobby verlassen) */
    wait:function(code, dev, o){
      var r = rref(code, 'w/' + dev);
      return (o ? r.set(Object.assign({n:o.n, ts:TS(), id:o.id, s:o.s}, o.d ? {d:o.d} : {})) : r.remove()).catch(function(e){ throw nice(e); });
    },
    /* Offene Lobbys: lobbies/{CODE} = {c, p:"Name|Name", h:Ersteller}; o = null entfernt den Eintrag */
    lobby:function(code, o){
      var r = db.ref('lobbies/' + code);
      return (o ? r.set({c:TS(), p:o.p, h:o.h || ''}) : r.remove()).catch(function(){});
    },
    /* cb({CODE:{c, p, h}}) mit allen Lobbys der letzten 3 Stunden, live */
    watchLobbies:function(cb){
      info();
      var q = db.ref('lobbies').orderByChild('c').startAt(App.rooms.now() - 3 * 3600000);
      var f = q.on('value', function(x){ cb(x.val() || {}); }, function(){ cb({}); });
      return function(){ q.off('value', f); };
    },
    /* cb(ts) = letzter Herzschlag des Anzeige-Geräts (0 = Raum weg) */
    watchBeat:function(code, cb){
      var r = rref(code, 's/ts'), f = r.on('value', function(x){ cb(Number(x.val()) || 0); }, function(){ cb(0); });
      return function(){ r.off('value', f); };
    },
    online:function(f){
      info(); ONL.f.push(f);
      if(ONL.known) f(ONL.on);
      return function(){ ONL.f = ONL.f.filter(function(x){ return x !== f; }); };
    }
  };

  /* ---------- Push-Nachrichten: push/{Spieler}/{k} = {t: FCM-Token, ts}; Senden übernimmt der Helfer ---------- */
  App.pushApi = {
    save:function(name, k, token){ return db.ref('push/' + key(name) + '/' + k).set({t:token, ts:TS()}).catch(function(e){ throw nice(e); }); },
    remove:function(name, k){ return db.ref('push/' + key(name) + '/' + k).remove().catch(function(){}); },
    lobby:function(code, k){ return helper('pushLobby', [code, k || ''], 'Die Push-Nachricht'); },
    test:function(k){ return helper('pushTest', [k], 'Die Test-Nachricht'); }
  };

  /* ---------- Google-Login für den Admin ---------- */
  function authErr(e){
    var c = (e && e.code) || '';
    if(c === 'auth/popup-closed-by-user' || c === 'auth/cancelled-popup-request') return new Error('Anmeldung abgebrochen.');
    if(c === 'auth/unauthorized-domain') return new Error('Diese Adresse ist in Firebase nicht freigegeben (Authentication → Einstellungen → Autorisierte Domains).');
    if(c === 'auth/network-request-failed') return new Error('Keine Verbindung. Bitte Internet prüfen.');
    return nice(e);
  }
  App.auth = {
    user:function(){ return auth.currentUser; },
    isAdmin:function(u){
      if(!u) return Promise.resolve(false);
      return db.ref('admins/' + u.uid).get().then(function(s){ return s.val() === true; }, function(){ return false; });
    },
    signIn:function(){
      var p = new firebase.auth.GoogleAuthProvider();
      p.setCustomParameters({prompt:'select_account'});
      return auth.signInWithPopup(p).then(function(r){ return r.user; }, function(e){
        var c = (e && e.code) || '';
        if(c === 'auth/popup-blocked' || c === 'auth/operation-not-supported-in-this-environment')
          return auth.signInWithRedirect(p).then(function(){ return null; });
        throw authErr(e);
      });
    },
    signOut:function(){ return auth.signOut(); },
    onChange:function(f){ auth.onAuthStateChanged(f); }
  };
})();
