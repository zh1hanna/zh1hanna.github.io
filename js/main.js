/* Zhihanna Liu — site scripts (plain JavaScript, no build step).
   1. home dot sky   2. scroll story (parting clouds)
   3. top bar (sticky tabs)  4. home <-> scrapbook views   5. pop-ups
   6. page editor loader */
(function () {
  'use strict';

  // The part of the address after "#", decoded ("" when there is none)
  function hashId() { try { return decodeURIComponent(location.hash.replace(/^#/, '')); } catch (e) { return ''; } }

  /* ---------- home: the dot sky ----------
     The halftone sky picture redrawn on the graphics card from small round dots, each
     taking the colour of the ink under it and sized to match it, so it looks like the
     picture. Where the pointer passes, the dots turn into little characters of the same
     tone (0s and 1s) for a moment, then fade back into dots. The dots sit on the page's graph paper:
     five to a square, one on every grid crossing, fixed to the grid as the picture scrolls
     through them. The sky itself is solid; only along its bottom edge does it thin out to
     the crossing dots and then the plain grid. Once you start scrolling the picture pans
     slowly and the light dots in the clouds twinkle; before that it is still. Still for
     reduced motion; paused when hidden. */
  (function () {
    var cv = document.getElementById('hero-sky'); if (!cv) return;
    var stage = cv.parentElement, still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = cv.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true }); if (!gl) return;
    var CS = 4.8, K = 3;   /* dot spacing in px; padding cells left of / above the screen */
    /* the characters, lightest to darkest */
    var CHARS = '.:-01010';
    var vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    /* how recently the pointer passed each pair of dots, kept in a small picture with one
       pixel per 2x2 dots: full where it is, fading quickly behind it */
    var simFs = ['precision highp float;',
      'uniform sampler2D st;uniform vec2 n;uniform vec4 seg;uniform float on,rel;',
      'void main(){',
      '  vec2 ij=gl_FragCoord.xy-.5;float h=texture2D(st,(ij+.5)/n).r*rel;',
      '  if(on>.5){',
      '    vec2 ab=seg.zw-seg.xy;float l=dot(ab,ab);float k=l>0.?clamp(dot(ij-seg.xy,ab)/l,0.,1.):0.;',
      '    float r=length(ij-(seg.xy+ab*k));h=max(h,1.-smoothstep(2.,4.6,r));',
      '  }',
      '  gl_FragColor=vec4(h,0.,0.,1.);',
      '}'].join('\n');
    var fs = ['precision highp float;',
      'uniform sampler2D tex,st,gly;uniform vec2 res,img,vo,n;uniform float t,dpr,ft;',
      'float h(vec2 c){c=mod(c,4096.);return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}',
      'vec2 off;float s,pan;vec2 sz;',
      /* the ink under a point: its average colour, darkest colour and tone 0-1 */
      'vec3 ink(vec2 ctr,float w,out vec3 dk,out float A){',
      '  vec3 avg=vec3(0.);dk=vec3(1.);',
      '  for(int i=0;i<3;i++)for(int j=0;j<3;j++){',
      '    vec2 o=(vec2(float(i),float(j))-1.)*w/3.;',
      '    vec3 c=texture2D(tex,clamp((ctr+o)/s/img,0.,1.)).rgb;avg+=c;',
      '    if(dot(c,vec3(.3,.59,.11))<dot(dk,vec3(.3,.59,.11)))dk=c;}',
      '  avg/=9.;',
      '  float la=dot(vec3(1.)-avg,vec3(.3,.59,.11)),ld=max(dot(vec3(1.)-dk,vec3(.3,.59,.11)),.001);',
      '  A=clamp(la/ld,0.,1.);return avg;}',
      'void main(){',
      '  vec2 px=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;sz=res/dpr;',
      '  s=max(sz.x/img.x,sz.y/img.y)*1.3;',
      '  off=vec2((sz.x-img.x*s)*.5,(sz.y-img.y*s)*.4);',
      '  pan=sz.x*.05*sin(t*.04);',
      '  float cs=' + CS.toFixed(1) + ';vec2 v=px+vo;',
      '  vec2 cell=floor((v-23.5)/cs+.5);vec2 cv=cell*cs+23.5;',
      '  float y=(cv.y-vo.y)/sz.y;float F=1.-smoothstep(.86,.98,y);',
      '  float wa=1.-smoothstep(.86,.98,(v.y-vo.y)/sz.y);',
      /* a pair of dots each way makes one character cell */
      '  vec2 blk=floor((cell+' + (2 * K).toFixed(1) + ')/2.);',
      '  float heat=texture2D(st,(blk+.5)/n).r;',
      '  float hb=h(blk+floor(ft));',
      '  vec3 col;float a;',
      '  if(heat*F>.25+.5*h(blk)){',
      '    vec2 bc=(blk*2.-' + (2 * K).toFixed(1) + '+.5)*cs+23.5;',
      '    vec3 dk;float A;ink(bc-vo-off-vec2(pan,0.),cs*2.,dk,A);A=pow(A,.75);',
      '    vec2 q=(v-(bc-cs))/(cs*2.);',
      '    col=dk;',
      '    float gi=floor(clamp(A+(hb-.5)*.35,0.,.999)*8.);',
      '    a=A<.04?0.:texture2D(gly,vec2((gi+q.x)/8.,q.y)).a;',
      '  }else{',
      '    vec3 dk;float A;ink(cv-vo-off-vec2(pan,0.),cs,dk,A);',
      '    float ph=h(cell)*6.2832;',
      '    float lum=dot(texture2D(tex,clamp((cv-vo-off-vec2(pan,0.))/s/img,0.,1.)).rgb,vec3(.3,.59,.11));',
      '    float edge=smoothstep(.68,.88,lum)*smoothstep(.005,.03,A);',
      '    float tw=sin(t*1.8+ph);tw=sign(tw)*pow(abs(tw),2.);',
      '    A=clamp(A+edge*.45*tw,0.,1.)*F;',
      '    vec2 m=mod(cell,5.);float node=step(m.x,.5)*step(m.y,.5);',
      '    float g=node*.5*smoothstep(.84,.92,y)*(1.-smoothstep(.96,1.,y));',
      '    col=A>=g?dk:vec3(.18,.416,.62);float k=max(A,g);',
      '    float r=cs*.42*sqrt(k);float d=length(v-cv);',
      '    a=clamp((r-d)*dpr+.5,0.,1.);',
      '  }',
      '  gl_FragColor=vec4(col*a+vec3(.957,.973,.988)*wa*(1.-a),a+wa*(1.-a));',
      '}'].join('\n');
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    function prog(f) { var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) ? p : null; }
    var pr = prog(fs), sim = prog(simFs);
    if (!pr || !sim) return;   // fall back to the still picture
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    [pr, sim].forEach(function (p) { var l = gl.getAttribLocation(p, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); });
    function U(p, n) { return gl.getUniformLocation(p, n); }
    function texOpts(filter) { [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); }); }
    /* the characters, drawn once into a small picture, 8 across */
    function glyphs() {
      var G = 48, c = document.createElement('canvas'); c.width = G * 8; c.height = G;
      var x = c.getContext('2d'); x.fillStyle = '#000'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '500 ' + Math.round(G * 0.9) + 'px "DM Mono", ui-monospace, Menlo, monospace';
      CHARS.split('').forEach(function (ch, i) { x.fillText(ch, (i + 0.5) * G, 0.54 * G); });
      var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, t); texOpts(gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.useProgram(pr); gl.uniform1i(U(pr, 'gly'), 2);
    }
    /* two copies of the trail picture, drawn back and forth each frame */
    var cols = 0, rows = 0, bufs = [], cur = 0;
    function grid() {
      cols = Math.ceil(window.innerWidth / CS / 2) + K + 3; rows = Math.ceil(window.innerHeight / CS / 2) + K + 3;
      bufs.forEach(function (b) { gl.deleteTexture(b.t); gl.deleteFramebuffer(b.f); });
      bufs = [0, 1].map(function () {
        var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); texOpts(gl.NEAREST);
        var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return { t: t, f: f };
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    var ptr = null, prev = null, last = 0;
    if (!still) {
      window.addEventListener('pointermove', function (e) { var b = cv.getBoundingClientRect(); ptr = e.clientY >= b.top && e.clientY <= b.bottom ? [e.clientX, e.clientY] : null; }, { passive: true });
      document.addEventListener('pointerleave', function () { ptr = null; });
      window.addEventListener('scroll', function () { prev = null; }, { passive: true });
    }
    function blkOf(p) { return [((p[0] - 23.5) / CS + 2 * K - 0.5) / 2, ((p[1] - 23.5) / CS + 2 * K - 0.5) / 2]; }
    function step(now) {
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      var a = bufs[cur], b = bufs[1 - cur];
      gl.useProgram(sim); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, cols, rows);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a.t); gl.uniform1i(U(sim, 'st'), 1);
      gl.uniform2f(U(sim, 'n'), cols, rows); gl.uniform1f(U(sim, 'rel'), Math.pow(0.5, dt / 0.4));
      gl.uniform1f(U(sim, 'on'), ptr ? 1 : 0);
      if (ptr) { var p1 = blkOf(ptr), p0 = prev ? blkOf(prev) : p1; gl.uniform4f(U(sim, 'seg'), p0[0], p0[1], p1[0], p1[1]); }
      prev = ptr;
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); cur = 1 - cur;
    }
    var raf = 0, ready = false, t0 = -1;   /* the clouds stay still until the first scroll */
    window.addEventListener('scroll', function go() { if (window.scrollY < 2) return; t0 = performance.now(); window.removeEventListener('scroll', go); }, { passive: true });
    function size() { var dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = stage.clientWidth * dpr; cv.height = stage.clientHeight * dpr; gl.useProgram(pr); gl.uniform2f(U(pr, 'res'), cv.width, cv.height); gl.uniform1f(U(pr, 'dpr'), dpr); grid(); }
    function frame(now) {
      step(now);
      var b = cv.getBoundingClientRect();
      gl.useProgram(pr); gl.viewport(0, 0, cv.width, cv.height);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bufs[cur].t);
      gl.uniform2f(U(pr, 'vo'), b.left, b.top); gl.uniform2f(U(pr, 'n'), cols, rows);
      gl.uniform1f(U(pr, 't'), still || t0 < 0 ? 0 : (now - t0) / 1000);
      gl.uniform1f(U(pr, 'ft'), now / 110);   /* the characters flicker about nine times a second */
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = still || document.hidden ? 0 : requestAnimationFrame(frame);
    }
    var pic = new Image(); pic.src = 'images/real/sky-halftone.webp';
    pic.onload = function () {
      var tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); texOpts(gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic);
      gl.useProgram(pr); gl.uniform1i(U(pr, 'tex'), 0); gl.uniform1i(U(pr, 'st'), 1);
      gl.uniform2f(U(pr, 'img'), pic.naturalWidth / 2, pic.naturalHeight / 2);
      glyphs(); if (document.fonts) document.fonts.ready.then(glyphs);
      size(); ready = true; stage.classList.add('sky-live'); raf = requestAnimationFrame(frame);
    };
    if (window.ResizeObserver) new ResizeObserver(function () { if (ready) { size(); if (!raf) frame(performance.now()); } }).observe(stage);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && ready && !still && !raf) { last = 0; raf = requestAnimationFrame(frame); } });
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
      var fig = body.querySelector(':scope > figure:not(.shot):not(.shot-pair):not(.chart):not(.site-embed)'); if (fig) fig.classList.add('proj-thumb');
      var pill = card.querySelector('dd .pill'); if (pill) pill.parentNode.classList.add('proj-status');
      var btn = document.createElement('a');
      btn.className = 'proj-toggle'; btn.href = '#' + card.id; btn.textContent = 'View project: ' + txt(card.querySelector('h3'));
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
      // on the home page, each verb (make, research, write, code) shows the number of the section it opens: 1 to 4
      Array.prototype.forEach.call(document.querySelectorAll('.hero-verbs a[href^="#"]'), function (a, i) {
        if (a.querySelector('.hero-count')) return;
        var lab = document.querySelector(a.getAttribute('href') + ' .section-head .label');
        var n = lab ? parseInt(lab.textContent.replace(/\D/g, ''), 10) || i + 1 : i + 1;
        var c = document.createElement('sup'); c.className = 'hero-count'; c.setAttribute('aria-hidden', 'true'); c.textContent = n;
        a.appendChild(c);
      });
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
          document.body.classList.add('project-page'); buildPage(card); requestAnimationFrame(spy);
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
    // over a project card, a small "VIEW →" label fades in beside the pointer (mouse and trackpad only; decorative, so hidden from screen readers)
    if (window.matchMedia('(pointer: fine)').matches) {
      var lab = document.createElement('div'); lab.className = 'cursor-view'; lab.setAttribute('aria-hidden', 'true'); lab.textContent = 'VIEW →';
      document.body.appendChild(lab); document.documentElement.classList.add('view-cursor');
      var lx = -1, ly = -1;
      var place = function () {
        var el = lx < 0 ? null : document.elementFromPoint(lx, ly);
        var over = el && !document.body.classList.contains('editing') && el.closest('.project.is-collapsed');
        if (over) lab.style.transform = 'translate(' + lx + 'px,' + ly + 'px)';   // placed before it shows, so it appears on the spot
        lab.classList.toggle('on', !!over); document.documentElement.classList.toggle('view-on', !!over);
      };
      document.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return; lx = e.clientX; ly = e.clientY; place(); }, { passive: true });
      window.addEventListener('scroll', place, { passive: true });
      document.documentElement.addEventListener('mouseleave', function () { lx = -1; place(); });
    }
    // the part you are reading darkens in the side list
    var spyQueued = false;
    function spy() {
      spyQueued = false;
      if (!page) return;
      var links = page.querySelectorAll('.proj-toc a'); if (!links.length) return;
      var hs = page.querySelectorAll('h4'), line = window.innerHeight * 0.35, on = 'top';
      Array.prototype.forEach.call(hs, function (h, i) { if (h.getBoundingClientRect().top <= line) on = String(i); });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && hs.length) on = String(hs.length - 1);
      Array.prototype.forEach.call(links, function (a) {
        var is = a.getAttribute('data-part') === on;
        a.classList.toggle('is-on', is);
        if (is) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }
    function queueSpy() { if (!spyQueued) { spyQueued = true; requestAnimationFrame(spy); } }
    window.addEventListener('scroll', queueSpy, { passive: true });
    window.addEventListener('resize', queueSpy);
    window.addEventListener('hashchange', function () { setTimeout(queueSpy, 60); });
    init();
    queueSpy();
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
      s.src = 'js/editor.js?v=20261218s'; s.setAttribute('data-editor', '');
      document.body.appendChild(s);
    }
    window.addEventListener('hashchange', load);
    load();
  })();

})();
