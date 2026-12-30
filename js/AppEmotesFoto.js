(function(){
  /* Foto-Emotes aus den Stickern der Gruppe: ausgeschnittenes Bild (icons/emotes/*.webp) + Schrift und Effekte als SVG,
     Bewegung in css/AppEmotesFoto.css. Fehlen die Bilder, erscheinen diese Emotes nicht in der Auswahl. */
  var K = '#0b0f16', DIR = document.currentScript.src.replace(/js\/[^\/]*$/, '') + 'icons/emotes/', V = '?v=1';
  function g(c, h, a){ return '<g class="' + c + '" ' + (a || '') + '>' + h + '</g>'; }
  function img(k, x, y, w, h){ return '<image href="' + DIR + k + '.webp' + V + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>'; }
  function cap(t, x, y, s, rot, fill){
    return '<g class="ft" transform="translate(' + x + ' ' + y + ') rotate(' + (rot || 0) + ') skewX(-10)">' + g('cp',
      '<text font-size="' + s + '" fill="' + (fill || '#fff') + '" stroke="' + K + '" stroke-width="5" paint-order="stroke" stroke-linejoin="round" text-anchor="middle">' + t + '</text>') + '</g>';
  }
  function star(x, y, r, c, back){
    var d = '', i, a, q;
    for(i = 0; i < 10; i++){ a = Math.PI * i / 5 - Math.PI / 2; q = i % 2 ? r * .42 : r; d += (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(1) + ' ' + (q * Math.sin(a)).toFixed(1); }
    return '<g class="ft" transform="translate(' + x + ' ' + y + ')">' + g(c, '<path d="' + d + 'z" fill="#fff200" stroke="' + K + '" stroke-width="2.2" stroke-linejoin="round"/>') + '</g>';
  }
  function flake(x, y, r, c){
    var h = '', i;
    for(i = 0; i < 3; i++) h += '<path transform="rotate(' + i * 60 + ')" d="M0 ' + -r + 'V' + r + 'M' + -r * .35 + ' ' + -r * .85 + 'L0 ' + -r * .5 + 'L' + r * .35 + ' ' + -r * .85 + 'M' + -r * .35 + ' ' + r * .85 + 'L0 ' + r * .5 + 'L' + r * .35 + ' ' + r * .85 + '"/>';
    return '<g class="ft" transform="translate(' + x + ' ' + y + ')">' + g(c, '<g fill="none" stroke="' + K + '" stroke-width="4.4" stroke-linecap="round">' + h + '</g><g fill="none" stroke="#c9f4ff" stroke-width="2" stroke-linecap="round">' + h + '</g>') + '</g>';
  }
  function glint(x, y, s, c){ return '<g class="ft" transform="translate(' + x + ' ' + y + ') scale(' + s + ')">' + g(c, '<path d="M0-9l2.4 6.6L9 0 2.4 2.4 0 9-2.4 2.4-9 0l6.6-2.4z" fill="#ffd23b" stroke="' + K + '" stroke-width="1.8"/>') + '</g>'; }
  function note(x, y, col, c){
    var d = '<path d="M-3 7V-7l9-2.5V4.5"/>';
    return '<g class="ft" transform="translate(' + x + ' ' + y + ')">' + g(c, '<g fill="none" stroke="' + K + '" stroke-width="6" stroke-linejoin="round">' + d + '</g><g fill="none" stroke="' + col + '" stroke-width="2.8">' + d + '</g><g fill="' + col + '" stroke="' + K + '" stroke-width="1.4"><circle cx="-5.4" cy="7" r="3.6"/><circle cx="3.6" cy="4.5" r="3.6"/></g>') + '</g>';
  }

  var F = {
    fblick:['Böse Blick', 'blick', function(){
      var h = g('fh', img('blick', 1, 20, 58, 64));
      return h + '<g class="ft" transform="translate(120 0) scale(-1 1)">' + h + '</g>' +
        '<g class="ft" transform="translate(60 26)">' + g('bz', '<path d="M3-17l-9 17h6l-4 15L7-4H1l5-13z" fill="#ff3b3b" stroke="' + K + '" stroke-width="2.2" stroke-linejoin="round"/>') + '</g>' +
        cap('MACH BÖSE BLICK', 60, 104, 16);
    }],
    fdelet:['Delet this', 'delet', function(){
      return g('fh', img('delet', 17, 2, 88, 102)) + cap('DELET THIS', 45, 92, 22, 27);
    }],
    fiis:['Iiskahlt', 'iis', function(){
      return g('fh', img('iis', 16, 0, 88, 92)) + flake(10, 22, 8, 's1') + flake(110, 14, 9, 's2') + flake(106, 58, 6.5, 's3') + flake(16, 66, 7, 's4') +
        g('ic', '<path d="M26 107h8l-3 12zM44 107h7l-3 8zM60 107h9l-4 14zM80 107h7l-3 9zM91 107h6l-3 7z" fill="#c9f4ff" stroke="' + K + '" stroke-width="1.8" stroke-linejoin="round"/>') +
        cap('IISKAHLT', 60, 108, 26, 0, '#e2faff');
    }],
    fstern:['Sterne', 'stern', function(){
      return star(68, 9, 14, 'q1') + star(29, 27, 13.5, 'q2') + star(92, 27, 13.5, 'q3') + g('fh', img('stern', 32, 14, 56.3, 104) +
        star(45.5, 47.5, 14.5, 'q4') + star(73.7, 40.5, 13, 'q5') + star(87, 57.5, 13, 'q6'));
    }],
    fexz:['Exzellent', 'exz', function(){
      return g('fh', img('exz', 18, 0, 83, 94)) + glint(14, 58, 1.1, 'g1') + glint(104, 24, 1.3, 'g2') + glint(20, 22, .8, 'g3') + cap('EXZELLENT', 60, 112, 25);
    }],
    fparty:['Party', 'sofa', function(){
      return g('fh', img('sofa', 12, 6, 96, 110)) + note(98, 36, '#00e0ff', 'n1') + note(20, 60, '#ff3bd4', 'n2') + note(106, 66, '#ffd23b', 'n3');
    }]
  };

  /* Erst anbieten, wenn alle Bilder geladen oder gescheitert sind (feste Reihenfolge, keine leeren Kacheln) */
  var keys = Object.keys(F), open = keys.length, ok = {};
  function done(){
    if(--open) return;
    var add = {};
    keys.forEach(function(k){ if(ok[k]) add[k] = [F[k][0], F[k][2]]; });
    App.emotes.add(add);
  }
  keys.forEach(function(k){
    var im = new Image();
    im.onload = function(){ ok[k] = true; done(); };
    im.onerror = done;
    im.src = DIR + F[k][1] + '.webp' + V;
  });
})();
