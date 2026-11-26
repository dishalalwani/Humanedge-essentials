(() => {
'use strict';
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let W = innerWidth, H = innerHeight;
const isMobile = () => W < 820;

/* ---------- split text ---------- */
$$('[data-split]').forEach(el => {
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.textContent = tok; s.style.setProperty('--i', i++);
          w.appendChild(s); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeName !== 'BR') walk(n);
    });
  };
  walk(el);
});

/* ---------- reveal ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); if (!e.target.dataset.keep) io.unobserve(e.target); }
}), { threshold: .18, rootMargin: '0px 0px -6% 0px' });
const startReveal = () => {
  $$('.rv,[data-split],.phases li,.rg,.out,.bar').forEach((el, i) => {
    if (el.classList.contains('rv')) el.style.setProperty('--d', (el.parentElement.classList.contains('grid6') || el.parentElement.classList.contains('plans') ? (i % 4) * 90 : 0) + 'ms');
    io.observe(el);
  });
};
// counters
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0, sep = el.dataset.sep;
  const t0 = performance.now(), dur = 2000;
  const fmt = v => { let s = v.toFixed(dec); if (sep) s = Number(s).toLocaleString('en-IN'); return s; };
  const tick = t => { const p = clamp((t - t0) / dur, 0, 1); el.textContent = fmt(to * (1 - Math.pow(1 - p, 4))); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), { threshold: .5 });
$$('[data-count]').forEach(el => cio.observe(el));
$$('.rg').forEach(el => el.style.setProperty('--v', el.dataset.v));

/* ---------- smooth scroll ---------- */
let lenis = null;
if (window.Lenis && !reduce) {
  lenis = new Lenis({ lerp: .085, wheelMultiplier: .95 });
}
const goTo = (target, off = 0) => {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: off, duration: 1.6 });
  else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
};
$$('[data-go]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault(); $('#nav').classList.remove('open'); $('#burger').setAttribute('aria-expanded', 'false');
  goTo(a.getAttribute('href'));
}));
$('#burger').addEventListener('click', () => {
  const o = $('#nav').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o);
});

/* ---------- rail + nav ---------- */
const secs = $$('main > section');
const rail = $('#rail');
secs.forEach((s, i) => {
  const a = document.createElement('a'); a.href = '#' + s.id;
  a.innerHTML = `<span>${String(i + 1).padStart(2, '0')} ${s.dataset.title}</span><i></i>`;
  a.addEventListener('click', e => { e.preventDefault(); goTo(s); });
  rail.appendChild(a);
});
const railA = $$('a', rail);

/* ---------- system nodes ---------- */
const SYS = [
  ['Blood biomarkers', 'Vitamin D, B12, Magnesium, HbA1c, ApoB. Your first blood test sets the baseline; follow-up tests show what has moved.', [0.36, 0.86, 0.06], 1],
  ['Genetics', 'A DNA test sits alongside your bloods in the Essentials baseline, so your plan starts from your own biology.', [-0.3, 1.22, 0.07], 0],
  ['Heart & vessels', 'ApoB is part of your blood panel, so cardiovascular risk markers are measured from day one and followed up with your doctor.', [-0.08, 1.02, 0.13], 0],
  ['Vitamins & minerals', 'Vitamin D, B12 and Magnesium are in your panel. 92% of members improved B12 and 96% improved magnesium.', [0.11, 0.86, 0.12], 1],
  ['Metabolic health', 'HbA1c tracks your blood sugar over time. 95% of members improved HbA1c.', [-0.03, 0.6, 0.12], 0],
  ['Energy, sleep & focus', 'Late-day energy stops crashing, sleep deepens, focus sharpens and mood stabilises. The first signals members notice within weeks.', [0, 1.6, 0.14], 1],
  ['Strong & independent', 'Humanedge helps you stay strong, sharp and independent, so the years ahead feel fully lived.', [-0.12, -0.35, 0.09], 0]
];
const nodesEl = $('#nodes');
const nodeEls = SYS.map((s, i) => {
  const n = document.createElement('button'); n.className = 'node' + (s[3] ? '' : ' flip'); n.setAttribute('aria-label', s[0]);
  n.innerHTML = `<span>${String(i + 1).padStart(2, '0')}</span><em>${s[0]}</em>`;
  n.addEventListener('click', () => {
    const sec = $('#system'), r = sec.offsetHeight - H;
    goTo(sec, 0); const top = sec.getBoundingClientRect().top + scrollY + ((i + .5) / SYS.length) * r;
    lenis ? lenis.scrollTo(top, { duration: 1.2 }) : scrollTo({ top, behavior: 'smooth' });
  });
  nodesEl.appendChild(n); return n;
});
let sysIdx = -1;
const panel = $('#panel');
function setSys(i) {
  if (i === sysIdx) return; sysIdx = i;
  $('#pNum').textContent = String(i + 1).padStart(2, '0');
  $('#pTitle').textContent = SYS[i][0]; $('#pText').textContent = SYS[i][1];
  $('#pBar').style.width = ((i + 1) / SYS.length * 100) + '%';
  panel.classList.remove('sw'); void panel.offsetWidth; panel.classList.add('sw');
  nodeEls.forEach((n, j) => n.classList.toggle('on', j === i));
}
setSys(0);

/* ---------- WebGL human scan ---------- */
let gl = null;
const canvas = $('#gl');
function initGL() {
  if (!window.THREE) throw new Error('no three');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const PR = Math.min(devicePixelRatio || 1, isMobile() ? 1.5 : 2);
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false); renderer.setClearColor(0x050607, 1);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, W / H, .1, 50); camera.position.set(0, 0, 5.6);

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rnd = (a = 0, b = 1) => a + Math.random() * (b - a);
  const N = isMobile() ? 12000 : 28000;
  const P = [], NR = [], lines = [];
  const g = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
  const TAU = 6.2832;

  /* ---- limb capsules with muscle profile ---- */
  const caps = [];
  // fb: >0 muscle on front (biceps/quads), <0 on back (calves)
  const cap = (p0, p1, r0, r1, o = {}) => {
    p0 = V(...p0); p1 = V(...p1);
    const d = p1.clone().sub(p0), len = d.length(); d.normalize();
    let v = V(0, 0, 1); v.addScaledVector(d, -v.dot(d)); if (v.lengthSq() < 1e-4) v = V(0, 1, 0); v.normalize();
    const u = new THREE.Vector3().crossVectors(v, d).normalize();
    const c = Object.assign({ bulge: 0, peak: .4, fb: 0, flat: 1.05, minN: 0 }, o, { p0, p1, r0, r1, d, u, v, len });
    c.k = Math.log(.5) / Math.log(c.peak);
    c.w = len * (r0 + r1) * .5; caps.push(c);
  };
  const capAt = (c, t, th) => {
    const prof = Math.sin(Math.PI * Math.pow(t, c.k));
    const r = lerp(c.r0, c.r1, t) * (1 + c.bulge * prof * (1 + c.fb * Math.sin(th)));
    const dir = c.u.clone().multiplyScalar(Math.cos(th)).addScaledVector(c.v, Math.sin(th) * c.flat);
    return { p: c.p0.clone().lerp(c.p1, t).addScaledVector(dir, r), n: dir.clone().normalize() };
  };
  cap([0, 1.44, 0], [0, 1.28, 0], .056, .078, { w: 0 });
  for (const s of [-1, 1]) {
    cap([s * .27, 1.21, 0], [s * .33, 1.08, .005], .078, .066, { bulge: .12, peak: .4 });          // deltoid
    cap([s * .3, 1.12, 0], [s * .385, .86, .02], .062, .05, { bulge: .3, peak: .35, fb: .45 });    // biceps/triceps
    cap([s * .385, .86, .02], [s * .45, .56, .05], .05, .031, { bulge: .32, peak: .22, fb: .2 });  // forearm
    cap([s * .45, .56, .05], [s * .478, .44, .062], .03, .026, { flat: .6 });                      // wrist/palm
    cap([s * .478, .44, .062], [s * .494, .37, .068], .031, .027, { flat: .45 });                  // palm
    [.072, .082, .078, .064].forEach((fl, i) => { const bx = s * .486 + (i - 1.5) * .011, by = .37; cap([bx, by, .068], [bx + s * .004 * (i - 1), by - fl, .075], .0095, .0072, { w: .0035 }); });
    cap([s * .462, .45, .075], [s * .5, .385, .095], .013, .009, { w: .003 });                    // thumb
    cap([s * .1, .38, 0], [s * .122, -.46, .01], .112, .066, { bulge: .3, peak: .38, fb: .35 });    // thigh
    cap([s * .122, -.46, .01], [s * .12, -1.26, 0], .062, .036, { bulge: .5, peak: .26, fb: -.55 }); // calf
    cap([s * .12, -1.26, 0], [s * .12, -1.35, .13], .04, .03, { flat: .6 });                       // foot
  }

  /* ---- torso loft with pecs, abs, lats, glutes ---- */
  const T = [[1.32, .06, .06, 0], [1.28, .15, .08, 0], [1.23, .245, .1, 0], [1.15, .25, .122, .01], [1.06, .235, .135, .02], [.96, .21, .125, .01], [.86, .185, .115, .005], [.76, .166, .105, 0], [.66, .175, .105, 0], [.56, .2, .115, -.005], [.46, .215, .125, -.015], [.38, .21, .125, -.015], [.3, .15, .1, 0]];
  const torsoAt = (y, th) => {
    let i = 0; while (i < T.length - 2 && T[i + 1][0] > y) i++;
    const a = T[i], b = T[i + 1], k = clamp((a[0] - y) / (a[0] - b[0]), 0, 1);
    const rx = lerp(a[1], b[1], k), rz = lerp(a[2], b[2], k), zo = lerp(a[3], b[3], k);
    const cx = Math.cos(th), sz = Math.sin(th), front = sz > 0;
    let x = cx * rx, z = sz * rz * (front ? 1.1 : .95) + zo;
    const ax = Math.abs(cx * rx);
    if (front) {
      z += .034 * g(y, 1.09, .06) * g(ax, .11, .07);                       // pecs
      z -= .012 * g(y, 1.09, .014) * g(ax, 0, .015) * 0 + .01 * g(ax, 0, .012) * g(y, 1.02, .2); // sternum groove
      z -= .01 * g(ax, 0, .011) * g(y, .8, .15);                           // linea alba
      [.9, .82, .74].forEach(yy => { z -= .008 * g(y, yy, .011) * g(ax, .06, .05); });  // abs grooves
      z += .012 * g(y, .82, .1) * g(ax, .06, .05);                         // abs bulk
    } else {
      z -= .028 * g(y, .44, .07) * g(ax, .11, .08);                        // glutes
      z -= .014 * g(y, 1.1, .09) * g(ax, .1, .08);                         // scapulae
      x += Math.sign(cx || 1) * .014 * g(y, 1.0, .08);                     // lats
      z -= .008 * g(ax, 0, .01) * g(y, .8, .3);                            // spine groove
    }
    return V(x, y, z);
  };
  const torsoN = (y, th) => {
    const e = .004, p = torsoAt(y, th), py = torsoAt(y + e, th), pt = torsoAt(y, th + e);
    const n = new THREE.Vector3().crossVectors(pt.clone().sub(p), py.clone().sub(p)).normalize();
    const out = V(p.x, 0, p.z - (T[0][3] || 0)); if (n.dot(out) < 0) n.negate(); return n;
  };

  /* ---- head with jaw, nose, ears ---- */
  const HY = 1.58;
  const head = (th, ph) => {
    const jaw = ph > 1.7 ? 1 - .3 * Math.pow((ph - 1.7) / 1.45, 1.2) : 1;
    const fz = (Math.sin(th) > 0 && ph > 1.2 && ph < 2.4) ? .022 : 0;
    return V(Math.sin(ph) * Math.cos(th) * .1 * jaw, HY + Math.cos(ph) * .15, Math.sin(ph) * Math.sin(th) * .125 * (jaw * .5 + .5) + .008 + fz);
  };
  const headN = (th, ph) => { const p = head(th, ph); return V((p.x) / .01, (p.y - HY) / .0225, (p.z - .01) / .0156).normalize(); };

  /* ---- sampling ---- */
  const push = (p, n) => { P.push(p); NR.push(n); };
  const NT = Math.floor(N * .30), NH = Math.floor(N * .06), NC = N - NT - NH;
  for (let i = 0; i < NT; i++) { const y = rnd(.3, 1.32), th = rnd(0, TAU); push(torsoAt(y, th), torsoN(y, th)); }
  for (let i = 0; i < NH; i++) { const th = rnd(0, TAU), ph = Math.acos(rnd(-1, 1)); push(head(th, ph), headN(th, ph)); }
  for (let i = 0; i < 260; i++) { const t = Math.random(), th = rnd(0, TAU); const r = .014 * (1 - t * .5); const p = V(0, 1.572 - t * .028, .137 + t * .026); const n = V(Math.cos(th) * .6, Math.sin(th), .5).normalize(); push(p.addScaledVector(n, r), n); } // nose
  for (const s of [-1, 1]) for (let i = 0; i < 160; i++) { const th = rnd(0, TAU), ph = Math.acos(rnd(-1, 1)); const n = V(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)); push(V(s * .103 + n.x * .008, 1.58 + n.y * .026, .0 + n.z * .014), n); } // ears
  const totW = caps.reduce((s, c) => s + c.w, 0);
  caps.forEach(c => {
    const n = Math.max(c.w < .01 ? 90 : 0, Math.floor(NC * c.w / totW));
    for (let i = 0; i < n; i++) { const o = capAt(c, Math.random(), rnd(0, TAU)); push(o.p, o.n); }
  });
  const pos = new Float32Array(P.length * 3), nrm = new Float32Array(P.length * 3), sd = new Float32Array(P.length);
  P.forEach((p, i) => { pos.set([p.x, p.y, p.z], i * 3); nrm.set([NR[i].x, NR[i].y, NR[i].z], i * 3); sd[i] = Math.random(); });

  /* ---- contour + muscle fibre lines ---- */
  const seg = (a, b) => lines.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const ring = (fn, steps = 40) => { for (let i = 0; i < steps; i++) seg(fn(i / steps * TAU), fn((i + 1) / steps * TAU)); };
  for (let y = .3; y <= 1.32; y += .04) ring(th => torsoAt(y, th), 52);
  for (let k = 0; k < 22; k++) { const th = k / 22 * TAU; for (let y = .3; y < 1.3; y += .04) seg(torsoAt(y, th), torsoAt(y + .04, th)); }
  for (let ph = .35; ph < 3.1; ph += .28) ring(th => head(th, ph), 30);
  for (let k = 0; k < 12; k++) { const th = k / 12 * TAU; for (let ph = .1; ph < 3; ph += .28) seg(head(th, ph), head(th, ph + .28)); }
  caps.forEach(c => {
    if (c.w < .01) return;
    const at = (t, th) => capAt(c, t, th).p, rings = Math.max(2, Math.round(c.len / .05));
    for (let j = 0; j <= rings; j++) ring(th => at(j / rings, th), 22);
    for (let k = 0; k < 12; k++) { const th = k / 12 * TAU; for (let j = 0; j < 10; j++) seg(at(j / 10, th), at((j + 1) / 10, th)); }
  });

  // skeleton
  const sk = [], joints = [];
  const bone = (a, b) => sk.push(...a, ...b);
  const arc = (cxy, rx, rz, a0, a1, n = 14, z0 = 0) => { for (let i = 0; i < n; i++) { const t0 = lerp(a0, a1, i / n), t1 = lerp(a0, a1, (i + 1) / n); bone([cxy[0] + Math.cos(t0) * rx, cxy[1], z0 + Math.sin(t0) * rz], [cxy[0] + Math.cos(t1) * rx, cxy[1], z0 + Math.sin(t1) * rz]); } };
  // spine with curve + vertebrae
  const spine = y => [0, y, -.045 + Math.sin((y - .3) * 3.1) * .03];
  for (let y = .38; y < 1.34; y += .036) { bone(spine(y), spine(y + .036)); const p = spine(y), w = lerp(.03, .05, clamp((1.3 - y) / 1, 0, 1)); bone([p[0] - w, p[1], p[2]], [p[0] + w, p[1], p[2]]); }
  // ribs
  for (let i = 0; i < 10; i++) { const y = 1.2 - i * .04, rx = (i < 7 ? .17 + Math.sin(i / 7 * 3) * .05 : .17 - (i - 7) * .02) * .98, rz = .1; arc([0, y], rx, rz + (.01 * i), -.35, 3.5, 16, 0); }
  bone([0, 1.24, .1], [0, .96, .11]);
  // clavicles + shoulders
  for (const s of [-1, 1]) {
    bone([0, 1.26, .07], [s * .26, 1.22, .03]);
    bone([s * .26, 1.22, 0], [s * .37, .88, .02]); bone([s * .37, .88, .02], [s * .44, .56, .05]);
    bone([s * .1, .38, 0], [s * .125, -.46, .01]); bone([s * .125, -.46, .01], [s * .12, -1.26, 0]); bone([s * .12, -1.26, 0], [s * .12, -1.34, .1]);
    bone([s * .17, .56, 0], [s * .1, .4, 0]);
    joints.push([s * .26, 1.22, .02], [s * .37, .88, .02], [s * .44, .56, .05], [s * .1, .38, 0], [s * .125, -.46, .01], [s * .12, -1.26, 0]);
  }
  // pelvis
  arc([0, .46], .2, .09, 0, 6.2832, 24, -.01); arc([0, .38], .15, .08, 0, 6.2832, 20, -.01);
  // skull + jaw
  for (let ph = .6; ph < 3; ph += .6) { for (let i = 0; i < 24; i++) { const a = head(i / 24 * 6.2832, ph), b = head((i + 1) / 24 * 6.2832, ph); bone([a.x * .93, a.y, a.z * .93], [b.x * .93, b.y, b.z * .93]); } }
  for (let i = 0; i < 12; i++) { const th = i / 12 * 6.2832, a = head(th, .3), b = head(th, 3); bone([a.x * .93, a.y, a.z * .93], [b.x * .93, b.y, b.z * .93]); }
  joints.push([0, 1.3, 0], [0, 1.58, .02], [0, .7, -.04], [0, 1.0, .1]);

  // shaders
  const common = { uTime: { value: 0 }, uScan: { value: 0 }, uOpacity: { value: 1 }, uScatter: { value: 0 } };
  const U = (extra) => Object.assign({}, { uTime: common.uTime, uScan: common.uScan, uOpacity: common.uOpacity, uScatter: common.uScatter }, extra);
  const ptsMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: U({ uPR: { value: PR }, uSize: { value: isMobile() ? 2.0 : 1.7 }, uColA: { value: new THREE.Color(0x2f6fe0) }, uAcid: { value: new THREE.Color(0xe2b46d) } }),
    vertexShader: `attribute float aSeed;attribute vec3 aN;uniform float uTime,uScan,uScatter,uPR,uSize;varying float vScan,vSeed,vFace,vLit;
    float h(float s){return fract(sin(s*91.7)*437.5);}
    void main(){vec3 p=position;float r=h(aSeed);
      vec3 d=normalize(vec3(h(aSeed*1.3)-.5,h(aSeed*2.7)-.5,h(aSeed*3.9)-.5)+1e-4);
      p+=d*uScatter*(.4+r*2.4);p.y+=uScatter*r*.9;
      vec2 rd=normalize(p.xz+1e-4);p.xz+=rd*sin(uTime*1.3+p.y*3.)*.004;
      vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
      float band=exp(-pow((position.y-uScan)*7.,2.));vScan=band;vSeed=r;vec3 nv=normalize(normalMatrix*aN);vFace=nv.z;vLit=dot(nv,normalize(vec3(-.45,.55,.7)));
      gl_PointSize=uSize*uPR*(1.+band*1.6+uScatter*.5)*(5.6/-mv.z);}`,
    fragmentShader: `precision highp float;uniform vec3 uColA,uAcid;uniform float uOpacity;varying float vScan,vSeed,vFace,vLit;
    void main(){vec2 c=gl_PointCoord-.5;float r=length(c);if(r>.5)discard;float a=smoothstep(.5,.05,r);
      vec3 col=mix(uColA,vec3(.85,.95,1.),vScan);if(vSeed>.988)col=uAcid;
      float edge=pow(1.-clamp(abs(vFace),0.,1.),1.5);float fr=smoothstep(-.2,.7,vFace);float I=(.16+.3*fr+.55*edge+.22*max(vLit,0.))*(vFace<0.?.5:1.);col=mix(col,vec3(.62,.8,1.),edge*.55);gl_FragColor=vec4(col,a*uOpacity*(I+vScan*.7));}`
  });
  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ptsGeo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1)); ptsGeo.setAttribute('aN', new THREE.BufferAttribute(nrm, 3));
  const body = new THREE.Group(), inner = new THREE.Group(); inner.position.y = -.185; body.add(inner);
  inner.add(new THREE.Points(ptsGeo, ptsMat));

  const lineMat = (base, col, key) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: U({ uBase: { value: base }, uCol: { value: new THREE.Color(col) }, uMul: key }),
    vertexShader: `uniform float uScan,uScatter;varying float vB,vF;void main(){vF=1.-clamp(uScatter*1.4,0.,1.);vB=exp(-pow((position.y-uScan)*5.,2.));vec3 p=position;p.y+=uScatter*.3;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `precision highp float;uniform float uOpacity,uBase,uMul;uniform vec3 uCol;varying float vB,vF;void main(){gl_FragColor=vec4(mix(uCol,vec3(.9,.97,1.),vB),(uBase+vB*.7)*uOpacity*uMul*vF);}`
  });
  const contourMul = { value: 1 }, skelMul = { value: 0 };
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3));
  inner.add(new THREE.LineSegments(cg, lineMat(.1, 0x3d8bff, contourMul)));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sk, 3));
  inner.add(new THREE.LineSegments(sg, lineMat(.55, 0x8fc0ff, skelMul)));
  const jg = new THREE.BufferGeometry(); jg.setAttribute('position', new THREE.Float32BufferAttribute(joints.flat(), 3));
  const jointMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: U({ uPR: { value: PR }, uMul: skelMul }),
    vertexShader: `uniform float uPR,uTime,uScatter;varying float vF;void main(){vF=1.-clamp(uScatter*2.,0.,1.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(9.+sin(uTime*2.+position.y*5.)*2.)*uPR*(5.6/-mv.z);}`,
    fragmentShader: `precision highp float;uniform float uOpacity,uMul;varying float vF;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;float a=smoothstep(.5,.15,r)*(1.-smoothstep(.0,.2,r)*.0);gl_FragColor=vec4(.89,.71,.43,a*uOpacity*uMul*vF);}`
  });
  inner.add(new THREE.Points(jg, jointMat));
  scene.add(body);


  // ambient floor rings (lab platform)
  const fl = [];
  for (let r = .5; r <= 1.7; r += .35) { for (let i = 0; i < 90; i++) { const a = i / 90 * 6.2832, b = (i + 1) / 90 * 6.2832; fl.push(Math.cos(a) * r, -1.6, Math.sin(a) * r, Math.cos(b) * r, -1.6, Math.sin(b) * r); } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fl, 3));
  const floorMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: .22 } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision highp float;uniform float uO;void main(){gl_FragColor=vec4(.24,.55,1.,uO);}' });
  const floor = new THREE.LineSegments(fg, floorMat); body.add(floor);
  floor.position.y = 0; floor.rotation.x = 0; floor.position.y = .185 - .0;

  // keyframes per section id
  const K = {
    hero:       { x: 0,    y: -.02, s: 1.1, r: 0,    o: 1,   sk: 0,   sc: 0,   ct: 1,   f: .22 },
    system:     { x: 1.25, y: 0,    s: .98,  r: .35,  o: 1,   sk: .55, sc: 0,   ct: 1,   f: .15 },
    dimensions: { x: 0,    y: 0,    s: 1.1,  r: -.6,  o: .22, sk: 0,   sc: 0,   ct: .6,  f: .05 },
    science:    { x: 1.7,  y: 0,    s: .85,  r: 1.4,  o: .42, sk: 1,   sc: 0,   ct: .3,  f: .1 },
    assessment: { x: -1.6, y: 0,    s: .85,  r: 2.6,  o: .26, sk: .3,  sc: 0,   ct: .8,  f: .05 },
    approach:   { x: 1.7,  y: 0,    s: .9,   r: 3.4,  o: .3,  sk: .6,  sc: 0,   ct: .6,  f: .05 },
    cta:        { x: 0,    y: .1,   s: 1.5,  r: 6.28, o: .95, sk: 0,   sc: 1.1, ct: 0,   f: 0 }
  };
  const order = secs.map(s => s.id);
  const cur = Object.assign({}, K.hero);
  const target = Object.assign({}, K.hero);
  let tops = [];
  const measure = () => { tops = secs.map(s => s.getBoundingClientRect().top + scrollY); };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; });

  const proj = new THREE.Vector3();
  const scanRead = $('#scanRead');
  const hero = $('#hero'), system = $('#system');

  const resize = () => {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.position.z = W / H < .8 ? 5.6 / Math.max(.62, W / H * 1.15) : 5.6; camera.updateProjectionMatrix(); measure();
  };

  let t0 = performance.now(), last = t0, scanY = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const tt = (now - t0) / 1000;
    // find section interpolation
    const y = scrollY + H * .45; let k = 0;
    for (let i = 0; i < tops.length; i++) if (y >= tops[i]) k = i;
    const nxt = Math.min(k + 1, tops.length - 1), span = Math.max(1, tops[nxt] - tops[k]);
    let p = nxt === k ? 0 : smooth(clamp((y - tops[k]) / span * 1.6 - .1, 0, 1));
    const A = K[order[k]], B = K[order[nxt]];
    for (const key in A) target[key] = lerp(A[key], B[key], p);
    const e = 1 - Math.exp(-dt * 3.2);
    for (const key in target) cur[key] = lerp(cur[key], target[key], e);

    const mob = isMobile();
    mouse.sx = lerp(mouse.sx, mouse.x, .05); mouse.sy = lerp(mouse.sy, mouse.y, .05);
    const aspect = W / H;
    const xs = mob ? 0 : cur.x * clamp(aspect / 1.6, .55, 1.2);
    body.position.set(xs, cur.y + (mob ? .15 : 0), 0);
    const sc = cur.s * (mob ? .78 : 1) * (aspect < 1.2 && !mob ? aspect / 1.2 + .15 : 1);
    body.scale.setScalar(sc);
    body.rotation.y = cur.r + mouse.sx * .45 + Math.sin(tt * .25) * .08 + (reduce ? 0 : tt * (cur.sc > .5 ? .12 : 0));
    body.rotation.x = mouse.sy * .06;
    // scan plane ping-pong
    scanY = -1.45 + (Math.sin(tt * .55) * .5 + .5) * 3.2;
    common.uScan.value = scanY; common.uTime.value = tt;
    common.uOpacity.value = mob ? cur.o * .8 : cur.o;
    common.uScatter.value = cur.sc;
    contourMul.value = cur.ct; skelMul.value = cur.sk;
    floorMat.uniforms.uO.value = cur.f * (1 - clamp(cur.sc, 0, 1));
    floor.position.y = -1.6 + .185 - .02;
    camera.position.z = camera.position.z; // keep
    renderer.render(scene, camera);

    if (scanRead) scanRead.textContent = (scanY >= 0 ? '+' : '−') + Math.abs(scanY - .15).toFixed(2);

    // nodes
    const r = system.getBoundingClientRect(), pr = clamp(-r.top / Math.max(1, r.height - H), 0, 1);
    const vis = r.top < H * .5 && r.bottom > H * .5;
    if (vis) {
      setSys(Math.min(SYS.length - 1, Math.floor(pr * SYS.length)));
      body.updateMatrixWorld(true);
      const ry = ((body.rotation.y % 6.2832) + 6.2832) % 6.2832;
      nodeEls.forEach((n, i) => {
        proj.set(...SYS[i][2]).applyMatrix4(inner.matrixWorld).project(camera);
        n.style.transform = `translate(${(proj.x * .5 + .5) * W}px,${(-proj.y * .5 + .5) * H}px)`;
        const front = Math.cos(ry - (xs > 0 ? 0 : 0)) > -.2;
        n.style.opacity = front ? 1 : .15;
      });
    } else nodeEls.forEach(n => n.style.opacity = 0);
    requestAnimationFrame(frame);
  }
  gl = { resize, measure, frame, start: () => { measure(); last = performance.now(); requestAnimationFrame(frame); } };
}

/* ---------- master loop ---------- */
function raf(t) {
  if (lenis) lenis.raf(t);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// scroll-dependent UI
let ticking = false;
function onScroll() {
  $('#nav').classList.toggle('solid', scrollY > 40);
  const y = scrollY + H * .5;
  let k = 0; secs.forEach((s, i) => { if (y >= s.getBoundingClientRect().top + scrollY) k = i; });
  railA.forEach((a, i) => a.classList.toggle('on', i === k));
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// spotlight cards
$$('.card').forEach(c => c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }));

/* ---------- boot ---------- */
function boot() {
  try { initGL(); } catch (err) { console.warn('WebGL unavailable', err); document.documentElement.classList.add('no-webgl'); }
  addEventListener('resize', () => { W = innerWidth; H = innerHeight; if (gl) gl.resize(); });
  const n = $('#loadNum'), bar = $('#loadBar'); let v = 0; const bt = performance.now();
  const id = setInterval(() => {
    v = Math.min(100, (performance.now() - bt) / 1300 * 100); n.textContent = String(Math.floor(v)).padStart(3, '0'); bar.style.width = v + '%';
    if (v >= 100) { clearInterval(id); setTimeout(() => { $('#loader').classList.add('done'); startReveal(); }, 250); }
  }, 40);
  if (gl) gl.start();
  setTimeout(() => gl && gl.measure(), 600); addEventListener('load', () => gl && gl.measure());
}
boot();
})();

/* ---- interactive extras: price toggle and active nav link ---- */
(() => {
  const seg = document.querySelector('.seg'), plans = document.getElementById('plans');
  if (seg && plans) seg.addEventListener('click', e => {
    const b = e.target.closest('button[data-mode]'); if (!b) return;
    seg.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
    plans.querySelectorAll('[data-total]').forEach(el => {
      el.classList.add('swap');
      setTimeout(() => { el.textContent = el.dataset[b.dataset.mode === 'month' ? 'month' : 'total']; el.classList.remove('swap'); }, 180);
    });
  });
  const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    links.forEach(a => a.classList.remove('on')); const a = map.get(e.target.id); if (a) a.classList.add('on');
  }), { rootMargin: '-45% 0px -50% 0px' });
  map.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
})();
(() => {
  const cta = document.getElementById('cta'); if (!cta) return;
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) document.querySelectorAll('.nav-links a.on').forEach(a => a.classList.remove('on')); }), { rootMargin: '-45% 0px -50% 0px' }).observe(cta);
})();
(() => {
  const hero = document.getElementById('hero'); if (!hero) return;
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) document.querySelectorAll('.nav-links a.on').forEach(a => a.classList.remove('on')); }), { rootMargin: '-45% 0px -50% 0px' }).observe(hero);
})();
