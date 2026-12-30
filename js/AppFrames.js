/* Profilrahmen als SVG: 40 Stück in vier Seltenheiten. Mitte = 0/0, Profilbild = Radius 38, sichtbar bis Radius 76
   (Rahmenbild ist also genau doppelt so breit wie das Profilbild).
   App.FRAMES = [{id, n, r}], App.frameSvg(id) = bewegtes SVG, App.frameSrc(id) = stehendes Bild (für Listen und Leinwand). */
(function(){
  var U = 0, SRC = {};
  App.RAR = {c:{n:'Gewöhnlich', col:'#9fb3c8', back:10}, u:{n:'Ungewöhnlich', col:'#00e0ff', back:20}, r:{n:'Selten', col:'#ffc53d', back:40}, m:{n:'Mythisch', col:'#ff6a2b', back:80}};   /* back = Münzen für Doppelte */
  function P(r, a){ a = (a - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); }
  function arc(r, a, b){ return 'M' + P(r, a) + 'A' + r + ' ' + r + ' 0 ' + (b - a > 180 ? 1 : 0) + ' 1 ' + P(r, b); }
  function rep(n, f){ var s = ''; for(var i = 0; i < n; i++) s += f(i); return s; }
  function rnd(seed){ return function(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
  function lg(id, st, v){ return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" ' + (v || 'x1="-45" y1="-45" x2="45" y2="45"') + '>' + st.map(function(s){ return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>'; }
  function ring(r, w, c, x){ return '<circle r="' + r + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" ' + (x || '') + '/>'; }
  function gear(n, ro, ri, hole){
    var d = '', s = 360 / n;
    for(var i = 0; i < n; i++){ var a = i * s; d += (i ? 'L' : 'M') + P(ri, a - s * .3) + 'L' + P(ro, a - s * .17) + 'L' + P(ro, a + s * .17) + 'L' + P(ri, a + s * .3); }
    return d + 'ZM' + P(hole, 0) + 'A' + hole + ' ' + hole + ' 0 1 0 ' + P(hole, 180) + 'A' + hole + ' ' + hole + ' 0 1 0 ' + P(hole, 0) + 'Z';
  }
  var LIST = [
  {id:'stahl', n:'Stahlring', r:'c', f:function(u){
    return '<defs>' + lg(u, [[0, '#f2f7fb'], [.22, '#7d8c9c'], [.42, '#d9e3ec'], [.6, '#56636f'], [.8, '#b4c2cf'], [1, '#3c4752']]) + '</defs>' +
      ring(44, 11, '#1a222b') + ring(44, 9, 'url(#' + u + ')') + rep(5, function(i){ return ring(41.4 + i * 1.3, .35, i % 2 ? '#fff' : '#26303a', 'opacity=".4" stroke-dasharray="' + (17 + i * 6) + ' ' + (3 + i) + '"'); }) + ring(48.1, 1, '#fff', 'opacity=".55"') + ring(40.2, 1.4, '#2c3742') + ring(39.4, .6, '#e9f1f7', 'opacity=".8"') +
      rep(8, function(i){ return '<g transform="rotate(' + (i * 45 + 22.5) + ')"><path d="M-3.4-44-1.7-47h3.4l1.7 3-1.7 3h-3.4z" fill="#2a343e"/><path d="M-2.6-44.4-1.3-46.6h2.6l1.3 2.2-1.3 2.2h-2.6z" fill="#c8d4df"/><path d="M-1.4-45.4 1.4-43.4" stroke="#3c4752" stroke-width=".9"/></g>'; }) +
      rep(4, function(i){ return '<path transform="rotate(' + i * 90 + ')" d="M-1-49.5h2v11h-2z" fill="#0b1016"/><path transform="rotate(' + i * 90 + ')" d="M1.4-49V-39" stroke="#fff" stroke-width=".7" opacity=".7"/>'; });
  }},
  {id:'neon', n:'Neonröhre', r:'c', f:function(u){
    function tube(a, b, c, k){ var d = arc(44, a, b);
      return '<path d="' + d + '" stroke="' + c + '" stroke-width="9" opacity=".6" filter="url(#' + u + ')"/><path d="' + d + '" stroke="' + c + '" stroke-width="4.2"/><path d="' + d + '" stroke="' + k + '" stroke-width="1.6"/>'; }
    function cap(a){ return '<g transform="rotate(' + a + ')"><rect x="-3" y="-47.5" width="6" height="7" rx="1.5" fill="#39444f" stroke="#8898a8" stroke-width=".8"/><path d="M-1-46.5V-41.5M1-46.5V-41.5" stroke="#8898a8" stroke-width=".5"/></g>'; }
    return '<defs><filter id="' + u + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter></defs>' + ring(44, 9.5, '#0a0f16') + ring(44, 8, '#18212c') + ring(39.7, .7, '#4a5a6b') + ring(48.3, .7, '#4a5a6b') + rep(10, function(i){ return '<path transform="rotate(' + (i * 36 + 12) + ')" d="M0-48.5V-39.5" stroke="#5f7183" stroke-width="1.6"/>'; }) + '<g fill="none" stroke-linecap="round">' +
      tube(217, 383, '#00e0ff', '#e6fdff') + tube(37, 203, '#ff3bd4', '#ffe9fa') + '</g>' + [33, 27, 207, 213].map(cap).join('');
  }},
  {id:'visier', n:'Im Visier', r:'c', f:function(){
    var c = '#ff4d6d';
    return ring(45, 13, '#12070c', 'opacity=".85"') + ring(40.5, 1.4, c, 'opacity=".7"') + ring(52, .8, c, 'opacity=".6"') + ring(48, 7, c, 'opacity=".22"') + rep(72, function(i){ return i % 18 ? '<path transform="rotate(' + i * 5 + ')" d="M0-52V-50.5" stroke="#ff9db0" stroke-width=".7"/>' : ''; }) + '<g fill="none" stroke="' + c + '" stroke-width="3.6">' + rep(4, function(i){ return '<path d="' + arc(48, i * 90 + 17, i * 90 + 73) + '"/>'; }) + '</g>' +
      rep(4, function(i){ return '<path transform="rotate(' + i * 90 + ')" d="M0-34-5-46.5h2.8V-56h4.4v9.5H5z" fill="' + c + '" stroke="#06080c" stroke-width="1.2"/><path transform="rotate(' + i * 90 + ')" d="M-1.2-55V-45.5H-3L-.6-39" fill="none" stroke="#ffc2cd" stroke-width=".9"/>'; }) +
      rep(4, function(i){ return rep(3, function(k){ return '<path transform="rotate(' + (i * 90 + 35 + k * 10) + ')" d="M0-46.5v3.5" stroke="' + c + '" stroke-width="1.4"/>'; }); });
  }},
  {id:'leben', n:'40 Leben', r:'c', f:function(){
    return ring(46, 13.5, '#0b1118') + ring(53, .7, '#3a4a5c') + ring(39.6, 1.4, '#54677c') + rep(40, function(i){
      var k = i / 39, h = k < .5 ? 345 + k * 2 * 65 : 50 + (k - .5) * 2 * 100, big = i % 10 === 0;
      return '<path transform="rotate(' + (i * 9) + ')" d="M0-' + (big ? 53 : 49.5) + 'V-42" stroke="hsl(' + (h % 360) + ' 100% 62%)" stroke-width="' + (big ? 4 : 2.8) + '" stroke-linecap="round"/><path transform="rotate(' + (i * 9 - .7) + ')" d="M0-' + (big ? 52 : 48.5) + 'V-44" stroke="#fff" stroke-width=".7" stroke-linecap="round" opacity=".6"/>'; }) +
      '<g transform="translate(0 46)"><path d="M0 12C-16 1-13-10-6-10-2.5-10-.8-7.5 0-5.5.8-7.5 2.5-10 6-10 13-10 16 1 0 12z" fill="#ff3355" stroke="#0b1118" stroke-width="3" stroke-linejoin="round"/><path d="M0 12C13 3 13-5 10.5-8 11 0 4 5-3 9.5z" fill="#b30f35"/><path d="M-8.5-2C-9-5-7.5-7-5.5-7.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>';
  }},
  {id:'farben', n:'Fünf Farben', r:'u', f:function(u){
    var C = ['#fff1b8', '#38a8ff', '#9a6bd0', '#ff5a3c', '#3fd07a'], D = ['#5a4708', '#04233f', '#1c0d2c', '#4a0e04', '#04331a'];
    var G = ['<circle r="2.5"/>' + rep(8, function(i){ return '<path transform="rotate(' + i * 45 + ')" d="M-1-3.4h2L0-6.2z"/>'; }),
      '<path d="M0-5.6C2.6-2 4 0 4 1.8a4 4 0 0 1-8 0C-4 0-2.6-2 0-5.6z"/>',
      '<path d="M0-5.2a4.6 4.6 0 0 0-3 8V5h6V2.8a4.6 4.6 0 0 0-3-8zM-1.8-1.8a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6zm3.6 0a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z" fill-rule="evenodd"/>',
      '<path d="M.6-5.8C1-3 4.2-1.5 4.2 1.6A4.2 4 0 0 1-4.2 1.6C-4.2-.4-3-1.4-2.6-3-1.6-2.4-1.4-1.6-1.4-1-.2-2.2.6-3.6.6-5.8z"/>',
      '<path d="M0-5.8 3.2-1.8H1.9L4.4 2H1V5h-2V2h-3.4l2.5-3.8h-1.3z"/>'];
    return '<defs>' + rep(5, function(i){ var a = i * 72, p = P(44, a).split(' '), q = P(44, a + 72).split(' '); return lg(u + i, [[.15, C[i]], [.85, C[(i + 1) % 5]]], 'x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '"'); }) + '</defs>' +
      ring(44, 8.5, '#0a0f15') + rep(5, function(i){ return '<path d="' + arc(44, i * 72 + 11, i * 72 + 61) + '" fill="none" stroke="url(#' + u + i + ')" stroke-width="4.5" stroke-linecap="round"/><path d="' + arc(45.2, i * 72 + 14, i * 72 + 58) + '" fill="none" stroke="#fff" stroke-width=".9" stroke-linecap="round" opacity=".65"/>'; }) + ring(39.2, 1, '#5d6c7c') +
      rep(5, function(i){ return '<g transform="translate(' + P(45, i * 72) + ')"><circle r="10.5" fill="#06080c"/><circle r="8.7" fill="' + C[i] + '"/><g fill="' + D[i] + '" transform="scale(1.08)">' + G[i] + '</g><circle r="8.7" fill="none" stroke="' + D[i] + '" stroke-width="1" opacity=".55"/><path d="M-6.6-3.4A7.4 7.4 0 0 1-1.5-7.2" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".9"/></g>'; });
  }},
  {id:'dornen', n:'Dornenranke', r:'u', f:function(){
    var n = 7, A = [], B = [], i, a;
    for(i = 0; i <= 252; i++){ a = i * 360 / 252; A.push(P(44.5 + 3.8 * Math.sin(a * n * Math.PI / 180), a)); B.push(P(44.5 - 3.8 * Math.sin(a * n * Math.PI / 180), a)); }
    function vine(p, c, l){ var d = 'M' + p.join('L'); return '<path d="' + d + '" stroke="#04140b" stroke-width="5.6"/><path d="' + d + '" stroke="' + c + '" stroke-width="3.8"/><path d="' + d + '" stroke="' + l + '" stroke-width="1"/>'; }
    var over = rep(n, function(k){ var s = k * 36 + 12; return vine(A.slice(s, s + 13), '#1f8a4a', '#7dffae'); });
    return rep(21, function(k){ var o = k % 2; return '<path transform="rotate(' + (k * 360 / 21 + 6) + ')" d="' + (o ? 'M-2.5-46-.5-57 2.5-46z' : 'M-2-47 3.5-54.5 2.5-46z') + '" fill="#c9f7b5" stroke="#04140b" stroke-width=".8"/>'; }) +
      '<g fill="none" stroke-linejoin="round" stroke-linecap="butt">' + vine(A, '#1f8a4a', '#7dffae') + vine(B, '#14643a', '#4fd487') + over + '</g>' +
      [38, 118, 242, 322].map(function(r, k){ return '<g transform="rotate(' + r + ') translate(0 -47) rotate(' + (k % 2 ? 48 : -48) + ')"><path d="M0 0C-7-4-6-12 0-17 6-12 7-4 0 0z" fill="#35c46d" stroke="#04140b" stroke-width="1"/><path d="M0-1V-14" stroke="#0f5a30" stroke-width="1"/><path d="M-1.2-2C-5.5-5-4.8-11-.8-14.5z" fill="#8df5b4" opacity=".7"/></g>'; }).join('') + [74, 286].map(function(a){ return '<g transform="rotate(' + a + ') translate(0 -46)"><path d="M-4 0C-5-6-2-9 0-11 2-9 5-6 4 0z" fill="#ff3bd4" stroke="#2c0424" stroke-width=".9"/><path d="M0 0C-3-4-1-8 0-11" fill="none" stroke="#ffb0ee" stroke-width="1"/><path d="M-4.5 1C-4-3-1-3 0-1 1-3 4-3 4.5 1z" fill="#35c46d" stroke="#04140b" stroke-width=".8"/></g>'; }).join('') + [15, 98, 200, 262, 345].map(function(a){ return '<g transform="rotate(' + a + ') translate(0 -47)"><circle r="1.7" fill="#c9f6ff" stroke="#2a7f93" stroke-width=".5"/><circle cx="-.5" cy="-.5" r=".5" fill="#fff"/></g>'; }).join('') +
      '<g transform="translate(0 46)">' + rep(6, function(k){ return '<path transform="rotate(' + k * 60 + ')" d="M0 0C-6-3-5.5-10 0-12 5.5-10 6-3 0 0z" fill="' + (k % 2 ? '#ff3bd4' : '#d41fab') + '" stroke="#2c0424" stroke-width=".8"/>'; }) + '' + rep(6, function(k){ return '<path transform="rotate(' + k * 60 + ')" d="M0-4V-9" stroke="#ffc2f2" stroke-width=".9"/>'; }) + '<circle r="3.2" fill="#ffe27a" stroke="#7a4a00" stroke-width=".7"/><circle cx="-.9" cy="-.9" r="1" fill="#fff"/></g>';
  }},
  {id:'uhrwerk', n:'Uhrwerk', r:'u', f:function(u){
    return '<defs>' + lg(u, [[0, '#ffe9b0'], [.3, '#c08a35'], [.55, '#f0c66e'], [.8, '#7a4f16'], [1, '#d6a24a']]) + '</defs>' +
      '<g transform="rotate(45)"><g class="frot" style="--d:48s"><path d="' + gear(28, 50.5, 46, 39) + '" fill="url(#' + u + ')" stroke="#2b1a05" stroke-width="1" fill-rule="evenodd"/>' +
      rep(7, function(i){ return '<circle transform="rotate(' + i * 360 / 7 + ')" cy="-42.5" r="1.5" fill="#2b1a05"/>'; }) + '</g></g>' + ring(45, .8, '#fff3cf', 'opacity=".7"') + ring(39.6, 2.6, '#2b1a05') + ring(39.6, 1.4, '#ffe0a0') + ring(40.6, 1.2, '#6b4412', 'stroke-dasharray=".8 3.45"') +
      '<g transform="translate(-42 -40)"><circle r="11.5" fill="#06080c" opacity=".5"/><g class="frot rev" style="--d:9s"><path d="' + gear(8, 10.5, 7.2, 3.8) + '" fill="#b9c4ce" stroke="#1a222b" stroke-width="1" fill-rule="evenodd"/></g><circle r="2" fill="#ffe0a0" stroke="#2b1a05" stroke-width=".8"/></g>' +
      '<g transform="translate(41.5 41.5)"><circle r="15.5" fill="#06080c" opacity=".55"/><g transform="rotate(' + (-45 + 360 / 14) + ')"><g class="frot rev" style="--d:12s"><path d="' + gear(7, 14.5, 9.8, 6) + '" fill="#e6b75c" stroke="#2b1a05" stroke-width="1" fill-rule="evenodd"/><path d="M-6 0H6M0-6V6" stroke="#b07a2a" stroke-width="2.2"/><circle r="2.6" fill="#2b1a05"/><circle r="1.3" fill="#ffe9b0"/></g></g></g>';
  }},
  {id:'eis', n:'Ewiges Eis', r:'r', f:function(u){
    var R = rnd(77), s = '', i, a, big, h, w;
    for(i = 0; i < 34; i++){
      a = i * 360 / 34 + (R() - .5) * 6; big = Math.max(0, Math.cos((a - 225) * Math.PI / 180)) + .75 * Math.max(0, Math.cos((a - 30) * Math.PI / 180));
      h = 47 + R() * 4 + big * 10; w = 3.4 + R() * 2; var t = (R() - .5) * 5;
      s += '<g transform="rotate(' + a.toFixed(1) + ')"' + (i % 5 === 0 ? ' class="ftwk2" style="animation-delay:' + (-i * .37) + 's"' : '') + '><path d="M' + -w + '-38L' + (t - 1) + '-' + h.toFixed(1) + 'L' + t * .3 + '-38z" fill="#eafcff"/><path d="M' + w + '-38L' + (t - 1) + '-' + h.toFixed(1) + 'L' + t * .3 + '-38z" fill="' + ['#4fb9f0', '#2a86cf', '#7fd8ff'][i % 3] + '"/></g>';
    }
    return '<defs>' + lg(u, [[0, '#fff'], [.5, '#6fd0ff'], [1, '#d8f6ff']]) + '</defs><g stroke="#0b3a63" stroke-width=".5" stroke-linejoin="round">' + s + '</g>' + ring(39.8, 4.4, '#0b3a63') + ring(39.8, 3, 'url(#' + u + ')') +
      [[222, 1.15], [30, .95]].map(function(q){ return '<g transform="rotate(' + q[0] + ') translate(0 -39) scale(' + q[1] + ')" stroke="#0b3a63" stroke-width=".9" stroke-linejoin="round">' + [[-9, -34, 13], [9, 34, 14], [-4.5, -15, 20], [5, 16, 19], [0, 0, 26]].map(function(k){ var h = k[2]; return '<g transform="translate(' + k[0] + ' 2) rotate(' + k[1] + ')"><path d="M-4 0-3.6-' + (h - 6) + ' 0-' + h + ' 0 0z" fill="#f2fdff"/><path d="M4 0 3.6-' + (h - 6) + ' 0-' + h + ' 0 0z" fill="#4fb9f0"/><path d="M-3.6-' + (h - 6) + ' 0-' + (h - 8) + ' 3.6-' + (h - 6) + '" fill="none" stroke-width=".6"/></g>'; }).join('') + '</g>'; }).join('');
  }},
  {id:'drache', n:'Drachenhaut', r:'r', f:function(u){
    function sc(r, n, o, c, l){ return rep(n, function(i){ return '<g transform="rotate(' + ((i + o) * 360 / n) + ') translate(0 ' + (44 - r) + ')"><path d="M-5.4-39Q-5.8-47 0-51 5.8-47 5.4-39z" fill="' + c + '" stroke="#24040a" stroke-width=".9"/><path d="M5.2-39.5Q5.5-46.5 .5-50.3 2.5-45 .5-39.5z" fill="#24040a" opacity=".35"/><path d="M-3-42Q-3-46 0-48.5" fill="none" stroke="' + l + '" stroke-width="1.1" stroke-linecap="round"/></g>'; }); }
    var horn = '<path d="M10-44C18-55 36-51 41-67 49-52 40-38 25-35.5z" fill="url(#' + u + ')" stroke="#1d0d05" stroke-width="1.2" stroke-linejoin="round"/><path d="M19-50.5 28-37M26.5-53.5 35-41M33.5-56.5 41-47" stroke="#4a2a14" stroke-width="1.3" fill="none"/>';
    return '<defs>' + lg(u, [[0, '#5b3218'], [.5, '#d9b27a'], [1, '#fff3d6']], 'x1="12" y1="-38" x2="42" y2="-64"') + '</defs>' +
      sc(46.5, 24, .5, '#7d0f1f', '#d8394c') + sc(43, 24, 0, '#c21f33', '#ff8a6b') + ring(38.8, 2, '#ffb14a') + horn + '<g transform="scale(-1 1)">' + horn + '</g>' +
      '<g transform="translate(0 45)"><path d="M-14 0Q0-13 14 0 0 13-14 0z" fill="#3b0810" stroke="#ffb14a" stroke-width="1.5"/><g class="fblink"><path d="M-10.5 0Q0-9.5 10.5 0 0 9.5-10.5 0z" fill="#ffc53d"/><ellipse rx="1.9" ry="5" fill="#160306"/><circle cx="-3" cy="-1.8" r="1" fill="#fff"/></g></g>';
  }},
  {id:'krone', n:'Krone des Commanders', r:'m', f:function(u){
    return '<defs>' + lg(u, [[0, '#fff6cf'], [.25, '#ffc53d'], [.45, '#a8660a'], [.6, '#ffe08a'], [.82, '#e08a12'], [1, '#fff0b8']]) + '<radialGradient id="' + u + 'g"><stop offset=".6" stop-color="#ff6a2b" stop-opacity=".75"/><stop offset="1" stop-color="#ff6a2b" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M-60 0A60 60 0 1 0 60 0A60 60 0 1 0-60 0M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + 'g)" fill-rule="evenodd"/>' +
      '<g class="frot" style="--d:40s">' + rep(24, function(i){ return '<path transform="rotate(' + i * 15 + ')" d="M-2.6-46L0-' + (i % 2 ? 54 : 60) + 'L2.6-46z" fill="' + (i % 2 ? '#ff8a2b' : '#ffd66b') + '"/>'; }) + '</g>' +
      ring(44, 11, '#4a2703') + ring(44, 9, 'url(#' + u + ')') + ring(44, 1, '#6b3b05', 'stroke-dasharray="1.5 3"') + ring(39.7, .8, '#fff8dd') +
      '<g class="frot" style="--d:5s"><path d="' + arc(44, 0, 34) + '" fill="none" stroke="#fff" stroke-width="7" opacity=".55" stroke-linecap="round"/></g>' +
      [90, 270].map(function(a){ return '<g transform="rotate(' + a + ')"><path d="M0-51 5-44 0-37-5-44z" fill="#00e0ff" stroke="#4a2703" stroke-width="1.2"/><path d="M0-51V-44H-5z" fill="#d3fbff"/></g>'; }).join('') +
      '<g transform="translate(0 45)"><path d="M0-10 9-3 6 8H-6L-9-3z" fill="#ff3bd4" stroke="#4a2703" stroke-width="1.5"/><path d="M0-10-9-3-3-2z" fill="#ffd1f4"/><path d="M-3-2h6l3 10H-6z" fill="#c71a9f"/></g>' +
      '<g stroke="#4a2703" stroke-width="1.5" stroke-linejoin="round"><path d="M-25-36-32-59-15-49 0-69 15-49 32-59 25-36Q0-47-25-36z" fill="url(#' + u + ')"/><path d="M-26-37Q0-49 26-37L25-31Q0-42-25-31z" fill="#ffd66b"/>' +
      '<circle cx="-32" cy="-60" r="3.2" fill="#fff0b8"/><circle cx="32" cy="-60" r="3.2" fill="#fff0b8"/><circle cy="-70" r="4" fill="#fff0b8"/><path d="M0-60 4.5-53 0-46-4.5-53z" fill="#ff3bd4"/><circle cx="-18" cy="-45" r="2.2" fill="#00e0ff"/><circle cx="18" cy="-45" r="2.2" fill="#00e0ff"/></g>';
  }},
  {id:'holz', n:'Eichenschild', r:'c', f:function(u){
    var R = rnd(12);
    return '<defs>' + lg(u, [[0, '#b9783c'], [.5, '#8a5226'], [1, '#5f3516']]) + '</defs>' + ring(45, 14, '#24130a') + ring(45, 12, 'url(#' + u + ')') + ring(50.7, 1, '#e0a566', 'opacity=".7"') + ring(39.5, 1.2, '#2c180b') +
      [70, 160, 205, 335].map(function(a){ return '<g transform="rotate(' + a + ') translate(0 -45)" fill="none" stroke="#3f210c"><ellipse rx="3.4" ry="2" stroke-width=".8"/><ellipse rx="1.5" ry=".8" fill="#2c180b"/></g>'; }).join('') +
      rep(30, function(){ var a = R() * 360, r = 40.5 + R() * 9; return '<path d="' + arc(r, a, a + 10 + R() * 22) + '" fill="none" stroke="' + (R() > .5 ? '#4a2810' : '#d79a5c') + '" stroke-width=".7" opacity=".75"/>'; }) +
      rep(8, function(i){ return '<path transform="rotate(' + (i * 45 + 22.5) + ')" d="M0-51V-39" stroke="#2c180b" stroke-width="1.6"/><path transform="rotate(' + (i * 45 + 24) + ')" d="M0-50V-40" stroke="#e8b27a" stroke-width=".7" opacity=".7"/>'; }) +
      rep(4, function(i){ return '<g transform="rotate(' + i * 90 + ')"><path d="M-6.5-53H6.5L5.4-37.5H-5.4z" fill="#59656f" stroke="#141a20" stroke-width="1.2"/><path d="M-5-51.5H5" stroke="#b9c6d1" stroke-width="1"/><circle cy="-48.8" r="1.7" fill="#dbe5ed"/><circle cy="-41.5" r="1.7" fill="#dbe5ed"/><path d="M5.2-51.5 4.3-38.5" stroke="#2a333c" stroke-width="1.3"/><circle cx=".5" cy="-48.3" r=".7" fill="#59656f"/><circle cx=".5" cy="-41" r=".7" fill="#59656f"/></g>'; });
  }},
  {id:'runen', n:'Runenstein', r:'c', f:function(u){
    var G = ['M-2.4-4V4M-2.4-3.5 2.6-.5-2.4 1.5', 'M-2.8-2.8H2.8V2.8H-2.8zM0-.6V.6', 'M-2.6-4V4M2.6-4V4M-2.6-1.5 2.6 1.5', 'M-2.6 4V-4L2.6 0-2.6 2', 'M0-4.5 3.2 0 0 4.5-3.2 0z', 'M-3-4 3 4M3-4-3 4', 'M0-4 3.2 3.5H-3.2zM0 .4V1.2', 'M-3 0H3M-1.5-4V4M1.5-4V4', 'M-3 4V-4L0-1 3-4V4'], C = ['#66727f', '#56616d', '#737f8c'];
    return '<defs><filter id="' + u + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>' + ring(45, 15, '#0d1319') +
      rep(9, function(i){ var a = i * 40; return '<path d="' + arc(45, a + 2.2, a + 37.8) + '" fill="none" stroke="' + C[i % 3] + '" stroke-width="12.5"/><path d="' + arc(50.6, a + 3.5, a + 36.5) + '" fill="none" stroke="#a9b6c3" stroke-width="1.2"/><path d="' + arc(39.4, a + 3.5, a + 36.5) + '" fill="none" stroke="#2d363f" stroke-width="1.2"/>'; }) + [8, 95, 128, 245, 330].map(function(a){ return '<path transform="rotate(' + a + ') translate(0 -45)" d="M-2 6-.5 2-2.5-1 .5-5" fill="none" stroke="#232b33" stroke-width=".9"/>'; }).join('') +
      [150, 156, 163, 170, 262, 268, 274, 52, 58].map(function(a, i){ return '<circle transform="rotate(' + a + ')" cy="-' + (50 - i % 3) + '" r="' + (2 + i % 3 * .7) + '" fill="' + (i % 2 ? '#5f9e4a' : '#3f7436') + '"/>'; }).join('') +
      rep(9, function(i){ var g = '<path d="' + G[i] + '" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke="'; return '<g transform="rotate(' + (i * 40 + 20) + ') translate(0 -45)">' + g + '#00e0ff" stroke-width="4" filter="url(#' + u + ')"/>' + g + '#c9faff" stroke-width="1.5"/></g>'; });
  }},
  {id:'kette', n:'Kettenring', r:'c', f:function(u){
    var n = 12;
    function link(i){ return '<g transform="rotate(' + i * 360 / n + ') translate(0 -45)"><rect x="-10.5" y="-6" width="21" height="12" rx="6" fill="none" stroke="#10161c" stroke-width="5.6"/><rect x="-10.5" y="-6" width="21" height="12" rx="6" fill="none" stroke="url(#' + u + ')" stroke-width="3.8"/><path d="M-5-7.2H5" stroke="#fff" stroke-width="1" opacity=".8" stroke-linecap="round"/></g>'; }
    function side(i){ return '<g transform="rotate(' + (i + .5) * 360 / n + ') translate(0 -45)"><rect x="-9" y="-2.9" width="18" height="5.8" rx="2.9" fill="#10161c"/><rect x="-8.2" y="-2" width="16.4" height="4" rx="2" fill="#93a3b2"/><path d="M-6-.8H6" stroke="#eef5fa" stroke-width=".9" stroke-linecap="round"/></g>'; }
    return '<defs>' + lg(u, [[0, '#eaf2f8'], [.5, '#7f8f9e'], [1, '#4b5864']], 'x1="0" y1="-8" x2="0" y2="8"') + '</defs>' + rep(n, link) + rep(n, side) +
      '<g transform="translate(0 50)"><path d="M-5.5-3V-7A5.5 5.5 0 0 1 5.5-7V-3" fill="none" stroke="#10161c" stroke-width="5.6"/><path d="M-5.5-3V-7A5.5 5.5 0 0 1 5.5-7V-3" fill="none" stroke="#c9d6e1" stroke-width="3"/><rect x="-10" y="-4" width="20" height="16" rx="3" fill="#d99a2b" stroke="#10161c" stroke-width="1.5"/><path d="M-8-1.5H8" stroke="#ffe9a8" stroke-width="1.6" stroke-linecap="round"/><path d="M-9 9H9" stroke="#8a5a10" stroke-width="2"/><circle cy="3" r="2.3" fill="#2b1a05"/><path d="M-1 3H1L1.8 8H-1.8z" fill="#2b1a05"/></g>';
  }},
  {id:'karten', n:'Kartenfächer', r:'u', f:function(){
    var C = ['#00e0ff', '#ff3bd4'];
    return rep(20, function(i){ var c = i % 10 ? C[i % 2] : '#ffc53d'; return '<g transform="rotate(' + i * 18 + ') translate(0 -47) rotate(17)"><rect x="-7.5" y="-12" width="15" height="21" rx="2" fill="#0b1220" stroke="' + c + '" stroke-width="1.3"/><rect x="-5" y="-9.5" width="10" height="13" rx="1" fill="' + c + '" opacity=".22"/><path d="M0-7.5 3-3 0 1.5-3-3z" fill="' + c + '"/><path d="M0-7.5V1.5L-3-3z" fill="#fff" opacity=".45"/><path d="M-6.5-11 6.5-11-6.5 4z" fill="#fff" opacity=".1"/><path d="M-4 6H4" stroke="' + c + '" stroke-width="1" opacity=".7"/></g>'; }) +
      ring(40.5, 6, '#06080c') + ring(40.5, 3.6, '#1d2a3a') + ring(40.5, 1.2, '#00e0ff');
  }},
  {id:'schleim', n:'Giftschleim', r:'u', f:function(u){
    var d = '', i, a, r;
    for(i = 0; i < 120; i++){ a = i * 3; r = 48.5 + 2.4 * Math.sin(a * 5 * Math.PI / 180) + 1.6 * Math.sin(a * 9 * Math.PI / 180 + 1); d += (i ? 'L' : 'M') + P(r, a); }
    var D = [[-37, 32, 15], [-25, 41, 22], [-12, 46, 12], [2, 47, 24], [16, 45, 15], [29, 38, 23], [40, 28, 12]];
    return '<defs>' + lg(u, [[0, '#d8ff6b'], [.45, '#7ddb1e'], [1, '#2f8a12']], 'x1="0" y1="-52" x2="0" y2="68"') + '</defs><g stroke="#0c2a05" stroke-width="1.4" stroke-linejoin="round" fill="url(#' + u + ')">' +
      D.map(function(q){ var x = q[0], y = q[1], h = q[2]; return '<path d="M' + (x - 5) + ' ' + (y - 6) + 'C' + (x - 3) + ' ' + (y + h * .4) + ' ' + (x - 4.6) + ' ' + (y + h * .55) + ' ' + (x - 4) + ' ' + (y + h * .78) + 'A4 4 0 0 0 ' + (x + 4) + ' ' + (y + h * .78) + 'C' + (x + 4.6) + ' ' + (y + h * .55) + ' ' + (x + 3) + ' ' + (y + h * .4) + ' ' + (x + 5) + ' ' + (y - 6) + 'z"/><path d="M' + (x - 1.8) + ' ' + (y + h * .6) + 'v' + (h * .2).toFixed(1) + '" stroke="#e9ffb0" stroke-width="1.4" stroke-linecap="round"/>'; }).join('') +
      '<path fill-rule="evenodd" d="' + d + 'ZM0-38.5A38.5 38.5 0 1 0 0 38.5A38.5 38.5 0 1 0 0-38.5Z"/></g>' + '<path d="' + arc(41, 95, 265) + '" fill="none" stroke="#1d6b0c" stroke-width="3" opacity=".55"/><path d="' + arc(40.2, 290, 420) + '" fill="none" stroke="#f4ffc4" stroke-width="1" opacity=".7"/>' +
      '<g fill="none" stroke="#f4ffc4" stroke-linecap="round"><path d="' + arc(47, 300, 338) + '" stroke-width="2.6"/><path d="' + arc(47, 344, 350) + '" stroke-width="2.6"/><path d="' + arc(46, 48, 66) + '" stroke-width="1.6" opacity=".7"/></g>' +
      [[-44, -14, 3], [-39, -25, 1.8], [38, -27, 3.4], [45, -8, 2], [22, 40, 2.6], [-32, 31, 2]].map(function(q){ return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="#b8f24a" stroke="#2f8a12" stroke-width="1"/><circle cx="' + (q[0] - q[2] * .3) + '" cy="' + (q[1] - q[2] * .3) + '" r="' + q[2] * .28 + '" fill="#fff"/>'; }).join('') +
      '<path class="fdrop" d="M2 62C5 66 5.5 68 5.5 69A3.5 3.5 0 0 1-1.5 69C-1.5 68-1 66 2 62z" fill="#7ddb1e" stroke="#0c2a05" stroke-width="1"/>';
  }},
  {id:'salz', n:'Salzkreis', r:'u', f:function(u){
    var R = rnd(431), C = ['#ffffff', '#dfe9f2', '#b9c9d8', '#f3f8fc'];
    return ring(44.5, 12, '#2a3541') + rep(170, function(){ var a = R() * 360, r = 39.5 + (R() + R()) * 5.6, s = 1.6 + R() * 2.4; return '<rect transform="rotate(' + a.toFixed(0) + ') translate(0 -' + r.toFixed(1) + ') rotate(' + (R() * 90).toFixed(0) + ')" x="' + (-s / 2).toFixed(1) + '" y="' + (-s / 2).toFixed(1) + '" width="' + s.toFixed(1) + '" height="' + s.toFixed(1) + '" fill="' + C[Math.floor(R() * 4)] + '" stroke="#7e92a6" stroke-width=".35"/>'; }) +
      rep(9, function(i){ return '<rect x="' + (24 - i * 1.7 + R() * 5).toFixed(1) + '" y="' + (-52 + i * 1.5).toFixed(1) + '" width="1.9" height="1.9" fill="#fff" transform="rotate(' + i * 20 + ' 24 -48)"/>'; }) +
      '<g transform="translate(43 -50) rotate(-128)"><path d="M-7-7-9 12A3 3 0 0 0-6 15H6A3 3 0 0 0 9 12L7-7z" fill="#bfeaf5" fill-opacity=".9" stroke="#1b2936" stroke-width="1.5"/><path d="M-8.2 4-9 12A3 3 0 0 0-6 15H6A3 3 0 0 0 9 12L8.2 4z" fill="#fff"/><path d="M-8-7A8 8 0 0 1 8-7z" fill="#ff3bd4" stroke="#1b2936" stroke-width="1.5"/><g fill="#1b2936"><circle cx="-3.5" cy="-9.8" r="1"/><circle cy="-11.8" r="1"/><circle cx="3.5" cy="-9.8" r="1"/></g></g>';
  }},
  {id:'engel', n:'Engelsschwingen', r:'r', f:function(u){
    function wing(){
      var s = '', i, k, L = [[9, 31, '#c9d8ea', 0], [8, 23, '#e6eff8', 5], [7, 15, '#ffffff', 9]];
      for(k = 0; k < 3; k++) for(i = 0; i < L[k][0]; i++){
        var t = i / (L[k][0] - 1), a = 128 - t * 66, ln = L[k][1] * (.62 + .38 * Math.sin(Math.PI * (.25 + t * .6))), dir = 118 - t * 88;
        s += '<g transform="translate(' + P(42, a) + ') rotate(' + dir.toFixed(1) + ')"><path d="M-3.6 2C-5-' + (ln * .5).toFixed(1) + '-3.5-' + (ln * .85).toFixed(1) + ' 1-' + ln.toFixed(1) + ' 4.5-' + (ln * .75).toFixed(1) + ' 4.5-' + (ln * .4).toFixed(1) + ' 3.6 2z" fill="' + L[k][2] + '" stroke="#6d83a0" stroke-width=".8"/><path d="M0 0 .8-' + (ln * .8).toFixed(1) + '" stroke="#9db2ca" stroke-width=".6"/></g>';
      }
      return s;
    }
    return '<defs>' + lg(u, [[0, '#fff8d6'], [.4, '#ffcf5a'], [.7, '#b97d17'], [1, '#ffe59a']]) + '</defs>' + wing() + '<g transform="scale(-1 1)">' + wing() + '</g>' +
      ring(41.5, 7.5, '#5b3a06') + ring(41.5, 5.8, 'url(#' + u + ')') +
      '<g class="fhalo"><ellipse cy="-57" rx="21" ry="5.5" fill="none" stroke="#ffe27a" stroke-width="6" opacity=".35"/><ellipse cy="-57" rx="21" ry="5.5" fill="none" stroke="#fff3bd" stroke-width="2.8"/></g>' +
      '<path d="M0 34 5.5 42 0 53-5.5 42z" fill="#7fe9ff" stroke="#5b3a06" stroke-width="1.3"/><path d="M0 34V53L-5.5 42z" fill="#e6fcff"/>';
  }},
  {id:'knochen', n:'Totenwache', r:'r', f:function(u){
    var n = 9, bone = '<path d="M-9.5-2.3C-10.5-5.8-15.5-5.3-15-1.6-17.2.2-15 4.6-11.8 3.6-10.8 3.4-9.9 2.9-9.5 2.3H9.5C9.9 2.9 10.8 3.4 11.8 3.6 15 4.6 17.2.2 15-1.6 15.5-5.3 10.5-5.8 9.5-2.3z" fill="#e9dfc6" stroke="#2a2118" stroke-width="1.3"/><path d="M-8-1H8" stroke="#fffaf0" stroke-width="1"/><path d="M-6 1.3H4" stroke="#b5a586" stroke-width=".7"/>';
    return '<defs><radialGradient id="' + u + '"><stop offset=".62" stop-color="#8a3bff" stop-opacity=".8"/><stop offset="1" stop-color="#8a3bff" stop-opacity="0"/></radialGradient></defs><path d="M-62 0A62 62 0 1 0 62 0A62 62 0 1 0-62 0M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + ')" fill-rule="evenodd"/>' + ring(43.5, 9, '#1b1028') +
      rep(n, function(i){ return '<g transform="rotate(' + i * 360 / n + ') translate(0 -44)">' + bone + '</g>'; }) +
      [-1, 1].map(function(s){ return '<g transform="translate(' + s * 21 + ' 45) rotate(' + s * -28 + ') scale(' + s + ' 1)"><path d="M-3-7C6-9 12-3 13 6 8 3 3 2-4 3z" fill="#d8ccb0" stroke="#2a2118" stroke-width="1.2"/></g>'; }).join('') +
      '<g transform="translate(0 47)"><path d="M0-17C-12-17-17-9-16 0-15.5 4-13 6-10.5 7V13H10.5V7C13 6 15.5 4 16 0 17-9 12-17 0-17z" fill="#f3ead4" stroke="#2a2118" stroke-width="1.5" stroke-linejoin="round"/><path d="M-11-9C-9-13-5-14.5-1-14.8" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><path d="M-10.5-3.5C-9-7-3.5-6-3-2.5-3.5 2-9.5 2.5-10.5-3.5zM10.5-3.5C9-7 3.5-6 3-2.5 3.5 2 9.5 2.5 10.5-3.5z" fill="#170b26"/><path d="M6-16 4-12.5 6.5-10.5 5-8" fill="none" stroke="#2a2118" stroke-width="1"/><path d="M15.5 0C15 4 13 5.5 10 6.5V12.5H7C9 6 12 4 13-6z" fill="#b5a586" opacity=".6"/><path d="M0 1.5 2.2 5.5H-2.2z" fill="#2a2118"/><path d="M-6 8.5V13M-2 8.5V13M2 8.5V13M6 8.5V13" stroke="#2a2118" stroke-width="1.2"/><g class="fpuls"><circle cx="-6.7" cy="-2.4" r="2" fill="#d9a8ff"/><circle cx="6.7" cy="-2.4" r="2" fill="#d9a8ff"/></g></g>';
  }},
  {id:'phoenix', n:'Phönixfeuer', r:'m', f:function(u){
    var R = rnd(905), n = 32;
    function layer(k, col, w, base){ return rep(n, function(i){
      var a = i * 360 / n + (k * 4), z = Math.abs(((a + 180) % 360) - 180), wing = Math.exp(-Math.pow((z - 78) / 34, 2)), tail = Math.exp(-Math.pow((z - 180) / 22, 2)), h = (base + wing * 15 + tail * 13 + R() * 5) * (1 - k * .2), c = z < 4 || z > 176 ? 0 : (((a + 180) % 360) - 180 > 0 ? -1 : 1) * (2 + wing * 7);
      return '<g transform="rotate(' + a.toFixed(1) + ')"><path class="fflam" style="animation-delay:-' + (R() * 1.4).toFixed(2) + 's" d="M-' + w + '-39C-' + (w + 1) + '-' + (39 + h * .45).toFixed(1) + ' ' + (c - 2).toFixed(1) + '-' + (39 + h * .6).toFixed(1) + ' ' + c.toFixed(1) + '-' + (39 + h).toFixed(1) + 'C' + (c * .4 + 3).toFixed(1) + '-' + (39 + h * .6).toFixed(1) + ' ' + (w + 1) + '-' + (39 + h * .4).toFixed(1) + ' ' + w + '-39z" fill="' + col + '"/></g>'; }); }
    return '<defs><radialGradient id="' + u + '"><stop offset=".55" stop-color="#ff5a1f" stop-opacity=".75"/><stop offset="1" stop-color="#ff2a00" stop-opacity="0"/></radialGradient>' + lg(u + 'r', [[0, '#fff3b0'], [.5, '#ff9a1f'], [1, '#ffe27a']]) + '</defs>' +
      '<path d="M-72 0A72 72 0 1 0 72 0A72 72 0 1 0-72 0M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + ')" fill-rule="evenodd"/>' +
      layer(0, '#c9190b', 5, 17) + layer(1, '#ff6a14', 4.2, 15) + layer(2, '#ffc53d', 3.2, 12) + ring(40.5, 5, '#7a1405') + ring(40.5, 3.2, 'url(#' + u + 'r)') +
      '<g transform="translate(-3 -46)" stroke="#4a0a02" stroke-width="1.2" stroke-linejoin="round"><path d="M4-12C1-19-6-26-16-28-11-22-9-16-6-9z" fill="#fff0a8"/><path d="M-1-11.5C-8-19-18-22-29-19-20-16-15-10-10-5z" fill="#ffc53d"/><path d="M-6-8C-14-13-23-11-31-5-22-6-16-3-12 3z" fill="#ff8a1f"/><path d="M-15 12C-15 2-12-7-5-11 1-14 9-13.5 14-9L13 1 9 4C8 7 9 9 11 12 3 15-8 15-15 12z" fill="#d92d0c"/><path d="M-12 11C-12 3-9-4-3-8 1-10 6-10 9-9 3-7-2-3-3 3-4 7-3 10-2 12-6 13-9 12.5-12 11z" fill="#ff7a24" stroke="none"/><path d="M12-10C20-12 28-7 28 5 28 8 27 10 26 11 24 5 20 3 12 2 10-2 10-6 12-10z" fill="#ffd257"/><path d="M14-8C20-9 25-5 26 2" fill="none" stroke="#fff6cf" stroke-width="1.5"/><path d="M12 2.5C16 3 19 4.5 20.5 7 16 8.5 12 7.5 9 4.5z" fill="#e8951a"/><path d="M1-7.5 13-5 11-1C6-1 3-3 1-7.5z" fill="#fff7d0" stroke-width=".8"/><circle cx="8.8" cy="-3.6" r="1.5" fill="#160300" stroke="none"/><path d="M-1-9.5 14-5.5" stroke-width="2.6" stroke-linecap="round"/></g>';
  }},
  {id:'galaxie', n:'Sternenstrudel', r:'m', f:function(u){
    var R = rnd(66), arms = '', i, k;
    function arm(a, w, c, o){ var p = [], q = [], t; for(t = 0; t <= 14; t++){ var f = t / 14, r = 40 + f * 22, th = w * Math.sin(Math.PI * Math.min(1, f * .92 + .08)); p.push(P(r + th, a + f * 105)); q.unshift(P(r - th * .6, a + f * 105)); } return '<path d="M' + p.concat(q).join('L') + 'z" fill="' + c + '" opacity="' + o + '"/>'; }
    for(i = 0; i < 6; i++) arms += arm(i * 60, 5.5, ['#7a2cff', '#ff3bd4', '#1f6bff'][i % 3], .75) + arm(i * 60 + 14, 2.6, ['#c9a2ff', '#ffb0ee', '#7df0ff'][i % 3], .95);
    var stars = rep(46, function(){ var a = R() * 360, r = 44 + R() * 23, s = .5 + R() * 1.1; return '<circle transform="rotate(' + a.toFixed(0) + ')" cy="-' + r.toFixed(1) + '" r="' + s.toFixed(1) + '" fill="' + (R() > .3 ? '#fff' : '#7df0ff') + '"/>'; });
    function twinkle(x, y, s, d){ return '<path class="ftwk" style="animation-delay:-' + d + 's" transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0-6C.6-1.4 1.4-.6 6 0 1.4.6.6 1.4 0 6-.6 1.4-1.4.6-6 0-1.4-.6-.6-1.4 0-6z" fill="#fff"/>'; }
    return '<defs><radialGradient id="' + u + '"><stop offset=".5" stop-color="#2a0f66"/><stop offset=".78" stop-color="#1b0a4a" stop-opacity=".85"/><stop offset="1" stop-color="#1b0a4a" stop-opacity="0"/></radialGradient>' + lg(u + 'r', [[0, '#7df0ff'], [.5, '#8a5cff'], [1, '#ff3bd4']]) + '<radialGradient id="' + u + 'p" cx=".35" cy=".3"><stop stop-color="#d6fbff"/><stop offset=".5" stop-color="#19a9d6"/><stop offset="1" stop-color="#073450"/></radialGradient><radialGradient id="' + u + 'q" cx=".35" cy=".3"><stop stop-color="#ffe3b8"/><stop offset=".5" stop-color="#ff8a3d"/><stop offset="1" stop-color="#5e1a08"/></radialGradient></defs>' +
      '<path d="M-72 0A72 72 0 1 0 72 0A72 72 0 1 0-72 0M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + ')" fill-rule="evenodd"/><g class="frot" style="--d:36s">' + arms + stars + '</g>' +
      ring(40, 4.5, '#0b0424') + ring(40, 2.4, 'url(#' + u + 'r)') +
      '<g class="frot" style="--d:22s"><g transform="rotate(48) translate(0 -56)"><circle r="8" fill="url(#' + u + 'q)"/><ellipse rx="13.5" ry="3.6" transform="rotate(-22)" fill="none" stroke="#ffe3b8" stroke-width="1.7"/><path d="M-7.2-3A8 8 0 0 1 7.2-3L6.5-2.2-6 2.6z" fill="#ff9d55" transform="rotate(-3)"/></g><circle transform="rotate(222) translate(0 -54)" r="5.5" fill="url(#' + u + 'p)"/></g>' +
      twinkle(-44, -36, 1.5, 0) + twinkle(39, 45, 1.2, 1.3) + twinkle(-52, 22, .9, 2.2);
  }},
  {id:'seil', n:'Seemannstau', r:'c', f:function(u){
    return '<defs>' + lg(u, [[0, '#f3dcae'], [.5, '#c99a58'], [1, '#7d5426']], 'x1="0" y1="-4" x2="0" y2="4"') + lg(u + 'a', [[0, '#e6eef5'], [.5, '#8494a3'], [1, '#424e5a']], 'x1="-12" y1="38" x2="12" y2="70"') + '</defs>' + ring(44, 12, '#1d1208') +
      rep(42, function(i){ return '<g transform="rotate(' + (i * 360 / 42).toFixed(2) + ') translate(0 -44) rotate(-52)"><ellipse rx="7" ry="2.9" fill="url(#' + u + ')" stroke="#3a240d" stroke-width=".8"/><path d="M-4.5-.8Q0-2 4.5-.8" fill="none" stroke="#fff0cf" stroke-width=".6" opacity=".7"/></g>'; }) +
      '<g stroke="#10161c" stroke-width="5.6" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 42V66M-7 47H7M-15 56C-13 65-6 67 0 68 6 67 13 65 15 56"/><circle cy="38" r="3.6"/></g><g stroke="url(#' + u + 'a)" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M.01 42V66M-7 47.01H7M-15 56C-13 65-6 67 0 68 6 67 13 65 15 56"/><circle cy="38" r="3.6"/></g><path d="M-19 59-15.5 51-10.5 58zM19 59 15.5 51 10.5 58z" fill="#aebdca" stroke="#10161c" stroke-width="1.2" stroke-linejoin="round"/>' +
      [-1, 1].map(function(s){ return '<g transform="rotate(' + s * 10 + ' 0 0)">' + rep(3, function(i){ return '<rect x="' + (-4.5 + i * 3) + '" y="37" width="3" height="14" rx="1.5" fill="#d9ac69" stroke="#3a240d" stroke-width=".8"/>'; }) + '</g>'; }).join('');
  }},
  {id:'pixel', n:'Acht Bit', r:'c', f:function(){
    var s = '', x, y, H = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
    for(x = -55; x <= 55; x += 5) for(y = -55; y <= 55; y += 5){
      var d = Math.sqrt(x * x + y * y); if(d < 38.5 || d > 52) continue;
      var o = d > 48.5, i = d < 42.5, l = (-x - y) / 74, c = o ? '#0a1230' : i ? (l > 0 ? '#1b2f8f' : '#101c5c') : l > .45 ? '#b9f4ff' : l > 0 ? '#4fb4ff' : l > -.5 ? '#3a6dff' : '#5a3be0';
      s += '<rect x="' + (x - 2.5) + '" y="' + (y - 2.5) + '" width="5.1" height="5.1" fill="' + c + '"/>';
    }
    function heart(cx, k){ return '<g transform="translate(' + (cx - 8.4) + ' 43)">' + H.map(function(r, j){ return r.split('').map(function(b, q){ return b === '1' ? '<rect x="' + (q * 2.4 - 1.5) + '" y="' + (j * 2.4 - 1.5) + '" width="5.4" height="5.4" fill="#06080c"/>' : ''; }).join(''); }).join('') +
      H.map(function(r, j){ return r.split('').map(function(b, q){ return b === '1' ? '<rect x="' + (q * 2.4).toFixed(1) + '" y="' + (j * 2.4).toFixed(1) + '" width="2.5" height="2.5" fill="' + (k && q > 2 ? '#3a2030' : j === 1 && q === 1 ? '#fff' : j > 3 || q > 5 ? '#c2184a' : '#ff3d6e') + '"/>' : ''; }).join(''); }).join('') + '</g>'; }
    return '<g shape-rendering="crispEdges">' + s + heart(-21) + heart(0) + heart(21, 1) + '</g>';
  }},
  {id:'pilze', n:'Pilzkreis', r:'u', f:function(u){
    var R = rnd(318), moss = rep(110, function(i){ var a = i * 360 / 110 + R() * 3, r = 40 + R() * 7.5; return '<circle transform="rotate(' + a.toFixed(1) + ')" cy="-' + r.toFixed(1) + '" r="' + (1.8 + R() * 2.2).toFixed(1) + '" fill="' + ['#2f6b2a', '#4c9438', '#79bf4a', '#23521f'][Math.floor(R() * 4)] + '"/>'; });
    function m(a, s, k){ var c = k ? ['#19b8d6', '#0b5f86', '#c9fbff'] : ['#ec3b34', '#99131b', '#fff3e3'];
      return '<g transform="rotate(' + a + ') translate(0 -45) scale(' + s + ')"><path d="M-3.2 3C-2.5-2-2.6-6-2.2-10H2.2C2.6-6 2.5-2 3.2 3z" fill="#f5e7cd" stroke="#2a1a10" stroke-width="1"/><path d="M.6-9 1.2 2" stroke="#c9ae86" stroke-width="1.4"/><path d="M-9.5-8.5C-9.5-17-4-20.5 0-20.5S9.5-17 9.5-8.5C5-6-5-6-9.5-8.5z" fill="' + c[0] + '" stroke="#2a0a0a" stroke-width="1.1"/><path d="M9.5-8.5C5-6-5-6-9.5-8.5-5-9.5 6-9.5 8-15 9-13 9.5-11 9.5-8.5z" fill="' + c[1] + '"/><g fill="' + c[2] + '"><ellipse cx="-3.5" cy="-15.5" rx="2" ry="1.7"/><circle cx="2.8" cy="-17.3" r="1.3"/><circle cx="3.2" cy="-12.2" r="1.7"/><circle cx="-6.3" cy="-11" r="1.1"/></g></g>'; }
    return ring(43.5, 10, '#12240f') + moss + [[-62, .62, 1], [-38, 1, 0], [-20, .72, 0], [34, .62, 0], [52, 1.08, 1], [72, .7, 1], [128, .75, 0], [150, .95, 0], [205, .7, 1], [226, 1, 0], [250, .62, 0]].map(function(q){ return m(q[0], q[1], q[2]); }).join('') +
      rep(26, function(i){ return '<path transform="rotate(' + (i * 360 / 26 + R() * 8).toFixed(1) + ') translate(0 -40)" d="M-1.5 1-2-4.5 0-1 1.5-6 1.5 1z" fill="' + (i % 2 ? '#8fd45a' : '#3f8a33') + '"/>'; }) +
      rep(9, function(i){ return '<circle class="ftwk" style="animation-delay:-' + (i * .37).toFixed(2) + 's" transform="rotate(' + (i * 40 + 12) + ')" cy="-' + (57 + (i * 7) % 11) + '" r="1.2" fill="#d8ff9a"/>'; });
  }},
  {id:'blitz', n:'Gewitter', r:'u', f:function(u){
    var R = rnd(2024);
    function zap(r, j, n){ var p = []; for(var i = 0; i < n; i++) p.push(P(r + (R() - .5) * j, i * 360 / n + (R() - .5) * 3)); return 'M' + p.join('L') + 'Z'; }
    var A = zap(44, 8, 46), B = zap(44, 11, 34), bolt = 'M3-15-6 1H-.5L-4 15 7-3H1.5L6-15z';
    function puff(l, c){ return l.map(function(q){ return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="' + c + '"/>'; }).join(''); }
    var CL = [[-27, -46, 9], [-14, -53, 12], [3, -56, 13], [18, -51, 11], [29, -45, 8], [0, -46, 11]];
    return '<defs><filter id="' + u + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>' + ring(44, 11, '#0a1024') + ring(39.5, 1.4, '#4f63b8') +
      '<g fill="none" stroke-linejoin="round"><path d="' + A + '" stroke="#5a6bff" stroke-width="7" opacity=".8" filter="url(#' + u + ')"/><path class="fzap" d="' + B + '" stroke="#7d8bff" stroke-width="1.5"/><path d="' + A + '" stroke="#fff" stroke-width="1.9"/></g>' +
      [[62, 57, -62, 1], [118, 56, -10, .8], [180, 58, 0, 1.15], [238, 56, 12, .8], [298, 57, 62, 1]].map(function(q, i){ var p = P(q[1], q[0]).split(' '); return '<g transform="translate(' + p[0] + ' ' + p[1] + ') rotate(' + q[2] * .5 + ') scale(' + q[3] + ')"><g' + (i % 2 ? ' class="fzap"' : '') + '><path d="' + bolt + '" fill="#ffb400" filter="url(#' + u + ')" opacity=".8"/><path d="' + bolt + '" fill="#ffe14d" stroke="#3a2600" stroke-width="1.3" stroke-linejoin="round"/><path d="M3-13-3.5-1H1" fill="none" stroke="#fff" stroke-width="1.1"/></g></g>'; }).join('') +
      puff(CL.map(function(q){ return [q[0], q[1], q[2] + 1.5]; }), '#080c18') + puff(CL, '#46527a') + puff(CL.map(function(q){ return [q[0] - 1.5, q[1] - 2.5, q[2] - 3.2]; }), '#7a88b5') + puff([[-17, -58, 5], [0, -62, 6.5], [15, -56, 4.5]], '#b4c0e2');
  }},
  {id:'glas', n:'Kirchenfenster', r:'u', f:function(u){
    var C = [['#ffe08a', '#d98a12'], ['#5cc0ff', '#1252c2'], ['#c08bff', '#5a1fb0'], ['#ff8069', '#b8141f'], ['#6cf0a0', '#0c7a45']], n = 15;
    return '<defs>' + C.map(function(c, i){ return lg(u + i, [[0, c[0]], [1, c[1]]], 'x1="-4" y1="-60" x2="5" y2="-42"'); }).join('') + '</defs><g stroke="#07090d" stroke-width="2" stroke-linejoin="round">' +
      rep(n, function(i){ var s = 180 / n; return '<g transform="rotate(' + i * 360 / n + ')"><path d="M' + P(47, -s) + 'C' + P(57, -s) + ' ' + P(60, -3) + ' ' + P(63, 0) + 'C' + P(60, 3) + ' ' + P(57, s) + ' ' + P(47, s) + 'A47 47 0 0 0 ' + P(47, -s) + 'z" fill="url(#' + u + i % 5 + ')"/><circle cy="-52" r="3" fill="url(#' + u + (i + 2) % 5 + ')" stroke-width="1.6"/></g>'; }) +
      rep(n * 2, function(i){ var a = i * 180 / n; return '<path d="M' + P(47, a) + 'L' + P(47, a + 180 / n) + 'L' + P(39, a + 180 / n) + 'L' + P(39, a) + 'z" fill="' + C[(i * 2 + 1) % 5][i % 2] + '"/>'; }) + '</g>' +
      ring(47, 2.6, '#07090d') + ring(47, .7, '#6d7b8a') + ring(39.5, 3.4, '#07090d') + ring(39.5, 1.2, '#a9b7c5') +
      '<g fill="none" stroke="#fff" stroke-linecap="round" opacity=".55"><path d="' + arc(55, 296, 302) + '" stroke-width="2"/><path d="' + arc(55, 320, 326) + '" stroke-width="2"/><path d="' + arc(55, 344, 350) + '" stroke-width="2"/><path d="' + arc(43, 290, 350) + '" stroke-width="1" stroke-dasharray="5 5"/></g><g class="frot" style="--d:9s"><path d="' + arc(43.2, 0, 26) + '" fill="none" stroke="#fff" stroke-width="7" opacity=".4"/></g>';
  }},
  {id:'krake', n:'Krakenarme', r:'r', f:function(u){
    var N = 7;
    function arm(a0, big){
      var L = big ? 104 : 92, st = 46, ds = L / st, h = 0, x = 0, y = -43, up = [], lo = [], suck = '', i;
      for(i = 0; i <= st; i++){
        var t = i / st, w = 7 * Math.pow(1 - t, .75) + .7, nx = Math.sin(h), ny = -Math.cos(h);
        up.push((x + nx * w).toFixed(1) + ' ' + (y + ny * w).toFixed(1)); lo.unshift((x - nx * w).toFixed(1) + ' ' + (y - ny * w).toFixed(1));
        if(i > 5 && i < 42 && i % 3 === 0) suck += '<circle cx="' + (x + nx * w * .5).toFixed(1) + '" cy="' + (y + ny * w * .5).toFixed(1) + '" r="' + (w * .36).toFixed(1) + '" fill="#ffc2dd" stroke="#8c2a63" stroke-width=".6"/>';
        h += ds * (t < .3 ? 1 / 46 : t < .5 ? -.022 : -(.05 + (t - .5) * (big ? .4 : .46))); x += Math.cos(h) * ds; y += Math.sin(h) * ds;
      }
      return '<g transform="rotate(' + a0 + ')"><path d="M' + up.concat(lo).join('L') + 'z" fill="url(#' + u + ')" stroke="#12062b" stroke-width="1.3" stroke-linejoin="round"/><path d="M' + lo.slice(12, 40).join('L') + '" fill="none" stroke="#c79bff" stroke-width="1" opacity=".7"/>' + suck + '</g>';
    }
    return '<defs>' + lg(u, [[0, '#5b2bb8'], [.6, '#8f45e0'], [1, '#e05bc0']], 'x1="0" y1="-40" x2="48" y2="-58"') + '</defs>' + rep(N, function(i){ return arm(i * 360 / N, i % 2); }) + ring(41, 6.5, '#12062b') + ring(41, 4.5, '#6a35c9') + ring(42.3, 1, '#c79bff', 'opacity=".8"') +
      rep(12, function(i){ return '<circle class="ftwk" style="animation-delay:-' + (i * .41).toFixed(2) + 's" transform="rotate(' + i * 30 + ')" cy="-' + (62 + i * 5 % 9) + '" r="' + (1 + i % 3 * .6) + '" fill="none" stroke="#8ff0ff" stroke-width=".8"/>'; });
  }},
  {id:'mond', n:'Blutmond', r:'r', f:function(u){
    function bat(x, y, s, r){ return '<g transform="translate(' + x + ' ' + y + ') rotate(' + r + ') scale(' + s + ')"><path d="M0-3.5 1.5-6 2.3-3C5-6 9-8 15-7 12-5 11.5-2 12 1 9.5-.5 7.5 0 6 2.5 4.5 1 3 1.5 0 6-3 1.5-4.5 1-6 2.5-7.5 0-9.5-.5-12 1-11.5-2-12-5-15-7-9-8-5-6-2.3-3L-1.5-6z" fill="#14060c" stroke="#ff5a5a" stroke-width="1.1" stroke-linejoin="round"/><circle cx="-1" cy="-2" r=".7" fill="#ffd23d"/><circle cx="1" cy="-2" r=".7" fill="#ffd23d"/></g>'; }
    return '<defs><radialGradient id="' + u + '" gradientUnits="userSpaceOnUse" cx="-12" cy="10" r="62"><stop offset=".55" stop-color="#7d0f1a"/><stop offset=".78" stop-color="#d92f2f"/><stop offset=".95" stop-color="#ff9a6b"/><stop offset="1" stop-color="#ffd0a8"/></radialGradient><radialGradient id="' + u + 'g"><stop offset=".6" stop-color="#ff2a2a" stop-opacity=".7"/><stop offset="1" stop-color="#ff2a2a" stop-opacity="0"/></radialGradient></defs>' +
      '<g transform="translate(-6 5)"><path d="M-68 0A68 68 0 1 0 68 0A68 68 0 1 0-68 0M-32 -5A38 38 0 1 0 44 -5A38 38 0 1 0-32 -5" fill="url(#' + u + 'g)" fill-rule="evenodd"/></g>' +
      '<path d="M-59 5A52.5 52.5 0 1 0 46 5A52.5 52.5 0 1 0-59 5M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + ')" fill-rule="evenodd" stroke="#2a0408" stroke-width="1.2"/>' +
      [[-47, 8, 4], [-43, 24, 3], [-31, 38, 5], [-14, 47, 3], [5, 49, 4], [-49, -8, 2.3], [-22, 48, 1.8], [23, 44, 2.5], [-40, -24, 2.6]].map(function(q){ return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + q[2] + '" fill="#6b0a14" opacity=".75"/><path d="M' + (q[0] - q[2]) + ' ' + q[1] + 'A' + q[2] + ' ' + q[2] + ' 0 0 0 ' + (q[0] + q[2]) + ' ' + q[1] + '" fill="none" stroke="#ffb08a" stroke-width=".8"/>'; }).join('') + ring(39, 2, '#2a0408') +
      '<g class="fhalo">' + bat(33, -42, 1.3, 14) + bat(56, -20, .8, 28) + '</g><g class="fhalo" style="animation-delay:-1.7s">' + bat(7, -58, .85, -8) + bat(52, 28, .65, 10) + '</g>';
  }},
  {id:'kirsche', n:'Kirschblüte', r:'r', f:function(u){
    function fl(x, y, s, r){ return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ') rotate(' + r + ')">' + rep(5, function(i){ return '<path transform="rotate(' + i * 72 + ')" d="M0 0C-6-3-6.5-10-2-12.5L0-10.5 2-12.5C6.5-10 6-3 0 0z" fill="url(#' + u + ')" stroke="#a8386c" stroke-width=".8" stroke-linejoin="round"/>'; }) + rep(5, function(i){ return '<g transform="rotate(' + (i * 72 + 36) + ')"><path d="M0-1V-5" stroke="#d1306f" stroke-width=".8"/><circle cy="-5.3" r=".9" fill="#ffd23d"/></g>'; }) + '<circle r="1.8" fill="#d1306f"/></g>'; }
    function at(a, r, s){ var p = P(r, a).split(' '); return fl(p[0], p[1], s, a); }
    var tw = [[212, 18, -40], [240, 15, 35], [272, 17, -35], [312, 16, 38], [345, 15, -42], [28, 17, 40], [62, 14, -30]];
    function br(a, b, w0, w1){ var p = [], q = []; for(var i = 0; i <= 50; i++){ var t = i / 50, g = a + (b - a) * t, r = 43.5 + 1.6 * Math.sin(t * 19), w = w0 + (w1 - w0) * t + .5 * Math.sin(t * 43); p.push(P(r + w, g)); q.unshift(P(r - w, g)); } return 'M' + p.concat(q).join('L') + 'z'; }
    return '<defs><radialGradient id="' + u + '" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="13"><stop offset="0" stop-color="#ff7fb0"/><stop offset=".55" stop-color="#ffc4dc"/><stop offset="1" stop-color="#fff3f8"/></radialGradient></defs>' + ring(40, 4, '#1c0a12') + ring(40, 1.8, '#c8324f') +
      tw.map(function(q){ return '<g transform="rotate(' + q[0] + ') translate(0 -44) rotate(' + q[2] + ')"><path d="M-1.8 2-.6-' + q[1] + 'H.6L1.8 2z" fill="#5a3526" stroke="#1d0d08" stroke-width="1"/></g>'; }).join('') +
      '<path d="' + br(188, 440, 4.8, 1.3) + '" fill="#6b4130" stroke="#1d0d08" stroke-width="1.2"/><path d="' + arc(45.5, 195, 300) + '" fill="none" stroke="#b07a5c" stroke-width="1.1" stroke-dasharray="9 4 3 5"/><path d="' + arc(42, 200, 330) + '" fill="none" stroke="#3a1f14" stroke-width="1" stroke-dasharray="6 7"/>' +
      [[189, 45, 1], [205, 57, .8], [226, 46, 1], [245, 59, .72], [262, 47, .8], [283, 58, 1], [300, 46, 1.1], [322, 60, .72], [331, 47, .85], [352, 57, .95], [10, 46, .8], [38, 58, .9], [54, 46, .7], [70, 54, .65]].map(function(q){ return at(q[0], q[1], q[2]); }).join('') +
      [[96, 46], [118, 52], [140, 45], [160, 55]].map(function(q, i){ return '<g transform="translate(' + P(q[1], q[0]) + ') rotate(' + i * 67 + ')"><path class="ffall" style="animation-delay:-' + i * 1.3 + 's" d="M0 4C-4 1-3.5-4 0-5 3.5-4 4 1 0 4z" fill="#ffc4dc" stroke="#a8386c" stroke-width=".7"/></g>'; }).join('');
  }},
  {id:'leere', n:'Riss im Nichts', r:'m', f:function(u){
    var R = rnd(5150);
    function shards(n, r0, len, sp, f){ return rep(n, function(i){
      var a = i * 360 / n + (R() - .5) * 5, w = 360 / n * sp * (.8 + R() * .5), o = R() * 4, l = len * (.55 + R() * .75);
      return '<path d="M' + P(r0 + o, a - w / 2) + 'L' + P(r0 + o + l * .5, a - w * .55) + 'L' + P(r0 + o + l, a + (R() - .5) * w * .7) + 'L' + P(r0 + o + l * .45, a + w * .5) + 'L' + P(r0 + o + R() * 2, a + w * .35) + 'z" fill="' + f[i % f.length] + '"/><path d="M' + P(r0 + o, a - w / 2) + 'L' + P(r0 + o + l * .5, a - w * .55) + '" stroke="#ffd6ff" stroke-width="1"/>'; }); }
    var cr = rep(13, function(i){ var a = i * 360 / 13 + R() * 12, p = P(38, a), b = a; for(var k = 1; k < 5; k++){ b += (R() - .5) * 11; p += 'L' + P(38 + k * 4.6, b); } return 'M' + p; });
    return '<defs><filter id="' + u + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter><radialGradient id="' + u + 'g"><stop offset=".5" stop-color="#ff3bd4"/><stop offset=".68" stop-color="#7a1fff" stop-opacity=".75"/><stop offset="1" stop-color="#3a0a9a" stop-opacity="0"/></radialGradient>' + lg(u + 'a', [[0, '#5a4a8f'], [.4, '#1c1238'], [1, '#07040f']]) + lg(u + 'b', [[0, '#2f2358'], [1, '#0c0719']]) + '</defs>' +
      '<path d="M-74 0A74 74 0 1 0 74 0A74 74 0 1 0-74 0M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + 'g)" fill-rule="evenodd"/>' +
      '<g class="frot rev" style="--d:90s" stroke="#b66bff" stroke-width=".8" stroke-linejoin="round">' + shards(17, 57, 11, .5, ['url(#' + u + 'a)', '#120a26']) + '</g>' +
      '<g stroke="#c98bff" stroke-width=".9" stroke-linejoin="round">' + shards(19, 41.5, 17, .92, ['url(#' + u + 'a)', 'url(#' + u + 'b)', '#171030']) + '</g>' +
      '<g fill="none" stroke-linejoin="round"><path d="' + cr + '" stroke="#ff3bd4" stroke-width="3.4" filter="url(#' + u + ')"/><path class="fpuls" d="' + cr + '" stroke="#ffe6fb" stroke-width="1.1"/></g>' + ring(40, 6, '#ff3bd4', 'filter="url(#' + u + ')"') + ring(40, 3.6, '#0a0516') + ring(40, 1.3, '#ffd6ff') +
      '<g class="frot" style="--d:30s">' + rep(16, function(i){ var a = i * 22.5 + R() * 14, r = 60 + R() * 11, s = 1 + R() * 1.7; return '<path transform="rotate(' + a.toFixed(1) + ') translate(0 -' + r.toFixed(1) + ')" d="M0-' + (s * 1.7).toFixed(1) + 'L' + s.toFixed(1) + ' 0 0 ' + (s * 1.7).toFixed(1) + '-' + s.toFixed(1) + ' 0z" fill="' + ['#fff', '#ff9bee', '#7df0ff'][i % 3] + '"/>'; }) + '</g>';
  }},
  {id:'schlange', n:'Weltenschlange', r:'m', f:function(u){
    var A = 16, B = 352, n = 74, i, up = [], lo = [], sc = '';
    function w(t){ return t < .3 ? 1.6 + 5.6 * Math.pow(t / .3, .8) : 7.2 + .9 * Math.sin((t - .3) * 4.4); }
    for(i = 0; i <= 150; i++){ var t = i / 150, a = A + (B - A) * t; up.push(P(46 + w(t), a)); lo.unshift(P(46 - w(t), a)); }
    for(i = 2; i < n; i++){ var t2 = i / n, a2 = A + (B - A) * t2, k = w(t2) / 7.2, gold = i % 9 < 2;
      sc += '<g transform="rotate(' + a2.toFixed(1) + ') translate(0 -46) scale(' + (.75 + k * .25).toFixed(2) + ' ' + k.toFixed(2) + ')"><path d="M-3.2-6.2 1.8-3.9-3.2-1.6zM-3.2 6.2 1.8 3.9-3.2 1.6z" fill="' + (gold ? '#ffd45e' : i % 2 ? '#0f8f5c' : '#18b574') + '"/><path d="M-2.6-2.5 2.8 0-2.6 2.5-.8 0z" fill="' + (gold ? '#fff1b0' : '#5df2ae') + '"/></g>'; }
    return '<defs>' + lg(u, [[0, '#12a368'], [.5, '#0a6b46'], [1, '#04382a']]) + lg(u + 'h', [[0, '#5df2ae'], [.5, '#14a56b'], [1, '#07573c']], 'x1="0" y1="-14" x2="0" y2="14"') + '<radialGradient id="' + u + 'g"><stop offset=".6" stop-color="#19ffa0" stop-opacity=".6"/><stop offset="1" stop-color="#19ffa0" stop-opacity="0"/></radialGradient></defs>' +
      '<path d="M-68 0A68 68 0 1 0 68 0A68 68 0 1 0-68 0M-38 0A38 38 0 1 0 38 0A38 38 0 1 0-38 0" fill="url(#' + u + 'g)" fill-rule="evenodd"/>' +
      '<path d="M' + up.concat(lo).join('L') + 'z" fill="url(#' + u + ')" stroke="#02150e" stroke-width="2.2" stroke-linejoin="round"/>' + sc + '<path d="' + arc(51.5, 205, 335) + '" fill="none" stroke="#d9ffee" stroke-width="1.3" opacity=".6" stroke-linecap="round" stroke-dasharray="16 5"/>' +
      '<g class="frot" style="--d:14s">' + rep(3, function(j){ return '<circle transform="rotate(' + j * 120 + ')" cy="-60" r="1.7" fill="#c9ffe6"/><path d="' + arc(60, j * 120 - 26, j * 120 - 3) + '" fill="none" stroke="#7dffc4" stroke-width="1" stroke-linecap="round" opacity=".7"/>'; }) + '</g>' +
      '<g transform="translate(2 -47.5) rotate(3) scale(1.08)" stroke="#02150e" stroke-linejoin="round"><path d="M-10-8-23-17-17-7zM-10 8-23 17-17 7z" fill="#ffd45e" stroke-width="1.2"/><path d="M-19-7C-12-9-9-14-2-14 6-14 9-9 15-8 22-7 25-4 25 0S22 7 15 8C9 9 6 14-2 14-9 14-12 9-19 7z" fill="url(#' + u + 'h)" stroke-width="1.8"/><path d="M-13 0-5-5 3 0-5 5zM5 0 11-3 17 0 11 3z" fill="#ffd45e" stroke-width=".9"/><path d="M-8-9.5-1-11 4-8-2-6.5zM-8 9.5-1 11 4 8-2 6.5z" fill="#0f8f5c" stroke-width=".8"/><path d="M5-10.5C9-11 12.5-9 13.5-6 10-5 6.5-6.5 5-10.5zM5 10.5C9 11 12.5 9 13.5 6 10 5 6.5 6.5 5 10.5z" fill="#ffe14d" stroke-width="1.2"/><path d="M8-9.5 11-6.3M8 9.5 11 6.3" stroke-width="1.7"/><circle cx="21" cy="-2.3" r=".7" fill="#02150e"/><circle cx="21" cy="2.3" r=".7" fill="#02150e"/></g>';
  }}
  ];
  /* Rahmen der Runde (v95): je einer oder zwei passend zu jedem Spieler, ziehen kann sie jeder */
  LIST = LIST.concat((function(){
  function at(a, r, h, t){ return '<g transform="rotate(' + a + ') translate(0 ' + -r + ')' + (t || '') + '">' + h + '</g>'; }
  function p(d, f, s, w){ return '<path d="' + d + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 1.2) + '" stroke-linejoin="round" stroke-linecap="round"' : '') + '/>'; }
  function l(d, c, w, x){ return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round" ' + (x || '') + '/>'; }
  /* Buchstaben als Linien (Schrift lädt in <img> nicht), Mitte 0/0, 4 breit, 6 hoch */
  var B = {N:'M-2 3V-3L2 3V-3', E:'M2-3H-2V3H2M-2 0H1.2', I:'M0-3V3', L:'M-2-3V3H2', O:'M-2-1.4Q-2-3 0-3 2-3 2-1.4V1.4Q2 3 0 3-2 3-2 1.4Z', S:'M2-2.2Q1.4-3 0-3-2-3-2-1.5-2 0 0 0 2 0 2 1.5 2 3 0 3-1.4 3-2 2.2', R:'M-2 3V-3H.3Q2-3 2-1.4 2 .2 .3 .2H-2M.2 .2 2 3', F:'M2-3H-2V3M-2 0H1.2', D:'M-2-3V3H0Q2 3 2 1V-1Q2-3 0-3Z', '!':'M0-3V.8M0 2.9V3', '?':'M-1.8-1.6Q-1.8-3 0-3 1.9-3 1.9-1.5 1.9-.3 0 .4V1.1M0 2.9V3'};
  function bu(c, col, w, s){ return '<g transform="scale(' + (s || 1) + ')">' + l(B[c], col, w || 1.3) + '</g>'; }
  function herz(c, d, s){ var m = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'], o = '', f = ''; m.forEach(function(r, y){ r.split('').forEach(function(v, x){ if(v === '1'){ o += 'M' + (x - 4.3) + ' ' + (y - 3.8) + 'h2.6v2.6h-2.6z'; f += 'M' + (x - 3.5) + ' ' + (y - 3) + 'h1.04v1.04h-1.04z'; } }); }); return '<g transform="scale(' + s + ')">' + p(o, d) + p(f, c) + p('M-2.5-2h1v1h-1z', '#fff') + '</g>'; }
  function nuggi(s){ return '<g transform="scale(' + s + ')"><ellipse rx="13" ry="7.5" fill="#7fd4ff" stroke="#10304a" stroke-width="1.6"/><ellipse cy="-1.6" rx="8.5" ry="3.6" fill="#d3f2ff"/><circle cy="3" r="5.8" fill="none" stroke="#10304a" stroke-width="5.4"/><circle cy="3" r="5.8" fill="none" stroke="#ff8fc0" stroke-width="2.8"/></g>'; }
  function schaedel(s){ return '<g transform="scale(' + s + ')">' + p('M-7 0C-8-11 8-11 7 0 7 3 4.5 4 4.5 4V7Q0 9-4.5 7V4S-7 3-7 0z', '#f3f0e6', '#0d0714', 1.3) + '<ellipse cx="-2.9" cy="-.6" rx="1.9" ry="2.3" fill="#0d0714"/><ellipse cx="2.9" cy="-.6" rx="1.9" ry="2.3" fill="#0d0714"/>' + l('M-1.6 5V7M1.6 5V7', '#0d0714', .9) + '</g>'; }
  function blatt(c, d, h){ return p('M0 0C-6-3-6-11 0-16 6-11 6-3 0 0z', c, d, 1) + l('M0-1V-13', h, .9); }
  return [
  {id:'neinsiegel', n:'Siegel des Neins', r:'r', f:function(u){
    var rn = ['M-2 3V-3L2 0-2 1', 'M0-3V3M-2-1 2 1', 'M-2-3 2 3M2-3-2 3', 'M-2 3V-3H2V0', 'M0 3V-3L-2 0M0-3 2 0', 'M-2-3V3L2-3V3'];
    return '<defs>' + lg(u, [[0, '#d9fbff'], [.35, '#00c8f0'], [.6, '#0a56c9'], [1, '#7df3ff']]) + '</defs>' + ring(47, 18, '#04122e') + ring(47, 15.5, '#0a2a66') + ring(40, 2.6, 'url(#' + u + ')') + ring(55.4, 2.4, 'url(#' + u + ')') + ring(57.6, 3, '#00e0ff', 'opacity=".25"') +
      '<g class="frot" style="--d:36s">' + rep(18, function(i){ return at(i * 20, 47.6, l(rn[i % 6], '#00e0ff', 2.6, 'opacity=".35"') + l(rn[i % 6], '#dffcff', 1.2)); }) + '</g>' +
      [45, 135, 225, 315].map(function(a){ return at(a, 56, p('M0-10 5 0 0 8-5 0z', '#04122e') + p('M0-7.5 3.4 0 0 5.8-3.4 0z', '#ff3bd4') + p('M0-7.5V5.8L-3.4 0z', '#ffb0ee')); }).join('') +
      '<g transform="translate(0 47)">' + p('M-29-7H29L24 1 29 9H-29L-24 1z', '#b3178c', '#1c0216', 1.8) + p('M-22-10H22V12H-22z', '#ff3bd4', '#1c0216', 1.8) + l('M-19-7.4H19', '#ffb0ee', 1.4) + ['N', 'E', 'I', 'N', '!'].map(function(c, i){ return '<g transform="translate(' + [-14.5, -5.6, 1.4, 8.2, 15.6][i] + ' 1.2)">' + bu(c, '#1c0216', 3.2, 1.55) + bu(c, '#fff', 1.5, 1.55) + '</g>'; }).join('') + '</g>' +
      '<g transform="translate(0 -52)">' + p('M-12-14Q0-20 12-14 13 4 0 14-13 4-12-14z', '#d6e4f2', '#04122e', 2) + p('M-8.6-11Q0-15 8.6-11 9.4 2 0 9.6-9.4 2-8.6-11z', '#0a56c9') + '<g class="fpuls">' + l('M-4-6 4 3M4-6-4 3', '#7df3ff', 3) + '</g>' + l('M-4-6 4 3M4-6-4 3', '#fff', 1.4) + '</g>';
  }},
  {id:'trigger', n:'Trigger vergessen', r:'c', f:function(){
    var R = rnd(31), C = [['#ffe45c', '#c79a00'], ['#ff8fe0', '#b3268b'], ['#7df0ff', '#0f87a3'], ['#c5ff5c', '#5f9c00']];
    function zettel(c, z, s){ return '<g transform="scale(' + s + ')">' + p('M-8-8H8V5L4.5 8H-8z', c[0], '#1c1208', 1.2) + p('M8 5H4.5V8z', c[1], '#1c1208', .8) + '<g transform="translate(-.4 1)">' + bu(z, '#1c1208', 1.7, 1.35) + '</g><circle cy="-7" r="2.6" fill="#ff3b4d" stroke="#1c1208" stroke-width="1"/><circle cx="-.8" cy="-7.8" r=".8" fill="#fff"/></g>'; }
    return ring(45.5, 15, '#2b170a') + ring(45.5, 12.6, '#c58f55') + rep(150, function(){ var a = R() * 360, r = 40 + R() * 11; return '<circle transform="rotate(' + a.toFixed(0) + ')" cy="-' + r.toFixed(1) + '" r="' + (.4 + R() * .7).toFixed(1) + '" fill="' + (R() > .5 ? '#8a5a2c' : '#e8bd86') + '"/>'; }) + ring(39.4, 1.6, '#6e4420') + ring(51.6, 1.4, '#e8bd86', 'opacity=".7"') +
      [[28, 0, '?', -14], [76, 1, '!', 18], [124, 2, '?', -10], [236, 3, '!', 12], [284, 0, '?', -16], [332, 1, '?', 10]].map(function(q){ return at(q[0], 49, '<g transform="rotate(' + (-q[0] + q[3]) + ')">' + zettel(C[q[1]], q[2], 1.05) + '</g>'); }).join('') +
      '<g transform="translate(0 48) rotate(-5)">' + zettel(C[0], '!', 1.7) + '</g><g transform="translate(0 -50)">' + l('M-13 3Q-16-9-4-10 8-11 10-3 11 5 2 5-6 5-5-1', '#1c1208', 4.6) + l('M-13 3Q-16-9-4-10 8-11 10-3 11 5 2 5-6 5-5-1', '#ff5b5b', 2.4) + '</g>';
  }},
  {id:'mrschwarz', n:'Mr. Schwarz', r:'m', f:function(u){
    var R = rnd(9);
    return '<defs>' + lg(u, [[0, '#6a5a8c'], [.25, '#1a1428'], [.5, '#4b3a70'], [.75, '#0b0812'], [1, '#54417e']]) + '</defs>' +
      rep(30, function(i){ var a = 42 + i * 276 / 29, h = 12 + R() * 10; return at(a.toFixed(1), 44, '<g class="fpuls" style="animation-delay:-' + (R() * 2.4).toFixed(1) + 's">' + p('M-5 4C-7-6-1-8 0-' + h.toFixed(1) + ' 2-9 7-6 5 4z', '#8a2be2') + '</g>' + p('M-3.8 4C-5-4-.6-6 .4-' + (h - 4).toFixed(1) + ' 1.4-6 5-3 3.8 4z', '#0d0818', '#d58cff', .8)); }) +
      ring(44, 12, '#050308') + ring(44, 9.4, 'url(#' + u + ')') + ring(39.4, 1.2, '#d58cff') + ring(48.6, .9, '#d58cff', 'opacity=".8"') + [78, 104, 256, 282].map(function(a){ return at(a, 44, '<g transform="rotate(' + -a + ')">' + schaedel(.62) + '</g>'); }).join('') +
      /* Schal */
      '<g>' + p('M11 44 26 40 31 70 25 67 21 72 16 68 11 72z', '#e8691f', '#2a0d04', 1.6) + l('M14 52 27 49.500M13 61 29 58M19 43 21.500 70', '#7a2410', 2.2) + l(arc(45, 122, 238), '#2a0d04', 17.5) + l(arc(45, 123, 237), '#e8691f', 14.4) + l(arc(42, 124, 236), '#7a2410', 1.8) + l(arc(47.5, 124, 236), '#7a2410', 2.6) + rep(8, function(i){ return at(129 + i * 14.6, 45, l('M0-6.600V6.600', '#7a2410', 2.4) + l('M3.400-6.600V6.600', '#ffce6a', .9)); }) + '</g>' +
      /* Mütze */
      p('M-34-39C-35-62-18-75 1-75.500 20-75 35-62 34-39Q0-58-34-39z', '#28306b', '#070918', 2) + p('M12-73.500C28-69 35-58 34-39Q29-43 22-45.500 25-60 12-73.500z', '#181e4a') + l('M-24-52Q-20-65-8-69', '#5663b8', 2) + p('M-39-26Q-43-37-38-42 0-64 38-42 43-37 39-26 0-48-39-26z', '#323c84', '#070918', 2) + l('M-34-39Q0-57 26-46', '#7280d6', 1.4);
  }},
  {id:'papa', n:'Papas Strickring', r:'u', f:function(){
    function v(r, c){ return rep(40, function(i){ return at(i * 9, r, p('M-3-2.800Q-.300-1.500 0 2.800-3.300 2.200-3-2.800zM3-2.800Q.300-1.500 0 2.800 3.300 2.200 3-2.800z', c, '#1f3d5c', .5)); }); }
    function faden(a, h){ return at(a, 47, '<g transform="rotate(' + -a + ')">' + h + '</g>'); }
    return ring(45.500, 16, '#122a42') + ring(45.500, 14, '#3f6f9e') + v(50.200, '#8fbbe2') + v(45.600, '#6d9fcf') + v(41, '#5487b8') + ring(38.800, 1.800, '#d8ebfb') +
      faden(302, p('M0-11 3.200-3.800 11-3 5 2 7 10 0 5.800-7 10-5 2-11-3-3.200-3.800z', '#ffd84a', '#5a3b00', 1.600) + '<circle cx="-2.400" cy="0" r="1" fill="#5a3b00"/><circle cx="2.400" cy="0" r="1" fill="#5a3b00"/>' + l('M-1.800 2.600Q0 4.200 1.800 2.600', '#5a3b00', 1)) +
      faden(58, p('M4-11A11 11 0 1 0 10 6 9.500 9.500 0 0 1 4-11z', '#fff3b0', '#5a4a10', 1.600) + l('M-5.500 .600Q-4 2-2.500 .600', '#5a4a10', 1.100)) +
      faden(238, '<g transform="rotate(10)">' + p('M-8-8H8V8H-8z', '#ff7a8a', '#4a0d18', 1.600) + p('M4-8H8V8H4z', '#d94a60') + p('M-3.800 4.500V-4.500H.600Q3-4.500 3-2 3 .600 .600 .600H-1.400V4.500z', '#fff') + '</g>') + faden(122, '<g transform="rotate(-10)">' + p('M-8-8H8V8H-8z', '#7be08a', '#0d3a18', 1.600) + p('M4-8H8V8H4z', '#44ae5a') + l('M-3.500 4-.200-4.500 3 4M-2.200 1.400H1.800', '#fff', 2) + '</g>') +
      '<g transform="translate(0 47)">' + nuggi(1.150) + '</g><g transform="translate(0 -54)">' + rep(16, function(i){ return '<circle transform="rotate(' + i * 22.500 + ')" cy="-9.500" r="4" fill="' + (i % 2 ? '#f4f9ff' : '#cfe3f7') + '" stroke="#122a42" stroke-width="1"/>'; }) + '<circle r="9.800" fill="#f4f9ff"/>' + rep(12, function(i){ return l('M0-3V-8', '#b3cde6', 1, 'transform="rotate(' + i * 30 + ')"'); }) + '</g>';
  }},
  {id:'held', n:'Der Held in Grün', r:'r', f:function(u){
    return '<defs>' + lg(u, [[0, '#fff3c0'], [.3, '#e0a030'], [.55, '#ffe08a'], [.8, '#9a6412'], [1, '#ffd66b']]) + '</defs>' + ring(45.500, 15, '#2b1a05') + ring(45.500, 12.800, 'url(#' + u + ')') + ring(45.500, 7, '#0c2f7a') + ring(45.500, 5.400, '#2f62d8') + ring(47.300, .900, '#8fb4ff') + rep(24, function(i){ return at(i * 15 + 7.500, 45.500, p('M0-2.200 1.600 0 0 2.200-1.600 0z', '#ffe08a')); }) +
      [70, 90, 110].map(function(a, i){ return at(a, 47, '<g transform="rotate(' + -a + ')"><g class="fpuls" style="animation-delay:-' + i * .800 + 's;animation-duration:4s">' + herz('#ff3355', '#1a0308', 1.550) + '</g></g>'); }).join('') + [250, 270, 290].map(function(a, i){ return at(a, 47, '<g transform="rotate(' + -a + ')">' + herz(i === 0 ? '#5a6480' : '#ff3355', '#1a0308', 1.550) + '</g>'); }).join('') +
      /* Schwert hinter Schild */
      '<g transform="translate(0 48) rotate(68)">' + p('M-4 18V-46L0-56 4-46V18z', '#e2f6ff', '#0f2238', 1.800) + p('M.400-54 3.200-45.500V17H.400z', '#8fc6e6') + p('M-12 18Q0 14 12 18L10 24Q0 21-10 24z', '#3f6be0', '#0f2238', 1.600) + p('M-3 23H3V38H-3z', '#7a4a24', '#0f2238', 1.600) + '<circle cy="40" r="4" fill="#ffd21f" stroke="#0f2238" stroke-width="1.500"/></g>' +
      '<g transform="translate(0 49)">' + p('M-16-15Q0-22 16-15 18 8 0 21-18 8-16-15z', '#d6e0ee', '#0f2238', 2) + p('M-12-11.500Q0-17 12-11.500 13 6 0 16-13 6-12-11.500z', '#2f62d8', '#0f2238', 1) + p('M0-14.300Q7-14 12-11.500 13 6 0 16z', '#1f44a5') + herz('#ffd21f', '#0f2238', 2) + '</g>' +
      /* Mütze */
      p('M-37-32C-38-56-14-70 8-68 34-66 52-50 58-26 60-18 52-16 50-23 46-36 40-41 33-42L37-31Q0-55-37-32z', '#3fae4b', '#06240e', 2) + p('M16-67C38-62 53-48 58-26 60-18 52-16 50-23 46-36 40-41 33-42L28-46Q30-58 16-67z', '#27803a') + l('M-25-47Q-14-60 4-61', '#9af09e', 2.200) + p('M-40-24Q-43-34-39-38 0-61 39-38 43-34 40-24 0-46-40-24z', '#2f8f3d', '#06240e', 2) + l('M-34-35.500Q0-53 34-35.500', '#7bdc80', 1.200);
  }},
  {id:'garten', n:'Gils Garten', r:'u', f:function(){
    var R = rnd(5);
    function ruebe(){ return l('M0-9Q-4-15-8-16M0-9V-18M0-9Q4-15 8-16', '#0d2a10', 4.200) + l('M0-9Q-4-15-8-16M0-9V-18M0-9Q4-15 8-16', '#55d05a', 2.200) + p('M-6-7Q0-12 6-7 5 4 0 12-5 4-6-7z', '#ff8a1f', '#3d1a02', 1.500) + l('M-4.500-3.500H-1M4 0H1M-3 3H-.500', '#b8500a', 1.200); }
    function tomate(){ return '<circle r="8.200" fill="#ff4438" stroke="#3d0805" stroke-width="1.500"/>' + p('M3-7.400A8 8 0 0 1 3 7.400Q7 0 3-7.400z', '#b81c1c') + '<ellipse cx="-3" cy="-2.500" rx="1.600" ry="2.200" fill="#fff" opacity=".85"/>' + p('M0-5.500-5-8.500-1.500-9 0-13 1.500-9 5-8.500z', '#46b84c', '#0d2a10', 1); }
    function radi(){ return p('M0-6C-9-13-9-19-4-20 0-17 0-12 0-6zM0-6C9-13 9-19 4-20 0-17 0-12 0-6z', '#6fdc5f', '#0d2a10', 1.200) + p('M-7-1Q-7-7 0-7 7-7 7-1 7 5 0 7L0 9.500-1.500 7Q-7 5-7-1z', '#ff4f9a', '#4a0424', 1.500) + p('M-3 5.200Q0 6.800 3 5.200L0 8.600z', '#fff'); }
    return ring(45.500, 14, '#1f0f06') + ring(45.500, 11.800, '#6b4022') + rep(60, function(){ var a = R() * 360; return '<circle transform="rotate(' + a.toFixed(0) + ')" cy="-' + (41 + R() * 9).toFixed(1) + '" r="' + (.6 + R()).toFixed(1) + '" fill="' + (R() > .5 ? '#3f220f' : '#9a6538') + '"/>'; }) +
      rep(44, function(i){ return at((i * 360 / 44).toFixed(1), 50, p('M-2.400 1Q-3-4-' + (1 + R() * 3).toFixed(1) + '-' + (6 + R() * 4).toFixed(1) + ' 1-4 2.400 1z', i % 2 ? '#3fae4b' : '#6fdc5f', '#0d2a10', .7)); }) + ring(39.400, 2.200, '#3fae4b') + ring(38.700, .800, '#b6ff8a') +
      at(36, 47, ruebe()) + at(72, 48, tomate(), ' rotate(-72)') + at(108, 47, radi()) + at(252, 47, ruebe()) + at(288, 48, tomate(), ' rotate(72)') + at(324, 47, radi()) + at(136, 47, blatt('#8bea4a', '#0d2a10', '#2f8a34'), ' rotate(30)') + at(224, 47, blatt('#8bea4a', '#0d2a10', '#2f8a34'), ' rotate(-30)') +
      '<g transform="translate(0 -50)">' + l('M-9 2Q0-4 9 2', '#0d2a10', 0) + '<ellipse rx="8.500" ry="7" fill="#ff3b3b" stroke="#1a0505" stroke-width="1.600"/>' + p('M-6-5Q0-11 6-5 0-2.500-6-5z', '#1a0505') + l('M0-3V7M-3-9-5-13M3-9 5-13', '#1a0505', 1.400) + '<circle cx="-4" cy="1" r="1.500" fill="#1a0505"/><circle cx="4" cy="1" r="1.500" fill="#1a0505"/></g>' +
      '<g transform="translate(0 48)">' + rep(14, function(i){ return '<g transform="rotate(' + i * 360 / 14 + ')">' + p('M0-5C-5-10-4-17 0-20 4-17 5-10 0-5z', i % 2 ? '#ffd21f' : '#ffb01f', '#5a3000', 1) + '</g>'; }) + '<circle r="8.600" fill="#6b3a14" stroke="#2b1403" stroke-width="1.500"/>' + rep(10, function(i){ return '<circle transform="rotate(' + i * 36 + ')" cy="-5.400" r=".900" fill="#c98a4a"/>'; }) + '<circle r="2.200" fill="#c98a4a"/></g>';
  }},
  {id:'paeuschen', n:'Erst mal Päuschen', r:'r', f:function(u){
    var R = rnd(44);
    function wolke(x, y, r, d){ return '<g class="fhalo" style="animation-delay:-' + d + 's"><circle cx="' + x + '" cy="' + y + '" r="' + (r + 1.4) + '" fill="#4d5f6e"/></g>'; }
    function puff(x, y, r, d){ return '<g class="fhalo" style="animation-delay:-' + d + 's"><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#eef5fa"/>' + l('M' + (x - r * .5) + ' ' + (y + r * .3) + 'Q' + x + ' ' + (y + r * .8) + ' ' + (x + r * .55) + ' ' + (y + r * .1), '#b3c4d2', 1.300) + '</g>'; }
    var W = [[35, -50, 7, 0], [46, -58, 9.5, .5], [33, -65, 7.5, 1], [57, -46, 6.5, 1.5], [18, -67, 6, 2]];
    return '<defs><radialGradient id="' + u + '"><stop stop-color="#fff2a8"/><stop offset=".35" stop-color="#ff8a1f" stop-opacity=".9"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient></defs>' +
      ring(45, 8, '#12181f') + ring(45, 1.200, '#33424f', 'stroke-dasharray="3 4"') + l(arc(45, 62, 376), '#2b2418', 16.500, 'style="stroke-linecap:butt"') + l(arc(45, 63, 375), '#f8f0dc', 13.600, 'style="stroke-linecap:butt"') + l(arc(41, 63, 375), '#d5c7a4', 3.400, 'style="stroke-linecap:butt"') + l(arc(48.800, 66, 372), '#fff', 2) + l(arc(44.600, 64, 374), '#c2b28c', .900) +
      rep(26, function(){ var a = 70 + R() * 298, r = 41 + R() * 6; return l(arc(r, a, a + 3 + R() * 5), '#c2b28c', .800); }) + rep(13, function(i){ var a = 80 + i * 22.500; return at(a.toFixed(0), 45, l('M-1.500-6Q1.500 0-1 6', '#d5c7a4', .900)); }) +
      /* offenes Ende mit Tabak */
      at(61, 45, rep(9, function(i){ return l('M2 ' + (-5 + i * 1.250) + 'Q-3 ' + (-6 + i * 1.500) + '-' + (5 + R() * 5).toFixed(1) + ' ' + (-7 + i * 1.800).toFixed(1), i % 2 ? '#a86a2c' : '#6e4014', 1.700); })) +
      /* Glut */
      at(376, 45, '<circle cx="5" r="17" fill="url(#' + u + ')" class="fpuls"/>' + p('M-1-7Q3-8 4-6 7-4 6-1 9 2 5 4 4 7-1 7z', '#8d949c', '#23282e', 1.200) + p('M-4-7.200H0Q2-3 0 0 2 3 0 7.200H-4z', '#ff5a1f') + p('M-3-5Q0-2-1 1 0 4-3 5z', '#ffd84a')) +
      W.map(function(w){ return wolke.apply(null, w); }).join('') + W.map(function(w){ return puff.apply(null, w); }).join('') +
      '<g transform="translate(-39 -46) rotate(-22)"><ellipse rx="13" ry="6" fill="none" stroke="#4d5f6e" stroke-width="6"/><ellipse rx="13" ry="6" fill="none" stroke="#eef5fa" stroke-width="3.400"/></g><g transform="translate(-55 -26) rotate(-30)"><ellipse rx="8" ry="3.800" fill="none" stroke="#4d5f6e" stroke-width="5"/><ellipse rx="8" ry="3.800" fill="none" stroke="#eef5fa" stroke-width="2.600"/></g>' +
      '<g transform="translate(0 48)">' + ['-58', '0', '58'].map(function(a){ return '<g transform="translate(0 7) rotate(' + a + ') scale(1.250)">' + blatt(a === '0' ? '#8bdc4a' : '#5fb83f', '#12300a', '#2f6d1f') + '</g>'; }).join('') + '<circle cy="7" r="3.600" fill="#c98a4a" stroke="#2b1403" stroke-width="1.300"/></g>';
  }},
  {id:'losers', n:'Loser Friends', r:'c', f:function(){
    var C = ['#fff1b8', '#38a8ff', '#9a6bd0', '#ff5a3c', '#3fd07a'];
    function perle(a, z, unten, i){ return at(a, 45.500, '<g transform="' + (unten ? 'rotate(180)' : '') + '"><rect x="-6.400" y="-6.400" width="12.800" height="12.800" rx="3.600" fill="#fdfbf3" stroke="#1a1420" stroke-width="1.500"/>' + p('M-4.500 5.400H4.500Q5.600 5.200 5.600 3.500', 'none', '#cfc6b4', 1.200) + bu(z, C[i % 5] === '#fff1b8' ? '#d99a00' : C[i % 5], 1.900, 1.250) + '</g>'); }
    return ring(45.500, 14, '#1a1420') + rep(60, function(i){ return at(i * 6, 45.500, p('M-3.200 6Q-3.500 0 0-1L4.500-6Q5 0 1.500 1L-1 6z', C[i % 5], '#1a1420', .700)); }) + rep(60, function(i){ return at(i * 6 + 3, 45.500, p('M-3 .500Q-4-5-1.500-6L2-2Q2 0 0 1z', C[(i + 2) % 5], '#1a1420', .600)); }) + ring(39, 1.300, '#1a1420') + ring(51.900, .900, '#fff', 'opacity=".35"') +
      'LOSER'.split('').map(function(z, i){ return perle((i - 2) * 17.500, z, false, i); }).join('') + 'FRIENDS'.split('').map(function(z, i){ return perle(180 - (i - 3) * 17.500, z, true, i); }).join('') +
      [82, 278].map(function(a, k){ return at(a, 47, '<g transform="rotate(' + -a + ')">' + p('M0 9C-13 0-10.500-9-5-9-2-9-.700-7 0-5 .700-7 2-9 5-9 10.500-9 13 0 0 9z', k ? '#ff3b6b' : '#ff3b6b', '#1a1420', 1.600) + l('M-6.500-2Q-7-5-4.800-5.800', '#fff', 1.500) + '</g>'); }).join('');
  }},
  {id:'runde', n:'Unsere Runde', r:'m', f:function(u){
    var S = [['#ff5ddb', function(){ return l('M-4.200-4.200 4.200 4.200M4.200-4.200-4.200 4.200', '#2a0420', 5) + l('M-4.200-4.200 4.200 4.200M4.200-4.200-4.200 4.200', '#fff', 2.600); }],
      ['#8b5cff', function(){ return schaedel(.880); }], ['#5fb4ff', function(){ return '<g transform="translate(0 -.500)">' + nuggi(.620) + '</g>'; }],
      ['#ffd21f', function(){ return '<g transform="translate(0 .400)">' + herz('#ff3355', '#1a0308', 1.550) + '</g>'; }], ['#5fe04a', function(){ return '<g transform="translate(0 8) rotate(12 0 -8)">' + p('M0 0C-6-3-6-11 0-16 6-11 6-3 0 0z', '#eaffd0', '#0d2a10', 1.200) + l('M0-1V-13M0-5 3-8M0-5-3-8', '#2f8a34', 1.100) + '</g>'; }],
      ['#ff8a3c', function(){ return ['#fff1b8', '#38a8ff', '#9a6bd0', '#ff5a3c', '#3fd07a'].map(function(c, i){ return '<circle transform="rotate(' + i * 72 + ')" cy="-4.600" r="2.500" fill="' + c + '" stroke="#1a0c04" stroke-width=".900"/>'; }).join(''); }]];
    return '<defs>' + lg(u, [[0, '#ffe9b8'], [.25, '#b9742a'], [.5, '#f0bd6a'], [.75, '#6e3d10'], [1, '#e0a050']]) + '</defs>' +
      '<g class="frot" style="--d:60s">' + rep(36, function(i){ return at(i * 10, 53, p('M-2.200 0L0-' + (i % 3 ? 10 : 17) + ' 2.200 0z', ['#00e0ff', '#ff3bd4', '#ffd21f'][i % 3], '', 0)); }) + '</g>' + ring(46, 17, '#1d0e03') + ring(46, 14.600, 'url(#' + u + ')') + ring(46, 9.400, '#06281a') + ring(46, 7.600, '#0f6b43') + ring(46, 7.600, '#17905c', 'stroke-dasharray="1.200 2.400" opacity=".6"') + ring(39.300, 1, '#fff3d0') + ring(52.800, .900, '#fff3d0', 'opacity=".8"') +
      rep(6, function(i){ return at(i * 60 + 60, 46, '<g transform="rotate(90)">' + [-13, 0, 13].map(function(q, k){ return '<g transform="translate(' + [-1, 1.500, -1][k] + ' ' + [-3.600, 0, 3.600][k] + ') rotate(' + q + ')"><rect x="-4.600" y="-3" width="9.200" height="6" rx="1" fill="' + ['#ff3bd4', '#151a2c', '#00e0ff'][k] + '" stroke="#04140b" stroke-width=".800"/></g>'; }).join('') + '</g>'); }) +
      S.map(function(s, i){ var a = i * 60 + 30; return at(a, 47.500, '<g transform="rotate(' + -a + ')"><circle r="14" fill="#1d0e03"/><circle r="12.600" fill="url(#' + u + ')"/><circle r="10.400" fill="#1d0e03"/><circle r="9.600" fill="' + s[0] + '"/>' + p('M-8-3A8.600 8.600 0 0 1 3-8Q-4-6-8-3z', '#fff') + s[1]() + '</g>'); }).join('') +
      '<g class="frot" style="--d:7s">' + l(arc(53.200, 0, 26), '#fff', 2, 'opacity=".9"') + l(arc(53.200, 180, 206), '#fff', 2, 'opacity=".9"') + '</g>';
  }},
  {id:'suesserache', n:'Rache ist süss', r:'r', f:function(){
    var R = rnd(21), i, a, A = [], I = [];
    for(i = 0; i <= 180; i++){ a = i * 2; A.push(P(50.500 + 2.400 * Math.sin(a * 9 * Math.PI / 180) + 1.300 * Math.sin(a * 5 * Math.PI / 180), a)); I.push(P(41.600 + 1.200 * Math.sin(a * 11 * Math.PI / 180), 360 - a)); }
    function dolch(){ return p('M-3.400 6V-20L0-28 3.400-20V6z', '#eaf4fb', '#1c0a14', 1.500) + p('M.300-26 2.700-19.500V5H.300z', '#93aabb') + p('M-9 5Q0 2 9 5L7.500 10Q0 7.500-7.500 10z', '#ffc53d', '#1c0a14', 1.500) + p('M-2.600 9.500H2.600V20H-2.600z', '#7a1f4c', '#1c0a14', 1.500) + l('M-2 13H2M-2 16.500H2', '#ff8fd0', 1.100) + '<circle cy="22" r="3.200" fill="#ffc53d" stroke="#1c0a14" stroke-width="1.400"/>'; }
    return ring(46, 19, '#3a1a08') + ring(46, 16.400, '#d9914e') + ring(52.600, 2.400, '#f3bd7c') + ring(39.600, 2, '#a8622a') + '<g fill-rule="evenodd">' + p('M' + A.join('L') + 'ZM' + I.join('L') + 'Z', '#ff6cc4', '#8a1660', 1.400) + '</g>' + l(arc(48.400, 285, 345), '#ffd0ee', 2.400) + l(arc(48.400, 352, 358), '#ffd0ee', 2.400) + l(arc(43.600, 120, 160), '#d93f9c', 1.600) +
      rep(46, function(i){ var a = i * 7.830 + R() * 4; return at(a.toFixed(1), (43.600 + R() * 5.500).toFixed(1), '<g transform="rotate(' + (R() * 180).toFixed(0) + ')">' + l('M-1.700 0H1.700', '#5a0f3e', 2.800) + l('M-1.700 0H1.700', ['#fff', '#00e0ff', '#ffd21f', '#b6ff2e', '#8b5cff'][i % 5], 1.700) + '</g>'); }) +
      '<g transform="translate(26 44) rotate(-48)">' + dolch() + '</g><g transform="translate(-26 44) rotate(48)">' + dolch() + '</g>' +
      '<g transform="translate(0 50)">' + p('M0 13C-17 2-14-11-6.500-11-2.700-11-.900-8.500 0-6 .900-8.500 2.700-11 6.500-11 14-11 17 2 0 13z', '#c4122f', '#1c0a14', 2) + p('M0 13C14 3 14-6 11-9 11 0 4 6-3 10.500z', '#850a22') + l('M-9-3Q-9.500-7-6.500-8', '#ffb3c0', 2) + l('M1-6-2-1 2 2-1 7', '#1c0a14', 1.700) + '</g>' +
      '<g transform="translate(0 -51)">' + l('M1-7Q3-17 12-20', '#1c0a14', 4) + l('M1-7Q3-17 12-20', '#4fae3f', 2) + p('M12-20Q20-26 25-19 19-14 12-20z', '#6fdc5f', '#0d2a10', 1.200) + '<circle r="9.500" fill="#ff2f4f" stroke="#1c0a14" stroke-width="1.800"/>' + p('M4-8.200A9 9 0 0 1 2 8.700Q8 1 4-8.200z', '#b30f35') + '<ellipse cx="-3.500" cy="-3.500" rx="2" ry="2.800" fill="#fff" opacity=".9"/></g>';
  }}
  ];
  })());
  App.FRAMES = LIST.slice().sort(function(a, b){ return 'curm'.indexOf(a.r) - 'curm'.indexOf(b.r); });
  App.frameDef = function(id){ for(var i = 0; i < LIST.length; i++) if(LIST[i].id === id) return LIST[i]; return null; };
  function svg(f, u){ return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-76 -76 152 152" width="304" height="304" class="pfsvg" aria-hidden="true"><defs><radialGradient id="' + u + '_s"><stop offset=".78" stop-opacity="0"/><stop offset="1" stop-opacity=".62"/></radialGradient></defs><circle r="38.6" fill="url(#' + u + '_s)"/>' + f.f(u) + '</svg>'; }
  App.frameSvg = function(id){ var f = App.frameDef(id); return f ? svg(f, 'fr' + (++U)) : ''; };
  App.frameSrc = function(id){
    if(SRC[id]) return SRC[id];
    var f = App.frameDef(id); if(!f) return '';
    return (SRC[id] = URL.createObjectURL(new Blob([svg(f, 'g')], {type:'image/svg+xml'})));
  };
})();
