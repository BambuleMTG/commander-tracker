(function(){
  var LF = App.LF, H = LF.hooks;
  var DMG = null, LAST = {};
  var life = $('#life');

   
  var svg = document.createElement('div');
  svg.id = 'dline';
  svg.innerHTML = '<svg width="100%" height="100%"><defs><marker id="dar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" ' +
    'markerHeight="4" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>' +
    '<line id="dl" stroke="currentColor" stroke-width="9" stroke-linecap="round" marker-end="url(#dar)"/>' +
    '<circle id="dc" r="12" fill="currentColor"/></svg>';
  document.body.appendChild(svg);

   
  H.hub.push(function(){
    return (LF.G && LF.G.p.length >= 3) ? '<div class="lall" role="button" aria-label="Alle Gegner treffen">' + App.ic('target','cur') + ' Alle</div>' : '';
  });
  H.player.push(function(i){
    return '<button type="button" class="opt add" data-dm="open|' + i + '">' + App.ic('burst','cur') + ' Schaden an Gegner austeilen</button>';
  });
  H.setup.push(function(){
    return '<div class="hint">' + App.ic('burst') + ' Schaden zuweisen: Finger von deiner Kachel zur Kachel des Gegners ziehen.</div>';
  });
  H.reopen.dmg = function(){ if(DMG) sheet(); };

   
  var DR = null;
  function tileAt(x, y){ var e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('#life .lt') : null; }
  function allAt(x, y){ var e = document.elementFromPoint(x, y); return !!(e && e.closest && e.closest('#life .lall')); }
  function clear(){
    svg.style.display = 'none';
    life.classList.remove('dragall');
    $$('#life .dsrc,#life .dtgt,#life .lall.hot').forEach(function(e){ e.classList.remove('dsrc', 'dtgt', 'hot'); });
  }
  life.addEventListener('pointerdown', function(e){
    DR = null;
    var G = LF.G;
    if(!G || G.win || G.mul || (G.pauseAt && !G.pauseAuto) || !e.target.closest) return;
    if(e.target.closest('button:not([data-rgd]),.lhub,#lov')) return;
    var t = e.target.closest('.lt'); if(!t) return;
    var from = +t.getAttribute('data-i');
    if(G.p[from].out) return;
    var r = t.getBoundingClientRect();
    DR = {from:from, id:e.pointerId, sx:e.clientX, sy:e.clientY, cx:r.left + r.width / 2, cy:r.top + r.height / 2, on:false, t:t};
  }, true);
  life.addEventListener('pointermove', function(e){
    if(!DR || e.pointerId !== DR.id) return;
    if(!DR.on){
      if(Math.hypot(e.clientX - DR.sx, e.clientY - DR.sy) < 34) return;
      DR.on = true;
      svg.style.color = App.pcolor(LF.G.p[DR.from].n);
      svg.style.display = 'block';
      var c = $('#dc'); c.setAttribute('cx', DR.cx); c.setAttribute('cy', DR.cy);
      DR.t.firstChild.classList.add('dsrc');
      if($('#life .lall')) life.classList.add('dragall');
    }
    var l = $('#dl');
    l.setAttribute('x1', DR.cx); l.setAttribute('y1', DR.cy);
    l.setAttribute('x2', e.clientX); l.setAttribute('y2', e.clientY);
    $$('#life .dtgt').forEach(function(x){ x.classList.remove('dtgt'); });
    var a = $('#life .lall'), onAll = allAt(e.clientX, e.clientY);
    if(a) a.classList.toggle('hot', onAll);
    var tg = onAll ? null : tileAt(e.clientX, e.clientY);
    if(tg && tg !== DR.t) tg.firstChild.classList.add('dtgt');
  }, true);
  life.addEventListener('pointerup', function(e){
    if(!DR || e.pointerId !== DR.id) return;
    var d = DR; DR = null;
    if(!d.on) return;
    var onAll = allAt(e.clientX, e.clientY), tg = onAll ? null : tileAt(e.clientX, e.clientY);
    clear();
    if(onAll) return start(d.from, null, true);
    if(tg){ var to = +tg.getAttribute('data-i'); if(to !== d.from) start(d.from, to, false); }
  }, true);
  life.addEventListener('pointercancel', function(){ DR = null; clear(); }, true);

   
  function start(from, to, all){
    var G = LF.G; if(!G || !G.p[from]) return;
    var opp = LF.alive().filter(function(j){ return j !== from; });
    if(!opp.length) return App.toast('Kein Gegner mehr im Spiel.');
    if(to === null || to === undefined) to = opp[0];
    var last = LAST[from] || {n:1, k:'dmg', ll:false, px:0};
    var k = last.k;
    if(k.indexOf('cmd') === 0 && !LF.sources(from)[+k.slice(3)]) k = 'dmg';
    DMG = {from:from, to:to, n:last.n, k:k, ll:last.ll, px:last.px ? Math.min(99, last.n) : 0, all:!!all};
    sheet();
  }
  function label(){
    var G = LF.G, tg = LF.targets(DMG.from, DMG), n = DMG.n;
    var what = DMG.k === 'poi' ? n + (n === 1 ? ' Gift-Marke' : ' Gift-Marken') : DMG.k.indexOf('cmd') === 0 ? n + ' Commander-Schaden' : '−' + n + ' Leben';
    if(DMG.px && DMG.k !== 'poi') what += ' + ' + DMG.px + ' Gift';
    return what + (DMG.all ? ' für ' + tg.length + ' Gegner' : ' für ' + G.p[DMG.to].n) + (DMG.ll && DMG.k !== 'poi' ? ' · Lifelink' : '');
  }
  function sheet(){
    var G = LF.G; if(!G || !DMG) return;
    var a = G.p[DMG.from], t = G.p[DMG.to], tg = LF.targets(DMG.from, DMG), srcs = LF.sources(DMG.from);
    var nem = App.nemesisOf ? App.nemesisOf(a.n) : null, nemT = App.nemesisOf ? App.nemesisOf(t.n) : null;
    function ic(key, icon, lbl, cls, on){
      return '<button type="button" class="dm2i' + (cls ? ' ' + cls : '') + (on ? ' on' : '') + '" data-dm="' + key + '">' +
        icon + '<small>' + esc(lbl) + '</small></button>';
    }
    var note = (!DMG.all && nem === t.n) ? '<small>' + App.ic('nemesis','cur') + ' Erzfeind</small>' : (!DMG.all && nemT === a.n) ? '<small class="v">' + App.ic('target','cur') + ' Du bist sein Erzfeind</small>' : '';
    var h = '<div class="dm2h">' + App.ic('burst') + ' ' + esc(a.n) + ' → ' + (DMG.all ? 'alle Gegner' : esc(t.n)) + note + '</div>' +
      '<div class="dm2n"><button type="button" data-dmn="-1" aria-label="weniger">−</button><b>' + DMG.n + '</b>' +
      '<button type="button" data-dmn="1" aria-label="mehr">+</button></div>' +
      '<div class="dm2seg"><button type="button"' + (DMG.k !== 'poi' ? ' class="on"' : '') + ' data-dm="k|dmg">' + App.ic('hurt','cur') + ' Schaden</button>' +
      '<button type="button"' + (DMG.k === 'poi' ? ' class="on"' : '') + ' data-dm="k|poi">' + App.ic('flask','cur') + ' Gift-Marken</button></div>' +
      '<div class="dm2row">' + (DMG.k === 'poi' ? '' : ic('k|dmg', App.ic('hurt'), 'Schaden', '', DMG.k === 'dmg') +
      srcs.map(function(s, si){
        var lbl = srcs.length > 1 ? s.replace(/^.*\(/, '').replace(/\)$/, '') : 'Commander';
        return ic('k|cmd' + si, App.ic('swords'), lbl, '', DMG.k === 'cmd' + si);
      }).join('') + '<span class="dm2sep"></span>' +
      ic('px', App.ic('flask'), '+Gift', 'px', !!DMG.px) +
      ic('ll', App.ic('drop'), DMG.ll ? '+' + (DMG.n * tg.length) : 'Lifelink', 'll', DMG.ll)) +
      (G.p.length >= 3 ? (DMG.k === 'poi' ? '' : '<span class="dm2sep"></span>') + ic('all', App.ic('target'), 'Alle', 'tg', DMG.all) : '') +
      (DMG.px && DMG.k !== 'poi' ? '<div class="dm2p">' + App.ic('flask') + '<span>dazu Gift-Marken</span><button type="button" data-dm="pd|-1" aria-label="weniger Gift">−</button><b>' + DMG.px + '</b><button type="button" data-dm="pd|1" aria-label="mehr Gift">+</button></div>' : '') + '</div>' +
      '<div class="dm2t' + (DMG.all ? ' off' : '') + '"><span>Ziel:</span>' + G.p.map(function(p, j){
        if(j === DMG.from) return '';
        return '<button type="button" data-dm="to|' + j + '"' + (!DMG.all && j === DMG.to ? ' class="on"' : '') + '>' + esc(p.n) + (p.out ? ' ' + App.ic('skull','cur') : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="dm2go"><button type="button" class="btn" data-dm="go">' + esc(label()) + '</button></div>';
    LF.open('dmg', DMG.from, h);
  }
  function inPlace(){
    if(DMG.px) DMG.px = Math.min(99, DMG.n);   /* Gift folgt dem Schaden */
    var nb = $('#sheetbox .dm2n b'); if(nb) nb.textContent = DMG.n;
    var pb = $('#sheetbox .dm2p b'); if(pb) pb.textContent = DMG.px;
    var go = $('#sheetbox .dm2go .btn'); if(go) go.textContent = label();
    var ll = $('#sheetbox .dm2i.ll small'); if(ll && DMG.ll) ll.textContent = '+' + (DMG.n * LF.targets(DMG.from, DMG).length);
  }
  function apply(){
    var d = DMG; if(!d) return;
    if(!LF.targets(d.from, d).length) return App.toast('Kein Ziel mehr im Spiel.');
    LAST[d.from] = {n:d.n, k:d.k, ll:d.ll, px:d.px};
    DMG = null;
    App.sheet.close();
    LF.deal(d.from, {to:d.to, all:d.all, n:d.n, k:d.k, ll:d.ll, px:d.k === 'poi' ? 0 : d.px});
  }

   
  var HOLD = null, SKIP = false;
  function stop(){ if(!HOLD) return; clearTimeout(HOLD.t); clearInterval(HOLD.r); if(HOLD.held) SKIP = true; HOLD = null; }
  document.addEventListener('pointerdown', function(e){
    var b = e.target.closest && e.target.closest('#sheetbox [data-dmn]');
    if(!b || !DMG) return;
    stop(); SKIP = false;
    try { b.setPointerCapture(e.pointerId); } catch(x){}
    var d = +b.getAttribute('data-dmn');
    HOLD = {held:false};
    HOLD.t = setTimeout(function(){
      if(!HOLD) return;
      HOLD.held = true;
      var c = 0;   /* Halten = 10er-Schritte wie beim Leben */
      var step = function(){
        if(!HOLD || !DMG || !document.body.contains(b) || ++c > 100) return stop();
        DMG.n = Math.max(1, Math.min(999, DMG.n + 10 * d));
        inPlace();
        try { if(navigator.vibrate) navigator.vibrate(8); } catch(x){}
      };
      step(); HOLD.r = setInterval(step, 600);
    }, 450);
  }, true);
  ['pointerup', 'pointercancel', 'lostpointercapture', 'touchend', 'touchcancel'].forEach(function(ev){ document.addEventListener(ev, stop, true); });
  window.addEventListener('blur', stop);
  document.addEventListener('contextmenu', function(e){ if(e.target.closest && e.target.closest('[data-dmn]')) e.preventDefault(); }, true);

   
  document.addEventListener('click', function(e){
    if(!e.target.closest || !LF.G) return;
    if(e.target.closest('#life .lall')) return App.toast('Ziehe von deiner Kachel auf „Alle“, um alle Gegner zu treffen.');
    var n = e.target.closest('#sheetbox [data-dmn]');
    if(n && DMG){
      if(SKIP){ SKIP = false; return; }
      DMG.n = Math.max(1, Math.min(999, DMG.n + (+n.getAttribute('data-dmn'))));
      return inPlace();
    }
    var b = e.target.closest('[data-dm]'); if(!b) return;
    var v = b.getAttribute('data-dm').split('|'), k = v[0];
    if(k === 'open') return start(+v[1], null, false);
    if(!DMG) return;
    if(k === 'k'){ DMG.k = v[1]; if(DMG.k === 'poi') DMG.ll = false; }
    else if(k === 'to'){ DMG.to = +v[1]; DMG.all = false; }
    else if(k === 'all') DMG.all = !DMG.all;
    else if(k === 'll') DMG.ll = !DMG.ll;
    else if(k === 'px') DMG.px = DMG.px ? 0 : Math.min(99, DMG.n);
    else if(k === 'pd') DMG.px = Math.max(1, Math.min(99, DMG.px + (+v[1])));
    else if(k === 'go') return apply();
    sheet();
  });

  App.on('lifeHide', function(){ DMG = null; DR = null; clear(); stop(); });
})();
