/* Page behaviour: theme, navigation, reveals, lightbox, small helpers.
   Everything here is progressive: the page reads fine with scripts off. */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ------------------------------ theme ------------------------------ */
  var themeBtn = $('#theme-btn');
  /* the page opens light for everyone; dark is a choice made with the switch */
  var isDark = function () { return doc.dataset.mode === 'night'; };
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = isDark() ? 'day' : 'night';
      var swap = function () {
        doc.dataset.mode = next;
        try { localStorage.setItem('mode', next); } catch (e) { /* private mode: the choice lasts for this visit */ }
        window.dispatchEvent(new Event('themechange'));
      };
      /* a front of the new colour spreads out of the button, with a warm rim (css/motion.css);
         the page changes underneath it while covered, then the wash fades away. Only a
         transform and an opacity move, so it stays smooth on a busy page. */
      if (themeBtn.dataset.busy) return;
      if (reduce || typeof themeBtn.animate !== 'function') { swap(); return; }
      themeBtn.dataset.busy = '1';
      var r = themeBtn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) * 1.1;
      var wash = document.createElement('div');
      wash.className = 'theme-wash'; wash.dataset.to = next; wash.setAttribute('aria-hidden', 'true');
      wash.style.cssText = 'left:' + (x - R).toFixed(1) + 'px;top:' + (y - R).toFixed(1) + 'px;width:' + (2 * R).toFixed(1) + 'px;height:' + (2 * R).toFixed(1) + 'px';
      document.body.appendChild(wash);
      var swapped = false, ended = false;
      var done = function () { if (ended) return; ended = true; if (wash.parentNode) wash.parentNode.removeChild(wash); delete themeBtn.dataset.busy; };
      wash.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 560, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }).onfinish = function () {
        if (swapped) return;
        swapped = true; swap();
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            wash.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, easing: 'ease-out', fill: 'forwards' }).onfinish = done;
          });
        });
      };
      /* if the animation never finishes (a hidden tab, say), the switch still happens */
      setTimeout(function () { if (!swapped) { swapped = true; swap(); } done(); }, 2600);
    });
  }

  /* ---------------------------- navigation --------------------------- */
  var bar = $('#bar');
  var marker = $('.bar-marker');
  var links = $$('.bar-nav a');
  var sections = $$('[data-nav]');
  var halls = $$('.hall');
  var progress = $('#progress');
  var current = null;

  function setCurrent(id) {
    if (id === current) return;
    current = id;
    var hit = null;
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id && a.offsetParent !== null;
      if (on) { a.setAttribute('aria-current', 'true'); hit = a; } else a.removeAttribute('aria-current');
    });
    if (!marker) return;
    if (hit) {
      marker.style.width = hit.offsetWidth + 'px';
      marker.style.transform = 'translateX(' + hit.offsetLeft + 'px)';
      marker.style.opacity = '1';
    } else marker.style.opacity = '0';
  }

  /* a floating button that always leads to the next section, so the end is a few clicks away */
  var nextBtn = $('#next-btn'), nextName = $('#next-name');
  var NEXT = [['research', 'Research statement'], ['studies', 'Current studies'], ['publications', 'Manuscripts'], ['education', 'Education'], ['experience', 'Experience'], ['projects', 'Undergraduate projects'], ['skills', 'Skills'], ['volunteering', 'Volunteering'], ['writing', 'Writing'], ['contact', 'Contact']];
  function nextUp() {
    if (!nextBtn) return;
    var hit = null;
    for (var i = 0; i < NEXT.length; i++) {
      var el = document.getElementById(NEXT[i][0]);
      if (el && el.getBoundingClientRect().top > Math.max(150, window.innerHeight * 0.45)) { hit = NEXT[i]; break; }
    }
    if (!hit || window.scrollY < window.innerHeight * 0.7) { nextBtn.hidden = true; return; }
    nextBtn.hidden = false;
    if (nextBtn.getAttribute('href') !== '#' + hit[0]) { nextBtn.setAttribute('href', '#' + hit[0]); nextName.textContent = hit[1]; nextBtn.setAttribute('aria-label', 'Next section: ' + hit[1]); }
  }

  var themed = $$('section[id]').filter(function (el) { return !el.closest('.sheet-src') && el.id !== 'top'; });
  var WHERE = { research: 'Research', studies: 'Current studies', publications: 'Manuscripts', education: 'Education', experience: 'Experience', projects: 'Projects', skills: 'Skills', writing: 'Writing', contact: 'Contact' };
  var where = $('#bar-where'), curSec = undefined, barY = window.scrollY, awaySince = 0;
  var mailBtn = $('#mail-btn'), mailPop = $('#mail-pop'), menu = $('#menu');
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY, vh = window.innerHeight;
      var max = Math.max(1, doc.scrollHeight - vh);
      if (progress) progress.style.transform = 'scaleX(' + clamp(y / max, 0, 1) + ')';
      var probe = vh * 0.32, id = 'top';
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= probe) id = sections[i].dataset.nav;
      }
      if (y >= max - 4) id = 'contact';
      setCurrent(id);
      /* the section in view sets the accent of the top bar */
      var cur = null;
      for (var s2 = 0; s2 < themed.length; s2++) if (themed[s2].getBoundingClientRect().top <= probe) cur = themed[s2];
      if (cur !== curSec) {
        curSec = cur;
        var acc = cur ? getComputedStyle(cur).getPropertyValue('--sec-accent').trim() : '';
        if (acc) doc.style.setProperty('--cur-accent', acc); else doc.style.removeProperty('--cur-accent');
        if (where) {
          where.textContent = cur ? (WHERE[cur.id] || '') : '';
          where.classList.remove('is-swap'); void where.offsetWidth; where.classList.add('is-swap');
        }
      }
      /* the bar slides away while reading down and comes back, with the email, on the way up */
      var dy = y - barY; barY = y;
      if (bar) {
        var keep = y < 160 || !menu || !menu.hidden || (mailPop && !mailPop.hidden) || (bar.contains(document.activeElement) && document.activeElement.matches(':focus-visible'));
        if (keep || dy < -6) {
          if (bar.classList.contains('bar--away')) {
            bar.classList.remove('bar--away');
            if (mailBtn && performance.now() - awaySince > 1200) { mailBtn.classList.remove('is-glint'); void mailBtn.offsetWidth; mailBtn.classList.add('is-glint'); }
          }
        } else if (dy > 6 && !bar.classList.contains('bar--away')) { bar.classList.add('bar--away'); awaySince = performance.now(); }
      }
      var over = false;
      for (var j = 0; j < halls.length; j++) {
        var r = halls[j].getBoundingClientRect();
        if (r.top <= 30 && r.bottom > 30) over = true;
      }
      if (bar) bar.classList.toggle('bar--hall', over);
      words(); nextUp();
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { current = null; onScroll(); });

  /* a circle in viewport coordinates, and the radius that reaches the farthest corner from a point */
  function circleAt(r, x, y) { return 'circle(' + Math.max(0, r).toFixed(1) + 'px at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px)'; }
  function reachFrom(x, y) { return Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 4; }

  /* the menu opens as a circle spreading out of its button, and closes back into it */
  var menuBtn = $('#menu-btn'), menuOpen = false, menuWipe = null;
  var wipes = !reduce && !!menu && typeof menu.animate === 'function';
  function setMenu(open) {
    if (!menu || open === menuOpen) return;
    menuOpen = open;
    if (menuWipe) menuWipe.reverse();   /* pressed again mid-way: run back from where it is */
    else if (wipes) {
      if (open) menu.hidden = false;
      var b = menuBtn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, R = reachFrom(x, y);
      var a = menuWipe = menu.animate(open ? [{ clipPath: circleAt(0, x, y) }, { clipPath: circleAt(R, x, y) }] : [{ clipPath: circleAt(R, x, y) }, { clipPath: circleAt(0, x, y) }],
        { duration: open ? 600 : 440, easing: open ? 'cubic-bezier(.55,.05,.2,1)' : 'cubic-bezier(.5,0,.3,1)', fill: 'both' });
      a.onfinish = function () { if (menuWipe !== a) return; menuWipe = null; if (!menuOpen) menu.hidden = true; a.cancel(); };
    } else menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
    document.body.classList.toggle('menu-open', open);
    if (bar) bar.classList.toggle('bar--menu', open);
    if (open) bar.classList.add('bar--hall'); else onScroll();
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', function () { setMenu(!menuOpen); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) setMenu(false); });
  }

  /* ------------------------ the email button in the bar ------------------------ */
  if (mailBtn && mailPop) {
    var setPop = function (open) {
      mailPop.hidden = !open;
      /* it opens as a circle from the button (css/motion.css): tell it where the button is */
      if (open) {
        var b = mailBtn.getBoundingClientRect(), p = mailPop.getBoundingClientRect();
        mailPop.style.setProperty('--ox', (b.left + b.width / 2 - p.left).toFixed(1) + 'px');
        mailPop.style.setProperty('--oy', (b.top + b.height / 2 - p.top).toFixed(1) + 'px');
      }
      mailBtn.setAttribute('aria-expanded', String(open));
    };
    mailBtn.setAttribute('aria-haspopup', 'dialog'); mailBtn.setAttribute('aria-expanded', 'false'); mailBtn.setAttribute('aria-controls', 'mail-pop');
    mailBtn.addEventListener('click', function (e) { e.preventDefault(); setPop(mailPop.hidden); });
    document.addEventListener('click', function (e) { if (!mailPop.hidden && !e.target.closest('.bar-mail-wrap')) setPop(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mailPop.hidden) { setPop(false); mailBtn.focus(); } });
    $$('a', mailPop).forEach(function (a) { a.addEventListener('click', function () { setPop(false); }); });
    var mc = $('#mail-copy');
    if (mc) mc.addEventListener('click', function () {
      var addr = 'talhakhalidraja692@gmail.com', done = function () { mc.textContent = 'Copied'; setTimeout(function () { mc.textContent = 'Copy address'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(addr).then(done, function () { mc.textContent = 'Select and copy'; });
      else mc.textContent = 'Select and copy';
    });
  }

  /* ---------------- the statement lights up as it is read ------------- */
  var stmt = $('[data-words]'), wordEls = [];
  if (stmt && !reduce) {
    var parts = stmt.textContent.trim().split(/\s+/);
    stmt.setAttribute('aria-label', stmt.textContent.trim());
    stmt.textContent = '';
    parts.forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'w'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      stmt.appendChild(s);
      if (i < parts.length - 1) stmt.appendChild(document.createTextNode(' '));
      wordEls.push(s);
    });
  }
  function words() {
    if (!wordEls.length) return;
    var r = stmt.getBoundingClientRect(), vh = window.innerHeight;
    var p = clamp((vh * 0.96 - r.top) / (vh * 0.34), 0, 1);
    var n = wordEls.length;
    wordEls.forEach(function (el, i) {
      el.style.opacity = String(0.34 + 0.66 * clamp(p * (n + 2) - i, 0, 1));
    });
  }

  /* --------------------- headings rise, numbers count ---------------- */
  if ('IntersectionObserver' in window) {
    var rise = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rise.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rise]').forEach(function (el) { rise.observe(el); });

    if (!reduce) {
      var count = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          count.unobserve(e.target);
          var el = e.target, to = parseFloat(el.dataset.count), t0 = performance.now(), dur = 1100;
          var step = function (now) {
            var k = clamp((now - t0) / dur, 0, 1), v = 1 - Math.pow(1 - k, 3);
            el.textContent = String(Math.round(to * v));
            if (k < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.6 });
      $$('[data-count]').forEach(function (el) { count.observe(el); });
    }
  } else {
    $$('[data-rise]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------ lightbox --------------------------- */
  /* A picture grows out of its thumbnail into the viewer and shrinks back into it when closed.
     The arrows, the arrow keys and a sideways swipe step through the pictures beside it;
     pulling it down closes it. */
  var lb = $('#lightbox'), zooms = $$('[data-zoom]'), set = zooms, at = 0, lbBusy = false;
  var lbImg = $('#lb-img'), lbCap = $('#lb-cap'), lbFig = lb ? $('figure', lb) : null;
  var lbEase = 'cubic-bezier(.2,.85,.15,1)';
  var lbAnim = !!(lb && typeof lb.animate === 'function') && !reduce;
  /* step only through the pictures beside the one opened: those in the open sheet, or those on the page */
  function setFor(a) {
    var box = a.closest('dialog') || document.getElementById('main') || document.body;
    return zooms.filter(function (z) { return box.contains(z) && (box.tagName === 'DIALOG' || !z.closest('.sheet-src')); });
  }
  function capFor(a) {
    var img = $('img', a), fig = a.closest('figure');
    return a.dataset.caption || (fig && $('figcaption', fig) ? $('figcaption', fig).textContent.trim() : '') || (img ? img.alt : '');
  }
  function ready() {
    var done = lbImg.decode ? lbImg.decode().catch(function () {}) : Promise.resolve();
    return Promise.race([done, new Promise(function (r) { setTimeout(r, 450); })]);
  }
  function fill(i) {
    at = (i + set.length) % set.length;
    var a = set[at], img = $('img', a);
    lbImg.src = a.getAttribute('href');
    lbImg.alt = img ? img.alt : capFor(a);
    lbCap.textContent = capFor(a);
    return ready();
  }
  function thumb() { var a = set[at]; return a ? ($('img', a) || a) : null; }
  function onScreen(el) {
    if (!el || !el.getClientRects().length) return false;
    var r = el.getBoundingClientRect();
    return r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  }
  /* the transform and clip that make the viewer's picture sit exactly where its thumbnail is */
  function fromThumb(t) {
    if (!onScreen(t)) return null;
    var F = lbImg.getBoundingClientRect(), T = t.getBoundingClientRect();
    if (!F.width || !F.height) return null;
    var cs = getComputedStyle(t), pos = (cs.objectPosition || '50% 50%').split(' ');
    var pct = function (v) { return /%$/.test(v || '') ? parseFloat(v) / 100 : 0.5; };
    var px = pct(pos[0]), py = pct(pos[1]);
    var s = cs.objectFit === 'contain' ? Math.min(T.width / F.width, T.height / F.height) : Math.max(T.width / F.width, T.height / F.height);
    var ox = F.width * s - T.width, oy = F.height * s - T.height;
    var x = T.left - ox * px - F.left, y = T.top - oy * py - F.top;
    var holder = t.closest('a') || t, r = (parseFloat(getComputedStyle(holder).borderTopLeftRadius) || 8) / s;
    var m = function (v) { return Math.max(0, v / s).toFixed(1) + 'px'; };
    return {
      transform: 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + s.toFixed(4) + ')',
      clipPath: 'inset(' + m(oy * py) + ' ' + m(ox * (1 - px)) + ' ' + m(oy * (1 - py)) + ' ' + m(ox * px) + ' round ' + r.toFixed(1) + 'px)'
    };
  }
  /* the circle the viewer opens from: just big enough to hold the thumbnail */
  function spot(t) {
    var T = t.getBoundingClientRect(), x = T.left + T.width / 2, y = T.top + T.height / 2;
    return { x: x, y: y, r: Math.hypot(T.width, T.height) / 2 + 2, R: reachFrom(x, y) };
  }
  var lbChrome = function () { return [lbCap].concat($$('.icon-btn', lb).filter(function (b) { return !b.hidden; })); };
  function cancelAll() { [lb, lbImg, lbFig].concat(lbChrome()).forEach(function (el) { if (el.getAnimations) el.getAnimations().forEach(function (k) { k.cancel(); }); }); }
  function openAt(a) {
    set = setFor(a);
    if (set.indexOf(a) < 0) set = [a];
    $('.lb-prev', lb).hidden = $('.lb-next', lb).hidden = set.length < 2;
    lbBusy = true;
    fill(set.indexOf(a)).then(function () {
      lbImg.style.transformOrigin = '0 0';
      lb.showModal();
      if (!lbAnim) { lbBusy = false; return; }
      var t = thumb(), from = fromThumb(t), done, c = from ? spot(t) : null;
      /* the dark spreads as a circle from the thumbnail while the picture flies out of it;
         both run on the same curve, so the picture is always inside the circle */
      if (c) lb.animate([{ clipPath: circleAt(c.r, c.x, c.y) }, { clipPath: circleAt(c.R, c.x, c.y) }], { duration: 560, easing: lbEase });
      else lb.animate([{ backgroundColor: 'rgba(21,18,17,0)' }, { backgroundColor: 'rgba(21,18,17,.94)' }], { duration: 420, easing: 'ease-out' });
      if (from) {
        t.style.visibility = 'hidden';
        done = lbImg.animate([{ transform: from.transform, clipPath: from.clipPath }, { transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 8px)' }], { duration: 560, easing: lbEase });
        done.onfinish = function () { t.style.visibility = ''; lbBusy = false; };
      } else {
        done = lbImg.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: lbEase });
        done.onfinish = function () { lbBusy = false; };
      }
      lbChrome().forEach(function (el) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 220, easing: 'ease-out', fill: 'backwards' }); });
    });
  }
  function closeLb(drag) {
    if (!lb.open) return;
    if (!lbAnim) { lb.close(); return; }
    if (lbBusy && !drag) { cancelAll(); }
    lbBusy = true;
    var t = thumb(), to = drag ? null : fromThumb(t), c = to ? spot(t) : null, last;
    var bg = getComputedStyle(lb).backgroundColor;
    if (c) lb.animate([{ clipPath: circleAt(c.R, c.x, c.y), backgroundColor: bg }, { backgroundColor: bg, offset: 0.65 }, { clipPath: circleAt(c.r, c.x, c.y), backgroundColor: 'rgba(21,18,17,0)' }],
      { duration: 420, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'forwards' });
    else lb.animate([{ backgroundColor: bg }, { backgroundColor: 'rgba(21,18,17,0)' }], { duration: 380, easing: 'ease-in', fill: 'forwards' });
    lbChrome().forEach(function (el) { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }); });
    if (to) {
      t.style.visibility = 'hidden';
      last = lbImg.animate([{ transform: 'none', clipPath: 'inset(0px 0px 0px 0px round 8px)' }, { transform: to.transform, clipPath: to.clipPath }], { duration: 420, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'forwards' });
    } else if (drag) {
      last = lbFig.animate([{ transform: lbFig.style.transform || 'none', opacity: 1 }, { transform: 'translateY(45vh) scale(.8)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
    } else {
      last = lbImg.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.92)' }], { duration: 240, easing: 'ease-in', fill: 'forwards' });
    }
    last.onfinish = function () {
      lb.close(); cancelAll();
      lbFig.style.transform = ''; lbFig.style.opacity = '';
      if (t) t.style.visibility = '';
      lbBusy = false;
    };
  }
  /* slide to the next or previous picture */
  function step(k, flung) {
    if (set.length < 2 || (lbBusy && !flung)) return;
    lbBusy = true;
    var go = function () {
      fill(at + k).then(function () {
        lbFig.style.transform = ''; lbFig.style.opacity = '';
        if (!lbAnim) { lbBusy = false; return; }
        lbFig.animate([{ transform: 'translateX(' + 70 * k + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: lbEase })
          .onfinish = function () { lbBusy = false; };
      });
    };
    if (!lbAnim) { go(); return; }
    var out = lbFig.animate([{ transform: lbFig.style.transform || 'none', opacity: lbFig.style.opacity || 1 }, { transform: 'translateX(' + -90 * k + 'px)', opacity: 0 }], { duration: flung ? 140 : 180, easing: 'ease-in', fill: 'forwards' });
    out.onfinish = function () { out.cancel(); lbFig.style.opacity = '0'; go(); };
  }
  if (lb && lb.showModal) {
    zooms.forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); if (!lb.open) openAt(a); });
    });
    $('.lb-close', lb).addEventListener('click', function () { closeLb(); });
    $('.lb-prev', lb).addEventListener('click', function () { step(-1); });
    $('.lb-next', lb).addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbFig) closeLb(); });
    lb.addEventListener('cancel', function (e) { e.preventDefault(); closeLb(); });
    lb.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    /* swipe sideways to step, pull down to close */
    var sw = null;
    lbImg.addEventListener('pointerdown', function (e) {
      if (lbBusy || (e.pointerType === 'mouse' && e.button !== 0)) return;
      sw = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), axis: '' };
      try { lbImg.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ }
    });
    lbImg.addEventListener('pointermove', function (e) {
      if (!sw || e.pointerId !== sw.id) return;
      var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (!sw.axis && Math.abs(dx) + Math.abs(dy) > 10) sw.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (sw.axis === 'x' && set.length > 1) { lbFig.style.transform = 'translateX(' + dx + 'px)'; lbFig.style.opacity = String(1 - Math.min(0.6, Math.abs(dx) / 700)); }
      if (sw.axis === 'y' && dy > 0) { lbFig.style.transform = 'translateY(' + dy + 'px) scale(' + (1 - Math.min(0.2, dy / 1800)) + ')'; lb.style.backgroundColor = 'rgba(21,18,17,' + (0.94 - Math.min(0.6, dy / 600)).toFixed(3) + ')'; }
      sw.dx = dx; sw.dy = dy;
    });
    var swEnd = function () {
      if (!sw) return;
      var d = sw; sw = null;
      var v = Math.abs(d.axis === 'x' ? d.dx || 0 : d.dy || 0) / Math.max(1, performance.now() - d.t);
      lb.style.backgroundColor = '';
      if (d.axis === 'x' && set.length > 1 && (Math.abs(d.dx) > 70 || (Math.abs(d.dx) > 24 && v > 0.5))) { step(d.dx < 0 ? 1 : -1, true); return; }
      if (d.axis === 'y' && (d.dy > 110 || (d.dy > 30 && v > 0.55))) { closeLb(true); return; }
      if (d.axis && lbAnim) {
        var tr = lbFig.style.transform;
        lbFig.style.transform = ''; lbFig.style.opacity = '';
        lbFig.animate([{ transform: tr }, { transform: 'none' }], { duration: 300, easing: lbEase });
      } else { lbFig.style.transform = ''; lbFig.style.opacity = ''; }
    };
    lbImg.addEventListener('pointerup', swEnd);
    lbImg.addEventListener('pointercancel', swEnd);
  }

  /* -------------------------- map and its list ----------------------- */
  var mapHint = $('.map-hint');
  if (mapHint && !fine) mapHint.textContent = 'Tap the map to zoom out and back. Tap a pin to see what is there.';
  var pins = $$('.map-pin'), rows = $$('.sites li');
  var mapSvg = $('#sitemap'), mapBox = $('#map-box'), tip = $('#map-tip');
  var setView = function () {}, showTip = function () {}, hideTip = function () {};
  if (mapSvg && mapBox && tip) {
    var REGION = ((window.innerWidth <= 700 && mapSvg.dataset.regionSm) || mapSvg.dataset.region).split(' ').map(Number), COUNTRY = [0, 0, 640, 480];
    var cur = REGION.slice(), view = 'region', anim = 0, invs = $$('.map-inv', mapSvg), radios = $$('input[name="map-view"]');
    var apply = function (vb) {
      mapSvg.setAttribute('viewBox', vb.map(function (n) { return n.toFixed(2); }).join(' '));
      var wpx = mapSvg.clientWidth || 640, inv = (vb[2] / wpx * clamp(wpx / 600, wpx < 520 ? 0.92 : 0.74, 1)).toFixed(4);
      invs.forEach(function (g) { g.setAttribute('transform', 'scale(' + inv + ')'); });
    };
    hideTip = function () { tip.hidden = true; };
    showTip = function (el, title, body) {
      var r = el.getBoundingClientRect(), b = mapBox.getBoundingClientRect();
      tip.innerHTML = '';
      var st = document.createElement('strong'); st.textContent = title; tip.appendChild(st);
      if (body) { var sp = document.createElement('span'); sp.textContent = body; tip.appendChild(sp); }
      tip.hidden = false;
      var x = clamp(r.left + r.width / 2 - b.left, 124, Math.max(124, b.width - 124));
      tip.style.left = x + 'px'; tip.style.top = Math.max(64, r.top - b.top) + 'px';
    };
    setView = function (v) {
      if (v === view) return;
      view = v; mapSvg.dataset.view = v; mapBox.dataset.view = v; hideTip();
      radios.forEach(function (r) { r.checked = r.value === v; });
      var from = cur.slice(), to = v === 'region' ? REGION : COUNTRY, t0 = performance.now(), dur = reduce ? 0 : 900;
      cancelAnimationFrame(anim);
      var step = function (now) {
        var k = dur ? clamp((now - t0) / dur, 0, 1) : 1, e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        /* zoom geometrically, so the motion reads as one steady pull */
        var w = from[2] * Math.pow(to[2] / from[2], e), fr = (w - from[2]) / ((to[2] - from[2]) || 1);
        cur = [from[0] + (to[0] - from[0]) * fr, from[1] + (to[1] - from[1]) * fr, w, from[3] + (to[3] - from[3]) * fr];
        apply(cur);
        if (k < 1) anim = requestAnimationFrame(step);
      };
      step(performance.now());
    };
    apply(REGION);
    window.addEventListener('resize', function () { apply(cur); });
    window.addEventListener('load', function () { apply(cur); });
    radios.forEach(function (r) { r.addEventListener('change', function () { if (r.checked) setView(r.value); }); });
    mapBox.addEventListener('click', function (e) {
      if (view === 'region' && e.target.closest('.map-pin')) return;
      setView(view === 'region' ? 'country' : 'region');
    });
    var area = $('#map-area');
    if (area) {
      var areaTip = function () { showTip(area, 'Field area', 'Islamabad, Rawalpindi, Chakwal and three well sites. Click to zoom in.'); };
      area.addEventListener('pointerenter', areaTip); area.addEventListener('focus', areaTip);
      area.addEventListener('pointerleave', hideTip); area.addEventListener('blur', hideTip);
      area.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setView('region'); } });
    }
  }
  var facts = function (id) {
    var li = rows.filter(function (r) { return r.dataset.site === id; })[0];
    if (!li) return ['', ''];
    var dim = $('.dim', li), main = li.lastElementChild.firstChild;
    return [main ? main.textContent.trim() : '', dim ? dim.textContent.trim() : ''];
  };
  function site(id, on) {
    pins.concat(rows).forEach(function (el) { if (el.dataset.site === id) el.classList.toggle('is-on', on); });
  }
  pins.forEach(function (el) {
    var id = el.dataset.site;
    var on = function () { site(id, true); var f = facts(id); showTip(el, f[0], f[1]); };
    var off = function () { site(id, false); hideTip(); };
    el.addEventListener('pointerenter', on); el.addEventListener('focus', on); el.addEventListener('click', on);
    el.addEventListener('pointerleave', off); el.addEventListener('blur', off);
  });
  rows.forEach(function (el) {
    var id = el.dataset.site;
    el.addEventListener('mouseenter', function () { site(id, true); });
    el.addEventListener('mouseleave', function () { site(id, false); });
    el.addEventListener('click', function () {
      setView('region');
      var pin = pins.filter(function (p) { return p.dataset.site === id; })[0];
      if (pin) setTimeout(function () { var f = facts(id); site(id, true); showTip(pin, f[0], f[1]); setTimeout(function () { site(id, false); }, 1800); }, reduce ? 0 : 950);
    });
  });

  /* ---------------------------- small figures ------------------------ */
  var rg = $('#review-grid');
  if (rg) { for (var i = 0; i < 132; i++) { rg.appendChild(document.createElement('i')); } }
  var runs = $('#runs');
  if (runs) {
    for (var b = 0; b < 4; b++) {
      var blk = document.createElement('div');
      for (var c = 0; c < 28; c++) { var cell = document.createElement('i'); cell.style.setProperty('--r', String(Math.floor(c / 4))); blk.appendChild(cell); }
      runs.appendChild(blk);
    }
  }
  $$('.ladder').forEach(function (l) { $$('span', l).forEach(function (s, k) { s.style.setProperty('--i', String(k)); }); });

  /* -------------------------- magnetic buttons ----------------------- */
  if (fine && !reduce) {
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transition = 'transform .12s linear';
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', function () {
        el.style.transition = 'transform .6s cubic-bezier(.2,1.6,.3,1)';
        el.style.transform = '';
      });
    });
  }

  /* ----------------------------- the ticker -------------------------- */
  var ticker = $('#ticker');
  if (ticker) {
    var fields = ['Two-phase heat transfer', 'Digital twins', 'Direct-to-chip cooling', 'Immersion cooling', 'CFD', 'Fluid-structure interaction', 'Microfluidic flow', 'Electronics cooling'];
    var html = '';
    for (var rep = 0; rep < 2; rep++) fields.forEach(function (f) { html += '<span>' + f + '</span>'; });
    ticker.innerHTML = html;
    if (!reduce) {
      var x = 0, lastY = window.scrollY, vel = 0, seen = false;
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(ticker);
      var tick = function () {
        var y = window.scrollY, dy = y - lastY; lastY = y;
        vel += (dy - vel) * 0.12;
        if (seen) {
          var half = ticker.scrollWidth / 2;
          x -= 0.6 + Math.abs(vel) * 0.5;
          if (x <= -half) x += half;
          ticker.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /* ------------------------------ contact ---------------------------- */
  var clock = $('#clock');
  if (clock) {
    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }); } catch (e) { fmt = null; }
    var setClock = function () { if (fmt) clock.textContent = fmt.format(new Date()); };
    setClock(); setInterval(setClock, 20000);
  }
  var note = $('#letter-note'), copyBtn = $('#copy-email');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var text = copyBtn.dataset.copy;
      var done = function () { note.textContent = 'Email address copied.'; };
      var fail = function () { note.textContent = text; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail); else fail();
    });
  }
  var letter = $('#letter');
  if (letter) {
    letter.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#l-name').value.trim(), org = $('#l-org').value.trim(), topic = $('#l-topic').value.trim();
      var body = 'Hello Talha,\n\nI am ' + (name || '…') + (org ? ' from ' + org : '') + ', and I would like to talk about ' + (topic || '…') + '.\n\n';
      var href = 'mailto:talhakhalidraja692@gmail.com?subject=' + encodeURIComponent(topic ? 'About ' + topic : 'Hello from your portfolio') + '&body=' + encodeURIComponent(body);
      note.textContent = 'Opening your email app. If nothing opens, copy the address instead.';
      window.location.href = href;
    });
  }

  /* ------------- footer name: letters widen toward the cursor --------- */
  var big = $('#bigname');
  if (big) {
    var letters = big.textContent.split('');
    big.textContent = '';
    var spans = letters.map(function (ch) {
      var s = document.createElement('span');
      s.textContent = ch === ' ' ? ' ' : ch;
      big.appendChild(s);
      return s;
    });
    if (fine && !reduce) {
      var w = spans.map(function () { return 100; }), mouse = { x: -9999, y: -9999 }, vis = false, running = false;
      new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis && !running) { running = true; requestAnimationFrame(loop); } }).observe(big);
      window.addEventListener('mousemove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
      var loop = function () {
        if (!vis) { running = false; return; }
        var reach = window.innerWidth * 0.24;
        spans.forEach(function (el, i) {
          var r = el.getBoundingClientRect();
          var dd = Math.hypot(mouse.x - (r.left + r.width / 2), mouse.y - (r.top + r.height / 2));
          var t = clamp(1 - dd / reach, 0, 1); t = t * t * (3 - 2 * t);
          var want = 100 - 34 * t;
          w[i] += (want - w[i]) * 0.14;
          el.style.fontVariationSettings = "'wdth' " + w[i].toFixed(1) + ", 'wght' " + (700 + 150 * t).toFixed(0);
          el.style.color = t > 0.02 ? 'color-mix(in srgb, var(--hall-accent) ' + Math.round(t * 100) + '%, var(--hall-surface-2))' : '';
        });
        requestAnimationFrame(loop);
      };
    }
  }

  onScroll();
  window.addEventListener('load', function () { current = null; onScroll(); });
})();
