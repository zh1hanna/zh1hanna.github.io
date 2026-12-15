/* Zhihanna Liu — site scripts (plain JavaScript, no build step).
   1. hand-crank automaton   2. scroll story (parting clouds)
   3. top bar (sticky tabs)  4. home <-> scrapbook views   5. pop-ups
   6. page editor loader */
(function () {
  'use strict';

  // The part of the address after "#", decoded ("" when there is none)
  function hashId() { try { return decodeURIComponent(location.hash.replace(/^#/, '')); } catch (e) { return ''; } }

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

    var angle = 1.0, lastTime = null, ticking = false;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var playing = !reducedMotion;            // with reduced motion it starts still; the button plays it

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
      if (!playing) { ticking = false; lastTime = null; return; }
      if (lastTime === null) lastTime = now;
      var dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      angle += dt * speed; pose(angle);
      requestAnimationFrame(tick);
    }
    var toggle = $('anim-toggle');
    function setPlaying(on) {
      playing = on;
      if (toggle) { toggle.textContent = on ? 'Pause animation' : 'Play animation'; toggle.setAttribute('aria-pressed', String(!on)); }
      if (on && !ticking) { ticking = true; requestAnimationFrame(tick); }
    }
    if (toggle) toggle.addEventListener('click', function () { setPlaying(!playing); });

    pose(angle);
    setPlaying(playing);   // it turns on its own all the time, until paused
  })();

  /* ---------- home: the dot sky ----------
     The halftone sky picture redrawn on the graphics card from small round dots, each
     taking the colour of the ink under it and sized to match it, so it looks like the
     picture. The dots sit on the page's graph paper: five to a square, one on every grid
     crossing, fixed to the grid as the picture scrolls through them. The sky itself is
     solid; only along its bottom edge does it thin out to the crossing dots and then
     the plain grid. Once you start scrolling the picture pans slowly and the light dots in the clouds twinkle; before that it is still. Still
     for reduced motion; paused when hidden. */
  (function () {
    var cv = document.getElementById('hero-sky'); if (!cv) return;
    var stage = cv.parentElement, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) return;
    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs = ['precision highp float;',
      'uniform sampler2D tex;uniform vec2 res,img,vo;uniform float t,dpr;',
      'float h(vec2 c){c=mod(c,4096.);return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}',
      'void main(){',
      '  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;vec2 sz=res/dpr;',
      '  float s=max(sz.x/img.x,sz.y/img.y)*1.3;',
      '  vec2 off=vec2((sz.x-img.x*s)*.5,(sz.y-img.y*s)*.4);',
      '  float pan=sz.x*.05*sin(t*.04);',
      '  float cs=4.8;vec2 v=px+vo;',
      '  vec2 cell=floor((v-23.5)/cs+.5);vec2 cv=cell*cs+23.5;',
      '  vec2 ctr=cv-vo-off-vec2(pan,0.);',
      '  vec3 avg=vec3(0.);vec3 dk=vec3(1.);',
      '  for(int i=0;i<3;i++)for(int j=0;j<3;j++){',
      '    vec2 o=(vec2(float(i),float(j))-1.)*cs/3.;',
      '    vec3 c=texture2D(tex,clamp((ctr+o)/s/img,0.,1.)).rgb;avg+=c;',
      '    if(dot(c,vec3(.3,.59,.11))<dot(dk,vec3(.3,.59,.11)))dk=c;}',
      '  avg/=9.;',
      '  float la=dot(vec3(1.)-avg,vec3(.3,.59,.11)),ld=max(dot(vec3(1.)-dk,vec3(.3,.59,.11)),.001);',
      '  float A=clamp(la/ld,0.,1.);',
      '  float ph=h(cell)*6.2832;float lum=dot(avg,vec3(.3,.59,.11));',
      '  float edge=smoothstep(.68,.88,lum)*smoothstep(.005,.03,A);',
      '  float tw=sin(t*1.8+ph);tw=sign(tw)*pow(abs(tw),2.);',
      '  A=clamp(A+edge*.45*tw,0.,1.);',
      '  float y=(cv.y-vo.y)/sz.y;',
      '  float F=1.-smoothstep(.86,.98,y);A*=F;',
      '  float wa=F;',
      '  vec2 m=mod(cell,5.);float node=step(m.x,.5)*step(m.y,.5);',
      '  float g=node*.5*smoothstep(.84,.92,y)*(1.-smoothstep(.96,1.,y));',
      '  vec3 col=A>=g?dk:vec3(.36,.59,.82);float k=max(A,g);',
      '  float r=cs*.42*sqrt(k);float d=length(v-cv);',
      '  float a=clamp((r-d)*dpr+.5,0.,1.);',
      '  gl_FragColor=vec4(col*a+vec3(.957,.973,.988)*wa*(1.-a),a+wa*(1.-a));',
      '}'].join('\n');
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;   // fall back to the still picture
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    function U(n) { return gl.getUniformLocation(pr, n); }
    var raf = 0, ready = false, t0 = -1;   /* the clouds stay still until the first scroll */
    window.addEventListener('scroll', function go() { if (window.scrollY < 2) return; t0 = performance.now(); window.removeEventListener('scroll', go); }, { passive: true });
    function size() { var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = stage.clientWidth * dpr; cv.height = stage.clientHeight * dpr; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U('res'), cv.width, cv.height); gl.uniform1f(U('dpr'), dpr); }
    function frame(now) { var b = cv.getBoundingClientRect(); gl.uniform2f(U('vo'), b.left, b.top); gl.uniform1f(U('t'), still || t0 < 0 ? 0 : (now - t0) / 1000); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); raf = still || document.hidden ? 0 : requestAnimationFrame(frame); }
    var pic = new Image(); pic.src = 'images/real/sky-halftone.webp';
    pic.onload = function () {
      var tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); });
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
      gl.uniform2f(U('img'), pic.naturalWidth / 2, pic.naturalHeight / 2);
      size(); ready = true; stage.classList.add('sky-live'); raf = requestAnimationFrame(frame);
    };
    if (window.ResizeObserver) new ResizeObserver(function () { if (ready) { size(); if (!raf) frame(performance.now()); } }).observe(stage);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && ready && !still && !raf) raf = requestAnimationFrame(frame); });
    if (still) window.addEventListener('scroll', function () { if (ready) frame(performance.now()); }, { passive: true });
  })();

  /* ---------- scroll story ----------
     A tall block with a pinned stage. Home (#story): the ID card over real clouds. Scrolling parts the clouds,
       the card floats away, and the work below scrolls into view.
     Off for reduced motion and without JS (it becomes a stacked layout).
     (The About automaton is not scroll-driven: it turns on its own; see above.) */
  (function () {
    var stories = Array.prototype.slice.call(document.querySelectorAll('.story'));
    if (!stories.length || !window.requestAnimationFrame) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var on = false, raf = null, last = 0;
    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }          // smoothstep

    var S = stories.map(function (story) {
      var frames = Array.prototype.slice.call(story.querySelectorAll('.story-frame'));
      return { el: story, frames: frames, visual: story.querySelector('.story-visual'), real: story.querySelector('.real-layer'),
               intro: !!story.querySelector('.real-layer'), cue: story.querySelector('.scroll-cue'), target: 0, current: 0 };
    });

    function measure(s) {
      var r = s.el.getBoundingClientRect(), span = s.el.offsetHeight - window.innerHeight;
      s.target = span > 0 && s.el.offsetParent ? clamp(-r.top / span) : 0;
    }
    function fade(f, inn, out) {
      var o = inn * (1 - out);
      f.style.setProperty('--o', o.toFixed(3));
      f.style.setProperty('--y', ((1 - inn) * 36 - out * 36).toFixed(1) + 'px');
      f.style.setProperty('--b', ((1 - o) * 8).toFixed(2) + 'px');
      f.classList.toggle('is-off', o < 0.02);
    }
    function paint(s) {
      var p = s.current;
      if (s.intro) {
        // the clouds part to either side and drift toward you while the card floats up and fades;
        // halfway through, the work starts sliding up into the gap (see .intro-story in the CSS)
        s.el.style.setProperty('--part', ease(p / 0.7).toFixed(4));
        var cue = 1 - ease(p / 0.2);   // the "scroll to see my work" hint fades first
        s.el.style.setProperty('--cue', cue.toFixed(3));
        if (s.cue) s.cue.classList.toggle('is-off', cue < 0.02);
        s.frames.forEach(function (f) { fade(f, 1, ease((p - 0.15) / 0.45)); });
        var realO = 1 - ease((p - 0.6) / 0.4);   // the sky fades as the work slides up over it
        s.el.style.setProperty('--real-o', realO.toFixed(3));
        if (s.real) s.real.classList.toggle('is-off', realO < 0.01);
      }
    }
    function loop(now) {
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60, busy = false; last = now;
      S.forEach(function (s) {
        s.current += (s.target - s.current) * (1 - Math.exp(-dt * 8));   // ease toward the scroll position
        if (Math.abs(s.target - s.current) < 0.0002) s.current = s.target; else busy = true;
        paint(s);
      });
      if (busy) raf = requestAnimationFrame(loop); else { raf = null; last = 0; }
    }
    function kick() { S.forEach(measure); if (!raf) raf = requestAnimationFrame(loop); }
    // jump straight to the current scroll position (used when a page view changes)
    window.storyReset = function () { if (!on) return; S.forEach(function (s) { measure(s); s.current = s.target; paint(s); }); };

    function enable() {
      on = true;
      document.documentElement.classList.add('story-on');
      S.forEach(function (s) { s.el.style.setProperty('--frames', s.intro ? 1.3 : s.frames.length); });
      window.storyReset();
      window.addEventListener('scroll', kick, { passive: true });
      window.addEventListener('resize', kick);
    }
    function disable() {
      on = false;
      document.documentElement.classList.remove('story-on');
      window.removeEventListener('scroll', kick); window.removeEventListener('resize', kick);
      S.forEach(function (s) {
        s.frames.concat([s.visual, s.el]).forEach(function (el) { if (el) { el.removeAttribute('style'); el.classList.remove('is-off'); } });
      });
    }
    var SCROLL_STORY = false;   // the scroll animation is switched off for now: the home page is a plain, still layout
    function sync() { if (reduce.matches || !SCROLL_STORY) { if (on) disable(); } else if (!on) enable(); }
    if (reduce.addEventListener) reduce.addEventListener('change', sync);
    sync();

    // keyboard users: focusing something in a hidden frame scrolls its story to that frame
    S.forEach(function (s) {
      s.el.addEventListener('focusin', function (e) {
        if (!on || s.intro) return;
        var f = e.target.closest('.story-frame'); if (!f) return;
        var span = s.el.offsetHeight - window.innerHeight, N = s.frames.length;
        window.scrollTo(0, s.el.getBoundingClientRect().top + window.pageYOffset + span * (s.frames.indexOf(f) / (N - 0.5)));
      });
    });
  })();

  /* ---------- project cards and project pages ----------
     Each project shows as a short card (picture, title, status, one paragraph)
     in a two-column grid. Opening a card (#its-id) shows that project on its own
     page: everything else is hidden, with a back link, a list of its parts, and
     the next project. Without JavaScript, and while editing, every project shows
     in full on the home page. Only classes and buttons are added here;
     editor.js strips them on save. */
  (function () {
    var TITLE_HOME = document.title, page = null;
    function txt(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function cards() { return Array.prototype.filter.call(document.querySelectorAll('section.projects > .project'), function (c) { return c.querySelector(':scope > .proj-toggle'); }); }
    function setup(card) {
      if (card.querySelector(':scope > .proj-toggle') || card.closest('#education') || !card.id) return;
      var body = card.querySelectorAll(':scope > div:not(.edit-tools)')[1]; if (!body) return;
      // the card shows the project's short summary (.card-summary); without one, the first full paragraph
      var summary = body.querySelector(':scope > .card-summary') || Array.prototype.find.call(body.querySelectorAll(':scope > p'), function (p) {
        var t = p.textContent.trim(); return t && !/:$/.test(t) && !p.classList.contains('quiet');
      });
      if (!summary) return;
      summary.classList.add('proj-summary');
      var fig = body.querySelector(':scope > figure'); if (fig) fig.classList.add('proj-thumb');
      var pill = card.querySelector('dd .pill'); if (pill) pill.parentNode.classList.add('proj-status');
      var btn = document.createElement('a');
      btn.className = 'proj-toggle'; btn.href = '#' + card.id; btn.textContent = 'View project';
      card.appendChild(btn);
      card.classList.add('is-collapsed');
    }
    // Keep each section's grid even: with an odd number of cards, one card is tall (two rows)
    // beside the others; pictures show on the tall card, or on a pair only when both have one.
    function layout(sec) {
      var list = Array.prototype.filter.call(sec.children, function (c) { return c.classList.contains('is-collapsed'); });
      list.forEach(function (c) { c.classList.remove('is-tall', 'show-thumb'); });
      var n = list.length; if (!n) return;
      var withPic = list.filter(function (c) { return c.querySelector('.proj-thumb'); });
      if (n === 1) { list[0].classList.add('show-thumb'); return; }
      if (n % 2) {
        var tall = withPic[0] || list[0];
        tall.classList.add('is-tall', 'show-thumb');
      } else if (withPic.length === n) list.forEach(function (c) { c.classList.add('show-thumb'); });
    }
    function init() {
      Array.prototype.forEach.call(document.querySelectorAll('section.projects > .project'), setup);
      Array.prototype.forEach.call(document.querySelectorAll('section.projects'), layout);
    }

    // the side column of a project page: back link, the page's parts, and (below) the next project
    function buildPage(card) {
      var side = document.createElement('nav'); side.className = 'proj-side'; side.setAttribute('aria-label', 'Project');
      var html = '<a class="proj-back" href="#work">← All work</a>';
      var parts = card.querySelectorAll('h4');
      if (parts.length) {
        html += '<ol class="proj-toc"><li><a href="#' + card.id + '" data-part="top">Overview</a></li>';
        Array.prototype.forEach.call(parts, function (h, i) { html += '<li><a href="#' + card.id + '" data-part="' + i + '">' + txt(h) + '</a></li>'; });
        html += '</ol>';
      }
      side.innerHTML = html;
      card.insertBefore(side, card.firstChild);
      var sec = card.closest('section'), tag = document.createElement('p');
      tag.className = 'proj-kicker'; tag.textContent = txt(sec && sec.querySelector('h2'));
      var h3 = card.querySelector('h3'); h3.parentNode.insertBefore(tag, h3);
      var list = cards(), i = list.indexOf(card), next = list[(i + 1) % list.length];
      if (next && next !== card) {
        var n = document.createElement('a'); n.className = 'proj-next'; n.href = '#' + next.id;
        n.innerHTML = '<span>Next project</span>' + txt(next.querySelector('h3')) + ' →';
        card.appendChild(n);
      }
    }
    function clearPage() {
      if (!page) return;
      Array.prototype.forEach.call(page.querySelectorAll('.proj-side, .proj-kicker, .proj-next'), function (n) { n.remove(); });
      page.classList.remove('is-page'); page.classList.add('is-collapsed');
      document.body.classList.remove('project-page'); document.title = TITLE_HOME;
      page = null;
    }
    // called by the view switcher for every address; returns true when it showed a project page
    window.projectRoute = function (id) {
      var card = id ? document.getElementById(id) : null;
      if (card && card.matches('section.projects > .project.is-collapsed, section.projects > .project.is-page') && !document.body.classList.contains('editing')) {
        if (page !== card) {
          clearPage();
          page = card; card.classList.remove('is-collapsed'); card.classList.add('is-page');
          document.body.classList.add('project-page'); buildPage(card);
          document.title = txt(card.querySelector('h3')).split(':')[0] + ' | Zhihanna Liu';
        }
        window.scrollTo(0, 0);
        return true;
      }
      if (page) {
        var back = page; clearPage();
        if (!id || id === 'work') { requestAnimationFrame(function () { back.scrollIntoView({ block: 'center' }); }); return true; }
      }
      return false;
    };
    document.addEventListener('click', function (e) {
      if (document.body.classList.contains('editing')) return;
      var part = e.target.closest('.proj-toc a');
      if (part) {   // jump within the project page without changing the address
        e.preventDefault(); e.stopPropagation();
        var k = part.getAttribute('data-part');
        if (k === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
        else page.querySelectorAll('h4')[+k].scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      var card = e.target.closest('.project.is-collapsed');   // a click anywhere on a card opens its page
      if (card && !e.target.closest('a, button, video, summary')) card.querySelector('.proj-toggle').click();
    }, true);
    init();
    // projects added in the editor become cards once editing ends; editing shows the home page
    new MutationObserver(function () {
      if (document.body.classList.contains('editing')) clearPage(); else init();
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  })();

  /* ---------- film photo stack (Contact) ----------
     The photos sit in a pile; clicking sends the top one flying off and back to
     the bottom. The order lives in --k (0 = top). */
  (function () {
    var btn = document.querySelector('.photo-stack .stack'); if (!btn) return;
    var imgs = Array.prototype.slice.call(btn.querySelectorAll('img'));
    var count = document.querySelector('.stack-count'), top = 0, busy = false;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function order() {
      imgs.forEach(function (im, i) { im.style.setProperty('--k', String((i - top + imgs.length) % imgs.length)); });
      if (count) count.textContent = (top + 1) + ' / ' + imgs.length;
      btn.setAttribute('aria-label', 'Film photo ' + (top + 1) + ' of ' + imgs.length + ': ' + imgs[top].alt + ' Show the next photo.');
    }
    btn.addEventListener('click', function () {
      if (busy || document.body.classList.contains('editing')) return;
      var leaving = imgs[top];
      function next() { leaving.classList.remove('leaving'); top = (top + 1) % imgs.length; order(); busy = false; }
      if (reduce) { next(); return; }
      busy = true; leaving.classList.add('leaving');
      setTimeout(next, 320);
    });
    order();
  })();

  /* ---------- top bar ----------
     The bar stays at the top; its height is shared with the CSS (so the scroll
     story and anchors sit below it), and the tab for the section you are
     reading is highlighted. */
  (function () {
    var bar = document.querySelector('.masthead'); if (!bar) return;
    var nav = bar.querySelector('nav'), root = document.documentElement;
    function setHeight() { root.style.setProperty('--bar-h', bar.offsetHeight + 'px'); }
    setHeight();
    window.addEventListener('resize', setHeight);
    if (window.ResizeObserver) new ResizeObserver(setHeight).observe(bar);
    var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]'));
    function link(id) { return nav.querySelector('a[href="#' + id + '"]'); }
    function activate(a) {
      links.forEach(function (l) { l.classList.toggle('is-active', l === a); });
      if (a && nav.scrollWidth > nav.clientWidth) {            // keep the active tab in view on phones
        var left = a.offsetLeft - nav.offsetLeft, right = left + a.offsetWidth;
        if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: left - 16, behavior: 'smooth' });
      }
    }
    // About and Contact light up on their own pages (About also in the scrapbook);
    // Work lights up on a project page, and on the home page once the work is in view
    var home = document.getElementById('top'), work = document.getElementById('work'), queued = false;
    function update() {
      queued = false;
      var c = document.body.classList, a = null;
      if ((home && home.hidden) || c.contains('view-about')) a = link('about');
      else if (c.contains('view-contact')) a = link('contact');
      else if (c.contains('project-page')) a = link('work');
      else if (work && work.getBoundingClientRect().top < window.innerHeight * 0.5) a = link('work');
      activate(a);
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    new MutationObserver(queue).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (home) new MutationObserver(queue).observe(home, { attributes: true, attributeFilter: ['hidden'] });
    update();
  })();

  (function () {
    var portfolio = document.getElementById('top');
    var scrapbook = document.getElementById('scrapbook-view');
    var navScrap = document.getElementById('nav-hobbies');
    var TITLE_HOME = document.title;
    document.documentElement.classList.add('views-on');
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
        if (!scrapbook.open) return;
        if (e.key === 'ArrowLeft') flip.flipPrev();
        if (e.key === 'ArrowRight') flip.flipNext();
      });
      function refit() { fit(); try { flip.update(); } catch (e) {} update(); }
      window.addEventListener('resize', function () { if (scrapbook.open) setTimeout(refit, 100); });
      if (window.ResizeObserver) new ResizeObserver(function () { if (scrapbook.open) refit(); }).observe(wrapEl);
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


    // The scrapbook opens as a pop-up over the About page (#scrapbook); closing it goes back to #hobbies
    scrapbook.querySelector('.popup-close').addEventListener('click', function () { scrapbook.close(); });
    scrapbook.addEventListener('click', function (e) { if (e.target === scrapbook || e.target.classList.contains('scrap-inner')) scrapbook.close(); });
    scrapbook.addEventListener('close', function () {
      document.title = 'About | Zhihanna Liu';
      if (hashId() === 'scrapbook') { try { history.replaceState(null, '', '#hobbies'); } catch (e) {} }
    });
    function show(id) {
      var showScrapbook = id === 'scrapbook';
      if (!showScrapbook && scrapbook.open) scrapbook.close();
      if (showScrapbook) {
        if (!document.body.classList.contains('view-about')) show('hobbies');   // the About page sits behind it
        if (!scrapbook.open) { if (scrapbook.showModal) scrapbook.showModal(); else scrapbook.setAttribute('open', ''); }
        document.title = 'Scrapbook | Zhihanna Liu';
        if (!flip && !bookFailed) {
          try { buildBook(); }
          catch (err) { bookFailed = true; showList(true, 'The flip book could not start in this browser, so all the spreads are shown below.'); }
        } else if (flip) { bookUpdate(); setTimeout(bookUpdate, 150); }
      } else {
        // the home page (clouds, then the work), About and Contact are separate pages
        var el = id && id !== 'edit' && id !== 'top' ? document.getElementById(id) : null;
        var view = el && el.closest('#about') ? 'about' : el && el.closest('#contact') ? 'contact' : 'home';
        document.body.classList.toggle('view-about', view === 'about');
        document.body.classList.toggle('view-contact', view === 'contact');
        if (window.projectRoute && window.projectRoute(id)) return;   // a project opens on its own page
        document.title = view === 'about' ? 'About | Zhihanna Liu' : view === 'contact' ? 'Contact | Zhihanna Liu' : TITLE_HOME;
        if (!el || id === 'about' || id === 'contact') window.scrollTo(0, 0); else el.scrollIntoView();
        if (window.storyReset) window.storyReset();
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
        if (!e.target.closest('img, video, button, .popup-content')) close();
      });
      dlg.addEventListener('close', function () { if (onClose) onClose(); });
    }
    // "Show the mechanisms": a still copy of the drawing, as it is right now, with the
    // numbered callouts, next to the list of what each mechanism does
    var holder = document.getElementById('mech-diagram'), scene = document.getElementById('scene');
    wire('mechpop', 'mech-toggle', function () {
      if (!holder || !scene) return;
      var copy = scene.cloneNode(true);
      copy.removeAttribute('id');
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); });
      copy.classList.add('show-mech');
      copy.setAttribute('aria-label', 'The automaton with its five mechanisms numbered 1 to 5, matching the list.');
      holder.innerHTML = ''; holder.appendChild(copy);
    }, function () { if (holder) holder.innerHTML = ''; });
    var v = document.getElementById('automaton-video');
    wire('filmpop', 'film-open');   // the camera on About opens the film photo stack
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
