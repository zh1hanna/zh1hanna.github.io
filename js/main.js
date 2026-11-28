/* Zhihanna Liu — site scripts (plain JavaScript, no build step).
   1. hand-crank automaton   2. scroll story   3. crumpling paper (WebGL)
   4. home <-> scrapbook views   5. pop-ups   6. page editor loader                          */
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
    // the scroll story turns the crank too (only while the animation is playing)
    window.automatonNudge = function (d) { if (playing && !reducedMotion) { angle += d; pose(angle); } };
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

  /* ---------- scroll story ----------
     The intro is a tall block with a pinned stage. As you scroll through it,
     each .story-frame fades, un-blurs and rises into place, then drifts out
     as the next one arrives; the automaton "wakes up" (sharpens and grows) and
     its crank turns with the scroll. Off for reduced motion and without JS. */
  (function () {
    var story = document.getElementById('story');
    if (!story || !window.requestAnimationFrame) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var frames = Array.prototype.slice.call(story.querySelectorAll('.story-frame'));
    var visual = story.querySelector('.story-visual');
    var scene = document.getElementById('scene'), mechBtn = document.getElementById('mech-toggle');
    var N = frames.length, target = 0, current = 0, lastP = 0, raf = null, on = false;

    function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function ease(t) { t = clamp(t); return t * t * (3 - 2 * t); }          // smoothstep

    function measure() {
      var r = story.getBoundingClientRect(), span = story.offsetHeight - window.innerHeight;
      target = span > 0 ? clamp(-r.top / span) : 0;
    }

    function paint(p) {
      var pos = p * (N - 0.5);                     // which frame we are on (fractional)
      frames.forEach(function (f, i) {
        var t = pos - i + 0.5;                     // 0..1 is this frame's turn
        var inn = i === 0 ? 1 : ease(t / 0.35);
        var out = i === N - 1 ? 0 : ease((t - 0.7) / 0.3);
        var o = inn * (1 - out);
        f.style.setProperty('--o', o.toFixed(3));
        f.style.setProperty('--y', ((1 - inn) * 36 - out * 36).toFixed(1) + 'px');
        f.style.setProperty('--b', ((1 - o) * 8).toFixed(2) + 'px');
        f.classList.toggle('is-off', o < 0.02);
      });
      // the name card crumples into a paper ball and rolls away (js: paper module)
      var paper = story.classList.contains('paper-on') && window.paperCrumple;
      if (paper) window.paperCrumple(ease((pos - 0.06) / 0.5), ease((pos - 0.5) / 0.35));
      // the automaton sharpens and grows (behind the paper, it appears as the sheet balls up)
      var wake = paper ? ease((pos - 0.35) / 0.55) : ease(pos / 1.1);
      visual.style.setProperty('--vs', (0.82 + 0.18 * wake).toFixed(3));
      visual.style.setProperty('--vb', ((1 - wake) * 5).toFixed(2) + 'px');
      visual.style.setProperty('--vo', ((paper ? 0 : 0.4) + (paper ? 1 : 0.6) * wake).toFixed(3));
      // the mechanism callouts appear during their own frame (or when switched on)
      var mechFrame = frames.findIndex(function (f) { return f.hasAttribute('data-mech'); });
      var inMech = mechFrame > -1 && Math.abs(pos - mechFrame) < 0.55;
      scene.classList.toggle('show-mech', inMech || mechBtn.getAttribute('aria-pressed') === 'true');
      // scrolling turns the crank: three full turns across the whole story
      if (window.automatonNudge) window.automatonNudge((p - lastP) * Math.PI * 6);
      lastP = p;
    }

    function loop() {
      current += (target - current) * 0.12;        // ease toward the scroll position for a soft glide
      if (Math.abs(target - current) < 0.0005) current = target;
      paint(current);
      raf = current === target ? null : requestAnimationFrame(loop);
    }
    function kick() { measure(); if (!raf) raf = requestAnimationFrame(loop); }

    function enable() {
      on = true;
      document.documentElement.classList.add('story-on');
      story.style.setProperty('--frames', N);
      measure(); current = target; lastP = current; paint(current);
      window.addEventListener('scroll', kick, { passive: true });
      window.addEventListener('resize', kick);
    }
    function disable() {
      on = false;
      document.documentElement.classList.remove('story-on');
      window.removeEventListener('scroll', kick); window.removeEventListener('resize', kick);
      frames.concat([visual, story]).forEach(function (el) { el.removeAttribute('style'); el.classList.remove('is-off'); });
      scene.classList.toggle('show-mech', mechBtn.getAttribute('aria-pressed') === 'true');
    }
    window.storyRepaint = function () { if (on) paint(current); };
    function sync() { if (reduce.matches) { if (on) disable(); } else if (!on) enable(); }
    if (reduce.addEventListener) reduce.addEventListener('change', sync);
    sync();

    // the scroll position at which frame i is fully in view
    function frameY(i) {
      var span = story.offsetHeight - window.innerHeight;
      return story.getBoundingClientRect().top + window.pageYOffset + span * (i / (N - 0.5));
    }
    // keyboard users: focusing something in a hidden frame scrolls the story to that frame
    story.addEventListener('focusin', function (e) {
      if (!on) return;
      var f = e.target.closest('.story-frame'); if (f) window.scrollTo(0, frameY(frames.indexOf(f)));
    });
    // "Show the mechanisms" glides to the frame with the legend; "Hide" just turns the callouts off
    mechBtn.addEventListener('click', function () {
      if (!on) return;
      var i = frames.findIndex(function (f) { return f.hasAttribute('data-mech'); });
      if (mechBtn.getAttribute('aria-pressed') === 'true' && i > -1) window.scrollTo({ top: frameY(i), behavior: 'smooth' });
      else kick();
    });
  })();

  /* ---------- crumpling paper (WebGL, no libraries) ----------
     Draws the intro name card as a sheet of paper on a <canvas>. The scroll
     story calls window.paperCrumple(c, exit): c = 0 is a flat sheet, c = 1 a
     wadded paper ball; exit (0..1) rolls the ball away. The sheet is a grid of
     triangles: creases come from overlapping triangle waves (straight folds,
     like real paper), and the ball shape from wrapping the square onto a
     sphere (octahedral mapping), so the edges tuck behind. */
  (function () {
    var story = document.getElementById('story');
    var card = story && story.querySelector('.frame-name');
    var gem = card && card.querySelector('.story-gem img');
    if (!card || !gem || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'story-paper'; canvas.setAttribute('aria-hidden', 'true');
    var gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!gl) return;                                   // no WebGL2: the name card just fades instead

    var VS = '#version 300 es\n' +
      'in vec2 aUV;\n' +
      'uniform float uC, uAspect, uView, uSpin;\n' +
      'uniform vec2 uShift; uniform float uScale;\n' +
      'uniform mat4 uProj;\n' +
      'out vec2 vUV; out vec3 vPos;\n' +
      'float tri(float x) { return abs(fract(x) - 0.5) * 2.0 - 0.5; }\n' +
      'float creases(vec2 p) {\n' +
      '  float h = 0.0;\n' +
      '  for (int k = 0; k < 14; k++) {\n' +
      '    float fk = float(k);\n' +
      '    float a = fk * 2.399 + 0.7;\n' +                       // golden-angle spread of fold directions
      '    vec2 d = vec2(cos(a), sin(a));\n' +
      '    float freq = 0.9 + mod(fk * 1.37, 2.6);\n' +
      '    h += tri(dot(p, d) * freq + fk * 0.31) / freq;\n' +
      '  }\n' +
      '  return h;\n' +
      '}\n' +
      'vec3 octa(vec2 q) {\n' +                                   // square [-1,1]^2 onto a sphere
      '  vec3 n = vec3(q, 1.0 - abs(q.x) - abs(q.y));\n' +
      '  if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * sign(n.xy);\n' +
      '  return normalize(n);\n' +
      '}\n' +
      'mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); }\n' +
      'mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }\n' +
      'void main() {\n' +
      '  vUV = aUV;\n' +
      '  vec2 q = aUV * 2.0 - 1.0;\n' +
      '  vec3 flat3 = vec3(q * vec2(uAspect, 1.0) * 0.5, 0.0);\n' +
      '  float c = uC;\n' +
      '  float h = creases(q * 1.5);\n' +
      // midway the sheet buckles: crease height grows, the sheet bows and shrinks
      '  float buckle = sin(3.14159 * min(c * 1.25, 1.0));\n' +
      '  vec3 sheet = flat3 * mix(1.0, 0.7, c);\n' +
      '  sheet.z += h * (0.035 + 0.035 * c) * buckle + (1.0 - dot(q, q)) * 0.1 * c;\n' +
      '  vec3 ball = octa(q) * 0.3 * (1.0 + creases(q * 2.6) * 0.1);\n' +
      '  float w = smoothstep(0.35, 1.0, c);\n' +
      '  vec3 p = mix(sheet, ball, w);\n' +
      '  p = rotX(-0.25 * c + uSpin * 0.4) * rotY(0.6 * c + uSpin) * p;\n' +
      '  p.xy = p.xy * uScale + uShift;\n' +
      '  vPos = p;\n' +
      '  gl_Position = uProj * vec4(p - vec3(0.0, 0.0, uView), 1.0);\n' +
      '}\n';
    var FS = '#version 300 es\n' +
      'precision highp float;\n' +
      'in vec2 vUV; in vec3 vPos;\n' +
      'uniform sampler2D uTex; uniform float uC, uAlpha;\n' +
      'out vec4 o;\n' +
      'void main() {\n' +
      '  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));\n' +   // flat facets, like creased paper
      '  if (!gl_FrontFacing) n = -n;\n' +
      '  vec3 L = normalize(vec3(-0.45, 0.6, 0.75));\n' +
      '  float diff = max(dot(n, L), 0.0);\n' +
      '  float light = mix(1.0, 0.74 + 0.34 * diff, smoothstep(0.0, 0.2, uC));\n' +
      '  vec3 front = texture(uTex, vUV).rgb;\n' +
      '  vec3 back = vec3(0.97, 0.96, 0.93);\n' +
      '  vec3 col = (gl_FrontFacing ? front : back) * light;\n' +
      '  o = vec4(col * uAlpha, uAlpha);\n' +
      '}\n';

    function sh(type, src) {
      var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    }
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { return; }
    gl.useProgram(prog);
    var U = {}; ['uC', 'uAspect', 'uView', 'uSpin', 'uShift', 'uScale', 'uProj', 'uTex', 'uAlpha'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    // sheet: a grid of triangles
    var ASPECT = 1.5, GX = 120, GY = 80, uv = [], idx = [];
    for (var y = 0; y <= GY; y++) for (var x = 0; x <= GX; x++) uv.push(x / GX, y / GY);
    for (y = 0; y < GY; y++) for (x = 0; x < GX; x++) {
      var a = y * (GX + 1) + x, b = a + 1, c2 = a + GX + 1, d = c2 + 1;
      idx.push(a, b, d, a, d, c2);
    }
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aUV'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(idx), gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // the printed side of the sheet: paper, a poster-style label, and the gem name
    function makeTexture() {
      var W = 2048, H = Math.round(W / ASPECT), t = document.createElement('canvas'); t.width = W; t.height = H;
      var x = t.getContext('2d');
      x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, W, H);
      for (var i = 0; i < 9000; i++) {                // paper grain
        x.fillStyle = 'rgba(46,53,36,' + (Math.random() * 0.05).toFixed(3) + ')';
        x.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      var mono = getComputedStyle(document.body).getPropertyValue('--font-mono') || 'monospace';
      x.fillStyle = '#5E6650'; x.font = '500 34px ' + mono; x.textBaseline = 'top';
      x.fillText('[ WELCOME! MY NAME IS ]', 110, 110);
      x.strokeStyle = 'rgba(94,102,80,0.6)'; x.setLineDash([10, 10]); x.lineWidth = 2;
      x.beginPath(); x.moveTo(110, 170); x.lineTo(760, 170); x.stroke(); x.setLineDash([]);
      var gw = W * 0.8, gh = gw * gem.naturalHeight / gem.naturalWidth;
      x.drawImage(gem, (W - gw) / 2, (H - gh) / 2 + 20, gw, gh);
      x.textAlign = 'right'; x.fillText('SCROLL TO CRUMPLE ↓', W - 110, H - 150);
      var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.uniform1i(U.uTex, 0);
    }

    var state = { c: 0, exit: 0 }, ready = false;
    function persp(fovy, aspect, near, far) {
      var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
      return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    }
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    function draw() {
      if (!ready) return;
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      var aspect = r.width / r.height, fov = 0.6;
      // fit the flat sheet to ~88% of the canvas width (or height on tall screens)
      var dist = Math.max((ASPECT * 0.5 / 0.88) / (Math.tan(fov / 2) * aspect), (0.5 / 0.8) / Math.tan(fov / 2));
      var e = state.exit;
      gl.uniform1f(U.uC, state.c);
      gl.uniform1f(U.uAspect, ASPECT);
      gl.uniform1f(U.uView, dist);
      gl.uniform1f(U.uSpin, e * 2.4);
      var halfW = Math.tan(fov / 2) * dist * aspect;            // half the visible width, in scene units
      gl.uniform2f(U.uShift, e * (halfW + 0.45), e * 0.3);       // the ball tosses away, up and off to the right
      gl.uniform1f(U.uScale, 1 - e * 0.55);
      gl.uniform1f(U.uAlpha, 1 - Math.max(0, (e - 0.6) / 0.4));
      gl.uniformMatrix4fv(U.uProj, false, persp(fov, aspect, 0.1, 20));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    }

    function start() {
      try { makeTexture(); } catch (e) { return; }
      card.parentNode.insertBefore(canvas, card);
      story.classList.add('paper-on');
      ready = true; resize(); draw();
      window.addEventListener('resize', function () { resize(); draw(); });
      window.paperCrumple = function (c, exit) { state.c = c; state.exit = exit; draw(); };
      if (window.storyRepaint) window.storyRepaint();
    }
    // wait for the gem image and the mono font so the printed sheet looks right
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var imgReady = gem.complete && gem.naturalWidth ? Promise.resolve() : new Promise(function (res) { gem.addEventListener('load', res, { once: true }); gem.addEventListener('error', res, { once: true }); });
    Promise.all([fontsReady, imgReady]).then(function () { if (gem.naturalWidth) start(); });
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
