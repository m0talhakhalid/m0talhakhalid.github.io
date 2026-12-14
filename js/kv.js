/* Live von Kármán street for the doodle version.
   Vortices peel off the cylinder at the Strouhal frequency for the chosen Reynolds number,
   dye from two injectors (and from the visitor's pointer) is carried by potential flow round
   the cylinder plus the vortices, so it rolls up into the street. Below Re ≈ 47 the wake stays
   steady with two eddies behind the cylinder. Schematic, not a solver. */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fig = document.querySelector('.dl-karman-fig');
  if (!fig || reduce || !window.requestAnimationFrame) return;
  var NS = 'http://www.w3.org/2000/svg';
  var ctl = document.querySelector('.dl-kv-ctl'), slider = ctl && ctl.querySelector('input'), read = ctl && ctl.querySelector('.dl-kv-read');
  if (ctl) ctl.hidden = false;
  var Re = slider ? +slider.value : 150;

  function Sim(svg) {
    var o = JSON.parse(svg.getAttribute('data-kv'));
    this.svg = svg; this.o = o; this.v = []; this.dye = []; this.t = 0; this.next = 0.2; this.top = true; this.on = false;
    var smil = svg.querySelector('.dl-kv-smil'); if (smil) smil.style.display = 'none';
    if (svg.pauseAnimations) svg.pauseAnimations();
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'dl-kv-live'); this.g = g;
    var dyeG = document.createElementNS(NS, 'g'); dyeG.setAttribute('class', 'dl-kv-dye');
    this.dp = [];
    for (var c = 0; c < 2; c++) for (var a = 0; a < 3; a++) {
      var p = document.createElementNS(NS, 'path'); p.setAttribute('class', 'dl-kv-d' + c + ' dl-kv-a' + a); dyeG.appendChild(p); this.dp.push(p);
    }
    // the injected dye is drawn as two continuous ink threads (streaklines), oldest first
    this.streaks = [[], []]; this.sp = [];
    for (var c3 = 0; c3 < 2; c3++) for (var a3 = 0; a3 < 3; a3++) {
      var sp = document.createElementNS(NS, 'path'); sp.setAttribute('class', 'dl-kv-s' + c3 + ' dl-kv-a' + a3); dyeG.insertBefore(sp, dyeG.firstChild); this.sp.push(sp);
    }
    var cyl = svg.querySelector('.dl-kv-cyl');
    svg.insertBefore(dyeG, cyl);
    svg.insertBefore(g, cyl);
    this.cyl = cyl;
    var self = this;
    // pointer: drag dye through the water, tap the cylinder to nudge it
    var pt = svg.createSVGPoint ? svg.createSVGPoint() : null, last = 0;
    function local(e) {
      if (!pt || !svg.getScreenCTM()) return null;
      pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse());
    }
    svg.addEventListener('pointermove', function (e) {
      var now = performance.now(); if (now - last < 28) return; last = now;
      var q = local(e); if (q) self.add(q.x, q.y, 2, e.pointerType === 'touch' ? 4 : 0);
    });
    svg.addEventListener('pointerdown', function (e) {
      var q = local(e); if (!q) return;
      var dx = q.x - o.cx, dy = q.y - o.cy;
      if (dx * dx + dy * dy < (o.r * 1.5) * (o.r * 1.5)) self.nudge(); else self.add(q.x, q.y, 14, 9);
    });
    cyl.style.cursor = 'pointer';
    // the outer streamlines (the ones that pass beside the cylinder) are traced live across the whole width
    this.lines = [];
    [].forEach.call(svg.querySelectorAll('.dl-c-stream'), function (dash) {
      var m = /M\s*([\d.]+)[\s,]+([\d.]+)/.exec(dash.getAttribute('d') || ''); if (!m) return;
      var x0 = +m[1], y0 = +m[2];
      if (Math.abs(y0 - o.cy) < o.r * 1.5) return;          // the inner ones wrap the cylinder; the drawing has them right
      var pen = dash.previousElementSibling;
      if (!pen || pen.tagName.toLowerCase() !== 'path' || !pen.hasAttribute('pathLength')) pen = null;
      var jit = []; for (var k = 0; k < 400; k++) jit.push((Math.random() - 0.5) * 1.3);
      self.lines.push({ x0: x0, y0: y0, dash: dash, pen: pen, jit: jit });
    });
  }
  // on a wide screen the water gets longer instead of the drawing getting bigger: the street runs the full width
  Sim.prototype.fit = function () {
    var o = this.o; if (o.id !== 'w') return;
    var w = this.svg.getBoundingClientRect().width; if (!w) return;
    o.W0 = o.W0 || o.W;
    var Wn = Math.round(Math.min(o.W0 * 2.4, Math.max(o.W0, w / 0.76)));
    if (Wn === o.W) return;
    o.W = Wn; o.x1 = Wn - 10;
    this.svg.setAttribute('viewBox', '0 0 ' + Wn + ' ' + o.H);
  };
  Sim.prototype.U = function () { return 56 + Re * 0.6; };
  Sim.prototype.add = function (x, y, n, spread) {
    var o = this.o; if (this.dye.length > 520) this.dye.splice(0, n);
    for (var i = 0; i < n; i++) {
      var px = x + (Math.random() - 0.5) * spread, py = y + (Math.random() - 0.5) * spread, dx = px - o.cx, dy = py - o.cy;
      if (dx * dx + dy * dy < o.r * o.r * 1.1) continue;
      this.dye.push({ x: px, y: py, a: 0, c: this.dye.length % 2 });
    }
  };
  Sim.prototype.shed = function (strong) {
    var o = this.o, top = this.top; this.top = !top;
    this.v.push({ x: o.cx + o.r * 1.1, y: o.cy + (top ? -0.55 : 0.55) * o.r, top: top, age: 0, rot: Math.random() * 360, s: strong ? 1.15 : 1, el: null });
  };
  Sim.prototype.nudge = function () {
    this.shed(true); this.next = this.t + 0.35;
    var c = this.cyl; c.classList.remove('dl-kv-wob'); void c.getBoundingClientRect(); c.classList.add('dl-kv-wob');
  };
  Sim.prototype.vel = function (x, y, U, skip) {
    var o = this.o, dx = x - o.cx, dy = y - o.cy, p2 = dx * dx + dy * dy, r2 = o.r * o.r;
    var u = U, v = 0;
    if (p2 > r2 * 0.8) { var p4 = p2 * p2; u = U * (1 - r2 * (dx * dx - dy * dy) / p4); v = -2 * U * r2 * dx * dy / p4; }
    // behind the cylinder the flow is slower: a soft wake
    if (dx > 0) { var w = Math.exp(-(dy * dy) / (r2 * 1.2)) * Math.exp(-dx / (o.r * 9)); u -= U * 0.55 * w; }
    for (var i = 0; i < this.v.length; i++) {
      var q = this.v[i]; if (q === skip || !q.G) continue;
      var ex = x - q.x, ey = y - q.y, d2 = ex * ex + ey * ey + 1, rc = o.r * 0.62 * q.sc;
      var G = (q.top ? 1 : -1) * q.G, k = G / (2 * Math.PI) * (1 - Math.exp(-d2 / (rc * rc))) / d2;
      u += -k * ey; v += k * ex;
    }
    return [u, v];
  };
  Sim.prototype.step = function (dt) {
    var o = this.o, U = this.U(), steady = Re < 47, St = steady ? 0 : 0.198 * (1 - 19.7 / Re), D = 2 * o.r;
    this.t += dt;
    var half = steady ? 1e9 : D / (St * U) / 2;
    if (!steady && this.t > this.next) { this.shed(false); this.next = this.t + half; }
    // steady regime: two eddies sit behind the cylinder
    if (steady) {
      if (!this.eddies) { this.v.forEach(function (q) { if (q.el) q.el.remove(); }); this.v = []; this.eddies = true;
        this.v.push({ x: o.cx + o.r * 1.45, y: o.cy - o.r * 0.42, top: true, age: 9, rot: 0, s: 0.55, fixed: true });
        this.v.push({ x: o.cx + o.r * 1.45, y: o.cy + o.r * 0.42, top: false, age: 9, rot: 0, s: 0.55, fixed: true }); }
      var grow = Math.min(1, (Re - 20) / 27);
      this.v.forEach(function (q) { q.s = 0.35 + 0.35 * grow; q.x = o.cx + o.r * (1.25 + 0.5 * grow); });
    } else if (this.eddies) { this.eddies = false; this.v.forEach(function (q) { if (q.el) q.el.remove(); }); this.v = []; this.next = this.t; }
    var spin = 360 / 1.7 * (U / 140), self = this, b = Math.min(1.5, Math.max(0.8, 0.28 * 0.86 * U * half * 2 / o.r / 2));
    for (var i = this.v.length - 1; i >= 0; i--) {
      var q = this.v[i];
      q.rot += (q.top ? 1 : -1) * spin * dt * (q.fixed ? 0.45 : 1);
      if (!q.fixed) {
        q.age += dt;
        var vq = this.vel(q.x, q.y, U, q);
        q.x += Math.min(U * 0.95, Math.max(U * 0.6, vq[0])) * dt;
        var row = o.cy + (q.top ? -1 : 1) * b * o.r, ease = Math.min(1, q.age / (half * 1.4));
        q.y += (row - q.y) * Math.min(1, dt * 2.2) * ease + 0 * dt;
      }
      var life = (q.x - o.cx) / (o.x1 - o.cx);
      q.sc = q.fixed ? q.s : q.s * (0.35 + Math.min(0.65, q.age / (half * 1.2) * 0.65)) * (1 + life * 0.25);
      q.G = 2 * Math.PI * o.r * 0.62 * U * 1.0 * (q.fixed ? 0.45 : Math.min(1, 0.3 + q.age / half));
      q.op = q.fixed ? 0.9 : Math.max(0, Math.min(1, q.age * 4, (o.x1 - q.x) / 90));
      if (q.x > o.x1 + 20) { if (q.el) q.el.remove(); this.v.splice(i, 1); continue; }
      if (this.quiet) continue;
      if (!q.el) {
        q.el = document.createElementNS(NS, 'use');
        q.el.setAttribute('href', '#kv' + (q.top ? 'T' : 'B') + '-' + o.id);
        this.g.appendChild(q.el);
      }
      var sc = (o.R / 40) * q.sc;
      q.el.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ') rotate(' + q.rot.toFixed(1) + ') scale(' + sc.toFixed(3) + ')');
      q.el.setAttribute('opacity', q.op.toFixed(2));
    }
    // the outer streamlines follow the flow, refreshed every other frame
    this.tick = (this.tick || 0) + 1;
    if (!this.quiet && this.lines.length && this.tick % 2 === 0) for (var li = 0; li < this.lines.length; li++) this.trace(this.lines[li], U);
    // dye: two injectors just above and below the centreline
    this.injAcc = (this.injAcc || 0) + dt * (o.inj || 18);
    while (this.injAcc > 1) {
      this.injAcc -= 1;
      this.streaks[0].push({ x: o.cx - o.r * 3.2, y: o.cy - o.r * 0.32 + (Math.random() - 0.5) * 0.6, a: 0 });
      this.streaks[1].push({ x: o.cx - o.r * 3.2, y: o.cy + o.r * 0.32 + (Math.random() - 0.5) * 0.6, a: 0 });
    }
    this.thread(dt, U);
    var bucket = [['', '', ''], ['', '', '']], keep = [], r = 2.7, life = 7.5;
    for (var j = 0; j < this.dye.length; j++) {
      var p = this.dye[j], vv = this.vel(p.x, p.y, U);
      p.x += vv[0] * dt; p.y += vv[1] * dt; p.a += dt;
      var dx = p.x - o.cx, dy = p.y - o.cy;
      if (dx * dx + dy * dy < o.r * o.r) { var dd = Math.sqrt(dx * dx + dy * dy) || 1; p.x = o.cx + dx / dd * o.r * 1.02; p.y = o.cy + dy / dd * o.r * 1.02; }
      if (p.x > o.W + 5 || p.x < -5 || p.y < -5 || p.y > o.H + 5 || p.a > life) continue;
      keep.push(p);
      if (this.quiet) continue;
      var k = p.a < life * 0.45 ? 0 : p.a < life * 0.75 ? 1 : 2;
      bucket[p.c][k] += 'M' + (p.x - r).toFixed(1) + ' ' + p.y.toFixed(1) + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0';
    }
    this.dye = keep;
    if (this.quiet) return;
    for (var c2 = 0; c2 < 2; c2++) for (var a2 = 0; a2 < 3; a2++) this.dp[c2 * 3 + a2].setAttribute('d', bucket[c2][a2] || 'M0 0');
    // the incoming streamlines and shear layers keep time with the flow
    var dur = (28 / (U * 0.7)).toFixed(2) + 's';
    if (dur !== this.dur) {
      this.dur = dur;
      [].forEach.call(this.svg.querySelectorAll('.dl-c-stream'), function (sl) { sl.style.animationDuration = dur; });
      var sh = this.svg.querySelector('.dl-shear');
      if (sh) { sh.style.animationDuration = steady ? '3s' : half.toFixed(2) + 's'; sh.classList.toggle('dl-kv-calm', steady); }
    }
  };

  // trace an outer streamline through the flow as it is right now; the vortices only half count, so the line ripples and never knots
  Sim.prototype.trace = function (L, U) {
    var o = this.o, h = 9, x = L.x0, y = L.y0, pts = [[x, y]], self = this;
    var dir = function (px, py) {
      var w = self.vel(px, py, U);
      var u = w[0] * 0.5 + U * 0.5, v = w[1] * 0.5, n = Math.sqrt(u * u + v * v) || 1;
      if (u < 0.35 * n) { u = 0.35 * n; }                      // keep heading downstream
      n = Math.sqrt(u * u + v * v) || 1; return [u / n, v / n];
    };
    for (var i = 0; i < 420 && x < o.W - 12; i++) {
      var d1 = dir(x, y), d2 = dir(x + d1[0] * h / 2, y + d1[1] * h / 2);
      x += d2[0] * h; y += d2[1] * h;
      y = Math.max(8, Math.min(o.H - 8, y));
      pts.push([x, y]);
    }
    var mid = function (a, b) { return ((a[0] + b[0]) / 2).toFixed(1) + ' ' + ((a[1] + b[1]) / 2).toFixed(1); };
    var path = function (off, js) {
      var q = pts.map(function (p, k) { return [p[0], p[1] + (js ? L.jit[k % L.jit.length] * js : 0) + off]; });
      var d = 'M' + q[0][0].toFixed(1) + ' ' + q[0][1].toFixed(1);
      for (var k = 1; k < q.length - 1; k++) d += 'Q' + q[k][0].toFixed(1) + ' ' + q[k][1].toFixed(1) + ' ' + mid(q[k], q[k + 1]);
      return d + 'L' + q[q.length - 1][0].toFixed(1) + ' ' + q[q.length - 1][1].toFixed(1);
    };
    L.dash.setAttribute('d', path(0, 0));
    if (L.pen) L.pen.setAttribute('d', path(-0.6, 0.5) + path(0.7, 0.6));   // two light pencil passes, as drawn
  };

  // move each ink thread with the water; where it stretches, put a point in the gap so it stays a thread
  Sim.prototype.thread = function (dt, U) {
    var o = this.o, span = Math.max(1, o.W / (o.W0 || o.W)), life = 7.5 * span, gap = o.r * 0.34, brk = o.r * 1.4, cap = Math.round(900 * span), r2 = o.r * o.r;
    for (var c = 0; c < 2; c++) {
      var pts = this.streaks[c], keep = [];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], vv = this.vel(p.x, p.y, U);
        p.x += vv[0] * dt; p.y += vv[1] * dt; p.a += dt;
        var dx = p.x - o.cx, dy = p.y - o.cy;
        if (dx * dx + dy * dy < r2) { var dd = Math.sqrt(dx * dx + dy * dy) || 1; p.x = o.cx + dx / dd * o.r * 1.02; p.y = o.cy + dy / dd * o.r * 1.02; }
        if (p.x > o.W + 5 || p.x < -5 || p.y < -5 || p.y > o.H + 5 || p.a > life) { p.dead = true; }
        if (!p.dead) keep.push(p); else if (keep.length && !keep[keep.length - 1].cut) keep[keep.length - 1].cut = true;
      }
      if (keep.length < cap) {
        for (var j = keep.length - 2; j >= 0; j--) {
          var A = keep[j], B = keep[j + 1]; if (A.cut || A.a > life * 0.85) continue;
          var ex = B.x - A.x, ey = B.y - A.y, d = ex * ex + ey * ey;
          if (d > gap * gap && d < brk * brk * 4) keep.splice(j + 1, 0, { x: A.x + ex / 2, y: A.y + ey / 2, a: (A.a + B.a) / 2 });
        }
      }
      this.streaks[c] = keep;
    }
    if (this.quiet) return;
    // smooth the thread through the midpoints; each piece takes the fade of its age
    for (var c2 = 0; c2 < 2; c2++) {
      var q = this.streaks[c2], band = ['', '', ''];
      for (var k = 1; k < q.length - 1; k++) {
        var P0 = q[k - 1], P1 = q[k], P2 = q[k + 1];
        if (P0.cut || P1.cut) continue;
        var ax = P1.x - P0.x, ay = P1.y - P0.y, bx = P2.x - P1.x, by = P2.y - P1.y;
        if (ax * ax + ay * ay > brk * brk || bx * bx + by * by > brk * brk) continue;
        var b = P1.a < life * 0.45 ? 0 : P1.a < life * 0.75 ? 1 : 2;
        band[b] += 'M' + ((P0.x + P1.x) / 2).toFixed(1) + ' ' + ((P0.y + P1.y) / 2).toFixed(1) +
          'Q' + P1.x.toFixed(1) + ' ' + P1.y.toFixed(1) + ' ' + ((P1.x + P2.x) / 2).toFixed(1) + ' ' + ((P1.y + P2.y) / 2).toFixed(1);
      }
      for (var b2 = 0; b2 < 3; b2++) this.sp[c2 * 3 + b2].setAttribute('d', band[b2] || 'M0 0');
    }
  };

  // the street is already there when it scrolls into view: a few seconds are run ahead, off screen
  Sim.prototype.warm = function () {
    this.quiet = true;
    this.fit();
    var n = Math.round(420 * Math.max(1, this.o.W / (this.o.W0 || this.o.W)));
    for (var i = 0; i < n; i++) this.step(1 / 60);
    this.quiet = false; this.warmed = true;
  };
  var sims = [].map.call(fig.querySelectorAll('svg[data-kv]'), function (s) { return new Sim(s); });
  window.addEventListener('resize', function () { sims.forEach(function (s) { s.fit(); }); });
  fig.classList.add('dl-kv-on');
  function label() {
    if (!read) return;
    var U = 56 + Re * 0.6, St = 0.198 * (1 - 19.7 / Re), half = Re < 47 ? 0 : 62 / (St * U) / 2;
    read.textContent = Re < 47 ? 'Re ≈ ' + Re + ': too slow to shed. Two eddies sit still behind the cylinder.'
      : Re < 60 ? 'Re ≈ ' + Re + ': just past Re 47, the wake starts to wobble and shed.'
      : 'Re ≈ ' + Re + ': a vortex peels off about every ' + half.toFixed(1) + ' s, top and bottom in turn.';
    if (slider) slider.setAttribute('aria-valuetext', read.textContent);
  }
  if (slider) slider.addEventListener('input', function () { Re = +slider.value; label(); });
  label();

  var visible = false, lastT = 0;
  function frame(now) {
    if (!visible) { lastT = 0; return; }
    var dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 0.016; lastT = now;
    sims.forEach(function (s) { if (s.svg.getBoundingClientRect().width > 0) { if (!s.warmed) s.warm(); s.step(dt); } });
    requestAnimationFrame(frame);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { var was = visible; visible = es[0].isIntersecting; if (visible && !was) requestAnimationFrame(frame); }).observe(fig);
  } else { visible = true; requestAnimationFrame(frame); }
})();
