(function(){
  var FIL = '', LIMIT = 30;

  function fdate(d){ d = String(d || ''); return d.length >= 10 ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : d; }
   
  function deltas(){
    var S = App.S, out = {};
    Object.keys(S.P).forEach(function(n){
      var prev = 1000;
      S.P[n].hist.forEach(function(h){ (out[h.gi] = out[h.gi] || {})[n] = h.elo - prev; prev = h.elo; });
    });
    return out;
  }
  function card(g, dl){
    var ps = (App.S.byGame[g.GameID] || []).slice().sort(function(a, b){ return a.Seat - b.Seat; }), gp = App.gamePlaces(ps);
    var rows = ps.map(function(p, i){ return {p:p, pl:gp.places[i]}; }).sort(function(a, b){ return a.pl - b.pl || a.p.Seat - b.p.Seat; });
    var draw = rows.some(function(r){ return r.p.Result === 'draw'; }), dur = App.gameDur(g.GameID);
    return '<div class="hg" data-gd="' + esc(g.GameID) + '"><div class="hgh"><div class="ht">' + esc(fdate(g.Date)) + '<small>' + ps.length + ' Spieler' +
      (g.Rounds ? ' · ' + esc(g.Rounds) + ' Runden' : '') + (dur ? ' · ' + App.ic('clock') + ' ' + App.gdur(dur) : '') + (draw ? ' · Unentschieden' : '') + '</small></div><span class="hgo">Details ›</span>' +
      (App.isAdmin ? '<button type="button" class="ico" data-h="edit" data-id="' + esc(g.GameID) + '" title="Bearbeiten">' + App.ic('pencil') + '</button>' +
        '<button type="button" class="ico" data-h="del" data-id="' + esc(g.GameID) + '" title="Löschen">' + App.ic('trash') + '</button>' : '') + '</div>' +
      rows.map(function(r){
        var p = r.p, d = App.deck(p.DeckID), de = dl[p.Player];
        var medal = gp.known ? App.place(r.pl) : (p.Result === 'win' || p.Result === 'draw' ? App.ic('trophy') : '');
        return '<div class="hp"><span class="pl">' + medal + '</span><span class="nm">' + App.pname(p.Player) +
          '<small>' + esc(d ? d.Name : '(gelöschtes Deck)') + ' · Sitz ' + esc(p.Seat) + '</small></span>' +
          (de !== undefined ? '<span class="de ' + (de >= 0 ? 'pos' : 'neg') + '">' + (Math.round(de) >= 0 ? '+' + Math.round(de) : '−' + Math.abs(Math.round(de))) + '</span>' : '') + '</div>';
      }).join('') + (g.Notes ? '<div class="hnote">' + App.ic('notes') + ' ' + esc(g.Notes) + '</div>' : '') + '</div>';
  }
  function render(sec){
    var S = App.S, dl = deltas();
    var list = S.games.map(function(g, gi){ return {g:g, gi:gi}; }).reverse();
    if(FIL) list = list.filter(function(x){ return (S.byGame[x.g.GameID] || []).some(function(p){ return p.Player === FIL; }); });
    var names = App.D.players.map(function(p){ return p.Name; }).sort(function(a, b){ return a.localeCompare(b); });
    var h = '<div class="hfil"><select id="hfil"><option value="">Alle Spieler</option>' + names.map(function(n){
      return '<option' + (n === FIL ? ' selected' : '') + '>' + esc(n) + '</option>';
    }).join('') + '</select><span class="mut" style="font-size:13px">' + list.length + (list.length === 1 ? ' Spiel' : ' Spiele') + '</span></div>';
    h += list.length
      ? '<div class="hlist">' + list.slice(0, LIMIT).map(function(x){ return card(x.g, dl[x.gi] || {}); }).join('') + '</div>'
      : '<div class="card"><div class="empty">Noch keine Spiele.</div></div>';
    if(list.length > LIMIT) h += '<button type="button" class="btn sec" data-h="more" style="width:100%;margin-top:12px">Weitere ' +
      Math.min(30, list.length - LIMIT) + ' laden</button>';
    sec.innerHTML = h;
    var s = $('#hfil', sec);
    s.onchange = function(){ FIL = s.value; LIMIT = 30; App.refreshTab('hist'); };
  }
  function del(id){
    App.confirm('Dieses Spiel wirklich löschen? Zugzeiten und Schaden des Spiels werden mit gelöscht.', function(){
      App.busy(true, 'Lösche …');
      App.call('deleteGame', [App.PIN, id], 60000).then(function(){
        App.busy(false); App.toast('Spiel gelöscht ✓'); App.reload();
      }, function(e){
        App.busy(false); var m = App.err(e); App.toast(m, true); if(/PIN/.test(m)) App.logout(true);
      });
    }, 'Löschen');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#t-hist [data-h]');
    if(!b) return;
    var k = b.getAttribute('data-h'), id = b.getAttribute('data-id');
    if(k === 'more'){ LIMIT += 30; App.refreshTab('hist'); }
    else if(k === 'edit' && App.isAdmin) App.editGame(id);
    else if(k === 'del' && App.isAdmin) del(id);
  });
  App.tab('hist', {render:render});
})();
