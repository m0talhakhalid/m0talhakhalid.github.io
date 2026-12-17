/* Small motion added on top of the page, built from what is already in index.html:
   the Education numbers fill in, and a highlighter runs under the key words of the
   LinkedIn quote. With scripts off or reduced motion, the page shows the finished
   state, standing still. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!('IntersectionObserver' in window)) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Runs fn once, when node is well inside the window. */
  var once = function (node, fn, threshold) {
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      fn();
    }, { threshold: threshold || 0.4 });
    io.observe(node);
  };

  /* A number that counts up from zero. Screen readers get the real value from a
     hidden copy; the counting copy is hidden from them. Its width is held at the
     final width so nothing next to it shifts while it counts. */
  var counter = function (el) {
    var text = el.textContent.trim();
    var m = text.match(/^([^\d]*)([\d,]*\d(?:\.\d+)?)(.*)$/);
    if (!m) return null;
    var to = parseFloat(m[2].replace(/,/g, '')), dec = (m[2].split('.')[1] || '').length, comma = m[2].indexOf(',') > -1;
    var fmt = function (v) {
      var s = v.toFixed(dec);
      if (comma) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return m[1] + s + m[3];
    };
    var w = el.getBoundingClientRect().width;
    el.textContent = '';
    var real = document.createElement('span'); real.className = 'vh'; real.textContent = text;
    var shown = document.createElement('span'); shown.className = 'tick-n'; shown.setAttribute('aria-hidden', 'true');
    shown.style.minWidth = Math.ceil(w) + 'px';
    shown.textContent = fmt(0);
    el.appendChild(real); el.appendChild(shown);
    return function (delay, dur) {
      var t0 = performance.now() + (delay || 0);
      var step = function (now) {
        var k = Math.min(Math.max((now - t0) / dur, 0), 1), e = 1 - Math.pow(1 - k, 3);
        shown.textContent = fmt(k < 1 ? to * e : to);
        if (k < 1) requestAnimationFrame(step);
        else shown.style.minWidth = '';
      };
      requestAnimationFrame(step);
    };
  };

  /* ===================== the Education numbers fill in =====================
     The CGPA counts up while its bar fills, the four IELTS bands fill
     one after another, and the funding figure counts up. */
  (function edu() {
    var sec = $('#education .bento');
    if (!sec) return;
    /* each card starts when it is itself in view, so on a phone, where they stack,
       the lower ones are still to come when they are reached */
    var card = function (tile, runs) {
      if (!tile) return;
      once(tile, function () {
        tile.classList.add('is-filled');
        runs.forEach(function (r) { if (r[0]) r[0](r[1], r[2]); });
      }, 0.5);
    };
    var gpa = $('.tile-degree .gpa-n .num', sec), cash = $('.tile-stat-n', sec);
    card($('.tile-degree', sec), gpa ? [[counter(gpa), 150, 1300]] : []);
    card($('.tile-ielts', sec), $$('.tile-ielts .ielts b', sec).map(function (b, i) { return [counter(b), 250 + i * 140, 900]; }));
    card(cash && cash.closest('.tile'), cash ? [[counter(cash), 200, 1400]] : []);
    sec.classList.add('fill-on');
  })();

  /* ===================== a highlighter under the quote =====================
     The marked words in the LinkedIn quote get a pen stroke that runs left to right,
     across a line break if the words wrap. */
  (function quote() {
    var mark = $('.pull .ink-hl');
    if (!mark) return;
    var q = mark.closest('blockquote');
    q.classList.add('hl-on');
    once(q, function () { setTimeout(function () { q.classList.add('is-in'); }, 250); }, 0.7);
  })();
})();
