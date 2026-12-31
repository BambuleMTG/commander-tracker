window.onerror = function(msg, src, line){
  var ld = document.getElementById('load'), l = document.getElementById('loadtxt');
  if(ld && l && ld.style.display !== 'none') l.textContent = 'Fehler: ' + msg + ' (Zeile ' + line + ')';
  return false;
};

 
var App = {
  D:{players:[], decks:[], games:[], participants:[], votes:[], turns:[], damage:[], lists:{}, avatars:{}, packs:{}, frames:{}, bonus:{}, gifts:{}, presents:{}},
  S:null, isAdmin:false, PIN:null, cur:'dash', pending:0, started:false, dataReady:false
};

 
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(s){
  return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c];
  });
}
App.u = {
  pct:function(x){ return (x * 100).toFixed(1) + '%'; },
  sign:function(x){ return (x >= 0 ? '+' : '') + (x * 100).toFixed(1); },
  today:function(){ return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10); },
  shortDate:function(d){ d = String(d || ''); return d.length >= 10 ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' : d; },
  newId:function(){ var h = '0123456789abcdef', s = ''; for(var i = 0; i < 8; i++) s += h.charAt(Math.floor(Math.random() * 16)); return s; },
  norm:function(s){
    s = String(s || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch(e){}
    return s.replace(/[’`´]/g, "'");
  },
  clock:function(ms){
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x;
  },
  css:function(n){ try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); } catch(e){ return ''; } },
  sleep:function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
};
App.err = function(e){ return (e && e.message) || String(e); };
App.mobile = function(){ return !!(window.matchMedia && window.matchMedia('(max-width: 760px)').matches); };
App.deck = function(id){ for(var i = 0; i < App.D.decks.length; i++){ if(App.D.decks[i].DeckID === id) return App.D.decks[i]; } return null; };
/* Testspieler: besitzt alle Rahmen und Emotes, wählbar nur als Admin. Steht nicht in App.D.players und nicht in /players,
   damit er in Rangliste, Statistik und Auswahl der anderen nie auftaucht. Spiele mit ihm werden nicht gespeichert. */
App.TEST = 'Testspieler';
App.testGame = function(){ var G = App.LF && App.LF.G; return !!G && G.p.some(function(p){ return p.n === App.TEST; }); };   /* sitzt an diesem Gerät im Spiel */
App.playerExists = function(n){ return n === App.TEST ? App.isAdmin || App.testGame() : App.D.players.some(function(p){ return p.Name === n; }); };
/* Namen zur Auswahl, alphabetisch; für den Admin mit Testspieler am Schluss */
App.names = function(){
  return App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); }).concat(App.isAdmin ? [App.TEST] : []);
};

 
App.store = (function(){
  function ls(){ try { return window.localStorage; } catch(e){ return null; } }
  function ss(){ try { return window.sessionStorage; } catch(e){ return null; } }
  function g(st, k){ try { return st ? st.getItem(k) : null; } catch(e){ return null; } }
  function s(st, k, v){
    try { if(!st) return; if(v === null || v === undefined || v === '') st.removeItem(k); else st.setItem(k, v); } catch(e){}
  }
  return {
    get:function(k){ var v = g(ls(), k); return v !== null ? v : g(ss(), k); },
    set:function(k, v){ s(ls(), k, v); s(ss(), k, v); },
    json:function(k, def){ try { var v = this.get(k); return v ? JSON.parse(v) : def; } catch(e){ return def; } },
    setJson:function(k, o){ this.set(k, o == null ? null : JSON.stringify(o)); },
    sget:function(k){ return g(ss(), k); },
    sset:function(k, v){ s(ss(), k, v); }
  };
})();

 
(function(){
  var EV = {};
  App.on = function(n, f){ (EV[n] = EV[n] || []).push(f); };
  App.emit = function(n){
    var a = Array.prototype.slice.call(arguments, 1);
    (EV[n] || []).forEach(function(f){ try { f.apply(null, a); } catch(e){ if(window.console) console.error(e); } });
  };
})();

 
App.busy = function(on, txt){ $('#load').style.display = on ? 'flex' : 'none'; if(txt) $('#loadtxt').textContent = txt; };
App.sync = function(txt){ $('#sync').style.display = App.pending > 0 ? 'flex' : 'none'; if(txt) $('#synctxt').textContent = txt; };
App.toast = function(m, sticky){
  var t = $('#toast');
  t.innerHTML = '<span></span><button type="button" aria-label="Schliessen">✕</button>';
  t.firstChild.textContent = m;
  t.lastChild.onclick = function(){ t.style.display = 'none'; };
  t.style.display = 'flex';
  clearTimeout(App.toast._t);
  if(!sticky) App.toast._t = setTimeout(function(){ t.style.display = 'none'; }, 6000);
};

 
/* Ruft eine Funktion der Datenschicht auf (App.api, siehe AppData.js). Gleiche Form wie früher google.script.run. */
App.api = App.api || {};
App.call = function(fn, args, ms){
  return new Promise(function(res, rej){
    var done = false;
    var t = setTimeout(function(){
      if(done) return; done = true;
      rej(new Error('Zeitüberschreitung: Der Server hat nicht geantwortet.'));
    }, ms || 30000);
    function ok(d){ if(done) return; done = true; clearTimeout(t); res(d); }
    function bad(e){ if(done) return; done = true; clearTimeout(t); rej(e instanceof Error ? e : new Error(App.err(e))); }
    var f = App.api[fn];
    if(typeof f !== 'function') return bad(new Error('„' + fn + '“ ist in dieser Version noch nicht verfügbar.'));
    Promise.resolve().then(function(){ return f.apply(null, args || []); }).then(ok, bad);
  });
};
function appFail(e, prefix){
  var m = App.err(e);
  App.toast((prefix || '') + m, true);
  if(/PIN/.test(m) && App.logout) App.logout(true);
  return m;
}
 
App.save = function(fn, args, txt, ms){
  App.busy(true, txt || 'Speichere …');
  return App.call(fn, args, ms || 60000).then(function(d){
    App.busy(false);
    if(d && Array.isArray(d.players)) App.setData(d);
    return d;
  }, function(e){
    App.busy(false);
    if(/Zeitüberschreitung/.test(appFail(e))) App.reload();
    return null;
  });
};
 
App.bg = function(fn, args, optimistic, ms){
  App.pending++; App.sync('Speichere …');
  try { if(optimistic) optimistic(); } catch(e){ if(window.console) console.error(e); }
  return App.call(fn, args, ms || 60000).then(function(d){
    App.pending--; App.sync();
    if(d && Array.isArray(d.players) && App.pending === 0) App.setData(d);
    return d;
  }, function(e){
    App.pending--; App.sync();
    appFail(e, 'Speichern fehlgeschlagen: ');
    App.reload();
    return null;
  });
};
App.reload = function(){
  App.pending++; App.sync('Aktualisiere …');
  return App.call('refreshStartData', [], 60000).then(function(d){
    App.pending--; App.sync();
    if(App.pending === 0) App.setData(d);
    App.emit('reloaded');
  }, function(e){
    App.pending--; App.sync();
    App.toast('Aktualisieren fehlgeschlagen: ' + App.err(e), true);
  });
};
window.onbeforeunload = function(e){ if(App.pending > 0){ e.preventDefault(); e.returnValue = ''; return ''; } };

 
App.setData = function(d){
  if(!d || !Array.isArray(d.players)) return;
  var D = App.D;
  ['players', 'decks', 'games', 'participants'].forEach(function(k){ D[k] = d[k] || []; });
  ['votes', 'turns', 'damage'].forEach(function(k){ if(Array.isArray(d[k])) D[k] = d[k]; });
  if(d.lists && typeof d.lists === 'object') D.lists = d.lists;
  if(d.avatars && typeof d.avatars === 'object') D.avatars = d.avatars;
  ['packs', 'frames', 'bonus', 'gifts', 'presents'].forEach(function(k){ if(d[k] && typeof d[k] === 'object') D[k] = d[k]; });
  App.dataReady = true;
  App.emit('data');
  if(App.invalidate) App.invalidate();
};

 
/* Zurück-Taste (Android/Browser) schliesst Fenster, Blätter und Ansichten über den Browser-Verlauf */
App.layers = (function(){
  /* at = Tiefe des aktuellen Verlaufseintrags, skip = eigene Rücksprünge, deren popstate ignoriert wird */
  var L = [], ok = !!(window.history && history.pushState), skip = 0, at = 0, timer = 0;
  /* Überzählige Verlaufseinträge in einem Schritt entfernen (mehrere Fenster gleichzeitig zu = nur ein Rücksprung) */
  function settle(){
    timer = 0;
    if(at <= L.length) return;
    var k = at - L.length; at = L.length; skip++;
    try { history.go(-k); } catch(e){ skip--; }
  }
  if(ok){
    try { history.replaceState({d:0}, ''); } catch(e){}
    window.addEventListener('popstate', function(e){
      var d = (e && e.state && e.state.d) || 0;
      if(skip > 0){ skip--; return; }
      at = d;
      /* erst alle herausnehmen, dann schliessen: eine Ebene darf sich dabei neu anlegen (Rückfrage „Lobby schliessen?“) */
      var gone = [];
      while(L.length > d) gone.push(L.pop());
      gone.forEach(function(x){ try { x.close(); } catch(er){} });
    });
  }
  return {
    push:function(id, close){
      L = L.filter(function(x){ return x.id !== id; });
      L.push({id:id, close:close});
      /* gerade ein anderes Fenster geschlossen (at noch höher): dessen Eintrag weiterverwenden */
      if(ok && at < L.length) try { history.pushState({d:L.length}, ''); at = L.length; } catch(e){}
    },
    drop:function(id){
      var n = L.length;
      L = L.filter(function(x){ return x.id !== id; });
      /* Per Knopf geschlossen: den Verlaufseintrag wieder entfernen. Sonst sammeln sich leere Einträge an,
         und Zurück-Wischen zeigt kurz das zuletzt geschlossene Fenster. */
      if(ok && n !== L.length && at > L.length && !timer) timer = setTimeout(settle, 0);
    },
    top:function(){ return L.length ? L[L.length - 1].id : null; },
    closeTop:function(){ var x = L[L.length - 1]; if(x){ x.close(); return true; } return false; }
  };
})();
document.addEventListener('keydown', function(e){ if(e.key === 'Escape') App.layers.closeTop(); });

 
App.sheet = (function(){
  var o = {}, open = false;
  function size(){
    var f = $('#sheet .shf'), rot = o.rot || 0, side = Math.abs(rot) === 90, W = window.innerWidth, H = window.innerHeight;
    f.style.width = (side ? H : W) + 'px';
    f.style.height = (side ? W : H) + 'px';
    f.style.transform = 'translate(-50%,-50%) rotate(' + rot + 'deg)';
    f.classList.toggle('side', side);   /* seitlich gedreht: wenig Höhe, z. B. Schaden-Fenster zweispaltig */
  }
  function head(){
    return '<div class="shd"><span class="grab"></span>' +
      (o.rotBtn ? '<button type="button" class="shx" data-shrot="1" aria-label="Drehen">⟳</button>' : '') +
      '<button type="button" class="shx" data-shx="1" aria-label="Schliessen">✕</button></div>';
  }
  var api = {
     
    open:function(html, opt){
      var box = $('#sheetbox'), keep = open && opt && o.key && opt.key === o.key;
      var y = keep ? box.scrollTop : 0, rot = keep && opt.rot === undefined ? o.rot : undefined;
      o = opt || {};
      if(rot !== undefined) o.rot = rot;
      box.innerHTML = head() + html;
      if(!open){ open = true; $('#sheet').classList.add('on'); App.layers.push('sheet', function(){ api.close(); }); }
      size();
      box.scrollTop = y;
      return box;
    },
    /* close(true) = ohne Rückfrage. opt.guard() kann das Schliessen verhindern (Rückgabe false) */
    close:function(force){
      if(!open) return;
      if(force !== true && o.guard){
        var stay = false;
        try { stay = o.guard() === false; } catch(e){}
        if(stay){
          /* Zurück-Taste hat den Eintrag schon verbraucht: danach (nicht mitten im popstate) neu anlegen */
          setTimeout(function(){ if(open && App.layers.top() !== 'sheet') App.layers.push('sheet', function(){ api.close(); }); }, 0);
          return;
        }
      }
      open = false;
      $('#sheet').classList.remove('on');
      $('#sheetbox').innerHTML = '';
      var cb = o.onClose; o = {};
      App.layers.drop('sheet');
      if(cb) try { cb(); } catch(e){}
    },
    isOpen:function(){ return open; },
    key:function(){ return open ? o.key : null; },
    rot:function(r){ if(r === undefined) return o.rot || 0; o.rot = r; size(); },
    box:function(){ return $('#sheetbox'); }
  };
  window.addEventListener('resize', function(){ if(open) size(); });
  document.addEventListener('click', function(e){
    if(!e.target.closest) return;
    if(e.target.closest('[data-shx]')) return api.close();
    if(e.target.closest('[data-shrot]')){ var q = [0, -90, 180, 90]; api.rot(q[(q.indexOf(o.rot || 0) + 1) % 4]); return; }
    if(open && (e.target.id === 'sheet' || (e.target.classList && e.target.classList.contains('shf')))) api.close();
  });
   
  var s = null, sc = null;
  document.addEventListener('touchstart', function(e){
    s = null; sc = $('#sheetbox');
    if(!open || e.touches.length !== 1 || !sc.contains(e.target)) return;
    if(e.target.closest('input,textarea,select')) return;
    var t = e.touches[0];
    s = {x:t.clientX, y:t.clientY, ok:!!e.target.closest('.shd') || sc.scrollTop <= 0, drag:false, dy:0};
  }, {passive:true});
  document.addEventListener('touchmove', function(e){
    if(!s || !s.ok) return;
    var t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y, r = (o.rot || 0) * Math.PI / 180;
    var ly = -dx * Math.sin(r) + dy * Math.cos(r), lx = dx * Math.cos(r) + dy * Math.sin(r);
    if(!s.drag){
      if(Math.abs(ly) < 8 && Math.abs(lx) < 8) return;
      if(ly > 0 && ly > Math.abs(lx)) s.drag = true; else { s = null; return; }
    }
    e.preventDefault();
    s.dy = Math.max(0, ly);
    sc.style.transition = 'none';
    sc.style.transform = 'translateY(' + s.dy + 'px)';
  }, {passive:false});
  function end(){
    if(!s) return;
    var d = s.drag, dy = s.dy; s = null;
    if(!d) return;
    sc.style.transition = 'transform .2s ease-out';
    if(dy > 90){
      sc.style.transform = 'translateY(100%)';
      setTimeout(function(){ sc.style.transition = ''; sc.style.transform = ''; api.close(); }, 180);
    } else {
      sc.style.transform = '';
      setTimeout(function(){ sc.style.transition = ''; }, 220);
    }
  }
  document.addEventListener('touchend', end, {passive:true});
  document.addEventListener('touchcancel', end, {passive:true});
  return api;
})();

 
App.modal = {
  open:function(html){
    $('#modalbox').innerHTML = html;
    $('#modal').classList.add('on');
    App.layers.push('modal', function(){ App.modal.close(); });
    return $('#modalbox');
  },
  close:function(){
    if(!$('#modal').classList.contains('on')) return;
    $('#modal').classList.remove('on');
    $('#modalbox').innerHTML = '';
    App.layers.drop('modal');
  },
  isOpen:function(){ return $('#modal').classList.contains('on'); }
};
App.confirm = function(text, onYes, yesLabel){
  var b = App.sheet.open('<h2>Bitte bestätigen</h2><p class="mut">' + esc(text) + '</p>' +
    '<div class="form"><button type="button" class="btn" data-cy="1">' + esc(yesLabel || 'Ja, ausführen') + '</button>' +
    '<button type="button" class="btn sec" data-shx="1">Abbrechen</button></div>', {key:'confirm'});
  b.querySelector('[data-cy]').onclick = function(){ App.sheet.close(); onYes(); };
};
