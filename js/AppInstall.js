/* Knopf „Installieren“ oben rechts (immer sichtbar im Browser):
   - Bietet der Browser die Installation an (beforeinstallprompt): dessen Fenster direkt öffnen.
   - Sonst (iPhone, oder App schon installiert, dann bietet Chrome nichts mehr an): kurze Anleitung.
   Unsichtbar, wenn die App installiert läuft oder in der Android-App (APK). */
(function(){
  var PROMPT = null;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var ipad = ios && !/iPhone|iPod/.test(navigator.userAgent);
  /* Safari meldet „Version/26.0 … Safari/604.1“. Chrome & Co. nennen sich selbst, eingebaute Browser (Instagram …) haben kein „Version/“ */
  var ver = +((/Version\/(\d+)/.exec(navigator.userAgent) || [])[1] || 0);
  var safari = ios && ver > 0 && /Safari\//.test(navigator.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|Brave|FBAN|FBAV|Instagram/.test(navigator.userAgent);

  /* Chrome auf dem iPhone kann Web-Apps seit iOS 16.4 selbst hinzufügen (iPad meldet sich oft als Mac ohne iOS-Version) */
  var osv = /OS (\d+)_(\d+)/.exec(navigator.userAgent.replace(/Mac OS X \d+_\d+/, ''));
  var chrome = ios && /CriOS\//.test(navigator.userAgent) && (!osv || +osv[1] > 16 || (+osv[1] === 16 && +osv[2] >= 4));

  function installed(){
    try { if(window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches) return true; } catch(e){}
    return !!navigator.standalone || !!window.Capacitor;
  }

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'iconbtn instbtn'; btn.id = 'installBtn';
  btn.title = 'App installieren'; btn.setAttribute('aria-label', 'App installieren');
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';
  btn.style.display = 'none';
  var right = document.querySelector('header .right');
  if(right) right.insertBefore(btn, right.firstChild);

  function show(){ btn.style.display = installed() ? 'none' : ''; }

  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); PROMPT = e; show(); });
  window.addEventListener('appinstalled', function(){
    PROMPT = null; show();
    App.toast('Installiert. Du findest die App jetzt auf dem Startbildschirm.');
  });

  /* iPhone/iPad: nur über Teilen → „Zum Home-Bildschirm“. Wortlaut nach Apples Benutzerhandbuch.
     Seit iOS 26 steckt „Teilen“ je nach Tab-Layout hinter •••, und „Als Web-App öffnen“ muss an sein. */
  function iosHelp(){
    var k = function(x){ return '<span class="instk">' + x + '</span>'; }, sh = k(App.ic('share', 'cur')), url = location.origin + location.pathname, st = [], br = chrome ? 'Chrome' : 'Safari';
    var copy = '<button type="button" class="btn sec" data-instcopy style="width:100%;margin-top:10px">Link kopieren</button>' +
      '<small>Dann Safari öffnen und den Link oben oder unten in die Adresszeile einsetzen.</small><span class="insturl">' + esc(url) + '</span>';
    if(!safari && !chrome) st.push('Diese Seite in <b>Safari</b> öffnen (blauer Kompass). Du bist gerade in einem anderen Browser.' + copy);
    st.push(chrome ? 'Rechts in der Adressleiste auf ' + sh + ' <b>Teilen</b> tippen.<small>Kein ' + sh + ' zu sehen? Zuerst auf ' + k('•••') + ' tippen, dann auf „Teilen“.</small>'
      : ipad ? 'Oben rechts auf ' + sh + ' <b>Teilen</b> tippen.<small>Kein ' + sh + ' zu sehen? Zuerst auf ' + k('•••') + ' tippen.</small>'
      : safari && ver < 26 ? 'Unten in der Mitte auf ' + sh + ' <b>Teilen</b> tippen.<small>Keine Leiste zu sehen? Kurz nach oben scrollen.</small>'
      : 'Neben der Adresse auf ' + k('•••') + ' tippen, dann auf ' + sh + ' <b>Teilen</b>.<small>Siehst du ' + sh + ' direkt in der Leiste? Dann gleich darauf tippen.</small>');
    st.push('In der Liste nach unten scrollen und <b>„Zum Home-Bildschirm“</b> wählen.<small>Heisst je nach iOS auch „Zu Home-Bildschirm hinzufügen“. Nicht sofort zu sehen? Auf „Mehr anzeigen“ tippen, falls vorhanden.</small>');
    st.push((chrome ? 'Falls angezeigt, <b>„Als Web-App öffnen“</b> einschalten <span class="instsw"></span>. Dann oben rechts' : !safari || ver >= 26 ? '<b>„Als Web-App öffnen“</b> einschalten <span class="instsw"></span>, dann oben rechts' : 'Oben rechts') + ' auf <b>„Hinzufügen“</b> tippen.');
    st.push(br + ' schliessen und die App über das neue Symbol <b>„Commander“</b> öffnen.<small>Dort einmal deinen Namen wählen. Für Nachrichten oben auf die Glocke tippen.</small>');
    App.sheet.open('<h2>' + App.ic('save') + ' App aufs ' + (ipad ? 'iPad' : 'iPhone') + ' holen</h2>' +
      '<div class="hint">Im App Store gibt es die App nicht, und es wird keine Datei heruntergeladen. Du legst sie direkt aus ' + br + ' auf den Home-Bildschirm.</div>' +
      '<ol class="insts">' + st.map(function(x, n){ return '<li><span class="n">' + (n + 1) + '</span><div class="t">' + x + '</div></li>'; }).join('') + '</ol>' +
      '<details class="insth"><summary>Klappt nicht?</summary>' +
      '<p><b>„Zum Home-Bildschirm“ fehlt:</b> In der Teilen-Liste ganz nach unten scrollen, „Aktionen bearbeiten“ antippen und die Option dort hinzufügen.</p>' +
      (chrome ? '<div class="t"><p><b>Es klappt in Chrome nicht:</b> Dann mit Safari versuchen. Die Anleitung passt sich dort an.</p>' + copy + '</div>' : '<p><b>Link aus einem Chat geöffnet:</b> Dann läuft die Seite vielleicht nicht im richtigen Safari. Auf das Kompass-Symbol tippen oder den Link kopieren und in Safari einsetzen.</p>') +
      '<p><b>App öffnet sich mit Adressleiste:</b> Symbol löschen und nochmals hinzufügen, dabei „Als Web-App öffnen“ einschalten.</p>' +
      '<p><b>Privates Surfen:</b> Die Seite in einem normalen Tab öffnen.</p></details>' +
      '<button type="button" class="btn" style="width:100%" onclick="App.sheet.close()">Verstanden</button>', {key:'install'});
  }
  document.addEventListener('click', function(e){
    var t = e.target.closest && e.target.closest('[data-instcopy],[data-insthelp]'); if(!t) return;
    if(t.hasAttribute('data-insthelp')) return iosHelp();
    var no = function(){ App.toast('Kopieren geht hier nicht. Den Link darunter gedrückt halten und kopieren.'); };
    try { navigator.clipboard.writeText(location.origin + location.pathname).then(function(){ App.toast('Link kopiert. Jetzt in Safari einsetzen.'); }, no); } catch(x){ no(); }
  });

  btn.addEventListener('click', function(){
    if(PROMPT){
      var p = PROMPT; PROMPT = null;
      p.prompt();
      show();   /* abgelehnt: Chrome meldet sich später von selbst wieder (beforeinstallprompt) */
      return;
    }
    if(ios) return iosHelp();
    otherHelp();
  });
  function otherHelp(){
    App.sheet.open('<h2>' + App.ic('save') + ' App installieren</h2>' +
      '<div class="hint"><b>Schon installiert?</b> Dann öffne die App über das Icon auf dem Startbildschirm. Der Browser bietet die Installation nicht ein zweites Mal an.</div>' +
      '<div class="hint"><b>Noch nicht installiert?</b></div><ol style="line-height:1.7;padding-left:20px;margin:6px 0 10px">' +
      '<li>Oben rechts im Browser das Menü <b>⋮</b> öffnen.</li>' +
      '<li><b>„App installieren“</b> bzw. <b>„Zum Startbildschirm hinzufügen“</b> wählen.</li></ol>' +
      '<div class="hint">Am PC (Chrome/Edge): rechts in der Adressleiste auf das Installieren-Symbol klicken.</div>' +
      '<button type="button" class="btn" style="width:100%;margin-top:10px" onclick="App.sheet.close()">Verstanden</button>', {key:'install'});
  }

  /* Einmaliger Hinweis für iPhone/iPad im Browser: nach „So geht's“ oder ✕ kommt er nie mehr (ct_insthint).
     Im Tab „Spiel“ ausgeblendet, damit er beim Spielstart nicht stört. */
  function hintBar(){
    var old = document.getElementById('insthint'), want = ios && !installed() && !App.store.get('ct_insthint') && App.cur !== 'new';
    if(!want){ if(old) old.remove(); return; }
    var m = document.querySelector('main'); if(old || !m) return;
    var d = document.createElement('div'); d.id = 'insthint';
    d.innerHTML = App.ic('save', 'cur') + '<div class="t"><b>Als App holen</b><small>Mit Symbol auf dem Home-Bildschirm</small></div>' +
      '<button type="button" class="btn" data-insth="go">So geht’s</button><button type="button" class="x" data-insth="x" aria-label="Ausblenden">✕</button>';
    d.onclick = function(e){
      var b = e.target.closest('[data-insth]'); if(!b) return;
      App.store.set('ct_insthint', '1'); d.remove();
      if(b.getAttribute('data-insth') === 'go') iosHelp();
    };
    m.insertBefore(d, m.firstChild);
  }
  App.on('show', hintBar);
  if(App.cur) hintBar();

  show();
})();
