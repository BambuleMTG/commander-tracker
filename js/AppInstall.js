/* Knopf „📲“ oben rechts: App auf dem Startbildschirm installieren.
   Android (Chrome, Edge, Samsung): Installationsfenster des Browsers direkt öffnen.
   iPhone/iPad: Kurzanleitung, weil Safari dafür keine Schnittstelle hat.
   Unsichtbar, wenn die App schon installiert läuft oder in der Android-App (APK). */
(function(){
  var PROMPT = null;
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var safari = ios && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);

  function installed(){
    try { if(window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches) return true; } catch(e){}
    return !!navigator.standalone || !!window.Capacitor;
  }

  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'iconbtn'; btn.id = 'installBtn';
  btn.title = 'App installieren'; btn.setAttribute('aria-label', 'App installieren');
  btn.textContent = '📲'; btn.style.display = 'none';
  var right = document.querySelector('header .right');
  if(right) right.insertBefore(btn, right.firstChild);

  function show(){ btn.style.display = !installed() && (PROMPT || ios) ? '' : 'none'; }

  window.addEventListener('beforeinstallprompt', function(e){ e.preventDefault(); PROMPT = e; show(); });
  window.addEventListener('appinstalled', function(){
    PROMPT = null; show();
    App.toast('📲 Installiert. Du findest die App jetzt auf dem Startbildschirm.');
  });

  function iosHelp(){
    var h = '<h2>📲 App installieren</h2>';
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
    if(ios) iosHelp();
  });

  show();
})();
