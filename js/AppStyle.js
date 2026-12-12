/* Breiten-Check: 5x schnell auf das Logo/den Namen oben links tippen.
   Zeigt das erste Element, das über den Bildschirmrand ragt. */
(function(){
  var n = 0, t = 0;
  function clipped(el){
    for(var p = el.parentElement; p && p !== document.body; p = p.parentElement){
      var o = getComputedStyle(p).overflowX;
      if(o !== 'visible') return true;
    }
    return false;
  }
  document.addEventListener('click', function(e){
    if(!e.target.closest || !e.target.closest('.brand')) return;
    var now = Date.now(); n = now - t < 700 ? n + 1 : 1; t = now;
    if(n < 5) return; n = 0;
    var W = document.documentElement.clientWidth, hit = null, all = document.querySelectorAll('body *');
    for(var i = 0; i < all.length; i++){
      var el = all[i], r = el.getBoundingClientRect();
      if(!r.width || r.right <= W + 1) continue;
      if(getComputedStyle(el).position === 'fixed' || clipped(el)) continue;
      hit = el; break;
    }
    var txt = 'Nichts zu breit ✓ (' + W + ' px)';
    if(hit){
      var cls = typeof hit.className === 'string' && hit.className.trim() ? '.' + hit.className.trim().split(/\s+/).join('.') : '';
      txt = 'Zu breit: ' + hit.tagName.toLowerCase() + (hit.id ? '#' + hit.id : '') + cls + ' (+' + Math.round(hit.getBoundingClientRect().right - W) + ' px)';
    }
    if(window.App && App.toast) App.toast(txt); else console.log(txt);
  });
})();
