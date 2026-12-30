/* AppShare – Bilder zum Teilen (Gruppenchat), gezeichnet auf einem Canvas.
   App.share.preview(make, name, text): Fenster mit Vorschau, „Teilen“ (Handy-Teilen-Menü) und „Speichern“.
     make() liefert ein Promise auf ein Canvas.
   App.shareGame(id, D): Spielbild 1080×1350 für ein gespeichertes Spiel (D = App.D) oder eine Vorschau-Kopie
     (Zusammenfassung vor dem Speichern, D mit dem Spiel zusätzlich).
   App.cv: Zeichenhilfen (auch für den Rückblick in AppWrapped.js). */
(function(){
  var W = 1080, H = 1350, BG = '#06080c', CY = '#00e0ff', MG = '#ff3bd4', TXT = '#eef3f8', MUT = '#8b97a8';
  var HF = 'Rajdhani, "Segoe UI", sans-serif', TF = '"Chakra Petch", "Segoe UI", Roboto, sans-serif', SF = 'OSlash, Saira, "Segoe UI", Roboto, sans-serif';   /* Text / kleine Beschriftungen wie in der App */
  function fdate(d){ d = String(d || ''); return d.length >= 10 ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : d; }
  function sgn(x){ x = Math.round(x); return x > 0 ? '+' + x : x < 0 ? '−' + (-x) : '±0'; }

  /* ---------- Laden ---------- */
  function fonts(){
    if(!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(['700 80px Rajdhani', '600 40px Rajdhani', '400 30px "Chakra Petch"', '500 30px "Chakra Petch"', '700 30px "Chakra Petch"', '400 20px Saira', '600 20px Saira'].map(function(f){
      return document.fonts.load(f).catch(function(){});
    })).then(function(){});
  }
  function timeout(p, ms){ return Promise.race([p, new Promise(function(r){ setTimeout(function(){ r(null); }, ms); })]); }
  /* Bild laden, ohne das Canvas zu „verschmutzen“: fremde Bilder per fetch (Scryfall erlaubt CORS) */
  function img(src){
    if(!src) return Promise.resolve(null);
    var p = /^data:|^blob:/.test(src) ? Promise.resolve(src) :
      fetch(src, {mode:'cors'}).then(function(r){ if(!r.ok) throw new Error(r.status); return r.blob(); }).then(function(b){ return URL.createObjectURL(b); });
    return timeout(p.then(function(u){
      return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ res(null); }; i.src = u; });
    }).catch(function(){ return null; }), 8000);
  }
  /* Linien-Icon aus AppIcons als Bild */
  function icon(n, col){
    var p = App.icons && App.icons[n]; if(!p) return Promise.resolve(null);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="' + col + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" color="' + col + '">' + p + '</svg>';
    return img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  }

  /* ---------- Zeichnen ---------- */
  function canvas(w, h){ var c = document.createElement('canvas'); c.width = w || W; c.height = h || H; return c; }
  function rr(c, x, y, w, h, r){
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function box(c, x, y, w, h, r, fill, stroke){
    rr(c, x, y, w, h, r);
    if(fill){ c.fillStyle = fill; c.fill(); }
    if(stroke){ c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); }
  }
  /* Bild füllt die Fläche (wie background-size:cover) */
  function cover(c, im, x, y, w, h, fy){
    if(!im) return;
    var s = Math.max(w / im.width, h / im.height), iw = im.width * s, ih = im.height * s;
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.drawImage(im, x + (w - iw) / 2, y + (h - ih) * (fy === undefined ? .3 : fy), iw, ih);
    c.restore();
  }
  function font(c, wt, px, fam){ c.font = wt + ' ' + px + 'px ' + (fam || TF); }
  /* Text, der höchstens maxW breit ist: zuerst kleiner, dann mit … gekürzt */
  function text(c, s, x, y, o){
    o = o || {}; s = String(s == null ? '' : s);
    var px = o.px || 30, min = o.min || Math.round(px * .7);
    if(!o.f && px <= 24) o.f = SF;   /* kleine Schrift: Saira */
    font(c, o.wt || 400, px, o.f);
    if(o.max) while(px > min && c.measureText(s).width > o.max){ px -= 2; font(c, o.wt || 400, px, o.f); }
    if(o.max && c.measureText(s).width > o.max){
      while(s.length > 1 && c.measureText(s + '…').width > o.max) s = s.slice(0, -1);
      s = s.trim() + '…';
    }
    c.fillStyle = o.col || TXT; c.textAlign = o.al || 'left'; c.textBaseline = o.bl || 'alphabetic';
    if(o.glow){ c.shadowColor = o.glow; c.shadowBlur = o.gb || 18; }
    if(o.ls && c.letterSpacing !== undefined) c.letterSpacing = o.ls + 'px';
    c.fillText(s, x, y);
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    if(c.letterSpacing !== undefined) c.letterSpacing = '0px';
    return c.measureText(s).width;
  }
  /* Farbe mit Weiss mischen (wie die Neonschild-Namen) */
  function mix(hex, k){
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if(!m) return hex;
    var n = parseInt(m[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    function f(v){ return Math.round(v * k + 255 * (1 - k)); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  function alpha(hex, a){
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if(!m) return hex;
    var n = parseInt(m[1], 16);
    return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  /* Angelegte Profilrahmen als Bild (vor dem Zeichnen geladen, siehe loadAll) */
  var FRI = {};
  function frames(){
    if(!App.frameOf) return Promise.resolve();
    return Promise.all(App.D.players.map(function(p){ return App.frameOf(p.Name); }).filter(function(id){ return id && !FRI[id]; }).map(function(id){
      return new Promise(function(ok){ var i = new Image(); i.onload = function(){ FRI[id] = i; ok(); }; i.onerror = function(){ ok(); }; i.src = App.frameSrc(id); });
    }));
  }
  /* Rundes Profilbild mit Ring in der Spielerfarbe; ohne Bild der Anfangsbuchstabe */
  function avatar(c, n, im, x, y, r){
    var col = App.pcolor(n), fr = App.frameOf ? FRI[App.frameOf(n)] : null;
    if(fr) r *= .76;
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.closePath();
    c.fillStyle = col; c.fill(); c.clip();
    if(im) cover(c, im, x - r, y - r, r * 2, r * 2, .5);
    else text(c, String(n).charAt(0).toUpperCase(), x, y + r * .36, {px:Math.round(r * 1.05), wt:700, f:HF, col:'#06080c', al:'center'});
    c.restore();
    if(fr) return c.drawImage(fr, x - r * 2, y - r * 2, r * 4, r * 4);   /* Rahmenbild = doppelte Breite des Profilbilds */
    c.beginPath(); c.arc(x, y, r + 3, 0, Math.PI * 2); c.strokeStyle = col; c.lineWidth = Math.max(3, r / 14);
    c.shadowColor = col; c.shadowBlur = 16; c.stroke(); c.shadowBlur = 0;
  }
  function bg(c, w, h){
    c.fillStyle = BG; c.fillRect(0, 0, w, h);
    var g = c.createRadialGradient(w * .15, h * .05, 0, w * .15, h * .05, w * .9);
    g.addColorStop(0, 'rgba(0,224,255,.16)'); g.addColorStop(1, 'rgba(0,224,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    g = c.createRadialGradient(w * .95, h, 0, w * .95, h, w * .9);
    g.addColorStop(0, 'rgba(255,59,212,.14)'); g.addColorStop(1, 'rgba(255,59,212,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  /* Logo + Schriftzug oben links */
  function brand(c, logo, x, y, sub){
    if(logo) c.drawImage(logo, x, y, 58, 58);
    text(c, 'COMMANDER TRACKER', x + 74, y + 27, {px:26, wt:700, f:HF, col:TXT, ls:3});
    if(sub) text(c, sub, x + 74, y + 54, {px:22, wt:500, col:MUT});
  }
  /* Logo wie in der Kopfzeile (gleiche Adresse, auch auf der Testseite) */
  function logoSrc(){ var l = document.querySelector('.brand .logo img'); return l ? l.src : 'icons/icon-192.png?v=2'; }
  function blob(cv){
    return new Promise(function(res, rej){
      try { cv.toBlob(function(b){ b ? res(b) : rej(new Error('Bild konnte nicht erstellt werden.')); }, 'image/png'); }
      catch(e){ rej(e); }
    });
  }
  /* Bilder für Profilbilder und Commander gesammelt laden */
  function loadAll(map){
    var keys = Object.keys(map), out = {};
    return Promise.all(keys.map(function(k){ return img(map[k]).then(function(i){ out[k] = i; }); }).concat(frames())).then(function(){ return out; });
  }
  App.cv = {W:W, H:H, BG:BG, CY:CY, MG:MG, TXT:TXT, MUT:MUT, HF:HF, TF:TF, SF:SF, fonts:fonts, img:img, icon:icon, canvas:canvas, box:box, cover:cover,
    text:text, mix:mix, alpha:alpha, avatar:avatar, bg:bg, brand:brand, logoSrc:logoSrc, blob:blob, loadAll:loadAll, fdate:fdate, sgn:sgn};

  /* ---------- Vorschau-Fenster mit Teilen / Speichern ---------- */
  var CUR = null;
  function canShareFiles(){
    try { return !!(navigator.canShare && navigator.canShare({files:[new File([new Blob(['x'], {type:'image/png'})], 'x.png', {type:'image/png'})]})); }
    catch(e){ return false; }
  }
  function download(b, name){
    var u = URL.createObjectURL(b), a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(u); }, 30000);
  }
  App.share = {
    preview:function(make, name, txt, back){
      var seq = {};
      CUR = seq;
      App.sheet.open('<h2>' + App.ic('share') + ' Als Bild teilen</h2><div class="shrbox"><div class="shrload"><div class="spin"></div><span>Bild wird erstellt …</span></div></div>', {key:'share', onClose:back});
      Promise.resolve().then(fonts).then(make).then(blob).then(function(b){
        if(CUR !== seq || App.sheet.key() !== 'share') return;
        seq.b = b; seq.name = name; seq.txt = txt;
        var share = canShareFiles(), u = URL.createObjectURL(b);
        App.sheet.box().querySelector('.shrbox').innerHTML = '<img class="shrimg" alt="Bild zum Teilen" src="' + u + '">' +
          '<div class="shrbtn">' + (share ? '<button type="button" class="btn" data-shr="share">' + App.ic('share','cur') + ' Teilen</button>' : '') +
          '<button type="button" class="btn' + (share ? ' sec' : '') + '" data-shr="dl">' + App.ic('save','cur') + ' Bild speichern</button></div>' +
          '<div class="hint shrhint">' + (share ? 'Teilen öffnet das Menü deines Handys, z. B. für WhatsApp.' : 'Auf dem Handy: Bild gedrückt halten, um es zu speichern oder zu teilen.') + '</div>';
      }).catch(function(e){
        if(CUR !== seq || App.sheet.key() !== 'share') return;
        App.sheet.box().querySelector('.shrbox').innerHTML = '<div class="empty">Das Bild konnte nicht erstellt werden. ' + esc(App.err(e)) + '</div>';
      });
    }
  };
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-shr]');
    if(!b || !CUR || !CUR.b) return;
    var c = CUR, f;
    if(b.getAttribute('data-shr') === 'dl') return download(c.b, c.name);
    try { f = new File([c.b], c.name, {type:'image/png'}); } catch(er){ return download(c.b, c.name); }
    navigator.share({files:[f], title:'Commander Tracker', text:c.txt || ''}).catch(function(er){
      if(er && er.name === 'AbortError') return;
      download(c.b, c.name);
    });
  });

  /* ====================================================================
     Spielbild
     ==================================================================== */
  function hdmg(k){ return k === 'dmg' || String(k).indexOf('cmd') === 0; }
  /* Höhepunkte eines Spiels aus Zugzeiten und Schaden (wie in der Zusammenfassung) */
  function highlights(id, D){
    var out = [], dealt = {}, kills = {}, ctr = {}, salt = {}, revs = [], long = null;
    (D.turns || []).forEach(function(t){ if(t[0] === id && +t[2] > 0 && +t[2] <= App.C.TURN_MAX && (!long || +t[2] > long.s)) long = {p:t[1], s:+t[2], r:+t[3]}; });
    (D.damage || []).forEach(function(r){
      if(r[0] !== id) return;
      var f = r[1], t = r[2], k = r[3], n = +r[4] || 0;
      if(k === 'kill') (kills[f] = kills[f] || []).push(t);
      else if(hdmg(k)) dealt[f] = (dealt[f] || 0) + n;
      else if(k === 'ctr') ctr[f] = (ctr[f] || 0) + n;
      else if(k === 'grl') salt[t] = (salt[t] || 0) + n;
      else if(k === 'rev') revs.push([f, t]);
    });
    function best(o){ var b = null; Object.keys(o).forEach(function(k){ if(!b || o[k] > o[b]) b = k; }); return b; }
    function who(o, b){ return Object.keys(o).filter(function(k){ return o[k] === o[b]; }).join(' & '); }
    var bd = best(dealt), kl = Object.keys(kills).sort(function(a, b){ return kills[b].length - kills[a].length; })[0], bc = best(ctr), bs = best(salt);
    if(bd) out.push({ic:'burst', col:'#ff8a3d', l:'Meister Schaden', w:who(dealt, bd), s:dealt[bd] + ' Schaden'});
    if(kl) out.push({ic:'skull', col:MG, l:kills[kl].length > 1 ? 'Killer' : 'Kill', w:kl, s:kills[kl].length > 1 ? kills[kl].length + ' Spieler rausgenommen' : 'hat ' + kills[kl][0] + ' rausgenommen'});
    if(revs.length) out.push({ic:'swords', col:'#ffd23b', l:'Rache ist süss', w:revs[0][0], s:'an ' + revs[0][1]});
    if(bs) out.push({ic:'salt', col:'#ff8a3d', l:'Am salzigsten', w:who(salt, bs), s:salt[bs] + '× Salz'});
    if(long) out.push({ic:'snail', col:CY, l:'Längster Zug', w:long.p, s:App.dur(long.s) + ' · Runde ' + long.r});
    if(bc) out.push({ic:'nein', col:MG, l:'Meiste NEIN!', w:who(ctr, bc), s:ctr[bc] + '× gecountert'});
    return out.slice(0, 3);
  }
  function gameData(id, D){
    var g = D.games.filter(function(x){ return x.GameID === id; })[0]; if(!g) return null;
    var ps = D.participants.filter(function(p){ return p.GameID === id; }).sort(function(a, b){ return a.Seat - b.Seat; });
    var gp = App.gamePlaces(ps), S = D === App.D && App.S ? App.S : App.computeStats(D);
    function elo(n){ var v = S.P[n]; if(!v) return null; for(var i = 0; i < v.hist.length; i++) if(v.hist[i].gid === id) return v.hist[i].d; return null; }
    var rows = ps.map(function(p, i){ return {n:p.Player, d:App.deck(p.DeckID), pl:gp.places[i], seat:+p.Seat, res:p.Result, e:elo(p.Player)}; })
      .sort(function(a, b){ return a.pl - b.pl || a.seat - b.seat; });
    var dur = +g.Duration;
    if(!dur) (D.turns || []).forEach(function(t){ if(t[0] === id && +t[2] > 0 && +t[2] <= App.C.TURN_MAX) dur += +t[2]; });
    return {g:g, rows:rows, known:gp.known, win:rows.filter(function(r){ return r.res === 'win' || r.res === 'draw'; }),
      dur:dur, first:+g.First && ps[+g.First - 1] ? ps[+g.First - 1].Player : '', hl:highlights(id, D)};
  }

  function drawGame(x){
    var cv = canvas(), c = cv.getContext('2d'), n = x.rows.length, w0 = x.win[0], wd = w0 && w0.d;
    var heroH = n <= 4 ? 610 : n <= 6 ? 540 : 470;
    var need = {logo:logoSrc()};
    if(wd && wd.Commander) need.art = App.artUrl(App.cmdParts(wd.Commander)[0]);
    x.rows.forEach(function(r){ var s = App.avatarSrc(r.n); if(s) need['av:' + r.n] = s; });
    var ics = {};
    return Promise.all([loadAll(need), Promise.all(x.hl.map(function(h){ return icon(h.ic, h.col).then(function(i){ ics[h.ic] = i; }); }))]).then(function(a){
      var im = a[0];
      bg(c, W, H);
      /* Kopf: Commander-Bild des Siegers */
      if(im.art){
        cover(c, im.art, 0, 0, W, heroH, .25);
        var g = c.createLinearGradient(0, 0, 0, heroH);
        g.addColorStop(0, 'rgba(6,8,12,.55)'); g.addColorStop(.35, 'rgba(6,8,12,.1)'); g.addColorStop(.72, 'rgba(6,8,12,.7)'); g.addColorStop(1, BG);
        c.fillStyle = g; c.fillRect(0, 0, W, heroH);
      } else if(w0){
        var g2 = c.createRadialGradient(W * .3, heroH * .6, 0, W * .3, heroH * .6, W * .8);
        g2.addColorStop(0, alpha(App.pcolor(w0.n), .35)); g2.addColorStop(1, 'rgba(6,8,12,0)');
        c.fillStyle = g2; c.fillRect(0, 0, W, heroH);
      }
      brand(c, im.logo, 56, 48, fdate(x.g.Date));
      /* Sieger */
      var y = heroH - 200, tag = x.win.length > 1 ? 'UNENTSCHIEDEN' : 'SIEG';
      font(c, 700, 30, HF);
      var tw = c.measureText(tag).width + 48;
      box(c, 56, y - 44, tw, 50, 25, MG);
      text(c, tag, 56 + tw / 2, y - 9, {px:30, wt:700, f:HF, col:'#fff', al:'center', ls:3});
      if(x.win.length === 1){
        var col = App.pcolor(w0.n);
        avatar(c, w0.n, im['av:' + w0.n], 56 + 72, y + 100, 72);
        text(c, w0.n, 232, y + 100, {px:104, wt:700, f:HF, col:mix(col, .82), glow:alpha(col, .55), gb:24, max:W - 290});
        text(c, wd ? wd.Name : '', 234, y + 150, {px:34, wt:500, col:TXT, max:W - 290});
        if(typeof w0.e === 'number') text(c, sgn(w0.e) + ' Elo', W - 56, y - 10, {px:40, wt:700, f:HF, col:CY, al:'right', glow:'rgba(0,224,255,.5)'});
      } else {
        var xx = 56;
        x.win.forEach(function(r){
          avatar(c, r.n, im['av:' + r.n], xx + 44, y + 90, 44);
          var tw2 = text(c, r.n, xx + 100, y + 108, {px:56, wt:700, f:HF, col:mix(App.pcolor(r.n), .82), max:300});
          xx += 100 + tw2 + 40;
        });
      }
      /* Eckdaten */
      y = heroH + 10;
      var st = [[x.g.Rounds ? String(x.g.Rounds) : '–', 'Runden'], [x.dur ? App.gdur(x.dur) : '–', 'Dauer'], [String(n), 'Spieler'], [x.first || '–', 'Begonnen']];
      var bw = (W - 112 - 3 * 16) / 4;
      st.forEach(function(s, i){
        var bx = 56 + i * (bw + 16);
        box(c, bx, y, bw, 110, 20, 'rgba(255,255,255,.05)', 'rgba(255,255,255,.08)');
        text(c, s[0], bx + bw / 2, y + 58, {px:44, wt:700, f:HF, col:TXT, al:'center', max:bw - 24});
        text(c, s[1].toUpperCase(), bx + bw / 2, y + 92, {px:20, wt:600, col:MUT, al:'center', ls:2});
      });
      /* Platzierungen */
      var top = y + 140, hlH = x.hl.length ? 200 : 0, avail = H - top - hlH - 50, rh = Math.min(104, avail / n);
      x.rows.forEach(function(r, i){
        var ry = top + i * rh, cy = ry + rh / 2, col = App.pcolor(r.n), ar = Math.min(34, rh * .36);
        if(i % 2 === 0) box(c, 40, ry + 3, W - 80, rh - 6, 18, 'rgba(255,255,255,.035)');
        var pc = r.pl === 1 ? '#ffd23b' : r.pl === 2 ? '#c9d3df' : r.pl === 3 ? '#e09a5a' : MUT;
        c.beginPath(); c.arc(96, cy, Math.min(26, rh * .28), 0, Math.PI * 2); c.strokeStyle = pc; c.lineWidth = 3; c.stroke();
        text(c, x.known || r.pl === 1 ? r.pl : '·', 96, cy + Math.min(11, rh * .12), {px:Math.min(32, rh * .34), wt:700, f:HF, col:pc, al:'center'});
        avatar(c, r.n, im['av:' + r.n], 170, cy, ar);
        var nx = 170 + ar + 26, fs = Math.min(42, rh * .42);
        text(c, r.n, nx, cy - (rh > 70 ? 4 : -fs * .35), {px:fs, wt:700, f:HF, col:mix(col, .82), glow:alpha(col, .4), gb:10, max:420});
        if(rh > 70) text(c, r.d ? r.d.Name : '', nx, cy + 32, {px:24, wt:400, col:MUT, max:560});
        if(typeof r.e === 'number') text(c, sgn(r.e), W - 80, cy + fs * .35, {px:fs, wt:700, f:HF, col:r.e > 0 ? '#3dffa2' : r.e < 0 ? '#ff4d6d' : MUT, al:'right'});
      });
      /* Höhepunkte */
      if(x.hl.length){
        var hy = H - 50 - 180, k = x.hl.length, gw = (W - 112 - (k - 1) * 16) / k;
        x.hl.forEach(function(h, i){
          var hx = 56 + i * (gw + 16);
          box(c, hx, hy, gw, 180, 22, 'rgba(255,255,255,.05)', 'rgba(255,59,212,.25)');
          if(ics[h.ic]) c.drawImage(ics[h.ic], hx + 22, hy + 22, 40, 40);
          text(c, h.l.toUpperCase(), hx + 74, hy + 50, {px:20, wt:600, col:MUT, max:gw - 90, ls:1});
          text(c, h.w, hx + 22, hy + 112, {px:40, wt:700, f:HF, col:TXT, max:gw - 44});
          text(c, h.s, hx + 22, hy + 150, {px:22, wt:400, col:MUT, max:gw - 44});
        });
      }
      return cv;
    });
  }

  App.shareGame = function(id, D, back){
    D = D || App.D;
    var x = gameData(id, D);
    if(!x) return App.toast('Spiel nicht gefunden.');
    var w = x.win.map(function(r){ return r.n; }).join(' & ');
    App.share.preview(function(){ return drawGame(x); }, 'commander-' + String(x.g.Date) + '.png',
      w ? (x.win.length > 1 ? 'Unentschieden: ' : 'Sieg für ') + w + '!' : '', back);
  };
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-shgame]');
    if(!b) return;
    var id = b.getAttribute('data-shgame');
    App.shareGame(id, null, App.sheet.key() === 'gd' && App.gameDetail ? function(){ setTimeout(function(){ App.gameDetail(id); }, 150); } : null);
  });
})();
