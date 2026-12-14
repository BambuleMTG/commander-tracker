(function(){

   
  App.pcard(12, function(){
    if(!App.isAdmin) return '';
    return '<div class="card"><h2>Spieler hinzufügen</h2><div class="form">' +
      '<input id="pn" placeholder="Name" style="flex:1" autocomplete="off"><button type="button" class="btn" data-ad="add">Hinzufügen</button></div></div>';
  }, function(sec){
    var i = $('#pn', sec);
    if(i) i.onkeydown = function(e){ if(e.key === 'Enter') addPlayer(); };
  });
  function addPlayer(){
    var n = ($('#pn') || {}).value; n = String(n || '').trim();
    if(!n) return App.toast('Bitte einen Namen eingeben');
    App.save('addPlayer', [App.PIN, n], 'Speichere …').then(function(d){ if(d) App.toast('„' + n + '“ angelegt ✓'); });
  }

   
  App.pcard(14, function(){
    if(!App.isAdmin) return '';
    var names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    return '<div class="card"><h2>' + App.ic('wrench') + ' Spieler verwalten</h2>' + (names.map(function(n){
      var v = App.S.P[n] || App.mk(), dc = App.D.decks.filter(function(d){ return d.Owner === n; }).length;
      return '<div class="fdrow"><div class="fdn">' + App.pname(n) + '<div class="mut" style="font-size:12px">' + v.games + ' Spiele · ' + dc + ' Decks</div></div>' +
        '<button type="button" class="lnk" data-ad="ren" data-n="' + esc(n) + '">' + App.ic('pencil') + ' Umbenennen</button>' +
        (!v.games && !dc ? '<button type="button" class="del" data-ad="del" data-n="' + esc(n) + '" aria-label="Löschen">' + App.ic('trash','cur') + '</button>' : '') + '</div>';
    }).join('') || '<div class="empty">Keine Spieler.</div>') +
      '<div class="hint" style="margin:10px 0 0">Umbenennen passt Spiele, Decks, Bewertungen, Zugzeiten und Schaden an. ' +
      'Löschen geht nur bei Spielern ohne Spiele und ohne Decks.</div></div>';
  });
  function rename(old){
    var box = App.modal.open('<h2>Spieler umbenennen</h2><div class="form-row"><input id="adnew" value="' + esc(old) + '" style="width:100%" autocomplete="off"></div>' +
      '<div class="hint">Bitte nicht umbenennen, während ein Lebenszähler läuft.</div>' +
      '<div class="form"><button type="button" class="btn" id="adok">Umbenennen</button><button type="button" class="btn sec" id="adno">Abbrechen</button></div>');
    var inp = $('#adnew', box); inp.focus(); inp.select();
    $('#adno', box).onclick = function(){ App.modal.close(); };
    function go(){
      var neu = inp.value.trim().replace(/\s+/g, ' ');
      if(!neu || neu === old) return App.toast('Bitte einen neuen Namen eingeben');
      App.modal.close();
      App.save('renamePlayer', [App.PIN, old, neu], 'Benenne um …').then(function(d){
        if(!d) return;
        if(App.store.get('ct_me') === old) App.store.set('ct_me', neu);
        App.toast('„' + old + '“ heisst jetzt „' + neu + '“ ✓');
        App.reload();
      });
    }
    $('#adok', box).onclick = go;
    inp.onkeydown = function(e){ if(e.key === 'Enter') go(); };
  }
  function del(n){
    App.confirm('Spieler „' + n + '“ wirklich löschen?', function(){
      App.save('deletePlayer', [App.PIN, n], 'Lösche …').then(function(d){ if(d){ App.toast('Spieler gelöscht ✓'); App.reload(); } });
    }, 'Löschen');
  }

   
  /* Backup: ganze Datenbank als JSON-Datei herunterladen (lässt sich in der Firebase-Konsole wieder importieren).
     Das automatische wöchentliche Backup ins Google Sheet kommt mit den Apps-Script-Helfern (Etappe 4). */
  function bkText(){
    var last = App.store.get('ct_bk');
    return 'Letztes Backup auf diesem Gerät: <b>' + (last ? new Date(last).toLocaleString('de-DE', {dateStyle:'medium', timeStyle:'short'}) : 'noch keins') + '</b><br>' +
      'Die Datei enthält alle Spiele, Decks, Decklisten, Bewertungen, Zugzeiten und Schaden. ' +
      'Wiederherstellen: Firebase-Konsole → Realtime Database → ⋮ → JSON importieren.<br>' +
      '<span class="mut">Automatisches Backup: kommt in Etappe 4.</span>';
  }
  App.pcard(16, function(){
    if(!App.isAdmin) return '';
    return '<div class="card"><h2>' + App.ic('save') + ' Backup</h2><div class="mut" id="bkinfo" style="font-size:13px">' + bkText() + '</div>' +
      '<div class="form" style="margin-top:12px"><button type="button" class="btn sec" data-ad="bk">' + App.ic('save') + ' Backup jetzt erstellen</button></div></div>';
  });
  function backup(){
    App.busy(true, 'Erstelle Backup …');
    App.call('exportAll', [], 120000).then(function(r){
      App.busy(false);
      var now = new Date(), name = 'commander-tracker-backup-' + App.u.today() + '.json';
      r.meta = Object.assign({}, r.meta, {backup:now.toISOString()});
      var url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 1)], {type:'application/json'}));
      var a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click();
      setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 1000);
      App.store.set('ct_bk', now.toISOString());
      var el = $('#bkinfo'); if(el) el.innerHTML = bkText();
      App.toast('Backup erstellt ✓ (' + name + ')');
    }, function(e){ App.busy(false); App.toast(App.err(e), true); });
  }

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-ad]');
    if(!b || !App.isAdmin) return;
    var k = b.getAttribute('data-ad'), n = b.getAttribute('data-n');
    if(k === 'add') addPlayer();
    else if(k === 'ren') rename(n);
    else if(k === 'del') del(n);
    else if(k === 'bk') backup();
  });
})();
