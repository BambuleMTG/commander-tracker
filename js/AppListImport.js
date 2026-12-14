(function(){
  var L = App.L, C = App.C;

  function prow(k, v){ return '<div class="prow"><b>' + k + '</b><span>' + v + '</span></div>'; }

   
  App.openImport = function(id, prefill){
    var d = App.deck(id); if(!d) return;
    var box = App.modal.open('<h2>Deckliste für ' + esc(d.Name) + '</h2>' +
      '<div class="hint">Text-Export aus Manabox, Moxfield, Archidekt, Arena oder MTGO. Überschriften wie „Commander“, „Deck“ oder „// COMMANDER“ ' +
      'werden erkannt. Fehlt der Commander, kannst du ihn in der Vorschau wählen. Farben und Commander des Decks werden übernommen.</div>' +
      '<div class="form-row"><button type="button" class="btn sec" id="ilpick">' + App.ic('notes','cur') + ' Datei wählen</button>' +
      '<input type="file" id="ilfile" accept=".txt,text/plain" style="display:none"></div>' +
      '<div class="form-row"><textarea id="iltext" rows="9" placeholder="… oder Text hier einfügen"></textarea></div>' +
      '<div class="form"><button type="button" class="btn" id="ilgo">Prüfen</button><button type="button" class="btn sec" id="ilno">Abbrechen</button></div>');
    var ta = $('#iltext', box);
    if(prefill) ta.value = prefill;
    $('#ilno', box).onclick = function(){ App.modal.close(); };
    $('#ilpick', box).onclick = function(){ $('#ilfile', box).click(); };
    $('#ilfile', box).onchange = function(){
      var f = this.files && this.files[0]; if(!f) return;
      if(f.size > 200000) return App.toast('Die Datei ist zu gross.');
      var r = new FileReader();
      r.onload = function(){ ta.value = String(r.result || ''); };
      r.readAsText(f);
    };
    $('#ilgo', box).onclick = function(){
      var text = ta.value.trim(), parsed = L.parse(text);
      if(!parsed.entries.length) return App.toast('Keine Karten erkannt. Bitte den Text-Export einfügen.');
      if(text.length > 30000) return App.toast('Die Liste ist zu lang.');
      App.busy(true, 'Erkenne Karten …');
      L.resolve(parsed.entries).then(function(cards){
        return L.gcReady().then(function(){ App.busy(false); preview(id, text, parsed, cards, null, false); });
      }).catch(function(e){ App.busy(false); preview(id, text, parsed, null, e, false); });
    };
  };

   
  function preview(id, text, parsed, cards, err, manual){
    var d = App.deck(id); if(!d) return;
    if(cards && !manual){ var g = L.guessCmd(parsed, cards); if(g) cards = L.applyCmd(cards, g); }
    var ok = cards && cards.some(function(c){ return !c.miss; });
    var h = '<h2>Deckliste prüfen</h2>', colors = null, cmd = '', ana = null;

    if(ok){
      var dc = L.colors(cards);
      colors = dc.colors; cmd = L.cmdNames(cards); ana = L.analyze(cards, null);
      var tot = 0, miss = [], names = {}, dup = [];
      cards.forEach(function(c){
        if(c.sec !== 'main' && c.sec !== 'commander') return;
        tot += c.q;
        if(c.miss){ miss.push(c.n); return; }
        if(!/Basic/.test(c.t)) names[c.n] = (names[c.n] || 0) + c.q;
      });
      Object.keys(names).forEach(function(k){ if(names[k] > 1) dup.push(k); });
      var cur = cards.filter(function(c){ return c.sec === 'commander' && !c.miss; }).map(function(c){ return c.n; });
      var cands = [];
      cards.forEach(function(c){ if(L.cmdCandidate(c) && cands.indexOf(c.n) < 0) cands.push(c.n); });
      cur.forEach(function(n){ if(cands.indexOf(n) < 0) cands.push(n); });
      cands.sort(function(a, b){ return a.localeCompare(b); });
      function sel(idv, val, empty){
        return '<select id="' + idv + '" style="width:100%;margin-top:6px"><option value="">' + empty + '</option>' +
          cands.map(function(n){ return '<option value="' + esc(n) + '"' + (n === val ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select>';
      }
      var cnew = App.colorName(colors), cold = App.colorName(d.Colors);
      h += prow('Karten', tot + (tot !== 100 ? ' <span class="mut">(Commander hat normalerweise 100)</span>' : ' ✓'));
      h += prow('Commander', (cmd ? esc(cmd) : '<span style="color:var(--warn)">nicht erkannt, bitte unten wählen</span>') +
        sel('ipc1', cur[0] || '', cands.length ? '— Commander wählen —' : '— keine legendären Karten gefunden —') +
        sel('ipc2', cur[1] || '', '— kein Partner / Background —'));
      h += prow('Farben', (cnew ? esc(cnew) + ' ' : 'farblos ') + App.dots(colors) +
        ' <span class="mut">· bisher: ' + (cold ? esc(cold) : 'keine') + ' · aus ' + (dc.fromCmd ? 'dem Commander' : 'allen Karten') + '</span>');
      h += prow('Bracket', App.bk(ana.bracket) + ' ' + esc(ana.bname) + '<div class="mut" style="font-size:12px">' + esc(ana.reasons.join(' · ')) + '</div>');
      if(miss.length) h += prow('Nicht erkannt', esc(miss.join(', ')) + ' <span class="mut">(bleiben in der Liste)</span>');
      if(dup.length) h += prow('Doppelt', esc(dup.join(', ')));
      if(parsed.bad.length) h += prow('Übersprungen', esc(parsed.bad.slice(0, 5).join(' | ')) + (parsed.bad.length > 5 ? ' …' : ''));
      h += '<div class="hint" style="margin-top:12px">Combos werden beim Öffnen der Liste geprüft. Die KI-Beschreibung entsteht nach dem Speichern im Hintergrund.</div>';
    } else {
      h += '<div class="errtxt">' + (err ? 'Scryfall konnte nicht abgefragt werden: ' + esc(App.err(err)) : 'Keine Karte wurde bei Scryfall gefunden.') +
        '</div><div class="hint">Du kannst die Liste trotzdem speichern. Farben und Commander bleiben dann unverändert.</div>';
    }
    h += '<div class="form" style="margin-top:16px"><button type="button" class="btn" id="ipsave">' + (ok ? 'Speichern' : 'Trotzdem speichern') +
      '</button><button type="button" class="btn sec" id="ipback">Zurück</button></div>';

    var box = App.modal.open(h);
    if(ok){
      var pick = function(){
        var n = [$('#ipc1', box).value, $('#ipc2', box).value].filter(function(x, i, a){ return x && a.indexOf(x) === i; });
        preview(id, text, parsed, L.applyCmd(cards, n), null, true);
      };
      $('#ipc1', box).onchange = pick;
      $('#ipc2', box).onchange = pick;
    }
    $('#ipback', box).onclick = function(){ App.openImport(id, text); };
    $('#ipsave', box).onclick = function(){
      App.L.save(id, ok ? L.normText(parsed.entries, cards) : text, ok ? colors : null, cmd, ok ? cards : null, ana);
    };
  }

   
  L.save = function(id, text, colors, cmd, cards, ana){
    var meta = (cards && ana) ? L.meta(cards, ana, colors, cmd) : null;
    App.busy(true, 'Speichere Deckliste …');
    App.call('saveDecklistFast', [id, text, colors, cmd, meta], 60000).then(function(d){
      App.busy(false); App.modal.close();
      App.D.lists[id] = ana ? ana.bracket : (App.D.lists[id] || 0);
      if(cards) L.cache[id] = {text:text, cards:cards}; else delete L.cache[id];
      App.setData(d);
      App.toast('Deckliste gespeichert ✓');
      App.openList(id);
      if(meta && meta.names.length) L.describeBg(id, meta);
    }, function(e){ App.busy(false); App.toast('Speichern fehlgeschlagen: ' + App.err(e), true); });
  };
  L.describeBg = function(id, meta){
    App.pending++; App.sync('Erstelle Beschreibung …');
    App.call('describeLater', [id, meta], 90000).then(function(r){
      App.pending--; App.sync();
      if(r && r.desc) App.emit('desc', id, r);
    }, function(){ App.pending--; App.sync(); });
  };

   
  if(!App.openList) App.openList = function(){
    App.toast('Deckliste ist gespeichert. Die Ansicht kommt in Etappe 4b. Erneut hochladen geht über „Deckliste“ und dann ersetzen.');
  };
})();
