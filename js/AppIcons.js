/* AppIcons – eigene Linien-Icons statt Emojis.
   App.ic(name, cls): SVG-Text; Farbe aus COL (Bedeutung) oder cls "cur" = Textfarbe.
   App.medal(n): Platz-Abzeichen 1–3. App.pip(c): Farbpunkt W/U/B/R/G. */
(function(){
  var I = {
    swords: "<path d=\"M9.13 17.13L19.29 6.97 20 4l-2.97.71L6.87 14.87\"/><path d=\"M17.13 14.87l-1.92-1.92M11.05 8.79L6.97 4.71 4 4l.71 2.97 4.08 4.08M12.95 15.21l1.92 1.92\"/><path d=\"M5.6 13.6l4.8 4.8M18.4 13.6l-4.8 4.8M8 16l-2.6 2.6M16 16l2.6 2.6\"/><circle cx=\"4.5\" cy=\"19.5\" r=\"1.2\"/><circle cx=\"19.5\" cy=\"19.5\" r=\"1.2\"/>",
    smile: "<path d=\"M12 5.5c4.6 0 7.2 2.8 7.2 6.5 0 4.4-3.2 7.3-7.2 7.3S4.8 16.4 4.8 12c0-3.7 2.6-6.5 7.2-6.5z\"/><path d=\"M5.2 9.8L1.8 8.6c.3 2.8 1.3 4.7 3.2 5.6M18.8 9.8l3.4-1.2c-.3 2.8-1.3 4.7-3.2 5.6M8.5 14.2c1.9 2.2 5.1 2.2 7 0\"/><circle cx=\"9.3\" cy=\"11\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"14.7\" cy=\"11\" r=\"1.1\" fill=\"currentColor\" stroke=\"none\"/>",
    skull: "<path d=\"M12 3a7.5 7.5 0 0 0-7.5 7.5c0 2.6 1.3 4.6 3 5.8V19a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-2.7c1.7-1.2 3-3.2 3-5.8A7.5 7.5 0 0 0 12 3z\"/><circle cx=\"9\" cy=\"11\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"15\" cy=\"11\" r=\"1.7\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M12 13.6l-1 1.9h2z\" fill=\"currentColor\"/><path d=\"M10.5 20v-2.4M13.5 20v-2.4\"/>",
    target: "<circle cx=\"12\" cy=\"12\" r=\"9\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/><circle cx=\"12\" cy=\"12\" r=\"1.3\" fill=\"currentColor\"/>",
    grave: "<path d=\"M6.5 20V9.5a5.5 5.5 0 0 1 11 0V20\"/><path d=\"M3.5 20.5h17M12 8v6.5M9.5 10.5h5\"/>",
    burst: "<path d=\"M12 2l1.8 5.2L19 5l-2.2 5.2L22 12l-5.2 1.8L19 19l-5.2-2.2L12 22l-1.8-5.2L5 19l2.2-5.2L2 12l5.2-1.8L5 5l5.2 2.2z\"/>",
    star: "<path d=\"M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z\"/>",
    heart: "<path d=\"M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z\"/>",
    hurt: "<path d=\"M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z\"/><path d=\"M9.5 11.5h5\"/>",
    drop: "<path d=\"M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z\"/><path d=\"M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5\"/>",
    flask: "<path d=\"M9 3h6M10 3v5.5L5 18a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9.5V3\"/><path d=\"M7.5 14h9\"/>",
    crown: "<path d=\"M4 17V8l4.5 4.5L12 5l3.5 7.5L20 8v9z\"/><path d=\"M4 20.5h16\"/>",
    map: "<path d=\"M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z\"/><path d=\"M9 4v14M15 6v14\"/>",
    shield: "<path d=\"M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z\"/>",
    bolt: "<path d=\"M13 2L5 13.5h6L10 22l8-11.5h-6z\"/>",
    spark: "<path d=\"M12 3c.7 5.3 3.7 8.3 9 9-5.3.7-8.3 3.7-9 9-.7-5.3-3.7-8.3-9-9 5.3-.7 8.3-3.7 9-9z\"/>",
    rad: "<circle cx=\"12\" cy=\"12\" r=\"1.8\"/><path d=\"M10.5 9.4L7.5 4.2A9 9 0 0 0 3 12h6M13.5 9.4l3-5.2A9 9 0 0 1 21 12h-6M10.5 14.6l-3 5.2a9 9 0 0 0 9 0l-3-5.2\"/>",
    tax: "<path d=\"M12 3l9 9-9 9-9-9z\"/><path d=\"M12 8l4 4-4 4-4-4z\"/>",
    dice: "<rect x=\"4\" y=\"4\" width=\"16\" height=\"16\" rx=\"3.5\"/><circle cx=\"8.5\" cy=\"8.5\" r=\"1.1\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1.1\" fill=\"currentColor\"/><circle cx=\"15.5\" cy=\"15.5\" r=\"1.1\" fill=\"currentColor\"/>",
    trophy: "<path d=\"M8 4h8v5a4 4 0 0 1-8 0z\"/><path d=\"M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20.5h7M10 17h4\"/>",
    finish: "<path d=\"M5 21V4\"/><path d=\"M5 4h13l-2 4 2 4H5\"/><path d=\"M9.3 4v8M13.6 4v8M5 8h12\"/>",
    concede: "<path d=\"M5 21V4\"/><path d=\"M5 4.5c3-1.5 6 1.5 9 0s4 0 5 0v8c-1 0-2-1.5-5 0s-6-1.5-9 0\"/>",
    play: "<path d=\"M7 4.5v15l12-7.5z\"/>",
    pause: "<path d=\"M9 5v14M15 5v14\"/>",
    undo: "<path d=\"M9 14L4 9l5-5\"/><path d=\"M4 9h10a6 6 0 0 1 0 12h-3\"/>",
    reverse: "<path d=\"M4 12a8 8 0 1 0 2.4-5.7\"/><path d=\"M4 4v4.5h4.5\"/>",
    gear: "<path d=\"M9.87 5.12 L10.38 2.54 L13.62 2.54 L14.13 5.12 L15.36 5.63 L17.54 4.16 L19.84 6.46 L18.37 8.64 L18.88 9.87 L21.46 10.38 L21.46 13.62 L18.88 14.13 L18.37 15.36 L19.84 17.54 L17.54 19.84 L15.36 18.37 L14.13 18.88 L13.62 21.46 L10.38 21.46 L9.87 18.88 L8.64 18.37 L6.46 19.84 L4.16 17.54 L5.63 15.36 L5.12 14.13 L2.54 13.62 L2.54 10.38 L5.12 9.87 L5.63 8.64 L4.16 6.46 L6.46 4.16 L8.64 5.63 Z\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/>",
    phone: "<rect x=\"7\" y=\"2.5\" width=\"10\" height=\"19\" rx=\"2.5\"/><path d=\"M11 18.5h2\"/>",
    join: "<rect x=\"11\" y=\"2.5\" width=\"10\" height=\"19\" rx=\"2.5\"/><path d=\"M2 12h10M9 9l3 3-3 3\"/>",
    nein: "<circle cx=\"12\" cy=\"12\" r=\"8.6\"/><path d=\"M5.9 5.9l12.2 12.2\"/>",
    salt: "<path d=\"M7.4 10a4.6 4.6 0 0 1 9.2 0z\"/><path d=\"M8 10l-.9 9.2a1.6 1.6 0 0 0 1.6 1.8h6.6a1.6 1.6 0 0 0 1.6-1.8L16 10\"/><circle cx=\"10.3\" cy=\"8\" r=\".75\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"12\" cy=\"7.2\" r=\".75\" fill=\"currentColor\" stroke=\"none\"/><circle cx=\"13.7\" cy=\"8\" r=\".75\" fill=\"currentColor\" stroke=\"none\"/><path d=\"M9.6 14.5h4.8\"/>",
    rage: "<path d=\"M9.5 3.5v3a3 3 0 0 1-3 3h-3M14.5 3.5v3a3 3 0 0 0 3 3h3M9.5 20.5v-3a3 3 0 0 0-3-3h-3M14.5 20.5v-3a3 3 0 0 1 3-3h3\"/>",
    nemesis: "<circle cx=\"12\" cy=\"10\" r=\"3\"/><path d=\"M7 19a5 5 0 0 1 10 0\"/><path d=\"M3 7.5V3.5h4M17 3.5h4v4M21 16.5v4h-4M7 20.5H3v-4\"/>",
    clock: "<circle cx=\"12\" cy=\"13\" r=\"8\"/><path d=\"M12 9v4l2.5 2.5M10 2.5h4\"/>",
    hourglass: "<path d=\"M6 3h12M6 21h12\"/><path d=\"M7.5 3v2.5c0 2.5 4.5 4.5 4.5 6.5s-4.5 4-4.5 6.5V21M16.5 3v2.5c0 2.5-4.5 4.5-4.5 6.5s4.5 4 4.5 6.5V21\"/><path d=\"M9.8 7.2h4.4L12 9.4z\" fill=\"currentColor\"/><path d=\"M9.6 19.6h4.8L12 17z\" fill=\"currentColor\"/>",
    snail: "<path d=\"M3 19h12\"/><circle cx=\"12\" cy=\"13\" r=\"5\"/><path d=\"M12 13a2 2 0 1 0 2-2\"/><path d=\"M15 19c3 0 5-2 5-5v-1M18.5 9.5l1-3M21 10.5l2-1.5\"/>",
    rocket: "<path d=\"M12 2.5c3.5 2.5 5 6 5 10l-2.5 3h-5L7 12.5c0-4 1.5-7.5 5-10z\"/><circle cx=\"12\" cy=\"9\" r=\"1.6\"/><path d=\"M9.5 15.5L7 20l3-1.5M14.5 15.5L17 20l-3-1.5\"/>",
    trash: "<path d=\"M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v6M14 11v6\"/>",
    pencil: "<path d=\"M4 20l1-4.5L16 4.5a2.1 2.1 0 0 1 3 3L8 18.5z\"/><path d=\"M14 7l3 3\"/>",
    save: "<path d=\"M12 4v11M7.5 10.5L12 15l4.5-4.5\"/><path d=\"M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3\"/>",
    camera: "<path d=\"M4 8h3.5L9 5.5h6L16.5 8H20v11H4z\"/><circle cx=\"12\" cy=\"13\" r=\"3.5\"/>",
    lock: "<rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 10.5V7.5a4 4 0 0 1 8 0v3\"/>",
    unlock: "<rect x=\"5\" y=\"10.5\" width=\"14\" height=\"10\" rx=\"2\"/><path d=\"M8 10.5V7.5a4 4 0 0 1 7.5-2\"/>",
    search: "<circle cx=\"10.5\" cy=\"10.5\" r=\"6.5\"/><path d=\"M15.5 15.5L21 21\"/>",
    user: "<circle cx=\"12\" cy=\"8\" r=\"4\"/><path d=\"M4 21a8 8 0 0 1 16 0\"/>",
    users: "<circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20a6.5 6.5 0 0 1 13 0M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14a6.5 6.5 0 0 1 4 6\"/>",
    book: "<path d=\"M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z\"/><path d=\"M12 6.5V20\"/>",
    up: "<path d=\"M7 10v10H4V10z\"/><path d=\"M7 10l4-7c1.5 0 2.5 1 2.2 2.6L12.5 9H19a2 2 0 0 1 2 2.3l-1.2 6.8A2.2 2.2 0 0 1 17.6 20H7\"/>",
    down: "<g transform=\"rotate(180 12 12)\"><path d=\"M7 10v10H4V10z\"/><path d=\"M7 10l4-7c1.5 0 2.5 1 2.2 2.6L12.5 9H19a2 2 0 0 1 2 2.3l-1.2 6.8A2.2 2.2 0 0 1 17.6 20H7\"/></g>",
    notes: "<rect x=\"5\" y=\"3\" width=\"14\" height=\"18\" rx=\"2\"/><path d=\"M9 8h6M9 12h6M9 16h3\"/>",
    history: "<path d=\"M4 12a8 8 0 1 0 2.4-5.7L4 8.5\"/><path d=\"M4 4v4.5h4.5M12 8v4.5l3 2\"/>",
    trendup: "<path d=\"M3 20h18M5 16l5-5 3.5 3.5L20 7M15 7h5v5\"/>",
    trenddn: "<path d=\"M3 20h18M5 8l5 5 3.5-3.5L20 16M15 16h5v-5\"/>",
    bars: "<path d=\"M4 20h16M7 20v-6M12 20V6M17 20V10\"/>",
    palette: "<path d=\"M12 3a9 9 0 0 0 0 18c1.3 0 1.8-1 1.5-2-.4-1.4.5-2.5 2-2.5H18a3 3 0 0 0 3-3A9 9 0 0 0 12 3z\"/><circle cx=\"7.5\" cy=\"11\" r=\"1.1\" fill=\"currentColor\"/><circle cx=\"10\" cy=\"7\" r=\"1.1\" fill=\"currentColor\"/><circle cx=\"15\" cy=\"7.5\" r=\"1.1\" fill=\"currentColor\"/>",
    mountain: "<path d=\"M2 20l7-12 4 6 2.5-3.5L22 20z\"/>",
    flame: "<path d=\"M12 21a6 6 0 0 0 6-6c0-4-3-6-3.5-10-2.5 2-3 4-3 6-1.2-1-1.7-2.2-1.7-3.5C7.5 9.5 6 12 6 15a6 6 0 0 0 6 6z\"/>",
    rain: "<path d=\"M7 15a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.5 1.5A3.3 3.3 0 0 1 17 15z\"/><path d=\"M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5\"/>",
    seat: "<path d=\"M6 12V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v5\"/><path d=\"M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3z\"/><path d=\"M5 18v2.5M19 18v2.5\"/>",
    bracket: "<rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"1.5\"/><path d=\"M3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M12 9.7v4.6M6 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19\"/>",
    sparkles: "<path d=\"M10 4c.5 3.5 2 5 5.5 5.5C12 10 10.5 11.5 10 15c-.5-3.5-2-5-5.5-5.5C8 9 9.5 7.5 10 4z\"/><path d=\"M18 13c.3 1.8 1 2.6 2.8 2.9-1.8.3-2.5 1-2.8 2.8-.3-1.8-1-2.5-2.8-2.8 1.8-.3 2.5-1.1 2.8-2.9z\"/>",
    cards: "<rect x=\"9\" y=\"3\" width=\"11\" height=\"15\" rx=\"2\" transform=\"rotate(10 14.5 10.5)\"/><rect x=\"4.5\" y=\"5.5\" width=\"11\" height=\"15\" rx=\"2\" transform=\"rotate(-8 10 13)\"/>",
    masks: "<path d=\"M4 8h15M15.5 4.5L19 8l-3.5 3.5\"/><path d=\"M20 16H5M8.5 12.5L5 16l3.5 3.5\"/>",
    wrench: "<path transform=\"rotate(-45 12 12)\" d=\"M14.16 10.3H4.7a1.7 1.7 0 0 0 0 3.4h9.46A4.2 4.2 0 0 0 21.92 13.5H18.5v-3h3.42A4.2 4.2 0 0 0 14.16 10.3z\"/>",
    plug: "<path d=\"M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4\"/>",
    coin: "<circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"5\"/>",
    warn: "<path d=\"M12 3.5L21.5 20h-19z\"/><path d=\"M12 10v4.5M12 17.2v.3\"/>",
    plus: "<path d=\"M12 5v14M5 12h14\"/>",
    keyboard: "<rect x=\"2.5\" y=\"6\" width=\"19\" height=\"12\" rx=\"2\"/><path d=\"M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10\"/>",
    recycle: "<path d=\"M18.93 8A8 8 0 0 0 5.07 8M8.7 6.3L5.07 8 4.7 4\"/><path d=\"M5.07 16a8 8 0 0 0 13.86 0M15.3 17.7l3.63-1.7.37 4\"/>",
    shuffle: "<path d=\"M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3\"/>",
    bell: "<path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z\"/><path d=\"M10 20.5a2 2 0 0 0 4 0\"/>",
    share: "<path d=\"M12 15V3M7.5 7.5 12 3l4.5 4.5\"/><path d=\"M8 11H6a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-2\"/>",
    gift: "<rect x=\"3.5\" y=\"8\" width=\"17\" height=\"4\" rx=\"1\"/><path d=\"M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5.5-3.5-5.5-1.2C6.5 8 9 8 12 8zM12 8c1.5-3 5.5-3.5 5.5-1.2C17.5 8 15 8 12 8z\"/>",
    belloff: "<path d=\"M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z\"/><path d=\"M10 20.5a2 2 0 0 0 4 0M3.5 3.5l17 17\"/>"
  };
  var COL = {
    heart:'m', hurt:'m', nein:'m', drop:'m', target:'m', grave:'m', trash:'m', down:'m', nemesis:'m', trenddn:'m', sparkles:'m',
    salt:'o', rage:'o', burst:'o', flame:'o', warn:'o',
    trophy:'y', star:'y', crown:'y', bolt:'y', rad:'y', coin:'y', unlock:'y'
  };
  App.icons = I;
  App.ic = function(n, cls){
    var p = I[n]; if(!p) return '';
    var c = cls === undefined ? (COL[n] ? 'k' + COL[n] : '') : cls;
    return '<svg class="gi' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  };
  App.medal = function(n){ return n >= 1 && n <= 3 ? '<span class="medal m' + n + '">' + n + '</span>' : ''; };
  /* Platz als Abzeichen: 1–3 Medaille, ab 4 neutral (gleiche Grösse, damit Zeilen bündig sind) */
  App.place = function(n){ return App.medal(n) || (+n >= 4 ? '<span class="medal mx">' + n + '</span>' : ''); };
  App.pip = function(c){ return '<span class="pip p' + c + '"></span>'; };
})();
