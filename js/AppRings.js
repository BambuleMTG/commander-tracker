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
  /* Grössen setzen. box = Kachel, w/h = nutzbare (ungedrehte) Fläche, o = {k, life: grösste Schrift, digits, l/r: verdeckter Rand links/rechts (Mittelleiste)} */
  R.fit = function(box, w, h, o){
    var core = box.querySelector('.rgc'), lf = core && core.querySelector('.lf'), sd = box.querySelector('.rgs'); if(!lf) return;
    var L = o.l || 0, E = o.r || 0, k = o.k, digits = Math.max(1, o.digits || lf.textContent.length), sw = 0;
    box.style.setProperty('--k', k.toFixed(3));
    core.style.height = h + 'px'; core.style.transform = ''; box.style.setProperty('--nw', '100%');
    if(sd){
      var z = (sd.classList.contains('open') ? 34 : 42) * k, open = sd.classList.contains('open'), sk = k;
      sd.style.top = h / 2 + 'px'; sd.style.marginRight = E + 'px'; sd.style.removeProperty('--k');
      box.style.setProperty('--z', z + 'px');
      while(sd.offsetHeight > h - 8 && (open ? sk > .5 : z > 18)){   /* viele Einträge: aufgeklappt alles kleiner, sonst nur die Bilder */
        if(open){ sk -= .05; z = 34 * sk; sd.style.setProperty('--k', sk.toFixed(2)); } else z -= 2;
        box.style.setProperty('--z', z + 'px');
      }
      sw = sd.offsetWidth + (open ? 0 : 8 * k);
    }
    sw += E;
    var free = w - sw - L - (L ? 8 : 14) * k, ls = Math.min(o.life, free / (digits * .52));
    box.style.setProperty('--ls', ls + 'px');
    box.style.setProperty('--nw', Math.round(free + 10 * k) + 'px');
    var used = 0, kids = core.children, i;
    function height(){ used = 0; for(i = 0; i < kids.length; i++) used += kids[i].offsetHeight; return used + (kids.length - 1) * 7 * k; }
    while(ls > 24 && height() > h - 10 * k){ ls -= 3; box.style.setProperty('--ls', ls + 'px'); }
    var tw = digits * .52 * ls, po = core.querySelector('.rgp'), nm = core.querySelector('.rgn');
    box.style.setProperty('--pz', '1');
    if(po && po.offsetWidth > free){ box.style.setProperty('--pz', (free / po.offsetWidth).toFixed(3)); }
    tw = Math.max(tw, nm ? Math.min(nm.scrollWidth, free) : 0, po ? Math.min(po.offsetWidth, free) : 0);
    var x = Math.max(Math.min(w / 2, w - sw - tw / 2 - 6 * k), L + tw / 2 + 2 * k);
    core.style.transform = 'translateX(' + Math.round(x - w / 2) + 'px)';
  };
})();
