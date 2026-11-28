/* Zhihanna Liu — site scripts (plain JavaScript, no build step).
   1. hand-crank automaton   2. ASCII photos   3. home <-> scrapbook views
   4. pop-ups               5. page editor loader                          */
(function () {
  'use strict';

  // The part of the address after "#", decoded ("" when there is none)
  function hashId() { try { return decodeURIComponent(location.hash.replace(/^#/, '')); } catch (e) { return ''; } }

  // If an element sits inside a closed project tab, open that tab first
  function revealTab(el) {
    var panel = el && el.closest && el.closest('.tabpanel');
    var radio = panel && document.getElementById(panel.getAttribute('data-radio'));
    if (radio && !radio.checked) radio.checked = true;
  }

  (function () {
    // One master angle (the hand crank) drives every motion in the scene.
    var CRANK_X = 352, CRANK_Y = 300, CRANK_REACH = 30;
    var SHOULDER = [209, 174], SPOUT = [158.5, 171];
    var speed = 1.5;                       // radians per second

    var $ = function (id) { return document.getElementById(id); };
    var wheel = $('wheel'), crankArm = $('crankArm'), flag = $('flag');
    var butterfly = $('butterfly'), butterflyWings = $('butterflyWings');
    var camF = $('camF'), camFHub = $('camFHub'), followF = $('followF'), footF = $('footF');
    var camC = $('camC'), camHub = $('camHub'), followC = $('followC'), plateC = $('plateC');
    var crankPin = $('crankPin'), crankWeb = $('crankWeb'), conRod = $('conRod'), slider = $('slider'), sliderPin = $('sliderPin');
    var fric1 = $('fric1'), fric2 = $('fric2');
    var arm = $('arm'), rabbit = $('rabbit'), bee = $('bee'), wings = $('wings');
    var pink = $('pinkFlower'), blue = $('blueFlower');
    var funnelL = $('funnelL'), funnelR = $('funnelR'), worms = $('worms');
    var roots = Array.prototype.slice.call(document.querySelectorAll('.root'));
    var drops = Array.prototype.slice.call($('drops').children);
    var button = $('pause');

    var angle = 1.0, playing = true, lastTime = null;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function rotateAbout(deg, x, y) { return 'rotate(' + deg.toFixed(2) + ' ' + x + ' ' + y + ')'; }

    function pose(a) {
      // crank: wheel turns, handle orbits, flag hangs from the handle
      var tipX = CRANK_X + CRANK_REACH * Math.cos(a), tipY = CRANK_Y + CRANK_REACH * Math.sin(a);
      wheel.setAttribute('transform', 'translate(' + CRANK_X + ' ' + CRANK_Y + ') rotate(' + (a * 180 / Math.PI).toFixed(1) + ')');
      crankArm.setAttribute('x2', tipX); crankArm.setAttribute('y2', tipY);
      flag.setAttribute('transform', 'translate(' + tipX.toFixed(1) + ' ' + tipY.toFixed(1) + ')');

      // girl: arm swings the watering can up and down; drops fall while it tips
      var armAngle = -7 + 13 * Math.sin(a);
      arm.setAttribute('transform', rotateAbout(armAngle, SHOULDER[0], SHOULDER[1]));
      var r = armAngle * Math.PI / 180, dx = SPOUT[0] - SHOULDER[0], dy = SPOUT[1] - SHOULDER[1];
      var sx = SHOULDER[0] + dx * Math.cos(r) - dy * Math.sin(r);
      var sy = SHOULDER[1] + dx * Math.sin(r) + dy * Math.cos(r);
      var pouring = Math.max(0, Math.min(1, (-armAngle + 1) / 8));
      drops.forEach(function (d, i) {
        var p = ((a / (2 * Math.PI)) * 1.6 + i / drops.length) % 1;
        d.setAttribute('cx', (sx - 30 * p).toFixed(1));
        d.setAttribute('cy', (sy + 44 * p * p - 4 * p).toFixed(1));
        d.setAttribute('opacity', ((1 - p) * pouring).toFixed(2));
      });

      // flowers sway, rabbit pops up, bee bobs and buzzes
      pink.setAttribute('transform', rotateAbout(5 * Math.sin(a + 0.6), 42, 196));
      blue.setAttribute('transform', rotateAbout(-5 * Math.sin(a + 1.4), 70, 202));
      bee.setAttribute('transform', 'translate(0 ' + (4 * Math.sin(2 * a)).toFixed(1) + ')');
      wings.setAttribute('transform', 'translate(305 137) scale(1 ' + (0.75 + 0.25 * Math.sin(a * 9)).toFixed(2) + ') translate(-305 -137)');

      // butterfly flaps its wings and drifts; the cam disc turns off-center on the rod
      butterflyWings.setAttribute('transform', 'translate(123 148) scale(' + (0.45 + 0.55 * Math.abs(Math.cos(a * 3))).toFixed(2) + ' 1) translate(-123 -148)');
      butterfly.setAttribute('transform', 'translate(0 ' + (2 * Math.sin(2 * a + 1)).toFixed(1) + ')');
      // cam and follower: an off-center disc lifts a rod under the flowers
      var c1x = 64 + 4 * Math.cos(a + 0.6), c1y = 300 + 4 * Math.sin(a + 0.6), foot1 = c1y - 12;
      camF.setAttribute('cx', c1x.toFixed(1)); camF.setAttribute('cy', c1y.toFixed(1));
      camFHub.setAttribute('cx', c1x.toFixed(1)); camFHub.setAttribute('cy', c1y.toFixed(1));
      footF.setAttribute('y', (foot1 - 3.5).toFixed(1));
      followF.setAttribute('height', Math.max(foot1 - 3.5 - 250, 4).toFixed(1));

      // cam and shaker plate: a second cam jiggles a plate beneath the roots
      var c2x = 128 + 4 * Math.cos(a), c2y = 300 + 4 * Math.sin(a), top2 = c2y - 13;
      camC.setAttribute('cx', c2x.toFixed(1)); camC.setAttribute('cy', c2y.toFixed(1));
      camHub.setAttribute('cx', c2x.toFixed(1)); camHub.setAttribute('cy', c2y.toFixed(1));
      plateC.setAttribute('y', (top2 - 34).toFixed(1));
      followC.setAttribute('y', (top2 - 30).toFixed(1));

      // crankshaft: the crank pin drives a connecting rod and slider, which lifts the rabbit
      var phi = a + 1.2, px = 268 + 14 * Math.cos(phi), py = 300 + 14 * Math.sin(phi);
      var dxp = px - 268, ys = py - Math.sqrt(36 * 36 - dxp * dxp);
      crankPin.setAttribute('cx', px.toFixed(1)); crankPin.setAttribute('cy', py.toFixed(1));
      crankWeb.setAttribute('x2', px.toFixed(1)); crankWeb.setAttribute('y2', py.toFixed(1));
      conRod.setAttribute('x1', px.toFixed(1)); conRod.setAttribute('y1', py.toFixed(1)); conRod.setAttribute('y2', ys.toFixed(1));
      slider.setAttribute('height', Math.max(ys - 246, 4).toFixed(1));
      sliderPin.setAttribute('cy', ys.toFixed(1));
      var lift = Math.max(0, Math.min(1, (300 + 14 - 36 - ys) / 28));
      rabbit.setAttribute('transform', 'translate(0 ' + (-14 * lift).toFixed(1) + ')');

      // friction wheels: the small wheel turns the opposite way, faster
      fric1.setAttribute('transform', 'translate(298 300) rotate(' + (a * 180 / Math.PI).toFixed(1) + ')');
      fric2.setAttribute('transform', 'translate(298 280) rotate(' + (-a * 1.5 * 180 / Math.PI).toFixed(1) + ')');

      // underground: roots sway, funnels rock, worms wiggle
      roots.forEach(function (g, i) {
        var x = +g.getAttribute('data-x');
        g.setAttribute('transform', rotateAbout(3 * Math.sin(a + i * 0.9), x, 244));
      });
      funnelL.setAttribute('transform', rotateAbout(11 * Math.sin(a), 160, 298));
      funnelR.setAttribute('transform', rotateAbout(-11 * Math.sin(a), 198, 298));
      worms.setAttribute('transform', 'translate(0 ' + (1.6 * Math.sin(a * 2)).toFixed(1) + ')');
    }

    function tick(now) {
      if (lastTime === null) lastTime = now;
      var dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (playing) { angle += dt * speed; pose(angle); }
      requestAnimationFrame(tick);
    }

    var mechBtn = $('mech-toggle'), legend = $('mech-legend'), sceneEl = $('scene');
    mechBtn.addEventListener('click', function () {
      var on = !sceneEl.classList.contains('show-mech');
      sceneEl.classList.toggle('show-mech', on);
      legend.hidden = !on;
      mechBtn.setAttribute('aria-pressed', String(on));
      mechBtn.textContent = on ? 'Hide the mechanisms' : 'Show the mechanisms';
    });

    pose(angle);
    if (reducedMotion) {
      button.hidden = true;               // show one still pose and skip the animation
    } else {
      requestAnimationFrame(tick);
    }

    button.addEventListener('click', function () {
      playing = !playing;
      button.setAttribute('aria-pressed', String(!playing));
      button.textContent = playing ? 'Pause the animation' : 'Play the animation';
    });
  })();

  /* ---------- ASCII photos ----------
     Every <img data-ascii> is redrawn as characters in a <pre> laid over it.
     The image itself stays in place (it keeps its alt text and its size), and
     fades back in on hover, on focus, or with the "view photo" button. */
  (function () {
    var RAMP = ' .:-=+*#%@';          // light to dark
    var CHAR_ASPECT = 0.6;            // width / height of one DM Mono cell at line-height 1
    var imgs = Array.prototype.slice.call(document.querySelectorAll('img[data-ascii]'));
    if (!imgs.length || !window.HTMLCanvasElement) return;
    document.documentElement.classList.add('ascii-on');

    // separable box blur over a cols x rows grid (edges clamp)
    function boxBlur(src, w, h, r) {
      var tmp = new Float32Array(src.length), dst = new Float32Array(src.length), x, y, k, acc, n;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        acc = 0; n = 0;
        for (k = -r; k <= r; k++) { var xx = x + k; if (xx >= 0 && xx < w) { acc += src[y * w + xx]; n++; } }
        tmp[y * w + x] = acc / n;
      }
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        acc = 0; n = 0;
        for (k = -r; k <= r; k++) { var yy = y + k; if (yy >= 0 && yy < h) { acc += tmp[yy * w + x]; n++; } }
        dst[y * w + x] = acc / n;
      }
      return dst;
    }

    function sample(img, cols) {
      var w = img.naturalWidth, h = img.naturalHeight;
      var rows = Math.max(1, Math.round(cols * (h / w) * CHAR_ASPECT));
      var c = document.createElement('canvas'); c.width = cols; c.height = rows;
      var ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cols, rows);      // transparent pixels read as paper
      ctx.drawImage(img, 0, 0, cols, rows);
      var px = ctx.getImageData(0, 0, cols, rows).data;          // throws on file:// in some browsers
      var lum = new Float32Array(cols * rows), lo = 1, hi = 0;
      for (var i = 0; i < lum.length; i++) {
        var l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
        lum[i] = l; if (l < lo) lo = l; if (l > hi) hi = l;
      }
      // normalise, then mix overall darkness with local detail (darker than its
      // neighbourhood) so outlines and lines read even on busy or dark photos
      var span = Math.max(hi - lo, 0.2), n = new Float32Array(lum.length);
      for (var k = 0; k < lum.length; k++) n[k] = (lum[k] - lo) / span;
      var local = boxBlur(n, cols, rows, 4), out = '';
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var q = y * cols + x;
          var t = 0.45 * (1 - n[q]) + 0.9 * Math.max(0, local[q] - n[q]) * 3;
          t = Math.max(0, Math.min(1, t));
          out += RAMP[Math.round(Math.pow(t, 0.85) * (RAMP.length - 1))];
        }
        out += '\n';
      }
      return { text: out, rows: rows };
    }

    function colsFor(width, img) {
      var base = +img.getAttribute('data-ascii-cols') || 0;
      if (base) return base;
      return Math.max(36, Math.min(120, Math.round(width / 7)));
    }

    function render(img) {
      var frame = img.parentNode, pre = frame.querySelector(':scope > .ascii');
      var width = frame.clientWidth; if (!width || !img.naturalWidth) return;
      var cols = colsFor(width, img), res;
      try { res = sample(img, cols); } catch (e) { teardown(frame); return; }
      if (!pre) {
        pre = document.createElement('pre'); pre.className = 'ascii'; pre.setAttribute('aria-hidden', 'true');
        var tint = img.getAttribute('data-ascii'); if (tint) pre.setAttribute('data-tint', tint);
        frame.appendChild(pre);
      }
      pre.textContent = res.text;
      // fit the grid to the frame: font size from width, then squeeze rows if needed
      var h = frame.clientHeight || img.clientHeight;
      var fs = Math.min(width / (cols * CHAR_ASPECT), h / res.rows);
      pre.style.fontSize = fs.toFixed(2) + 'px';
      frame.classList.add('has-ascii');
    }

    function teardown(frame) {
      frame.classList.remove('has-ascii', 'show-photo');
      Array.prototype.forEach.call(frame.querySelectorAll(':scope > .ascii, :scope > .ascii-toggle'), function (n) { n.remove(); });
    }

    function addToggle(frame) {
      if (frame.closest('a') || frame.querySelector(':scope > .ascii-toggle')) return;   // no buttons inside links
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ascii-toggle'; b.setAttribute('aria-pressed', 'false');
      b.textContent = '[ view photo ]';
      b.setAttribute('aria-label', 'Show the photo instead of the text drawing');
      b.addEventListener('click', function () {
        var on = frame.classList.toggle('show-photo');
        b.setAttribute('aria-pressed', String(on));
        b.textContent = on ? '[ view ascii ]' : '[ view photo ]';
      });
      frame.appendChild(b);
    }

    function setup(img) {
      var frame = img.parentNode;
      if (!frame.classList.contains('ascii-frame')) {
        frame = document.createElement('span'); frame.className = 'ascii-frame';
        img.parentNode.insertBefore(frame, img); frame.appendChild(img);
      }
      function go() { render(img); if (frame.classList.contains('has-ascii')) addToggle(frame); }
      if (img.complete && img.naturalWidth) go(); else img.addEventListener('load', go, { once: true });
    }

    // render when a photo comes near the screen (images are lazy-loaded)
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          var img = en.target; img.loading = 'eager'; setup(img);
        });
      }, { rootMargin: '400px 0px' });
      imgs.forEach(function (img) { io.observe(img); });
    } else imgs.forEach(setup);

    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () {
        imgs.forEach(function (img) { if (img.parentNode.classList.contains('has-ascii')) render(img); });
      }, 150);
    });
    // tabs and the scrapbook view change what is visible, so re-measure when they do
    document.addEventListener('change', function (e) {
      if (!e.target.classList || !e.target.classList.contains('tab-radio')) return;
      imgs.forEach(function (img) { if (img.offsetParent && img.parentNode.classList.contains('ascii-frame')) render(img); });
    });
    window.asciiRefresh = function () { imgs.forEach(function (img) { if (img.offsetParent && img.complete) render(img); }); };
  })();

  (function () {
    var portfolio = document.getElementById('top');
    var scrapbook = document.getElementById('scrapbook-view');
    var navScrap = document.getElementById('nav-hobbies');
    var TITLE_HOME = document.title;
    var flip = null;
    var bookUpdate = function () {};

    function buildBook() {
      var all = JSON.parse(document.getElementById('scrapbook-data').textContent);
      var data = all.pages;
      var book = document.getElementById('book');
      function coverPage(src, alt) {
        var el = document.createElement('div');
        el.className = 'page page-cover'; el.setAttribute('data-density', 'hard');
        var img = document.createElement('img'); img.src = src; img.alt = alt; img.draggable = false;
        el.appendChild(img);
        return el;
      }
      var nodes = [];
      nodes.push(coverPage(all.front, 'Front cover: a lavender Moomin notebook with white daisies, a yellow elastic band, and the Moomin family walking along the bottom.'));
      data.forEach(function (p, i) {
        var page = document.createElement('div');
        page.className = 'page ' + (i % 2 === 0 ? 'is-left' : 'is-right');
        page.setAttribute('data-density', 'soft');
        var img = document.createElement('img');
        img.src = p.src; img.alt = p.alt; img.draggable = false;
        page.appendChild(img);
        nodes.push(page);
      });
      nodes.push(coverPage(all.back, 'Back cover: the same lavender notebook with a quote from Moominmamma about writing memories, and a small Moomin reading.'));

      var total = nodes.length;
      var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      // Give the book a box that is exactly two pages wide (one page on narrow screens), centred in its frame,
      // so centring never depends on measuring pages after the fact.
      function fit() {
        var availW = wrapEl.clientWidth, availH = wrapEl.clientHeight;
        var portrait = availW < 520, w, h;
        if (portrait) { w = Math.min(availW, availH * 0.625, 560); h = w / 0.625; }
        else { w = Math.min(availW, availH * 1.25, 1120); h = w / 1.25; }
        book.style.width = Math.floor(w) + 'px';
        book.style.height = Math.floor(h) + 'px';
      }
      fit();
      flip = new St.PageFlip(book, {
        width: 450, height: 720, size: 'stretch', minWidth: 260, maxWidth: 560, minHeight: 416, maxHeight: 896,
        showCover: true, usePortrait: true, mobileScrollSupport: false, drawShadow: true, maxShadowOpacity: 0.4,
        flippingTime: reduced ? 250 : 850, startPage: 0
      });
      flip.loadFromHTML(nodes);

      var prev = document.getElementById('book-prev'), next = document.getElementById('book-next'), status = document.getElementById('book-status');
      function update() {
        var i = flip.getCurrentPageIndex();
        var portrait = flip.getOrientation() === 'portrait';
        book.classList.toggle('at-start', !portrait && i === 0);
        book.classList.toggle('at-end', !portrait && i === total - 1);
        if (i === 0) status.textContent = 'Cover';
        else if (i === total - 1) status.textContent = 'Back cover';
        else status.textContent = portrait ? 'Page ' + i + ' of ' + (total - 2) : 'Spread ' + Math.ceil(i / 2) + ' of ' + (total - 2) / 2;
        prev.disabled = i === 0;
        next.disabled = i >= total - 1;
      }
      flip.on('flip', update);
      flip.on('changeOrientation', update);
      prev.addEventListener('click', function () { flip.flipPrev(); });
      next.addEventListener('click', function () { flip.flipNext(); });
      document.addEventListener('keydown', function (e) {
        if (scrapbook.hidden) return;
        if (e.key === 'ArrowLeft') flip.flipPrev();
        if (e.key === 'ArrowRight') flip.flipNext();
      });
      function refit() { fit(); try { flip.update(); } catch (e) {} update(); }
      window.addEventListener('resize', function () { if (!scrapbook.hidden) setTimeout(refit, 100); });
      if (window.ResizeObserver) new ResizeObserver(function () { if (!scrapbook.hidden) refit(); }).observe(wrapEl);
      bookUpdate = refit;
      update();
      setTimeout(refit, 300);   // once more after fonts and layout settle
    }

    var bookFailed = false, listBuilt = false;
    var wrapEl = scrapbook.querySelector('.book-wrap');
    var prevBtn = document.getElementById('book-prev'), nextBtn = document.getElementById('book-next'), statusEl = document.getElementById('book-status');
    var toggleBtn = document.getElementById('book-list-toggle'), listEl = document.getElementById('spread-list'), noteEl = document.getElementById('book-note');

    // A plain list of every spread, used on request or if the flip book cannot start
    function buildList() {
      if (listBuilt) return;
      var data = JSON.parse(document.getElementById('scrapbook-data').textContent).pages;
      for (var i = 0; i < data.length; i += 2) {
        var fig = document.createElement('figure'); fig.className = 'spread';
        var pair = document.createElement('div'); pair.className = 'pair';
        [data[i], data[i + 1]].forEach(function (p) {
          var img = document.createElement('img'); img.src = p.src; img.alt = p.alt; pair.appendChild(img);
        });
        var cap = document.createElement('figcaption'); cap.textContent = 'Spread ' + (i / 2 + 1) + ' of ' + data.length / 2;
        fig.appendChild(pair); fig.appendChild(cap); listEl.appendChild(fig);
      }
      listBuilt = true;
    }
    function showList(on, note) {
      if (on) buildList();
      listEl.hidden = !on;
      wrapEl.hidden = on; prevBtn.hidden = on; nextBtn.hidden = on; statusEl.hidden = on;
      noteEl.hidden = !(on && note); noteEl.textContent = note || '';
      toggleBtn.textContent = on ? 'Back to the book' : 'Show all spreads';
      toggleBtn.hidden = on && bookFailed;
      if (!on && flip) { bookUpdate(); }
    }
    toggleBtn.addEventListener('click', function () { showList(!listEl.hidden ? false : true); });


    // Switch between the portfolio and the scrapbook
    function show(id) {
      var showScrapbook = id === 'scrapbook';
      portfolio.hidden = showScrapbook;
      scrapbook.hidden = !showScrapbook;
      if (showScrapbook) { navScrap.setAttribute('aria-current', 'page'); } else { navScrap.removeAttribute('aria-current'); }
      document.title = showScrapbook ? 'Scrapbook | Zhihanna Liu' : TITLE_HOME;
      if (showScrapbook) {
        window.scrollTo(0, 0);
        if (!flip && !bookFailed) {
          try { buildBook(); }
          catch (err) { bookFailed = true; showList(true, 'The flip book could not start in this browser, so all the spreads are shown below.'); }
        } else if (flip) { bookUpdate(); setTimeout(bookUpdate, 150); }
      } else {
        if (window.asciiRefresh) window.asciiRefresh();
        var el = id && id !== 'edit' && id !== 'top' ? document.getElementById(id) : null;
        if (el) { revealTab(el); el.scrollIntoView(); } else if (!id || id === 'top') window.scrollTo(0, 0);
      }
    }
    // Links inside the page are handled here instead of by the browser, so they also work in
    // previews that do not allow link navigation. The address bar is updated when allowed.
    function go(id) {
      try { history.pushState(null, '', '#' + id); } catch (e) {}
      show(id);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a || document.body.classList.contains('editing')) return;
      var id = (a.getAttribute('href') || '').slice(1);
      if (!id) return;
      e.preventDefault();
      go(id);
    });
    window.addEventListener('hashchange', function () { show(hashId()); });
    window.addEventListener('popstate', function () { show(hashId()); });
    show(hashId());
  })();

  (function () {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function wire(dialogId, openId, onOpen, onClose) {
      var dlg = document.getElementById(dialogId), btn = document.getElementById(openId);
      if (!dlg || !btn) return;
      btn.addEventListener('click', function () {
        if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
        if (onOpen) onOpen();
      });
      function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); if (onClose) onClose(); }
      dlg.querySelector('.popup-close').addEventListener('click', close);
      // clicking the dimmed space around the content closes the pop-up
      dlg.addEventListener('click', function (e) {
        if (!e.target.closest('img, video, button')) close();
      });
      dlg.addEventListener('close', function () { if (onClose) onClose(); });
    }
    var v = document.getElementById('automaton-video');
    wire('cutouts', 'cutouts-open');
    wire('videopop', 'video-open',
      function () { if (v && !reduce) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } },
      function () { if (v) { v.pause(); v.currentTime = 0; } });
  })();

  /* ---------- page editor ----------
     The editor (js/editor.js) is only loaded when the page is opened as
     index.html#edit (edit.html redirects there). */
  (function () {
    function wantsEdit() { return /(^|[#&?])edit($|[&=])/.test(location.hash) || /(^|[?&])edit($|[&=])/.test(location.search); }
    function load() {
      if (!wantsEdit() || document.querySelector('script[data-editor]')) return;
      var s = document.createElement('script');
      s.src = 'js/editor.js'; s.setAttribute('data-editor', '');
      document.body.appendChild(s);
    }
    window.addEventListener('hashchange', load);
    load();
  })();

})();
