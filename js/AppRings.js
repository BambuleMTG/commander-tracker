/* Commander-Ringe: Anzeige auf den Kacheln, gemeinsam für Zähler (AppLife) und Handy (AppRoomClient).
   Rundes Commander-Bild je Angreifer, der Ring füllt sich bis 21, ab 15 rotes Leuchten. Zugeklappt nur die höchsten,
   darunter das Feld zum Aufklappen (genaue Werte). Gift = zehn Striche unter der Lebenszahl. */
(function(){
  var R = App.rings = {};

  /* cmd = {Quelle: Schaden}, pl = [{n, src:[…], art, art2}] → absteigend sortiert */
  R.list = function(cmd, pl){
    var map = {};
    pl.forEach(function(p){
      var s = p.src && p.src.length ? p.src : [p.n];
      s.forEach(function(k, i){
        var m = s.length > 1 ? String(k).match(/\(([^()]*)\)$/) : null;
        map[k] = {n:p.n, l:m ? m[1].replace(/\s+(the|of|der|die|das)\s.*$/i, '') : p.n, art:(i ? p.art2 : p.art) || ''};
      });
    });
    return Object.keys(cmd || {}).filter(function(k){ return cmd[k] > 0; }).map(function(k){
      var m = map[k] || {n:String(k).replace(/\s*\(.*\)$/, ''), l:k, art:''};
      return {n:m.n, l:m.l, art:m.art, v:cmd[k]};
    }).sort(function(a, b){ return b.v - a.v; });
  };
  function ring(e){
    return '<span class="rgr' + (e.v >= 15 ? ' hot' : '') + '" style="' + esc('--c:' + App.pcolor(e.n) + ';--q:' + Math.min(100, Math.round(e.v / 21 * 100)) + '%') + '"><i' +
      (e.art ? ' style="' + esc("background-image:url('" + e.art.replace(/'/g, '%27') + "')") + '"' : '') + '>' + (e.art ? '' : esc(e.n.charAt(0))) + '</i></span>';
  }
  function extra(p){
    var a = [];
    if(p.tax) a.push(['tax', 'Steuer', 2 * p.tax]);
    if(p.en) a.push(['bolt', 'Energie', p.en]);
    if(p.exp) a.push(['spark', 'Erfahrung', p.exp]);
    if(p.rad) a.push(['rad', 'Rad', p.rad]);
    return a;
  }
  function rows(l){
    return l.map(function(e){
      return '<span class="rgw" style="--c:' + App.pcolor(e.n) + '">' + ring(e) + '<em>' + esc(e.l) + '</em><b' + (e.v >= 15 ? ' class="dg"' : '') + '>' + e.v + '</b></span>';
    }).join('');
  }
  /* Rechte Seite der Kachel. o = {open, max, attr} */
  R.side = function(p, l, o){
    var x = extra(p); if(!l.length && !x.length) return '';
    var say = l.map(function(e){ return e.l + ' ' + e.v; }).concat(x.map(function(e){ return e[1] + ' ' + e[2]; })).join(', ');
    var h = '<button type="button" class="rgs' + (o.open ? ' open' : '') + '" data-rgd ' + o.attr + ' aria-expanded="' + !!o.open + '" aria-label="' + esc('Commander-Schaden und Zähler: ' + say) + '">';
    if(o.open) return h + rows(l) + x.map(function(e){ return '<span class="rgw x">' + App.ic(e[0]) + '<em>' + e[1] + '</em><b>' + e[2] + '</b></span>'; }).join('') + '<span class="rgm"><u></u></span></button>';
    var rest = l.length - o.max;
    return h + l.slice(0, o.max).map(ring).join('') + (l.length ? '<span class="rgm">' + (rest > 0 ? '+' + rest : '') + '<u></u></span>' : '') +
      x.map(function(e){ return '<span class="rgx">' + App.ic(e[0]) + e[2] + '</span>'; }).join('') + '</button>';
  };
  /* Gegner am Handy: nur Bilder; genaue Werte liegen beim Antippen über der Kachel */
  R.mini = function(l, max){
    if(!l.length) return '';
    return '<div class="rgo">' + l.slice(0, max).map(ring).join('') + (l.length > max ? '<span class="rgm">+' + (l.length - max) + '</span>' : '') + '</div>';
  };
  R.detail = function(p, l){
    return '<div class="rgv"><div class="rgh">' + App.pname(p.n) + '</div>' + (rows(l) + (p.poi ? '<span class="rgw x">' + App.ic('flask') + '<em>Gift</em><b>' + p.poi + '</b></span>' : '') +
      extra(p).map(function(e){ return '<span class="rgw x">' + App.ic(e[0]) + '<em>' + e[1] + '</em><b>' + e[2] + '</b></span>'; }).join('') || '<span class="rgw x"><em>Kein Commander-Schaden</em></span>') + '</div>';
  };
  R.poison = function(n, mini){
    if(!n) return '';
    var h = ''; for(var i = 0; i < 10; i++) h += '<i' + (i < n ? ' class="on"' : '') + '></i>';
    return '<div class="rgp' + (mini ? ' mini' : '') + (n >= 7 ? ' al' : '') + '" aria-label="' + n + ' Gift-Marken">' + App.ic('flask','cur') + h + (mini ? '' : '<b>' + n + '</b>') + '</div>';
  };
  /* Lebenszahl: feste Stelle (Mitte der Kachel) und feste Grösse. Alles andere passt sich dem Platz daneben an.
     box = Kachel, w/h = ungedrehte Fläche, o = {k, ls: Schrift, y: Höhe der Zahlmitte, digits, r: rechts verdeckter Rand (Mittelleiste), band: Breite des Zug-Knopfs} */
  R.fit = function(box, w, h, o){
    var core = box.querySelector('.rgc'), sd = box.querySelector('.rgs'); if(!core) return;
    var k = o.k, E = o.r || 0, st = box.style, half = Math.max(o.digits * .26 * o.ls, (o.band || 0) / 2);
    st.setProperty('--k', k.toFixed(3)); st.setProperty('--ls', o.ls + 'px'); st.setProperty('--yc', Math.round(o.y) + 'px');
    var edge = sd && !sd.classList.contains('open') ? 5 * k : 0, room = w / 2 - half - E - edge - 3 * k, sw = 0;
    if(sd){
      var open = sd.classList.contains('open'), sk, z;
      sd.style.top = h / 2 + 'px'; sd.style.marginRight = E + 'px'; sd.classList.remove('nn');
      function set(x){ sk = x; z = (open ? 34 : 42) * x; sd.style.setProperty('--k', x.toFixed(3)); sd.style.setProperty('--z', z.toFixed(1) + 'px'); }
      function big(){ return sd.offsetWidth > room || sd.offsetHeight > h - 6; }
      function shrink(min){ while(big() && sk > min) set(sk - .04); }
      set(k);
      if(open){ shrink(Math.min(k, .8)); if(big()){ sd.classList.add('nn'); set(k); } }   /* zu eng für Namen: Bild + Wert */
      shrink(open ? Math.min(k, .62) : .42);   /* offene Liste bleibt lesbar, notfalls liegt sie kurz über dem Rand der Zahl */
      sw = sd.offsetWidth + edge;
    }
    var free = w - 2 * (sd ? sw + E + 4 * k : 8 * k), po = core.querySelector('.rgp');
    st.setProperty('--nw', Math.round(Math.max(free, half * 2)) + 'px');
    st.setProperty('--pz', '1');
    if(po && po.offsetWidth > free) st.setProperty('--pz', (free / po.offsetWidth).toFixed(3));
  };
  /* Schriftgrösse für eine Kachel: links und rechts bleibt immer Platz für die Commander-Bilder, auch wenn (noch) keine da sind */
  R.size = function(w, h, side){ return Math.min(h, Math.max((w - 2 * side) / 1.04, w * .36)); };
  R.size3 = function(ls, w, side, digits){ return digits < 3 ? ls : Math.min(ls, Math.max((w - 2 * side) / (digits * .52), w * .5 / (digits * .52))); };
})();
