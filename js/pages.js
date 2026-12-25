/* Kovex: fondo de seda, estrella guia y movimiento de las paginas internas. Sin dependencias. */
(() => {
  'use strict';
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

  /* ---------- Fondo WebGL ---------- */
  const FRAG = `
precision highp float;
uniform vec2 uRes, uPointer; uniform float uTime, uShift, uEnergy; uniform vec3 uTint;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - .5) * vec2(asp, 1.);
  vec2 q = vec2(.86 * p.x + .51 * p.y, -.51 * p.x + .86 * p.y) + uPointer * .035;
  vec3 tint = uTint;
  vec3 col = vec3(.014,.006,.036);
  col += tint * .17 * exp(-3.2 * length(p - vec2(-asp*.52, .5)));
  col += tint * .13 * exp(-2.8 * length(p - vec2(asp*.5, -.5)));
  for (int i = 0; i < 4; i++) {
    float f = float(i);
    float side = mod(f, 2.) < .5 ? 1. : -1.;
    float n = floor(f * .5);
    float x = q.x * (1. + n * .18) + uShift * (.35 + n * .12);
    float wave = sin(x * 1.9 + uTime * (.11 + n * .03) + f * 1.7) * .13 + sin(x * 3.7 - uTime * .08 + f * 2.3) * .045;
    float d = (q.y - side * (.42 - uEnergy * .12 + n * .09) - wave) * side;
    float edge = exp(-abs(d) * 150.) * .7 + exp(-abs(d) * 34.) * .15;
    float body = smoothstep(-.004, .014, d) * exp(-d * 5.2);
    float vary = .5 + .5 * sin(x * 1.3 + f * 2. + uTime * .15);
    col = mix(col, col * .72, body * .5);
    col += (tint * body * .34 + mix(tint, vec3(.86,.74,1.), .55) * edge * .45) * vary * (.75 + uEnergy * .6);
  }
  col += (hash(gl_FragCoord.xy + uTime) - .5) / 160.;
  gl_FragColor = vec4(pow(col, vec3(.88)), 1.);
}`;
  const canvas = document.createElement('canvas');
  canvas.className = 'silk';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  let draw = null;
  if (gl) {
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.bindAttribLocation(pr, 0, 'a');
      gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
      const u = Object.fromEntries(['uRes', 'uPointer', 'uTime', 'uShift', 'uEnergy', 'uTint'].map((n) => [n, gl.getUniformLocation(pr, n)]));
      gl.uniform3fv(u.uTint, (document.body.dataset.tint || '0.49,0.17,1').split(',').map(Number));
      draw = (time, px, py, shift, energy) => {
        gl.uniform2f(u.uRes, canvas.width, canvas.height);
        gl.uniform2f(u.uPointer, px, py);
        gl.uniform1f(u.uTime, time); gl.uniform1f(u.uShift, shift); gl.uniform1f(u.uEnergy, energy);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      document.body.prepend(canvas);
      root.classList.add('has-silk');
    }
  }
  let W = 0, H = 0;
  const resize = () => {
    const w = root.clientWidth, h = canvas.clientHeight || window.innerHeight;
    if (w === W && h === H) return; // la barra de Safari no cuenta como cambio de tamano
    W = w; H = h;
    const k = Math.min(devicePixelRatio || 1, 1.5) * 0.7;
    canvas.width = Math.round(W * k); canvas.height = Math.round(H * k);
    if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener('resize', resize);

  /* ---------- Titulares por palabra ---------- */
  document.querySelectorAll('main h1').forEach((h) => {
    if (calm) return;
    let n = 0;
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', words.join(' '));
    h.textContent = '';
    words.forEach((w) => {
      const o = document.createElement('span'); o.className = 'rise'; o.setAttribute('aria-hidden', 'true');
      const i = document.createElement('span'); i.textContent = w; i.style.setProperty('--w', n); n += 1;
      o.append(i); h.append(o, ' ');
    });
  });

  /* ---------- Estrella: se posa al final de cada titulo ---------- */
  const stops = Array.from(document.querySelectorAll('main h1, main h2, main [data-stop]')).filter((h) => !h.closest('dialog, .prose'));
  const slots = stops.map((h) => { const s = document.createElement('span'); s.className = 'star-stop'; s.setAttribute('aria-hidden', 'true'); h.append(s); return s; });
  const star = document.createElement('div');
  star.className = 'guide-star';
  star.setAttribute('aria-hidden', 'true');
  star.innerHTML = '<svg viewBox="1180 37 300 300"><path d="M1330 37C1338 130 1387 180 1480 187C1387 195 1338 244 1330 337C1322 244 1273 195 1180 187C1273 180 1322 130 1330 37Z"/></svg>';
  if (slots.length && !calm) document.body.append(star);

  /* ---------- Carrusel de pantallas ---------- */
  const reel = document.querySelector('.reel');
  const cards = reel ? Array.from(reel.children) : [];
  const shape = () => {
    if (!reel) return;
    const mid = reel.scrollLeft + reel.clientWidth / 2;
    cards.forEach((c) => {
      const d = clamp((c.offsetLeft + c.offsetWidth / 2 - mid) / (c.offsetWidth * 1.15), -3, 3);
      c.style.setProperty('--d', calm ? 0 : d.toFixed(3));
      c.style.setProperty('--a', Math.min(1, Math.abs(d)).toFixed(3));
      c.classList.toggle('is-mid', Math.abs(d) < 0.5);
    });
  };
  if (reel) {
    const go = (n) => {
      const now = cards.findIndex((c) => c.classList.contains('is-mid'));
      const c = cards[clamp(now + n, 0, cards.length - 1)];
      reel.scrollTo({ left: c.offsetLeft + c.offsetWidth / 2 - reel.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' });
    };
    document.querySelector('[data-reel="-1"]').addEventListener('click', () => go(-1));
    document.querySelector('[data-reel="1"]').addEventListener('click', () => go(1));
    reel.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    reel.addEventListener('scroll', () => requestAnimationFrame(shape), { passive: true });
    window.addEventListener('resize', shape);
    reel.scrollLeft = cards[1].offsetLeft + cards[1].offsetWidth / 2 - reel.clientWidth / 2;
    shape();
  }

  /* ---------- Bucle ---------- */
  const fan = document.querySelector('.fan');
  const read = document.querySelector('.read');
  const words = read ? Array.from(read.querySelectorAll('span')) : [];
  const path = document.querySelector('.path');
  let px = 0, py = 0, ax = 0, ay = 0, sx = null, sy = 0, vx = 0, vy = 0, time = 0, last = performance.now(), lastY = scrollY, speed = 0, readP = 0, on = true;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => { ax = (e.clientX / W) * 2 - 1; ay = 1 - (e.clientY / H) * 2; }, { passive: true });
  }
  const frame = (now) => {
    if (!on) return;
    const dt = Math.min((now - last) / 1000, 0.05); last = now; time += dt;
    px = damp(px, ax, 4, dt); py = damp(py, ay, 4, dt);
    speed = damp(speed, clamp(Math.abs(scrollY - lastY) / H / Math.max(dt, 0.008) / 3), 4, dt); lastY = scrollY;
    if (draw && canvas.offsetParent !== undefined && getComputedStyle(canvas).display !== 'none') draw(time + 20, px, py, (scrollY / H) * 0.42, speed);

    if (slots.length) {
      let best = null, gap = Infinity;
      slots.forEach((s) => { const r = s.getBoundingClientRect(); const g = Math.abs(r.top - H * 0.4); if (g < gap) { gap = g; best = r; } });
      const tx = clamp(best.left + best.width / 2, 14, W - 14), ty = clamp(best.top + best.height / 2, -40, H + 40);
      if (sx === null) { sx = tx; sy = ty; }
      const nx = damp(sx, tx, 9, dt), ny = damp(sy, ty, 9, dt);
      vx = damp(vx, nx - sx, 14, dt); vy = damp(vy, ny - sy, 14, dt); sx = nx; sy = ny;
      const pull = clamp(Math.hypot(vx, vy) / 26);
      const ang = Math.atan2(vy, vx);
      star.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) rotate(${ang.toFixed(3)}rad) scale(${(1 + pull * 1.5).toFixed(3)},${(1 - pull * 0.45).toFixed(3)}) rotate(${(-ang).toFixed(3)}rad)`;
    }
    if (fan) {
      const r = fan.getBoundingClientRect();
      const out = clamp(-r.top / H + 0.12, 0, 1);
      fan.style.setProperty('--ry', `${(px * 9 + Math.sin(time * 0.6) * 2).toFixed(2)}deg`);
      fan.style.setProperty('--rx', `${(-py * 7 + out * 16).toFixed(2)}deg`);
      fan.style.setProperty('--open', (1 + out * 0.45).toFixed(3));
    }
    if (words.length) {
      const r = read.getBoundingClientRect();
      readP = damp(readP, clamp((H * 0.82 - r.top) / (r.height + H * 0.22)), 8, dt);
      words.forEach((w, n) => { w.style.opacity = (0.16 + 0.84 * clamp(readP * words.length - n)).toFixed(3); });
    }
    if (path) {
      const r = path.getBoundingClientRect();
      path.style.setProperty('--p', clamp((H * 0.55 - r.top) / r.height).toFixed(4));
    }
    requestAnimationFrame(frame);
  };
  if (calm) {
    if (draw) { draw(20, 0, 0, 0, 0); window.addEventListener('resize', () => draw(20, 0, 0, 0, 0)); }
    path?.style.setProperty('--p', 1);
  } else {
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      const was = on; on = !document.hidden;
      if (on && !was) { last = performance.now(); requestAnimationFrame(frame); }
    });
  }
})();
