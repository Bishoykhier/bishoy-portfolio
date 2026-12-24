/* ---------------------------------------------------------------
   Bishoy Khier — portfolio behaviour
   Vanilla JS. No dependencies, no build step.
   --------------------------------------------------------------- */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(pointer: fine)').matches;

  /* ---------------------------------------------------------------
     1. Preloader
     --------------------------------------------------------------- */
  (function preloader() {
    var box = doc.getElementById('preloader');
    var count = doc.getElementById('preloader-count');
    var bar = doc.getElementById('preloader-bar');
    if (!box) return;

    function finish() {
      if (box.classList.contains('is-done')) return;
      box.classList.add('is-done');
      root.classList.add('is-ready');
      setTimeout(function () { root.classList.add('is-settled'); }, 1600);
      setTimeout(function () {
        if (box.parentNode) box.parentNode.removeChild(box);
      }, 1300);
    }

    if (reduce) {
      if (bar) bar.style.transform = 'scaleX(1)';
      if (count) count.textContent = '100';
      finish();
      return;
    }

    var start = performance.now();
    var DURATION = 1250;

    function tick(now) {
      var t = Math.min(1, (now - start) / DURATION);
      var eased = 1 - Math.pow(1 - t, 3);
      if (count) count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      if (bar) bar.style.transform = 'scaleX(' + eased.toFixed(4) + ')';
      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(finish, 180);
      }
    }
    requestAnimationFrame(tick);

    /* safety: never trap the page behind the loader */
    setTimeout(finish, 4200);
  })();

  /* ---------------------------------------------------------------
     2. WebGL field — a contour field that bends toward the pointer
     --------------------------------------------------------------- */
  (function field() {
    var canvas = doc.getElementById('field');
    if (!canvas) return;

    var gl = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power'
      }) || canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }

    if (!gl) {
      canvas.classList.add('field--flat');
      return;
    }

    var VERT = [
      'attribute vec2 a_pos;',
      'void main(){ gl_Position = vec4(a_pos, 0.0, 1.0); }'
    ].join('\n');

    var FRAG = [
      'precision highp float;',
      'uniform vec2 u_res;',
      'uniform float u_time;',
      'uniform vec2 u_ptr;',
      'uniform float u_intensity;',
      '',
      'float hash(vec2 p){',
      '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);',
      '}',
      'float noise(vec2 p){',
      '  vec2 i = floor(p);',
      '  vec2 f = fract(p);',
      '  vec2 u = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
      '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
      '}',
      'float fbm(vec2 p){',
      '  float v = 0.0;',
      '  float a = 0.5;',
      '  for (int i = 0; i < 3; i++) {',
      '    v += a * noise(p);',
      '    p = p * 2.03 + 1.7;',
      '    a *= 0.5;',
      '  }',
      '  return v * 1.14;',
      '}',
      '',
      'void main(){',
      '  vec2 uv = (gl_FragCoord.xy * 2.0 - u_res) / u_res.y;',
      '  float t = u_time * 0.055;',
      '  float d = length(uv - u_ptr);',
      '',
      '  vec2 q = uv * 1.12;',
      '  float w1 = noise(q * 0.9 + vec2(t, -t * 0.72));',
      '  float w2 = noise(q * 0.9 + vec2(-t * 0.83, t) + 3.7);',
      '  q += 0.62 * vec2(w1 - 0.5, w2 - 0.5);',
      '',
      '  float band = q.y * 6.5 + q.x * 1.15 + sin(t * 1.7) * 0.55;',
      '  float g = abs(fract(band) - 0.5) * 2.0;',
      '  float line = smoothstep(0.80, 1.0, g);',
      '',
      '  float ring = sin(d * 15.0 - u_time * 0.85);',
      '  ring = smoothstep(0.84, 1.0, ring) * exp(-d * 2.4);',
      '',
      '  float glow = exp(-d * 2.7);',
      '',
      '  vec3 ink = vec3(0.937, 0.933, 0.914);',
      '  vec3 accent = vec3(1.0, 0.361, 0.224);',
      '',
      '  vec3 col = vec3(0.031, 0.031, 0.037);',
      '  col += ink * line * (0.05 + 0.22 * glow) * u_intensity;',
      '  col += accent * ring * 0.20 * u_intensity;',
      '  col += accent * glow * 0.05 * u_intensity;',
      '',
      '  float vig = smoothstep(2.0, 0.30, length(uv * vec2(0.88, 1.0)));',
      '  col *= 0.30 + 0.70 * vig;',
      '',
      '  col += (hash(gl_FragCoord.xy + fract(u_time) * 97.0) - 0.5) * 0.016;',
      '',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n');

    function compile(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    var vs = compile(gl.VERTEX_SHADER, VERT);
    var fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      canvas.classList.add('field--flat');
      return;
    }

    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      canvas.classList.add('field--flat');
      return;
    }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var aPos = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(prog, 'u_res');
    var uTime = gl.getUniformLocation(prog, 'u_time');
    var uPtr = gl.getUniformLocation(prog, 'u_ptr');
    var uInt = gl.getUniformLocation(prog, 'u_intensity');

    var smallScreen = window.matchMedia('(max-width: 720px)').matches;
    var maxDpr = smallScreen ? 1.25 : 1.6;
    var W = 1, H = 1, dpr = 1;

    var ptr = { x: 0.55, y: 0.18 };      /* target, shader space */
    var cur = { x: 0.55, y: 0.18 };      /* smoothed */
    var intensity = 1;
    var intensityTarget = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      W = Math.max(1, Math.round(canvas.clientWidth * dpr));
      H = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
        gl.viewport(0, 0, W, H);
      }
      gl.uniform2f(uRes, W, H);
    }

    function pointerToShader(clientX, clientY) {
      /* canvas is fixed and full-viewport; convert CSS px -> shader space */
      var vw = window.innerWidth || 1;
      var vh = window.innerHeight || 1;
      ptr.x = (2 * clientX * dpr - W) / H;
      ptr.y = (2 * (vh - clientY) * dpr - H) / H;
      void vw;
    }

    if (finePointer) {
      window.addEventListener('pointermove', function (e) {
        pointerToShader(e.clientX, e.clientY);
      }, { passive: true });
    } else {
      /* phones: let the field drift on its own, nudged by scrolling */
      ptr.x = 0.35;
      ptr.y = 0.45;
    }

    var rafId = 0;
    var t0 = performance.now();

    function draw(now) {
      rafId = requestAnimationFrame(draw);
      if (doc.hidden) return;

      var elapsed = (now - t0) / 1000;

      cur.x += (ptr.x - cur.x) * 0.055;
      cur.y += (ptr.y - cur.y) * 0.055;

      /* ease the intensity toward its target */
      intensity += (intensityTarget - intensity) * 0.06;

      /* gentle breathing so a still pointer still has life */
      var bx = reduce ? 0 : Math.sin(elapsed * 0.21) * 0.05;
      var by = reduce ? 0 : Math.cos(elapsed * 0.17) * 0.04;

      gl.uniform1f(uTime, reduce ? 12.0 : elapsed);
      gl.uniform2f(uPtr, cur.x + bx, cur.y + by);
      gl.uniform1f(uInt, intensity);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function onScroll() {
      var y = window.scrollY || window.pageYOffset || 0;
      var vh = window.innerHeight || 1;
      var p = Math.min(1, y / (vh * 1.15));
      intensityTarget = 1 - p * 0.74;
    }

    resize();
    canvas.classList.add('is-on');
    window.addEventListener('resize', function () {
      resize();
      onScroll();
    }, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    rafId = requestAnimationFrame(draw);
    void rafId;
  })();

  /* ---------------------------------------------------------------
     3. Scroll reveals
     --------------------------------------------------------------- */
  (function reveals() {
    var items = doc.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window) || reduce) {
      Array.prototype.forEach.call(items, function (el) { el.classList.add('is-in'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

    Array.prototype.forEach.call(items, function (el) { io.observe(el); });
  })();

  /* ---------------------------------------------------------------
     4. Header state + active section
     --------------------------------------------------------------- */
  (function header() {
    var head = doc.getElementById('head');
    if (!head) return;
    var last = 0;

    function onScroll() {
      var y = window.scrollY || window.pageYOffset || 0;
      if (y > 24 && last <= 24) head.classList.add('is-stuck');
      else if (y <= 24 && last > 24) head.classList.remove('is-stuck');
      last = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var links = Array.prototype.slice.call(head.querySelectorAll('.head__nav a[href^="#"]'));
    var sections = links.map(function (a) {
      return doc.querySelector(a.getAttribute('href'));
    }).filter(Boolean);

    if (!('IntersectionObserver' in window) || !sections.length) return;

    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = head.querySelector('.head__nav a[href="#' + entry.target.id + '"]');
        if (!link) return;
        if (entry.isIntersecting) {
          links.forEach(function (l) { l.classList.remove('is-active'); });
          link.classList.add('is-active');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (s) { so.observe(s); });
  })();

  /* ---------------------------------------------------------------
     5. Cursor: a dot that tracks, a ring that lags
     --------------------------------------------------------------- */
  (function cursor() {
    if (!finePointer || reduce) return;
    var el = doc.getElementById('cursor');
    if (!el) return;

    var dot = el.querySelector('.cursor__dot');
    var ring = el.querySelector('.cursor__ring');
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var dx = mx, dy = my, rx = mx, ry = my;

    doc.body.classList.add('has-cursor');

    window.addEventListener('pointermove', function (e) {
      mx = e.clientX;
      my = e.clientY;
      if (!el.classList.contains('is-on')) el.classList.add('is-on');
    }, { passive: true });

    window.addEventListener('pointerdown', function () { el.classList.add('is-press'); });
    window.addEventListener('pointerup', function () { el.classList.remove('is-press'); });

    doc.addEventListener('pointerover', function (e) {
      var hot = e.target.closest && e.target.closest('a, button, .proj, .btn');
      el.classList.toggle('is-hot', !!hot);
    });

    function loop() {
      dx += (mx - dx) * 0.42;
      dy += (my - dy) * 0.42;
      rx += (mx - rx) * 0.14;
      ry += (my - ry) * 0.14;
      dot.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0)';
      ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  /* ---------------------------------------------------------------
     6. Floating preview on project rows (desktop only)
     --------------------------------------------------------------- */
  (function preview() {
    if (!finePointer || reduce) return;
    if (window.matchMedia('(max-width: 980px)').matches) return;

    var panel = doc.getElementById('preview');
    var num = doc.getElementById('preview-num');
    var label = doc.getElementById('preview-label');
    if (!panel || !num || !label) return;

    var tx = 0, ty = 0, px = 0, py = 0;
    var active = false;

    var rows = doc.querySelectorAll('.proj');

    Array.prototype.forEach.call(rows, function (row) {
      var link = row.querySelector('.proj__link');
      if (!link) return;

      link.addEventListener('pointerenter', function (e) {
        num.textContent = row.getAttribute('data-preview') || '';
        var hue = row.getAttribute('data-hue') || '18';
        panel.style.setProperty('--h', hue);
        var title = row.querySelector('.proj__title');
        label.textContent = title ? title.textContent : 'Project';
        var desc = row.querySelector('.proj__desc');
        var textRight = desc ? desc.getBoundingClientRect().right : 0;
        minX = Math.min(textRight + 40, window.innerWidth - CARD_W - 24);
        active = true;
        panel.classList.add('is-on');
        tx = e.clientX;
        ty = e.clientY;
        px = tx;
        py = ty;
      });

      link.addEventListener('pointerleave', function () {
        active = false;
        panel.classList.remove('is-on');
      });
    });

    window.addEventListener('pointermove', function (e) {
      if (!active) return;
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });

    var CARD_W = 172, CARD_H = 214;
    var minX = 0;

    function loop() {
      px += (tx - px) * 0.18;
      py += (ty - py) * 0.18;
      var scale = panel.classList.contains('is-on') ? 1 : 0.86;
      var cx = Math.max(px + 34, minX);
      cx = Math.min(cx, window.innerWidth - CARD_W - 18);
      var cy = Math.min(py + 26, window.innerHeight - CARD_H - 18);
      cx = Math.max(12, cx);
      cy = Math.max(12, cy);
      panel.style.transform =
        'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0) scale(' + scale + ')';
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  })();

  /* ---------------------------------------------------------------
     7. Magnetic buttons — a few pixels of pull, nothing more
     --------------------------------------------------------------- */
  (function magnetic() {
    if (!finePointer || reduce) return;
    var els = doc.querySelectorAll('.btn');
    Array.prototype.forEach.call(els, function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.12;
        var y = (e.clientY - r.top - r.height / 2) * 0.18;
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      });
      el.addEventListener('pointerleave', function () {
        el.style.transform = 'translate3d(0,0,0)';
      });
    });
  })();

  /* ---------------------------------------------------------------
     8. Anchor scrolling that respects reduced motion
     --------------------------------------------------------------- */
  (function anchors() {
    doc.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href');
      if (!id || id === '#') return;
      var target = doc.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({
        behavior: reduce ? 'auto' : 'smooth',
        block: 'start'
      });
      if (history.replaceState) history.replaceState(null, '', id);
    });
  })();

  /* ---------------------------------------------------------------
     9. Hero parallax — scroll pulls the type away as you leave
     --------------------------------------------------------------- */
  (function heroParallax() {
    if (reduce) return;
    var title = doc.querySelector('.hero__title');
    var eyebrow = doc.querySelector('.hero__eyebrow');
    var lead = doc.querySelector('.hero__lead');
    var actions = doc.querySelector('.hero__actions');
    if (!title) return;

    var ticking = false;

    function apply() {
      ticking = false;
      var y = window.scrollY || window.pageYOffset || 0;
      var vh = window.innerHeight || 1;
      if (y > vh * 1.1) return;
      var p = Math.min(1, y / vh);
      title.style.transform = 'translate3d(0,' + (p * -74).toFixed(1) + 'px,0)';
      title.style.opacity = String(1 - p * 0.85);
      if (eyebrow) eyebrow.style.transform = 'translate3d(0,' + (p * -34).toFixed(1) + 'px,0)';
      if (lead) lead.style.transform = 'translate3d(0,' + (p * -52).toFixed(1) + 'px,0)';
      if (actions) actions.style.transform = 'translate3d(0,' + (p * -40).toFixed(1) + 'px,0)';
    }

    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(apply);
    }, { passive: true });
    apply();
  })();
})();
