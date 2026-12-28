'use strict';
/* Kleine Helfer: Mathe, Zufall, Rauschen, Kurven, Geometrie-Baukasten */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

/* Zufall mit Startwert: die Insel sieht dadurch immer gleich aus */
function rng(seed) {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const NOISE = (() => { const r = rng(90210), v = new Float32Array(65536); for (let i = 0; i < 65536; i++) v[i] = r() * 2 - 1; return v; })();
function noise2(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), w = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = xi & 255, b = (zi & 255) << 8, a1 = (xi + 1) & 255, b1 = ((zi + 1) & 255) << 8;
  return lerp(lerp(NOISE[b + a], NOISE[b + a1], u), lerp(NOISE[b1 + a], NOISE[b1 + a1], u), w);
}
function fbm(x, z, oct) {
  let s = 0, a = .5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise2(x * f + i * 17.3, z * f - i * 9.1); n += a; a *= .5; f *= 2.03; }
  return s / n;
}

/* Glatte Kurve durch Stützpunkte [[x,y],...] ohne Überschwingen */
function curve(pts) {
  const n = pts.length, X = pts.map(p => p[0]), Y = pts.map(p => p[1]), d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (Y[i + 1] - Y[i]) / (X[i + 1] - X[i]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    if (x <= X[0]) return Y[0];
    if (x >= X[n - 1]) return Y[n - 1];
    let i = 0; while (x > X[i + 1]) i++;
    const h = X[i + 1] - X[i], t = (x - X[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * Y[i] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * Y[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/* Punkte [[x,z],...] zu gleichmäßig verteilten Stützstellen machen */
function resample(pts, closed, ds) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], 0, p[1])), closed, 'centripetal');
  c.arcLengthDivisions = pts.length * 40;
  const len = c.getLength(), n = Math.max(4, Math.round(len / ds)), sp = c.getSpacedPoints(n);
  if (closed) sp.pop();
  return pathFrom(sp.map(p => [p.x, p.z]), closed, len);
}
/* Straßenzug mit runden Ecken (für die Stadt) */
function roundedPath(pts, radius, ds) {
  const out = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(radius, l1 / 2, l2 / 2);
    const p = [b[0] + (a[0] - b[0]) / l1 * r, b[1] + (a[1] - b[1]) / l1 * r], q = [b[0] + (c[0] - b[0]) / l2 * r, b[1] + (c[1] - b[1]) / l2 * r];
    const straight = Math.abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 1;
    if (straight) { out.push(b); continue; }
    const mx = p[0] + q[0] - b[0], mz = p[1] + q[1] - b[1]; // Kreismittelpunkt bei 90°-Ecken
    const a0 = Math.atan2(p[1] - mz, p[0] - mx), da = angDiff(Math.atan2(q[1] - mz, q[0] - mx), a0);
    for (let k = 0; k <= 10; k++) out.push([mx + Math.cos(a0 + da * k / 10) * r, mz + Math.sin(a0 + da * k / 10) * r]);
  }
  // gleichmäßig neu abtasten
  const L = [0];
  for (let i = 0; i < out.length; i++) { const a = out[i], b = out[(i + 1) % out.length]; L.push(L[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const len = L[out.length], m = Math.round(len / ds), res = [];
  for (let k = 0, i = 0; k < m; k++) {
    const s = k * len / m; while (L[i + 1] < s) i++;
    const a = out[i], b = out[(i + 1) % out.length], t = (s - L[i]) / Math.max(1e-6, L[i + 1] - L[i]);
    res.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]);
  }
  return pathFrom(res, true, len);
}
function pathFrom(p, closed, len) {
  const n = p.length, r = { n, len, closed, ds: len / (closed ? n : n - 1), x: new Float32Array(n), z: new Float32Array(n), y: new Float32Array(n), tx: new Float32Array(n), tz: new Float32Array(n), k: new Float32Array(n) };
  for (let i = 0; i < n; i++) { r.x[i] = p[i][0]; r.z[i] = p[i][1]; }
  const at = i => closed ? (i + n) % n : clamp(i, 0, n - 1);
  for (let i = 0; i < n; i++) {
    const a = at(i - 1), b = at(i + 1), dx = r.x[b] - r.x[a], dz = r.z[b] - r.z[a], l = Math.hypot(dx, dz) || 1;
    r.tx[i] = dx / l; r.tz[i] = dz / l;
  }
  // Krümmung (positiv = Linkskurve), leicht geglättet
  const raw = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = at(i - 1), b = at(i + 1); raw[i] = angDiff(Math.atan2(r.tx[b], r.tz[b]), Math.atan2(r.tx[a], r.tz[a])) / (2 * r.ds); }
  for (let i = 0; i < n; i++) { let s = 0; for (let j = -2; j <= 2; j++) s += raw[at(i + j)]; r.k[i] = s / 5; }
  return r;
}

/* Farbe als [r,g,b] im linearen Farbraum, zwischengespeichert */
const COL = {};
function col(hex) { if (COL[hex]) return COL[hex]; const c = new THREE.Color(hex); return COL[hex] = [c.r, c.g, c.b]; }
const mixCol = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mulCol = (a, f) => [a[0] * f, a[1] * f, a[2] * f];

/* Sammelt viele Einzelteile in einer einzigen Geometrie: das spart Rechenzeit beim Zeichnen */
class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.ix = []; }
  get empty() { return !this.p.length; }
  add(g, m, c, uvScale) {
    const base = this.p.length / 3, P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    const nm = Mesher.nm.getNormalMatrix(m), v = Mesher.v;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      const cc = typeof c === 'function' ? c(v.x, v.y, v.z, i) : c || (C ? [C.getX(i), C.getY(i), C.getZ(i)] : [1, 1, 1]);
      this.c.push(cc[0], cc[1], cc[2]);
      v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      if (U) this.u.push(U.getX(i) * (uvScale ? uvScale[0] : 1), U.getY(i) * (uvScale ? uvScale[1] : 1)); else this.u.push(0, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i));
    else for (let i = 0; i < P.count; i++) this.ix.push(base + i);
    return this;
  }
  /* Quader; x,y,z = Mitte der Unterseite */
  box(w, h, d, x, y, z, c, ry = 0, rx = 0, rz = 0) { return this.add(Mesher.BOX, Mesher.mat(x, y, z, w, h, d, ry, rx, rz, h / 2), c); }
  cyl(rt, rb, h, x, y, z, c, seg = 8, ry = 0, rx = 0, rz = 0) {
    const key = seg + '|' + (rb ? (rt / rb).toFixed(3) : 'x');
    const g = Mesher.cache[key] || (Mesher.cache[key] = new THREE.CylinderGeometry(rb ? rt / rb : 1, rb ? 1 : 0, 1, seg));
    const s = rb || rt; return this.add(g, Mesher.mat(x, y, z, s, h, s, ry, rx, rz, h / 2), c);
  }
  /* Viereck a,b,c,d gegen den Uhrzeigersinn (von vorn gesehen) */
  quad(a, b, c, d, cc, uv) {
    const s = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; const l = Math.hypot(nx, ny, nz) || 1;
    for (const q of [a, b, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx / l, ny / l, nz / l); this.c.push(cc[0], cc[1], cc[2]); }
    if (uv) this.u.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]); else this.u.push(0, 0, 1, 0, 1, 1, 0, 1);
    this.ix.push(s, s + 1, s + 2, s, s + 2, s + 3); return this;
  }
  tri(a, b, c, cc) {
    const s = this.p.length / 3, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; const l = Math.hypot(nx, ny, nz) || 1;
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx / l, ny / l, nz / l); this.c.push(cc[0], cc[1], cc[2]); this.u.push(0, 0); }
    this.ix.push(s, s + 1, s + 2); return this;
  }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.ix, 1) : new THREE.Uint16BufferAttribute(this.ix, 1));
    g.computeBoundingSphere();
    return g;
  }
  mesh(mat, cast = true, receive = true) { const m = new THREE.Mesh(this.build(), mat); m.castShadow = cast; m.receiveShadow = receive; m.matrixAutoUpdate = false; return m; }
  static mat(x, y, z, sx, sy, sz, ry, rx, rz, lift) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    const up = new THREE.Vector3(0, lift || 0, 0).applyQuaternion(q);
    return m.compose(new THREE.Vector3(x + up.x, y + up.y, z + up.z), q, new THREE.Vector3(sx, sy, sz));
  }
}
Mesher.nm = new THREE.Matrix3(); Mesher.v = new THREE.Vector3(); Mesher.BOX = new THREE.BoxGeometry(1, 1, 1); Mesher.cache = {};

function canvasTex(w, h, draw, repeat, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.encoding = THREE.sRGBEncoding;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8; return t;
}
/* Streut feines Korn über eine Zeichenfläche (Asphalt, Putz ...) */
function grain(g, w, h, amount, seed = 5) {
  const d = g.getImageData(0, 0, w, h), a = d.data, r = rng(seed);
  for (let i = 0; i < a.length; i += 4) { const v = (r() - .5) * amount; a[i] += v; a[i + 1] += v; a[i + 2] += v; }
  g.putImageData(d, 0, 0);
}

/* Raster zum schnellen Finden von Hindernissen in der Nähe */
class Grid {
  constructor(cell) { this.c = cell; this.m = new Map(); }
  put(o, x0, z0, x1, z1) {
    const c = this.c;
    for (let i = Math.floor(x0 / c); i <= Math.floor(x1 / c); i++) for (let j = Math.floor(z0 / c); j <= Math.floor(z1 / c); j++) {
      const k = i * 8192 + j, a = this.m.get(k); if (a) a.push(o); else this.m.set(k, [o]);
    }
  }
  at(x, z) { return this.m.get(Math.floor(x / this.c) * 8192 + Math.floor(z / this.c)) || Grid.none; }
}
Grid.none = [];
