/* Motion added on top of the page: the portrait seen through a thermal camera, and a track
   that shows where each manuscript stands. Both are built here from what is already in
   index.html, so with scripts off, or if anything goes wrong, the page is as it was.
   With reduced motion both still appear, standing still. Nothing runs while off screen. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  var watch = function (node, fn, margin) {
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { fn(es[0].isIntersecting); }, { rootMargin: margin || '0px' }).observe(node);
    else fn(true);
  };

  /* ================== the portrait, through a thermal camera ==================
     Hover the portrait (or press the IR button) and a scan line sweeps down it, leaving
     a false-colour heat image behind. A spot meter follows the pointer and reads the
     temperature under it; the hottest point is marked, as handheld cameras do.
     The heat is estimated from the photo: the dark backdrop is the room, anything lit is
     body or clothing, and skin tones are warmest. An illustration, not a measurement. */
  (function thermal() {
    var face = $('.hero-face'), img = face && $('img', face);
    if (!face || !img || !window.HTMLCanvasElement) return;

    var N = 96;                         /* the sensor: a coarse grid, like a real handheld camera */
    var TMIN = 20.5, TMAX = 37.2;       /* °C at the cold and hot ends of the scale */
    var heat = null, lo = 1, hi = 0, hiAt = 0, hiU = 0.5, hiV = 0.5;

    /* ironbow: black-violet when cold, through crimson and orange, to white-hot */
    var STOPS = [[0, 6, 3, 22], [0.16, 40, 8, 108], [0.34, 122, 14, 150], [0.5, 200, 34, 98], [0.64, 236, 86, 28], [0.78, 250, 156, 14], [0.9, 254, 218, 74], [1, 255, 250, 230]];
    var LUT = new Uint8ClampedArray(256 * 3);
    for (var i = 0; i < 256; i++) {
      var v = i / 255, a = STOPS[0], b = STOPS[STOPS.length - 1];
      for (var k = 0; k < STOPS.length - 1; k++) if (v >= STOPS[k][0] && v <= STOPS[k + 1][0]) { a = STOPS[k]; b = STOPS[k + 1]; break; }
      var u = (v - a[0]) / ((b[0] - a[0]) || 1);
      for (var ch = 0; ch < 3; ch++) LUT[i * 3 + ch] = a[ch + 1] + (b[ch + 1] - a[ch + 1]) * u;
    }
    var rampCss = 'linear-gradient(0deg,' + STOPS.map(function (s) { return 'rgb(' + s[1] + ',' + s[2] + ',' + s[3] + ') ' + (s[0] * 100) + '%'; }).join(',') + ')';

    function blur(src, r) {
      var tmp = new Float32Array(N * N), out = new Float32Array(N * N), x, y, j, s, n;
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        s = 0; n = 0; for (j = -r; j <= r; j++) { var xx = x + j; if (xx >= 0 && xx < N) { s += src[y * N + xx]; n++; } } tmp[y * N + x] = s / n;
      }
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
        s = 0; n = 0; for (j = -r; j <= r; j++) { var yy = y + j; if (yy >= 0 && yy < N) { s += tmp[yy * N + x]; n++; } } out[y * N + x] = s / n;
      }
      return out;
    }

    function measure() {
      var c = document.createElement('canvas'); c.width = c.height = N;
      var x = c.getContext('2d');
      var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.min(iw, ih);
      x.drawImage(img, (iw - s) / 2, (ih - s) / 2, s, s, 0, 0, N, N);
      var d = x.getImageData(0, 0, N, N).data;      /* throws if the page is opened straight from disk */
      var h = new Float32Array(N * N);
      for (var p = 0; p < N * N; p++) {
        var r = d[p * 4] / 255, g = d[p * 4 + 1] / 255, bl = d[p * 4 + 2] / 255;
        var lum = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
        var body = smooth(0.035, 0.2, lum);
        var skin = clamp((r - bl) * 3.4, 0, 1) * (r > g ? 1 : 0.45) * smooth(0.2, 0.5, r);
        h[p] = 0.05 + 0.42 * body + 0.53 * skin;
      }
      heat = blur(blur(h, 1), 1);                     /* a thermal lens is soft */
      var a0 = 1, a1 = 0;
      for (p = 0; p < N * N; p++) { if (heat[p] < a0) a0 = heat[p]; if (heat[p] > a1) a1 = heat[p]; }
      /* stretch to the camera's span, so the warmest skin reads near white-hot */
      for (p = 0; p < N * N; p++) {
        heat[p] = 0.04 + (heat[p] - a0) / ((a1 - a0) || 1) * 0.93;
        if (heat[p] < lo) lo = heat[p];
        if (heat[p] > hi) { hi = heat[p]; hiAt = p; }
      }
    }
    var temp = function (h) { return TMIN + clamp(h, 0, 1) * (TMAX - TMIN); };
    var fmt = function (t) { return t.toFixed(1) + '°'; };
    function sample(u, v) {
      var fx = clamp(u * N - 0.5, 0, N - 1.001), fy = clamp(v * N - 0.5, 0, N - 1.001);
      var x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, x1 = Math.min(N - 1, x0 + 1), y1 = Math.min(N - 1, y0 + 1);
      return (heat[y0 * N + x0] * (1 - tx) + heat[y0 * N + x1] * tx) * (1 - ty) + (heat[y1 * N + x0] * (1 - tx) + heat[y1 * N + x1] * tx) * ty;
    }

    /* the overlay lives inside the portrait link, so it tilts and clips with it */
    var ir = el('span', 'ir');
    ir.setAttribute('aria-hidden', 'true');
    var cv = el('canvas', 'ir-cv'); cv.width = cv.height = N;
    var scan = el('span', 'ir-scan');
    var hud = el('span', 'ir-hud',
      '<span class="ir-rec"><i></i>IR</span>' +
      '<span class="ir-max"><i></i><b></b></span>' +
      '<span class="ir-spot"><i></i><b></b></span>' +
      '<span class="ir-bar"><span class="ir-lo"></span><span class="ir-hi"></span></span>');
    ir.appendChild(cv); ir.appendChild(scan); ir.appendChild(hud);
    var ctx = cv.getContext('2d'), frame = ctx.createImageData(N, N);
    var spot = $('.ir-spot', hud), spotB = $('b', spot), maxEl = $('.ir-max', hud);

    /* a button beside the portrait, for touch screens and keyboards */
    var host = el('span', 'ir-host');
    var btn = el('button', 'ir-btn', '<span class="ir-btn-lens" aria-hidden="true"></span><span class="ir-btn-t">IR</span>');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', 'Thermal camera view of the portrait');
    btn.title = 'Thermal camera view';

    var p = 0, want = 0, sticky = false, hovering = false, ptr = null, seenIt = false;
    var visible = true, running = false, last = 0, lastPaint = 0;

    function paint() {
      var px = frame.data;
      for (var q = 0; q < N * N; q++) {
        var h = heat[q] + (reduce ? 0 : (Math.random() - 0.5) * 0.022);   /* sensor noise: the image is live */
        var li = Math.round(clamp(h, 0, 1) * 255) * 3;
        px[q * 4] = LUT[li]; px[q * 4 + 1] = LUT[li + 1]; px[q * 4 + 2] = LUT[li + 2]; px[q * 4 + 3] = 255;
      }
      ctx.putImageData(frame, 0, 0);
    }
    function place() {
      ir.style.setProperty('--p', p.toFixed(4));
      ir.classList.toggle('is-on', p > 0.001);
      face.classList.toggle('is-ir', p > 0.5);
      if (ptr && p > 0.6) {
        spot.hidden = false;
        spot.style.left = (ptr.u * 100).toFixed(2) + '%'; spot.style.top = (ptr.v * 100).toFixed(2) + '%';
        spot.classList.toggle('to-l', ptr.u > 0.58); spot.classList.toggle('to-t', ptr.v > 0.7);
        spotB.textContent = fmt(temp(sample(ptr.u, ptr.v)));
        /* the two readings would sit on top of each other: keep the one under the pointer */
        maxEl.classList.toggle('is-near', Math.hypot(ptr.u - hiU, ptr.v - hiV) < 0.2);
      } else { spot.hidden = true; maxEl.classList.remove('is-near'); }
    }
    function loop(now) {
      if (!visible || document.hidden) { running = false; return; }
      var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016; last = now;
      if (p !== want) {
        var step = dt / (want > p ? 0.72 : 0.5);
        p = want > p ? Math.min(want, p + step) : Math.max(want, p - step);
        var e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        ir.style.setProperty('--e', e.toFixed(4));
      }
      if (p > 0 && now - lastPaint > 80) { paint(); lastPaint = now; }
      place();
      if (p === want && p === 0) { running = false; return; }
      requestAnimationFrame(loop);
    }
    function kick() {
      if (reduce) { p = want; ir.style.setProperty('--e', String(p)); if (p) paint(); place(); return; }
      if (!running && visible) { running = true; last = 0; requestAnimationFrame(loop); }
    }
    function set(on) { want = on ? 1 : 0; kick(); }
    function decide() { set(sticky || hovering); }

    function build() {
      try { measure(); } catch (e) { return; }      /* no pixels to read (a copy opened from disk): leave the portrait be */
      face.parentNode.insertBefore(host, face);
      host.appendChild(face); host.appendChild(btn);
      face.appendChild(ir);
      hud.querySelector('.ir-bar').style.backgroundImage = rampCss;
      $('.ir-lo', hud).textContent = Math.round(temp(lo)) + '°';
      $('.ir-hi', hud).textContent = Math.round(temp(hi)) + '°';
      hiU = ((hiAt % N) + 0.5) / N; hiV = (Math.floor(hiAt / N) + 0.5) / N;
      maxEl.style.left = (hiU * 100).toFixed(2) + '%';
      maxEl.style.top = (hiV * 100).toFixed(2) + '%';
      $('b', maxEl).textContent = 'max ' + fmt(temp(hi));
      ir.style.setProperty('--e', '0');
      paint(); place();

      btn.addEventListener('click', function () {
        sticky = !sticky; seenIt = true;
        btn.setAttribute('aria-pressed', String(sticky));
        decide();
      });
      if (fine) {
        var timer = 0;
        face.addEventListener('pointerenter', function (e) {
          if (e.pointerType === 'touch') return;
          clearTimeout(timer); timer = setTimeout(function () { hovering = true; seenIt = true; decide(); }, 90);
        });
        face.addEventListener('pointerleave', function () { clearTimeout(timer); hovering = false; ptr = null; decide(); });
        face.addEventListener('pointermove', function (e) {
          if (e.pointerType === 'touch') return;
          var r = face.getBoundingClientRect();
          ptr = { u: clamp((e.clientX - r.left) / r.width, 0, 1), v: clamp((e.clientY - r.top) / r.height, 0, 1) };
          if (reduce) place();
        });
      }
      /* opening the photo viewer shows the photo itself */
      face.addEventListener('click', function () {
        hovering = false; sticky = false; ptr = null; btn.setAttribute('aria-pressed', 'false');
        want = p = 0; ir.style.setProperty('--e', '0'); place();
      });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sticky) { sticky = false; btn.setAttribute('aria-pressed', 'false'); decide(); } });
      watch(face, function (on) { visible = on; if (on && p !== want) kick(); });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });

      /* once per visitor, the camera looks at the portrait by itself, so the idea is found */
      var shown = false;
      try { shown = localStorage.getItem('ir-seen') === '1'; } catch (e) { shown = true; }
      if (!shown && !reduce) {
        setTimeout(function () {
          if (seenIt || !visible || window.scrollY > window.innerHeight * 0.6) return;
          try { localStorage.setItem('ir-seen', '1'); } catch (e) { /* fine */ }
          set(true);
          setTimeout(function () { decide(); }, 2300);
        }, 3200);
      }
    }
    if (img.complete && img.naturalWidth) build();
    else img.addEventListener('load', build, { once: true });
  })();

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
