/* Zhihanna Liu — site scripts (plain JavaScript, no build step).
   1. hand-crank automaton   2. scroll story   3. crinkling paper (WebGL)
   4. top bar (sticky tabs)  5. home <-> scrapbook views   6. pop-ups
   7. page editor loader */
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

    var angle = 1.0, playing = true, lastTime = null, scrollDriven = false;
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
      if (playing && !scrollDriven) { angle += dt * speed; pose(angle); }
      requestAnimationFrame(tick);
    }

    pose(angle);
    // In the scroll story, scrolling turns the crank instead of the clock: the story
    // switches on scroll drive and hands over an angle.
    window.automatonScrollDrive = function (on) { scrollDriven = on; lastTime = null; };
    window.automatonSetAngle = function (a) { if (playing && !reducedMotion) { angle = a; pose(angle); } };
    if (!reducedMotion) requestAnimationFrame(tick);   // with reduced motion: one still pose
  })();

  /* ---------- scroll story ----------
     The intro is a tall block with a pinned stage. As you scroll through it,
     each .story-frame fades, un-blurs and rises into place, then drifts out
     as the next one arrives; the automaton "wakes up" (sharpens and grows) and
     scrolling turns its crank, which drives every mechanism. Off for reduced motion and without JS. */
  (function () {
    var story = document.getElementById('story');
    if (!story || !window.requestAnimationFrame) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var frames = Array.prototype.slice.call(story.querySelectorAll('.story-frame'));
    var visual = story.querySelector('.story-visual');
    var realLayer = story.querySelector('.real-layer');
    var N = frames.length, TURNS = 6, target = 0, current = 0, raf = null, on = false;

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
      // the name card crinkles as you scroll, then drifts up and fades (js: paper module)
      var paper = story.classList.contains('paper-on') && window.paperCrinkle;
      if (paper) window.paperCrinkle(ease((pos - 0.04) / 0.5), ease((pos - 0.5) / 0.32));
      // the real-life layer: the sky drifts up a little, the stitched ornaments fade as the paper crinkles
      story.style.setProperty('--sky-y', (-70 * p).toFixed(1) + 'px');
      story.style.setProperty('--deco-o', (0.9 - 0.5 * ease(pos / 0.7)).toFixed(3));
      // the real-life layer belongs to the opening name scene: it fades away with the paper
      var realO = 1 - ease((pos - 0.42) / 0.4);
      story.style.setProperty('--real-o', realO.toFixed(3));
      if (realLayer) realLayer.classList.toggle('is-off', realO < 0.01);
      // the automaton sharpens and grows (behind the paper, it appears as the sheet lifts away)
      var wake = paper ? ease((pos - 0.35) / 0.55) : ease(pos / 1.1);
      visual.style.setProperty('--vs', (0.82 + 0.18 * wake).toFixed(3));
      visual.style.setProperty('--vb', ((1 - wake) * 5).toFixed(2) + 'px');
      visual.style.setProperty('--vo', ((paper ? 0 : 0.4) + (paper ? 1 : 0.6) * wake).toFixed(3));
      // scrolling turns the crank: about one full turn per screen of scrolling,
      // forwards going down and backwards going up (eased along with the story)
      if (window.automatonSetAngle) window.automatonSetAngle(1.0 + p * TURNS * 2 * Math.PI);
    }

    var last = 0;
    function loop(now) {
      var dt = last ? Math.min((now - last) / 1000, 0.1) : 1 / 60; last = now;
      current += (target - current) * (1 - Math.exp(-dt * 8));   // ease toward the scroll position (same feel at any frame rate)
      if (Math.abs(target - current) < 0.0002) current = target;
      paint(current);
      if (current === target) { raf = null; last = 0; } else raf = requestAnimationFrame(loop);
    }
    function kick() { measure(); if (!raf) raf = requestAnimationFrame(loop); }

    function enable() {
      on = true;
      document.documentElement.classList.add('story-on');
      story.style.setProperty('--frames', N);
      if (window.automatonScrollDrive) window.automatonScrollDrive(true);
      measure(); current = target; paint(current);
      window.addEventListener('scroll', kick, { passive: true });
      window.addEventListener('resize', kick);
    }
    function disable() {
      on = false;
      document.documentElement.classList.remove('story-on');
      if (window.automatonScrollDrive) window.automatonScrollDrive(false);
      window.removeEventListener('scroll', kick); window.removeEventListener('resize', kick);
      frames.concat([visual, story]).forEach(function (el) { el.removeAttribute('style'); el.classList.remove('is-off'); });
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
  })();

  /* ---------- crinkling paper (WebGL, no libraries) ----------
     Draws the intro name card as a sheet of paper on a <canvas>. The scroll
     story calls window.paperCrinkle(c, exit): c = 0 is a flat sheet, c = 1 a
     well-crinkled one; exit (0..1) lets it drift up and fade away. The sheet is
     a fine grid of triangles bent along random straight creases. */
  (function () {
    var story = document.getElementById('story');
    var card = story && story.querySelector('.frame-name');
    var gem = card && card.querySelector('.story-gem img');
    if (!card || !gem || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'story-paper'; canvas.setAttribute('aria-hidden', 'true');
    var gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!gl) return;                                   // no WebGL2: the name card just fades instead

    // Real crumpled paper is (nearly) piecewise flat: it never stretches, it
    // only bends along straight creases. So the sheet's height is a sum of
    // "V" bends, a * |distance to a random line|, which gives flat facets with
    // sharp ridges. Many tiny bends make the fine crinkles, a few big ones the
    // main folds; each crease switches on at its own moment as you scroll.
    var FOLDS = 160, folds = new Float32Array(FOLDS * 4), segs = new Float32Array(FOLDS * 4), when = new Float32Array(FOLDS);
    var seed = 7;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var k = 0; k < FOLDS; k++) {
      var big = k < 12, ang = rnd() * Math.PI;
      folds[k * 4] = Math.cos(ang); folds[k * 4 + 1] = Math.sin(ang);
      folds[k * 4 + 2] = (rnd() * 2 - 1) * (big ? 0.6 : 1.1);                          // where the line crosses
      folds[k * 4 + 3] = (rnd() < 0.5 ? -1 : 1) * (big ? 0.1 + rnd() * 0.1 : 0.05 + rnd() * 0.07);
      when[k] = big ? 0.3 + rnd() * 0.45 : rnd() * 0.65;                              // fine crinkles first, soft folds later
      // each crease is a short segment: where along its line it sits, how long it is, and how far its bend reaches
      segs[k * 4] = (rnd() * 2 - 1) * 0.8;
      segs[k * 4 + 1] = big ? 0.35 + rnd() * 0.45 : 0.08 + rnd() * 0.25;
      segs[k * 4 + 2] = big ? 0.12 + rnd() * 0.1 : 0.025 + rnd() * 0.04;
    }

    var VS = '#version 300 es\n' +
      'in vec2 aUV;\n' +
      'uniform float uC, uAspect, uView, uScale;\n' +
      'uniform vec2 uShift;\n' +
      'uniform mat4 uProj;\n' +
      'uniform vec4 uFold[' + FOLDS + ']; uniform vec4 uSeg[' + FOLDS + ']; uniform float uWhen[' + FOLDS + '];\n' +
      'out vec2 vUV; out vec3 vPos; out vec3 vN;\n' +
      'float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\n' +
      'float noise(vec3 x) {\n' +
      '  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);\n' +
      '  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),\n' +
      '             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);\n' +
      '}\n' +
      'mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); }\n' +
      'void main() {\n' +
      '  vUV = aUV;\n' +
      '  vec2 q = aUV * 2.0 - 1.0;\n' +
      '  vec2 p = q * vec2(uAspect, 1.0) * 0.5;\n' +
      '  float c = uC;\n' +
      // creases: the height is a sum of short, local V-bends
      '  float z = 0.0; vec2 grad = vec2(0.0);\n' +
      '  for (int k = 0; k < ' + FOLDS + '; k++) {\n' +
      '    vec4 f = uFold[k]; vec4 g = uSeg[k];\n' +
      '    float d = dot(p, f.xy) - f.z;\n' +                                   // distance across the crease
      '    float t = dot(p, vec2(-f.y, f.x)) - g.x;\n' +                        // position along it
      '    float act = smoothstep(uWhen[k], uWhen[k] + 0.3, c) * smoothstep(g.y, g.y * 0.4, abs(t));\n' +
      '    if (act <= 0.0) continue;\n' +
      // a sharp V at the crease that levels off within g.z of it, so the bend stays local
      '    float ad = sqrt(d * d + 0.00004);\n' +
      '    float v = f.w * act * g.z * (1.0 - exp(-ad / g.z));\n' +
      '    z += v;\n' +
      '    grad += f.w * act * exp(-ad / g.z) * (d / ad) * f.xy;\n' +
      '  }\n' +
      '  vec3 sheet = vec3(p * mix(1.0, 0.95, c), 0.0);\n' +
      // gentle large-scale warp so the outline goes ragged
      '  sheet.xy += (vec2(noise(vec3(p * 2.3, 1.0)), noise(vec3(p * 2.3, 7.0))) - 0.5) * 0.05 * c;\n' +
      '  sheet.z = z * 2.2;\n' +
      '  vec3 pos = sheet;\n' +
      '  mat3 tip = rotX(-0.18 * c);\n' +
      '  pos = tip * pos;\n' +
      '  vN = tip * normalize(vec3(-grad * 2.2 / mix(1.0, 0.95, c), 1.0));\n' +                             // tip back slightly as it crinkles
      '  pos.xy = pos.xy * uScale + uShift;\n' +
      '  vPos = pos;\n' +
      '  gl_Position = uProj * vec4(pos - vec3(0.0, 0.0, uView), 1.0);\n' +
      '}\n';
    var FS = '#version 300 es\n' +
      'precision highp float;\n' +
      'in vec2 vUV; in vec3 vPos; in vec3 vN;\n' +
      'uniform sampler2D uTex; uniform float uC, uAlpha;\n' +
      'out vec4 o;\n' +
      'void main() {\n' +
      '  vec3 n = normalize(vN);\n' +                                 // exact surface direction from the crease maths
      '  if (!gl_FrontFacing) n = -n;\n' +
      // a low light from the upper left picks out every facet; dividing by how a flat
      // sheet would be lit keeps the uncreased paper exactly white
      '  vec3 key = normalize(vec3(-0.7, 0.55, 0.45)), fill = normalize(vec3(0.6, -0.3, 0.75));\n' +
      '  float k = max(dot(n, key), 0.0), f = max(dot(n, fill), 0.0);\n' +
      '  float lit = 0.32 + 0.78 * k + 0.18 * f + 0.06 * (0.5 + 0.5 * n.y);\n' +
      '  float flat0 = 0.32 + 0.78 * key.z + 0.18 * fill.z + 0.03;\n' +
      '  lit = min(lit / flat0, 1.06);\n' +
      '  float light = mix(1.0, lit, smoothstep(0.0, 0.12, uC));\n' +
      '  vec3 front = texture(uTex, vUV).rgb;\n' +
      '  vec3 back = vec3(0.95, 0.945, 0.92);\n' +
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
    var U = {}; ['uC', 'uAspect', 'uView', 'uShift', 'uScale', 'uProj', 'uTex', 'uAlpha', 'uFold', 'uSeg', 'uWhen'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    gl.uniform4fv(U.uFold, folds); gl.uniform4fv(U.uSeg, segs); gl.uniform1fv(U.uWhen, when);

    // sheet: a grid of triangles
    var ASPECT = 1.5, GX = 240, GY = 160, uv = [], idx = [];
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
    // The sheet is landscape on wide screens and portrait on phones (so its
    // small print stays readable); the printed side is drawn for whichever.
    var tex = null;
    function makeTexture() {
      var portrait = ASPECT < 1;
      var W = portrait ? 1400 : 2048, H = Math.round(W / ASPECT), k = portrait ? 1.45 : 1, m = portrait ? 90 : 110;
      var t = document.createElement('canvas'); t.width = W; t.height = H;
      var x = t.getContext('2d');
      x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, W, H);
      for (var i = 0; i < 9000; i++) {                // paper grain
        x.fillStyle = 'rgba(46,53,36,' + (Math.random() * 0.05).toFixed(3) + ')';
        x.fillRect(Math.random() * W, Math.random() * H, 2, 2);
      }
      var mono = getComputedStyle(document.body).getPropertyValue('--font-mono') || 'monospace';
      x.textBaseline = 'top';
      // the poster-style spec sheet, read from the page so it always matches
      var spec = card.querySelector('.spec');
      if (spec) {
        var head = spec.querySelector('.spec-head'), y = m - 10;
        x.font = '500 ' + Math.round(32 * k) + 'px ' + mono; x.fillStyle = '#2E3524';
        var headText = head ? head.textContent.trim().toUpperCase() : '';
        x.fillText(headText, m, y);
        x.strokeStyle = '#5E6650'; x.lineWidth = 2 * k;                   // the little circle after the heading
        x.beginPath(); x.arc(m + x.measureText(headText).width + 30 * k, y + 16 * k, 12 * k, 0, Math.PI * 2); x.stroke();
        y += 52 * k;
        x.strokeStyle = 'rgba(94,102,80,0.6)'; x.setLineDash([10 * k, 10 * k]); x.lineWidth = 2;
        x.beginPath(); x.moveTo(m, y); x.lineTo(Math.min(m + 710 * k, W - m), y); x.stroke(); x.setLineDash([]);
        y += 26 * k; x.font = '400 ' + Math.round(30 * k) + 'px ' + mono; x.fillStyle = '#5E6650';
        var dts = spec.querySelectorAll('dt'), dds = spec.querySelectorAll('dd');
        for (var r = 0; r < dts.length; r++) {
          x.fillText(dts[r].textContent.trim().toUpperCase(), m, y);
          x.fillText((dds[r] ? dds[r].textContent.trim() : '').toUpperCase(), m + 250 * k, y);
          y += 46 * k;
        }
      }
      var gw = W * (portrait ? 0.86 : 0.78), gh = gw * gem.naturalHeight / gem.naturalWidth;
      var gy = portrait ? H * 0.5 : (H - gh) / 2 + 90;
      x.font = '500 ' + Math.round(34 * k) + 'px ' + mono; x.fillStyle = '#5E6650'; x.textAlign = 'center';
      x.fillText('[ WELCOME! MY NAME IS ]', W / 2, gy - 40 * k);
      x.drawImage(gem, (W - gw) / 2, gy, gw, gh);
      x.textAlign = 'right'; x.fillText('SCROLL TO CRINKLE ↓', W - m, H - m - 20 * k);
      if (tex) gl.deleteTexture(tex);
      tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.uniform1i(U.uTex, 0);
    }
    function pickShape() {                              // portrait sheet on tall, narrow screens
      var r = canvas.getBoundingClientRect(), want = r.width && r.width / r.height < 0.9 ? 0.72 : 1.5;
      if (want !== ASPECT) { ASPECT = want; makeTexture(); }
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
      gl.uniform2f(U.uShift, 0, e * 0.35);                         // drifts up as it leaves
      gl.uniform1f(U.uScale, 1 - e * 0.06);
      gl.uniform1f(U.uAlpha, 1 - e);
      gl.uniformMatrix4fv(U.uProj, false, persp(fov, aspect, 0.1, 20));
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0);
    }

    function start() {
      card.parentNode.insertBefore(canvas, card);
      try { pickShape(); if (!tex) makeTexture(); } catch (e) { canvas.remove(); return; }
      story.classList.add('paper-on');
      ready = true; resize(); draw();
      window.addEventListener('resize', function () { pickShape(); resize(); draw(); });
      window.paperCrinkle = function (c, exit) { state.c = c; state.exit = exit; draw(); };
      if (window.storyRepaint) window.storyRepaint();
    }
    // wait for the gem image and the mono font so the printed sheet looks right
    var fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    var imgReady = gem.complete && gem.naturalWidth ? Promise.resolve() : new Promise(function (res) { gem.addEventListener('load', res, { once: true }); gem.addEventListener('error', res, { once: true }); });
    Promise.all([fontsReady, imgReady]).then(function () { if (gem.naturalWidth) start(); });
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
    var map = links.map(function (a) { return { a: a, el: document.getElementById(a.getAttribute('href').slice(1)) }; })
      .filter(function (x) { return x.el; });
    if (!('IntersectionObserver' in window) || !map.length) return;
    function activate(a) {
      links.forEach(function (l) { l.classList.toggle('is-active', l === a); });
      if (a && nav.scrollWidth > nav.clientWidth) {            // keep the active tab in view on phones
        var left = a.offsetLeft - nav.offsetLeft, right = left + a.offsetWidth;
        if (left < nav.scrollLeft || right > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: left - 16, behavior: 'smooth' });
      }
    }
    var seen = {}, held = null, holdTimer = null;
    function atBottom() { return window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 4; }
    function update() {
      if (held) return;                                       // a tab was just clicked: keep it lit until the page settles
      var hit = null;
      if (atBottom()) hit = map[map.length - 1];              // the last section is short and never reaches the middle band
      else map.forEach(function (x) { if (seen[x.el.id]) hit = hit || x; });
      activate(hit ? hit.a : null);
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id] = en.isIntersecting; });
      update();
    }, { rootMargin: '-35% 0px -60% 0px' });
    map.forEach(function (x) { io.observe(x.el); });
    // light the clicked tab straight away, and hold it while the page glides there
    nav.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || links.indexOf(a) < 0) return;
      held = a; activate(a);
      clearTimeout(holdTimer); holdTimer = setTimeout(release, 1500);
    });
    function release() { held = null; update(); }
    window.addEventListener('scroll', function () {
      if (held) { clearTimeout(holdTimer); holdTimer = setTimeout(release, 250); }   // release once scrolling stops
      else if (atBottom()) update();
    }, { passive: true });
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
        if (el) el.scrollIntoView(); else if (!id || id === 'top') window.scrollTo(0, 0);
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
