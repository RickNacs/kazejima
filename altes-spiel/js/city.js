'use strict';
/* Hindernisse, Schilder, umwerfbare Dinge und die Stadt */

/* ---------- feste Hindernisse ---------- */
const Col = (() => {
  const grid = new Grid(14), PAD = 1.6;
  return {
    grid, group: '', // group: nur im Rennen aktive Absperrungen
    circle(x, z, r, top) { const o = { t: 0, x, z, r, top }; grid.put(o, x - r - PAD, z - r - PAD, x + r + PAD, z + r + PAD); return o; },
    box(x, z, hx, hz, yaw, top) {
      const c = Math.cos(yaw), s = Math.sin(yaw), ex = Math.abs(c) * hx + Math.abs(s) * hz + PAD, ez = Math.abs(s) * hx + Math.abs(c) * hz + PAD, o = { t: 1, x, z, hx, hz, c, s, top };
      grid.put(o, x - ex, z - ez, x + ex, z + ez); return o;
    },
    seg(x1, z1, x2, z2, r, top, g) { const o = { t: 2, x1, z1, x2, z2, r, top, g }, p = r + PAD; grid.put(o, Math.min(x1, x2) - p, Math.min(z1, z2) - p, Math.max(x1, x2) + p, Math.max(z1, z2) + p); return o; }
  };
})();

/* ---------- Schilder: alle Texte auf gemeinsamen Bildern ---------- */
const FONT = '"Barlow Semi Condensed","DIN Alternate","Arial Narrow",sans-serif', DELA = '"Dela Gothic One","Yu Gothic","Hiragino Sans","Meiryo",sans-serif', KANJI = '"Noto Sans JP","Yu Gothic","Hiragino Sans","Meiryo",sans-serif';
const schilderbild = (S, T, licht) => {
  let g, tex, mat, px = 4, py = 4, rowH = 0; const ms = new Mesher(), uv = {};
  function init() {
    const c = document.createElement('canvas'); c.width = S; c.height = T; g = c.getContext('2d');
    tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 16;
    mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 });
    Env.onSet.push(n => mat.emissiveIntensity = licht(n));
    draw('grau', 16, 16, c => { c.fillStyle = '#9aa0a5'; c.fillRect(0, 0, 16, 16); });
  }
  function draw(key, w, h, fn) {
    if (uv[key]) return uv[key];
    if (px + w + 6 > S) { px = 4; py += rowH + 6; rowH = 0; }
    if (py + h > T) console.warn('Schilderbild voll:', key);
    g.save(); g.translate(px, py); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(g, w, h); g.restore();
    const r = uv[key] = [(px + .5) / S, 1 - (py + h - .5) / T, (px + w - .5) / S, 1 - (py + .5) / T]; px += w + 6; rowH = Math.max(rowH, h); return r;
  }
  /* back: Schlüssel der Rückseite, 'same' = gleich, null = keine */
  function put(key, W, H, x, y, z, yaw, back = 'grau') {
    const rx = Math.cos(yaw) * W / 2, rz = -Math.sin(yaw) * W / 2, fx = Math.sin(yaw) * .03, fz = Math.cos(yaw) * .03;
    ms.quad([x - rx + fx, y, z - rz + fz], [x + rx + fx, y, z + rz + fz], [x + rx + fx, y + H, z + rz + fz], [x - rx + fx, y + H, z - rz + fz], [1, 1, 1], uv[key]);
    if (back) ms.quad([x + rx - fx, y, z + rz - fz], [x - rx - fx, y, z - rz - fz], [x - rx - fx, y + H, z - rz - fz], [x + rx - fx, y + H, z + rz - fz], [1, 1, 1], uv[back === 'same' ? key : back]);
  }
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  function fit(g, t, x, y, max, size, weight = 700) { g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(t).width; if (w > max) g.font = `${weight} ${size * max / w}px ${FONT}`; g.fillText(t, x, y); }
  /* Werbebande */
  const banner = (key, t, bg, fg, w = 512, h = 96) => draw(key, w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, t, w / 2, h / 2 + 4, w - 30, h * .74); });
  return { init, draw, put, banner, rr, fit, get material() { return mat; }, get voll() { return [py + rowH, T]; }, finish(scene) { const m = ms.mesh(mat, true, true); scene.add(m); tex.needsUpdate = true; } };
};
/* Signs = Straßenschilder, Banden, Tafeln; Neon = Leuchtreklame, die nachts richtig strahlt */
const Signs = schilderbild(2048, 2048, n => n * .3), Neon = schilderbild(2048, 1024, n => n > .8 ? 1 : n > .2 ? .55 : .1);

/* Fernes ausblenden: auf der großen Karte wird nur gezeichnet, was nah genug ist */
const Fern = (() => {
  const L = []; let n = 0;
  return { dazu(o, x, z, weit) { L.push([o, x, z, weit]); }, liste: L, update(p, k = 1) { for (let i = n % 6; i < L.length; i += 6) { const q = L[i]; q[0].visible = Math.hypot(q[1] - p.x, q[2] - p.z) < q[3] * k + Math.max(0, p.y - 40) * 3; } n++; }, alles(p, k) { for (let i = 0; i < 6; i++) this.update(p, k); } };
})();

/* ---------- Umwerfbares: Pylonen, Kisten, Laternen, Leitpfosten ... ---------- */
const Dyn = (() => {
  const types = {}, all = [], live = [], grid = new Grid(12), d = new THREE.Object3D();
  function type(name, geo, o) { types[name] = Object.assign({ name, geo, list: [], mesh: null, r: .4, loss: .01, up: 3, hy: .4 }, o); }
  function add(name, x, y, z, yaw = 0, s = 1) {
    let T = types[name]; if (KARTE.miami) { const k = name + '@' + Math.floor(x / 300) + '|' + Math.floor(z / 300); T = types[k] || (types[k] = Object.assign({}, T, { list: [], mesh: null, feld: [(Math.floor(x / 300) + .5) * 300, (Math.floor(z / 300) + .5) * 300] })); } // Miami: je Feld ein eigenes Netz, damit nur Nahes gezeichnet wird
    const o = { T, i: T.list.length, x, y, z, yaw, s, px: x, py: y, pz: z, q: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), q0: null, v: [0, 0, 0], w: [0, 0, 0], on: false, t: 0, hit: false };
    o.q0 = o.q.clone(); T.list.push(o); all.push(o); grid.put(o, x - 2.6, z - 2.6, x + 2.6, z + 2.6); return o;
  }
  const put = o => { d.position.set(o.px, o.py, o.pz); d.quaternion.copy(o.q); d.scale.setScalar(o.s); d.updateMatrix(); o.T.mesh.setMatrixAt(o.i, d.matrix); o.T.mesh.instanceMatrix.needsUpdate = true; };
  function build(scene, mat) {
    for (const k in types) {
      const T = types[k]; if (!T.list.length) continue;
      let geo = T.geo; if (T.feld) { geo = new THREE.BufferGeometry(); for (const a in T.geo.attributes) geo.setAttribute(a, T.geo.attributes[a]); geo.setIndex(T.geo.index); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(T.feld[0], 8, T.feld[1]), 235); }
      T.mesh = new THREE.InstancedMesh(geo, T.mat || mat, T.list.length); T.mesh.castShadow = true; T.mesh.receiveShadow = true; T.mesh.frustumCulled = !!T.feld; T.list.forEach(put); scene.add(T.mesh); if (T.feld) Fern.dazu(T.mesh, T.feld[0], T.feld[1], T.weit || 420);
    }
  }
  /* Auto trifft etwas: wegschleudern */
  function hit(o, car, nx, nz) {
    const sp = Math.hypot(car.vx, car.vz); if (sp < 1.5) return 0;
    const T = o.T, k = .55 + Math.random() * .5; if (!o.on) { o.on = true; live.push(o); }
    o.hit = true; o.t = 0; o.v = [car.vx * k + nx * sp * .25, T.up * (.4 + Math.random() * .5) + sp * T.fly, car.vz * k + nz * sp * .25];
    const a = Math.min(14, sp * .45) * (T.spin || 1); o.w = [(Math.random() - .5) * a + car.vz * .15, (Math.random() - .5) * a, (Math.random() - .5) * a - car.vx * .15];
    if (T.onHit) T.onHit(o); return T.loss;
  }
  const dq = new THREE.Quaternion(), ax = new THREE.Vector3();
  function update(dt, px, pz) {
    for (let k = live.length - 1; k >= 0; k--) {
      const o = live[k], T = o.T; o.t += dt; const far = Math.hypot(o.px - px, o.pz - pz);
      if (o.t > 25 && far > 130) { reset(o); live.splice(k, 1); continue; }
      const sp = Math.abs(o.v[0]) + Math.abs(o.v[1]) + Math.abs(o.v[2]); if (o.t > 1 && sp < .25) continue;
      o.v[1] -= 16 * dt; o.px += o.v[0] * dt; o.py += o.v[1] * dt; o.pz += o.v[2] * dt;
      const w = Math.hypot(...o.w); if (w > .01) { ax.set(o.w[0] / w, o.w[1] / w, o.w[2] / w); dq.setFromAxisAngle(ax, w * dt); o.q.premultiply(dq); }
      const g = World.ground(o.px, o.pz).y + T.rest * o.s;
      if (o.py < g) { o.py = g; o.v[1] = o.v[1] < -1.5 ? -o.v[1] * .32 : 0; const f = Math.exp(-3.2 * dt * (o.v[1] ? 3 : 1)); o.v[0] *= f; o.v[2] *= f; const s = Math.exp(-4 * dt); o.w[0] *= s; o.w[1] *= s; o.w[2] *= s; }
      put(o);
    }
  }
  function reset(o) { o.on = o.hit = false; o.px = o.x; o.py = o.y; o.pz = o.z; o.q.copy(o.q0); if (o.T.onReset) o.T.onReset(o); put(o); }
  return { type, add, build, hit, update, grid, live, types, resetAll() { for (const o of live) reset(o); live.length = 0; } };
})();

/* ---------- gemeinsame Materialien ---------- */
const Mat = {
  init() {
    this.plain = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.two = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.white = new THREE.MeshLambertMaterial({ color: '#f1f0ea', polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    Wetter.nasse(this.white); this.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.asphalt = new THREE.MeshLambertMaterial({ map: canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#606266'; g.fillRect(0, 0, w, h); const r = rng(8);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() < .5 ? '20,20,22' : '150,150,150'},.05)`; g.fillRect(r() * w, r() * h, 40 + r() * 120, 30 + r() * 80); }
      for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(28,28,30,.4)'; g.lineWidth = 1.4; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) g.lineTo(x += (r() - .5) * 60, y += (r() - .3) * 40); g.stroke(); }
      grain(g, w, h, 20);
    }, true) });
    Wetter.nasse(this.asphalt); this.paving = new THREE.MeshLambertMaterial({ vertexColors: true, map: canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, w, h); const r = rng(4);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 205 + r() * 26 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 11})`; g.fillRect(x * 64 + 2 + (y % 2) * 0, y * 64 + 2, 60, 60); }
      grain(g, w, h, 14);
    }, true) }); Wetter.nasse(this.paving);
  }
};

const City = (() => {
  const { X, Z, BX, BZ, Y, YS } = STADT;
  const PLAN = [
    ['alt', 'alt', 'buero', 'tanke', 'alt'],
    ['alt', 'turm', 'turm', 'alt', 'buero'],
    ['park', 'werkstatt', 'markt', 'turm', 'alt'],
    ['alt', 'laden', 'alt', 'alt', 'platz']
  ];
  const parked = [], lamps = [], F = {}, mats = {};
  const WAND = [[13.4, 7.54, BX(2) + 12, YS + 6.4, BZ(1) + 18.8, 0], [13.4, 7.54, BX(2) + 19.8, YS + 6.4, BZ(1) + 11, Math.PI / 2], [15.6, 8.78, BX(3) - 9, YS + 6.4, BZ(2) - 17.3, Math.PI], [15.6, 8.78, BX(3) - 18.3, YS + 6.4, BZ(2) - 8, -Math.PI / 2]]; // Videowände: Breite, Höhe, Ort, Richtung
  const WERK = KARTE.miami ? { x: BX(33) + 13, z: BZ(24), yaw: 0 } : { x: BX(1) + 13, z: BZ(2), yaw: 0 }, WUERFEL = 133; // Platz vor der Werkstatt
  let pl, two, white, pave, sc;

  /* Fassaden als gezeichnete Kacheln: 4 Fenster breit, 4 Stockwerke hoch */
  function facade(kind) {
    const S = 512, q = S / 4, mk = () => { const c = document.createElement('canvas'); c.width = S; c.height = S; return c.getContext('2d'); };
    const a = mk(), e = mk(), r = rng(kind.length * 131 + kind.charCodeAt(1)); e.fillStyle = '#000'; e.fillRect(0, 0, S, S);
    const warm = () => ['#ffd58a', '#ffe3ae', '#ffc873', '#dfe9ff'][r() * 4 | 0];
    const glass = (x, y, w, h) => { const t = a.createLinearGradient(x, y, x + w * .4, y + h); t.addColorStop(0, '#7f9db0'); t.addColorStop(.45, '#4a6376'); t.addColorStop(1, '#2f4454'); a.fillStyle = t; a.fillRect(x, y, w, h); };
    const box = (c, x, y, w, h) => { a.fillStyle = c; a.fillRect(x, y, w, h); }, an = (x, y, w, h, c = warm(), k = .55 + r() * .45) => { e.fillStyle = c; e.globalAlpha = k; e.fillRect(x, y, w, h); e.globalAlpha = 1; }, aus = (x, y, w, h) => { e.fillStyle = '#000'; e.fillRect(x, y, w, h); };
    if (kind === 'putz') { // Holzhaus: dunkle Balken, weißer Putz, Gitterfenster und Papierfenster
      box('#fbf5e8', 0, 0, S, S); grain(a, S, S, 12); const H1 = '#4a3427', H2 = '#6a4c38';
      for (let j = 0; j < 4; j++) {
        for (let i = 0; i < 4; i++) {
          const x = i * q, y = j * q, t = r(), X0 = x + 16, Y0 = y + 26, w = q - 32, h = 66;
          if (t < .4) { box(H1, X0 - 4, Y0 - 4, w + 8, h + 8); box('#e8dcc0', X0, Y0, w, h); const l = r() < .7; if (l) an(X0, Y0, w, h, '#ffd08a'); for (let k = 0; k < 13; k++) { box(H2, X0 + k * w / 12.6, Y0, 4, h); if (l) aus(X0 + k * w / 12.6, Y0, 4, h); } box(H2, X0, Y0 + h * .3, w, 4); }
          else if (t < .82) { box(H1, X0 - 4, Y0 - 4, w + 8, h + 8); box('#fffdf4', X0, Y0, w, h); const l = r() < .72; if (l) an(X0, Y0, w, h, '#ffdca0', .9); for (const k of [.25, .5, .75]) { box(H1, X0 + w * k - (k === .5 ? 3 : 1), Y0, k === .5 ? 6 : 2, h); if (l) aus(X0 + w * k - (k === .5 ? 3 : 1), Y0, k === .5 ? 6 : 2, h); } for (const k of [.25, .5, .75]) { box(H1, X0, Y0 + h * k, w, 2); if (l) aus(X0, Y0 + h * k, w, 2); } }
          else { box(H1, X0 + 24, Y0 + 8, 48, 34); glass(X0 + 28, Y0 + 12, 40, 26); }
          box('rgba(60,40,25,.18)', x + 8, Y0 + h + 6, q - 12, 4); box(H1, x - 5, y, 10, q);
        }
        box(H1, 0, j * q, S, 11); box('rgba(40,25,15,.25)', 0, j * q + 11, S, 4); box(H2, 0, j * q + 108, S, 7);
      }
      box(H1, S - 5, 0, 5, S);
    } else if (kind === 'altbau') { // Wohnhaus mit Balkonen, Klimageräten und Wäsche
      box('#f1ede4', 0, 0, S, S); grain(a, S, S, 12); const W = ['#e8533f', '#3f7fc4', '#f2c33a', '#ffffff', '#5aa97a', '#e79ab4', '#8a6fc0'];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = i * q, y = j * q; box('#cfc9bd', x, y + 8, q, 104); box('rgba(40,45,55,.32)', x, y + 8, q, 16); box('#f7f4ec', x + 14, y + 20, 70, 92); glass(x + 18, y + 24, 30, 88); glass(x + 50, y + 24, 30, 88);
        if (r() < .55) { box('rgba(255,250,235,.8)', x + 18, y + 24, 14, 88); box('rgba(255,250,235,.8)', x + 66, y + 24, 14, 88); } if (r() < .5) { an(x + 18, y + 24, 62, 88); aus(x + 47, y + 24, 4, 88); }
        box('#fbfaf6', x + 90, y + 54, 30, 24); box('#5a6066', x + 90, y + 78, 30, 3); a.fillStyle = '#7d858b'; a.beginPath(); a.arc(x + 102, y + 66, 9, 0, TAU); a.fill();
        if (r() < .42) { const n = 3 + (r() * 3 | 0); box('#8d949a', x + 8, y + 32, 80, 2); for (let k = 0; k < n; k++) box(W[r() * 7 | 0], x + 12 + k * 15, y + 34, 12, 20 + r() * 16); }
        box('#ffffff', x, y + 82, q, 32); for (let k = 0; k < 13; k++) box('rgba(90,95,100,.28)', x + k * 10, y + 86, 2, 28); box('#dcd6ca', x, y + 80, q, 5); if (r() < .3) box(W[r() * 7 | 0], x + 24 + r() * 50, y + 80, 26, 24); aus(x, y + 80, q, 34);
        box('#e4dfd3', x, y + 114, q, 14); box('rgba(60,55,45,.3)', x, y + 125, q, 3); box('#dfd9cd', x - 4, y, 8, q); aus(x - 4, y, 8, q);
      }
    } else if (kind === 'ziegel') { // schmales Geschäftshaus: Kacheln und breite Schiebefenster mit Beschriftung
      box('#ded5c8', 0, 0, S, S); for (let y = 0; y < S; y += 8) for (let x = 0; x < S; x += 16) { const v = r() * 22 | 0; a.fillStyle = `rgb(${222 + v},${213 + v},${200 + v})`; a.fillRect(x, y, 15, 7); } grain(a, S, S, 8);
      const T = [['英会話', '#ffd23a'], ['ビリヤード', '#ff7ab8'], ['カラオケ', '#6fe0ff'], ['学習塾', '#ffffff'], ['歯科', '#9dffb0'], ['麻雀', '#ff8a5c'], ['居酒屋', '#ffb347'], ['マンガ', '#ffe45c']], N = ['#ffe3ae', '#dfe9ff', '#ffd58a', '#ffc6de', '#c4f1ff', '#ffe3ae'];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
        const x = i * 256 + 14, y = j * q + 22, w = 228, h = 74; box('#33373c', x - 5, y - 5, w + 10, h + 10); for (let k = 0; k < 4; k++) glass(x + k * 57 + 1, y, 55, h); const l = r() < .74; if (l) an(x, y, w, h, N[r() * 6 | 0], .7 + r() * .3); else if (r() < .5) for (let k = 0; k < 9; k++) box('rgba(250,248,240,.5)', x, y + k * 8, w, 3);
        for (let k = 0; k <= 4; k++) { box('#dfe2e4', x + k * 57 - 2, y, 4, h); aus(x + k * 57 - 2, y, 4, h); } if (r() < .66) { const [t, c] = T[r() * 8 | 0]; for (const g of [a, e]) { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `42px ${DELA}`; if (g === e) aus(x + 6, y + 14, w - 12, 46); g.fillStyle = c; g.fillText(t, x + w / 2, y + h / 2 + 2, w - 16); } }
        box('#b9b0a2', x - 9, y + h + 5, w + 18, 6); if (r() < .4) { box('#f4f3ee', x + 188, y + h + 2, 34, 22); a.fillStyle = '#7d858b'; a.beginPath(); a.arc(x + 201, y + h + 13, 8, 0, TAU); a.fill(); }
      }
    } else if (kind === 'buero') {
      a.fillStyle = '#dcdad4'; a.fillRect(0, 0, S, S); grain(a, S, S, 12);
      for (let j = 0; j < 4; j++) { glass(0, j * q + 26, S, 74); for (let i = 0; i < 16; i++) { const v = r(); a.fillStyle = `rgba(${v < .5 ? '255,255,255' : '10,20,30'},${v * .16})`; a.fillRect(i * 32, j * q + 26, 32, 74); if (r() < .4) { e.fillStyle = warm(); e.globalAlpha = .5 + r() * .5; e.fillRect(i * 32 + 2, j * q + 28, 28, 70); e.globalAlpha = 1; } a.fillStyle = '#eceae4'; a.fillRect(i * 32 - 1.5, j * q + 26, 3, 74); } a.fillStyle = 'rgba(40,40,40,.25)'; a.fillRect(0, j * q + 26, S, 5); }
    } else {
      a.fillStyle = '#7fa6bb'; a.fillRect(0, 0, S, S);
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const v = r(); a.fillStyle = `rgba(${v < .5 ? '235,248,255' : '20,45,65'},${.08 + v * .28})`; a.fillRect(i * 64, j * 64, 64, 64); if (r() < .3) { e.fillStyle = warm(); e.globalAlpha = .4 + r() * .6; e.fillRect(i * 64 + 3, j * 64 + 3, 58, 58); e.globalAlpha = 1; } }
      a.fillStyle = '#dfe9ee'; for (let i = 0; i < 8; i++) { a.fillRect(i * 64 - 1.5, 0, 3, S); a.fillRect(0, i * 64 - 2, S, i % 2 ? 2 : 6); }
    }
    return tex2(a, e);
  }
  function tex2(a, e) { return [a, e].map(g => { const t = new THREE.CanvasTexture(g.canvas); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }); }
  function shopTex() {
    const n = 8, mk = () => { const c = document.createElement('canvas'); c.width = 256 * n; c.height = 256; return c.getContext('2d'); }, a = mk(), e = mk(), r = rng(12), text = (g, t, x, y, s, c, max) => { g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${s}px ${DELA}`; g.fillText(t, x, y, max); };
    e.fillStyle = '#000'; e.fillRect(0, 0, 256 * n, 256); a.fillStyle = '#d8d2c5'; a.fillRect(0, 0, 256 * n, 256);
    // Name, Untertitel, Schild, Schrift, Vorhang (Noren), Holz oder Glas
    [['ラーメン', 'RAMEN', '#c9160f', '#fff3cf', '#c9160f', 1], ['寿司', 'SUSHI', '#f7f2e6', '#1c3f8f', '#1c3f8f', 1], ['ゲーム', 'GAME CENTER', '#2a1266', '#5ff0ff', '', 0], ['抹茶', 'MATCHA-CAFÉ', '#2f6b3f', '#fdf6d8', '#4f8f4a', 1], ['カラオケ', 'KARAOKE', '#d61a7f', '#ffffff', '', 0], ['パン', 'BREZEL-BÄCKER', '#f3c558', '#6d3410', '#fff3dc', 1], ['コンビニ', 'OFFEN 24 H', '#0f8a5a', '#ffffff', '', 0], ['本', 'BUCHWURM', '#3a2f2a', '#ffe9c4', '#7a3e1d', 1]].forEach(([j, t, bg, fg, no, holz], i) => {
      const x = i * 256; a.fillStyle = holz ? '#5a4030' : '#e9eaea'; a.fillRect(x, 0, 256, 256); if (holz) for (let k = 0; k < 16; k++) { a.fillStyle = `rgba(0,0,0,${r() * .16})`; a.fillRect(x + k * 16, 0, 15, 256); }
      for (const g of [a, e]) { g.fillStyle = bg; g.globalAlpha = g === e ? .8 : 1; g.fillRect(x + 6, 8, 244, 62); g.globalAlpha = 1; text(g, j, x + (j.length > 2 ? 78 : 62), 41, 38, fg, j.length > 2 ? 134 : 96); g.fillStyle = fg; Signs.fit(g, t, x + (j.length > 2 ? 199 : 176), 42, j.length > 2 ? 92 : 134, 34); }
      const F = holz ? '#3a281d' : '#aeb6bb'; for (const [q, w] of [[12, 108], [188, 56]]) {
        a.fillStyle = F; a.fillRect(x + q - 4, 80, w + 8, 148); const g = a.createLinearGradient(x + q, 80, x + q + w, 220); g.addColorStop(0, '#9fb8c4'); g.addColorStop(1, '#3c505e'); a.fillStyle = g; a.fillRect(x + q, 84, w, 140); e.fillStyle = holz ? '#ffcf86' : '#eef6ff'; e.fillRect(x + q, 84, w, 140);
        if (holz) for (let k = 1; k < w / 9; k++) { a.fillStyle = F; a.fillRect(x + q + k * 9, 84, 3, 60); e.fillStyle = '#000'; e.fillRect(x + q + k * 9, 84, 3, 60); } else for (let k = 0; k < 3; k++) for (let m = 0; m < w / 13 - 1; m++) { const c = `hsl(${r() * 360},70%,58%)`; a.fillStyle = c; a.fillRect(x + q + 5 + m * 13, 100 + k * 40, 10, 22); e.fillStyle = c; e.fillRect(x + q + 5 + m * 13, 100 + k * 40, 10, 22); }
        if (holz) for (let k = 0; k < 6; k++) { a.fillStyle = `hsl(${20 + r() * 60},60%,55%)`; a.fillRect(x + q + 6 + r() * (w - 22), 190 + r() * 14, 11, 14); }
      }
      a.fillStyle = F; a.fillRect(x + 126, 80, 56, 176); a.fillStyle = holz ? '#f6ecd2' : '#8fa9b5'; a.fillRect(x + 131, 86, 46, 166); e.fillStyle = holz ? '#ffd79a' : '#e6f4ff'; e.fillRect(x + 131, 86, 46, 166); for (const k of [.33, .66]) { a.fillStyle = F; a.fillRect(x + 131, 86 + 166 * k, 46, 3); } a.fillRect(x + 153, 86, 3, 166);
      if (no) for (let k = 0; k < 4; k++) { a.fillStyle = no; a.fillRect(x + 122 + k * 16.5, 76, 15, 46); a.fillStyle = 'rgba(255,255,255,.85)'; a.beginPath(); a.arc(x + 129.5 + k * 16.5, 98, 4.4, 0, TAU); a.fill(); e.fillStyle = '#000'; e.fillRect(x + 122 + k * 16.5, 76, 15, 46); }
      if (holz && i !== 5) for (const k of [118, 190]) { for (const g of [a, e]) { g.fillStyle = '#e8301a'; g.beginPath(); g.ellipse(x + k, 104, 9, 13, 0, 0, TAU); g.fill(); } a.fillStyle = '#17181b'; a.fillRect(x + k - 5, 89, 10, 4); a.fillRect(x + k - 5, 115, 10, 4); }
      a.fillStyle = '#8f8a80'; a.fillRect(x, 240, 124, 16); a.fillRect(x + 184, 240, 72, 16);
    });
    return tex2(a, e);
  }

  function walls(kind, x, z, w, d, y, h, tint, floors) {
    const m = F[kind], shop = kind === 'laden', c = tint, x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, o = shop ? Math.floor(Math.abs(Math.sin(x * 12.99 + z * 78.23) * 43758.5)) % 8 / 8 : Math.floor(Math.abs(x * 7 + z * 3)) % 4 / 4;
    const U = l => shop ? Math.max(1, Math.round(l / 6)) / 8 : Math.max(1, Math.round(l / 3)) / 4, V = shop ? 1 : floors / 4;
    m.quad([x0, y, z1], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z1], c, [o, 0, o + U(w), V]); m.quad([x1, y, z0], [x0, y, z0], [x0, y + h, z0], [x1, y + h, z0], c, [o, 0, o + U(w), V]);
    m.quad([x1, y, z1], [x1, y, z0], [x1, y + h, z0], [x1, y + h, z1], c, [o, 0, o + U(d), V]); m.quad([x0, y, z0], [x0, y, z1], [x0, y + h, z1], [x0, y + h, z0], c, [o, 0, o + U(d), V]);
  }
  const flat = (x, z, w, d, y, c, m = pl) => m.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], c, [x / 2 - w / 4, z / 2 - d / 4, x / 2 + w / 4, z / 2 + d / 4]);
  /* Satteldach, First entlang x oder z */
  function gable(m, x, z, w, d, y, h, axis, rc, wc, over = .45) {
    const ax = axis === 'x', L = (ax ? w : d) / 2, B = (ax ? d : w) / 2 + over, P = (u, v, yy) => ax ? [x + u, yy, z + v] : [x + v, yy, z - u], e = y - over * h / B, Lo = L + .15;
    m.quad(P(-Lo, B, e), P(Lo, B, e), P(Lo, 0, y + h), P(-Lo, 0, y + h), rc); m.quad(P(Lo, -B, e), P(-Lo, -B, e), P(-Lo, 0, y + h), P(Lo, 0, y + h), rc);
    const b = B - over; m.tri(P(L, b, y), P(L, -b, y), P(L, 0, y + h - .05), wc); m.tri(P(-L, -b, y), P(-L, b, y), P(-L, 0, y + h - .05), wc);
  }

  const PUTZ = ['#ffffff', '#fbf0dc', '#f3e4c8', '#fff8ec', '#ecdcc0'], ROOF = ['#3a4753', '#46525c', '#4b4646', '#2f5a5c', '#5a4740', '#3b4867'], KACHEL = ['#ffffff', '#f4e6d4', '#ddd0c2', '#cdb9a6', '#e9d3c4', '#ccd6da', '#ecc6b2'];
  /* Ziegelvordach über den Läden */
  function vordach(x, z, nx, nz, len, y, c) { const P = (u, v, h) => [x + nx * v - nz * u, y + h, z + nz * v + nx * u], L = len / 2 - .1; two.quad(P(L, 1.15, 0), P(-L, 1.15, 0), P(-L, 0, .62), P(L, 0, .62), c); two.quad(P(L, 1.15, -.14), P(-L, 1.15, -.14), P(-L, 1.15, 0), P(L, 1.15, 0), mulCol(c, 1.7)); two.quad(P(L, 1.15, -.1), P(-L, 1.15, -.1), P(-L, 0, .1), P(L, 0, .1), col('#5a4030')); }
  /* senkrechtes Leuchtschild: ragt aus der Wand quer zur Straße, W = Breite */
  function reklame(i, x, y, z, nx, nz, W = .95) {
    const H = W * 440 / 116, yaw = Math.atan2(-nz, nx), a = x + nx * (W / 2 + .22), b = z + nz * (W / 2 + .22); pl.box(W + .14, H + .14, .2, a, y - .07, b, col('#24262b'), yaw);
    for (const s of [0, Math.PI]) Neon.put('n' + i, W, H, a + Math.sin(yaw + s) * .09, y, b + Math.cos(yaw + s) * .09, yaw + s, null); Japan.lichter.push([a, y + H / 2, b, y + H / 2 - YS, Japan.LICHT[i], 7.5]);
  }
  /* Reklametafel auf dem Dach */
  function dachtafel(k, x, y, z, nx, nz, W) { const H = W * .45, yaw = Math.atan2(nx, nz); pl.box(W + .3, H + .3, .3, x, y + .75, z, col('#24262b'), yaw); for (const s of [-.36, .36]) pl.box(.16, 1, .16, x + nz * W * s, y - .1, z - nx * W * s, col('#7d858b')); for (const s of [1, -1]) Neon.put('r' + k, W, H, x + nx * .16 * s, y + .9, z + nz * .16 * s, yaw + (s < 0 ? Math.PI : 0), null); Japan.lichter.push([x + nx, y + H / 2, z + nz, 0, [1, .6, .5]]); }
  /* Häuserzeile: alte Holzhäuser mit geschwungenen Ziegeldächern neben schmalen Geschäftshäusern voller Leuchtreklame */
  function house(x, z, w, d, r, axis, nx, nz) {
    const out = (nx ? w : d) / 2, len = nx ? d : w, fx = x + nx * out, fz = z + nz * out, side = u => [fx - nz * u, fz + nx * u]; let y = YS;
    if (r() < .46) {
      const fl = 1 + (r() * 2 | 0), t = col(PUTZ[r() * 5 | 0]), rc = col(ROOF[r() * 6 | 0]), shop = r() < .66; if (shop) { walls('laden', x, z, w, d, y, 4, [1, 1, 1], 1); y += 4; } else { walls('putz', x, z, w, d, y, 3.4, t, 1); y += 3.4; }
      vordach(fx, fz, nx, nz, len, y - .32, rc); if (shop && r() < .7) for (const u of [-.3, .3]) { const [a, b] = side(u * len); Japan.laterne(a + nx * .8, y - 1.05, b + nz * .8, .3); }
      walls('putz', x, z, w, d, y, fl * 3, t, fl); y += fl * 3; Japan.giebel(two, x, z, w, d, y, 2.9 + r() * 1.1, axis, rc, t, 1, .3); if (shop && r() < .5) { const [a, b] = side(len * .42), i = [0, 2, 4, 6, 7, 11][r() * 6 | 0]; reklame(i, a, YS + 4.9, b, nx, nz, .72); }
    } else {
      const fl = 3 + (r() * 4 | 0), t = col(KACHEL[r() * 7 | 0]), k = r() < .42 ? 'altbau' : 'ziegel'; walls('laden', x, z, w, d, y, 4, [1, 1, 1], 1); y += 4; pl.box(nx ? w + .5 : w, .3, nx ? d : d + .5, x, y - .1, z, mulCol(t, .8)); walls(k, x, z, w, d, y, fl * 3.2, t, fl); y += fl * 3.2; flat(x, z, w, d, y, col('#a39f97'));
      for (const [a, b, c, e] of [[0, d / 2 - .1, w, .2], [0, .1 - d / 2, w, .2], [w / 2 - .1, 0, .2, d], [.1 - w / 2, 0, .2, d]]) pl.box(c, .8, e, x + a, y - .1, z + b, mulCol(t, .9));
      // Wassertank und Klimageräte auf dem Dach
      const [ta, tb] = [x - w * .22, z - d * .16]; if (r() < .6) { for (const [a, b] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) pl.box(.12, 1.5, .12, ta + a, y, tb + b, col('#8b9298')); pl.cyl(1.15, 1.15, 1.8, ta, y + 1.5, tb, col('#dfe4e6'), 12); pl.cyl(.1, 1.2, .35, ta, y + 3.3, tb, col('#c4cacd'), 12); } for (let k = 0; k < 2; k++) pl.box(1.1, .9, .5, x + w * .2 + k * 1.4 - .7, y, z - d * .25, col('#e8eaea'));
      if (r() < .3 && len > 11) dachtafel(r() * 4 | 0, fx - nx * .7, y, fz - nz * .7, nx, nz, Math.min(len - 1.6, 9)); const n = fl > 4 && r() < .75 ? 2 : 1, e = r() < .5 ? 1 : -1; for (let k = 0; k < n; k++) { const [a, b] = side(e * (k ? -1 : 1) * (len / 2 - .55)); reklame(r() * 12 | 0, a, YS + 4.7 + k * 1.2, b, nx, nz, fl > 4 ? 1.25 : .95); }
    }
  }
  function rowBlock(cx, cz, r) {
    const half = 24, dep = 11, opts = [[12, 9, 15, 12], [15, 12, 9, 12], [9, 12, 12, 15], [12, 15, 12, 9], [15, 9, 12, 12]];
    for (const [sx, sz] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const parts = sz ? opts[r() * 5 | 0] : [13, 13]; let t = sz ? -24 : -13;
      for (const w of parts) { const c = t + w / 2; t += w; sz ? house(cx + c, cz + sz * (half - dep / 2), w, dep, r, 'x', 0, sz) : house(cx + sx * (half - dep / 2), cz + c, dep, w, r, 'z', sx, 0); }
      // Getränkeautomaten an der Hauswand
      if (r() < .62) { const u = (r() - .5) * 30, k = r() * 3 | 0; for (let q = 0; q < 2; q++) Dyn.add('automat' + (k + q) % 3, cx + sx * 24.5 + (sz ? u + q * 1.08 : 0), YS, cz + sz * 24.5 + (sx ? u + q * 1.08 : 0), Math.atan2(sx, sz)); }
      if (r() < .5) { const u = (r() - .5) * 34, k = r() * 2 | 0; for (let q = 0; q < 3; q++) Dyn.add('stoff' + k, cx + sx * 25 + (sz ? u + q * 1.9 : 0), YS, cz + sz * 25 + (sx ? u + q * 1.9 : 0), Math.atan2(sx, sz)); }
    }
    Col.box(cx, cz, 24, 24, 0, 60);
  }
  function tower(x, z, w, d, floors, kind, tint) {
    walls('laden', x, z, w + 6, d + 6, YS, 4.4, [1, 1, 1]); flat(x, z, w + 6, d + 6, YS + 4.4, col('#a8a49c'));
    const h = floors * 3.3; walls(kind, x, z, w, d, YS + 4.4, h, tint, floors); const y = YS + 4.4 + h; flat(x, z, w, d, y - .6, col('#8f8c86'));
    for (const [a, b, c, e] of [[0, d / 2, w, .4], [0, -d / 2, w, .4], [w / 2, 0, .4, d], [-w / 2, 0, .4, d]]) pl.box(c, .7, e, x + a, y - .6, z + b, col('#c9c6bf'));
    pl.box(5, 2.6, 4, x - w * .2, y - .6, z + d * .15, col('#b9b6af')); pl.box(2.4, 1.3, 2.4, x + w * .25, y - .6, z - d * .2, col('#d5d8da')); pl.cyl(.09, .14, 9, x + w * .2, y - .6, z + d * .25, col('#c23b32'), 6);
    Col.box(x, z, w / 2 + 3, d / 2 + 3, 0, y); for (const [a, b, i] of [[1, 0, 3], [-1, 0, 1], [0, 1, 5], [0, -1, 0]]) { if (WAND.some(q => Math.hypot(q[2] - x - a * w / 2, q[4] - z - b * d / 2) < 2)) continue; const u = (a ? d : w) / 2 - .8; reklame((i + floors) % 12, x + a * w / 2 - b * u, YS + 5.4, z + b * d / 2 + a * u, a, b, 1.9); }
  }
  /* eine Marktbude mit Stoffdach, Schild und Papierlaternen; Vorderseite Richtung yaw */
  function bude(m, tw, x, y, z, yaw, i, W = 4.4) {
    const c = Math.cos(yaw), s = Math.sin(yaw), P = (u, h, v) => [x + c * u + s * v, y + h, z - s * u + c * v], box = (w, h, d, u, b, v, k) => { const p = P(u, b, v); m.box(w, h, d, p[0], p[1], p[2], k, yaw); }, H = col('#9a6b43'), D = 3, F = [['#d8331f', '#fff6e6'], ['#2f8fd0', '#ffffff'], ['#e8a72e', '#fff6e6'], ['#2f8f5b', '#fff6e6'], ['#c9408f', '#ffffff']][i];
    box(W - .2, .95, .7, 0, 0, D / 2 - .4, H); box(W - .1, .1, .9, 0, .95, D / 2 - .4, mulCol(H, 1.3)); box(W - .2, 2.3, .1, 0, 0, -D / 2 + .1, mulCol(H, .8)); for (const u of [-1, 1]) for (const v of [-1, 1]) box(.14, 2.9, .14, u * (W / 2 - .1), 0, v * (D / 2 - .1), mulCol(H, .7));
    for (let k = 0; k < 8; k++) { const a = -W / 2 - .3 + k * (W + .6) / 8, b = a + (W + .6) / 8, q = col(F[k % 2]); tw.quad(P(a, 2.75, D / 2 + .9), P(b, 2.75, D / 2 + .9), P(b, 3.5, 0), P(a, 3.5, 0), q); tw.quad(P(b, 2.85, -D / 2 - .3), P(a, 2.85, -D / 2 - .3), P(a, 3.5, 0), P(b, 3.5, 0), q); }
    const p = P(0, 0, D / 2 + .95), h = W * 74 / 300; Signs.put('bude' + i, W + .5, h + .1, p[0], y + 2.75 - h * .45, p[2], yaw, 'same'); for (const u of [-1, 1]) { const q = P(u * (W / 2 + .3), 1.95, D / 2 + .7); Japan.laterne(q[0], q[1], q[2], .27, u > 0 ? '#e8301a' : '#fff0cf'); } const q = P(0, 0, D / 2 + .9); Japan.lichter.push([q[0], y + 2, q[2], 2, [1, .62, .32], 6]);
    for (let k = 0; k < 5; k++) box(.42, .16, .3, -W / 2 + .7 + k * (W - 1.4) / 4, 1.05, D / 2 - .4, col(['#e2542c', '#f0b429', '#6aa84f', '#fff1d0', '#c0392b'][(k + i) % 5])); Col.box(x, z, W / 2 + .1, D / 2, yaw, y + 3);
  }
  /* Strommasten mit durchhängenden Kabeln, immer auf einer Straßenseite */
  function strom() {
    const g = col('#a7a59f'), dk = col('#2b2c30'), H = 9.6; const zug = (L, nx, nz) => {
      L.forEach(([x, z], k) => { pl.cyl(.13, .2, H + .5, x, YS, z, g, 7); Col.circle(x, z, .18, YS + 6); for (const h of [H - .2, H - 1]) pl.box(nx ? 1.3 : .12, .12, nx ? .12 : 1.3, x + nx * .4, YS + h, z + nz * .4, g); if (k % 3 === 1) pl.cyl(.32, .32, .95, x - nx * .36, YS + 6.6, z - nz * .36, col('#b9bcbc'), 10); });
      for (let k = 0; k < L.length - 1; k++) { const [x0, z0] = L[k], [x1, z1] = L[k + 1], l = Math.hypot(x1 - x0, z1 - z0); for (const [o, h, w] of [[.05, H - .06, .022], [.9, H - .06, .022], [.45, H - .86, .022], [.25, 7.1, .045]]) { let a = null; for (let i = 0; i <= 5; i++) { const t = i / 5, p = [lerp(x0, x1, t) + nx * o, YS + h - l * .11 * t * (1 - t), lerp(z0, z1, t) + nz * o]; if (a) two.rod(a, p, w, dk, 3); a = p; } } }
    };
    for (let j = 0; j < 4; j++) zug(Array.from({ length: 10 }, (_, k) => [BX(k >> 1) + (k % 2 ? 19 : -19), BZ(j) + 25.9]), 0, 1); for (let i = 0; i < 5; i++) zug(Array.from({ length: 8 }, (_, k) => [BX(i) + 25.9, BZ(k >> 1) + (k % 2 ? 19 : -19)]), 1, 0);
  }
  /* Papierlaternen quer über die Straße */
  function laternen(a, b, n, F) { for (const [x, z] of [a, b]) { pl.cyl(.09, .13, 6.9, x, YS, z, col('#4a3427'), 7); pl.cyl(.02, .16, .3, x, YS + 6.9, z, col('#e3b244'), 7); Col.circle(x, z, .14, YS + 5); } Japan.kette(two, [a[0], YS + 6.8, a[1]], [b[0], YS + 6.8, b[1]], n, .75, F, .4); }
  const lamp = (x, z, yaw) => { lamps.push(Dyn.add('lamp', x, YS, z, yaw)); };

  function build(scene, trees) {
    const r = rng(2024); sc = scene; pl = new Mesher(); two = new Mesher(); white = new Mesher(); pave = new Mesher(); const halt = new Mesher();
    for (const k of ['putz', 'altbau', 'ziegel', 'buero', 'glas', 'laden']) {
      const [map, em] = k === 'laden' ? shopTex() : facade(k); F[k] = new Mesher();
      mats[k] = k === 'glas' ? new THREE.MeshStandardMaterial({ vertexColors: true, map, emissiveMap: em, emissive: 0xffffff, metalness: .72, roughness: .16 }) : new THREE.MeshLambertMaterial({ vertexColors: true, map, emissiveMap: em, emissive: 0xffffff });
      Env.onSet.push(n => mats[k].emissiveIntensity = n > .8 ? 1 : n * .7);
    }
    // Asphalt und Markierungen
    const as = new Mesher(), A = World.area('city'); const asp = (a, y = a.h) => as.quad([a.x - a.hw, y, a.z + a.hd], [a.x + a.hw, y, a.z + a.hd], [a.x + a.hw, y, a.z - a.hd], [a.x - a.hw, y, a.z - a.hd], [1, 1, 1], [0, 0, a.hw / 4, a.hd / 4]);
    asp(A); for (const id of ['runway', 'apron', 'paddock', 'fair']) asp(World.area(id)); const am = as.mesh(Mat.asphalt, false); scene.add(am);
    const W = [1, 1, 1], mark = (x, z, w, d, y = Y + .025) => white.quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], W);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const x = X(i), z = Z(j);
      if (j < 4) for (let k = 0; k < 7; k++) mark(x, z + 17 + k * 6.3, .14, 3);
      if (i < 5) for (let k = 0; k < 7; k++) mark(x + 17 + k * 6.3, z, 3, .14);
      for (const [dx, dz, ok] of [[0, 1, j < 4], [0, -1, j > 0], [1, 0, i < 5], [-1, 0, i > 0]]) if (ok) {
        for (let k = 0; k < 7; k++) { const o = -6 + k * 2; dz ? mark(x + o, z + dz * 10.6, .95, 3) : mark(x + dx * 10.6, z + o, 3, .95); }
        dz ? mark(x + dz * 3.9, z + dz * 13.4, 7, .45) : mark(x + dx * 13.4, z - dx * 3.9, .45, 7);
        // Fahrbahnschrift "Halt": oben ist vom ankommenden Auto aus gesehen vorn
        const c = [x + (dz ? dz * 3.9 : dx * 18.6), z + (dz ? dz * 18.6 : -dx * 3.9)], Q = (u, v) => [c[0] + dz * u - dx * v, Y + .024, c[1] - dx * u - dz * v]; halt.quad(Q(-1.25, -3.6), Q(1.25, -3.6), Q(1.25, 3.6), Q(-1.25, 3.6), W);
      }
    }
    { const x = X(3), z = Z(2); for (const s of [1, -1]) for (let k = -4; k <= 4; k++) { if (s < 0 && Math.abs(k) < 2) continue; const o = k * 2, a = Math.SQRT1_2, P = (u, v) => [x + a * (o + u) - s * a * v, Y + .026, z + s * a * (o + u) + a * v]; white.quad(P(-.48, 1.7), P(.48, 1.7), P(.48, -1.7), P(-.48, -1.7), W); } }
    // Blöcke mit Gehweg
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      const cx = BX(i), cz = BZ(j), k = PLAN[j][i], sh = new THREE.Shape(), R = 4, h = 28;
      sh.moveTo(-h + R, -h); sh.lineTo(h - R, -h); sh.quadraticCurveTo(h, -h, h, -h + R); sh.lineTo(h, h - R); sh.quadraticCurveTo(h, h, h - R, h); sh.lineTo(-h + R, h); sh.quadraticCurveTo(-h, h, -h, h - R); sh.lineTo(-h, -h + R); sh.quadraticCurveTo(-h, -h, -h + R, -h);
      const g = new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2);
      pave.add(g, new THREE.Matrix4().makeTranslation(cx, Y, cz), k === 'markt' ? col('#e6d9c2') : k === 'platz' || k === 'tanke' || k === 'werkstatt' ? col('#b9b8b6') : [1, 1, 1], [.45, .45]);
      BLOCK[k](cx, cz, r, trees);
      for (const s of [-15, 15]) { lamp(cx + s, cz - 26.6, 0); lamp(cx - s, cz + 26.6, Math.PI); lamp(cx - 26.6, cz + s, Math.PI / 2); lamp(cx + 26.6, cz - s, -Math.PI / 2); }
      if (k !== 'park') for (const s of [-1, 1]) for (const [a, b] of [[s * 5, k === 'markt' ? 0 : 26.2], [-s * 5, -26.2], [26.2, s * 6], [-26.2, -s * 6]]) if (b && r() < .72) trees(r() < .85 ? 'kirsche' : 'laub', cx + a, cz + b, .6 + r() * .12);
      if (r() < .6) Dyn.add('tonne', cx + 25.6, YS, cz + 21, 0); if (r() < .6) Dyn.add('tonne', cx - 25.6, YS, cz - 20, 0);
    }
    strom();
    // Papierlaternen über der Tempelstraße, am Nordtor der Stadt und am Stadtkurs
    const tx = BX(2), RW = ['#e8301a', '#fff0cf']; for (const u of [-22, -11, 2, 17.5, 25]) laternen([tx + u, Z(3) - 9.3], [tx + u, Z(3) + 9.3], 11, u % 2 ? ['#e8301a'] : RW); for (const v of [-20, -8, 6, 20]) laternen([X(2) - 9.3, BZ(2) + v], [X(2) + 9.3, BZ(2) + v], 11, v % 4 ? ['#e8301a'] : RW); for (const v of [-19, 0, 19]) laternen([X(4) - 9.3, BZ(1) + v], [X(4) + 9.3, BZ(1) + v], 11, v ? ['#e8301a'] : RW); for (const u of [-8, 8]) laternen([BX(3) + u, Z(4) - 9.3], [BX(3) + u, Z(4) + 9.3], 11, RW);
    // Riesen-Leinwände rund um die große Kreuzung
    Japan.leinwand(pl, X(3), Z(2), WAND);
    scene.add(halt.mesh(new THREE.MeshLambertMaterial({ map: canvasTex(128, 384, g => { g.clearRect(0, 0, 128, 384); g.fillStyle = '#f1f0ea'; Japan.senkrecht(g, '止まれ', 64, 4, 376, 122, KANJI, 700); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), false));
    for (const k in F) if (!F[k].empty) scene.add(F[k].mesh(mats[k]));
    scene.add(pl.mesh(Mat.plain), two.mesh(Mat.two), white.mesh(Mat.white, false), pave.mesh(Mat.paving, false));
  }

  const BLOCK = {
    alt: (x, z, r) => rowBlock(x, z, r),
    turm(x, z, r, trees) {
      const k = r() < .6 ? 'glas' : 'buero'; tower(x - 9, z - 8, 18, 18, 11 + r() * 8 | 0, k, k === 'glas' ? [1, 1, 1] : col('#f0e8dc')); tower(x + 12, z + 11, 15, 15, 7 + r() * 5 | 0, k === 'glas' ? 'buero' : 'glas', [1, 1, 1]);
      trees('kirsche', x + 15, z - 16, .85); trees('kirsche', x - 16, z + 17, .85); Japan.schirm(pl, x - 10, YS, z + 15);
    },
    buero(x, z, r, trees) {
      for (const s of [-1, 1]) { const f = 5 + r() * 4 | 0; walls('buero', x + s * 13, z, 15, 42, YS, f * 3.3, [1, 1, 1], f); flat(x + s * 13, z, 15, 42, YS + f * 3.3, col('#9a968f')); pl.box(4, 1.8, 6, x + s * 13, YS + f * 3.3, z + 8, col('#c9cccd')); Col.box(x + s * 13, z, 7.5, 21, 0, YS + f * 3.3); }
      for (const s of [-12, 0, 12]) trees('kirsche', x, z + s, .75); for (const s of [-1, 1]) { reklame(s > 0 ? 6 : 10, x + s * 13 - 6, YS + 5, z + 21, 0, 1, 1.25); reklame(s > 0 ? 3 : 8, x + s * 13 + 6, YS + 5, z - 21, 0, -1, 1.25); }
    },
    park(x, z, r, trees) { // japanischer Garten: Koi-Teich, rote Bogenbrücke, Teehaus, Kiesgarten
      flat(x, z, 50, 50, YS + .03, col('#86b257')); const st = col('#a9a59b'), rd = col('#cf3319'), tx = x - 5, tz = z - 3, n = 26, R = (i, k = 1) => { const a = i / n * TAU; return [tx + Math.cos(a) * (11.4 + 1.5 * Math.sin(a * 3 + 1)) * k, tz + Math.sin(a) * (8.4 + 1.1 * Math.sin(a * 2 + .4)) * k]; }, ico = new THREE.IcosahedronGeometry(1, 0), wasser = new Mesher();
      for (let i = 0; i < n; i++) {
        const a = R(i), b = R(i + 1); pl.tri([b[0], YS + .05, b[1]], [a[0], YS + .05, a[1]], [tx, YS + .05, tz], col('#2f5a4f')); wasser.tri([b[0], YS + .24, b[1]], [a[0], YS + .24, a[1]], [tx, YS + .24, tz], [1, 1, 1]);
        const c = R(i, 1.03), q = .75 + r() * .45; pl.add(ico, Mesher.mat(c[0], YS + .12, c[1], q, .34 + r() * .24, q * .8, r() * 6, r() * .5), mulCol(st, .8 + r() * .35)); if (Math.abs((a[0] + b[0]) / 2 - tx) > 3.6) Col.seg(a[0], a[1], b[0], b[1], .45, YS + .7);
      }
      const wm = wasser.mesh(new THREE.MeshStandardMaterial({ color: '#3f97a0', roughness: .06, metalness: .15, transparent: true, opacity: .62 }), false, true); wm.renderOrder = 1; sc.add(wm); Japan.koi(tx, YS + .15, tz);
      for (const [a, b, q] of [[-6.5, 1.5, 1.3], [6.8, -2.2, 1.1], [5.4, 3.2, .8]]) pl.add(ico, Mesher.mat(tx + a, YS + .3, tz + b, q, q * .9, q * .8, a, .3), mulCol(st, .85));
      // Brücke: man kann drüberfahren
      const L = 27, h = 2.1, w = 5, b = World.addRamp({ x: tx, z: tz, yaw: 0, w, l: L, y0: YS, y1: YS + h, top: .5, wood: 1 }), m = 18, hy = u => b.hAt(u * L) + .03, dk = col('#7d3a22'), lk = col('#1d1b1e'); for (let i = 0; i < m; i++) {
        const u = i / m - .5, v = (i + 1) / m - .5, A = (s, q, d = 0) => [tx + s * w / 2, hy(q) - d, tz + q * L]; two.quad(A(-1, v), A(1, v), A(1, u), A(-1, u), i % 2 ? dk : mulCol(dk, 1.25)); two.quad(A(-1, u, .35), A(1, u, .35), A(1, v, .35), A(-1, v, .35), mulCol(dk, .5));
        for (const s of [-1, 1]) { two.quad(A(s, u, .35), A(s, v, .35), A(s, v), A(s, u), rd); for (const [d, q] of [[.98, .09], [.55, .06]]) two.rod([tx + s * w / 2, hy(u) + d, tz + u * L], [tx + s * w / 2, hy(v) + d, tz + v * L], q, rd, 6); if (i % 3 === 0 || i === m - 1) { const e = i === m - 1 ? v : u; pl.cyl(.13, .13, 1.25, tx + s * w / 2, hy(e) - .1, tz + e * L, rd, 8); pl.cyl(.02, .17, .32, tx + s * w / 2, hy(e) + 1.15, tz + e * L, lk, 8); } }
      } for (const s of [-1, 1]) Col.seg(tx + s * w / 2, tz - L * .46, tx + s * w / 2, tz + L * .46, .12, YS + h + 1.2);
      // Teehaus und Kiesgarten
      { const a = x + 15.5, c = z - 16, wt = col('#f8eedb'), hz = col('#4a3324'); pl.box(9.4, .5, 8.4, a, YS, c, hz); pl.box(6.6, 2.7, 5.6, a, YS + .5, c, wt); for (const u of [-3.3, -1.1, 1.1, 3.3]) for (const v of [-2.8, 2.8]) pl.box(.2, 2.7, .2, a + u, YS + .5, c + v, hz); for (const u of [-2.2, 0, 2.2]) { pl.box(1.9, 2.1, .1, a + u, YS + .6, c + 2.82, hz); Japan.gl.k = 1; for (const q of [-.45, .45]) Japan.gl.box(.8, 1.9, .1, a + u + q, YS + .7, c + 2.87, col('#ffe3b0')); Japan.gl.k = 0; } Japan.dach(pl, a, YS + 3.2, c, 5.6, 5.1, 2.1, 2.2, .3, .55, col('#5b4a40'), 3.3, 2.8, hz); Col.box(a, c, 4.7, 4.2, 0, YS + 5); Japan.lichter.push([a, YS + 2, c + 3.6, 2, [1, .75, .42], 7]); }
      sc.add(new Mesher().quad([x + 8, YS + .06, z + 23.5], [x + 23.5, YS + .06, z + 23.5], [x + 23.5, YS + .06, z + 9], [x + 8, YS + .06, z + 9], [1, 1, 1]).mesh(new THREE.MeshLambertMaterial({ map: canvasTex(512, 480, (g, a, b) => { g.fillStyle = '#e4dfd2'; g.fillRect(0, 0, a, b); const S = [[150, 150, 44], [350, 300, 60], [170, 370, 30]]; g.lineWidth = 4; g.strokeStyle = '#bdb6a5'; for (let k = 0; k < 48; k++) { g.beginPath(); g.moveTo(0, k * 10 + 5); g.lineTo(a, k * 10 + 5); g.stroke(); } for (const [u, v, q] of S) { g.fillStyle = '#e4dfd2'; g.beginPath(); g.arc(u, v, q + 34, 0, TAU); g.fill(); for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(u, v, q + 4 + k * 10, 0, TAU); g.stroke(); } g.fillStyle = '#7d9a58'; g.beginPath(); g.arc(u, v, q, 0, TAU); g.fill(); } grain(g, a, b, 14); }) }), false));
      for (const [u, v, q] of [[150, 150, 1.05], [350, 300, 1.5], [170, 370, .75]]) { const a = x + 8 + u / 512 * 15.5, c = z + 9 + v / 480 * 14.5; pl.add(ico, Mesher.mat(a, YS + q * .5, c, q, q * 1.05, q * .8, u, .2), mulCol(st, .75)); Col.circle(a, c, q * .8, YS + q); }
      for (const [a, c] of [[tx + 4.4, tz + 13], [tx - 4.4, tz + 13], [tx + 4.4, tz - 13.5], [tx - 4.4, tz - 13.5], [x + 21, z - 8.5]]) Japan.steinlaterne(pl, a, YS, c, 1.05); Japan.schirm(pl, x + 9.5, YS, z - 8.5);
      for (const [a, c, q] of [[-22, -21, 1], [-13, -23, .85], [3.5, -23, .9], [23, -4, .9], [23, 5.5, .8], [-23, -9, .95], [-23, 4, 1.05], [-22, 17, 1], [-14, 22, .9], [4.5, 22.5, .85], [5.5, 13, .8], [-15.5, 13.5, .85]]) trees('kirsche', x + a, z + c, q + r() * .12); for (const [a, c] of [[-20, 10], [-18.5, -15], [8.5, -13.5], [9.5, 5.5], [-8, 17.5], [19, 6.5]]) trees('busch', x + a, z + c, .9 + r() * .4);
    },
    markt(x, z, r, trees) { // Tempel mit Pagode, davor der kleine Markt
      const st = col('#b7b0a1'); flat(x - 7, z + 10.5, 4.6, 27, YS + .02, st); flat(x + 4, z - 1.6, 26, 3.4, YS + .02, st); Japan.strahler(.42, g => { Japan.halle(g, g, x - 7, YS, z - 13, 16, 10); Japan.pagode(g, x + 14, YS, z - 12.6, 1.1); });
      Japan.strahler(.5, g => Japan.torii(g, x - 7, YS, z + 23, 0, 8, 7.6, { schild: (W, H, a, b, c, q) => Signs.put('tor全開', W, H, a, b, c, q, null) })); for (const s of [-1, 1]) { Col.circle(x - 7 + s * 4, z + 23, .5, YS + 6); for (const v of [1, 8.5, 16]) Japan.steinlaterne(pl, x - 7 + s * 3.6, YS, z + v, 1.1); }
      [[-19.5, 4, Math.PI / 2, 0], [-19.5, 11.5, Math.PI / 2, 2], [19, 5, -Math.PI / 2, 1], [19, 12.5, -Math.PI / 2, 3], [9.5, 20.5, Math.PI, 4]].forEach(([a, b, q, i]) => bude(pl, two, x + a, YS, z + b, q, i)); Japan.schirm(pl, x + 6, YS, z + 5.5); Japan.schirm(pl, x + 9.5, YS, z + 11.5);
      for (const [a, b, q] of [[2.6, 16.5, .95], [-21.5, 20.5, 1], [20.5, 20, 1], [-21, -3.5, .9], [3.6, -22, .8]]) trees('kirsche', x + a, z + b, q);
    },
    tanke(x, z, r, trees) {
      const rot = col('#d3342c'), ws = col('#f6f4ee'); pl.box(26, 1.1, 14, x - 4, YS + 5, z + 6, ws); pl.box(26.3, .5, 14.3, x - 4, YS + 5.3, z + 6, rot);
      for (const [a, b] of [[-12, 0], [-12, 12], [4, 0], [4, 12]]) { pl.box(.6, 5, .6, x + a, YS, z + b, ws); Col.box(x + a, z + b, .4, .4, 0, 13); }
      for (const a of [-9, 1]) { pl.box(1, .2, 9, x + a, YS, z + 6, col('#d9d6ce')); for (const b of [3.4, 8.6]) { pl.box(.8, 1.8, 1.1, x + a, YS + .2, z + b, rot); pl.box(.86, .6, .8, x + a, YS + 1.1, z + b, col('#20262b')); } Col.box(x + a, z + 6, .6, 4.6, 0, YS + 2.2); }
      walls('laden', x - 3, z - 16, 30, 11, YS, 4.2, ws); flat(x - 3, z - 16, 30, 11, YS + 4.2, col('#b9b5ad')); Col.box(x - 3, z - 16, 15, 5.5, 0, 12);
      pl.box(.4, 8, .4, x + 22, YS, z + 20, col('#8f969b')); Signs.put('tanke', 3.2, 4.8, x + 22, YS + 3.6, z + 20.25, 0, 'same'); Signs.put('tankeS', 9.6, 1.05, x - 4, YS + 5.02, z + 13.2, 0, null); Col.circle(x + 22, z + 20, .35, 16); reklame(8, x + 11, YS + 4.4, z - 10.5, 0, 1, .85); trees('kirsche', x - 21, z - 8, .8); trees('kirsche', x + 21, z + 8, .75); for (let k = 0; k < 3; k++) Dyn.add('automat' + k, x + 13 + k * 1.08, YS, z - 11.2, 0);
      parked.push([x + 18, z - 14, 0, 1, '#2f6fb0'], [x + 18, z - 4, .1, 2, '#e0b21f']);
    },
    werkstatt(x, z, r, trees) { // Tuning-Werkstatt: offene Halle mit drei Toren, davor der Platz fürs Auto
      for (let k = 0; k < WUERFEL; k++) r(); // so viele Zufallszahlen verbrauchte der Häuserblock vorher: der Rest der Stadt bleibt gleich
      const dk = col('#1b1d22'), rot = col('#d9301a'), gr = col('#8f969b'), wx = x - 14, F = x - 5; pl.box(18, 8.4, 42, wx, YS, z, dk); pl.box(18.5, .5, 42.5, wx, YS + 8.4, z, rot); flat(wx, z, 18, 42, YS + 8.95, col('#5a5d62')); Col.box(wx, z, 9, 21, 0, YS + 9);
      pl.box(3, 1.4, 5, wx - 2, YS + 8.9, z + 9, col('#c9cccd')); pl.box(3, 1.4, 5, wx - 2, YS + 8.9, z - 11, col('#c9cccd'));
      // Vorderseite leuchtet: ein Bild mit Toren und eins mit dem Namen
      const tuer = canvasTex(2048, 512, (g, w, h) => {
        g.fillStyle = '#1b1d22'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3; i++) {
          const a = 50 + i * 665, b = 615, q = g.createLinearGradient(0, 40, 0, h); q.addColorStop(0, '#fff6dd'); q.addColorStop(.6, '#e9d3a4'); q.addColorStop(.62, '#8c8f94'); q.addColorStop(1, '#5f6267'); g.fillStyle = q; g.fillRect(a, 40, b, h - 40);
          g.fillStyle = '#c33020'; g.fillRect(a, 40, b, 26); for (let k = 0; k < 5; k++) { g.fillStyle = '#ffffff'; g.fillRect(a + 40 + k * 115, 78, 80, 9); }
          g.fillStyle = '#c62a1c'; g.fillRect(a + 26, 190, 120, 210); for (let k = 0; k < 5; k++) { g.fillStyle = '#8f1a10'; g.fillRect(a + 34, 200 + k * 40, 104, 32); g.fillStyle = '#e8e8e8'; g.fillRect(a + 66, 212 + k * 40, 40, 6); } // Werkzeugschrank
          for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) { g.fillStyle = '#17181b'; g.beginPath(); g.arc(a + 480 + j * 82, 372 - k * 44 + 20, 38, 0, TAU); g.fill(); g.fillStyle = ['#c9ccd0', '#c79a3a', '#d9d9d5', '#8d939a'][k]; g.beginPath(); g.arc(a + 480 + j * 82, 372 - k * 44 + 20, 19, 0, TAU); g.fill(); } // Reifenstapel
          g.fillStyle = '#2f62b8'; g.fillRect(a + 200, 130, 16, 300); g.fillRect(a + 400, 130, 16, 300); g.fillStyle = '#3a3d42'; g.fillRect(a + 190, 300, 236, 12); const c = ['#1f5fc4', '#f2b21c', '#e9ebe8'][i]; g.fillStyle = c; Signs.rr(g, a + 212, 232, 192, 58, 14); g.fill(); g.beginPath(); g.moveTo(a + 240, 234); g.lineTo(a + 264, 196); g.lineTo(a + 352, 196); g.lineTo(a + 376, 234); g.fill(); g.fillStyle = '#20303c'; g.beginPath(); g.moveTo(a + 254, 232); g.lineTo(a + 270, 204); g.lineTo(a + 346, 204); g.lineTo(a + 362, 232); g.fill(); g.fillStyle = '#ffeec0'; g.fillRect(a + 220, 246, 34, 14); g.fillRect(a + 362, 246, 34, 14); g.fillStyle = '#141519'; g.fillRect(a + 222, 286, 30, 30); g.fillRect(a + 364, 286, 30, 30);
        }
      });
      const name = canvasTex(1536, 256, (g, w, h) => { g.fillStyle = '#121317'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ff3b24'; g.lineWidth = 10; g.strokeRect(14, 14, w - 28, h - 28); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowBlur = 26; g.shadowColor = g.fillStyle = '#ff5a3c'; g.font = `128px ${DELA}`; g.fillText('Kazejima', 500, 134, 820); g.shadowColor = g.fillStyle = '#59dcff'; g.font = `62px ${DELA}`; g.fillText('TUNING', 1200, 92, 420); g.fillText('改造工場', 1200, 176, 420); });
      const licht = (tex, y, h, d, off, z) => { const m = new THREE.MeshBasicMaterial({ map: tex }), s = new Mesher(), X0 = F + off; s.quad([X0, y, z + d / 2], [X0, y, z - d / 2], [X0, y + h, z - d / 2], [X0, y + h, z + d / 2], [1, 1, 1]); sc.add(s.mesh(m, false, false)); return m; }, tm = licht(tuer, YS + .02, 5, 40, .04, z); licht(name, YS + 5.35, 2.75, 16.5, .32, z - 7); pl.box(.3, 2.95, 16.9, F + .14, YS + 5.25, z - 7, dk); Env.onSet.push(n => tm.color.setScalar(n > .2 ? 1 : .82));
      for (const s of [-1, 0, 1, 2]) pl.box(.35, 5.2, .5, F + .16, YS, z - 6.5 + s * 13 - (s === 2 ? .2 : 0), rot);
      // Vorplatz mit Markierung, Reifenstapel, Werkzeug
      const px = WERK.x, pz = WERK.z; const ring = new Mesher(); for (const [R0, R1, c] of [[3.5, 3.9, [1, .22, .1]], [4.15, 4.3, [1, 1, 1]]]) for (let i = 0; i < 48; i++) { const p = (k, R) => { const a = k / 48 * TAU; return [px + Math.cos(a) * R, YS + .04, pz + Math.sin(a) * R]; }; ring.quad(p(i, R0), p(i + 1, R0), p(i + 1, R1), p(i, R1), c); }
      { const rm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); sc.add(ring.mesh(rm, false, false)); }
      for (const [a, b, n] of [[-3.6, 6.5, 4], [-3.6, -6.5, 3], [-2.2, 7.2, 2], [-3.4, 19, 4]]) { for (let k = 0; k < n; k++) { pl.cyl(.48, .48, .3, x + a, YS + k * .32, z + b, col('#1d1e21'), 14); pl.cyl(.24, .24, .31, x + a, YS + k * .32 + .005, z + b, gr, 10); } Col.circle(x + a, z + b, .5, YS + n * .32); }
      parked.push([x + 5, z + 15.5, Math.PI / 2, 5, '#6a2fb0'], [x + 5, z - 15.5, Math.PI / 2, 6, '#f05a0c'], [x + 5, z - 19.5, Math.PI / 2, 8, '#e9ebe8']); for (const s of [-1, 1]) { reklame(s > 0 ? 9 : 3, F - .6, YS + 4.3, z + s * 21.2, 0, s, 1); Japan.lichter.push([F + 3, YS + 4.4, z + s * 12, 0, [1, .82, .55]]); } Japan.lichter.push([F + 1.2, YS + 6.6, z, 0, [1, .3, .15]]);
      for (const s of [-1, 1]) trees('kirsche', x - 21 + (s > 0 ? 0 : 2), z + s * 24.4, .7);
    },
    laden(x, z, r, trees) {
      walls('laden', x, z - 13, 42, 20, YS, 4.4, [1, 1, 1]); walls('buero', x, z - 13, 42, 20, YS + 4.4, 3.3, [1, 1, 1], 1); flat(x, z - 13, 42, 20, YS + 7.7, col('#a7a49c')); Signs.put('markt', 16, 2.75, x - 8, YS + 4.75, z - 2.9, 0, null); Col.box(x, z - 13, 21, 10, 0, 16); Japan.katze(pl, x + 11, YS + 7.6, z - 9, 1.35); Japan.lichter.push([x + 11, YS + 12, z - 4, 0, [1, .85, .6]]); for (let k = 0; k < 4; k++) Dyn.add('automat' + k % 3, x - 19 + k * 1.08, YS, z - 2.4, 0);
      for (let k = 0; k < 8; k++) { white.quad([x - 21 + k * 6 - .06, YS + .02, z + 20], [x - 21 + k * 6 + .06, YS + .02, z + 20], [x - 21 + k * 6 + .06, YS + .02, z + 10], [x - 21 + k * 6 - .06, YS + .02, z + 10], [1, 1, 1]); if (r() < .55 && k < 7) parked.push([x - 18 + k * 6, z + 15, r() < .5 ? 0 : Math.PI, r() * 9 | 0, ['#c9372c', '#f2f2ee', '#2b2f36', '#3f7f5f', '#d9d4c8', '#1f6fb5'][r() * 6 | 0]]); }
    },
    platz(x, z, r, trees) { // Fernsehturm, drumherum Parkplätze
      Japan.fernsehturm(x, YS, z); walls('laden', x, z, 9, 9, YS, 4, [1, 1, 1], 1); flat(x, z, 9, 9, YS + 4, col('#a7a49c')); Col.box(x, z, 4.5, 4.5, 0, 24);
      for (const b of [-19, 19]) for (let k = 0; k < 9; k++) { const px = x - 22 + k * 5.5; white.quad([px - .06, YS + .02, z + b + 5], [px + .06, YS + .02, z + b + 5], [px + .06, YS + .02, z + b - 5], [px - .06, YS + .02, z + b - 5], [1, 1, 1]); if (r() < .45 && k < 8) parked.push([px + 2.75, z + b, r() < .5 ? 0 : Math.PI, r() * 9 | 0, ['#e07a1f', '#f2f2ee', '#23272e', '#7d2f3a', '#8fa3ad', '#2d5fa3'][r() * 6 | 0]]); }
      for (const s of [-1, 1]) for (const v of [-7, 7]) trees('kirsche', x + s * 21, z + v, .85);
    }
  };
  function drawSigns() {
    Signs.draw('tanke', 160, 240, g => { g.fillStyle = '#d3342c'; g.fillRect(0, 0, 160, 240); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `34px ${DELA}`; g.fillText('給油', 80, 42); Signs.fit(g, 'TANKE', 80, 66, 130, 26); g.fillStyle = '#14181c'; g.fillRect(12, 76, 136, 152); g.fillStyle = '#ffe27a'; ['Super 179 ¥', 'Diesel 169 ¥', 'Turbo 999 ¥'].forEach((t, i) => Signs.fit(g, t, 80, 116 + i * 46, 124, 32, 600)); });
    Signs.draw('tankeS', 640, 70, g => { g.fillStyle = '#d3342c'; g.fillRect(0, 0, 640, 70); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; Signs.fit(g, 'TURBO-TANKE', 210, 37, 340, 60); g.font = `44px ${DELA}`; g.fillText('ターボ給油', 510, 36, 220); });
    Signs.draw('markt', 512, 88, g => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 512, 88); g.fillStyle = '#c9160f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `60px ${DELA}`; g.fillText('ねこ', 92, 46); g.fillStyle = '#1b1d22'; Signs.fit(g, 'NEKO-MARKT', 336, 47, 320, 74); });
  }
  /* für Miami: Fassaden und die Werkstatt mitbenutzen */
  function leihen(scene, m1, m2, m3) { sc = scene; pl = m1; two = m2; white = m3; return { facade, tex2, werkstatt: BLOCK.werkstatt }; }
  return { leihen, X, Z, BX, BZ, Y, YS, PLAN, WERK, build, drawSigns, parked, lamps, gable, flat, bude };
})();
