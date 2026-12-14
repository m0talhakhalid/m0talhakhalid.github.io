/* Doodle version: draws each sketch in, pen-stroke by pen-stroke, when it scrolls into view,
   runs the single-phase / two-phase switches on the cooling sketches, and pauses the moving
   bits (bubbles, coolant, fans, vortices) while they are off screen.
   With reduced motion every doodle is simply shown, standing still. */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canWatch = 'IntersectionObserver' in window;
  var smil = [].slice.call(document.querySelectorAll('svg.dl-smil')).filter(function (s) {
    return typeof s.pauseAnimations === 'function';
  });

  // single-phase / two-phase switches
  [].forEach.call(document.querySelectorAll('.dl-ex'), function (fig) {
    var btns = fig.querySelectorAll('.dl-switch button');
    [].forEach.call(btns, function (btn) {
      btn.addEventListener('click', function () {
        var v = btn.getAttribute('data-set');
        if (fig.getAttribute('data-phase') === v) return;
        fig.setAttribute('data-phase', v);
        [].forEach.call(btns, function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
        var art = fig.querySelector('.dl-v[data-v="' + v + '"] svg');
        if (art && root.classList.contains('dl-anim')) {
          art.classList.remove('is-drawn');
          void art.getBoundingClientRect();
          art.classList.add('is-drawn');
        }
      });
    });
  });

  // the doodled clock shows the real time in Islamabad (UTC+5)
  var hh = document.querySelectorAll('.dl-hand-h'), mm = document.querySelectorAll('.dl-hand-m');
  function tick() {
    var d = new Date(Date.now() + 5 * 3600e3), m = d.getUTCMinutes(), hr = (d.getUTCHours() % 12) + m / 60;
    [].forEach.call(hh, function (el) { el.style.transform = 'rotate(' + hr * 30 + 'deg)'; });
    [].forEach.call(mm, function (el) { el.style.transform = 'rotate(' + m * 6 + 'deg)'; });
  }
  if (hh.length) { tick(); setInterval(tick, 20000); }

  // skills: flip a card to see where each skill shows up
  var cards = [].slice.call(document.querySelectorAll('.dl-sk'));
  cards.forEach(function (card) {
    var open = card.querySelector('.dl-sk-btn'), close = card.querySelector('.dl-sk-close');
    if (!open || !close) return;
    card._set = function (on, focus) {
      card.classList.toggle('is-flipped', on);
      open.setAttribute('aria-expanded', String(on));
      if (focus) setTimeout(function () { (on ? close : open).focus({ preventScroll: true }); }, reduce ? 20 : 480);
    };
    open.addEventListener('click', function () {
      cards.forEach(function (c) { if (c !== card && c._set && c.classList.contains('is-flipped')) c._set(false); });
      card._set(true, true);
    });
    close.addEventListener('click', function () { card._set(false, true); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    cards.forEach(function (c) { if (c._set && c.classList.contains('is-flipped')) c._set(false, c.contains(document.activeElement)); });
  });

  // the postcard: posted straight to my inbox (no email app needed); the reply address is optional
  var letter = document.getElementById('letter');
  function fly() {
    if (!letter || !root.classList.contains('dl-anim')) return;
    var env = letter.querySelector('.dl-mb-env'), box = document.querySelector('.dl-pillar-wrap'), slot = box && box.querySelector('.dl-pb-slot');
    var btn = letter.querySelector('button[type="submit"]');
    if (env && btn) {
      var f = letter.getBoundingClientRect(), s0 = btn.getBoundingClientRect();
      var s1 = slot && slot.getBoundingClientRect().width ? slot.getBoundingClientRect() : { left: f.right - 60, top: f.top - 40, width: 40, height: 10 };
      env.style.setProperty('--x0', (s0.left + s0.width / 2 - f.left) + 'px'); env.style.setProperty('--y0', (s0.top - f.top) + 'px');
      env.style.setProperty('--x1', (s1.left + s1.width / 2 - f.left) + 'px'); env.style.setProperty('--y1', (s1.top + s1.height / 2 - f.top) + 'px');
    }
    [letter, box].forEach(function (el) { if (!el) return; el.classList.remove('dl-sent'); void el.offsetWidth; el.classList.add('dl-sent'); });
    setTimeout(function () { [letter, box].forEach(function (el) { if (el) el.classList.remove('dl-sent'); }); }, 2400);
  }
  if (letter) {
    var endpoint = (letter.getAttribute('data-endpoint') || '').trim();
    var sendBtn = letter.querySelector('button[type="submit"]'), note = document.getElementById('letter-note');
    var val = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
    document.addEventListener('submit', function (e) {
      if (e.target !== letter) return;
      e.preventDefault(); e.stopPropagation();
      var d = { name: val('l-name'), org: val('l-org'), topic: val('l-topic'), email: val('l-email'), message: val('l-msg'),
        website: (letter.querySelector('.dl-hp') || {}).value || '', page: location.href };
      if (!d.message && !d.topic) { note.textContent = 'Write a few words first.'; document.getElementById('l-msg').focus(); return; }
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { note.textContent = 'That reply address does not look right. You can also leave it empty.'; document.getElementById('l-email').focus(); return; }
      if (d.website) { note.textContent = 'Sent. Thank you!'; letter.reset(); return; }   // bots fill the hidden field; drop quietly
      if (!endpoint) {
        var body = 'Hello Talha,\n\n' + (d.message ? d.message + '\n\n' : '') + (d.name ? d.name + '\n' : '') + (d.email ? d.email + '\n' : '');
        note.textContent = 'Opening your email app. If nothing opens, copy the address instead.';
        fly();
        var go = 'mailto:talhakhalidraja692@gmail.com?subject=' + encodeURIComponent('Hello from your portfolio') + '&body=' + encodeURIComponent(body);
        setTimeout(function () { window.location.href = go; }, root.classList.contains('dl-anim') ? 1300 : 0);
        return;
      }
      if (letter.getAttribute('data-busy')) return;
      // give up after 20 s so a slow or blocked connection never leaves the card stuck on 'Sending…'
      var ctl = window.AbortController ? new AbortController() : null, timer = ctl ? setTimeout(function () { ctl.abort(); }, 20000) : 0;
      letter.setAttribute('data-busy', '1'); sendBtn.disabled = true; note.textContent = 'Sending…';
      var subject = 'Postcard from ' + (d.name || 'a visitor') + (d.org ? ', ' + d.org : '') + (d.topic ? ' (' + d.topic + ')' : '');
      var req;
      if (/formsubmit\.co/.test(endpoint)) {
        var payload = { name: d.name || '(no name)', from: d.org || '-', topic: d.topic || '-', message: d.message || '-', page: d.page,
          _subject: subject, _template: 'table', _captcha: 'false' };
        if (d.email) { payload.email = d.email; payload._replyto = d.email; }
        req = fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined });
      } else {
        req = fetch(endpoint, { method: 'POST', body: JSON.stringify(d), signal: ctl ? ctl.signal : undefined });   // Google Apps Script (Code.gs)
      }
      req.then(function (r) {
          // only a JSON answer that says success counts; an HTML page (a block or challenge page) is a failure
          return r.text().then(function (t) {
            try { return JSON.parse(t); } catch (e) { throw new Error('the postbox answered with HTTP ' + r.status + ', not a confirmation'); }
          });
        })
        .then(function (res) {
          var ok = res && (res.ok === true || res.success === true || res.success === 'true');
          if (!ok) throw new Error((res && res.message) || 'not sent');
          note.textContent = 'Sent! Thank you' + (d.email ? ', I will write back soon.' : '.');
          letter.reset(); fly();
        })
        .catch(function (err) {
          // nothing is lost: the same postcard can go from the visitor's own email app
          var body = 'Hello Talha,\n\n' + (d.topic ? 'About: ' + d.topic + '\n\n' : '') + (d.message ? d.message + '\n\n' : '') + (d.name ? d.name + (d.org ? ', ' + d.org : '') + '\n' : '');
          var a = document.createElement('a');
          a.href = 'mailto:talhakhalidraja692@gmail.com?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
          a.textContent = 'send it from your email app';
          var why = (err && err.message) || '';
          if (err && err.name === 'AbortError') why = 'the postbox took too long to answer';
          else if (/failed to fetch|networkerror|load failed/i.test(why)) why = 'the postbox could not be reached; an ad blocker or the network may have stopped it';
          if (window.console) console.warn('Postcard not sent:', err);
          var setup = /activat/i.test(why);
          var preview = /claude|anthropic/i.test(location.hostname);
          var local = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
          note.textContent = setup ? 'The postbox is not switched on yet. For now you can '
            : preview ? 'This preview cannot post cards (the live site can). For now you can '
            : local ? 'Cards can only be posted from the live site, not a local copy. For now you can '
            : 'It could not be sent from here (' + why + '). You can ';
          note.appendChild(a); note.appendChild(document.createTextNode(' instead; your words are already in it.'));
        })
        .then(function () { clearTimeout(timer); letter.removeAttribute('data-busy'); sendBtn.disabled = false; });
    }, true);
  }

  // doodled notes on the boiling chart; figures.js redraws the chart on resize, so they are put back each time
  var bsvg = document.getElementById('boil-svg'), bstore = document.querySelector('.dl-bn-store');
  if (bsvg && bstore) {
    var placeNotes = function () {
      if (bsvg.querySelector('.dl-chart-notes')) return;
      var narrowChart = (bsvg.getAttribute('viewBox') || '').indexOf('0 0 380') === 0;
      if (narrowChart) return;  // on a phone the reading under the chart says the same, larger
      var src = bstore.querySelector('[data-n="w"]');
      if (src) bsvg.insertBefore(src.cloneNode(true), bsvg.querySelector('#boil-guide'));
    };
    placeNotes();
    if ('MutationObserver' in window) new MutationObserver(placeNotes).observe(bsvg, { childList: true });
  }

  // city notes: a pin or a place in the list opens a small card of tidbits
  var quoteList = function (qs, cls) {
    var box = document.createElement('div'); box.className = cls;
    (qs || []).forEach(function (q) {
      var t = typeof q === 'string' ? [q, ''] : q;
      var p = document.createElement('p'); p.textContent = t[0];
      if (t[1]) { var by = document.createElement('cite'); by.textContent = t[1]; p.appendChild(by); }
      box.appendChild(p);
    });
    return box;
  };
  var flowerData = null;
  try { flowerData = JSON.parse((document.getElementById('dl-flowers') || {}).textContent || 'null'); } catch (e) { flowerData = null; }
  var cityBox = document.getElementById('dl-city'), mapBox = document.getElementById('map-box'), cityData = null;
  try { cityData = JSON.parse((document.getElementById('dl-cities') || {}).textContent || 'null'); } catch (e) { cityData = null; }
  if (cityBox && mapBox && cityData) {
    var lastFrom = null, cur = '';
    var closeCity = function (back) {
      cityBox.hidden = true; mapBox.classList.remove('dl-note-open'); cur = '';
      [].forEach.call(document.querySelectorAll('.sites li.dl-picked'), function (li) { li.classList.remove('dl-picked'); });
      if (back && lastFrom && lastFrom.focus) lastFrom.focus({ preventScroll: true });
    };
    var openCity = function (id, from) {
      var c = cityData[id]; if (!c) return;
      lastFrom = from || null; cur = id;
      cityBox.innerHTML = '';
      var x = document.createElement('button'); x.type = 'button'; x.className = 'dl-city-x'; x.setAttribute('aria-label', 'Close notes'); x.textContent = '×';
      x.addEventListener('click', function (e) { e.stopPropagation(); closeCity(true); });
      var head = document.createElement('div'); head.className = 'dl-city-head';
      var art = document.createElement('span'); art.className = 'dl-city-art'; art.setAttribute('aria-hidden', 'true'); art.innerHTML = c.art;
      var tt = document.createElement('div');
      var h4 = document.createElement('h4'); h4.textContent = c.t;
      var sub = document.createElement('div'); sub.className = 'dl-city-sub'; sub.textContent = c.s;
      tt.appendChild(h4); tt.appendChild(sub); head.appendChild(art); head.appendChild(tt);
      var ul = document.createElement('ul');
      c.b.forEach(function (line) { var li = document.createElement('li'); li.textContent = line; ul.appendChild(li); });
      cityBox.appendChild(x); cityBox.appendChild(head); cityBox.appendChild(ul);
      var fd = c.fl && flowerData && flowerData[c.fl];
      if (fd) {
        var fb = document.createElement('div'); fb.className = 'dl-city-fl';
        var fa = document.createElement('span'); fa.className = 'dl-city-fl-art'; fa.setAttribute('aria-hidden', 'true'); fa.innerHTML = fd.art;
        fb.appendChild(fa);
        if (c.fn || (fd.q && fd.q.length)) {
          var ft = document.createElement('div'); ft.className = 'dl-city-fl-t';
          if (c.fn) { var fn = document.createElement('b'); fn.textContent = c.fn; ft.appendChild(fn); }
          if (fd.q && fd.q.length) ft.appendChild(quoteList(fd.q, 'dl-city-fl-q'));
          fb.appendChild(ft);
        }
        cityBox.appendChild(fb);
      }
      cityBox.setAttribute('aria-label', 'Notes about ' + c.t);
      var pin = document.querySelector('.map-pin[data-site="' + id + '"]'), side = 'left';
      if (pin) { var pr = pin.getBoundingClientRect(), mr = mapBox.getBoundingClientRect(); if (pr.left + pr.width / 2 < mr.left + mr.width / 2) side = 'right'; }
      cityBox.setAttribute('data-side', side);
      cityBox.hidden = false; mapBox.classList.add('dl-note-open');
      var svgArt = art.querySelector('svg'); if (svgArt) svgArt.classList.add('is-drawn');
      [].forEach.call(document.querySelectorAll('.sites li'), function (li) { li.classList.toggle('dl-picked', li.getAttribute('data-site') === id); });
    };
    cityBox.addEventListener('click', function (e) { e.stopPropagation(); });
    // while a note is open, a tap on the map just closes it (it does not zoom)
    mapBox.addEventListener('click', function (e) {
      if (cityBox.hidden || cityBox.contains(e.target) || e.target.closest('.map-pin, [data-flower]')) return;
      e.stopPropagation(); e.preventDefault(); closeCity();
    }, true);
    document.addEventListener('click', function (e) {
      if (cityBox.hidden || cityBox.contains(e.target) || e.target.closest('.map-pin, .sites li')) return;
      closeCity();
    });
    [].forEach.call(document.querySelectorAll('input[name="map-view"]'), function (r) { r.addEventListener('change', function () { closeCity(); }); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (!es[0].isIntersecting) closeCity(); }).observe(mapBox);
    [].forEach.call(document.querySelectorAll('.map-pin'), function (pin) {
      var id = pin.getAttribute('data-site');
      pin.addEventListener('click', function (e) { e.stopPropagation(); if (cur === id) closeCity(); else openCity(id, pin); });
      pin.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCity(id, pin); } });
    });
    [].forEach.call(document.querySelectorAll('.sites li[data-site]'), function (li) {
      var id = li.getAttribute('data-site');
      var go = function () {
        openCity(id, li);
        var r = mapBox.getBoundingClientRect();
        if (r.bottom < 60 || r.top > window.innerHeight - 120) mapBox.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
      };
      li.addEventListener('click', go);
      li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !cityBox.hidden) closeCity(true); });
  }

  // flowers: tap one for a small card with the flower and a line about it
  if (flowerData) {
    var pop = document.createElement('div'); pop.className = 'dl-flpop'; pop.hidden = true;
    pop.setAttribute('role', 'dialog'); document.body.appendChild(pop);
    var popFrom = null, popY = 0;
    var closePop = function (back) { if (pop.hidden) return; pop.hidden = true; if (back && popFrom && popFrom.focus) popFrom.focus({ preventScroll: true }); popFrom = null; };
    var openPop = function (el) {
      var f = flowerData[el.getAttribute('data-flower')]; if (!f) return;
      if (popFrom === el && !pop.hidden) { closePop(); return; }
      popFrom = el; pop.innerHTML = '';
      var x = document.createElement('button'); x.type = 'button'; x.className = 'dl-flpop-x'; x.setAttribute('aria-label', 'Close'); x.textContent = '×';
      x.addEventListener('click', function (e) { e.stopPropagation(); closePop(true); });
      var art = document.createElement('span'); art.className = 'dl-flpop-art'; art.setAttribute('aria-hidden', 'true'); art.innerHTML = f.art;
      var tx = document.createElement('div'); tx.className = 'dl-flpop-t';
      var nm = document.createElement('b'); nm.textContent = f.n; tx.appendChild(nm);
      if (f.sci) { var sc = document.createElement('i'); sc.className = 'dl-flpop-sci'; sc.textContent = f.sci; tx.appendChild(sc); }
      if (f.w) { var wh = document.createElement('span'); wh.textContent = f.w; tx.appendChild(wh); }
      if (f.q && f.q.length) tx.appendChild(quoteList(f.q, 'dl-flpop-q'));
      pop.appendChild(x); pop.appendChild(art); pop.appendChild(tx);
      pop.setAttribute('aria-label', f.n);
      pop.hidden = false;
      var r = el.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var left = Math.min(Math.max(10, r.left + r.width / 2 - pw / 2), vw - pw - 10);
      var top = r.top - ph - 12 >= 70 ? r.top - ph - 12 : Math.min(r.bottom + 12, vh - ph - 10);
      pop.style.left = left + 'px'; pop.style.top = Math.max(10, top) + 'px';
      popY = window.scrollY;
    };
    pop.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-flower]');
      if (t) { e.preventDefault(); e.stopPropagation(); openPop(t); return; }
      if (!pop.hidden && !pop.contains(e.target)) closePop();
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closePop(true); return; }
      var t = e.target.closest && e.target.closest('g[data-flower]');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openPop(t); }
    });
    window.addEventListener('scroll', function () { if (!pop.hidden && Math.abs(window.scrollY - popY) > 40) closePop(); }, { passive: true });
    window.addEventListener('resize', function () { closePop(); });
  }

  // the name on the postbox: tap it for a few things about me, one at a time (edit them in #dl-me in index.html)
  var meBtn = document.getElementById('pb-name'), meData = null;
  try { meData = JSON.parse((document.getElementById('dl-me') || {}).textContent || 'null'); } catch (e) { meData = null; }
  if (meBtn && meData && meData.bits && meData.bits.length) {
    var me = document.createElement('div'); me.className = 'dl-flpop dl-me'; me.hidden = true;
    me.setAttribute('role', 'dialog'); me.setAttribute('aria-label', 'A few things about ' + (meData.title || 'Talha'));
    me.innerHTML = '<button type="button" class="dl-flpop-x" aria-label="Close">×</button>' +
      '<span class="dl-flpop-art dl-me-pic" aria-hidden="true"><img alt="" width="64" height="64"></span>' +
      '<div class="dl-flpop-t"><b></b><span></span></div>' +
      '<p class="dl-me-bit" aria-live="polite"></p>' +
      '<div class="dl-me-foot"><span class="dl-me-clock"></span><span class="dl-me-n"></span><button type="button" class="dl-me-next">Another one</button></div>';
    document.body.appendChild(me);
    me.querySelector('b').textContent = meData.title || 'Talha';
    me.querySelector('.dl-flpop-t span').textContent = meData.sub || '';
    var mePic = me.querySelector('img'), meBit = me.querySelector('.dl-me-bit'), meN = me.querySelector('.dl-me-n'), meClock = me.querySelector('.dl-me-clock');
    var meNext = me.querySelector('.dl-me-next'), meX = me.querySelector('.dl-flpop-x');
    var bits = meData.bits, order = [], at = 0, meY = 0, meFmt = null;
    try { meFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi' }); } catch (e) { meFmt = null; }
    var deal = function () {   // the first one stays first; the rest come in a fresh order each time
      var rest = []; for (var i = 1; i < bits.length; i++) rest.push(i);
      for (var j = rest.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)), t = rest[j]; rest[j] = rest[r]; rest[r] = t; }
      order = [0].concat(rest); at = 0;
    };
    var showBit = function () {
      meBit.textContent = bits[order[at]];
      meN.textContent = (at + 1) + ' / ' + bits.length;
      if (root.classList.contains('dl-anim')) { meBit.classList.remove('is-new'); void meBit.offsetWidth; meBit.classList.add('is-new'); }
    };
    var placeMe = function () {
      var r = meBtn.getBoundingClientRect(), pw = me.offsetWidth, ph = me.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var left = Math.min(Math.max(10, r.left + r.width / 2 - pw / 2), vw - pw - 10);
      var top = r.top - ph - 14 >= 70 ? r.top - ph - 14 : Math.min(r.bottom + 14, vh - ph - 10);
      me.style.left = left + 'px'; me.style.top = Math.max(10, top) + 'px';
    };
    var closeMe = function (back) {
      if (me.hidden) return;
      me.hidden = true; meBtn.setAttribute('aria-expanded', 'false');
      if (back) meBtn.focus({ preventScroll: true });
    };
    var openMe = function () {
      if (!mePic.getAttribute('src')) mePic.src = meData.photo || 'assets/portrait.png';
      if (meFmt) meClock.textContent = meFmt.format(new Date()) + ' in Islamabad';
      deal(); showBit();
      me.hidden = false; meBtn.setAttribute('aria-expanded', 'true');
      placeMe(); meY = window.scrollY;
      meNext.focus({ preventScroll: true });
    };
    meBtn.addEventListener('click', function (e) { e.stopPropagation(); if (me.hidden) openMe(); else closeMe(); });
    meNext.addEventListener('click', function (e) {
      e.stopPropagation();
      at = (at + 1) % bits.length; if (at === 0) { deal(); at = 1; }   // a full round done: shuffle and carry on past the name
      showBit(); placeMe();
    });
    meX.addEventListener('click', function (e) { e.stopPropagation(); closeMe(true); });
    document.addEventListener('click', function (e) { if (!me.hidden && !me.contains(e.target) && e.target !== meBtn) closeMe(); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !me.hidden) closeMe(true); });
    window.addEventListener('scroll', function () { if (!me.hidden && Math.abs(window.scrollY - meY) > 40) closeMe(); }, { passive: true });
    window.addEventListener('resize', function () { closeMe(); });
  }

  // flowers: a tap sets off a small burst of the flower itself, and it bounces. Each kind has
  // its own: jasmine tumbles and leaves a curl of scent, the sunflower throws its petals and
  // seeds, rose and poppy petals flutter down, karir sparks like the desert it grows in, aak
  // lets go of its silky seeds on the wind, and a pomegranate splits into its seeds.
  // Colours come from the flower's own palette, so they suit the section and the theme.
  (function () {
    var NS = 'http://www.w3.org/2000/svg';
    var mk = function (tag, at, parent) { var n = document.createElementNS(NS, tag); for (var k in at) n.setAttribute(k, at[k]); if (parent) parent.appendChild(n); return n; };
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
    var out = function (t) { return 1 - Math.pow(1 - t, 3); };
    var PETAL = 'M0 -6 C4.5 -5 5 1 0 6 C-5 1 -4.5 -5 0 -6Z';
    var FAN = 'M0 1 C-8 -2 -7 -10 0 -9 C7 -10 8 -2 0 1Z';
    var STAR = 'M0 -5.5 L1.3 -1.3 L5.5 0 L1.3 1.3 L0 5.5 L-1.3 1.3 L-5.5 0 L-1.3 -1.3Z';
    var CURL = 'M0 0 C6 -7 -6 -13 0 -20 S-6 -33 0 -40';
    // a particle: where it is, how it moves, how it turns, flips, grows and fades
    function P(el, o) {
      var p = { el: el, x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, rot: 0, w: 0, flip: 0, sway: 0, swayF: 3, ph: rnd(0, 6.28), life: 1, age: 0, pop: false, draw: false, ring: null, fadeIn: 0 };
      for (var k in o) p[k] = o[k];
      return p;
    }
    var kinds = {
      jasmine: function (g, c) {
        var ps = [], fill = '#fffaf2', ink = c('--fl-jas', '#9d958c');
        for (var i = 0; i < 4; i++) {          // small whole flowers, tumbling
          var fl = mk('g', {}, g);
          for (var k = 0; k < 5; k++) mk('ellipse', { rx: 2.3, ry: 4.4, cy: -4.2, fill: fill, stroke: ink, 'stroke-width': .8, transform: 'rotate(' + k * 72 + ')' }, fl);
          mk('circle', { r: 1.5, fill: '#f0c95a' }, fl);
          var a = rnd(-2.6, -0.5);
          ps.push(P(fl, { vx: Math.cos(a) * rnd(60, 120), vy: Math.sin(a) * rnd(60, 120), g: 150, drag: 1.4, w: rnd(-260, 260), flip: rnd(5, 8), sway: 22, life: rnd(1.5, 1.9) }));
        }
        for (i = 0; i < 7; i++) {
          a = rnd(-3, -0.1);
          ps.push(P(mk('ellipse', { rx: 2.2, ry: 4.2, fill: fill, stroke: ink, 'stroke-width': .7 }, g), { vx: Math.cos(a) * rnd(50, 130), vy: Math.sin(a) * rnd(50, 130), g: 120, drag: 1.6, rot: rnd(0, 360), w: rnd(-300, 300), flip: rnd(6, 10), sway: 26, life: rnd(1.3, 1.8) }));
        }
        for (i = 0; i < 3; i++) {              // and the scent, rising
          ps.push(P(mk('path', { d: CURL, fill: 'none', stroke: ink, 'stroke-width': 1.5, 'stroke-linecap': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }, g), { x: (i - 1) * 13, y: -6, vy: -26, life: 1.7, draw: true, fadeIn: .1, rot: (i - 1) * 8 }));
        }
        return ps;
      },
      sunflower: function (g, c) {
        var ps = [], sun = c('--fl-sun', '#c98a0e');
        ps.push(P(mk('circle', { r: 6, fill: 'none', stroke: sun, 'stroke-width': 2.5 }, g), { ring: [6, 44], life: .5 }));
        for (var i = 0; i < 16; i++) {           // the petals, thrown out like a ray
          var a = i / 16 * 6.283 + rnd(-.12, .12), v = rnd(170, 240);
          ps.push(P(mk('ellipse', { rx: 2.4, ry: 7.5, fill: i % 2 ? sun : '#ffd25e', stroke: 'rgba(120,70,0,.45)', 'stroke-width': .6 }, g),
            { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 170, drag: 3.4, rot: a * 57.3 + 90, w: rnd(-90, 90), flip: rnd(0, 4), life: rnd(1.1, 1.4) }));
        }
        for (i = 0; i < 11; i++) {
          a = rnd(-2.8, -0.35);
          ps.push(P(mk('ellipse', { rx: 1.6, ry: 2.7, fill: '#3b2a1a', stroke: '#e8d9b0', 'stroke-width': .5 }, g), { vx: Math.cos(a) * rnd(70, 150), vy: Math.sin(a) * rnd(90, 170), g: 520, rot: rnd(0, 360), w: rnd(-500, 500), life: rnd(.9, 1.2) }));
        }
        return ps;
      },
      rose: function (g, c) {
        var ps = [], vio = c('--fl-vio', '#6a55c8');
        for (var i = 0; i < 12; i++) {
          var a = rnd(-2.9, -0.25), el = mk('path', { d: PETAL, fill: vio, 'fill-opacity': rnd(.55, .95), stroke: vio, 'stroke-width': .7 }, g);
          ps.push(P(el, { vx: Math.cos(a) * rnd(60, 150), vy: Math.sin(a) * rnd(70, 150), g: 110, drag: 1.7, rot: rnd(0, 360), w: rnd(-220, 220), flip: rnd(6, 11), sway: 34, life: rnd(1.5, 2) }));
        }
        return ps;
      },
      lala: function (g, c) {
        var ps = [], red = c('--fl-red', '#b0261e');
        for (var i = 0; i < 9; i++) {
          var a = rnd(-2.9, -0.25);
          ps.push(P(mk('path', { d: FAN, fill: red, stroke: 'rgba(60,0,0,.5)', 'stroke-width': .6 }, g), { vx: Math.cos(a) * rnd(60, 140), vy: Math.sin(a) * rnd(70, 150), g: 120, drag: 1.6, rot: rnd(0, 360), w: rnd(-240, 240), flip: rnd(6, 10), sway: 30, life: rnd(1.4, 1.9) }));
        }
        for (i = 0; i < 16; i++) {               // a pepper-pot of poppy seeds
          a = rnd(-2.3, -0.85);
          ps.push(P(mk('circle', { r: rnd(.9, 1.4), fill: '#1d1418', stroke: 'rgba(255,255,255,.35)', 'stroke-width': .4 }, g), { vx: Math.cos(a) * rnd(40, 110), vy: Math.sin(a) * rnd(110, 190), g: 560, life: rnd(.8, 1.1) }));
        }
        return ps;
      },
      karir: function (g, c) {
        var ps = [], red = c('--fl-red', '#b0261e'), cols = [red, '#ff8a3d', '#ffc54d', red];
        ps.push(P(mk('circle', { r: 4, fill: 'none', stroke: '#ff8a3d', 'stroke-width': 2 }, g), { ring: [4, 30], life: .4 }));
        for (var i = 0; i < 20; i++) {           // embers: they pop, spin and go out
          var a = rnd(0, 6.283), v = rnd(80, 210);
          ps.push(P(mk('path', { d: STAR, fill: pick(cols) }, g), { vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 70, drag: 3.6, w: rnd(-400, 400), pop: true, life: rnd(.55, .95) }));
        }
        for (i = 0; i < 5; i++) {
          a = rnd(-2.6, -0.5);
          ps.push(P(mk('circle', { r: 2.4, fill: red, stroke: 'rgba(60,0,0,.45)', 'stroke-width': .6 }, g), { vx: Math.cos(a) * rnd(50, 110), vy: Math.sin(a) * rnd(80, 140), g: 480, life: 1 }));
        }
        return ps;
      },
      aak: function (g, c) {
        var ps = [], floss = c('--fl-jas', '#9d958c'), aak = c('--fl-aak', '#8a6a8f'), brown = c('--fl-brown', '#8a5a2b');
        for (var i = 0; i < 7; i++) {            // seeds with silky tufts, carried off on the breeze
          var s = mk('g', {}, g);
          for (var k = 0; k < 9; k++) { var ang = (-150 + k * 15 + rnd(-4, 4)) / 57.3, L = rnd(9, 14); mk('path', { d: 'M0 -2 Q' + (Math.cos(ang) * L * .5 + rnd(-1.5, 1.5)).toFixed(1) + ' ' + (Math.sin(ang) * L * .5 - 2).toFixed(1) + ' ' + (Math.cos(ang) * L).toFixed(1) + ' ' + (Math.sin(ang) * L - 2).toFixed(1), fill: 'none', stroke: floss, 'stroke-width': .9, 'stroke-linecap': 'round' }, s); }
          mk('ellipse', { rx: 1.5, ry: 2.6, cy: 1, fill: brown }, s);
          ps.push(P(s, { x: rnd(-6, 6), vx: rnd(18, 70), vy: rnd(-95, -55), g: -12, drag: .55, rot: rnd(-25, 25), w: rnd(-40, 40), sway: 30, swayF: rnd(2, 3.5), life: rnd(2.3, 2.9), fadeIn: .12 }));
        }
        for (i = 0; i < 5; i++) {
          var a = rnd(-2.8, -0.3);
          var pg = mk('g', {}, g); mk('path', { d: PETAL, fill: aak, 'fill-opacity': .85, transform: 'scale(.7)' }, pg);
          ps.push(P(pg, { vx: Math.cos(a) * rnd(50, 110), vy: Math.sin(a) * rnd(60, 120), g: 140, drag: 1.6, rot: rnd(0, 360), w: rnd(-260, 260), flip: rnd(6, 10), sway: 24, life: rnd(1.2, 1.6) }));
        }
        return ps;
      },
      anar: function (g) {
        var ps = [];
        ps.push(P(mk('circle', { r: 5, fill: 'none', stroke: '#e0405e', 'stroke-width': 2.4 }, g), { ring: [5, 34], life: .45 }));
        for (var i = 0; i < 20; i++) {
          var pith = i % 6 === 5, a = -Math.PI / 2 + rnd(-1.4, 1.4), v = rnd(80, 190);
          ps.push(P(mk('ellipse', { rx: pith ? 2.2 : rnd(2.6, 3.4), ry: pith ? 1.4 : rnd(3.2, 4.2), fill: pith ? '#f6e7c8' : (i % 3 ? '#c0153f' : '#e0405e'), stroke: pith ? 'none' : 'rgba(255,255,255,.5)', 'stroke-width': .5 }, g),
            { vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 430, rot: rnd(0, 360), w: rnd(-300, 300), life: rnd(1, 1.2) }));
        }
        for (i = 0; i < 3; i++) ps.push(P(mk('path', { d: STAR, fill: '#fff4e0' }, g), { x: rnd(-14, 14), y: rnd(-16, 4), pop: true, w: rnd(-120, 120), life: rnd(.45, .7) }));
        return ps;
      }
    };
    function burst(kind, x, y, from) {
      var make = kinds[kind]; if (!make) return;
      var S = 400, sv = mk('svg', { 'class': 'dl-bloom', viewBox: '0 0 ' + S + ' ' + S, 'aria-hidden': 'true' });
      sv.style.left = (x - S / 2) + 'px'; sv.style.top = (y - S / 2) + 'px';
      var g = mk('g', { transform: 'translate(' + S / 2 + ' ' + S / 2 + ') scale(1.3)' }, sv);
      var cs = getComputedStyle(from), c = function (n, fb) { return cs.getPropertyValue(n).trim() || fb; };
      var ps = make(g, c), end = 0;
      ps.forEach(function (p) { end = Math.max(end, p.life); });
      document.body.appendChild(sv);
      var last = 0, t = 0;
      (function step(now) {
        var dt = last ? Math.min(0.04, (now - last) / 1000) : 0.016; last = now; t += dt;
        ps.forEach(function (p) {
          p.age += dt;
          var k = p.age / p.life;
          if (k >= 1) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); return; }
          if (p.ring) {
            var e = out(k);
            p.el.setAttribute('r', (p.ring[0] + (p.ring[1] - p.ring[0]) * e).toFixed(1));
            p.el.setAttribute('opacity', (1 - k).toFixed(2));
            p.el.setAttribute('stroke-width', (2.6 * (1 - k) + .4).toFixed(2));
            return;
          }
          if (p.drag) { var f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; }
          p.vy += p.g * dt;
          p.x += (p.vx + Math.sin(p.age * p.swayF + p.ph) * p.sway) * dt; p.y += p.vy * dt; p.rot += p.w * dt;
          var sc = p.pop ? Math.sin(Math.min(1, k * 1.15) * Math.PI) * 1.25 : 1;
          var fy = p.flip ? Math.max(.15, Math.abs(Math.cos(p.age * p.flip + p.ph))) : 1;
          var op = Math.min(1, k < p.fadeIn ? k / p.fadeIn : (1 - k) / .35);
          if (p.draw) p.el.setAttribute('stroke-dashoffset', (1 - Math.min(1, k / .45)).toFixed(3));
          p.el.setAttribute('transform', 'translate(' + p.x.toFixed(1) + ' ' + p.y.toFixed(1) + ') rotate(' + p.rot.toFixed(0) + ') scale(' + sc.toFixed(2) + ' ' + (sc * fy).toFixed(2) + ')');
          p.el.setAttribute('opacity', Math.max(0, op).toFixed(2));
        });
        if (t < end + .05) requestAnimationFrame(step); else sv.remove();
      })(performance.now());
    }
    // the flower gives a little squash and stretch, on top of whatever it is already doing
    function boing(el) {
      if (!el || !el.animate) return;
      try {
        el.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.12,.86)', offset: .16 }, { transform: 'scale(.92,1.1)', offset: .4 }, { transform: 'scale(1.04,.97)', offset: .68 }, { transform: 'scale(1,1)' }],
          { duration: 640, easing: 'ease-out', composite: 'add' });
      } catch (e) { /* no additive animation here: skip the bounce */ }
    }
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-flower]');
      if (!b || !root.classList.contains('dl-anim')) return;
      var kind = b.getAttribute('data-flower'), r = b.getBoundingClientRect(), x, y;
      if (kind === 'anar') {                   // the nearest pomegranate splits
        var best = null, bd = 1e9;
        [].forEach.call(b.querySelectorAll('.dl-anar-swing, .dl-anar-rock'), function (f) {
          var q = f.getBoundingClientRect(), dx = q.left + q.width / 2 - e.clientX, dy = q.top + q.height / 2 - e.clientY, d = dx * dx + dy * dy;
          if (d < bd) { bd = d; best = f; }
        });
        var q = (best || b).getBoundingClientRect();
        x = q.left + q.width / 2; y = q.top + q.height * 0.55;
        boing(best);
      } else {
        // from the spot that was pressed, or from the flower's head when it came from a keyboard
        var hit = e.detail > 0 && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        x = hit ? e.clientX : r.left + r.width / 2; y = hit ? e.clientY : r.top + r.height * 0.3;
        if (b.classList.contains('dl-flbtn')) boing(b);
      }
      burst(kind, x, y, b);
    }, true);
    // the keyboard opens a flower's card with Enter or Space on the map: give it the burst too
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var b = e.target.closest && e.target.closest('g[data-flower]');
      if (!b || !root.classList.contains('dl-anim')) return;
      var r = b.getBoundingClientRect();
      burst(b.getAttribute('data-flower'), r.left + r.width / 2, r.top + r.height * 0.3, b);
    });
  })();

  // bubbles rise from the headline's full stop
  var sb = document.querySelector('.dl-stopbub-wrap'), stmtEl = document.querySelector('.research-top .statement');
  if (sb && stmtEl) stmtEl.appendChild(sb);

  // cooling drawings: tap a label for a short note about it
  var hotData = null;
  try { hotData = JSON.parse((document.getElementById('dl-hot-data') || {}).textContent || 'null'); } catch (e) { hotData = null; }
  if (hotData) {
    var tipc = document.createElement('div'); tipc.className = 'dl-tipc'; tipc.hidden = true; tipc.setAttribute('role', 'status');
    var tipOwner = null;
    var hideTipc = function () { tipc.hidden = true; if (tipOwner) tipOwner.classList.remove('is-on'); tipOwner = null; };
    var showTipc = function (g) {
      var k = g.getAttribute('data-k'), d = hotData[k], fig = g.closest('.dl-ex'); if (!d || !fig) return;
      if (tipOwner === g && !tipc.hidden) { hideTipc(); return; }
      if (tipOwner) tipOwner.classList.remove('is-on');
      tipOwner = g; g.classList.add('is-on');
      tipc.innerHTML = '<b></b><span></span>'; tipc.firstChild.textContent = d[0]; tipc.lastChild.textContent = d[1];
      fig.appendChild(tipc); tipc.hidden = false;
      var fr = fig.getBoundingClientRect(), gr = g.getBoundingClientRect(), w = Math.min(280, fr.width - 24);
      tipc.style.width = w + 'px';
      var x = Math.max(12, Math.min(fr.width - w - 12, gr.left + gr.width / 2 - fr.left - w / 2));
      var y = gr.bottom - fr.top + 8;
      if (y + tipc.offsetHeight > fr.height - 8) y = gr.top - fr.top - tipc.offsetHeight - 8;
      tipc.style.left = x + 'px'; tipc.style.top = Math.max(8, y) + 'px';
    };
    [].forEach.call(document.querySelectorAll('.dl-hot'), function (g) {
      g.addEventListener('click', function (e) { e.stopPropagation(); showTipc(g); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showTipc(g); } });
    });
    document.addEventListener('click', function (e) { if (!tipc.hidden && !tipc.contains(e.target)) hideTipc(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !tipc.hidden) hideTipc(); });
    [].forEach.call(document.querySelectorAll('.dl-switch button'), function (b) { b.addEventListener('click', hideTipc); });
  }

  // postcard topics fill the hidden topic field
  var topicField = document.getElementById('l-topic');
  [].forEach.call(document.querySelectorAll('.dl-pc-topics input'), function (r) {
    r.addEventListener('change', function () {
      if (!r.checked || !topicField) return;
      topicField.value = r.value;
      if (r.value === 'something else') { var m = document.getElementById('l-msg'); if (m) m.focus(); }
    });
  });
  var pcForm = document.getElementById('letter');
  if (pcForm) pcForm.addEventListener('reset', function () { if (topicField) setTimeout(function () { topicField.value = ''; }, 0); });

  // sketch mode: diagrams get a wobbly pen and hand lettering; labels grow a little to suit the handwriting
  var SKETCH = '#chan-svg, #loop-svg, .loops-svg, #tex-svg, #ss-svg, #boil-svg, .tile-cover svg:not(.doodle), .tile-art svg:not(.doodle)';
  var bump = function (svgEl) {
    [].forEach.call(svgEl.querySelectorAll('text:not(.dl-t)'), function (t) {
      if (t.getAttribute('data-dlfs')) return;
      var fs = parseFloat(getComputedStyle(t).fontSize) || 0;
      if (fs) { t.style.fontSize = (fs * 1.2).toFixed(1) + 'px'; t.setAttribute('data-dlfs', '1'); }
    });
  };
  [].forEach.call(document.querySelectorAll(SKETCH), function (svgEl) {
    svgEl.classList.add('dl-sketch');
    bump(svgEl);
    if ('MutationObserver' in window) new MutationObserver(function () { bump(svgEl); }).observe(svgEl, { childList: true, subtree: true });
  });

  if (reduce || !canWatch) {
    // still pictures: bubbles parked part-way along their paths
    smil.forEach(function (s) { s.pauseAnimations(); try { s.setCurrentTime(1.1); } catch (e) {} });
    return;
  }
  root.classList.add('dl-anim');

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-drawn');
      seen.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });

  var live = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var on = e.isIntersecting;
      e.target.classList.toggle('dl-off', !on);
      if (typeof e.target.pauseAnimations === 'function' && e.target.classList.contains('dl-smil')) {
        if (on) e.target.unpauseAnimations(); else e.target.pauseAnimations();
      }
    });
  });

  [].forEach.call(document.querySelectorAll('.dl-draw, .dl-ur'), function (el) {
    if (el.closest('.sheet-src, dialog')) { el.classList.add('is-drawn'); return; }
    seen.observe(el);
  });
  [].forEach.call(document.querySelectorAll('.dl-loop'), function (el) { live.observe(el); });

  // pop-up panels: their doodles draw themselves in each time a panel opens
  var dlg = document.getElementById('sheet'), slot = document.getElementById('sheet-slot');
  if (dlg && slot && 'MutationObserver' in window) {
    var pending = 0;
    var redraw = function () {
      pending = 0;
      if (!dlg.open) return;
      [].forEach.call(slot.querySelectorAll('.dl-draw'), function (el) {
        el.classList.remove('is-drawn'); void el.getBoundingClientRect(); el.classList.add('is-drawn');
      });
    };
    var soon = function () { if (!pending) pending = requestAnimationFrame(redraw); };
    new MutationObserver(soon).observe(slot, { childList: true });
    new MutationObserver(soon).observe(dlg, { attributes: true, attributeFilter: ['open'] });
  }

  window.addEventListener('resize', function () {
    [].forEach.call(document.querySelectorAll('.dl-draw:not(.is-drawn), .dl-ur:not(.is-drawn)'), function (el) {
      if (el.getBoundingClientRect().width) { seen.unobserve(el); seen.observe(el); }
    });
  });
})();
