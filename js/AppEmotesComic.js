(function(){
  /* Comic-Sticker der Gruppe (gezeichnet): icons/emotes/comic/{name}.webp = ganzer Sticker, {name}-w.webp = nur die Schrift,
     liegt deckungsgleich darüber und bewegt sich eigenständig. Bewegung je Stimmung in css/AppEmotesComic.css.
     {name}-g.webp und {name}-g-w.webp = dasselbe gross, nur für die Vollbild-Ansicht der Sammlung.
     Freischaltbar über die Packs: Comic = gewöhnlich, Fantasy-Karten = ungewöhnlich, Commander-Emotes = selten.
     Die Bilder werden erst geladen, wenn sie gezeigt werden. Bei neuen Bildern V erhöhen. */
  var DIR = document.currentScript.src.replace(/js\/[^\/]*$/, '') + 'icons/emotes/comic/', V = '?v=1',
      ART = ['nein', 'sieg', 'leid', 'zorn', 'schreck', 'typ'],
      C = {
        joel:['Nein!', 'Endlich!', 'So unfair!', 'Es reicht!', 'Trigger vergessen!', 'Wer ist dran?'],
        nino:['Nö.', 'Schwarz gewinnt!', 'Mein Friedhof!', 'Ins Grab!', 'Exil?!', 'Frieden?'],
        timo:['Nein, Schatz!', 'Sieg!', 'Nicht fair …', 'Ab ins Bett!', 'Das kann die Karte?!', 'Alles super!'],
        dome:['Geblockt!', 'Level up!', 'Game over', 'Bosskampf!', 'Lag?!', 'Noch 5 Min!'],
        gil:['Finger weg!', 'Erntezeit!', 'Verwelkt …', 'Unkraut!', 'Meine Länder!', 'Erst mal Päuschen'],
        fabi:['Moment!', 'Namaste!', 'Mein Karma …', 'Focus Fabi!', 'Schon ich?!', 'Ich überleg noch …']
      },
      K = {
        joel:['Joel, Hüter des Neins', 'Joel, der Vergessliche'], nino:['Nino, Mr. Schwarz', 'Nino, Fürst der Gruft'],
        timo:['Timo, König der Runde', 'Timo, Drachenpapa'], dome:['Dome, Held der Pixel', 'Dome, Meister der Konsole'],
        gil:['Gil, Herr der Gärten', 'Gil, der Rauchdruide']
      },
      COM = {joel:'Eliminieren!', nino:'Ein Flügel reicht.', timo:'Bärenstark!', dome:'Tauschen?', gil:'10 Elfen, los!'},
      add = {};
  function bild(k, art, w){   /* w = Breite bei Höhe 120 */
    function img(n){ return '<image href="' + DIR + n + '.webp' + V + '" x="' + (120 - w) / 2 + '" y="0" width="' + w + '" height="120"/>'; }
    return function(live){ var n = live === 'g' ? k + '-g' : k; return '<g class="cs cs-' + art + '">' + img(n) + '<g class="cw">' + img(n + '-w') + '</g></g>'; };
  }
  Object.keys(C).forEach(function(p){
    C[p].forEach(function(t, i){ add['c' + p + (i + 1)] = [t, bild('c' + p + (i + 1), ART[i], 114), 'c']; });
    (K[p] || []).forEach(function(t, i){ add['k' + p + (i + 1)] = [t, bild('k' + p + (i + 1), 'karte', 85.7), 'u']; });
    if(COM[p]) add['c' + p + 'com'] = [COM[p], bild('c' + p + 'com', 'com', 114), 'r'];
  });
  App.emotes.add(add);
})();
