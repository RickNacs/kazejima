'use strict';
/* Alles Japanische: Torii, Pagoden, geschwungene Dächer, Papierlaternen, Leuchtreklame, Kirschblüten */

/* Wie Mesher, aber Teile können nachts leuchten: k = Stärke für alles, was danach kommt */
class Leucht extends Mesher {
  constructor() { super(); this.k = 0; }
  mark(n) { for (let i = n; i < this.u.length; i += 2) { this.u[i] = this.k; this.u[i + 1] = 0; } return this; }
  add(g, m, c) { const n = this.u.length; super.add(g, m, c); return this.mark(n); }
  quad(a, b, c, d, cc) { const n = this.u.length; super.quad(a, b, c, d, cc); return this.mark(n); }
  tri(a, b, c, cc) { const n = this.u.length; super.tri(a, b, c, cc); return this.mark(n); }
}

const Japan = (() => {
  const ROT = '#d9381c', LACK = '#1d1b1e', ZIEGEL = '#3a4753', PUTZ = '#f8eedb', STEIN = '#aaa69c', HOLZ = '#4a3324', GOLD = '#e3b244';
  const uN = { value: 0 }, KUGEL = new THREE.SphereGeometry(1, 10, 7), lichter = [], anim = [];
  let scene, leucht, gl;

  function init(sc) {
    scene = sc; gl = new Leucht(); leucht = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    leucht.onBeforeCompile = s => {
      s.uniforms.uN = uN; s.vertexShader = 'varying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=uv.x;');
      s.fragmentShader = 'uniform float uN;varying float vK;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vK*uN;');
    };
    Env.onSet.push(n => uN.value = n > .8 ? 1.25 : n > .2 ? .8 : .16);
  }

  /* baut etwas, das nachts mit Stärke k angestrahlt wird: fn bekommt den Baukasten dafür */
  function strahler(k, fn) { const q = gl.k; gl.k = k; fn(gl); gl.k = q; }

  /* ---------- Torii ---------- */
  /* yaw = Fahrtrichtung durchs Tor, w = Abstand der Pfosten, h = Höhe; o.schild(W, H, x, y, z, yaw) hängt die Tafel in die Mitte */
  function torii(m, x, y, z, yaw, w, h, o = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw), red = col(ROT), blk = col(LACK), r = o.r || .2 + h * .027, t = o.tief || 1, P = (u, v, q) => [x + c * u + s * q, y + v, z - s * u + c * q];
    for (const k of [-1, 1]) { const a = P(k * w / 2, 0, 0); m.rod(P(k * w / 2, -t, 0), P(k * (w / 2 - h * .02), h * .92, 0), r, red, 12); m.cyl(r * 1.24, r * 1.36, h * .1 + t, a[0], y - t, a[2], blk, 12); }
    m.box(w + h * .24, h * .06, r * 1.2, x, y + h * .7, z, red, yaw); m.box(r * 1.5, h * .16, r * .9, x, y + h * .75, z, red, yaw);
    // die beiden oberen Balken, an den Enden nach oben geschwungen
    const beam = (L, y0, y1, d, cc) => {
      const n = 7, A = (u, up, q) => P(u * (L + (up ? .035 * h : 0)), (up ? y1 : y0) + h * .062 * u * u, q * d);
      for (let i = -n; i < n; i++) { const a = i / n, b = (i + 1) / n; m.quad(A(a, 0, 1), A(b, 0, 1), A(b, 1, 1), A(a, 1, 1), cc); m.quad(A(b, 0, -1), A(a, 0, -1), A(a, 1, -1), A(b, 1, -1), cc); m.quad(A(a, 1, 1), A(b, 1, 1), A(b, 1, -1), A(a, 1, -1), cc); m.quad(A(a, 0, -1), A(b, 0, -1), A(b, 0, 1), A(a, 0, 1), mulCol(cc, .7)); }
      m.quad(A(1, 0, 1), A(1, 0, -1), A(1, 1, -1), A(1, 1, 1), cc); m.quad(A(-1, 0, -1), A(-1, 0, 1), A(-1, 1, 1), A(-1, 1, -1), cc);
    };
    const L = w / 2 + h * .17; beam(L, h * .9, h * .975, r * .95, red); beam(L + h * .03, h * .975, h * 1.035, r * 1.3, blk);
    if (o.schild) for (const q of [yaw, yaw + Math.PI]) o.schild(h * .125, h * .17, x + Math.sin(q) * r * .72, y + h * .735, z + Math.cos(q) * r * .72, q);
  }

  /* ---------- Dächer ---------- */
  /* Walmdach mit hochgezogenen Ecken: außen Rx/Rz, oben ax/az, bx/bz = Hauswand darunter */
  function dach(m, x, y, z, Rx, Rz, H, ax, az, up, c, bx = ax, bz = az, unten = col('#b5361f')) {
    const n = 14, k = 4, t = .2, S = (i, a, b, u, yy) => i === 0 ? [x + a * u, yy, z + b] : i === 1 ? [x + a, yy, z - b * u] : i === 2 ? [x - a * u, yy, z - b] : [x - a, yy, z + b * u];
    const p = (i, u, v, d = 0) => S(i, lerp(Rx, ax, v), lerp(Rz, az, v), u, y - d + H * Math.pow(v, 1.5) + up * Math.pow(Math.abs(u), 3) * (1 - v) * (1 - v)), c2 = mulCol(c, 1.22), rand = mulCol(c, 1.7);
    for (let i = 0; i < 4; i++) for (let a = 0; a < n; a++) {
      const u = a / n * 2 - 1, w = (a + 1) / n * 2 - 1; for (let b = 0; b < k; b++) m.quad(p(i, u, b / k), p(i, w, b / k), p(i, w, (b + 1) / k), p(i, u, (b + 1) / k), a % 2 ? c : c2);
      m.quad(p(i, u, 0, t), p(i, w, 0, t), p(i, w, 0), p(i, u, 0), rand); m.quad(S(i, bx, bz, u, y + .03), S(i, bx, bz, w, y + .03), p(i, w, 0, t), p(i, u, 0, t), unten);
    }
  }
  /* Satteldach mit Schwung, First entlang x oder z */
  function giebel(m, x, z, w, d, y, h, axis, rc, wc, over = 1.1, rand = .6) {
    const ax = axis === 'x', U = (ax ? w : d) / 2, L = U + rand, B = (ax ? d : w) / 2, R = B + over, n = 5, P = (u, v, yy) => ax ? [x + u, yy, z + v] : [x + v, yy, z - u];
    const f = t => Math.pow(t, 1.4), t0 = over / R, Y = t => y + .03 + h * (f(t) - f(t0)) / (1 - f(t0)), V = t => R * (1 - t), c2 = mulCol(rc, 1.2), kant = mulCol(rc, 1.75);
    for (const s of [1, -1]) {
      for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; m.quad(P(-L * s, s * V(a), Y(a)), P(L * s, s * V(a), Y(a)), P(L * s, s * V(b), Y(b)), P(-L * s, s * V(b), Y(b)), i % 2 ? rc : c2); }
      m.quad(P(-L * s, s * R, Y(0) - .16), P(L * s, s * R, Y(0) - .16), P(L * s, s * R, Y(0)), P(-L * s, s * R, Y(0)), kant);
      let v0 = B, y0 = y; for (let i = 1; i <= n; i++) { const t = lerp(t0, 1, i / n), v1 = V(t), y1 = Y(t) - .05; m.quad(P(U * s, v0 * s, y0), P(U * s, -v0 * s, y0), P(U * s, -v1 * s, y1), P(U * s, v1 * s, y1), wc); v0 = v1; y0 = y1; }
      const e = P(s * (L + .02), 0, y + h - .1); m.box(ax ? .34 : .6, .78, ax ? .6 : .34, e[0], e[1], e[2], kant);
    }
    m.box(ax ? 2 * L : .5, .36, ax ? .5 : 2 * L, x, y + h - .08, z, mulCol(rc, .8));
  }

  /* ---------- Tempel ---------- */
  function pagode(m, x, y, z, s = 1) {
    const rd = col('#c8371f'), wt = col(PUTZ), st = col(STEIN), dk = col(HOLZ), zg = col(ZIEGEL), au = col(GOLD), warm = col('#ffcf7a'), N4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
    m.box(13 * s, 3.2 * s, 13 * s, x, y - 2 * s, z, st); m.box(11.2 * s, .5 * s, 11.2 * s, x, y + 1.2 * s, z, mulCol(st, 1.18)); for (let k = 0; k < 3; k++) m.box(4 * s, (1.2 - .4 * k) * s, .8 * s, x, y, z + (6.9 + .8 * k) * s, mulCol(st, 1.1));
    let yy = y + 1.7 * s;
    for (let i = 0; i < 5; i++) {
      const b = (3.5 - i * .36) * s, h = (2.8 - i * .12) * s, last = i === 4; m.box(2 * b, h, 2 * b, x, yy, z, wt); m.box(2 * b + .22 * s, .3 * s, 2 * b + .22 * s, x, yy + h - .32 * s, z, rd);
      for (const u of [-1, -.36, .36, 1]) for (const q of [-1, 1]) { m.box(.3 * s, h, .3 * s, x + u * b, yy, z + q * b, rd); if (Math.abs(u) < 1) m.box(.3 * s, h, .3 * s, x + q * b, yy, z + u * b, rd); }
      for (const [a, c] of N4) {
        m.box(a ? .14 * s : .62 * b, h * .74, a ? .62 * b : .14 * s, x + a * b, yy, z + c * b, dk); { const q = gl.k; gl.k = 1; for (const v of [-.68, .68]) gl.box(a ? .12 * s : .4 * b, h * .36, a ? .4 * b : .12 * s, x + a * b + (c ? v * b : 0), yy + h * .32, z + c * b + (a ? v * b : 0), warm); gl.k = q; }
        if (i) { const g = b + .72 * s; m.box(c ? 2 * g : .1 * s, .1 * s, c ? .1 * s : 2 * g, x + a * g, yy + .6 * s, z + c * g, rd); }
      }
      if (i) m.box(2 * b + 1.6 * s, .14 * s, 2 * b + 1.6 * s, x, yy - .04 * s, z, dk);
      dach(m, x, yy + h, z, b + 2.3 * s, b + 2.3 * s, (last ? 2.7 : 1.6) * s, last ? .25 * s : b * .9, last ? .25 * s : b * .9, .8 * s, zg, b, b); yy += h + (last ? 2.6 : 1.32) * s;
    }
    m.cyl(.1 * s, .17 * s, 6.4 * s, x, yy - .4 * s, z, au, 8); for (let k = 0; k < 7; k++) m.cyl((.54 - k * .05) * s, (.54 - k * .05) * s, .11 * s, x, yy + (.9 + k * .55) * s, z, au, 12); m.cyl(.02 * s, .2 * s, .5 * s, x, yy + 5.8 * s, z, au, 8);
    lichter.push([x, yy - 1 * s, z, 0, [1, .55, .3]]); Col.box(x, z, 6.5 * s, 6.5 * s, 0, yy);
  }
  /* große Halle mit Säulen vorn (Richtung +z) und doppeltem Dach */
  function halle(m, two, x, y, z, w, d) {
    const rd = col('#c8371f'), wt = col(PUTZ), st = col(STEIN), dk = col(HOLZ), zg = col(ZIEGEL), h = 4.4, n = Math.round(w / 3.4); m.box(w + 5, 1.1, d + 5, x, y, z, st); for (let k = 0; k < 3; k++) m.box(6, 1.1 - .36 * k, .8, x, y, z + d / 2 + 2.9 + .8 * k, mulCol(st, 1.1));
    m.box(w, h, d, x, y + 1.1, z, wt); m.box(w + .3, .4, d + .3, x, y + 1.1 + h - .4, z, rd);
    for (let i = 0; i <= n; i++) { const u = x - w / 2 + i * w / n; m.cyl(.24, .26, h, u, y + 1.1, z + d / 2 + 1.7, rd, 10); m.box(.34, h, .34, u, y + 1.1, z + d / 2, rd); m.box(.34, h, .34, u, y + 1.1, z - d / 2, rd); if (i < n) { const c = u + w / n / 2, W = w / n - .5; m.box(W, h * .78, .1, c, y + 1.1, z + d / 2 + .04, dk); { const q = gl.k; gl.k = 1; for (let k = -1; k <= 1; k++) gl.box(W * .27, h * .5, .1, c + k * W * .32, y + 2, z + d / 2 + .1, col('#ffd995')); gl.k = q; } } }
    m.box(w + 1, .4, .4, x, y + 1.1 + h - .45, z + d / 2 + 1.7, rd); dach(m, x, y + 1.1 + h, z, w / 2 + 3.2, d / 2 + 3.4, 2.7, w * .4, d * .3, .95, zg, w / 2, d / 2); giebel(two, x, z, w * .8, d * .6, y + 1.1 + h + 2.55, 2.5, 'x', zg, wt, .35, .7);
    laterne(x, y + 1.1 + h - 1.5, z + d / 2 + 2.6, 1.15); lichter.push([x, y + 4.6, z + d / 2 + 3.2, 0, [1, .4, .2]]); Col.box(x, z, w / 2 + 2.5, d / 2 + 2.5, 0, y + 14);
  }
  /* Steinlaterne, nachts mit Licht */
  function steinlaterne(m, x, y, z, s = 1) {
    const st = col(STEIN), s2 = mulCol(st, 1.14); m.cyl(.44 * s, .56 * s, .3 * s, x, y - .06, z, st, 6); m.cyl(.17 * s, .21 * s, 1.1 * s, x, y + .22 * s, z, s2, 8); m.cyl(.5 * s, .3 * s, .22 * s, x, y + 1.3 * s, z, st, 6);
    const k0 = gl.k; gl.k = 1.1; gl.box(.46 * s, .46 * s, .46 * s, x, y + 1.52 * s, z, col('#ffd48a')); gl.k = k0; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) m.box(.12 * s, .48 * s, .12 * s, x + a * .22 * s, y + 1.52 * s, z + b * .22 * s, s2);
    m.cyl(.14 * s, .74 * s, .36 * s, x, y + 1.98 * s, z, st, 6); m.cyl(.03 * s, .16 * s, .3 * s, x, y + 2.32 * s, z, s2, 6); lichter.push([x, y + 1.75 * s, z, 0, [1, .72, .4]]); Col.circle(x, z, .42 * s, y + 2 * s);
  }
  /* Papierlaterne: s = Radius */
  function laterne(x, y, z, s = .3, c = '#e8301a') {
    const k0 = gl.k; gl.k = 1; gl.add(KUGEL, Mesher.mat(x, y, z, s, s * 1.22, s), (a, b) => mulCol(col(c), .86 + .28 * Math.abs(Math.sin((b - y) / s * 7)))); gl.k = 0; for (const q of [-1.26, 1.04]) gl.cyl(s * .52, s * .52, s * .24, x, y + q * s, z, col(LACK), 8); gl.k = k0;
  }
  /* Laternen an einer Leine zwischen a und b */
  function kette(m, a, b, n, sag, farben = ['#e8301a'], s = .34) {
    let o = a; for (let i = 1; i <= n; i++) { const t = i / n, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; m.rod(o, p, .022, col('#2a2628'), 3); o = p; if (i < n) { laterne(p[0], p[1] - s * 1.35, p[2], s, farben[i % farben.length]); if (i % 3 === 1) lichter.push([p[0], p[1] - s * 1.3, p[2], 0, [1, .42, .22]]); } }
  }
  /* roter Papierschirm mit Bank */
  function schirm(m, x, y, z) {
    const n = 14, R = 2, rd = col('#cf2a1c'), r2 = col('#e2452f'); m.cyl(.05, .05, 2.7, x, y, z, col('#6d4a30'), 6); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU; m.tri([x + Math.cos(b) * R, y + 2.15, z + Math.sin(b) * R], [x + Math.cos(a) * R, y + 2.15, z + Math.sin(a) * R], [x, y + 2.78, z], i % 2 ? rd : r2); m.tri([x + Math.cos(a) * R, y + 2.14, z + Math.sin(a) * R], [x + Math.cos(b) * R, y + 2.14, z + Math.sin(b) * R], [x, y + 2.7, z], mulCol(rd, .6)); }
    m.box(2, .42, .7, x + .9, y, z, col('#6d4a30')); m.box(2.04, .06, .74, x + .9, y + .42, z, rd); Col.circle(x, z, .2, y + 2);
  }

  /* ---------- Winkekatze ---------- */
  function katze(m, x, y, z, s) {
    const W = col('#fffaf0'), rd = col('#dc2f22'), au = col(GOLD), bk = col('#17181b'), pk = col('#f39aa8'), E = (a, b, c, rx, ry, rz, cc, t = 0, mm = m) => mm.add(KUGEL, Mesher.mat(x + a * s, y + b * s, z + c * s, rx * s, ry * s, rz * s, 0, 0, t), cc);
    E(0, 2.1, 0, 1.75, 2.15, 1.5, W); E(0, 4.95, .15, 1.7, 1.38, 1.38, W); for (const k of [-1, 1]) {
      m.cyl(.06 * s, .62 * s, 1.15 * s, x + k * .98 * s, y + 5.75 * s, z + .05 * s, W, 8, 0, 0, -k * .28); m.cyl(.03 * s, .38 * s, .8 * s, x + k * 1 * s, y + 5.85 * s, z + .33 * s, rd, 8, 0, 0, -k * .28);
      E(k * .62, 5.08, 1.42, .17, .27, .09, bk); E(k * .9, .4, 1.05, .66, .44, .85, W); E(k * .3, 4.62, 1.42, .32, .24, .22, W); for (const q of [-.12, .06, .24]) m.rod([x + k * .55 * s, y + (4.62 + q * .4) * s, z + 1.5 * s], [x + k * 1.65 * s, y + (4.6 + q * 1.6) * s, z + 1.3 * s], .025 * s, bk, 4);
    }
    E(0, 4.8, 1.6, .13, .09, .09, pk); m.cyl(1.2 * s, 1.3 * s, .34 * s, x, y + 3.62 * s, z + .05 * s, rd, 16); E(0, 3.5, 1.38, .3, .3, .3, au); E(1.25, 2.7, .95, .46, 1, .5, W, .35);
    m.add(KUGEL, Mesher.mat(x + .55 * s, y + 2.05 * s, z + 1.5 * s, .72 * s, 1.15 * s, .14 * s, 0, 0, .08), au); Signs.put('fuku', .95 * s, .95 * s, x + .55 * s, y + 1.6 * s, z + 1.64 * s, 0, null);
    // der winkende Arm
    const a = new Mesher(), K = (b, c, r1, r2, r3, cc) => a.add(KUGEL, Mesher.mat(0, b * s, c * s, r1 * s, r2 * s, r3 * s), cc); K(1, 0, .46, 1.25, .5, W); K(2.15, .12, .56, .56, .5, W); K(2.15, .52, .22, .2, .12, pk); for (const q of [-.3, 0, .3]) a.add(KUGEL, Mesher.mat(q * s, 2.5 * s, .5 * s, .1 * s, .1 * s, .08 * s), pk);
    const o = a.mesh(Mat.plain); o.matrixAutoUpdate = true; o.position.set(x - 1.5 * s, y + 2.9 * s, z + .3 * s); o.rotation.z = .12; scene.add(o); anim.push(t => o.rotation.x = .12 + .42 * Math.sin(t * 2.6));
  }

  /* ---------- Koinobori: Karpfenfahnen im Wind ---------- */
  function karpfen(m, plaetze) {
    const g = new Mesher(), n = 9, seg = 8, rad = u => .46 * (1 - .52 * u) * (u < .06 ? .92 : 1), W = [1, 1, 1], ws = col('#fdf9ef');
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; for (let k = 0; k < seg; k++) { const p = k / seg * TAU, q = (k + 1) / seg * TAU, A = (u, w) => [u * 4, Math.sin(w) * rad(u), Math.cos(w) * rad(u) * .75], cc = i < 1 ? ws : (i + k) % 2 ? W : [.72, .72, .72]; g.quad(A(a, p), A(b, p), A(b, q), A(a, q), k > 4 && k < 7 ? ws : cc); } }
    for (const s of [1, -1]) { g.quad([4, 0, 0], [5, .62 * s, 0], [4.7, .1 * s, 0], [4, .02 * s, 0], W); g.quad([1.4, .4 * s, 0], [2.1, .95 * s, 0], [2.4, .8 * s, 0], [2.3, .3 * s, 0], W); g.add(KUGEL, Mesher.mat(.45, .16, s * .32, .15, .15, .05), ws); g.add(KUGEL, Mesher.mat(.45, .16, s * .36, .07, .07, .04), [.01, .01, .012]); }
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => { s.uniforms.uT = Env.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]+instanceMatrix[3][1]*1.7;transformed.y+=(sin(uT*4.6-position.x*1.5+ph)*.13-.05)*position.x;transformed.z+=sin(uT*3.1-position.x*1.1+ph)*.1*position.x;'); };
    const im = new THREE.InstancedMesh(g.build(), mat, plaetze.length * 3), d = new THREE.Object3D(), F = ['#26313c', '#d8331f', '#2467b8', '#e58a1a', '#2f8f5b']; im.castShadow = true; im.frustumCulled = false; let k = 0;
    plaetze.forEach(([x, z, y], j) => { m.cyl(.09, .14, 12, x, y - .3, z, col('#e9e6dd'), 8); m.add(KUGEL, Mesher.mat(x, y + 11.8, z, .26, .26, .26), col(GOLD)); Col.circle(x, z, .16, y + 10); for (let i = 0; i < 3; i++) { const s = 1 - i * .17; d.position.set(x + .12, y + 10.6 - i * 1.9, z); d.rotation.set(0, -.5, 0); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(k, d.matrix); im.setColorAt(k++, new THREE.Color(F[(i + j) % 5])); } }); scene.add(im);
  }

  /* ---------- rot-weißer Fernsehturm, nachts beleuchtet ---------- */
  function fernsehturm(x, y, z, H = 62) {
    const or = col('#e8512a'), ws = col('#fbf4e8'), hs = [0, 4.5, 9, 13.5, 18.5, 24, 30, 36, 42, 48], b = h => 8.6 * Math.pow(1 - h / 52, 2) + .75, K = [[1, 1], [1, -1], [-1, -1], [-1, 1]]; gl.k = .62;
    for (let i = 0; i < hs.length - 1; i++) { const h0 = hs[i], h1 = hs[i + 1], b0 = b(h0), b1 = b(h1), c = i % 3 === 2 ? ws : or, r = lerp(.42, .16, i / 8); K.forEach(([p, q], k) => { const [u, v] = K[(k + 1) % 4], A = [x + p * b0, y + h0, z + q * b0], B = [x + p * b1, y + h1, z + q * b1], C = [x + u * b0, y + h0, z + v * b0], D = [x + u * b1, y + h1, z + v * b1]; gl.rod(A, B, r, c, 6); if (i) { gl.rod(A, D, r * .5, c, 4); gl.rod(C, B, r * .5, c, 4); } gl.rod(B, D, r * .55, c, 4); }); }
    gl.k = .75; gl.box(9.4, .5, 9.4, x, y + 17.8, z, ws); gl.box(8.6, 2.4, 8.6, x, y + 18.3, z, col('#ffe2a4')); gl.box(9.4, .5, 9.4, x, y + 20.7, z, ws); gl.box(4, .4, 4, x, y + 41.6, z, ws); gl.box(3.5, 1.8, 3.5, x, y + 42, z, col('#ffe2a4')); gl.box(4, .4, 4, x, y + 43.8, z, ws);
    gl.k = .62; for (let i = 0; i < 4; i++) gl.cyl(.34 - i * .07, .38 - i * .07, (H - 48) / 4 + .05, x, y + 48 + i * (H - 48) / 4, z, i % 2 ? ws : or, 8); gl.k = 0; lichter.push([x, y + H, z, 0, [1, .12, .08]], [x, y + 45, z, 0, [1, .4, .2]], [x, y + 22, z, 0, [1, .5, .25]]);
    for (const [p, q] of K) Col.circle(x + p * b(0), z + q * b(0), .7, y + 6);
  }

  /* ---------- Schrift: Leuchtreklame, Fahnen, Automaten ---------- */
  /* Text von oben nach unten; der Dehnungsstrich steht dabei senkrecht */
  function senkrecht(g, t, x, y0, h, size, font = DELA, w = 400) { const Z = [...t], st = h / Z.length; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${w} ${Math.min(size, st * .96)}px ${font}`; Z.forEach((c, i) => { g.save(); g.translate(x, y0 + st * (i + .5)); if (c === 'ー') g.rotate(Math.PI / 2); g.fillText(c, 0, 0); g.restore(); }); }
  const NEONS = [['ラーメン', '#c9160f', '#fff6dc', '#ffd23a'], ['カラオケ', '#2b0b3a', '#ff62bd', '#4fe3ff'], ['寿司', '#f7f3ea', '#c9160f', '#1c3f8f'], ['ゲーム', '#0b1a4a', '#55e6ff', '#ff58b8'], ['喫茶店', '#14492f', '#fdf3cf', '#e0b64a'], ['ホテル', '#3a1266', '#ffe45c', '#ff58b8'], ['うどん', '#e2620f', '#ffffff', '#ffffff'], ['餃子', '#ffcf1f', '#c9160f', '#c9160f'], ['RickNacs', '#14161c', '#ff4630', '#ffffff'], ['タイヤ', '#0b57a4', '#ffffff', '#ffd23a'], ['くすり', '#0f8a4b', '#ffffff', '#ffffff'], ['カレー', '#5b2a12', '#ffc93a', '#ffc93a']];
  const LICHT = [[1, .3, .15], [1, .2, .7], [1, .8, .6], [.15, .7, 1], [.3, 1, .5], [.8, .3, 1], [1, .5, .15], [1, .8, .2], [1, .2, .15], [.2, .5, 1], [.2, 1, .5], [1, .65, .2]]; // Schein der Reklame bei Nacht
  function schilder() {
    const { rr, fit } = Signs, sq = (key, w, h, bg, fn) => Signs.draw(key, w, h, g => { g.fillStyle = bg; g.fillRect(0, 0, w, h); fn(g); });
    NEONS.forEach(([t, bg, fg, rd], i) => Neon.draw('n' + i, 116, 440, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = rd; g.lineWidth = 6; rr(g, 9, 9, w - 18, h - 18, 14); g.stroke(); g.fillStyle = fg; g.shadowColor = fg; g.shadowBlur = 12; senkrecht(g, t, w / 2, 24, h - 48, 92); }));
    // Dachreklame
    const tafel = (key, bg, fn) => Neon.draw(key, 480, 216, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; fn(g, w, h); }), jp = (g, t, x, y, s, c) => { g.fillStyle = c; g.font = `${s}px ${DELA}`; g.fillText(t, x, y); }, de = (g, t, x, y, s, c, max = 300) => { g.fillStyle = c; fit(g, t, x, y, max, s); };
    tafel('r0', '#14161c', g => { g.fillStyle = '#e8301a'; g.beginPath(); g.arc(112, 108, 82, 0, TAU); g.fill(); de(g, 'Rick', 112, 86, 56, '#ffffff', 128); de(g, 'Nacs', 112, 138, 56, '#ffffff', 128); de(g, 'KAZEJIMA', 330, 84, 84, '#ffffff', 262); de(g, 'jeden Tag, jede Kurve', 330, 150, 32, '#ffb8a8', 262); });
    tafel('r1', '#0b6ab5', g => { g.fillStyle = '#ffffff30'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc((i * 97) % 480, (i * 61) % 216, 6 + i % 5 * 5, 0, TAU); g.fill(); } g.fillStyle = '#c9f4ff'; rr(g, 40, 26, 62, 164, 26); g.fill(); g.fillStyle = '#e8301a'; g.fillRect(40, 92, 62, 46); jp(g, 'ラムネ', 294, 74, 76, '#ffffff'); de(g, 'TURBO-RAMUNE', 294, 154, 56, '#ffe45c', 330); });
    tafel('r2', '#c9160f', g => { g.strokeStyle = '#ffffffb0'; g.lineWidth = 7; for (const x of [70, 108, 146]) { g.beginPath(); g.moveTo(x, 78); g.bezierCurveTo(x - 20, 56, x + 20, 44, x, 20); g.stroke(); } g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(108, 106, 84, 20, 0, 0, TAU); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(20, 106); g.quadraticCurveTo(108, 128, 196, 106); g.quadraticCurveTo(184, 196, 108, 196); g.quadraticCurveTo(32, 196, 20, 106); g.fill(); jp(g, 'ラーメン', 336, 76, 64, '#ffe45c'); de(g, 'RAMEN-BLITZ', 336, 152, 56, '#ffffff', 262); });
    tafel('r3', '#2a0f52', g => { const q = g.createLinearGradient(0, 0, 480, 216); q.addColorStop(0, '#ff3d9a'); q.addColorStop(1, '#2436c8'); g.fillStyle = q; g.fillRect(0, 0, 480, 216); jp(g, 'ドリフト', 240, 78, 92, '#ffffff'); de(g, 'KURVENKÖNIG', 240, 162, 60, '#9ff0ff', 400); });
    // Getränkeautomaten: Vorderseite und Gehäusefarbe
    [['#d32a1e', '#ffffff'], ['#1c5fb0', '#ffffff'], ['#f2f1ec', '#d32a1e']].forEach(([a, b], i) => {
      Neon.draw('auto' + i, 124, 248, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = '#f4fbff'; g.fillRect(9, 12, w - 18, 128); const F = ['#e8432f', '#2f7fd0', '#f2b21c', '#35a05a', '#8d4bb0', '#f07a28', '#dfe7ea']; for (let j = 0; j < 3; j++) { for (let k = 0; k < 6; k++) { g.fillStyle = F[(k * 3 + j * 2 + i) % 7]; rr(g, 15 + k * 16.2, 18 + j * 41, 12, 26, 3); g.fill(); g.fillStyle = '#ffffffa0'; g.fillRect(17 + k * 16.2, 21 + j * 41, 3, 20); } g.fillStyle = j ? '#2f7fd0' : '#e8432f'; g.fillRect(13, 47 + j * 41, w - 26, 5); } g.fillStyle = b; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `30px ${DELA}`; g.fillText('ラムネ', w / 2, 164); g.fillStyle = '#20252b'; g.fillRect(16, 196, w - 32, 32); g.fillStyle = '#ffffff50'; g.fillRect(16, 196, w - 32, 6); });
      Neon.draw('blech' + i, 16, 16, g => { g.fillStyle = a; g.fillRect(0, 0, 16, 16); });
    });
    // Stoffbahnen vor den Läden
    [['ラーメン', '#d32a1e'], ['うどん', '#1d4f96'], ['お祭り', '#2f8f5b']].forEach(([t, bg], i) => Signs.draw('stoff' + i, 88, 310, (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 14, w, 14); senkrecht(g, t, w / 2, 26, h - 52, 66); }));
    // Buden auf dem Rummel
    [['たこ焼き', 'TAKOYAKI', '#d8331f', '#ffffff'], ['かき氷', 'WASSEREIS', '#2f8fd0', '#ffffff'], ['焼きそば', 'BRATNUDELN', '#e8a72e', '#3a1a08'], ['りんご飴', 'LIEBESÄPFEL', '#2f8f5b', '#ffffff'], ['わたあめ', 'ZUCKERWATTE', '#c9408f', '#ffffff']].forEach(([a, b, bg, fg], i) => sq('bude' + i, 300, 74, bg, g => { g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `31px ${DELA}`; g.fillText(a, 78, 39, 142); fit(g, b, 222, 40, 142, 34); }));
    // Tafeln an den Toren, Zeichen auf Katze und Laterne
    for (const [k, t] of [['全開', '全開'], ['峠', '峠'], ['島', '風島']]) Signs.draw('tor' + k, 100, 136, (g, w, h) => { g.fillStyle = '#d9a93c'; g.fillRect(0, 0, w, h); g.fillStyle = '#16181f'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffd76a'; if (k === '全開') { g.textAlign = 'center'; g.textBaseline = 'middle'; Signs.fit(g, 'Rick', w / 2, 46, 76, 46); Signs.fit(g, 'Nacs', w / 2, 92, 76, 46); } else senkrecht(g, t, w / 2, 16, h - 32, 62); });
    Signs.draw('fuku', 96, 96, g => { g.clearRect(0, 0, 96, 96); g.fillStyle = '#7a4a08'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `84px ${DELA}`; g.fillText('福', 48, 50); });
  }
  /* Getränkeautomaten und Stoffbahnen kann man umfahren */
  function dynTypes() {
    const D = { fly: .03, rest: .34, spin: .45 }, box = (m, w, h, d, f, s) => { const x = w / 2, z = d / 2, W = [1, 1, 1]; m.quad([-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z], W, f); m.quad([x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z], W, s); m.quad([x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z], W, s); m.quad([-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z], W, s); m.quad([-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z], W, s); };
    for (let i = 0; i < 3; i++) {
      const m = new Mesher(); box(m, 1, 1.95, .78, Neon.draw('auto' + i), Neon.draw('blech' + i)); Dyn.type('automat' + i, m.build(), { ...D, r: .62, loss: .05, up: 1.8, mat: Neon.material });
      const f = new Mesher(), g = Signs.draw('grau'), u = Signs.draw('stoff' + i), W = [1, 1, 1]; box(f, .05, 3.5, .05, g, g); f.quad([.02, 1.05, .03], [.68, 1.05, .03], [.68, 3.4, .03], [.02, 3.4, .03], W, u); f.quad([.68, 1.05, -.03], [.02, 1.05, -.03], [.02, 3.4, -.03], [.68, 3.4, -.03], W, u); box(f, .4, .06, .4, g, g); Dyn.type('stoff' + i, f.build(), { ...D, r: .2, loss: .003, up: 3, rest: .1, spin: .8, mat: Signs.material });
    }
  }

  /* ---------- Riesen-Leinwände an der großen Kreuzung ---------- */
  const LW = { c: null, tex: null, t: 0, i: 0, x: 0, z: 0, neu: true };
  function leinwand(m, x0, z0, liste) {
    const c = document.createElement('canvas'), w = new Mesher(); c.width = 512; c.height = 288; LW.c = c.getContext('2d'); LW.x = x0; LW.z = z0; LW.tex = new THREE.CanvasTexture(c); LW.tex.encoding = THREE.sRGBEncoding; LW.tex.generateMipmaps = false; LW.tex.minFilter = THREE.LinearFilter;
    for (const [W, H, x, y, z, yaw] of liste) { const a = Math.cos(yaw) * W / 2, b = -Math.sin(yaw) * W / 2, sx = Math.sin(yaw), sz = Math.cos(yaw), Q = (k, h) => [x + a * k + sx * .34, y + h, z + b * k + sz * .34]; m.box(W + .7, H + .7, .5, x, y - .35, z, col('#1b1d22'), yaw); w.quad(Q(-1, 0), Q(1, 0), Q(1, H), Q(-1, H), [1, 1, 1]); }
    const mat = new THREE.MeshBasicMaterial({ map: LW.tex }); Env.onSet.push(n => mat.color.setScalar(n > .2 ? 1 : .85)); scene.add(w.mesh(mat, false, false)); bild(0, 1);
  }
  const FOLIEN = [
    g => { const q = g.createLinearGradient(0, 0, 512, 288); q.addColorStop(0, '#ff7fae'); q.addColorStop(1, '#7a2fc0'); g.fillStyle = q; g.fillRect(0, 0, 512, 288); g.fillStyle = '#e8301a'; g.beginPath(); g.arc(256, 132, 108, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.font = `44px ${DELA}`; g.fillText('RickNacs', 256, 92, 196); Signs.fit(g, 'KAZEJIMA', 256, 176, 440, 84); g.font = `28px ${DELA}`; g.fillText('風島', 256, 246); },
    g => { const q = g.createLinearGradient(0, 0, 0, 288); q.addColorStop(0, '#0a1550'); q.addColorStop(1, '#0a79c8'); g.fillStyle = q; g.fillRect(0, 0, 512, 288); g.fillStyle = '#ffe45c'; g.font = `50px ${DELA}`; g.fillText('最速', 256, 56); g.fillStyle = '#ffffff'; Signs.rr(g, 46, 96, 420, 104, 14); g.fill(); g.fillStyle = '#14573a'; Signs.fit(g, (window.Spiel && Spiel.S.plate) || 'RickNacs', 256, 152, 390, 90); g.fillStyle = '#ffffff'; Signs.fit(g, 'Schnellstes Auto der Insel', 256, 244, 440, 40, 600); },
    g => { g.fillStyle = '#c9160f'; g.fillRect(0, 0, 512, 288); g.strokeStyle = '#ffffffc0'; g.lineWidth = 9; for (const x of [96, 142, 188]) { g.beginPath(); g.moveTo(x, 104); g.bezierCurveTo(x - 24, 78, x + 24, 60, x, 30); g.stroke(); } g.fillStyle = '#ffd98a'; g.beginPath(); g.ellipse(142, 140, 104, 25, 0, 0, TAU); g.fill(); g.fillStyle = '#35803f'; for (const x of [96, 130, 170]) g.fillRect(x, 126, 16, 9); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(34, 140); g.quadraticCurveTo(142, 168, 250, 140); g.quadraticCurveTo(236, 256, 142, 256); g.quadraticCurveTo(48, 256, 34, 140); g.fill(); g.fillStyle = '#ffe45c'; g.font = `50px ${DELA}`; g.fillText('ラーメン', 384, 100); g.fillStyle = '#fff'; Signs.fit(g, 'RAMEN-BLITZ', 384, 176, 226, 60); Signs.fit(g, 'heiß in 10 Sekunden', 384, 228, 220, 32, 600); },
    g => { g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#fffaf0'; g.strokeStyle = '#1b1d22'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); g.moveTo(66, 88); g.lineTo(82, 30); g.lineTo(128, 62); g.quadraticCurveTo(152, 56, 176, 62); g.lineTo(222, 30); g.lineTo(238, 88); g.quadraticCurveTo(258, 210, 152, 214); g.quadraticCurveTo(46, 210, 66, 88); g.closePath(); g.fill(); g.stroke(); g.beginPath(); for (const x of [112, 192]) { g.moveTo(x - 18, 128); g.quadraticCurveTo(x, 104, x + 18, 128); } g.moveTo(134, 160); g.quadraticCurveTo(143, 176, 152, 160); g.quadraticCurveTo(161, 176, 170, 160); g.stroke(); g.fillStyle = '#f39aa8'; g.beginPath(); g.arc(152, 148, 8, 0, TAU); g.fill(); g.fillStyle = '#c9160f'; g.font = `62px ${DELA}`; g.fillText('ねこ', 372, 96); g.fillStyle = '#1b1d22'; Signs.fit(g, 'NEKO-MARKT', 372, 176, 240, 62); Signs.fit(g, 'Miau! Alles frisch.', 372, 230, 230, 34, 600); }
  ];
  function bild(i, k) { const g = LW.c, F = j => { g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.beginPath(); g.rect(0, 0, 512, 288); g.clip(); FOLIEN[j](g); g.restore(); }; g.setTransform(1, 0, 0, 1, 0, 0); if (k < 1) { g.setTransform(1, 0, 0, 1, -512 * k, 0); F((i + FOLIEN.length - 1) % FOLIEN.length); g.setTransform(1, 0, 0, 1, 512 * (1 - k), 0); } F(i); LW.tex.needsUpdate = true; }
  function leinwandUpdate(dt, x, z) { if (!LW.c || Math.hypot(x - LW.x, z - LW.z) > 260) return; const o = LW.t; LW.t += dt; if (LW.t > 4.6) { LW.t = 0; LW.i = (LW.i + 1) % FOLIEN.length; } if (LW.t < .5) bild(LW.i, smooth(0, .5, LW.t)); else if (o < .5) bild(LW.i, 1); }

  /* ---------- Kirschblüten ---------- */
  const DZ = 22, dichte = new Map(); let bl, bu, wind = 0;
  function blueten(n) {
    const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4), r = rng(31); for (let i = 0; i < a.length; i++) a[i] = r();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4)); bu = { t: Env.uT, h: { value: 700 }, k: { value: 0 }, c: { value: new THREE.Vector3() }, licht: { value: new THREE.Color(1, 1, 1) } };
    bl = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: bu,
      vertexShader: `attribute vec4 a;uniform float t,h,k;uniform vec3 c;varying vec2 v;varying float f;
      void main(){const vec3 B=vec3(58.,21.,58.);vec3 p=a.xyz*B+vec3(1.7,-1.35,.8)*t*(.7+.6*a.w);p.x+=sin(t*1.7+a.w*50.)*.9;p.z+=cos(t*1.3+a.w*70.)*.9;
      p=c+mod(p-c,B)-B*vec3(.5,.34,.5);vec4 q=viewMatrix*vec4(p,1.);float an=step(fract(a.w*13.7),k-.001);gl_PointSize=an*.24*h/max(.5,-q.z)*smoothstep(1.,4.,-q.z);gl_Position=an>.5?projectionMatrix*q:vec4(0.,0.,9.,1.);
      v=vec2(t*(1.1+a.w*2.2)+a.x*40.,t*(1.6+a.y*2.4)+a.z*40.);f=a.y;}`,
      fragmentShader: `uniform vec3 licht;varying vec2 v;varying float f;
      void main(){vec2 u=gl_PointCoord-.5;float s=sin(v.x),o=cos(v.x);u=mat2(o,-s,s,o)*u;u.y/=.28+.62*abs(sin(v.y));if(length(u)>.47||u.x>.3+abs(u.y)*.8)discard;
      gl_FragColor=vec4(mix(vec3(1.,.4,.57),vec3(1.,.74,.84),f+u.x*.6)*licht,1.);
      #include <encodings_fragment>
      }`
    }));
    bl.frustumCulled = false; scene.add(bl); Env.onSet.push((n, name) => bu.licht.value.set(name === 'nacht' ? '#b39cbc' : name === 'abend' ? '#ffd3bd' : '#ffffff'));
  }
  /* merkt sich, wo Kirschbäume stehen: nur dort fallen Blüten */
  const baum = (x, z) => { const k = Math.floor(x / DZ) * 4096 + Math.floor(z / DZ); dichte.set(k, (dichte.get(k) || 0) + 1); };
  function nahe(x, z) { let s = 0; const i = Math.floor(x / DZ), j = Math.floor(z / DZ); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) s += (dichte.get((i + a) * 4096 + j + b) || 0) * (Math.abs(a) + Math.abs(b) > 2 ? .4 : 1); return clamp(s / 9, 0, 1); }
  /* Blütenteppich unter jedem Baum: folgt dem Boden */
  function teppich(L) {
    const T = canvasTex(256, 256, g => { const r = rng(77); for (let i = 0; i < 1500; i++) { const a = r() * TAU, d = Math.pow(r(), .8) * 122, l = 2.4 + r() * 2.6; if (r() < d / 122 * .55) continue; g.fillStyle = ['#ffc3d8', '#ff9fc0', '#ffe0ea', '#f7a8c6'][r() * 4 | 0]; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, l, l * .62, r() * 3, 0, TAU); g.fill(); } });
    const m = new Mesher(), n = 4; for (const t of L) { const R = 3.6 * t[3], G = (i, j) => { const x = t[0] + (i / n * 2 - 1) * R, z = t[2] + (j / n * 2 - 1) * R; return [x, World.ground(x, z).y + .06, z]; }, P = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(G(i, j)); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; m.quad(P[o + n + 1], P[o + n + 2], P[o + 1], P[o], [1, 1, 1], [i / n, 1 - (j + 1) / n, (i + 1) / n, 1 - j / n]); } }
    if (!m.empty) { const o = m.mesh(new THREE.MeshLambertMaterial({ map: T, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), false, true); o.renderOrder = 1; scene.add(o); }
  }

  /* ---------- Koi im Gartenteich ---------- */
  function koi(x, y, z) {
    const g = new Mesher(), W = [1, 1, 1], ws = col('#fff6ea'); g.add(KUGEL, Mesher.mat(0, 0, 0, .2, .07, .62), (a, b, c) => Math.sin(c * 9 + 1) > .1 ? W : ws); g.tri([0, .02, -.5], [.26, .02, -.98], [-.26, .02, -.98], W); g.tri([0, .02, .2], [.42, .02, -.05], [0, .02, -.05], ws); g.tri([0, .02, .2], [0, .02, -.05], [-.42, .02, -.05], ws);
    const n = 9, im = new THREE.InstancedMesh(g.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), n), d = new THREE.Object3D(); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setColorAt(i, new THREE.Color(['#ff6a1e', '#f0f0ea', '#ffb020', '#e8321c'][i % 4])); scene.add(im);
    anim.push((t, px, pz) => { if (Math.abs(px - x) > 120 || Math.abs(pz - z) > 120) return; for (let i = 0; i < n; i++) { const w = t * (.22 + i % 3 * .07) * (i % 2 ? 1 : -1) + i * 1.7, R = 2.6 + i % 4 * 1.25, k = Math.sin(t * .4 + i) * .5; d.position.set(x + Math.cos(w) * (R + k), y, z + Math.sin(w) * (R + k)); d.rotation.set(0, -w + (i % 2 ? 0 : Math.PI) + Math.sin(t * 5 + i) * .14, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; });
  }

  let zeit = 0; const PZ = { an: true };
  function update(dt, cam, h, x, z) {
    zeit += dt; for (const f of anim) f(zeit, x, z); leinwandUpdate(dt, x, z); if (!bl) return; const p = cam.position; wind = damp(wind, PZ.an ? nahe(p.x, p.z) : 0, 1.2, dt); bu.k.value = wind; bl.visible = wind > .01; bu.c.value.copy(p); bu.h.value = h / (2 * Math.tan(cam.fov * Math.PI / 360));
  }
  const api = { init, strahler, schilder, dynTypes, torii, dach, giebel, pagode, halle, steinlaterne, laterne, kette, schirm, katze, karpfen, fernsehturm, leinwand, blueten, baum, teppich, koi, senkrecht, update, lichter, NEONS, LICHT, petals: PZ, nahe, get gl() { return gl; }, get material() { return leucht; } };
  return api;
})();
