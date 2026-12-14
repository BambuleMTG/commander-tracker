/* Knopf „Installieren“ oben rechts (immer sichtbar im Browser):
   - Bietet der Browser die Installation an (beforeinstallprompt): dessen Fenster direkt öffnen.
   - Sonst (iPhone, oder App schon installiert, dann bietet Chrome nichts mehr an): kurze Anleitung.
   Unsichtbar, wenn die App installiert läuft oder in der Android-App (APK). */
(function(){
  var PROMPT = null;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var safari = ios && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);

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

  function iosHelp(){
    var h = '<h2>' + App.ic('join') + ' App installieren</h2>';
    if(!safari) h += '<div class="hint">Am einfachsten geht es in <b>Safari</b>: Diese Seite dort öffnen und die Schritte unten machen.</div>';
    h += '<ol style="line-height:1.7;padding-left:20px;margin:10px 0">' +
      '<li>Unten (iPad: oben) auf das <b>Teilen-Symbol</b> tippen (Quadrat mit Pfeil nach oben).</li>' +
      '<li>Nach unten scrollen und <b>„Zum Home-Bildschirm“</b> wählen.</li>' +
      '<li>Oben rechts auf <b>„Hinzufügen“</b> tippen.</li></ol>' +
      '<div class="hint">Danach die App über das neue Icon öffnen. Sie startet ohne Adressleiste.</div>' +
      '<button type="button" class="btn" style="width:100%;margin-top:10px" onclick="App.sheet.close()">Verstanden</button>';
    App.sheet.open(h, {key:'install'});
  }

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

  show();
})();
