/* Kovex: portada inmersiva. Fuente de js/home.js (ver README para compilar). */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, ShaderMaterial, PlaneGeometry,
  ExtrudeGeometry, CanvasTexture, SRGBColorSpace, Vector2, Vector3, Color, AdditiveBlending,
  BufferGeometry, BufferAttribute, Points, DoubleSide, ColorManagement
} from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { STEM, RIBBON, LEG } from './logo.js';

ColorManagement.enabled = false; // los colores de marca van directo a los shaders
const root = document.documentElement;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const outCubic = (t) => 1 - (1 - t) ** 3;

/* ---------- Fondo: olas de seda del banner de marca ---------- */
const SILK = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes, uPointer; uniform float uTime, uEnergy, uShift, uFlash; uniform vec3 uTint;
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
void main(){
  vec2 p = (vUv - .5) * vec2(uRes.x / uRes.y, 1.);
  float asp = uRes.x / uRes.y;
  float ca = .86, sa = .51;
  vec2 q = vec2(ca * p.x + sa * p.y, -sa * p.x + ca * p.y);
  q += uPointer * .035;
  vec3 col = vec3(.014,.006,.036);
  col += uTint * .20 * exp(-3.2 * length(p - vec2(-asp*.52, -.5)));
  col += uTint * .16 * exp(-2.8 * length(p - vec2(asp*.42, .56)));
  float reach = mix(.40, .05, uEnergy);
  for (int i = 0; i < 6; i++) {
    float f = float(i);
    float side = mod(f, 2.) < .5 ? 1. : -1.;
    float n = floor(f * .5);
    float x = q.x * (1. + n * .18) + uShift * (.35 + n * .12);
    float wave = sin(x * 1.9 + uTime * (.11 + n * .03) + f * 1.7) * .13
               + sin(x * 3.7 - uTime * .08 + f * 2.3) * .045 * (1. + uEnergy);
    float d = (q.y - side * (reach + n * .085) - wave) * side;
    float edge = exp(-abs(d) * 170.) * .85 + exp(-abs(d) * 34.) * .17;
    float body = smoothstep(-.003, .012, d) * exp(-d * 5.2);
    float vary = .55 + .45 * sin(x * 1.3 + f * 2. + uTime * .15);
    vec3 hot = mix(uTint, vec3(.86,.74,1.), .55);
    col = mix(col, col * .72, body * .5);
    col += (uTint * body * .42 + hot * edge * .55) * vary * (.7 + uEnergy * .7);
  }
  col += uTint * uFlash * exp(-2.6 * length(p - uPointer * .05)) * .5;
  col *= 1. - .3 * dot(p, p) / (asp * asp * .3 + .3);
  col += (hash(gl_FragCoord.xy + uTime) - .5) / 160.;
  gl_FragColor = vec4(pow(col, vec3(.88)), 1.);
}`;

/* ---------- Material de las piezas del logo ---------- */
const VERT = `
uniform vec2 uSlope; uniform float uLift;
varying vec3 vN, vV; varying vec2 vP; varying float vFront;
void main(){
  vec3 t = position;
  t.z += (position.x * uSlope.x + position.y * uSlope.y) + uLift;
  vec4 mv = modelViewMatrix * vec4(t, 1.);
  vN = normalize(normalMatrix * normalize(vec3(normal.xy - uSlope * normal.z, normal.z)));
  vV = normalize(-mv.xyz); vP = position.xy; vFront = normal.z;
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
precision highp float;
uniform sampler2D uMap; uniform vec3 uLight; uniform float uSweep, uFade; uniform vec4 uBox;
varying vec3 vN, vV; varying vec2 vP; varying float vFront;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 base = texture2D(uMap, vec2((vP.x - uBox.x) / uBox.z, (vP.y - uBox.y) / uBox.w)).rgb;
  float side = 1. - smoothstep(.15, .85, abs(vFront));
  float dif = .5 + .5 * max(dot(n, normalize(uLight)), 0.);
  vec3 h = normalize(normalize(uLight) + vV);
  float spec = pow(max(dot(n, h), 0.), 46.);
  float rim = pow(1. - max(dot(n, vV), 0.), 2.6);
  vec3 c = mix(base, base * vec3(.34,.2,.62), side);
  c *= mix(1., dif * 1.25, .55);
  c += vec3(.72,.56,1.) * (spec * .2 + rim * .5);
  float s = (vP.x + vP.y) - uSweep;
  c += vec3(.8,.7,1.) * exp(-s * s * 26.) * .2;
  gl_FragColor = vec4(c, uFade);
}`;

const S = 2.6 / 1052;            // el logo mide 2.6 unidades de alto
const CX = 680, CY = 726;
const TIP = new Vector3((1330 - CX) * S, (CY - 187) * S, 0.16);

function gradientMap(draw) {
  const c = document.createElement('canvas');
  c.width = 780; c.height = 660;
  const g = c.getContext('2d');
  g.scale(0.5, 0.5);
  draw(g);
  const t = new CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
const linear = (g, x1, y1, x2, y2, stops) => {
  const l = g.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([o, c]) => l.addColorStop(o, c));
  g.fillStyle = l;
};
const MAPS = {
  stem: (g) => {
    linear(g, 190, 270, 350, 830, [[0, '#fbf8ff'], [0.32, '#e1cbfe'], [0.72, '#9a62fc'], [1, '#6f2ff5']]);
    g.fillRect(0, 0, 1560, 1320);
    linear(g, 0, 850, 0, 1252, [[0, '#270578'], [0.3, '#4a15b4'], [0.68, '#8f50fb'], [1, '#ac7ffb']]);
    g.fill(new Path2D('M600 760C250 790 100 960 100 1125C100 1190 60 1260 60 1320H600Z'));
  },
  ribbon: (g) => {
    linear(g, 600, 430, 850, 690, [[0, '#fcfaff'], [1, '#dfcffa']]);
    g.fillRect(0, 0, 1560, 1320);
    linear(g, 300, 830, 110, 1180, [[0, 'rgba(216,196,247,0)'], [1, '#cdb2f6']]);
    g.fillRect(0, 0, 1560, 1320);
  },
  leg: (g) => {
    linear(g, 640, 760, 1010, 1290, [[0, '#2f0a94'], [0.38, '#6c26ea'], [0.7, '#8d47fc'], [1, '#b98dff']]);
    g.fillRect(0, 0, 1560, 1320);
  }
};

function buildLogo(light) {
  const loader = new SVGLoader();
  const group = new Group();
  const make = (d, key, slope, lift, out, spin, bevel = 9) => {
    const shape = loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths[0].toShapes(true)[0];
    const geo = new ExtrudeGeometry(shape, {
      depth: 74, curveSegments: 40, bevelEnabled: true, bevelThickness: 12, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5
    });
    geo.translate(-CX, -CY, -37);
    geo.scale(S, -S, S);
    // Reflejar Y invierte las caras: se reordena cada triangulo
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    const swap = (a, i, j) => { for (let k = 0; k < 3; k += 1) { const x = a.array[i * 3 + k]; a.array[i * 3 + k] = a.array[j * 3 + k]; a.array[j * 3 + k] = x; } };
    for (let i = 0; i < pos.count; i += 3) { swap(pos, i + 1, i + 2); swap(nor, i + 1, i + 2); }
    geo.computeVertexNormals();
    const mat = new ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, side: DoubleSide, transparent: true,
      uniforms: {
        uMap: { value: gradientMap(MAPS[key]) }, uSlope: { value: new Vector2(...slope) }, uLift: { value: lift },
        uLight: light, uSweep: { value: -9 }, uFade: { value: 1 },
        uBox: { value: [-CX * S, (CY - 1320) * S, 1560 * S, 1320 * S] }
      }
    });
    const mesh = new Mesh(geo, mat);
    mesh.userData = { out: new Vector3(...out), spin };
    group.add(mesh);
    return mesh;
  };
  const parts = [
    make(STEM, 'stem', [0, 0], 0, [-3.2, -1.4, 7.2], [0.5, -1.1, 0.35]),
    make(LEG, 'leg', [0.05, -0.02], -0.05, [3.4, -3.1, 6.2], [-0.8, 0.9, -0.5]),
    make(RIBBON, 'ribbon', [0.075, 0.075], 0.2, [1.7, 2.9, 8.4], [0.7, 0.8, 0.6], 3)
  ];
  return { group, parts };
}

/* ---------- Estrella con estela ---------- */
const TRAIL = 46;
function buildStar() {
  const star = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uPow: { value: 1 }, uSpin: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uPow, uSpin;
      void main(){ float c = cos(uSpin), s = sin(uSpin); vec2 p = mat2(c, -s, s, c) * vUv * 2.6;
        float a = pow(abs(p.x), .5) + pow(abs(p.y), .5);
        float core = 1. - smoothstep(.93, 1.02, a);
        float r = length(vUv);
        float glow = exp(-r * 5.5) * .85 * (1. - smoothstep(.7, 1., r));
        vec3 col = vec3(1.) * core + vec3(.52,.24,1.) * glow;
        gl_FragColor = vec4(col * uPow, clamp(core + glow, 0., 1.) * uPow); }`
  }));
  star.renderOrder = 6;
  const geo = new BufferGeometry();
  const pos = new BufferAttribute(new Float32Array(TRAIL * 3), 3);
  const age = new BufferAttribute(new Float32Array(TRAIL).map((_, i) => i / TRAIL), 1);
  geo.setAttribute('position', pos); geo.setAttribute('age', age);
  const trail = new Points(geo, new ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, blending: AdditiveBlending,
    uniforms: { uSize: { value: 1 }, uPow: { value: 1 } },
    vertexShader: 'attribute float age; varying float vA; uniform float uSize; void main(){ vA = 1. - age; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); gl_PointSize = uSize * vA * vA + 1.; }',
    fragmentShader: 'precision highp float; varying float vA; uniform float uPow; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(.45,.18,1.), vec3(.9,.8,1.), vA), (1. - smoothstep(.1, 1., r)) * vA * .32 * uPow); }'
  }));
  trail.frustumCulled = false;
  trail.renderOrder = 5;
  return { star, trail, pos };
}

function start() {
  const canvas = $('#world');
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 60);
  camera.position.z = 9;

  const light = { value: new Vector3(-0.4, 0.8, 1) };
  const silk = new ShaderMaterial({
    depthTest: false, depthWrite: false, fragmentShader: SILK,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }',
    uniforms: {
      uRes: { value: new Vector2(1, 1) }, uPointer: { value: new Vector2() }, uTime: { value: 0 }, uEnergy: { value: 0 },
      uShift: { value: 0 }, uFlash: { value: 0 }, uTint: { value: new Color(0.49, 0.17, 1) }
    }
  });
  const bg = new Mesh(new PlaneGeometry(2, 2), silk);
  bg.frustumCulled = false; bg.renderOrder = -1;
  scene.add(bg);
  const { group: logo, parts } = buildLogo(light);
  scene.add(logo);
  const { star, trail, pos: trailPos } = buildStar();
  scene.add(trail, star);

  /* ---------- DOM ---------- */
  const journey = $('.journey');
  const hero = $('.beat-hero');
  const beats = $$('.beat-ruma');
  const phone = $('.device');
  const shots = $$('.device-screen img');
  const fiesta = $('.fiesta');
  const table = $('.table');
  const seats = $$('.seat');
  const words = $$('.creed-line span');
  const creed = $('.creed');
  const finale = $('.finale');
  const finalCopy = $('.finale-copy');
  const TINTS = ['#7c2bff', '#7c2bff', '#8a35ff', '#5a38ff', '#b52cf0', '#7c2bff'].map((c) => new Color(c));
  const BEAT0 = 1.55, STEP = 0.95;

  let W = 1, H = 1, mobile = false, ratio = Math.min(devicePixelRatio || 1, 1.75);
  const resize = () => {
    W = root.clientWidth; H = window.innerHeight; mobile = W < 820;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    silk.uniforms.uRes.value.set(W, H);
  };
  resize();
  window.addEventListener('resize', resize);

  const pointer = new Vector2(), aim = new Vector2();
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    window.addEventListener('pointermove', (e) => aim.set((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), { passive: true });
  }

  /* ---------- Modo Fiesta ---------- */
  let lit = 0, spinning = false, spun = false, hopTimer = 0;
  const result = $('.fiesta-result');
  const setLit = (i) => { lit = i; seats.forEach((s, n) => s.classList.toggle('is-lit', n === i)); };
  const PROMPTS = [
    ['Verdad', '¿Cuál ha sido el plan improvisado que terminó siendo inolvidable?'],
    ['Reto', 'Recomienda en 15 segundos una película que todos deban ver.'],
    ['Castigo ligero', 'Elige la próxima salida y manda tú el primer recordatorio.'],
    ['Verdad', '¿Qué recuerdo volverías a vivir este fin de semana?']
  ];
  const spin = () => {
    if (spinning) return;
    spinning = true;
    clearTimeout(hopTimer);
    seats.forEach((s) => s.classList.remove('is-winner'));
    result.classList.remove('is-on');
    const total = seats.length * 3 + Math.floor(Math.random() * seats.length);
    let hop = 0;
    const next = () => {
      setLit((lit + 1) % seats.length);
      hop += 1;
      if (hop < total) { hopTimer = setTimeout(next, 70 + (hop / total) ** 3 * 380); return; }
      hopTimer = setTimeout(() => {
        seats[lit].classList.add('is-winner');
        const [kind, text] = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
        $('b', result).textContent = `${kind} para ${seats[lit].dataset.name}`;
        $('span', result).textContent = text;
        result.classList.add('is-on');
        flash = 1;
        spinning = false;
      }, 420);
    };
    next();
  };
  $('.fiesta-spin').addEventListener('click', spin);
  setLit(0);

  /* ---------- Destino de la estrella en la pantalla ---------- */
  const v = new Vector3();
  const toWorld = (x, y, out) => {
    const h = Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
    return out.set(((x / W) * 2 - 1) * h * camera.aspect, (1 - (y / H) * 2) * h, 0);
  };
  const slotOf = (el, out) => { const r = el.getBoundingClientRect(); return toWorld(r.left + r.width / 2, r.top + r.height / 2, out); };
  const starPos = new Vector3(), starGoal = new Vector3(), logoTip = new Vector3();

  const show = (el, o, y = 0) => {
    el.style.opacity = o.toFixed(3);
    el.style.visibility = o < 0.02 ? 'hidden' : 'visible';
    el.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
  };
  const top = (el) => el.getBoundingClientRect().top;

  let last = performance.now(), born = last, time = 0, t = -1, fin = 0, beatNow = -1, flash = 0;
  let slow = 0, frames = 0, running = true, starSize = 0.6, creedP = 0, lastY = window.scrollY, speed = 0;
  const intro = () => clamp((performance.now() - born) / 2100);

  const frame = (now) => {
    if (!running) return;
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    const dt = Math.min(raw, 0.05);
    last = now; time += dt;

    // Si el equipo no alcanza, baja la resolucion antes que los cuadros
    frames += 1;
    if (raw < 0.2) slow += raw;
    if (frames === 45) {
      if (slow / 45 > 0.024 && ratio > 0.75) { ratio = Math.max(0.75, ratio - 0.25); resize(); }
      frames = 0; slow = 0;
    }

    const goalT = clamp(-top(journey) / H, -0.2, 99);
    t = t < -0.5 ? goalT : damp(t, goalT, 9, dt);
    const finGoal = clamp(-top(finale) / Math.max(1, finale.offsetHeight - H), -1, 1);
    const finSeen = clamp(1 - top(finale) / H);
    fin = damp(fin, clamp(finSeen * 0.45 + Math.max(0, finGoal) * 0.55), 8, dt);
    pointer.lerp(aim, 1 - Math.exp(-4 * dt));
    const y = window.scrollY;
    speed = damp(speed, clamp(Math.abs(y - lastY) / H / Math.max(dt, 0.008) / 3), 5, dt); lastY = y;
    flash = damp(flash, 0, 2.4, dt);

    /* Logo: entra armandose, se abre al bajar y se cierra al final */
    const i = intro();
    const atEnd = fin > 0.01;
    const open = atEnd ? 1 - ramp(fin, 0.25, 0.86) : ramp(t, 0.12, 1.35);
    logo.visible = (t < 1.4 && !atEnd) || atEnd;
    if (logo.visible) {
      const fit = mobile ? Math.min(0.78, (W / H) * 1.35) : clamp(W / H / 1.6, 0.72, 1);
      const px = atEnd || mobile ? 0 : 2.12 * clamp(W / H / 1.6, 0.6, 1.15);
      const py = atEnd ? (mobile ? 0.95 : 0.85) : (mobile ? 1.05 : 0.28);
      const scale = fit * (atEnd ? 0.74 : 1);
      logo.position.set(lerp(px, 0, open), lerp(py, 0, open) + Math.sin(time * 0.7) * 0.035, 0);
      logo.scale.setScalar(scale);
      logo.rotation.y = pointer.x * 0.42 - (atEnd || mobile ? 0 : 0.2) + Math.sin(time * 0.45) * 0.09;
      logo.rotation.x = -pointer.y * 0.24 + Math.sin(time * 0.6) * 0.03;
      parts.forEach((m, n) => {
        const own = atEnd ? 0 : 1 - outCubic(clamp((i * 2.1 - n * 0.22) / 1.4));
        const k = Math.min(1, open + own * 0.8);
        const e = k * k * (atEnd ? 1.15 : 1.05);
        m.position.copy(m.userData.out).multiplyScalar(e);
        m.rotation.set(m.userData.spin[0] * k, m.userData.spin[1] * k, m.userData.spin[2] * k);
        m.material.uniforms.uSweep.value = ((time * 0.62) % 5.5) * 1.6 - 3.4;
        m.material.uniforms.uFade.value = atEnd ? ramp(fin, 0.12, 0.4) : ramp(i, 0, 0.25) * (1 - ramp(open, 0.82, 1));
      });
      logo.updateMatrixWorld();
      logoTip.copy(TIP).applyMatrix4(logo.matrixWorld);
    }
    light.value.set(-0.5 + pointer.x * 1.4, 0.75 + pointer.y, 1.05);

    /* Portada y recorrido de Ruma */
    const inJourney = -top(journey) < journey.offsetHeight + H * 0.2;
    const b = (t - BEAT0) / STEP;
    const near = clamp(Math.round(b), 0, beats.length - 1);
    if (inJourney) {
      show(hero, 1 - ramp(t, 0.12, 0.55), -t * H * 0.22);
      beats.forEach((el, n) => {
        const d = b - n;
        const o = n === beats.length - 1 && d > 0 ? 1 : 1 - ramp(Math.abs(d), 0.27, 0.5);
        show(el, o, -clamp(d, -1, 1) * 90 * (n === beats.length - 1 && d > 0 ? 0 : 1));
      });
      const come = ramp(t, 0.75, BEAT0);
      const base = Math.floor(clamp(b, 0, beats.length - 1));
      const mix = ramp(clamp(b, 0, beats.length - 1) - base, 0.22, 0.78);
      const sideOf = (n) => (n % 2 ? -1 : 1);
      const side = lerp(sideOf(base), sideOf(Math.min(base + 1, beats.length - 1)), mix);
      const turn = Math.sin(mix * Math.PI);
      const x = mobile ? side * W * 0.03 : side * Math.min(W * 0.2, 310);
      const ry = -side * (mobile ? 15 : 25) + pointer.x * 7 + (1 - come) * 70;
      const rx = 5 - pointer.y * 5 + (1 - come) * 38 + turn * 7;
      phone.style.transform = `translate3d(${x.toFixed(1)}px,${((1 - come) * H * 0.95 + Math.sin(time * 0.8) * 6).toFixed(1)}px,${(-turn * 190).toFixed(0)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${(side * 2.5).toFixed(2)}deg)`;
      phone.style.visibility = come < 0.01 ? 'hidden' : 'visible';
      phone.style.setProperty('--glare', `${(50 + ry * 2.4).toFixed(1)}%`);
      if (near !== beatNow) {
        shots.forEach((im, n) => {
          im.classList.toggle('is-under', n === beatNow);
          im.classList.toggle('is-on', n === near);
        });
        beatNow = near;
      }
    }

    /* Mesa de Modo Fiesta */
    const ft = top(fiesta);
    const inFiesta = ft < H * 0.55 && ft + fiesta.offsetHeight > H * 0.35;
    if (ft < H && ft + fiesta.offsetHeight > 0) {
      const f = clamp((H - ft) / (H * 1.1));
      table.style.transform = `rotateX(${lerp(8, 50, outCubic(f)).toFixed(2)}deg) rotateZ(${(lerp(-60, 0, outCubic(f)) + pointer.x * 5).toFixed(2)}deg) scale(${lerp(0.7, 1, f).toFixed(3)})`;
      if (!spun && ft < H * 0.3) { spun = true; setTimeout(spin, 500); }
    }

    /* Manifiesto: la estrella va leyendo la frase */
    const ct = top(creed);
    const inCreed = ct < H * 0.6 && ct + creed.offsetHeight > H * 0.25;
    if (ct < H && ct + creed.offsetHeight > 0) {
      creedP = damp(creedP, clamp((H * 0.72 - ct) / (creed.offsetHeight - H * 0.35)), 8, dt);
      const on = creedP * words.length;
      words.forEach((w, n) => { w.style.opacity = (0.14 + 0.86 * clamp(on - n)).toFixed(3); });
    }

    if (finSeen > 0) show(finalCopy, ramp(fin, 0.66, 0.92), (1 - ramp(fin, 0.6, 0.95)) * 60);

    /* Estrella */
    let want = 0.6, chase = 6.5, power = 1;
    if (fin > 0.28) { starGoal.copy(logoTip); want = 0.95 * logo.scale.x; chase = 5; if (open > 0.35) toWorld(W * 0.5, H * 0.4, starGoal); }
    else if (inCreed && !atEnd) {
      const n = clamp(Math.floor(creedP * words.length), 0, words.length - 1);
      const r = words[n].getBoundingClientRect();
      toWorld(r.right + 6, r.top + r.height * 0.18, starGoal); want = mobile ? 0.34 : 0.44; chase = 9;
    } else if (inFiesta) { slotOf($('i', seats[lit]), starGoal); want = mobile ? 0.5 : 0.75; chase = spinning ? 22 : 10; }
    else if (t > 0.5) { slotOf($('.star-slot', beats[near]), starGoal); want = mobile ? 0.34 : 0.4; }
    else { starGoal.copy(logoTip); want = 0.95 * logo.scale.x * ramp(i, 0.72, 0.95); chase = i < 1 ? 40 : 14; }
    if (time < 0.1) starPos.copy(starGoal);
    if (t < 0.12 && fin < 0.1 && i > 0.98) chase = 30;
    starPos.x = damp(starPos.x, starGoal.x, chase, dt);
    starPos.y = damp(starPos.y, starGoal.y, chase, dt);
    starPos.z = damp(starPos.z, starGoal.z, chase, dt);
    starSize = damp(starSize, want, 7, dt);
    const twinkle = 1 + Math.sin(time * 2.3) * 0.06 + flash * 0.9;
    star.position.copy(starPos); star.scale.setScalar(Math.max(0.0001, starSize * twinkle));
    star.material.uniforms.uSpin.value = flash * 1.2;
    star.material.uniforms.uPow.value = power;
    const arr = trailPos.array;
    for (let n = 0; n < TRAIL; n += 1) {
      const k = n * 3;
      const px = n ? arr[k - 3] : starPos.x, py = n ? arr[k - 2] : starPos.y, pz = n ? arr[k - 1] : starPos.z;
      const f = n ? 1 - Math.exp(-58 * dt) : 1;
      if (time < 0.1) { arr[k] = starPos.x; arr[k + 1] = starPos.y; arr[k + 2] = starPos.z; }
      arr[k] += (px - arr[k]) * f; arr[k + 1] += (py - arr[k + 1]) * f; arr[k + 2] += (pz - arr[k + 2]) * f;
    }
    trailPos.needsUpdate = true;
    trail.material.uniforms.uSize.value = starSize * 26 * ratio;
    if (i > 0.8 && i < 0.83) flash = 1;

    /* Fondo */
    const u = silk.uniforms;
    u.uTime.value = time; u.uPointer.value.copy(pointer);
    const passing = Math.sin(clamp(t / 1.5) * Math.PI);
    u.uEnergy.value = damp(u.uEnergy.value, clamp((atEnd ? 1 - ramp(fin, 0.4, 0.9) : passing) * 0.85 + speed * 0.25), 4, dt);
    u.uShift.value = (window.scrollY / H) * 0.42;
    u.uFlash.value = flash;
    const tint = t > 0.9 && inJourney ? TINTS[near + 1] : TINTS[0];
    u.uTint.value.lerp(tint, 1 - Math.exp(-2.2 * dt));

    renderer.render(scene, camera);
  };

  document.addEventListener('visibilitychange', () => {
    const on = !document.hidden;
    if (on && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    running = on;
  });
  canvas.addEventListener('webglcontextlost', () => { running = false; root.classList.remove('live'); });
  born = performance.now();
  requestAnimationFrame(frame);
  root.classList.add('ready');
}

if (root.classList.contains('live')) {
  try { start(); } catch (err) { root.classList.remove('live'); console.warn('Portada sin WebGL:', err); }
}
