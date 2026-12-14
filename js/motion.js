/* Motion added on top of the page: a track that shows where each manuscript stands.
   It is built here from what is already in index.html, so with scripts off, or if
   anything goes wrong, the page is as it was. With reduced motion it still appears,
   standing still. Nothing runs while off screen. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  var watch = function (node, fn, margin) {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { rootMargin: margin || '0px' }).observe(node);
    else fn(true);
  };

  /* ===================== where each manuscript stands =====================
     A hand-inked track above the list of manuscripts: every paper starts on the pile at
     "in preparation" and moves along as it goes. The stage is read from each paper's
     status line, so editing that text in index.html moves its marker too. */
  (function track() {
    var list = $('ol.papers');
    if (!list) return;
    var STAGES = ['in preparation', 'final revision', 'submitted', 'under review', 'published'];
    var stageOf = function (s) {
      s = s.toLowerCase();
      if (/published|in press|accepted/.test(s)) return 4;
      if (/under review|in review|revisions? requested|major|minor/.test(s)) return 3;
      if (/submitted/.test(s)) return 2;
      if (/final revision|revision/.test(s)) return 1;
      return 0;
    };
    var papers = $$('li', list).map(function (li) {
      var a = $('a', li), st = $('.status', li), n = $('.paper-n', li), t = $('.paper-title', li);
      if (!a || !st) return null;
      var status = st.textContent.replace(/\s+/g, ' ').trim();
      return { a: a, href: a.getAttribute('href'), n: (n ? n.textContent : '').replace(/[^\d]/g, ''), title: t ? t.textContent.trim() : '', status: status, stage: stageOf(status) };
    }).filter(Boolean);
    if (!papers.length) return;

    var X = function (i) { return 9 + i * (82 / (STAGES.length - 1)); };    /* % across the rail */
    var far = papers.reduce(function (m, q) { return Math.max(m, q.stage); }, 0);

    /* a wobbly, twice-inked line, the same every visit */
    var seed = 7;
    var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var line = function (amp) {
      var x0 = X(0) * 10 - 60, x1 = X(STAGES.length - 1) * 10 + 40, n = Math.round((x1 - x0) / 40), w = (x1 - x0) / n;
      var d = 'M' + x0.toFixed(1) + ' ' + (12 + (rnd() - 0.5) * amp).toFixed(1);
      for (var s = 1; s <= n; s++) d += ' Q' + (x0 + (s - 0.5) * w).toFixed(1) + ' ' + (12 + (rnd() - 0.5) * amp * 1.6).toFixed(1) + ' ' + (x0 + s * w).toFixed(1) + ' ' + (12 + (rnd() - 0.5) * amp).toFixed(1);
      return d;
    };
    var ink1 = line(2.2), ink2 = line(2.6), fillD = 'M' + (X(0) * 10) + ' 12 L' + (X(far) * 10) + ' 12';

    var fig = el('figure', 'mtrack');
    var words = papers.map(function (q) { return '[' + q.n + '] ' + q.status.toLowerCase(); }).join(', ');
    fig.setAttribute('role', 'group');
    fig.setAttribute('aria-label', 'Where the manuscripts stand: ' + words + '.');
    var html = '<figcaption class="mtrack-cap" aria-hidden="true">where the ' + (papers.length === 4 ? 'four' : papers.length) + ' stand</figcaption>' +
      '<div class="mtrack-rail">' +
      '<svg class="mtrack-line" viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true">' +
      '<path class="mtrack-ink" pathLength="1" d="' + ink1 + '"/><path class="mtrack-ink mtrack-ink2" pathLength="1" d="' + ink2 + '"/>' +
      '<path class="mtrack-fill" pathLength="1" d="' + fillD + '"/></svg>' +
      '<ol class="mtrack-stops" aria-hidden="true">';
    STAGES.forEach(function (s, i) {
      var here = papers.some(function (q) { return q.stage === i; });
      html += '<li class="' + (here ? 'is-here' : '') + (i <= far ? ' is-past' : '') + '" style="--x:' + X(i) + '%;--i:' + i + '"><span class="mtrack-dot"></span><span class="mtrack-name">' + s + '</span></li>';
    });
    html += '</ol><div class="mtrack-toks"></div></div>';
    fig.innerHTML = html;
    var toks = $('.mtrack-toks', fig);
    var pile = {};
    papers.forEach(function (q, j) {
      var k = pile[q.stage] = (pile[q.stage] || 0) + 1;
      var t = el('a', 'mtrack-tok');
      t.href = q.href;
      t.textContent = '[' + q.n + ']';
      t.setAttribute('aria-label', '[' + q.n + '] ' + q.title + ': ' + q.status);
      t.style.setProperty('--x', X(q.stage) + '%');
      t.style.setProperty('--k', String(k - 1));
      t.style.setProperty('--j', String(j));
      t.style.setProperty('--r', ((j % 2 ? 1 : -1) * (2 + (j * 1.7) % 3)).toFixed(1) + 'deg');
      if (q.stage > 0) t.classList.add('is-moved');
      toks.appendChild(t);
      /* a marker and its paper light up together */
      var on = function () { t.classList.add('is-hot'); q.a.classList.add('mtrack-hot'); };
      var off = function () { t.classList.remove('is-hot'); q.a.classList.remove('mtrack-hot'); };
      [t, q.a].forEach(function (n) {
        n.addEventListener('pointerenter', on); n.addEventListener('pointerleave', off);
        n.addEventListener('focus', on); n.addEventListener('blur', off);
      });
    });
    if (!far) fig.classList.add('is-start');
    fig.style.setProperty('--x0', X(0) + '%');
    fig.style.setProperty('--stack', String(Math.max.apply(null, Object.keys(pile).map(function (s) { return pile[s]; }))));
    list.parentNode.insertBefore(fig, list);

    if (reduce || !('IntersectionObserver' in window)) { fig.classList.add('is-in', 'is-still'); return; }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      fig.classList.add('is-in');
      setTimeout(function () { fig.classList.add('is-done'); }, 3400);
    }, { rootMargin: '0px 0px -18% 0px' });
    io.observe(fig);
    watch(fig, function (on) { fig.classList.toggle('is-off', !on); }, '60px');
  })();
})();
