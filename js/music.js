// Background music: one song, starts by itself, header icon turns it off (slash = off).
// Browsers block sound until the visitor taps or clicks once, so it starts then if it has to.
(function () {
  var src = document.currentScript.src.replace(/js\/music\.js.*$/, 'audio/dawn-surf-s.m4a');
  var audio = new Audio(), began = 0, btn, fade, waiting = false, OFF = 'rock-music-off', AT = 'rock-music-at';
  audio.preload = 'none'; audio.loop = true;

  function get(s, k) { try { return s.getItem(k); } catch (e) { return null; } }
  function set(s, k, v) { try { if (v === null) s.removeItem(k); else s.setItem(k, v); } catch (e) {} }
  function isOff() { return get(localStorage, OFF) === '1'; }
  function save() { if (audio.readyState && !audio.seeking) set(sessionStorage, AT, audio.currentTime.toFixed(1)); }
  function videoOn() { return [].some.call(document.querySelectorAll('video'), function (v) { return !v.paused && !v.muted && v.volume > 0; }); }

  function draw() {
    if (!btn) return;
    btn.classList.toggle('is-off', audio.paused);
    btn.setAttribute('aria-label', audio.paused ? 'Turn music on' : 'Turn music off');
  }
  function start() {
    if (isOff() || document.hidden || videoOn() || !audio.paused) return;
    if (!audio.src) {
      audio.src = src;
      var t = parseFloat(get(sessionStorage, AT));
      if (t) audio.addEventListener('loadedmetadata', function () { audio.currentTime = t; }, { once: true });
    }
    clearInterval(fade); audio.volume = 0;
    var p = audio.play();
    (p || Promise.resolve()).then(function () {
      if (isOff()) { audio.pause(); return; }
      stopWaiting(); began = Date.now();
      fade = setInterval(function () { audio.volume = Math.min(1, audio.volume + 0.05); if (audio.volume >= 1) clearInterval(fade); }, 80);
    }).catch(function () { draw(); wait(); });
  }
  function onTap(e) { if (!(e.target.closest && e.target.closest('.music-btn'))) start(); }
  var TAPS = ['click', 'touchend', 'keydown'];
  function wait() { if (waiting) return; waiting = true; TAPS.forEach(function (n) { document.addEventListener(n, onTap, true); }); }
  function stopWaiting() { waiting = false; TAPS.forEach(function (n) { document.removeEventListener(n, onTap, true); }); }

  function init() {
    var actions = document.querySelector('.header__actions');
    if (!actions) return;
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'header__cart-btn music-btn';
    btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path class="music-btn__slash" d="M3 3l18 18"/></svg>';
    actions.insertBefore(btn, actions.firstChild);
    btn.addEventListener('click', function () {
      if (audio.paused) { set(localStorage, OFF, null); start(); }
      else { set(localStorage, OFF, '1'); stopWaiting(); clearInterval(fade); audio.pause(); save(); }
    });
    ['play', 'pause'].forEach(function (n) { audio.addEventListener(n, draw); });
    // Safari can pause sound it let start on its own: listen for the first tap again.
    audio.addEventListener('pause', function () { if (!isOff() && !document.hidden && Date.now() - began < 5000) wait(); });
    audio.addEventListener('timeupdate', save);
    window.addEventListener('pagehide', save);
    // Quiet when the visitor leaves the tab, back when they return.
    document.addEventListener('visibilitychange', function () { if (document.hidden) audio.pause(); else start(); });
    // A video with its sound on wins, then the music comes back.
    ['play', 'pause', 'ended', 'volumechange'].forEach(function (n) {
      document.addEventListener(n, function (e) {
        if (e.target.tagName !== 'VIDEO') return;
        if (videoOn()) audio.pause(); else if (audio.src && !waiting) start();
      }, true);
    });
    draw(); start();
  }
  init();
})();
