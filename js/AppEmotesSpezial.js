(function(){
  /* Spezial-Emotes der Gruppe: gemaltes Bild mit eigenem Effekt und Schriftzug als animiertes WebP. Alle mythisch, nur in den Packs.
     icons/emotes/spezial/s{name}.webp = gross, zum Zeigen im Spiel · -k.webp = klein, für Listen · -still.webp = Standbild ·
     -g.webp = sehr gross (1,4–3 MB), nur für die Vollbild-Ansicht der Sammlung.
     Bei neuen Bildern V erhöhen. */
  var DIR = document.currentScript.src.replace(/js\/[^\/]*$/, '') + 'icons/emotes/spezial/', V = '?v=1',
      STILL = !!(window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches),
      N = {sjoel:'Magisches Nein!', snino:'Alles schwarz.', stimo:'Alles gut!', sdome:'Easy game!', sgil:'Grosses Päuschen', sfabi:'Focus Fabi!'},
      MS = {sfabi:4200},
      BLOB = {}, add = {};
  /* Grosses Bild im Voraus laden. Aus dem Speicher bekommt jede Anzeige eine eigene Adresse, damit die Bewegung immer vorne beginnt */
  function load(k){
    if(BLOB[k] || STILL) return;
    BLOB[k] = 'lädt';
    fetch(DIR + k + '.webp' + V).then(function(r){ if(!r.ok) throw 0; return r.blob(); }).then(function(b){ BLOB[k] = b; }).catch(function(){ delete BLOB[k]; });
  }
  function src(k, live){
    if(STILL) return DIR + k + '-still.webp' + V;
    if(live === 'g') return DIR + k + '-g.webp' + V;
    if(!live) return DIR + k + '-k.webp' + V;
    if(!(BLOB[k] instanceof Blob)){ load(k); return DIR + k + '.webp' + V; }
    var u = URL.createObjectURL(BLOB[k]);
    setTimeout(function(){ URL.revokeObjectURL(u); }, 20000);   /* geladen ist es dann längst */
    return u;
  }
  Object.keys(N).forEach(function(k){
    add[k] = [N[k], function(live){ return '<image href="' + src(k, live) + '" x="2.2" y="0" width="115.6" height="120"/>'; }, 'm', MS[k]];
  });
  App.emotes.add(add);
  /* Während eines Spiels die Spezial-Emotes laden, die jemand besitzt, damit sie sofort erscheinen */
  setInterval(function(){
    if(!App.dataReady || document.hidden || !document.querySelector('#life.on,#rmc.on')) return;
    var L = App.D.players.map(function(p){ return p.Name; });
    if(App.testGame() || App.me() === App.TEST) L.push(App.TEST);
    L.forEach(function(n){ var own = App.wallet(n).own; Object.keys(N).forEach(function(k){ if(own[k]) load(k); }); });
  }, 5000);
})();
