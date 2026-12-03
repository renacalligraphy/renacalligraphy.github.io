/*
 * Entrance animations recreated from the original Wix site.
 * Elements carry data-reveal="fadeIn|floatIn" plus optional
 * data-reveal-duration / data-reveal-delay (ms). Each one animates once,
 * the first time it scrolls into view. Elements with data-parallax get the
 * Wix "background parallax" scroll effect.
 */
(function () {
  var EASE = 'cubic-bezier(0.445, 0.05, 0.55, 0.95)';
  var KEYFRAMES = {
    fadeIn: [{ opacity: 0 }, { opacity: 1 }],
    floatIn: [
      { opacity: 0, translate: '0 60px' },
      { opacity: 1, translate: '0 0' }
    ]
  };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function play(el) {
    el.classList.add('is-revealed');
    if (reduce || !el.animate) return;
    var frames = KEYFRAMES[el.getAttribute('data-reveal')] || KEYFRAMES.fadeIn;
    el.animate(frames, {
      duration: +el.getAttribute('data-reveal-duration') || 1200,
      delay: +el.getAttribute('data-reveal-delay') || 0,
      easing: EASE,
      fill: 'backwards'
    });
  }

  function initReveal() {
    var els = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      els.forEach(play);
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          io.unobserve(e.target);
          play(e.target);
        }
      });
    }, { rootMargin: '0px 0px -60px 0px', threshold: 0 });
    els.forEach(function (el) { io.observe(el); });
  }

  function initParallax() {
    var layers = document.querySelectorAll('[data-parallax]');
    if (!layers.length || reduce) return;
    var ticking = false;
    function update() {
      ticking = false;
      var vh = window.innerHeight;
      layers.forEach(function (layer) {
        var media = layer.firstElementChild || layer;
        var r = layer.getBoundingClientRect();
        // same scroll range Wix uses: starts 100px below the fold,
        // ends when the layer is 200px from fully scrolled out
        var p = (vh + 100 - r.top) / (vh + r.height - 100);
        p = Math.max(0, Math.min(1, p));
        var from = 180, to = -0.2 * media.offsetHeight + 360;
        media.style.transform = 'translateY(' + (from + (to - from) * p).toFixed(1) + 'px)';
      });
    }
    function onScroll() {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
  }

  function init() { initReveal(); initParallax(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
