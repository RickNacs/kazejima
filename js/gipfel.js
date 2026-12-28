'use strict';
/* Der Windtempel auf dem Gipfel: goldene Halle auf einer Steinterrasse, zwei Pagoden, Wächterlöwen und eine große Glocke.
   Wer die Glocke läutet, lässt Himmelslaternen steigen. */
const Gipfel = (() => {
  const platz = { x: World.MTN.x, z: World.MTN.z + 11.5, r: 4.2 }, KUGEL = new THREE.SphereGeometry(1, 12, 9);
  let himmel, seit = 1e9, schlag = 1e9, zeit = 0;

  function build(scene, ms, two, tree, anim) {
    const M = World.MTN, G = World.terrainY(M.x, M.z), X = M.x, Z = M.z - 22, P = Japan.pagode;
    const stein = col('#b9b2a3'), hell = col('#d2cbbb'), rot = col('#cf3a1f'), dunkel = col('#3a2620'), gold = col('#f0b02c'), gold2 = col('#d8931a'), ziegel = col('#28464a'), warm = col('#ffcf7a'), putz = col('#fbf1dc');

    /* Terrasse: reicht tief in den Berg, damit am Hang nichts in der Luft hängt */
    const T = 1.8, B = G + T, W = 17, D = 8.5; ms.box(2 * W, 12, 2 * D, X, B - 12.25, Z, stein); ms.box(2 * W + .7, .3, 2 * D + .7, X, B - .3, Z, hell); ms.box(2 * W + .5, .35, 2 * D + .5, X, G - .1, Z, mulCol(stein, .8));
    for (let i = -8; i <= 8; i++) if (Math.abs(i) > 2) ms.box(.07, T - .6, .05, X + i * 2, G + .3, Z + D + .01, mulCol(stein, .6));
    for (let k = 0; k < 6; k++) ms.box(8.4, T - k * .3, .46, X, G, Z + D + .23 + k * .42, k % 2 ? hell : mulCol(hell, .92)); for (const s of [-1, 1]) ms.box(.7, T + .25, 2.8, X + s * 4.5, G - .1, Z + D + 1.4, stein);
    // rotes Geländer mit goldenen Knöpfen
    const zaun = (a, b, c, d) => { const n = Math.round(Math.hypot(c - a, d - b) / 2.1); for (let i = 0; i <= n; i++) { const x = lerp(a, c, i / n), z = lerp(b, d, i / n); ms.box(.2, 1.15, .2, x, B, z, rot); ms.cyl(.03, .15, .26, x, B + 1.15, z, gold, 8); } for (const h of [.45, .95]) ms.rod([a, B + h, b], [c, B + h, d], .07, rot, 6); };
    const w = W - .3, d0 = Z - D + .3, d1 = Z + D - .3; zaun(X - w, d1, X - 4.5, d1); zaun(X + 4.5, d1, X + w, d1); zaun(X - w, d0, X + w, d0); zaun(X - w, d0, X - w, d1); zaun(X + w, d0, X + w, d1);

    /* drei Stockwerke: unten rot und weiß, oben ganz in Gold */
    Japan.strahler(.62, g => {
      let y = B; const stock = (hw, hd, h, wand, pf, n, us, dachH, top, ueber) => {
        g.box(2 * hw, h, 2 * hd, X, y, Z, wand); g.box(2 * hw + .3, .45, 2 * hd + .3, X, y + h - .45, Z, pf); g.box(2 * hw + .34, .22, 2 * hd + .34, X, y + h * .1, Z, pf);
        for (const s of [-1, 1]) {
          for (let i = 0; i <= n; i++) { const u = -hw + 2 * hw * i / n; g.box(.42, h, .42, X + u, y, Z + s * hd, pf); if (i < n && !(us && s > 0 && i === n >> 1)) { const c = X + u + hw / n, f = 2 * hw / n - .9, k0 = g.k; g.box(f + .3, h * .62, .1, c, y + h * .16, Z + s * (hd + .04), dunkel); g.k = 1.05; for (let q = -1; q <= 1; q++) g.box(f * .28, h * .46, .1, c + q * f * .34, y + h * .24, Z + s * (hd + .1), warm); g.k = k0; } }
          const m = Math.max(2, Math.round(hd / 1.8)); for (let i = 0; i <= m; i++) { const v = -hd + 2 * hd * i / m; g.box(.42, h, .42, X + s * hw, y, Z + v, pf); if (i < m) { const c = Z + v + hd / m, f = 2 * hd / m - .9, k0 = g.k; g.box(.1, h * .62, f + .3, X + s * (hw + .04), y + h * .16, c, dunkel); g.k = 1.05; g.box(.1, h * .46, f * .8, X + s * (hw + .1), y + h * .24, c, warm); g.k = k0; } }
        }
        // Balkenköpfe unter dem Dach
        for (let i = 0; i <= 2 * n; i++) for (const s of [-1, 1]) g.box(.26, .3, 1.5, X - hw + hw * i / n, y + h - .1, Z + s * (hd + .7), i % 2 ? gold2 : pf);
        Japan.dach(g, X, y + h, Z, hw + ueber, hd + ueber, dachH, top[0], top[1], 1.5, ziegel, hw, hd, pf === rot ? rot : gold2);
        for (const a of [-1, 1]) for (const b of [-1, 1]) { const ex = X + a * (hw + ueber - .1), ez = Z + b * (hd + ueber - .1); g.add(KUGEL, Mesher.mat(ex, y + h + 1.55, ez, .26, .34, .26), gold); g.rod([ex, y + h + 1.2, ez], [ex, y + h + .55, ez], .02, dunkel, 3); g.cyl(.1, .22, .42, ex, y + h + .16, ez, gold, 8); }
        y += h;
      };
      const balkon = (hw, hd) => { g.box(2 * hw, .25, 2 * hd, X, y - .12, Z, dunkel); for (const s of [-1, 1]) for (const h of [.4, .85]) { g.box(2 * hw, .1, .1, X, y + h, Z + s * hd, rot); g.box(.1, .1, 2 * hd, X + s * hw, y + h, Z, rot); } for (let i = 0; i <= 8; i++) for (const s of [-1, 1]) g.box(.14, 1, .14, X - hw + hw * i / 4, y, Z + s * hd, rot); };
      stock(10, 4.6, 6, putz, rot, 5, true, 2.5, [8, 3.9], 3.3); y += 2.1; balkon(8.3, 4.2);
      stock(7, 3.2, 4.4, gold, gold2, 5, false, 2.2, [5.2, 2.7], 2.9); y += 1.9; balkon(5.6, 3.1);
      stock(4.4, 2.2, 3.7, gold, gold2, 3, false, 1.7, [3.7, 1.7], 2.6); Japan.giebel(g, X, Z, 7.6, 3.4, y + 1.55, 2.5, 'x', ziegel, gold, .5, .9);
      // Dachreiter: goldene Fische an beiden Enden, in der Mitte der Sockel für den Phönix
      const f = y + 4.1; for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) { const a = i / 5; g.add(KUGEL, Mesher.mat(X + s * (4.5 - .55 * Math.sin(a * 2.4)), f + .1 + a * 1.35, Z, .42 * (1 - a * .6), .32, .32 * (1 - a * .5)), gold); } g.quad([X + s * 4.15, f + 1.3, Z], [X + s * 4.9, f + 2.3, Z], [X + s * 4.2, f + 1.95, Z], [X + s * 3.6, f + 2.35, Z], gold); }
      g.cyl(.3, .75, .7, X, f - .1, Z, gold, 10); build.phoenix = f + .55;

      /* Vorbau mit geschwungenem Giebel, Säulen, Strohseil und Tafel */
      const vz = Z + 6.6; for (const s of [-1, 1]) { g.cyl(.34, .36, 5, X + s * 3.6, B, vz, rot, 12); g.cyl(.46, .5, .4, X + s * 3.6, B, vz, stein, 12); g.box(.5, .5, 2.6, X + s * 3.6, B + 4.5, vz - 1.1, rot); }
      g.box(8.4, .6, .55, X, B + 4.9, vz, rot); Japan.giebel(g, X, vz - 1, 8.2, 3.6, B + 5.5, 2.3, 'z', ziegel, putz, 1, .8); g.add(KUGEL, Mesher.mat(X, B + 6.7, vz + .9, .5, .5, .12), gold);
      const k0 = g.k; g.box(4.6, 5, .2, X, B, Z + 4.65, dunkel); g.k = 1.1; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(1.9, 1.25, .1, X + s * 1.08, B + .4 + i * 1.45, Z + 4.8, warm); g.k = k0;
    });
    Signs.put('tor島', 1.5, 2.04, X, B + 5.0, Z + 7.05, 0, null);
    // Strohseil: in der Mitte dick, dazu weiße Papierblitze
    const stroh = col('#dcb765'), st2 = col('#b98f42'), vz = Z + 7.1, S = t => [X - 3.6 + 7.2 * t, B + 4.45 - 1 * 4 * t * (1 - t), vz]; for (let i = 0; i < 22; i++) for (let q = 0; q < 2; q++) { const a = i / 22, b = (i + 1.25) / 22, R = .13 + .3 * Math.sin(Math.PI * a), w0 = i * .8 + q * Math.PI, w1 = w0 + .9, p = S(a), r = S(Math.min(1, b)); ms.rod([p[0], p[1] + Math.cos(w0) * R * .5, p[2] + Math.sin(w0) * R * .5], [r[0], r[1] + Math.cos(w1) * R * .5, r[2] + Math.sin(w1) * R * .5], R * .72, q ? stroh : st2, 7); }
    for (const t of [.2, .4, .6, .8]) { const p = S(t); let x = p[0], y = p[1] - .25; for (let i = 0; i < 4; i++) { const q = i % 2 ? -.17 : .17; two.quad([x - .16, y - .42, vz + .12], [x + .2, y - .36, vz + .12], [x + .16, y, vz + .12], [x - .2, y - .06, vz + .12], [.95, .95, .93]); x += q; y -= .33; } }
    for (const s of [-1, 1]) { Japan.laterne(X + s * 2.5, B + 3.9, vz + .5, .62); Japan.laterne(X + s * 7.2, B + 4.4, Z + 6.6, .5, '#fff0cf'); ms.rod([X + s * 7.2, B + 5, Z + 6.6], [X + s * 7.2, B + 6, Z + 6.6], .03, dunkel, 3); }
    for (const q of [[0, 3.4, 7.4], [-7, 3.4, 6.6], [7, 3.4, 6.6], [-6, 11, 5], [6, 11, 5], [0, 17, 4], [0, 23, 1]]) Japan.lichter.push([X + q[0], B + q[1], Z + q[2], 0, [1, .66, .28], 8, 1.5]);
    Japan.lichter.push([X, G + 1, Z + 13.5, 1, [1, .62, .3], 10]);
    // unten halten Treppe und Terrasse auf, weiter oben nur noch das Haus
    Col.box(X, Z, W + .1, D + .1, 0, B + 1); Col.box(X, Z + D + 1.4, 4.8, 1.4, 0, B); Col.box(X, Z, 10.4, 6.6, 0, B + 24);

    /* Phönix: dreht sich langsam im Wind */
    { const m = new Mesher(), E = (x, y, z, a, b, c, rx = 0) => m.add(KUGEL, Mesher.mat(x, y, z, a, b, c, 0, rx), gold); E(0, .9, 0, .34, .42, .75, -.35); m.rod([0, 1.1, .5], [0, 1.95, .85], .15, gold, 8); E(0, 2.05, .95, .2, .2, .26); m.cyl(.01, .09, .35, 0, 2.03, 1.15, gold2, 6, 0, Math.PI / 2); for (const q of [-.1, .05, .2]) m.rod([0, 2.15, .9 - q * .5], [0, 2.6, .75 - q * 2], .03, gold2, 4); for (const s of [-1, 1]) { m.rod([s * .12, .55, 0], [s * .16, 0, .05], .05, gold2, 5); for (let i = 0; i < 6; i++) { const a = i / 5; m.quad([s * .2, 1.05, .35 - a * .5], [s * (1.1 + a * .3), 1.6 + a * .1, .3 - a * .55], [s * (2.3 - a * .9), 2.55 - a * .85, .05 - a * .8], [s * .9, 1.45 - a * .1, .1 - a * .6], i % 2 ? gold2 : gold); } }
      for (let i = -2; i <= 2; i++) m.quad([i * .06, 1, -.55], [i * .2 + .13, 1.7, -1.4], [i * .42, 2.75 - Math.abs(i) * .25, -1.9], [i * .2 - .13, 1.65, -1.4], i % 2 ? gold2 : gold);
      const o = m.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: '#c07a10', emissiveIntensity: .15 })); o.matrixAutoUpdate = true; o.position.set(X, build.phoenix, Z); o.scale.setScalar(1.25); scene.add(o); Env.onSet.push(n => o.material.emissiveIntensity = n > .8 ? .75 : n > .2 ? .4 : .12); anim.push(t => o.rotation.y = .5 * Math.sin(t * .23) + .22 * Math.sin(t * .71)); }

    /* zwei Pagoden, Wächterlöwen, Laternen, Kirschbäume */
    Japan.strahler(.45, g => { for (const s of [-1, 1]) P(g, X + s * 23, World.terrainY(X + s * 23, Z + 8) - .1, Z + 8, .62); });
    const loewe = (x, z, s) => { const c = col('#c9c3b6'), c2 = mulCol(c, .8), y = G + 1.3, E = (a, b, e, rx, ry, rz, cc = c, m = ms) => m.add(KUGEL, Mesher.mat(x + a, y + b, z + e, rx, ry, rz), cc); ms.box(1.7, 1.1, 2.2, x, G - .05, z, stein); ms.box(1.95, .22, 2.45, x, G + 1.05, z, hell); E(0, .62, -.45, .55, .62, .62); E(0, 1, .12, .5, .72, .46); for (const k of [-1, 1]) { ms.cyl(.17, .2, .95, x + k * .3, y, z + .5, c, 8); E(k * .3, .1, .66, .2, .13, .28); E(k * .48, .28, -.35, .24, .32, .46); E(k * .42, 2.05, .25, .13, .2, .1, c2); E(k * .2, 1.92, .78, .08, .08, .05, dunkel); } E(0, 1.78, .38, .5, .46, .46); E(0, 1.62, .78, .3, .22, .24); E(0, 1.7, 1, .1, .08, .06, dunkel); E(0, 1.52 - .02 * s, .93, .2, .06, .1, rot); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; E(Math.cos(a) * .5, 1.68 + Math.sin(a) * .46, .12, .19, .19, .2, c2); } for (let i = 0; i < 4; i++) E((i % 2 ? .12 : -.12), .75 + i * .3, -1.02 + i * .05, .2, .26, .18, c2); Col.box(x, z, .9, 1.15, 0, G + 3.4); };
    for (const s of [-1, 1]) { loewe(X + s * 6.4, Z + 11.3, s); Japan.steinlaterne(ms, X + s * 10.2, G, Z + 11, 1.35); Japan.steinlaterne(ms, X + s * 14.4, G, Z + 11, 1.35); Japan.steinlaterne(ms, X + s * 6.2, G, M.z + 15.6, 1.35); }
    for (const [x, z, k] of [[-15.5, 21, 1.3], [13, 22.5, 1.4]]) tree('kirsche', X + x, M.z + z, k);
    // heller Steinweg von der Treppe bis zur Glocke
    for (let i = 0; i < 14; i++) { const z = Z + D + 3 + i * 1.45; for (let q = -1; q <= 1; q++) { const x = X + q * 1.65, f = .92 + .12 * Math.abs(Math.sin(i * 7.3 + q * 3.1)); two.quad([x - .79, G + .045, z + .7], [x + .79, G + .045, z + .7], [x + .79, G + .045, z - .68], [x - .79, G + .045, z - .68], mulCol(stein, f)); } }

    /* Glockenturm */
    const bz = M.z + 20.5, S0 = World.terrainY(X, bz); ms.box(7, 6, 7, X, S0 - 5.4, bz, stein); ms.box(7.3, .2, 7.3, X, S0 + .5, bz, hell); const by = S0 + .7; Japan.strahler(.5, g => { for (const a of [-1, 1]) for (const b of [-1, 1]) { g.rod([X + a * 2.6, by - .1, bz + b * 2.6], [X + a * 2.15, by + 4.8, bz + b * 2.15], .24, rot, 10); g.cyl(.36, .4, .3, X + a * 2.6, by, bz + b * 2.6, stein, 10); } for (const s of [-1, 1]) for (const h of [3.6, 4.6]) { g.box(5.6, .3, .26, X, by + h, bz + s * 2.2, rot); g.box(.26, .3, 5.6, X + s * 2.2, by + h, bz, rot); } g.box(4.6, .34, .4, X, by + 4.5, bz, dunkel); Japan.dach(g, X, by + 4.9, bz, 4.5, 4.5, 2.3, 2.1, .3, 1, ziegel, 2.4, 2.4, rot); g.box(4.6, .4, .5, X, by + 7.05, bz, gold2); for (const s of [-1, 1]) g.add(KUGEL, Mesher.mat(X + s * 2.3, by + 7.45, bz, .3, .4, .3), gold); });
    for (const a of [-1, 1]) Japan.laterne(X + a * 2.2, by + 3.05, bz - 2.6, .36); Japan.lichter.push([X, by + 3, bz - 2.6, 0, [1, .6, .3]]); Col.box(X, bz, 3.6, 3.6, 0, by + 7);
    const br = col('#4f7d6b'), b2 = col('#7ba58e'), gm = new Mesher(), Y0 = -3.2; for (const [r0, r1, h, y, c] of [[1.12, 1.2, .3, 0, b2], [1.02, 1.1, .5, .3, br], [1.03, 1.05, .1, .8, b2], [.92, 1.02, .75, .9, br], [.95, .95, .09, 1.6, b2], [.72, .92, .5, 1.69, br], [.3, .72, .28, 2.19, br], [.1, .16, .8, 2.4, b2]]) gm.cyl(r0, r1, h, 0, Y0 + y, 0, c, 20); for (let i = 0; i < 16; i++) for (const y of [1.8, 2]) { const a = i / 16 * TAU, r = y > 1.9 ? .8 : .87; gm.add(KUGEL, Mesher.mat(Math.cos(a) * r, Y0 + y, Math.sin(a) * r, .07, .07, .07), b2); } gm.add(KUGEL, Mesher.mat(0, Y0 + .62, -1.03, .3, .3, .08), gold);
    const glocke = gm.mesh(Mat.plain); glocke.matrixAutoUpdate = true; glocke.position.set(X, by + 4.5, bz); scene.add(glocke);
    const hm = new Mesher(); hm.rod([0, -2.55, -1], [0, -2.55, 1.1], .17, col('#a77742'), 10); for (const z of [-.7, .7]) hm.rod([0, -2.4, z], [0, 0, z], .025, stroh, 4); const balken = hm.mesh(Mat.plain); balken.matrixAutoUpdate = true; balken.position.set(X, by + 4.4, bz - 2.55); scene.add(balken);
    // der Kreis zum Anhalten
    const ring = new Mesher(), kreis = (r0, r1, c) => { for (let i = 0; i < 48; i++) { const q = (k, R) => { const a = k / 48 * TAU; return [platz.x + Math.cos(a) * R, G + .07, platz.z + Math.sin(a) * R]; }; ring.quad(q(i, r0), q(i + 1, r0), q(i + 1, r1), q(i, r1), c); } }; kreis(3.5, 3.9, [1, .62, .05]); kreis(4.15, 4.3, [1, 1, 1]); scene.add(ring.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), false, false));

    /* Himmelslaternen */
    const lm = new Mesher(), n = 90; lm.cyl(.5, .36, 1.1, 0, -.5, 0, (x, y) => mulCol(col('#ff9a35'), 1.5 - clamp(y + .5, 0, 1.1) * .75), 10); lm.cyl(.2, .5, .28, 0, .6, 0, mulCol(col('#ff9a35'), .75), 10); lm.cyl(.2, .2, .06, 0, -.56, 0, [2, 1.7, .9], 8);
    himmel = new THREE.InstancedMesh(lm.build(), new THREE.MeshBasicMaterial({ vertexColors: true }), n); himmel.frustumCulled = false; himmel.visible = false; scene.add(himmel); const d = new THREE.Object3D(), r = rng(808), L = Array.from({ length: n }, (_, i) => { const a = r() * TAU, R = 5 + r() * 19; return { x: Math.cos(a) * R, z: Math.sin(a) * R, t: .8 + i / n * 11 * (.6 + .4 * r()), v: 2.1 + r() * 1.7, s: .75 + r() * .6, w: r() * 9 }; });
    anim.push((t, dt) => {
      schlag += dt; seit += dt; const s = schlag; balken.position.z = bz - 2.55 + (s < .55 ? -1.1 * Math.sin(s / .55 * Math.PI / 2) : s < .75 ? lerp(-1.1, .45, (s - .55) / .2) : .45 * Math.exp(-(s - .75) * 1.1) * Math.cos((s - .75) * 2.6)); glocke.rotation.x = s > .75 ? -.07 * Math.exp(-(s - .75) * .5) * Math.sin((s - .75) * 3.4) : 0;
      himmel.visible = seit < 62; if (!himmel.visible) return;
      for (let i = 0; i < n; i++) { const q = L[i], a = seit - q.t, h = a * q.v; d.position.set(X + q.x + a * .55 + Math.sin(t * .5 + q.w) * 1.4, G + 1 + h, M.z + q.z + a * .4 + Math.cos(t * .43 + q.w) * 1.4); d.rotation.set(Math.sin(t * .9 + q.w) * .1, q.w, Math.cos(t * .8 + q.w) * .1); d.scale.setScalar(a < 0 ? .0001 : q.s * smooth(0, 1.6, a) * (1 - smooth(38, 48, a)) + .0001); d.updateMatrix(); himmel.setMatrixAt(i, d.matrix); } himmel.instanceMatrix.needsUpdate = true;
    });
  }
  /* true, wenn die Glocke gerade frei ist */
  function laeuten() { if (schlag < 5) return false; schlag = 0; if (seit > 40) seit = -.75; return true; }
  return { platz, build, laeuten, get frei() { return schlag >= 5; } };
})();
