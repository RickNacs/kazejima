'use strict';
/* Effekte: Qualm, Staub, Funken, Reifenspuren, Gras. Und der ganze Ton, komplett im Browser erzeugt. */

const Fx = (() => {
  const N = 1500, K = 2600; let scene, pts, P, C, S, A, parts = [], head = 0, skid, sp, sc, sk = 0, lo = 1e9, hi = -1, grass, tint = { value: new THREE.Color(1, 1, 1) };
  function init(sc0) {
    scene = sc0; const g = new THREE.BufferGeometry(); P = new Float32Array(N * 3); C = new Float32Array(N * 3); S = new Float32Array(N); A = new Float32Array(N);
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aS', new THREE.BufferAttribute(S, 1)); g.setAttribute('aA', new THREE.BufferAttribute(A, 1));
    pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tint, h: { value: 700 } },
      vertexShader: 'attribute vec3 aC;attribute float aS,aA;uniform float h;varying vec4 v;varying float w;void main(){v=vec4(aC,aA);w=dot(position,vec3(2.1,4.3,1.7));vec4 p=modelViewMatrix*vec4(position,1.);if(aS>1.&&aA<=1.)v.a*=smoothstep(1.5,7.5,-p.z);gl_PointSize=aS*h/max(.5,-p.z);gl_Position=projectionMatrix*p;}',
      // Deckkraft über 1 bedeutet Blütenblatt: scharfer, taumelnder Umriss statt weicher Wolke
      fragmentShader: 'uniform vec3 tint;varying vec4 v;varying float w;void main(){vec2 u=gl_PointCoord-.5;vec3 c=v.r>5.?vec3(v.r-10.,v.gb):v.r>1.?v.rgb:v.rgb*tint;float a=v.a*smoothstep(.5,.12,length(u));if(v.a>1.){float s=sin(w),o=cos(w);u=mat2(o,-s,s,o)*u;u.y/=.35+.6*abs(sin(w*1.7));a=min(1.,(v.a-1.)*4.)*step(length(u),.47)*step(u.x,.3+abs(u.y)*.8);c=v.rgb*mix(tint,vec3(1.),.5);}if(a<.004)discard;gl_FragColor=vec4(c,a);\n#include <encodings_fragment>\n}' }));
    pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts); for (let i = 0; i < N; i++) parts.push({ l: 0 });
    // Reifenspuren: Ringspeicher aus Vierecken
    const q = new THREE.BufferGeometry(); sp = new Float32Array(K * 12); sc = new Float32Array(K * 16); const ix = new Uint32Array(K * 6); for (let i = 0; i < K; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
    q.setAttribute('position', new THREE.BufferAttribute(sp, 3)); q.setAttribute('color', new THREE.BufferAttribute(sc, 4)); q.setIndex(new THREE.BufferAttribute(ix, 1)); skid = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); skid.frustumCulled = false; scene.add(skid);
    Env.onSet.push(() => Env.farbe(tint.value, '#ffffff', '#ffd9bb', '#56648c'));
  }
  function emit(x, y, z, vx, vy, vz, s0, s1, life, a, c, g = 0, drag = 1.6, blatt = 0) { const p = parts[head]; head = (head + 1) % N; Object.assign(p, { x, y, z, vx, vy, vz, s0, s1, l: life, L: life, a, c, g, drag, blatt }); }
  const R = v => (Math.random() - .5) * v;
  const bunt = f => { const h = Math.random() * .2, n = 1 - .5 * Env.night, c = f.map(v => (v + (1 - v) * h) * n); c[0] += 10; return c; }; // jede Wolke etwas anders. Plus 10 heißt: leuchtet auch nachts in der eigenen Farbe
  const smoke = (x, y, z, vx, vz, k = 1, f) => f ? emit(x + R(.35), y + .2, z + R(.35), vx * .62 + R(1.5), .8 + Math.random() * .9, vz * .62 + R(1.5), .9, 3.2 + k * 1.8, 1.1 + Math.random() * .6, .34 + .2 * k, bunt(f), 0, 1.3) : emit(x + R(.3), y + .15, z + R(.3), vx * .25 + R(1.2), .7 + Math.random() * .8, vz * .25 + R(1.2), .7, 2.6 + k * 1.6, .9 + Math.random() * .5, .16 + .16 * k, [.86, .87, .9]); // bunter Rauch zieht länger mit, damit man ihn beim Driften sieht
  const qualm = (x, y, z, vx, vz, f) => emit(x + R(.5), y + .2, z + R(.5), vx + R(2.2), .5 + Math.random() * 1.1, vz + R(2.2), .7, 3.4 + Math.random() * 1.6, 1.4 + Math.random() * .9, .28 + (f ? .1 : 0), f ? bunt(f) : [.9, .91, .94], 0, 1.1); // dichter Rauch beim Burnout
  const dust = (x, y, z, vx, vz, sand) => emit(x + R(.4), y + .15, z + R(.4), vx * .3 + R(1.5), .8 + Math.random(), vz * .3 + R(1.5), .5, 2.4, .8 + Math.random() * .4, .3, sand ? [.8, .66, .43] : [.42, .38, .22]);
  const matsch = (x, y, z, vx, vz) => emit(x + R(.4), y + .12, z + R(.4), vx * .35 + R(3), 1.8 + Math.random() * 3.2, vz * .35 + R(3), .16 + Math.random() * .14, .1, .5 + Math.random() * .4, .95, Math.random() < .3 ? [.2, .26, .1] : [.23, .15, .08], 11, .6); // Matsch von der nassen Wiese
  const gischt = (x, y, z, vx, vz, sp) => emit(x + R(.35), y + .12, z + R(.35), vx * .55 + R(2), .7 + sp * .055 + Math.random() * 1.2, vz * .55 + R(2), .3, 1.3 + sp * .035, .4 + Math.random() * .3, .13, [.78, .84, .9], 2.5, 1.5); // Wasser hinter den Reifen
  const spark = (x, y, z, n, v = 7) => { for (let i = 0; i < n; i++) emit(x, y, z, R(v * 2), Math.random() * v * .8, R(v * 2), .16, .04, .3 + Math.random() * .4, 1, [2.4, 1.3, .35], 14, .4); };
  const splash = (x, z) => { for (let i = 0; i < 70; i++) emit(x + R(3), .1, z + R(3), R(8), 4 + Math.random() * 9, R(8), .5, 1.5, .9 + Math.random() * .7, .75, [.85, .95, 1], 13, .5); };
  const flame = (x, y, z, vx, vz) => emit(x, y, z, vx + R(.8), R(.5), vz + R(.8), .42, .08, .1 + Math.random() * .07, .85, Math.random() < .5 ? [1.2, 1.9, 3.4] : [3, 1.6, .5], 0, .1);
  const confetti = (x, y, z) => { for (let i = 0; i < 140; i++) { const c = new THREE.Color().setHSL(Math.random(), .9, .55); emit(x + R(14), y + 5 + Math.random() * 4, z + R(14), R(5), 1 + Math.random() * 4, R(5), .46, .38, 2.4 + Math.random() * 1.8, 1, [c.r, c.g, c.b], 3.2, 1.2); } };
  const poof = (x, y, z, n, c) => { for (let i = 0; i < n; i++) emit(x, y, z, R(9), Math.random() * 6, R(9), .35, .1, .5 + Math.random() * .4, 1, c, 6, 1); };

  const ROSA = [[1, .56, .71], [1, .44, .61], [1, .7, .81]], petal = (x, y, z, vx, vz) => emit(x + R(1.4), y + .1, z + R(1.4), vx * .42 + R(4), 1.4 + Math.random() * 2.6, vz * .42 + R(4), .21, .19, 1 + Math.random() * .9, .95, ROSA[Math.random() * 3 | 0], 2.2, 1.2, 1);

  function skidMark(c, k, x, y, z, a) {
    const q = c.sk || (c.sk = [null, null, null, null]), p = q[k]; if (a <= .02) { q[k] = null; return; }
    if (!p) { q[k] = [x, y, z, 0, 0, 0]; return; } const dx = x - p[0], dz = z - p[2], d = Math.hypot(dx, dz); if (d < .4) return; if (d > 5) { q[k] = null; return; }
    const w = c.S.tw * .42, nx = -dz / d * w, nz = dx / d * w, o = sk * 12, f = p[5] ? 1 : 0, ax = f ? p[3] : nx, az = f ? p[4] : nz; sp.set([p[0] + ax, p[1], p[2] + az, p[0] - ax, p[1], p[2] - az, x + nx, y, z + nz, x - nx, y, z - nz], o); const e = p[6] || 0; for (let i = 0; i < 4; i++) sc.set([.012, .012, .014, i < 2 ? e : a], sk * 16 + i * 4);
    lo = Math.min(lo, sk); hi = Math.max(hi, sk); sk = (sk + 1) % K; q[k] = [x, y, z, nx, nz, 1, a];
  }
  /* Effekte eines Autos in diesem Bild */
  function car(c, dt, near) {
    if (!near) { c.sk = null; return; } const S = c.S, sf = Math.sin(c.yaw), cf = Math.cos(c.yaw), sp = c.speed, slip = c.gr ? Math.abs(c.vl) : 0, brk = c.in.brk > .6 && c.vf > 9 && c.gr, burn = c.gr && c.in.thr > .9 && c.vf > .5 && c.vf < 8 && c.ax > 6, road = c.off < .5;
    const bo = c.bo || 0, a = bo > .2 ? .72 * bo : c.gr ? clamp((slip - 3.2) * .09, 0, .55) + (brk ? .22 : 0) + (burn ? .3 : 0) + (c.in.hb && sp > 4 ? .3 : 0) : 0, nass = Wetter.nass;
    for (let k = 0; k < 4; k++) { if (k < 2 && (bo > .2 || !brk && slip < 6)) { if (c.sk) c.sk[k] = null; continue; } const s = k % 2 ? -1 : 1, z = k < 2 ? S.zf : S.zr, wx = c.x + sf * z + cf * s * S.tr / 2, wz = c.z + cf * z - sf * s * S.tr / 2, wy = c.y + Math.sin(c.pitch) * z + Math.sin(c.roll) * s * S.tr / 2; skidMark(c, k, wx, wy + .035, wz, road ? Math.min(.7, a) * (1 - .6 * nass) : Math.min(.3 + .3 * nass, a * .5 + (sp > 8 - 5 * nass ? .12 + .3 * nass : 0)));
      if (k > 1 && bo > .2) { const L = -S.L * .12, q = road ? 1 : .6; for (let n = dt * 38 * bo * q; n > 0; n--) if (n >= 1 || Math.random() < n) road ? qualm(wx + sf * L, wy, wz + cf * L, -sf * 1.6 + cf * s * 3.4 + c.vx, -cf * 1.6 - sf * s * 3.4 + c.vz, c.rauch) : nass > .3 ? matsch(wx, wy, wz, -sf * 16, -cf * 16) : dust(wx, wy, wz, -sf * 9, -cf * 9, c.sand > .3); continue; }
      if (k > 1 && road && c.gr && nass > .25 && sp > 7 && Math.random() < dt * Math.min(55, sp * 1.7) * nass) gischt(wx - sf * .4, wy, wz - cf * .4, c.vx, c.vz, sp);
      if (k > 1 && road && a > (c.rauch ? .08 : .16) && Math.random() < dt * 60 * Math.min(1, a * (c.rauch ? 2.6 : 1.7)) * (1 - (c.rauch ? .5 : .75) * nass)) smoke(wx, wy, wz, c.vx, c.vz, Math.min(1, a * 1.5), c.rauch); if (k > 1 && !road && c.gr && sp > 6 && Math.random() < dt * Math.min(40, sp * 1.3)) nass > .3 ? matsch(wx, wy, wz, c.vx, c.vz) : dust(wx, wy, wz, c.vx, c.vz, c.sand > .3); }
    // unter Kirschbäumen wirbelt das Auto Blütenblätter auf
    if (c.gr && sp > 9 && Japan.petals.an) { const k = Japan.nahe(c.x, c.z); if (k > .1) for (let n = Math.min(3, dt * sp * 1.5 * k); n > 0; n--) if (n >= 1 || Math.random() < n) petal(c.x - sf * S.L * .5, c.y, c.z - cf * S.L * .5, c.vx, c.vz); }
    if (near && c.model.knall && c.shift > .06 && c.gear > 1 && c.in.thr > 0 && Math.random() < .3 * c.model.knall) { const L = -S.L / 2 - .15; flame(c.x + sf * L + cf * .5, c.y + .32, c.z + cf * L - sf * .5, c.vx * .97, c.vz * .97); } // Flammen beim Schalten
    if (c.nOn) for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const L = -S.L / 2 - .12 - i * .35; flame(c.x + sf * L + cf * s * .5, c.y + .36 + (S.lift || 0), c.z + cf * L - sf * s * .5, c.vx * .96, c.vz * .96); }
  }
  function update(dt, cam, h) {
    pts.material.uniforms.h.value = h / (2 * Math.tan(cam.fov * Math.PI / 360));
    for (let i = 0; i < N; i++) { const p = parts[i]; if (p.l <= 0) { if (A[i]) { A[i] = 0; S[i] = 0; } continue; } p.l -= dt; const t = 1 - Math.max(0, p.l) / p.L, d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * (p.g ? 1 : d) - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; C.set(p.c, i * 3); S[i] = lerp(p.s0, p.s1, Math.sqrt(t)); A[i] = p.l <= 0 ? 0 : p.blatt + p.a * (1 - t) * Math.min(1, t * 9 + .25); }
    for (const k of ['position', 'aC', 'aS', 'aA']) pts.geometry.attributes[k].needsUpdate = true;
    if (hi >= 0) { const a = skid.geometry.attributes; a.position.updateRange = { offset: lo * 12, count: (hi - lo + 1) * 12 }; a.color.updateRange = { offset: lo * 16, count: (hi - lo + 1) * 16 }; a.position.needsUpdate = a.color.needsUpdate = true; lo = 1e9; hi = -1; }
  }
  function clear() { sc.fill(0); lo = 0; hi = K - 1; sk = 0; for (const p of parts) p.l = 0; }

  /* Grasbüschel wandern mit dem Auto mit */
  const CS = 14, RD = 5, PER = 46, SL = (2 * RD + 1) ** 2; let cells = new Map(), slots = [];
  function makeGrass() {
    const m = new Mesher(), r = rng(9); for (let i = 0; i < 6; i++) { const a = r() * TAU, l = .28 + r() * .34, w = .035 + r() * .03, bx = R0(r) * .28, bz = R0(r) * .28, c = Math.cos(a), s = Math.sin(a), le = .1 + r() * .22; m.tri([bx - c * w, 0, bz - s * w], [bx + c * w, 0, bz + s * w], [bx - s * le, l, bz + c * le], [1, 1, 1]); }
    for (let i = 0; i < m.p.length / 3; i++) { m.n[i * 3] = 0; m.n[i * 3 + 1] = 1; m.n[i * 3 + 2] = 0; const f = m.p[i * 3 + 1] > .05 ? 1.25 : .55; m.c[i * 3] = m.c[i * 3 + 1] = m.c[i * 3 + 2] = f; }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.uniforms.uT = Env.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*.6+instanceMatrix[3][2]*.4;transformed*=smoothstep(3.,6.,distance(cameraPosition,instanceMatrix[3].xyz));transformed.x+=position.y*(sin(uT*2.1+ph)*.18+.08);'); };
    grass = new THREE.InstancedMesh(m.build(), mat, SL * PER); grass.frustumCulled = false; grass.receiveShadow = true; grass.setColorAt(0, new THREE.Color(1, 1, 1)); scene.add(grass); for (let i = 0; i < SL; i++) slots.push(i); const d = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < SL * PER; i++) grass.setMatrixAt(i, d);
  }
  const R0 = r => r() - .5, FL = World.area('field'); // auf dem Bolzplatz ist gemäht
  const D = new THREE.Object3D(), col0 = new THREE.Color(), GC = ['#7fae47', '#5f9c40', '#a6b257', '#6aa544'], FC = ['#f5f1e4', '#ffd84a', '#e8553f', '#b48be0'];
  const frei = (x, z, y) => { const q = World.roadAt(x, z); return !q || q.e > 1.6 || q.y - y > 2.6; }; // unter einer niedrigen Brücke wächst nichts, sonst schaut es durch die Fahrbahn
  function grassUpdate(x, z) {
    if (!grass || !grass.visible) return; grass.material.color.setScalar(1 - .3 * Wetter.nass); const ci = Math.floor(x / CS), cj = Math.floor(z / CS); let ch = false;
    for (const [k, s] of cells) { const i = Math.floor(k / 4096) - 1000, j = k % 4096 - 1000; if (Math.abs(i - ci) > RD || Math.abs(j - cj) > RD) { cells.delete(k); slots.push(s); } }
    for (let i = ci - RD; i <= ci + RD; i++) for (let j = cj - RD; j <= cj + RD; j++) {
      const k = (i + 1000) * 4096 + j + 1000; if (cells.has(k)) continue; const s = slots.pop(); cells.set(k, s); ch = true; const r = rng(k * 7 + 3);
      for (let q = 0; q < PER; q++) {
        const px = (i + r()) * CS, pz = (j + r()) * CS, y = World.terrainY(px, pz), ok = y > 4.1 && y < 72 && World.roadDist(px, pz) > 1.6 && frei(px, pz, y) && !Scheunen.nah(px, pz, 10.5, 1.9) && World.areaDist(FL, px, pz) > .5 && !World.ramps.some(o => Math.abs(px - o.x) < o.R && Math.abs(pz - o.z) < o.R) && noise2(px * .05, pz * .05) + r() * .9 > .1, fl = r() < .05;
        D.position.set(px, y - .03, pz); D.rotation.set(0, r() * TAU, 0); const h = ok ? .75 + r() * .9 : 0; D.scale.set(h, h * (fl ? 1.25 : 1), h); D.updateMatrix(); grass.setMatrixAt(s * PER + q, D.matrix); grass.setColorAt(s * PER + q, col0.set(fl ? FC[r() * 4 | 0] : GC[r() * 4 | 0]));
      }
    }
    if (ch) { grass.instanceMatrix.needsUpdate = true; grass.instanceColor.needsUpdate = true; }
  }
  return { init, car, update, clear, smoke, dust, spark, splash, confetti, poof, makeGrass, grassUpdate, grassOn(v) { if (grass) { grass.visible = v; } } };
})();

/* ================= Ton ================= */
const Snd = (() => {
  let ac, out, sfx, mus, noise, eng = null, others = [], skidG, skidF, windG, windF, regG, regF, rumG, nitG, hornG, sound = true, music = true, bufs = {}, quiet = true;
  const G = (v, to) => { const g = ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const loop = (buf, to, rate = 1) => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(); return s; };
  const set = (p, v, t = .05) => p.setTargetAtTime(v, ac.currentTime, t);

  /* Motor: einzelne Zündungen als kurze Druckstöße, zu einer Schleife zusammengesetzt */
  function engineBuf(cyl) {
    if (bufs[cyl]) return bufs[cyl]; const sr = ac.sampleRate, cyc = .05, cycles = 14, n = Math.round(sr * cyc * cycles), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), r = rng(cyl * 7 + 1), amp = Array.from({ length: cyl }, (_, i) => (cyl === 8 ? [1, .72, .95, .66, 1, .8, .62, .9][i] : 1 - r() * .16)), off = Array.from({ length: cyl }, () => (r() - .5) * .06);
    const f1 = cyl === 4 ? 185 : cyl === 6 ? 150 : 118, f2 = f1 * 3.1, f3 = f1 * 6.7;
    for (let c = 0; c < cycles; c++) for (let k = 0; k < cyl; k++) { const t0 = Math.round((c + (k + off[k]) / cyl) * cyc * sr), a = amp[k] * (1 - r() * .1), len = Math.round(sr * .045), ph = r() * .4; for (let i = 0; i < len; i++) { const t = i / sr, e = Math.exp(-t * 85), v = a * (e * Math.sin(TAU * f1 * t) + .55 * Math.exp(-t * 130) * Math.sin(TAU * f2 * t + ph) + .22 * Math.exp(-t * 210) * Math.sin(TAU * f3 * t) + (r() - .5) * .3 * Math.exp(-t * 260)); d[((t0 + i) % n + n) % n] += v; } }
    let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] = d[i] / m * .9; return bufs[cyl] = b;
  }
  function voice(cyl, to, full) {
    const g = G(0, to), lp = filt('lowpass', 900, .8, g), ws = ac.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 2.4) * .8; ws.curve = c; ws.connect(lp); const pre = G(1, ws), a = loop(engineBuf(cyl), pre); let b = null, sg = null; if (full) { sg = G(.55, g); const l2 = filt('lowpass', 210, .9, sg); b = loop(engineBuf(cyl), l2); }
    return { cyl, g, lp, a, b, stop() { set(g.gain, 0, .05); setTimeout(() => { try { a.stop(); if (b) b.stop(); g.disconnect(); } catch (e) { } }, 300); } };
  }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { ac = new X(); } catch (e) { return; }
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.connect(ac.destination); out = G(.9, cp); sfx = G(sound ? lautT : 0, out); mus = G(0, out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    skidG = G(0, sfx); skidF = [filt('bandpass', 980, 7, skidG), filt('bandpass', 1530, 9, skidG)]; for (const f of skidF) loop(noise, f, .9); windG = G(0, sfx); windF = filt('lowpass', 500, .4, windG); loop(noise, windF, .8); regG = G(0, sfx); regF = G(.5, regG); loop(noise, filt('highpass', 2600, .3, regF), .95); loop(noise, filt('bandpass', 620, .5, regG), .6); rumG = G(0, sfx); loop(noise, filt('lowpass', 130, 1.2, rumG), .5); nitG = G(0, sfx); loop(noise, filt('bandpass', 2300, .7, nitG), 1.1);
    hornG = G(0, sfx); const hf = filt('lowpass', 1900, .6, hornG); for (const f of [392, 494]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(hf); o.start(); } seqInit();
  }
  function engine(c) { if (!ac) return; if (eng) { eng.stop(); eng = null; } if (c) eng = voice(c.S.cyl, sfx, true); }
  function drive(e, c, vol, pan = 1) { const r = c.rpm, th = c.in.thr, k = lerp(.34, 2.75, r) * c.S.tone * (c.ton || 1) * pan; set(e.a.playbackRate, k, .03); if (e.b) set(e.b.playbackRate, k * .5, .03); set(e.lp.frequency, 380 + 4600 * r * (.3 + .7 * th) + 300, .05); set(e.g.gain, vol * (.34 + .3 * r + .36 * th * (c.shift > 0 ? .4 : 1)), .04); }
  /* jedes Bild: eigenes Auto plus die drei nächsten anderen */
  function update(p, cars, cam, on, probe) {
    want = on ? nachts ? 2 : 1 : 0; if (!ac) return; on = on || probe; const m = on ? 1 : 0; if (quiet && !on) return; quiet = !on; if (!eng && on) engine(p); if (eng) { if (on) drive(eng, p, .3); else set(eng.g.gain, 0, .08); }
    const sp = p.speed, sl = p.gr ? clamp((Math.abs(p.vl) - 2.6) / 9, 0, 1) + (p.in.brk > .6 && p.vf > 10 ? .25 : 0) + (p.in.hb && sp > 5 ? .3 : 0) + p.bo * .85 : 0, road = p.off < .5; set(skidG.gain, m * (road ? Math.min(1, sl) * .55 : 0), .05); skidF[0].frequency.value = 900 + sp * 5 + Math.random() * 60; skidF[1].frequency.value = 1420 + sp * 6 + Math.random() * 90;
    set(windG.gain, m * Math.pow(clamp(sp / 75, 0, 1.2), 2) * .2, .1); windF.frequency.value = 300 + sp * 14; set(rumG.gain, m * (p.gr ? (road ? .1 : .8) * clamp(sp / 28, 0, 1) : 0), .06); set(nitG.gain, m * (p.nOn ? .17 : 0), .07);
    const L = on ? cars.filter(c => c !== p).map(c => [c, Math.hypot(c.x - cam.x, c.z - cam.z)]).filter(q => q[1] < 90).sort((a, b) => a[1] - b[1]).slice(0, 3) : [];
    for (const o of others) if (!L.some(q => q[0] === o.c)) { o.v.stop(); o.dead = true; } others = others.filter(o => !o.dead);
    for (const [c, d] of L) { let o = others.find(q => q.c === c); if (!o) { const pn = ac.createStereoPanner ? ac.createStereoPanner() : G(1); pn.connect(sfx); others.push(o = { c, pn, v: voice(c.S.cyl, pn, false), d }); } const dop = clamp(1 - (d - o.d) * .02, .85, 1.18); o.d = d; drive(o.v, c, .2 * Math.pow(1 - d / 90, 2), dop); if (o.pn.pan) o.pn.pan.value = clamp(((c.x - cam.x) * cam.rx + (c.z - cam.z) * cam.rz) / Math.max(6, d), -.8, .8); }
  }
  /* Regen: Rauschen, bei Fahrt etwas lauter. Donner: je weiter weg, desto später und dumpfer */
  function regen(k, v = 0) { if (ac) set(regG.gain, k * (.1 + .05 * Math.min(1, v / 40)), .25); }
  function donner(w) { if (!ac || quiet && !want) return; const k = 1 - w * .22; burst(.5, 1500 * k, 180, .3 * k, 'lowpass', .7, w); burst(3.2, 240, 45, .75 * k, 'lowpass', .8, w + .12); burst(2.4, 150, 40, .5 * k, 'lowpass', 1, w + 1.1); }
  function tone(f, dur, type = 'triangle', vol = .2, to = 0, when = 0, dst) { if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g); g.connect(dst || sfx); o.start(t); o.stop(t + dur + .03); }
  function burst(dur, f0, f1, vol, type = 'lowpass', q = .8, when = 0, dst) { if (!ac) return; const t = ac.currentTime + when, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(dst || sfx); s.start(t, Math.random()); s.stop(t + dur + .02); }
  const play = {
    knips() { burst(.035, 5200, 2600, .5, 'highpass', .8); burst(.05, 3400, 1500, .45, 'bandpass', 1.2, .075); },
    click: () => tone(620, .07, 'triangle', .14, 820), beep: () => { tone(440, .22, 'square', .07); don(0, .8); }, go: () => { tone(880, .6, 'square', .1); tone(1320, .6, 'triangle', .1); don(0, .9); don(.1, .7); },
    crash: v => { const k = clamp(v / 22, .15, 1); burst(.16 + k * .3, 1600 + k * 1200, 160, .5 * k + .1); tone(105, .22, 'sine', .55 * k, 42); if (k > .4) burst(.35, 3800, 1500, .16 * k, 'bandpass', 3, .02); },
    hui: () => { const f = 330 + Math.random() * 260; tone(f, .17, 'triangle', .13, f * 1.7); tone(f * 2, .15, 'sine', .05, f * 3.2); },
    prop: () => { burst(.09, 1500, 420, .3); tone(230, .09, 'triangle', .16, 120); }, land: v => { const k = clamp(v / 14, .1, 1); tone(88, .2, 'sine', .5 * k, 40); burst(.14, 700, 130, .42 * k); },
    glocke: () => { burst(.12, 900, 200, .3, 'lowpass', .8, .72); for (const [f, d, v] of [[98, 7, .5], [99.4, 7, .3], [196, 5, .22], [262, 3.6, .13], [371, 2.4, .09], [530, 1.4, .06]]) tone(f, d, 'sine', v, 0, .72); },
    star: () => [880, 1108.7, 1318.5, 1760].forEach((f, i) => tone(f, .34, 'triangle', .15, 0, i * .065)), kick: v => { tone(170, .16, 'sine', .5, 62); burst(.05, 1200, 300, .25); }, goal: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .5, 'square', .08, 0, i * .1)); burst(1.6, 1100, 700, .22, 'bandpass', .7); },
    flash: () => { burst(.05, 5200, 3200, .4, 'highpass'); burst(.05, 4200, 2600, .3, 'highpass', .8, .09); tone(2600, .5, 'sine', .035, 6800, .12); }, splash: () => { burst(.9, 1500, 260, .7); burst(.5, 4200, 1100, .25, 'bandpass', .7, .05); }, lap: () => { tone(784, .16, 'triangle', .16); tone(1175, .3, 'triangle', .16, 0, .11); },
    tor: () => { tone(82, 1.2, 'sawtooth', .05, 150); tone(210, .8, 'sawtooth', .022, 120, .35); burst(.3, 420, 110, .45, 'lowpass', .7, 1.55); },
    win: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => { tone(f, .36, 'square', .075, 0, i * .13); tone(f / 2, .36, 'triangle', .13, 0, i * .13); }), lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, .4, 'triangle', .15, 0, i * .2)), nope: () => tone(196, .22, 'square', .08, 150)
  };

  /* Musik: zwei Stücke, komplett aus Tönen gebaut. Im Menü das alte japanische Volkslied „Sakura, Sakura“ auf der Koto, beim Fahren ein schnelles Eurobeat-Stück mit Koto und Taiko. */
  let lautT = 1, lautM = 1, seqT = 0, step = 0, md, pad, mood = 0, want = 0; const hz = m => 440 * Math.pow(2, (m - 69) / 12), saiten = {}, T16 = [60 / 80 / 4, 60 / 150 / 4, 60 / 126 / 4], pegel = (t = .08) => { if (!ac) return; set(mus.gain, music ? [.9, .5, .5][mood] * lautM : 0, t); set(pad.gain, [.24, .5, .5][mood], t); };
  function seqInit() { mood = want; md = ac.createDelay(1); md.delayTime.value = T16[mood] * 3; const fb = G(.3, md), w = G(.3, mus); md.connect(fb); md.connect(w); pad = G(.5, mus); pegel(); seqT = ac.currentTime + .1; setInterval(seq, 90); }
  /* gezupfte Saite (Karplus-Strong), je Ton einmal berechnet */
  function saite(m) {
    if (saiten[m]) return saiten[m]; const sr = 24000, f = hz(m), L = Math.round(sr / f + .4), n = Math.round(sr * 1.8), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), r = rng(m * 31 + 5), e = new Float32Array(L), q = new Float32Array(L), c = Math.max(1, Math.round(L * .12)); let lp = 0, mit = 0, mx = 0;
    for (let i = 0; i < L; i++) { lp += (r() * 2 - 1 - lp) * .7; e[i] = lp; } for (let i = 0; i < L; i++) { q[i] = e[i] - .8 * e[(i - c + L) % L]; mit += q[i] / L; } for (let i = 0; i < L; i++) q[i] -= mit;
    const k = Math.pow(10, -3 / (f * 3.4)); for (let i = 0, p = 0; i < n; i++) { const o = (p + 1) % L, y = q[p]; q[p] = k * (.6 * y + .4 * q[o]); p = o; mx = Math.max(mx, Math.abs(y)); d[i] = y * Math.min(1, (n - i) / (sr * .25)); } for (let i = 0; i < n; i++) d[i] *= .9 / mx;
    return saiten[m] = { b, r: f * (L - .4) / sr };
  }
  function koto(m, w, v, d = .9) { const t = ac.currentTime + w, q = saite(m), o = ac.createBufferSource(), g = ac.createGain(); o.buffer = q.b; o.playbackRate.setValueAtTime(q.r * 1.014, t); o.playbackRate.exponentialRampToValueAtTime(q.r, t + .05); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + d, .16); o.connect(g); g.connect(mus); g.connect(md); o.start(t); o.stop(t + d + .8); }
  /* Taiko: „don“ auf dem Fell, „ka“ auf dem Rand */
  function don(w, v, dst) { tone(132, .42, 'sine', v, 47, w, dst); tone(205, .12, 'triangle', v * .35, 92, w, dst); burst(.07, 900, 160, v * .55, 'lowpass', 1, w, dst); }
  function ka(w, v, dst) { burst(.045, 2700, 1500, v, 'bandpass', 2.2, w, dst); tone(840, .05, 'triangle', v * .4, 620, w, dst); }
  function lead(m, d, w, v, von) {
    const t = ac.currentTime + w, f = hz(m), b = ac.createBiquadFilter(), g = ac.createGain(); b.type = 'lowpass'; b.Q.value = 1.1; b.frequency.setValueAtTime(5200, t); b.frequency.exponentialRampToValueAtTime(2300, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setValueAtTime(v * .85, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d + .04); b.connect(g); g.connect(mus); g.connect(md);
    let k = null; if (d > .32) { const l = ac.createOscillator(); k = ac.createGain(); l.frequency.value = 5.8; k.gain.setValueAtTime(0, t + .14); k.gain.linearRampToValueAtTime(17, t + .34); l.connect(k); l.start(t); l.stop(t + d + .06); }
    for (const c of [-9, 8]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = c; o.frequency.setValueAtTime(von ? hz(von) : f, t); o.frequency.exponentialRampToValueAtTime(f, t + .03); if (k) k.connect(o.detune); o.connect(b); o.start(t); o.stop(t + d + .06); }
  }
  // Akkorde; Melodien als [Schritt, Ton, Länge] je Takt
  const F = [53, 57, 60], GG = [55, 59, 62], EM = [52, 55, 59], AM = [57, 60, 64], DM = [50, 53, 57], E = [52, 56, 59], CA = [F, GG, EM, AM, F, GG, AM, AM], CB = [F, GG, EM, AM, DM, EM, F, GG], CC = [AM, AM, F, F, DM, DM, E, E], WURZEL = new Map([[F, 41], [GG, 43], [EM, 40], [AM, 45], [DM, 38], [E, 40]]);
  const MA = [[[0, 69, 3], [3, 72, 3], [6, 74, 2], [8, 76, 4], [12, 74, 2], [14, 72, 2]], [[0, 74, 6], [8, 67, 2], [10, 69, 2], [12, 72, 2], [14, 74, 2]], [[0, 76, 3], [3, 79, 3], [6, 76, 2], [8, 74, 4], [12, 71, 4]], [[0, 72, 3], [3, 69, 7], [12, 67, 2], [14, 69, 2]], [[0, 72, 3], [3, 74, 3], [6, 76, 2], [8, 79, 4], [12, 76, 4]], [[0, 81, 3], [3, 79, 3], [6, 76, 2], [8, 74, 6], [14, 76, 2]], [[0, 76, 8], [8, 74, 2], [10, 72, 2], [12, 74, 4]], [[0, 69, 10]]];
  const MB = [[[0, 81, 3], [3, 81, 3], [6, 79, 2], [8, 81, 4], [12, 84, 4]], [[0, 83, 3], [3, 79, 3], [6, 76, 2], [8, 79, 6], [14, 81, 2]], [[0, 83, 3], [3, 79, 3], [6, 76, 2], [8, 79, 4], [12, 76, 4]], [[0, 76, 3], [3, 74, 3], [6, 72, 2], [8, 76, 8]], [[0, 77, 3], [3, 77, 3], [6, 76, 2], [8, 77, 4], [12, 81, 4]], [[0, 79, 3], [3, 76, 3], [6, 74, 2], [8, 76, 6], [14, 79, 2]], [[0, 81, 4], [4, 79, 2], [6, 81, 2], [8, 84, 4], [12, 81, 4]], [[0, 83, 8], [8, 79, 2], [10, 81, 2], [12, 83, 4]]];
  const MC = [[[0, 76, 2], [2, 77, 2], [4, 76, 2], [6, 72, 2], [8, 71, 4], [12, 69, 4]], [[0, 64, 2], [2, 65, 2], [4, 69, 2], [6, 71, 2], [8, 72, 8]], [[0, 77, 2], [2, 76, 2], [4, 72, 2], [6, 71, 2], [8, 72, 4], [12, 69, 4]], [[0, 65, 2], [2, 69, 2], [4, 71, 2], [6, 72, 2], [8, 77, 8]], [[0, 81, 2], [2, 77, 2], [4, 76, 2], [6, 77, 2], [8, 81, 4], [12, 83, 4]], [[0, 84, 4], [4, 83, 2], [6, 81, 2], [8, 77, 8]], [[0, 76, 2], [2, 77, 2], [4, 76, 2], [6, 72, 2], [8, 71, 2], [10, 72, 2], [12, 71, 2], [14, 69, 2]], [[0, 71, 1], [1, 71, 1], [2, 71, 1], [3, 71, 1], [4, 71, 1], [5, 71, 1], [6, 71, 1], [7, 71, 1], [8, 76, 8]]];
  const s1 = [[0, 69], [4, 69], [8, 71]], s2 = [[0, 69], [4, 71], [8, 72], [12, 71]], s3 = [[0, 69], [4, 71], [6, 69], [8, 65]], s4 = [[0, 64], [4, 60], [8, 64], [12, 65]], s5 = [[0, 64], [4, 64], [6, 60], [8, 59]], SAKURA = [s1, s1, s2, s3, s4, s5, s2, s3, s4, s5, s1, s1, [[0, 64], [4, 65], [8, 71], [10, 69], [12, 65]], [[0, 64]], [[0, 64], [2, 65], [4, 69], [6, 71], [8, 72], [10, 76]], []];
  const a1 = [57, 64, 69], f1 = [53, 60, 69], e1 = [52, 59, 64], SC = [a1, a1, a1, f1, [57, 60, 64], e1, a1, f1, [57, 60, 64], e1, a1, [50, 57, 65], f1, [52, 57, 64], a1, [52, 57, 62]], SB = [45, 45, 45, 41, 45, 40, 45, 41, 45, 40, 45, 38, 41, 45, 45, 40];
  function seq() {
    if (!ac || !music || ac.state !== 'running') { if (ac) seqT = Math.max(seqT, ac.currentTime + .05); return; } if (seqT < ac.currentTime - .5) seqT = ac.currentTime + .05;
    while (seqT < ac.currentTime + .4) { if (want !== mood && step % 4 === 0) { mood = want; step = 0; pegel(.15); md.delayTime.setTargetAtTime(T16[mood] * 3, ac.currentTime, .05); } [sakura, eurobeat, club][mood](seqT - ac.currentTime, step % 16, step >> 4, T16[mood]); seqT += T16[mood]; step++; }
  }
  function sakura(w, st, b, T) {
    const bar = b % 16, c = SC[bar], voll = b > 1; for (const [s, m] of SAKURA[bar]) if (s === st) { koto(m, w, .5, 1.1); if (st % 8 === 0) koto(m - 12, w + .012, .2, 1.1); }
    if (st === 0) { for (const m of c) for (const d of [-5, 5]) padNote(hz(m), d, T * 16, w); bass(hz(SB[bar]), T * 7, w, .3); if (bar % 4 === 0) [2637, 3520, 3136].forEach((f, i) => tone(f, 1.8, 'sine', .022, 0, w + i * .11, mus)); }
    if (st % 4 === 2) koto(c[(st >> 2) % 3], w, .13, .7); if (!voll) return; if (st === 0 || st === 10) don(w, st ? .16 : .26, mus); if (st === 4 || st === 12) ka(w, .09, mus); if (st % 2 === 0) burst(.03, 9500, 8000, st % 4 ? .035 : .022, 'highpass', .8, w, mus); if (bar === 15 && st >= 8 && st % 2 === 0) don(w, .12 + st * .012, mus);
  }
  /* Autotreffen: gerader Beat, federnder Bass und kurze Akkorde */
  let nachts = false; const KC = [[AM, 33], [AM, 33], [F, 29], [GG, 31], [AM, 33], [AM, 33], [DM, 38], [EM, 28]], HOOK = [[0, 76], [3, 76], [6, 74], [8, 72], [11, 69], [14, 72]], HOOK2 = [[0, 81], [3, 79], [6, 76], [10, 74], [12, 76]];
  function club(w, st, b, T) {
    const bar = b % 8, teil = (b >> 3) % 4, [c, wz] = KC[bar], pause = teil === 2 && bar < 4;
    if (!pause) { if (st % 4 === 0) { tone(150, .2, 'sine', .95, 42, w, mus); burst(.02, 3200, 900, .2, 'lowpass', 1, w, mus); } if (st === 4 || st === 12) burst(.15, 2300, 1300, .36, 'bandpass', .8, w, mus); if (st % 4 !== 0) bass(hz(wz + (st % 4 === 3 ? 12 : 0)), T * 1.2, w, st % 4 === 2 ? .5 : .32); }
    burst(st % 4 === 2 ? .09 : .025, 9400, 7800, st % 4 === 2 ? .2 : .06, 'highpass', .8, w, mus);
    if (st === 0) for (const m of c) for (const d of [-7, 7]) padNote(hz(m), d, T * 16, w); if ([2, 5, 10, 13].includes(st)) for (const m of c) pluck(hz(m + 12), T * 2.2, w, .05, 'sawtooth');
    if (teil > 0) for (const [s, m] of bar % 4 === 3 ? HOOK2 : HOOK) if (s === st && (bar % 2 === 0 || bar % 4 === 3)) teil === 3 ? lead(m, T * 2.4, w, .07) : koto(m, w, .3, .4); if (pause && bar === 3 && st >= 8) burst(.05, 2300, 1500, .1 + (st - 8) * .03, 'bandpass', .8, w, mus);
  }
  function eurobeat(w, st, b, T) {
    const bar = b % 8, part = b < 8 ? 0 : 1 + ((b >> 3) - 1) % 5, ruhig = part === 5, c = (part < 3 ? CA : ruhig ? CC : CB)[bar], wz = WURZEL.get(c), M = part === 0 ? null : (part < 3 ? MA : ruhig ? MC : MB)[bar], fill = bar === 7 && st >= 8;
    if (st === 0 && bar === 0) { burst(1.5, 9500, 4200, .3, 'highpass', .5, w, mus); don(w, .9, mus); }
    if (ruhig) { const g = [1, 0, 0, .6, 1, 0, -1, 0, 1, 0, .6, .6, -1, 0, -1, 0][st]; if (g > 0) don(w, .6 * g, mus); else if (g < 0) ka(w, .26, mus); if (st === 0) bass(hz(wz), T * 12, w, .4); }
    else { if (st % 4 === 0) tone(158, .17, 'sine', .85, 46, w, mus); if (st === 4 || st === 12) { burst(.16, 2700, 1300, .36, 'bandpass', .7, w, mus); tone(215, .09, 'triangle', .2, 150, w, mus); } burst(st % 4 === 2 ? .11 : .03, 9200, 7600, st % 4 === 2 ? .22 : .07, 'highpass', .8, w, mus); if (st % 4 === 2) bass(hz(wz), T * 1.1, w, .46); if (st % 4 === 3) bass(hz(wz + 12), T * 1.1, w, .36); if (st % 4 === 2 && part > 1) for (const m of c) pluck(hz(m + 12), T * 1.7, w, .036, 'sawtooth'); }
    if (fill && (st % 2 === 0 || st > 12)) don(w, .3 + (st - 8) * .07, mus); if (st === 0 && part > 2) for (const m of c) for (const d of [-6, 6]) padNote(hz(m), d, T * 16, w);
    if (!ruhig && part !== 1) { const a = [0, 1, 2, 1, 2, 1, 0, 2][st % 8]; koto(c[a] + (st % 8 > 3 ? 24 : 12), w, part === 0 ? .2 : .11, .22); }
    if (M) for (const [s, m, l] of M) if (s === st) { const i = M.findIndex(q => q[0] === s), von = i ? M[i - 1][1] : 0; if (part === 1 || ruhig) { koto(m, w, ruhig ? .3 + (l === 1 ? st * .03 : .16) : .46, T * l + .25); koto(m + 12, w + .008, .12, T * l); } else { lead(m, T * l * .94, w, .085, von); if (part === 4) koto(m, w, .28, T * l); } }
  }
  function bass(f, d, w, v = .42) { const t = ac.currentTime + w, o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; b.type = 'lowpass'; b.Q.value = 5; b.frequency.setValueAtTime(720, t); b.frequency.exponentialRampToValueAtTime(150, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(b); b.connect(g); g.connect(mus); o.start(t); o.stop(t + d + .02); }
  function padNote(f, det, d, w) { const t = ac.currentTime + w, o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; b.type = 'lowpass'; b.frequency.setValueAtTime(480, t); b.frequency.linearRampToValueAtTime(1100, t + d * .6); b.frequency.linearRampToValueAtTime(500, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .22); g.gain.setValueAtTime(.07, t + d * .85); g.gain.linearRampToValueAtTime(0, t + d + .12); o.connect(b); b.connect(g); g.connect(pad); o.start(t); o.stop(t + d + .15); }
  function pluck(f, d, w, v, type = 'square') { const t = ac.currentTime + w, o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = type; o.frequency.value = f; b.type = 'lowpass'; b.frequency.setValueAtTime(3000, t); b.frequency.exponentialRampToValueAtTime(700, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(b); b.connect(g); g.connect(mus); g.connect(md); o.start(t); o.stop(t + d + .02); }
  return {
    club(v) { nachts = v; }, schlag(t) { return ac && music && mood === 2 && ac.state === 'running' ? (step - (seqT - ac.currentTime) / T16[2]) / 4 : t * 2.1; },
    init, engine, update, play, get ctx() { return ac; }, get bus() { return { out, sfx, mus }; }, regen, donner, horn(on) { if (ac) set(hornG.gain, on ? .12 : 0, .012); },
    setSound(v) { sound = v; if (ac) set(sfx.gain, v ? lautT : 0, .03); }, laut(t, m) { lautT = t; lautM = m; if (ac) set(sfx.gain, sound ? t : 0, .03); pegel(.03); }, setMusic(v) { music = v; pegel(); }, suspend(v) { if (ac) v ? ac.suspend() : ac.resume(); }
  };
})();
