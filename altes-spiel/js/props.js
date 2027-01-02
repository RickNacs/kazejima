'use strict';
/* Alles, was auf der Insel herumsteht: Bäume, Brücke, Rennstrecke, Stuntpark, Leuchtturm ... */

const Props = (() => {
  const r = rng(555), T = { kirsche: [], laub: [], ahorn: [], tanne: [], bambus: [], palme: [], busch: [], fels: [], zypresse: [], schilf: [], bluete: [], mango: [] }, anim = [], glow = [], blitzer = [], stars = [];
  const ball = { x: World.area('field').x, z: World.area('field').z, r: 1.7 };
  let ms, two, em, scene;

  const P = (R, i, lat, dy = 0) => { i = R.closed ? (i + R.n) % R.n : clamp(i, 0, R.n - 1); return [R.x[i] + R.tz[i] * lat, R.y[i] + dy, R.z[i] - R.tx[i] * lat]; };
  const near = (R, x, z) => { let b = 1e12, I = 0; for (let i = 0; i < R.n; i++) { const d = (R.x[i] - x) ** 2 + (R.z[i] - z) ** 2; if (d < b) { b = d; I = i; } } return I; };
  const gy = (x, z) => World.ground(x, z).y;

  /* Punkt auf einer Straße an der (gebrochenen) Stelle f: [x, y, z, Fahrtrichtung] */
  const stelle = (R, f) => { const n = R.n, i = Math.floor(f), t = f - i, a = R.closed ? (i % n + n) % n : clamp(i, 0, n - 1), b = R.closed ? (a + 1) % n : Math.min(n - 1, a + 1); return [lerp(R.x[a], R.x[b], t), lerp(R.y[a], R.y[b], t), lerp(R.z[a], R.z[b], t), Math.atan2(R.tx[a], R.tz[a])]; };
  /* Torii-Tor quer über eine Straße, lat = Abstand der Pfosten von der Mitte */
  function tor(R, f, lat, h, tafel, licht = true) {
    const [x, y, z, yaw] = stelle(R, f), c = Math.cos(yaw), s = Math.sin(yaw), t = Math.max(1, y - Math.min(gy(x + c * lat, z - s * lat), gy(x - c * lat, z + s * lat)) + 1);
    Japan.strahler(.42, g => Japan.torii(g, x, y, z, yaw, 2 * lat, h, { tief: t, schild: tafel && ((W, H, a, b, d, q) => Signs.put('tor' + tafel, W, H, a, b, d, q, null)) })); if (licht) Japan.lichter.push([x, y + h * .62, z, h * .62, [1, .5, .28], lat * 1.5, .01]); for (const k of [-1, 1]) Col.circle(x + k * c * lat, z - k * s * lat, .24 + h * .035, y + h * .8);
  }

  /* ---------- Natur ---------- */
  /* Rund um den Platz des Autos im Hauptmenü bleibt die Sicht frei */
  const NIEDRIG = { busch: 1, schilf: 1, bluete: 1 };
  const menuNah = (x, z) => { if (KARTE.miami) return Math.hypot(x - Miami.START.x, z - Miami.START.z) < 9; const R = World.road('ring'), i = R.b0 - 24; return Math.hypot(x - R.x[i], z - R.z[i]) < 25; };
  function tree(k, x, z, s = 1) {
    const y = gy(x, z), a = r() * TAU, b = r(); if (!NIEDRIG[k] && menuNah(x, z) || Scheunen.nah(x, z, 15, 3.4)) return; T[k].push([x, y - .12, z, s, a, b]);
    if (k === 'kirsche') Japan.baum(x, z); if (!NIEDRIG[k]) Col.circle(x, z, (k === 'fels' ? 1.25 : k === 'bambus' ? .8 : k === 'zypresse' ? .6 : .4) * s, y + (k === 'fels' ? 1.3 : 6) * s);
  }
  function treeGeo(k) {
    const m = new Mesher(), br = col('#7a573a'), g0 = k === 'tanne' ? col('#2f5f3a') : k === 'kirsche' ? col('#e0628f') : k === 'ahorn' ? col('#a3160f') : col('#4b7d2f'), g1 = k === 'tanne' ? col('#4c8a4f') : k === 'kirsche' ? col('#ffc4d9') : k === 'ahorn' ? col('#ff5f24') : col('#8fc04f');
    const blob = (x, y, z, s, sy, lo, hi, det = 1) => { const g = new THREE.IcosahedronGeometry(1, det), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + .16 * noise2(p.getX(i) * 2.1 + x * 3 + 7, p.getZ(i) * 2.1 + p.getY(i) * 1.7 + z * 3); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q, p.getZ(i) * q); } m.add(g, Mesher.mat(x, y, z, s, s * sy, s), (a, b) => mixCol(g0, g1, clamp((b - lo) / (hi - lo), 0, 1))); };
    if (k === 'laub' || k === 'ahorn') { m.cyl(.2, .34, 3, 0, 0, 0, br, 6); m.rod([0, 2.2, 0], [1.1, 3.8, .3], .11, br, 4); blob(0, 4.9, 0, 2.15, .92, 3, 7.4); blob(1.35, 4.1, .5, 1.45, .9, 3, 7.4); blob(-1.25, 4.3, -.55, 1.5, .9, 3, 7.4); blob(.1, 6.1, -.3, 1.4, .85, 3, 7.4); }
    if (k === 'kirsche') { // kurzer krummer Stamm, breite rosa Krone
      const b2 = col('#4d3931'); m.cyl(.2, .33, 1.9, 0, 0, 0, b2, 7); m.rod([0, 1.7, 0], [1.5, 3.7, .4], .13, b2, 5); m.rod([0, 1.6, 0], [-1.3, 3.8, .7], .13, b2, 5); m.rod([0, 1.7, 0], [.1, 4, -1.4], .13, b2, 5);
      for (const [x, y, z, q, sy] of [[0, 5.3, 0, 2, .72], [1.85, 4.35, .55, 1.55, .72], [-1.7, 4.5, .95, 1.5, .74], [.15, 4.4, -1.85, 1.55, .72], [.35, 4.2, 1.95, 1.2, .7], [-1.75, 4.1, -1, 1.1, .72]]) blob(x, y, z, q, sy, 3, 6.6);
    }
    if (k === 'bambus') for (let i = 0; i < 7; i++) {
      const a = i * 2.4, d = i ? .35 + i * .09 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 8 + i * 37 % 5 * .55, le = .1 + i % 3 * .05, X = t => x + Math.cos(a) * h * le * t * t, Z = t => z + Math.sin(a) * h * le * t * t, c = col(i % 2 ? '#86a24a' : '#6f9440'); for (let q = 0; q < 3; q++) m.rod([X(q / 3), h * q / 3, Z(q / 3)], [X((q + 1) / 3), h * (q + 1) / 3, Z((q + 1) / 3)], .085 - q * .018, q % 2 ? mulCol(c, 1.15) : c, 5);
      for (let q = 0; q < 8; q++) for (let k = 0; k < 4; k++) { // schmale, hängende Blätter
        const t = .46 + q * .075, w = a + q * 1.9 + k * TAU / 4, l = 1.05 + (q * 5 + k * 3 + i) % 4 * .16, x0 = X(t), y0 = h * t, z0 = Z(t), dx = Math.cos(w), dz = Math.sin(w), M = [x0 + dx * l * .52, y0 + .16, z0 + dz * l * .52], b = .19, g = mixCol(col('#4f8a2c'), col('#b3d45a'), clamp(q / 8 + (k % 2) * .22, 0, 1));
        m.quad([x0, y0, z0], [M[0] - dz * b, M[1] - .05, M[2] + dx * b], [x0 + dx * l, y0 - .42, z0 + dz * l], [M[0] + dz * b, M[1] - .05, M[2] - dx * b], g);
      }
    }
    if (k === 'zypresse') { // Sumpfzypresse: breiter Fuß, flache Krone, hängendes Moos
      const b2 = col('#8a7f70'), mo = col('#a3ab8a'); m.cyl(.3, .85, 1.5, 0, -.5, 0, b2, 7); m.cyl(.16, .3, 6.2, 0, 1, 0, b2, 6); for (let i = 0; i < 4; i++) { const a = i * 1.7, h = 4.6 + i * .7; m.rod([0, h, 0], [Math.cos(a) * 1.9, h + .8, Math.sin(a) * 1.9], .09, b2, 4); for (let q = 1; q < 3; q++) m.tri([Math.cos(a) * q * .8 - .14, h + q * .3, Math.sin(a) * q * .8], [Math.cos(a) * q * .8 + .14, h + q * .3, Math.sin(a) * q * .8], [Math.cos(a) * q * .8, h - 1.3, Math.sin(a) * q * .8], mo); }
      blob(0, 7.6, 0, 1.9, .5, 5, 8.6); blob(1.5, 6.2, .6, 1.3, .45, 5, 8.6); blob(-1.4, 6.5, -.5, 1.35, .45, 5, 8.6); blob(.2, 5.6, -1.6, 1.1, .45, 5, 8.6);
    }
    if (k === 'schilf') for (let i = 0; i < 22; i++) { const a = i * 2.4, d = .2 + i * .075, x = Math.cos(a) * d, z = Math.sin(a) * d, h = 1.1 + i * 7 % 5 * .22, w = .06, c = Math.cos(a * 3), s = Math.sin(a * 3), g = mixCol(col('#7d8a3a'), col('#c3b565'), i * 5 % 7 / 7); m.tri([x - c * w, -.3, z - s * w], [x + c * w, -.3, z + s * w], [x + s * h * .22, h, z - c * h * .22], g); }
    if (k === 'bluete') { const P = [col('#d81e7a'), col('#ff5ca8')], G = [col('#3f7a34'), col('#5c9a3e')]; for (const [x, y, z, s] of [[0, .55, 0, .95], [.8, .45, .3, .7], [-.7, .5, -.3, .75]]) { const g = new THREE.IcosahedronGeometry(1, 1); m.add(g, Mesher.mat(x, y, z, s, s * .8, s), (a, b, c, i) => (i / 3 | 0) % 5 < 3 ? P[(i / 3 | 0) % 2] : G[(i / 3 | 0) % 2]); } }
    if (k === 'mango') { m.cyl(.16, .24, 1.6, 0, 0, 0, br, 6); blob(0, 2.7, 0, 1.75, .85, 1.4, 4.4); for (let i = 0; i < 9; i++) { const a = i * 2.4, h = 2 + i % 3 * .5; m.box(.24, .3, .24, Math.cos(a) * 1.55, h, Math.sin(a) * 1.55, col(i % 2 ? '#ff9a2a' : '#ffc23a')); } }
    if (k === 'busch') { blob(0, .5, 0, .95, .75, 0, 1.6); blob(.8, .35, .3, .65, .8, 0, 1.6); blob(-.7, .4, -.2, .7, .8, 0, 1.6); }
    if (k === 'tanne') { m.cyl(.16, .3, 2, 0, 0, 0, br, 6); [[2.25, 3.2, 1.2], [1.8, 2.9, 3], [1.35, 2.6, 4.7], [.85, 2.3, 6.3]].forEach(([w, h, y], i) => { const g = new THREE.ConeGeometry(w, h, 9, 1); m.add(g, Mesher.mat(0, y, 0, 1, 1, 1, i * .5, 0, 0, h / 2), (a, b, c) => mixCol(g0, g1, clamp((b - y) / h * .7 + .05 * i, 0, 1))); }); }
    if (k === 'palme' && KARTE.miami) { // hohe Kokospalme mit gefiederten, hängenden Wedeln
      let a = [0, -.3, 0]; const st = col('#a08a6c'); for (let i = 1; i <= 7; i++) { const b = [Math.pow(i / 7, 2) * 1.1, i * 1.12, 0]; m.rod(a, b, (i < 2 ? .3 : .2) - i * .009, i % 2 ? st : mulCol(st, .8), 6); a = b; }
      for (let i = 0; i < 13; i++) { const w = i * 2.4, c = Math.cos(w), s = Math.sin(w), auf = 1.15 - i / 13 * 1.25, L = 2.9 + i % 3 * .25; let p = null; for (let q = 0; q <= 5; q++) { const t = q / 5, l = L * (t * .95), n = [a[0] + c * l, a[1] + .05 + auf * t * 1.5 - (1.1 + auf * .9) * t * t * 1.25, a[2] + s * l], b = [.1, .46, .56, .5, .32, .03][q], cc = mixCol(mixCol(col('#3f7d2c'), col('#76ad3f'), i / 13), col('#b7cf62'), t * .55); if (p) for (const e of [1, -1]) { const v = [[p.n[0] - s * p.b * e, p.n[1] - p.b * .55, p.n[2] + c * p.b * e], p.n, n, [n[0] - s * b * e, n[1] - b * .55, n[2] + c * b * e]]; m.quad(...(e > 0 ? v : v.reverse()), e > 0 ? cc : mulCol(cc, .86)); } p = { n, b }; } }
      for (const q of [0, 1.6, 3.2, 4.8]) m.add(new THREE.IcosahedronGeometry(.19, 0), Mesher.mat(a[0] + Math.cos(q) * .26, a[1] - .22, a[2] + Math.sin(q) * .26, 1, 1.15, 1), col('#7a5a2e'));
    } else if (k === 'palme') {
      let a = [0, 0, 0]; for (let i = 1; i <= 6; i++) { const b = [Math.pow(i / 6, 2) * 1.5, i * 1.05, 0]; m.rod(a, b, .24 - i * .018, i % 2 ? br : mulCol(br, 1.25), 6); a = b; }
      for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + .2, c = Math.cos(w), s = Math.sin(w); let p = a, wd = .16; for (let q = 1; q <= 4; q++) { const l = q * .78, n = [a[0] + c * l, a[1] + .5 * Math.sin(q * .9) - q * q * .1, a[2] + s * l], w2 = [.42, .46, .3, .03][q - 1], cc = mixCol(g0, col('#a3c95a'), q / 5); m.quad([p[0] - s * wd, p[1], p[2] + c * wd], [p[0] + s * wd, p[1], p[2] - c * wd], [n[0] + s * w2, n[1], n[2] - c * w2], [n[0] - s * w2, n[1], n[2] + c * w2], cc); p = n; wd = w2; } }
      for (const q of [0, 2, 4]) m.add(new THREE.IcosahedronGeometry(.17, 0), Mesher.mat(a[0] + Math.cos(q) * .22, a[1] - .2, a[2] + Math.sin(q) * .22, 1, 1, 1), col('#6b4526'));
    }
    if (k === 'fels') { const g = new THREE.IcosahedronGeometry(1.3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = 1 + .34 * noise2(p.getX(i) * 1.7 + 3, p.getZ(i) * 1.7 + p.getY(i) * 2.3); p.setXYZ(i, p.getX(i) * q, p.getY(i) * q * .8, p.getZ(i) * q); } g.computeVertexNormals(); m.add(g, Mesher.mat(0, .3, 0, 1, 1, 1), (a, b) => mixCol(col('#6e6963'), col('#a8a197'), clamp(b / 1.5 + .2, 0, 1))); }
    return m.build();
  }
  /* Anlauf und Landung der Rampen: hier stehen weder Bäume noch Leitplanken */
  const frei = (x, z) => World.ramps.some(q => { const a = x - q.x, b = z - q.z, u = a * q.s + b * q.c, v = a * q.c - b * q.s; return Math.abs(v) < 11 + Math.max(0, u) * .06 && u > -46 && u < 190; });
  function forest() {
    let n = 0; const M = World.MTN;
    for (let i = 0; i < 12000 && n < 1500; i++) {
      const x = (r() - .5) * 1480, z = (r() - .5) * 1480, h = World.terrainY(x, z); if (h < 4.6 || h > 84 || World.roadDist(x, z) < 8) continue;
      if (frei(x, z)) continue;
      const md = Math.hypot(x - M.x, z - M.z), d = noise2(x * .0075 + 4, z * .0075) * .5 + .5, inTrack = x > 110 && x < 550 && z > -330 && z < 80;
      let p = smooth(.55, .82, d) * .85 + .05 + (md < 260 ? .3 : 0); if (inTrack) p *= .4; if (r() > p) continue;
      if (Math.abs(World.terrainY(x + 3, z) - World.terrainY(x - 3, z)) + Math.abs(World.terrainY(x, z + 3) - World.terrainY(x, z - 3)) > 7) continue;
      const pine = h > 26 ? r() < .85 : noise2(x * .004, z * .004 + 40) > .1 ? r() < .7 : r() < .08; tree(pine ? 'tanne' : noise2(x * .0105 + 70, z * .0105 - 20) > .2 || (World.roadDist(x, z) < 26 && r() < .4) ? 'kirsche' : 'laub', x, z, .85 + r() * .75); n++;
      if (r() < .3) tree('busch', x + 3 + r() * 2, z + r() * 3, .8 + r() * .8);
    }
    // vom Strand aus soll der Blick auf das rote Tor im Wasser frei bleiben
    const ta = 1.735, td = World.coastR(ta) + 24, ex = Math.cos(ta) * td + 13, ez = Math.sin(ta) * td - 636, sicht = (x, z) => { const t = clamp(((x + 13) * ex + (z - 636) * ez) / (ex * ex + ez * ez), 0, 1); return Math.hypot(x + 13 - ex * t, z - 636 - ez * t) < 6; };
    for (let i = 0; i < 900 && T.palme.length < 170; i++) { const a = r() * TAU, d = World.coastR(a) - 22 - r() * 46, x = Math.cos(a) * d, z = Math.sin(a) * d, h = World.terrainY(x, z); if (h > 1.7 && h < 4.4 && World.roadDist(x, z) > 5) { const g = .85 + r() * .5; if (!sicht(x, z)) tree('palme', x, z, g); } }
    for (let i = 0; i < 700 && T.fels.length < 130; i++) { const a = r() * TAU, d = i % 2 ? World.coastR(a) - r() * 22 : 0, x = i % 2 ? Math.cos(a) * d : M.x + (r() - .5) * 420, z = i % 2 ? Math.sin(a) * d : M.z + (r() - .5) * 420; if (World.roadDist(x, z) > 7 && World.terrainY(x, z) > -.6) tree('fels', x, z, .6 + r() * 1.5); }
  }
  /* Baumreihen entlang der Straßen */
  function allee(R, i0, i1, step, k = 'kirsche', lat = 5.4, streu = 1) {
    for (let i = i0; i < i1; i += step) for (const s of [1, -1]) { const p = P(R, Math.round(i + (s > 0 ? 0 : step * .4)), s * (R.w / 2 + lat + r() * streu)), h = World.terrainY(p[0], p[2]); if (h < 3.3 || World.roadDist(p[0], p[2]) < 2.6 || frei(p[0], p[2]) || Col.grid.at(p[0], p[2]).some(o => o.t === 0 && Math.hypot(o.x - p[0], o.z - p[2]) < 3)) continue; tree(k, p[0], p[2], k === 'bambus' ? .9 + r() * .35 : .95 + r() * .3); }
  }
  function alleen() {
    const R = World.road('ring'), N = World.road('north'), W = World.road('west'), Ha = World.road('hafen'), S = World.road('strand'), T = World.road('track');
    allee(R, R.b0 - 150, R.b0 - 4, 3.4); allee(R, R.b1 + 6, R.b1 + 110, 3.6); for (const [x, z, n] of [[60, 628, 70], [-420, 440, 60], [-640, 60, 55], [-200, -590, 60], [150, -590, 55], [590, -170, 60]]) { const i = near(R, x, z); allee(R, i - n / 2, i + n / 2, 3.8); }
    allee(N, near(N, 0, 160), near(N, 34, -60), 3.6); allee(N, near(N, 8, -260), near(N, 54, -440), 4.2); allee(W, near(W, -200, 350), near(W, -330, 280), 3.8); allee(S, near(S, -470, 41), near(S, -620, 43), 4);
    for (const l of [3.6, 6.6]) allee(Ha, near(Ha, 246, 350), near(Ha, 420, 435), 1.9, 'bambus', l, 1.6); // Bambushain am Hafenweg
    for (let i = near(T, 240, 76); i < near(T, 455, 68); i += 3.2) { const p = P(T, Math.round(i), -19.5 - r() * 2); if (World.roadDist(p[0], p[2]) > 5) tree('kirsche', p[0], p[2], 1 + r() * .25); }
  }
  const HA = World.HALF, WEIT = { busch: 260, bluete: 260, schilf: 230, fels: 400, palme: 620 };
  function buildTrees() {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => { s.uniforms.uT = Env.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3][0]*.13+instanceMatrix[3][2]*.17;float sw=smoothstep(1.2,7.,position.y)*(sin(uT*1.3+ph)+.5*sin(uT*2.9+ph*1.7))*.1;transformed.x+=sw;transformed.z+=sw*.6;\n#endif'); };
    const d = new THREE.Object3D(), c = new THREE.Color(), C = 300;
    for (const k in T) {
      const g = treeGeo(k), B = {}; for (const t of T[k]) (B[Math.floor((t[0] + HA) / C) + '|' + Math.floor((t[2] + HA) / C)] ||= []).push(t);
      for (const b in B) {
        const L = B[b], [i, j] = b.split('|').map(Number), h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setIndex(g.index);
        h.boundingSphere = new THREE.Sphere(new THREE.Vector3((i + .5) * C - HA, 20, (j + .5) * C - HA), C * .75 + 14);
        const im = new THREE.InstancedMesh(h, mat, L.length); im.frustumCulled = true; im.castShadow = true; im.receiveShadow = k !== 'laub' && k !== 'ahorn' && k !== 'kirsche';
        L.forEach((t, q) => { d.position.set(t[0], t[1], t[2]); d.rotation.set((t[5] - .5) * .1, t[4], (t[5] * 7 % 1 - .5) * .1); d.scale.set(t[3], t[3] * (.9 + t[5] * .25), t[3]); d.updateMatrix(); im.setMatrixAt(q, d.matrix); if (k === 'fels') c.setRGB(.9 + t[5] * .2, .9 + t[5] * .2, .92 + t[5] * .16); else if (k === 'kirsche') c.setRGB(1 + t[5] * .1, .82 + (t[5] * 13 % 1) * .34, .9 + (t[5] * 29 % 1) * .2); else c.setRGB(.82 + t[5] * .42, .88 + (t[5] * 13 % 1) * .2, .75 + (t[5] * 29 % 1) * .3); im.setColorAt(q, c); });
        scene.add(im); if (KARTE.miami) Fern.dazu(im, (i + .5) * C - HA, (j + .5) * C - HA, (WEIT[k] || 800) + 150);
      }
    }
  }

  /* ---------- umwerfbare Dinge ---------- */
  function dynTypes() {
    const g = f => { const m = new Mesher(); f(m); return m.build(); }, or = col('#f0641e'), ws = col('#f5f3ec'), gr = col('#7d858b'), D = { fly: .05, rest: .1, spin: 1 };
    Dyn.type('cone', g(m => { m.box(.5, .05, .5, 0, 0, 0, col('#33363a')); m.cyl(.05, .2, .72, 0, .05, 0, or, 10); m.cyl(.115, .16, .16, 0, .26, 0, ws, 10); }), { ...D, r: .3, loss: .004, up: 4 });
    Dyn.type('kiste', g(m => { m.box(1.2, 1.2, 1.2, 0, -.6, 0, col('#b98a54')); for (const s of [-.55, .55]) for (const q of [-1, 1]) { m.box(1.26, .12, .06, 0, s - .06, q * .6, col('#8f6538')); m.box(.12, 1.26, .06, s, -.63, q * .6, col('#8f6538')); m.box(.06, .12, 1.26, q * .6, s - .06, 0, col('#8f6538')); } }), { ...D, r: .85, loss: .025, up: 3, rest: .6, dy: .6 });
    Dyn.type('fass', g(m => { m.cyl(.36, .36, 1, 0, 0, 0, col('#c9352c'), 12); m.cyl(.375, .375, .16, 0, .42, 0, ws, 12); }), { ...D, r: .45, loss: .02, up: 3, rest: .3 });
    Dyn.type('reifen', g(m => { for (let i = 0; i < 3; i++) { m.cyl(.44, .44, .29, 0, i * .3, 0, col(i === 1 ? '#e9e7e0' : '#2a2c30'), 12); m.cyl(.24, .24, .3, 0, i * .3, 0, col('#17181a'), 10); } }), { ...D, r: .5, loss: .03, up: 2.5, rest: .3 });
    Dyn.type('pfosten', g(m => { m.box(.13, .95, .1, 0, 0, 0, ws); m.box(.135, .2, .105, 0, .66, 0, col('#222529')); m.box(.07, .13, .115, 0, .7, 0, col('#ff9a3c')); }), { ...D, r: .15, loss: .002, up: 3 });
    Dyn.type('tonne', g(m => { m.box(.6, 1, .66, 0, .08, 0, col('#3f6f52')); m.box(.66, .1, .74, 0, 1.08, 0, col('#2f5540')); }), { ...D, r: .45, loss: .015, up: 3, rest: .3 });
    Dyn.type('ballen', g(m => { m.cyl(.85, .85, 1.3, 0, .85, -.65, col('#d9b65a'), 14, 0, Math.PI / 2); m.cyl(.6, .6, 1.33, 0, .85, -.665, col('#c79f45'), 14, 0, Math.PI / 2); }), { ...D, r: 1, loss: .07, up: 1.5, rest: .5, spin: .6 });
    Dyn.type('zaun', g(m => { for (const x of [-1.2, 1.2]) m.box(.14, 1.1, .14, x, 0, 0, col('#9b7a54')); for (const y of [.35, .8]) m.box(2.7, .13, .06, 0, y, 0, col('#b08c62')); }), { ...D, r: 1, loss: .008, up: 3 });
    Dyn.type('lamp', g(m => { m.cyl(.06, .1, 6.6, 0, 0, 0, gr, 6); m.box(.09, .09, 1.7, 0, 6.5, -.75, gr); m.box(.32, .12, .7, 0, 6.42, -1.4, gr); m.box(.24, .05, .56, 0, 6.38, -1.4, [2.2, 2, 1.5]); }), { ...D, r: .2, loss: .05, up: 1.5, fly: .02, rest: .12, spin: .35, onHit: o => glowMove(o, -200), onReset: o => glowMove(o, 0) });
  }
  /* Lichtpunkte von Laternen in der Nacht */
  let gp, pool; const glowIdx = new Map(), poolIdx = [];
  function glowBuild() {
    const WARM = [1, .8, .5]; for (const o of City.lamps) { const s = Math.sin(o.yaw), c = Math.cos(o.yaw); glowIdx.set(o, glow.length); glow.push([o.x - s * 1.4, o.y + 6.25, o.z - c * 1.4, 6.25, WARM, 10]); }
    for (const l of Japan.lichter) glow.push(l); for (let i = 0; i < 3; i++) { for (const T of Object.values(Dyn.types)) if (T.name === 'automat' + i) { T.onHit = o => glowMove(o, -200); T.onReset = o => glowMove(o, 0); } for (const o of Object.values(Dyn.types).filter(T => T.name === 'automat' + i).flatMap(T => T.list)) { glowIdx.set(o, glow.length); glow.push([o.x + Math.sin(o.yaw) * .8, o.y + 1.3, o.z + Math.cos(o.yaw) * .8, 1.3, [.6, .85, 1], 3.6, .55]); } }
    const pt = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.16, 'rgba(255,255,255,.62)'); q.addColorStop(.45, 'rgba(255,255,255,.17)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const g = new THREE.BufferGeometry(), F = q => (q[4] || WARM).map(v => Math.pow(v, 2.2)); g.setAttribute('position', new THREE.Float32BufferAttribute(glow.flatMap(q => [q[0], q[1], q[2]]), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(glow.flatMap(q => F(q).map(v => v * 1.7)), 3)); g.setAttribute('gr', new THREE.Float32BufferAttribute(glow.map(q => q[6] || (q[4] && q[4] !== WARM ? .8 : 1)), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3200);
    const m0 = new THREE.PointsMaterial({ map: pt, size: 4.6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, vertexColors: true }); m0.onBeforeCompile = s => { s.vertexShader = 'attribute float gr;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size*gr;'); }; gp = new THREE.Points(g, m0); scene.add(gp);
    const pm = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.35, 'rgba(255,255,255,.55)'); q.addColorStop(.7, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const m = new Mesher(), flach = new Set(glowIdx.values()); glow.forEach((q, i) => {
      if (!q[3]) return; const R = q[5] || 8, c = F(q).map(v => v * 1.35), y = q[1] - q[3] + .06; poolIdx[i] = m.p.length / 3;
      if (flach.has(i)) { m.quad([q[0] - R, y, q[2] + R], [q[0] + R, y, q[2] + R], [q[0] + R, y, q[2] - R], [q[0] - R, y, q[2] - R], c); return; }
      const N = 6, e = R / N, h = (x, z) => World.ground(x, z).y, P = (a, b) => { const x = q[0] - R + 2 * R * a / N, z = q[2] + R - 2 * R * b / N; return [x, Math.max(y - 1.5, .06 + Math.max(h(x, z), h(x + e, z), h(x - e, z), h(x, z + e), h(x, z - e))), z]; }; // höchster Punkt ringsum, damit der Fleck an Straßenkanten nicht im Boden verschwindet
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) m.quad(P(a, b), P(a + 1, b), P(a + 1, b + 1), P(a, b + 1), c, [a / N, b / N, (a + 1) / N, (b + 1) / N]);
    });
    pool = m.mesh(new THREE.MeshBasicMaterial({ map: pm, vertexColors: true, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), false, false); scene.add(pool);
    Env.onSet.push(n => { gp.visible = n > .2; pool.visible = n > .8; m0.opacity = n > .8 ? 1 : .4; });
  }
  function glowMove(o, dy) { const i = glowIdx.get(o); if (i === undefined || !gp) return; const a = gp.geometry.attributes.position, b = pool.geometry.attributes.position; a.setY(i, glow[i][1] + dy); a.needsUpdate = true; for (let k = 0; k < 4; k++) b.setY(poolIdx[i] + k, glow[i][1] - glow[i][3] + .06 + dy); b.needsUpdate = true; }

  /* ---------- Schilder an der Straße ---------- */
  function signTexts() {
    const { draw, rr, fit, banner } = Signs, BLAU = '#0b4ea2', WS = '#ffffff', BLK = '#161616', jp = (g, t, x, y, s, max) => { g.font = `700 ${s}px ${KANJI}`; g.fillText(t, x, y, max); };
    const ort = (key, aus) => draw(key, 420, 280, g => {
      g.fillStyle = WS; rr(g, 2, 2, 416, 276, 24); g.fill(); g.fillStyle = BLAU; rr(g, 10, 10, 400, 260, 18); g.fill(); g.fillStyle = WS; g.textAlign = 'center'; jp(g, '風島市', 210, 96, 74); fit(g, 'Kazejima-Stadt', 210, 178, 360, 76); if (!aus) fit(g, 'Inselhauptstadt', 210, 238, 330, 44, 500); else fit(g, 'Gute Fahrt!', 210, 238, 330, 44, 500);
      if (!aus) for (const x of [52, 368]) { g.fillStyle = '#ff9dbf'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2; g.beginPath(); g.arc(x + Math.cos(a) * 12, 66 + Math.sin(a) * 12, 10, 0, TAU); g.fill(); } g.fillStyle = WS; g.beginPath(); g.arc(x, 66, 6, 0, TAU); g.fill(); } else { g.strokeStyle = '#e8301a'; g.lineWidth = 14; g.beginPath(); g.moveTo(24, 250); g.lineTo(396, 30); g.stroke(); }
    }); ort('ort', 0); ort('ortAus', 1);
    const arrow = (key, t, j, dir) => draw(key, 460, 120, g => { const L = dir === 'L', X = v => L ? 460 - v : v, shp = o => { g.beginPath(); g.moveTo(X(4 + o), 4 + o); g.lineTo(X(394 - o * .4), 4 + o); g.lineTo(X(456 - o * 1.4), 60); g.lineTo(X(394 - o * .4), 116 - o); g.lineTo(X(4 + o), 116 - o); g.closePath(); g.fill(); }; g.fillStyle = WS; shp(0); g.fillStyle = BLAU; shp(6); g.fillStyle = WS; g.textAlign = 'center'; jp(g, j, L ? 250 : 210, 48, 36, 340); fit(g, t, L ? 250 : 210, 100, 350, 54); });
    for (const [k, t, j] of [['renn', 'Rennstrecke', 'サーキット'], ['berg', 'Kaze-Berg', '風山'], ['flug', 'Flugplatz', '空港'], ['stadt', 'Stadtmitte', '市街地'], ['rummel', 'Rummel', 'お祭り'], ['kueste', 'Küstenring', '海岸線'], ['miami', 'Costa Brisa', '大橋'], ['pass', 'Momiji-Pass', '紅葉峠']]) { arrow(k + 'L', t, j, 'L'); arrow(k + 'R', t, j, 'R'); }
    for (const v of [50, 80, 100]) draw('v' + v, 128, 128, g => { g.fillStyle = '#d3221c'; g.beginPath(); g.arc(64, 64, 63, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 47, 0, TAU); g.fill(); g.fillStyle = '#12479c'; g.textAlign = 'center'; fit(g, String(v), 64, 87, 78, 68); });
    draw('toge', 128, 128, g => { g.fillStyle = BLK; g.save(); g.translate(64, 64); g.rotate(Math.PI / 4); rr(g, -44, -44, 88, 88, 10); g.fill(); g.fillStyle = '#ffd21a'; rr(g, -40, -40, 80, 80, 8); g.fill(); g.restore(); g.strokeStyle = BLK; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); g.moveTo(52, 96); g.bezierCurveTo(52, 78, 82, 78, 74, 62); g.bezierCurveTo(68, 50, 48, 54, 58, 38); g.stroke(); g.fillStyle = BLK; g.beginPath(); g.moveTo(66, 22); g.lineTo(74, 44); g.lineTo(48, 40); g.fill(); });
    for (const d of ['L', 'R']) draw('kurve' + d, 256, 100, g => { g.fillStyle = '#d4302a'; g.fillRect(0, 0, 256, 100); g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const x = 20 + i * 80, f = d === 'R' ? 1 : -1, c = x + 28; g.beginPath(); g.moveTo(c - 24 * f, 8); g.lineTo(c + 6 * f, 8); g.lineTo(c + 34 * f, 50); g.lineTo(c + 6 * f, 92); g.lineTo(c - 24 * f, 92); g.lineTo(c + 4 * f, 50); g.fill(); } });
    draw('ziel', 760, 100, g => { g.fillStyle = '#17191c'; g.fillRect(0, 0, 760, 100); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(i * 25, j * 25, 25, 25); g.fillRect(660 + i * 25, j * 25, 25, 25); } g.textAlign = 'center'; fit(g, 'START UND ZIEL', 482, 75, 330, 74); g.fillStyle = '#ff4a32'; g.font = `58px ${DELA}`; g.fillText('出発', 206, 71); });
    // Banden: halb deutsch, halb japanisch
    [['b1', 'ドリフト王', 'REIFEN RUDI', '#ffd000', '#161616'], ['b2', 'ラムネ', 'TURBO-RAMUNE', '#0a6ab5', '#ffffff'], ['b3', '工具', 'SCHRAUBER MAX', '#d3342c', '#ffffff'], ['b4', 'ラーメン', 'RAMEN-BLITZ', '#f7efdc', '#c9160f'], ['b5', '峠', 'KURVENKÖNIG', '#1d6a52', '#ffffff'], ['b6', '風島', 'KAZEJIMA', '#161616', '#ff4a32']].forEach(([k, j, t, bg, fg]) => draw(k, 512, 96, g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 96); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `50px ${DELA}`; g.fillText(j, 112, 50, 190); fit(g, t, 356, 51, 280, 66); }));
    'KAZEJIM'.split('').forEach(c => draw('hw' + c, 150, 190, g => { g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `700 236px ${FONT}`; g.fillText(c, 75, 178, 142); }));
  }
  /* Schild rechts neben der Fahrbahn, für Verkehr in Richtung dir (+1/-1) */
  function roadSign(R, i, dir, key, W, H, y, back, off = 2.4) { const p = P(R, i, -dir * (R.w / 2 + off)), k = clamp(i, 0, R.n - 1), yaw = Math.atan2(R.tx[k] * dir, R.tz[k] * dir) + Math.PI, h = gy(p[0], p[2]); Signs.put(key, W, H, p[0], h + y, p[2], yaw, back); for (const s of W > 1.6 ? [-W * .32, W * .32] : [0]) ms.cyl(.05, .05, y + H * .9, p[0] + Math.cos(yaw) * s - Math.sin(yaw) * .06, h, p[2] - Math.sin(yaw) * s - Math.cos(yaw) * .06, col('#a5abb0'), 6); Col.circle(p[0], p[2], .22, h + 2); }
  function addBlitzer(R, i, dir, limit, name) {
    const p = P(R, i, -dir * (R.w / 2 + 1.6)), k = (i + R.n) % R.n, h = gy(p[0], p[2]); ms.cyl(.34, .36, 2.3, p[0], h, p[2], col('#8b8f86'), 12); ms.cyl(.365, .365, .34, p[0], h + 1.75, p[2], col('#15181b'), 12); ms.cyl(.365, .365, .34, p[0], h + 1.15, p[2], col('#15181b'), 12); Col.circle(p[0], p[2], .36, h + 2.4);
    blitzer.push({ id: blitzer.length, name, x: p[0], y: h + 1.9, z: p[2], tx: P(R, i - dir * 6, -dir * R.w / 4)[0], tz: P(R, i - dir * 6, -dir * R.w / 4)[2], dx: R.tx[k] * dir, dz: R.tz[k] * dir, w: R.w, limit, t: 0 }); roadSign(R, i - dir * 26, dir, 'v' + limit, 1, 1, 1.9, 'grau', 1.8);
  }

  /* Leitplanke */
  function rail(R, i0, i1, lat) {
    const c = col('#b9bec2'), c2 = col('#8f969b');
    for (let i = i0; i < i1; i++) {
      const a = P(R, i, lat), b = P(R, i + 1, lat); if (World.amTrichter(a[0], a[2], .6) || World.amTrichter(b[0], b[2], .6)) continue; if (!R.bridgeRail && World.roadAt(a[0], a[2]) && World.roadAt(a[0], a[2]).r !== R && World.roadAt(a[0], a[2]).e < 2) continue; if (!R.bridgeRail && frei(a[0], a[2])) continue;
      for (const [y, h, o] of [[.42, .16, .05], [.58, .1, 0], [.68, .16, .05]]) { const s = lat > 0 ? -o : o, A = P(R, i, lat + s), B = P(R, i + 1, lat + s); two.quad([A[0], A[1] + y, A[2]], [B[0], B[1] + y, B[2]], [B[0], B[1] + y + h, B[2]], [A[0], A[1] + y + h, A[2]], y === .58 ? c2 : c); }
      if (i % 2 === 0) ms.box(.1, .95, .1, a[0], a[1] - .2, a[2], c2); const o = Col.seg(a[0], a[2], b[0], b[2], .14, Math.max(a[1], b[1]) + 1); if (R.bridgeRail && o) o.bot = Math.min(a[1], b[1]) - 2.9; // unter der Brücke ist Platz
    }
  }
  function bridge() {
    Meer.bauen();
    const R = World.road('ring'), a = R.b0, b = R.b1, red = col('#c93a2e'), con = col('#c5c1b8'), e = R.w / 2; const deck = [];
    for (let i = a - 4; i < b + 4; i++) for (const s of [1, -1]) {
      const A = P(R, i, s * (e + .9)), B = P(R, i + 1, s * (e + .9)), C = P(R, i + 1, s * (e + .9)), D = A; two.quad([A[0], A[1] - 1.3, A[2]], [B[0], B[1] - 1.3, B[2]], [C[0], C[1] + .22, C[2]], [D[0], D[1] + .22, D[2]], con);
      const A2 = P(R, i, s * (e + .1), .22), B2 = P(R, i + 1, s * (e + .1), .22); two.quad([A2[0], A2[1], A2[2]], [B2[0], B2[1], B2[2]], [B[0], B[1] + .22, B[2]], [A[0], A[1] + .22, A[2]], con); two.quad([A2[0], A2[1] - .25, A2[2]], [B2[0], B2[1] - .25, B2[2]], [B2[0], B2[1], B2[2]], [A2[0], A2[1], A2[2]], mulCol(con, .85));
      if (s > 0) { const E = P(R, i, -(e + .9), -1.3), F = P(R, i + 1, -(e + .9), -1.3); two.quad([A[0], A[1] - 1.3, A[2]], [B[0], B[1] - 1.3, B[2]], F, E, mulCol(con, .6)); }
    }
    R.bridgeRail = true; rail(R, a - 6, b + 6, e + .5); rail(R, a - 6, b + 6, -e - .5); R.bridgeRail = false;
    const t1 = Math.round(lerp(a, b, .24)), t2 = Math.round(lerp(a, b, .76)), Ht = 27, L = e + 1.7;
    for (const t of [t1, t2]) { const y = R.y[t], yaw = Math.atan2(R.tx[t], R.tz[t]); for (const s of [1, -1]) { const p = P(R, t, s * L); ms.box(1.3, Ht + 14, 1.8, p[0], y - 14, p[2], red, yaw); Col.box(p[0], p[2], .7, .95, yaw, y + 30); ms.box(3, 3, 3.6, p[0], -1.6, p[2], con, yaw); } for (const h of [9, 17, 25]) { const p = P(R, t, 0); ms.box(2 * L, 1.4, 1.1, p[0], y + h, p[2], red, yaw); } }
    const cab = (i, s) => { // Höhe des Tragseils
      let h; if (i < t1) h = lerp(1, Ht, Math.pow(clamp((i - a + 6) / (t1 - a + 6), 0, 1), 1.5)); else if (i > t2) h = lerp(1, Ht, Math.pow(clamp((b + 6 - i) / (b + 6 - t2), 0, 1), 1.5)); else { const u = (i - (t1 + t2) / 2) / ((t2 - t1) / 2); h = 4 + (Ht - 4) * u * u; }
      const y0 = lerp(R.y[t1], R.y[t2], .5), p = P(R, i, s * L); return [p[0], (i < t1 || i > t2 ? R.y[clamp(i, 0, R.n - 1)] : y0) + h, p[2]];
    };
    for (const s of [1, -1]) for (let i = a - 6; i < b + 6; i++) { ms.rod(cab(i, s), cab(i + 1, s), .16, red, 5); if (i % 2 === 0 && i > a - 3 && i < b + 3) { const q = cab(i, s); ms.rod(q, [q[0], R.y[i] + .2, q[2]], .045, mulCol(red, .9), 4); } }
  }

  /* ---------- Sportflugzeug: Hochdecker, Nase zeigt nach +z, y = Boden ---------- */
  function flugzeug(X, Y, Z) {
    const gelb = col('#ffc400'), weiss = col('#f6f3ea'), rot = col('#d4302a'), glas = col('#20303a'), grau = col('#8b9096'), dunkel = col('#1f2124'), O = (x, y, z) => [X + x, Y + y, Z + z];
    // Glatte Haut über eine Reihe von Ringen gleicher Punktzahl; farbe(Ring, Punkt)
    const haut = (R, farbe) => {
      const n = R[0].length, M = R.map(r => r.reduce((q, v) => [q[0] + v[0] / n, q[1] + v[1] / n, q[2] + v[2] / n], [0, 0, 0])), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
      const N = R.map((r, i) => r.map((v, k) => { const e = sub(R[Math.min(R.length - 1, i + 1)][k], R[Math.max(0, i - 1)][k]), f = sub(r[(k + 1) % n], r[(k + n - 1) % n]), q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], o = sub(v, M[i]), l = (Math.hypot(...q) || 1) * (q[0] * o[0] + q[1] * o[1] + q[2] * o[2] < 0 ? -1 : 1); return q.map(w => w / l); }));
      for (let i = 0; i < R.length - 1; i++) for (let k = 0; k < n; k++) {
        const j = (k + 1) % n, E = [[i, k], [i, j], [i + 1, j], [i + 1, k]], P = E.map(e => R[e[0]][e[1]]), Q = E.map(e => N[e[0]][e[1]]), u = sub(P[2], P[0]), v = sub(P[3], P[1]), d = (u[1] * v[2] - u[2] * v[1]) * (Q[0][0] + Q[2][0]) + (u[2] * v[0] - u[0] * v[2]) * (Q[0][1] + Q[2][1]) + (u[0] * v[1] - u[1] * v[0]) * (Q[0][2] + Q[2][2]), c = farbe(i, k), b = ms.p.length / 3;
        P.forEach((q, w) => { ms.p.push(...O(...q)); ms.n.push(...Q[w]); ms.c.push(c[0], c[1], c[2]); ms.u.push(0, 0); }); ms.ix.push(...(d > 0 ? [b, b + 1, b + 2, b, b + 2, b + 3] : [b, b + 2, b + 1, b, b + 3, b + 2]));
      }
    };
    // Rumpf: [z, Mitte, halbe Breite, halbe Höhe]
    const K = 24, oval = ([z, y, w, h]) => Array.from({ length: K }, (_, k) => { const a = (k + .5) / K * TAU, c = Math.cos(a), s = Math.sin(a), e = .78; return [Math.sign(c) * Math.abs(c) ** e * w, y + Math.sign(s) * Math.abs(s) ** e * h, z]; });
    haut([[4.16, 1.6, .02, .02], [4.16, 1.6, .36, .34], [4.08, 1.6, .5, .46], [3.8, 1.6, .58, .53], [3.1, 1.6, .63, .59], [2.3, 1.62, .67, .65], [1, 1.63, .69, .67], [-.8, 1.64, .67, .66], [-1.8, 1.7, .56, .57], [-3, 1.82, .37, .42], [-4.2, 1.93, .18, .27], [-4.85, 1.98, .07, .16], [-4.9, 1.98, .005, .01]].map(oval), (i, k) => i < 1 ? dunkel : k === 0 || k === K / 2 - 1 || k === 1 || k === K / 2 - 2 ? rot : k < K / 2 ? gelb : weiss);
    haut([[4.14, 1.6, .24, .24], [4.36, 1.6, .2, .2], [4.54, 1.6, .11, .11], [4.62, 1.6, .005, .005]].map(oval), () => rot);
    for (const s of [-1, 1]) { ms.box(.2, .14, .04, s * .3 + X, Y + 1.66, Z + 4.13, dunkel); ms.rod(O(s * .3, 1.12, 3.2), O(s * .34, .95, 2.9), .045, grau, 8); ms.box(.15, .84, .035, X, Y + 1.6 + (s > 0 ? .1 : -.94), Z + 4.3, dunkel, s * .3); ms.box(.155, .14, .04, X, Y + 1.6 + (s > 0 ? .86 : -1), Z + 4.3, gelb, s * .3); }
    // Kabine: Scheiben rundum, gelbe Pfosten
    const v = [[2.35, .64], [-1.95, .5]], o = [[1.45, .55], [-.35, .52]], yu = 1.98, yo = 2.93, E = (s, i, t) => O(s * (t ? o : v)[i][1], t ? yo : yu, (t ? o : v)[i][0]), L = (a, b, t) => a.map((q, i) => lerp(q, b[i], t));
    two.quad(E(1, 0, 0), E(-1, 0, 0), E(-1, 0, 1), E(1, 0, 1), glas); two.quad(E(1, 1, 0), E(-1, 1, 0), E(-1, 1, 1), E(1, 1, 1), glas); two.quad(E(1, 0, 1), E(-1, 0, 1), E(-1, 1, 1), E(1, 1, 1), gelb);
    for (const s of [-1, 1]) { two.quad(E(s, 0, 0), E(s, 1, 0), E(s, 1, 1), E(s, 0, 1), glas); for (const i of [0, 1]) ms.rod(E(s, i, 0), E(s, i, 1), .05, gelb, 8); ms.rod(L(E(s, 0, 0), E(s, 1, 0), .47), L(E(s, 0, 1), E(s, 1, 1), .5), .05, gelb, 8); ms.rod(E(s, 0, 0), E(s, 1, 0), .05, gelb, 8); }
    ms.rod(E(1, 0, 0), E(-1, 0, 0), .05, gelb, 8); const ku = new THREE.SphereGeometry(1, 8, 6); for (const s of [-1, 1]) for (const i of [0, 1]) for (const t of [0, 1]) { const q = E(s, i, t); ms.add(ku, new THREE.Matrix4().makeScale(.052, .052, .052).setPosition(q[0], q[1], q[2]), gelb); }
    // Flügelschnitt quer zu einer Achse: vorn rund, hinten spitz
    const T = 16, fl = (mitte, tiefe, dick, p) => Array.from({ length: T }, (_, k) => { const a = k / T * TAU, c = Math.cos(a); return p(mitte + c * tiefe / 2, Math.sin(a) * dick / 2 * (.62 + .38 * c)); }), W2 = (f, F) => haut(f.map(([l, m, t, d, h]) => fl(m, t, d, (z, q) => [l, h + q, z])), F);
    W2([[-5.62, .62, .5, .01, 3.13], [-5.55, .62, .95, .1, 3.13], [-5.2, .6, 1.32, .17, 3.12], [-4.4, .58, 1.5, .2, 3.1], [-2.6, .55, 1.62, .23, 3.06], [0, .55, 1.65, .25, 3.02], [2.6, .55, 1.62, .23, 3.06], [4.4, .58, 1.5, .2, 3.1], [5.2, .6, 1.32, .17, 3.12], [5.55, .62, .95, .1, 3.13], [5.62, .62, .5, .01, 3.13]], i => i < 3 || i > 6 ? rot : weiss);
    W2([[-1.95, -4.42, .4, .01, 2.04], [-1.85, -4.4, .7, .07, 2.04], [0, -4.3, 1.05, .11, 2.04], [1.85, -4.4, .7, .07, 2.04], [1.95, -4.42, .4, .01, 2.04]], i => i === 1 || i === 2 ? weiss : rot);
    haut([[1.95, -4.1, 1.5, .1], [2.3, -4.3, 1.15, .1], [3.2, -4.62, .82, .08], [3.42, -4.72, .6, .05], [3.46, -4.74, .4, .01]].map(([h, m, t, d]) => fl(m, t, d, (z, q) => [q, h, z])), i => i === 1 ? gelb : rot);
    for (const s of [-1, 1]) {
      ms.rod(O(s * .62, 1.35, 1), O(s * 2.78, 3.05, .85), .045, weiss, 8); ms.rod(O(s * .62, 1.35, .9), O(s * 2.78, 3.05, .3), .035, weiss, 8); ms.box(.08, .07, .16, X + s * 5.6, Y + 3.1, Z + .8, s > 0 ? col('#ff3b30') : col('#2fd06a'));
      ms.rod(O(s * .4, 1.12, .35), O(s * 1.12, .33, .25), .055, weiss, 8);
    }
    ms.rod(O(0, 1.15, 3.2), O(0, .3, 3.32), .055, grau, 8);
    for (const [x, z, r] of [[-1.2, .25, .33], [1.2, .25, .33], [0, 3.34, .27]]) { ms.cyl(r, r, .19, X + x + .095, Y + r, Z + z, dunkel, 18, 0, 0, Math.PI / 2); ms.cyl(r * .5, r * .5, .22, X + x + .11, Y + r, Z + z, weiss, 12, 0, 0, Math.PI / 2); }
    Col.box(X, Z - .1, 1.25, 4.7, 0, Y + 3); const w = Col.box(X, Z + .57, 5.6, .8, 0, Y + 3.2); w.bot = Y + 1.2; // unter den Flügeln ist Platz
  }

  /* ---------- Rampen ---------- */
  function ramp(o) {
    World.addRamp(o); const n = 14, A = (u, v, y) => [o.x + u * o.s + v * o.c, y, o.z + u * o.c - v * o.s], w = o.w / 2, g0 = Math.min(o.y0, o.y1) - 3, c1 = o.wood ? col('#b98d5c') : col('#d9d6cd'), c2 = o.wood ? col('#a57a4b') : col('#d4302a'), sd = o.wood ? col('#8a6238') : col('#5a6068');
    for (let i = 0; i < n; i++) {
      const u0 = -o.l / 2 + o.l * i / n, u1 = -o.l / 2 + o.l * (i + 1) / n, h0 = o.hAt(u0), h1 = o.hAt(u1), stripe = o.wood ? (i % 2 ? c1 : c2) : c1;
      two.quad(A(u0, w, h0), A(u0, -w, h0), A(u1, -w, h1), A(u1, w, h1), stripe);
      if (!o.wood && i % 3 === 0 && i < n - 1) { // Pfeil: Schaft in diesem Stück, Spitze im nächsten, so liegt er überall auf und steht nie über
        const u2 = u1 + o.l / n * .9, h2 = lerp(h1, o.hAt(u1 + o.l / n), .9), P = (u, f, h) => A(u, f * w, h + .02);
        for (const s of [1, -1]) { two.quad(P(u0, s * .05, h0), P(u0, s * .5, h0), P(u1, s * .5, h1), P(u1, s * .05, h1), c2); two.quad(P(u1, s * .05, h1), P(u1, s * .5, h1), P(u2, s * .05, h2), P(u2, s * .05, h2), c2); }
      }
      for (const s of [1, -1]) two.quad(A(u0, s * w, g0), A(u1, s * w, g0), A(u1, s * w, h1), A(u0, s * w, h0), sd);
    }
    const e = o.hAt(o.l / 2 - .001); two.quad(A(o.l / 2, w, g0), A(o.l / 2, -w, g0), A(o.l / 2, -w, e), A(o.l / 2, w, e), sd);
  }
  function stunts() {
    const gy0 = 6, S = Math.PI; ramp({ x: -431, z: -10, yaw: 0, w: 8, l: 13, y0: gy0, y1: gy0 + 2.1, p: 1.3 }); ramp({ x: -409, z: 55, yaw: 0, w: 9, l: 20, y0: gy0, y1: gy0 + 4, p: 1.35 });
    ramp({ x: -420, z: 205, yaw: 0, w: 14, l: 42, y0: gy0, y1: gy0 + 10.5, p: 1.45 }); ramp({ x: -360, z: 138, yaw: 0, w: 11, l: 34, y0: gy0, y1: gy0 + 2.6, top: .34 }); ramp({ x: -342, z: 170, yaw: S / 2, w: 8, l: 12, y0: gy0, y1: gy0 + 2.4, p: 1.3 });
    const M = World.MTN; ramp({ x: M.x + 15, z: M.z + 4, yaw: 1.27, w: 9, l: 13, y0: 110.03, y1: 113, p: 1.3, wood: 1 });
    for (const r of World.HOLZ) ramp({ x: r.x, z: r.z, yaw: r.yaw, w: r.w, l: r.l, y0: r.y + .03, y1: r.y + r.h, p: 1.25, wood: 1 });
    // Seebrücke
    ramp({ x: -24, z: 716, yaw: 0, w: 7, l: 132, y0: Math.max(gy(-27.5, 650), gy(-24, 650), gy(-20.5, 650)) + .04, y1: 3.4, p: .35, wood: 1 }); for (let z = 668; z < 784; z += 9) for (const s of [-3.2, 3.2]) { ms.cyl(.2, .2, 8, -24 + s, -5, z, col('#6f4f30'), 6); ms.box(.12, 1, .12, -24 + s * 1.05, World.ramps[World.ramps.length - 1].hAt(z - 716), z, col('#efe9dc')); }
    for (const s of [-1, 1]) for (let z = 668; z < 775; z += 9) { const R = World.ramps[World.ramps.length - 1], a = [-24 + s * 3.36, R.hAt(z - 716) + .92, z], b = [-24 + s * 3.36, R.hAt(z - 707) + .92, z + 9]; ms.rod(a, b, .05, col('#efe9dc'), 4); Col.seg(a[0], a[2], b[0], b[2], .1, a[1] + .3); }
    // Hütchen-Slalom, Kistenstapel, Fässer
    for (let i = 0; i < 9; i++) Dyn.add('cone', -386 + (i % 2) * 3, gy0, 60 + i * 13, 0);
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4 - a; b++) Dyn.add('kiste', -346 + (b + a / 2) * 1.32, gy0 + .6 + a * 1.22, 215, (r() - .5) * .1);
    for (let a = 0; a < 5; a++) for (let b = 0; b < 5 - a; b++) Dyn.add('kiste', -423 + (b + a / 2) * 1.32, gy0 + .6 + a * 1.22, 300, (r() - .5) * .1);
    for (let i = 0; i < 10; i++) Dyn.add('fass', -334 + (i % 5) * .95, gy0, 130 + (i / 5 | 0) * .95, 0);
  }

  /* ---------- Rennstrecke ---------- */
  function gantry(R, i, lat, m = ms, sg = true) {
    const p = P(R, i, 0), yaw = Math.atan2(R.tx[i], R.tz[i]); if (KARTE.miami) Miami.tor(m, p, yaw, lat, GATE); else Japan.torii(m, p[0], p[1], p[2], yaw, 2 * lat, GATE, { r: .5, tief: 1.5 });
    if (sg) for (const s of [0, Math.PI]) Signs.put('ziel', 12.6, 1.66, p[0] + Math.sin(yaw + s) * .62, p[1] + GATE * .745, p[2] + Math.cos(yaw + s) * .62, yaw + s, null);
    return [P(R, i, lat), P(R, i, -lat)];
  }
  const GATE = 11.6; // Höhe der Start-und-Ziel-Tore
  function startLine(R, i, w, m) { for (let k = 0; k < Math.round(w); k++) for (let j = 0; j < 2; j++) { const u = -w / 2 + k * w / Math.round(w), s = w / Math.round(w), tx = R.tx[i], tz = R.tz[i], Q = (lat, f) => [R.x[i] + tz * lat + tx * f, R.y[i] + .085, R.z[i] - tx * lat + tz * f]; m.quad(Q(u + s, j - 1), Q(u, j - 1), Q(u, j), Q(u + s, j), (k + j) % 2 ? col('#f4f2ec') : col('#17181a')); } }
  function gridBoxes(R, i, m) { for (let k = 0; k < 6; k++) { const lat = k % 2 ? -2.9 : 2.9, s = -(5 + k * 7) / R.ds, a = i + Math.floor(s), f = s - Math.floor(s), Q = (u, v) => { const A = P(R, a, lat + u), B = P(R, a + 1, lat + u), t = f + v / R.ds; return [lerp(A[0], B[0], t), lerp(A[1], B[1], t) + .085, lerp(A[2], B[2], t)]; }, W = col('#f4f2ec'); m.quad(Q(1.25, 2.3), Q(-1.25, 2.3), Q(-1.25, 2.45), Q(1.25, 2.45), W); for (const q of [1.25, -1.13]) m.quad(Q(q, .9), Q(q - .12, .9), Q(q - .12, 2.3), Q(q, 2.3), W); } }
  /* Zuschauer, die auf ihren Plätzen hüpfen: [x, y, z, Blickrichtung] */
  function publikum(seats, mitte, R) {
    const sm = new Mesher(); sm.box(.46, .62, .3, 0, 0, 0, [1, 1, 1]); sm.add(new THREE.IcosahedronGeometry(.15, 1), Mesher.mat(0, .8, 0, 1, 1, 1), [.95, .72, .58]); const smat = new THREE.MeshLambertMaterial({ vertexColors: true });
    smat.onBeforeCompile = s => { s.uniforms.uT = Env.uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3][0]*7.3+instanceMatrix[3][2]*3.1;transformed.y+=max(0.,sin(uT*(3.+fract(ph)*4.)+ph))*.16;'); };
    const im = new THREE.InstancedMesh(sm.build(), smat, seats.length), d = new THREE.Object3D(), c = new THREE.Color(); im.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(...mitte), R); seats.forEach((s, i) => { d.position.set(...s); d.rotation.y = s[3] === undefined ? Math.PI : s[3]; d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(['#d3342c', '#ffd000', '#2f6fb0', '#f3f1ea', '#2f8f5b', '#e07a1f', '#8d4bb0', '#39424b'][r() * 8 | 0])); }); scene.add(im); if (KARTE.miami) Fern.dazu(im, mitte[0], mitte[2], 420);
  }
  function circuit(startI) {
    const R = World.road('track'), W = col('#f1efe8'), dark = col('#33383d'); const [a, b] = gantry(R, startI, 9.8); Col.box(a[0], a[2], .6, .6, 0, 30); Col.box(b[0], b[2], .6, .6, 0, 30); startLine(R, startI, 13.4, two); gridBoxes(R, startI, two);
    // Banden innen, Boxenmauer außen
    const ks = ['b1', 'b2', 'b3', 'b4', 'b5', 'b6']; let n = 0;
    const wall = (i0, i1, lat, step = 4) => { for (let i = i0; i < i1; i += step) { const p = P(R, i, lat), q = P(R, i + step, lat), l = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = Math.atan2(q[0] - p[0], q[2] - p[2]) + (lat > 0 ? -Math.PI / 2 : Math.PI / 2), mx = (p[0] + q[0]) / 2, mz = (p[2] + q[2]) / 2, y = Math.min(gy(p[0], p[2]), gy(q[0], q[2])); ms.box(l, 1.1, .34, mx, y - .1, mz, W, yaw); Signs.put(ks[n++ % 6], l * .96, .84, mx + Math.sin(yaw) * .16, y + .06, mz + Math.cos(yaw) * .16, yaw, null); Col.seg(p[0], p[2], q[0], q[2], .3, y + 1.3); } };
    const s0 = near(R, 236, 76), s1 = near(R, 470, 66); wall(s0 - 6, s1, 12.4); wall(s0 + 5, s1 - 4, -12.4);
    // Tribünen mit Zuschauern
    const seats = []; for (const cx of [285, 368]) { const L = 66, z0 = 97.5; for (let k = 0; k < 8; k++) { ms.box(L, .55 + k * .55, .95, cx, 7.9, z0 + k * .95, k % 2 ? col('#c9ccd0') : col('#b7bbc0')); for (let i = 0; i < 74; i++) if (r() < .8) seats.push([cx - L / 2 + .7 + i * .88, 8.45 + k * .55, z0 + k * .95]); } ms.box(L, 6.6, .4, cx, 7.9, z0 + 8, dark); ms.box(L + 2, .25, 11, cx, 16.4, z0 + 3.4, col('#d3342c'), 0, -.09); for (let i = 0; i < 6; i++) ms.box(.25, 8.6, .25, cx - L / 2 + 1 + i * (L - 2) / 5, 7.9, z0 + 7.6, dark); Col.box(cx, z0 + 3.8, L / 2, 4.4, 0, 18); }
    publikum(seats, [326, 11, 101], 82);
    // Reifenstapel an den Außenseiten der engen Kurven
    let last = -9; for (let i = 0; i < R.n; i++) if (Math.abs(R.k[i]) > .013 && i - last >= 1) { const p = P(R, i, -Math.sign(R.k[i]) * 14.5), q = World.roadAt(p[0], p[2]); if (q && q.e < 4) continue; Dyn.add('reifen', p[0], gy(p[0], p[2]), p[2], r() * 6); last = i; if (i % 2) { const u = P(R, i, -Math.sign(R.k[i]) * 15.6); Dyn.add('reifen', u[0], gy(u[0], u[2]), u[2], 0); } }
    for (let i = 0; i < R.n; i += 9) if (Math.abs(R.k[i]) > .011) { const s = -Math.sign(R.k[i]), p = P(R, i, s * 18.5), key = R.k[i] > 0 ? 'kurveL' : 'kurveR', yaw = Math.atan2(R.x[i] - p[0], R.z[i] - p[2]) + s * -.75; const h = gy(p[0], p[2]); Signs.put(key, 3, 1.17, p[0], h + .7, p[2], yaw); for (const q of [-1, 1]) ms.box(.1, 1.8, .1, p[0] + Math.cos(yaw) * q, h, p[2] - Math.sin(yaw) * q, dark); Col.circle(p[0], p[2], .8, h + 2); }
    // Boxengebäude und Fahrerlager
    ms.box(92, 5, 9, 305, 8, 149, col('#e9e6de')); ms.box(94, .5, 11, 305, 13, 148.4, col('#d3342c')); for (let i = 0; i < 11; i++) ms.box(6, 3.6, .2, 263 + i * 8.4, 8, 144.45, i % 2 ? col('#6c757d') : col('#4f5860')); Col.box(305, 149.5, 46, 5, 0, 14); Signs.put('b6', 20, 2.4, 305, 13.6, 144, Math.PI, null); ms.box(20, 2.6, .3, 305, 13.5, 144.4, dark);
    for (let i = 0; i < 5; i++) City.parked.push([232 + i * 5, 141, Math.PI, i % 4, ['#d3342c', '#f3f1ea', '#1f6fb5', '#ffb300', '#2b2f36'][i]]);
    for (const [x, z] of [[196, 104], [440, 104], [330, 10], [420, -250], [200, -60]]) { const h = gy(x, z); ms.cyl(.2, .35, 20, x, h, z, col('#9aa1a6'), 8); ms.box(4, 2, .5, x, h + 19, z, dark); Col.circle(x, z, .4, h + 20); glow.push([x, h + 20, z, 0], [x - 1.3, h + 20, z, 0], [x + 1.3, h + 20, z, 0]); }
  }

  /* ---------- Landmarken ---------- */
  /* Leuchtfeuer: drehende Linse mit gebündeltem Licht. Der sichtbare Strahl ist im Dunst gestreutes Licht: er wird breiter und
     schwächer, je weiter er kommt, ist heller, wenn er auf dich zeigt, beleuchtet den Boden und endet an Hügeln und Häusern */
  function leuchtfeuer(x, y, z) {
    const WEIT = 300, NEIG = -.06, S0 = .6, AUF = .026, D = [], SI = []; for (let d = .6; d < WEIT;) { const q = S0 + AUF * d; D.push(d); SI.push(q); d += q * .75; }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = D.length;
    g.setAttribute('weg', new THREE.InstancedBufferAttribute(new Float32Array(D), 1)); g.setAttribute('sig', new THREE.InstancedBufferAttribute(new Float32Array(SI), 1));
    const U = { ort: { value: new THREE.Vector3(x, y, z) }, ri: { value: new THREE.Vector3(1, 0, 0) }, ende: { value: WEIT }, kraft: { value: 0 } };
    const strahl = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `attribute float weg, sig; uniform vec3 ort, ri; uniform float ende, kraft; varying vec2 vP; varying float vA;
        void main() { vec3 p = ort + ri * weg; vec4 m = viewMatrix * vec4(p, 1.); float d = length(m.xyz), c = dot(ri, normalize(cameraPosition - p));
          float streu = min(.75 / pow(1.25 - c, 1.5), 1.05);
          vA = kraft * .13 * streu * pow(${S0} / sig, .62) * exp(-weg / 210.) * (1. - smoothstep(ende - sig * 2., ende + sig, weg)) * (1. - smoothstep(${(WEIT * .6).toFixed(1)}, ${WEIT.toFixed(1)}, weg)) * smoothstep(sig * .6, sig * 3.5, d);
          vP = position.xy * 2.5; m.xy += vP * sig; gl_Position = projectionMatrix * m; if (vA < .0004) gl_Position = vec4(2., 2., 2., 1.); }`,
      fragmentShader: `varying vec2 vP; varying float vA; float n(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() { float a = max(0., exp(-dot(vP, vP) * .5) - .044) * vA; gl_FragColor = vec4(vec3(1., .9, .68) * a + (n(gl_FragCoord.xy) - .5) / 400. * step(.002, a), 1.); }`
    })); strahl.frustumCulled = false; strahl.renderOrder = 5; scene.add(strahl);
    // die Lampe blendet kurz, wenn sie genau auf dich zeigt
    const c = canvasTex(128, 128, (q, w, h) => { const r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.12, '#ffeec4'); r.addColorStop(.4, '#5a4a28'); r.addColorStop(1, '#000'); q.fillStyle = r; q.fillRect(0, 0, w, h); });
    const blende = new THREE.Sprite(new THREE.SpriteMaterial({ map: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); blende.position.set(x, y, z); scene.add(blende);
    // Linse mit Spiegel, dreht sich sichtbar mit
    const l = new Mesher(); l.cyl(.75, .75, .3, .55, 0, 0, [2.2, 2, 1.4], 16, 0, 0, -Math.PI / 2); l.cyl(.3, .85, .8, -.35, 0, 0, col('#5a6066'), 16, 0, 0, -Math.PI / 2); const linse = l.mesh(Mat.plain); linse.matrixAutoUpdate = true; linse.position.set(x, y, z); scene.add(linse);
    const licht = new THREE.SpotLight('#ffe8b4', 1, WEIT, .085, 1, .9); licht.castShadow = false; licht.position.set(x, y, z); scene.add(licht, licht.target);
    // wie weit kommt das Licht? bis zum Boden oder zum ersten Haus im Weg
    const frei = r => { for (let d = 12; d < WEIT; d += 4) { const px = x + r.x * d, py = y + r.y * d, pz = z + r.z * d; if (World.terrainY(px, pz) > py) return d; for (const o of Col.grid.at(px, pz)) { if (o.g || o.top < py) continue; const u = px - o.x, v = pz - o.z; if (o.t === 0 ? u * u + v * v < o.r * o.r && o.r > 1 : o.t === 1 && Math.abs(u * o.c - v * o.s) < o.hx && Math.abs(u * o.s + v * o.c) < o.hz) return d; } } return WEIT; };
    Env.onSet.push(n => { const an = n > .3; strahl.visible = licht.visible = blende.visible = an; U.kraft.value = n > .8 ? 1 : .62; });
    const zu = new THREE.Vector3(); anim.push((t, dt) => {
      const a = t * .55, r = U.ri.value.set(Math.cos(a), NEIG, Math.sin(a)).normalize(); linse.rotation.y = -a; if (!strahl.visible) return;
      const e = frei(r); U.ende.value = damp(U.ende.value, e, e < U.ende.value ? 30 : 9, dt || .016); licht.target.position.set(x + r.x * 50, y + r.y * 50, z + r.z * 50); licht.distance = Math.min(WEIT, U.ende.value + 45); licht.intensity = 11 * U.kraft.value;
      const C = Props.auge; if (C) { const q = zu.subVectors(C, blende.position), w = q.length(), k = Math.pow(Math.max(0, q.dot(r) / w), 90) * U.kraft.value; blende.material.opacity = .25 * U.kraft.value + .75 * k; blende.scale.setScalar(3.5 + k * Math.min(26, w * .16)); }
    });
  }
  /* Spielfeld mit Streifenrasen, Linien und Toren */
  function bolzplatz() {
      const W = col('#f5f3ec'), y = World.area('field').h - .03, wm = new Mesher(), F = World.area('field'), q = (x, z, w, d, m = wm, c = [1, 1, 1], h = y + .05) => m.quad([F.x + x - w / 2, h, F.z + z + d / 2], [F.x + x + w / 2, h, F.z + z + d / 2], [F.x + x + w / 2, h, F.z + z - d / 2], [F.x + x - w / 2, h, F.z + z - d / 2], c); for (let i = 0; i < 10; i++) q(-45 + i * 10, 0, 10, 64, two, i % 2 ? col('#6cb04a') : col('#7cc055'), y + .02);
      for (const s of [-1, 1]) { q(0, s * 32, 100, .25); q(s * 50, 0, .25, 64); q(s * 42, 0, .2, 30); q(s * 46, 15, 8, .2); q(s * 46, -15, 8, .2); const gx = F.x + s * 50; for (const k of [-7, 7]) { ms.cyl(.13, .13, 5, gx, y, F.z + k, W, 8); ms.rod([gx, y + 5, F.z + k], [gx + s * 3, y, F.z + k], .06, W, 4); Col.circle(gx, F.z + k, .16, y + 5); } ms.rod([gx, y + 5, F.z - 7], [gx, y + 5, F.z + 7], .13, W, 8); for (let k = -7; k <= 7; k++) ms.rod([gx, y + 5, F.z + k], [gx + s * 3, y, F.z + k], .02, W, 3); for (let k = 1; k < 5; k++) ms.rod([gx + s * k * .6, y + 5 - k, F.z - 7], [gx + s * k * .6, y + 5 - k, F.z + 7], .02, W, 3); } q(0, 0, .2, 64); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU, R0 = 8.9, R1 = 9.1; wm.quad([F.x + Math.cos(a) * R0, y + .05, F.z + Math.sin(a) * R0], [F.x + Math.cos(b) * R0, y + .05, F.z + Math.sin(b) * R0], [F.x + Math.cos(b) * R1, y + .05, F.z + Math.sin(b) * R1], [F.x + Math.cos(a) * R1, y + .05, F.z + Math.sin(a) * R1], [1, 1, 1]); } scene.add(wm.mesh(Mat.white, false));
  }
  function landmarks() {
    const W = col('#f5f3ec'), red = col('#cf3a30'), M = World.MTN;
    { // Leuchtturm
      const a = -.86, d = World.coastR(a) - 24, x = Math.cos(a) * d, z = Math.sin(a) * d, y = gy(x, z) - .4; ms.cyl(5, 5.6, 1.6, x, y, z, col('#a79f93'), 16); for (let i = 0; i < 6; i++) ms.cyl(2.9 - i * .24, 3.14 - i * .24, 4, x, y + 1.6 + i * 4, z, i % 2 ? W : red, 18); ms.cyl(2.6, 2.2, .5, x, y + 25.6, z, col('#3c4349'), 16); ms.cyl(1.2, 1.2, 2.2, x, y + 26.1, z, [1.6, 1.45, 1], 12); ms.cyl(.1, 1.7, 1.5, x, y + 28.3, z, red, 14); Col.circle(x, z, 5.2, y + 28); ms.box(7, 3.4, 5, x + 7.4, y, z + 3, W); City.gable(two, x + 7.4, z + 3, 7, 5, y + 3.4, 2.4, 'x', col('#8b3a2a'), W); Col.box(x + 7.4, z + 3, 3.5, 2.5, 0, y + 6);
leuchtfeuer(x, y + 27.2, z); glow.push([x, y + 27.2, z, 0]);
    }
    // Windräder
    const bl = new Mesher(); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, c = Math.cos(a), s = Math.sin(a), Q = (u, v) => [c * u - s * v, s * u + c * v, 0]; bl.quad(Q(.4, -.35), Q(5, -1), Q(5, .5), Q(.4, .45), W); bl.quad(Q(5, -1), Q(17, -.15), Q(17, .15), Q(5, .5), W); } bl.cyl(.7, .7, 1.4, 0, 0, -.7, W, 10, 0, Math.PI / 2); const bg = bl.build();
    for (const [x, z] of [[165, -452], [232, -478], [318, -470], [120, -520]]) { const y = gy(x, z); ms.cyl(.55, 1.15, 34, x, y, z, W, 12); ms.box(1.5, 1.6, 3.8, x, y + 33.6, z + .6, W); Col.circle(x, z, 1.3, y + 34); const b = new THREE.Mesh(bg, Mat.two); b.position.set(x, y + 34.4, z + 3); b.castShadow = true; scene.add(b); const o = r() * 6; anim.push(t => b.rotation.z = t * .9 + o); }
    { // Riesenrad und Buden
      const x = -78, z = 546, y = 5, H = 17, R = 14, w = new Mesher(), c1 = col('#e8e6df'); for (const s of [-1.6, 1.6]) { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = (i + 1) / 24 * TAU; w.rod([Math.cos(a) * R, Math.sin(a) * R, s], [Math.cos(b) * R, Math.sin(b) * R, s], .14, red, 5); w.rod([Math.cos(a) * R * .55, Math.sin(a) * R * .55, s], [Math.cos(b) * R * .55, Math.sin(b) * R * .55, s], .08, c1, 4); } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; w.rod([0, 0, s], [Math.cos(a) * R, Math.sin(a) * R, s], .09, c1, 4); } } for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; w.rod([Math.cos(a) * R, Math.sin(a) * R, -1.7], [Math.cos(a) * R, Math.sin(a) * R, 1.7], .1, c1, 5); } w.cyl(.8, .8, 4.4, 0, 0, -2.2, col('#ffd000'), 12, 0, Math.PI / 2);
      const wheel = w.mesh(Mat.plain); wheel.matrixAutoUpdate = true; wheel.position.set(x, y + H, z); scene.add(wheel); for (const s of [-3, 3]) for (const q of [-7, 7]) ms.rod([x + q, y, z + s * 1.25], [x, y + H, z + s * .8], .3, c1, 6); Col.box(x, z, 8, 4.4, 0, y + 6);
      const g = new Mesher(); g.cyl(1.25, 1, 1, 0, -2.4, 0, [1, 1, 1], 10); g.cyl(.12, 1.35, .7, 0, -.5, 0, [1, 1, 1], 10); g.cyl(.05, .05, 2, 0, -2, .9, c1, 4); g.cyl(.05, .05, 2, 0, -2, -.9, c1, 4); const cab = new THREE.InstancedMesh(g.build(), new THREE.MeshLambertMaterial({ vertexColors: true }), 12); cab.frustumCulled = false; cab.castShadow = true; for (let i = 0; i < 12; i++) cab.setColorAt(i, new THREE.Color(['#ffd000', '#2f8fd0', '#e0483c', '#3fa06a'][i % 4])); scene.add(cab); const d = new THREE.Object3D(); anim.push((t, dt, far) => { const w = t * .22; wheel.rotation.z = w; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + w; d.position.set(x + Math.cos(a) * R, y + H + Math.sin(a) * R, z); d.updateMatrix(); cab.setMatrixAt(i, d.matrix); } cab.instanceMatrix.needsUpdate = true; }); for (let i = 0; i < 12; i++) glow.push([x + Math.cos(i / 12 * TAU) * R, y + H + Math.sin(i / 12 * TAU) * R, z, 0]);
      [[-44, 561, Math.PI, 0], [-34, 561, Math.PI, 1], [-24, 561, Math.PI, 2], [-44, 531, 0, 3], [-34, 531, 0, 4]].forEach(([a, b, q, i]) => City.bude(ms, two, a, y, b, q, i, 5.4));
      for (const a of [-50, -28, -17]) { for (const b of [533.5, 558.5]) { ms.cyl(.09, .13, 6.4, a, y, b, col('#4a3427'), 7); Col.circle(a, b, .14, y + 5); } Japan.kette(two, [a, y + 6.3, 533.5], [a, y + 6.3, 558.5], 13, 1, ['#e8301a', '#fff0cf'], .4); }
      Japan.karpfen(ms, [[-13, 531, y], [-13, 562, y], [-55.5, 531, y], [-55.5, 562, y]]);
    }
    // Heißluftballons
    [['#d8433b', '#fff4dc'], ['#ffd000', '#d8433b'], ['#2f8fd0', '#ffffff'], ['#3fa06a', '#ffe9a8'], ['#e07a1f', '#fff4dc']].forEach(([a, b], i) => {
      const m = new Mesher(), pr = [[.6, 0], [1.6, 1.6], [4.6, 5.4], [6.2, 9.4], [5.7, 12.8], [3.5, 15.2], [0, 16.2]], n = 16; for (let j = 0; j < 6; j++) for (let k = 0; k < n; k++) { const p = k / n * TAU, q = (k + 1) / n * TAU, [r0, y0] = pr[j], [r1, y1] = pr[j + 1]; m.quad([Math.cos(q) * r0, y0, Math.sin(q) * r0], [Math.cos(p) * r0, y0, Math.sin(p) * r0], [Math.cos(p) * r1, y1, Math.sin(p) * r1], [Math.cos(q) * r1, y1, Math.sin(q) * r1], col(k % 4 < 2 ? a : b)); } m.box(1.7, 1.3, 1.7, 0, -4, 0, col('#8a5a35')); for (const [u, v] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) m.rod([u, -2.8, v], [u * .9, .2, v * .9], .05, col('#5b4630'), 4);
      const o = m.mesh(Mat.two); o.matrixAutoUpdate = true; o.scale.setScalar(1.7); scene.add(o); const x = [430, -60, 640, -480, 180][i], z = [560, 60, -40, 480, -240][i], y = 78 + i * 13; anim.push(t => { o.position.set(x + Math.sin(t * .05 + i) * 26, y + Math.sin(t * .23 + i * 2) * 5, z + Math.cos(t * .04 + i) * 26); });
    });
    // Segelboote
    const bt = new Mesher(); bt.add(new THREE.CylinderGeometry(1.2, .6, 1.3, 10), Mesher.mat(0, 0, 0, 1, 1, 3.4, 0, 0, 0, .3), W); bt.box(1.5, .1, 6, 0, .9, 0, col('#b9854f')); bt.cyl(.07, .09, 9, 0, .9, .4, col('#d9d3c4'), 6); bt.tri([0, 1.9, .2], [0, 1.9, -3.6], [0, 9.4, .3], W); bt.tri([0, 1.9, .7], [0, 9, .5], [0, 1.9, 3.6], col('#e0483c')); const bgm = bt.build(); for (let i = 0; i < 9; i++) { const a = i < 2 ? .62 : i * .72 + 1.2, d = i < 2 ? 700 + i * 90 : World.coastR(a) + 70 + r() * 90, o = new THREE.Mesh(bgm, Mat.two), yw = r() * 6; o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); scene.add(o); anim.push(t => o.rotation.set(Math.sin(t * .8 + i) * .04, yw + Math.sin(t * .1 + i) * .3, Math.sin(t * .6 + i * 2) * .07)); }
    // Buchstaben am Berg
    { const dir = Math.atan2(40 - M.x, 330 - M.z); 'KAZEJIMA'.split('').forEach((c, i) => { const off = (i - 3.5) * 12.4, x = M.x + Math.sin(dir) * 98 + Math.cos(dir) * off, z = M.z + Math.cos(dir) * 98 - Math.sin(dir) * off, y = Math.min(gy(x, z), gy(x + Math.sin(dir) * 3, z + Math.cos(dir) * 3)) - .6; Signs.put('hw' + c, 11.4, 14.4, x, y + 1.6, z, dir, 'same'); for (const s of [-3.4, 3.4]) ms.rod([x + Math.cos(dir) * s, y, z - Math.sin(dir) * s], [x + Math.cos(dir) * s, y + 9, z - Math.sin(dir) * s], .16, col('#8f969b'), 5); }); }
    { // Flugplatz: Hallen, Turm, Flugzeug
      for (const z of [70, 104]) { const g = new THREE.CylinderGeometry(9, 9, 24, 18, 1, false, 0, Math.PI); ms.add(g, Mesher.mat(-306, 5.9, z, 1, 1, 1, 0, 0, Math.PI / 2), col('#aab3b8')); ms.box(.3, 7, 11, -318.1, 6, z, col('#3f474e')); Col.box(-306, z, 12, 9, 0, 15); } ms.cyl(1.6, 2.2, 15, -312, 5.8, 138, W, 10); ms.cyl(4, 3, 3.2, -312, 20.8, 138, col('#35505f'), 10); ms.cyl(4.3, 4.3, .5, -312, 24, 138, red, 10); Col.circle(-312, 138, 2.4, 24);
      flugzeug(-330, 6, 205);
      const wm = new Mesher(), q = (x, z, w, d) => wm.quad([x - w / 2, 6.03, z + d / 2], [x + w / 2, 6.03, z + d / 2], [x + w / 2, 6.03, z - d / 2], [x - w / 2, 6.03, z - d / 2], [1, 1, 1]); for (let z = -110; z < 350; z += 22) q(-420, z, .7, 12); for (const z of [-128, 348]) for (let i = 0; i < 10; i++) q(-435 + i * 3.3, z, 1.4, 14); for (const s of [-1, 1]) q(-420 + s * 18.6, 110, .5, 480); scene.add(wm.mesh(Mat.white, false));
    }
    bolzplatz();
    { // Torii-Tore: Küstenstraße, Bergpass, Tor-Allee am Südstrand, eins draußen im Wasser, der Windtempel auf dem Gipfel (gipfel.js)
      const R = World.road('ring'), B = World.road('berg'), S = World.road('south'); tor(R, R.b0 - 40, 8.6, 10.4, '全開'); tor(R, R.b1 + 26, 8.6, 10.4, '全開'); tor(B, 8, 6.6, 8, '峠'); tor(B, B.n - 9, 6.4, 8, '峠');
      const s0 = near(S, 78, 560), s1 = near(S, 81.4, 606), n = 12; for (let i = 0; i < n; i++) tor(S, lerp(s0, s1, i / (n - 1)), 6.9, 7.8, i === 0 || i === n - 1 ? '島' : null, i % 2 === 0);
      const a = 1.735, d = World.coastR(a) + 24, x = Math.cos(a) * d, z = Math.sin(a) * d, yaw = Math.atan2(-x, -z); Japan.strahler(.5, q => Japan.torii(q, x, .4, z, yaw, 15, 15.5, { tief: 7, schild: (W, H, a, b, c, q) => Signs.put('tor島', W, H, a, b, c, q, null) })); for (const k of [-1, 1]) for (const v of [-3.4, 3.4]) { const c = Math.cos(yaw), s = Math.sin(yaw), q = [x + c * k * 7.5 + s * v, z - s * k * 7.5 + c * v]; ms.rod([q[0], -6, q[1]], [q[0], 5.4, q[1]], .34, col('#d9381c'), 10); ms.rod([q[0], 3.6, q[1]], [x + c * k * 7.4, 3.6, z - s * k * 7.4], .2, col('#d9381c'), 6); ms.cyl(.1, .5, .6, q[0], 5.3, q[1], col('#1d1b1e'), 10); } Japan.lichter.push([x, 5, z, 0, [1, .4, .2]]);
      Gipfel.build(scene, ms, two, tree, anim); Japan.karpfen(ms, [[M.x - 17, M.z + 12, gy(M.x - 17, M.z + 12)], [214, 122, 8], [388, 122, 8]]);
    }
    { // Bauernhof
      const x = -78, z = 66, y = gy(x, z) - .3, hz = col('#4a3427'), wt = col('#f7eedb'), st = col('#8d7550'), haus = (a, b, c, w, d, h, H) => { ms.box(w, h, d, a, b, c, wt); const n = Math.round(w / 3); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) ms.box(.26, h - .35, .26, a - w / 2 + i * w / n, b, c + s * d / 2, hz); for (const s of [-1, 1]) { ms.box(w + .2, .28, .2, a, b + h * .55, c + s * d / 2, hz); ms.box(.2, .28, d + .2, a + s * w / 2, b + h * .55, c, hz); } Japan.giebel(two, a, c, w, d, b + h, H, 'x', st, mulCol(wt, .9), 1.7, 1); Col.box(a, c, w / 2, d / 2, 0, b + h + H); };
      haus(x, y, z, 18, 11, 4.6, 8.4); for (const s of [-4.4, 0, 4.4]) { ms.box(3.2, 3, .12, x + s, y + .5, z + 5.6, hz); Japan.gl.k = .9; for (const q of [-.75, .75]) Japan.gl.box(1.35, 2.6, .1, x + s + q, y + .7, z + 5.68, col('#ffe3b0')); Japan.gl.k = 0; } Japan.lichter.push([x, y + 2.5, z + 7.2, 2.3, [1, .75, .42], 9]);
      const hx = x - 20, hz2 = z + 14, hy = gy(hx, hz2) - .3; haus(hx, hy, hz2, 11, 8, 3.6, 5.6); ms.box(3, 2.5, .12, hx, hy + .4, hz2 + 4.1, hz); for (const [a, b] of [[x + 12, z + 9], [x + 12, z - 1]]) Japan.steinlaterne(ms, a, gy(a, b), b, 1.3); tree('kirsche', x + 15, z + 4, 1.35);
      for (let i = 0; i < 12; i++) { const a = x - 40 + (i % 4) * 9 + r() * 3, b = z + 42 + (i / 4 | 0) * 9 + r() * 3; Dyn.add('ballen', a, gy(a, b), b, r() * 3); } for (let i = 0; i < 16; i++) { const a = x - 46 + i * 2.7, b = z + 34; Dyn.add('zaun', a, gy(a, b), b, 0); }
    }
  }

  /* ---------- Straßenrand ---------- */
  function roadside() {
    for (const [nm, st] of [['ring', 8], ['north', 8], ['berg', 7], ['hafen', 8], ['west', 8]]) { const R = World.road(nm); for (let i = 4; i < R.n - 3; i += st) for (const s of [1, -1]) { if (nm === 'ring' && i > R.b0 - 8 && i < R.b1 + 8) continue; const p = P(R, i, s * (R.w / 2 + .8)), q = World.roadAt(p[0], p[2]); if (q && q.r !== R && q.e < 1.5 || World.amTrichter(p[0], p[2], .5)) continue; if (World.AREAS.some(a => a.surf && World.areaDist(a, p[0], p[2]) < 1)) continue; Dyn.add('pfosten', p[0], gy(p[0], p[2]), p[2], Math.atan2(R.tx[i], R.tz[i])); } }
    const B = World.road('berg'), R = World.road('ring'), N = World.road('north'), S = World.road('south'), We = World.road('west'), Ha = World.road('hafen'), Bo = World.road('boxen'), St = World.road('strand');
    for (let i = 90; i < B.n - 14; i++) if (i % 46 === 0) rail(B, i, Math.min(B.n - 14, i + 37), B.w / 2 + 1.1); for (let i = 0; i < R.n; i++) if (R.y[i] > 17 && i % 40 === 0) rail(R, i, i + 40, R.w / 2 + 1.5);
    // Ortsschilder, Wegweiser, Tempolimits
    const nn = near(N, 0, 172); roadSign(N, nn, -1, 'ort', 2.6, 1.73, 1, 'ortAus'); roadSign(S, near(S, 78, 524), -1, 'ort', 2.6, 1.73, 1, 'ortAus'); roadSign(We, near(We, -176, 350), -1, 'ort', 2.6, 1.73, 1, 'ortAus'); roadSign(Ha, near(Ha, 252, 350), -1, 'ort', 2.6, 1.73, 1, 'ortAus');
    const jN = near(N, 17, 66); roadSign(N, jN - 7, 1, 'rennR', 3.2, .84, 1.7, 'grau'); roadSign(N, jN + 7, -1, 'rennL', 3.2, .84, 1.7, 'grau'); const jB = near(N, 0, -180); roadSign(N, jB - 7, 1, 'bergL', 3.2, .84, 1.7, 'grau'); roadSign(N, jB + 7, -1, 'bergR', 3.2, .84, 1.7, 'grau'); roadSign(N, N.n - 9, 1, 'kuesteR', 3.2, .84, 1.7, 'grau');
    const r1 = near(R, 82, 620), r2 = near(R, -642, 45), r3 = near(R, 28, -600), r4 = near(R, 437, 450); for (const [i, k, rt] of [[r1, 'stadt', 1], [r2, 'flug', 1], [r3, 'stadt', 1], [r4, 'stadt', 1]]) { roadSign(R, i - 9, 1, k + 'R', 3.2, .84, 1.7, 'grau'); roadSign(R, i + 9, -1, k + 'L', 3.2, .84, 1.7, 'grau'); }
    roadSign(R, r2 - 17, 1, 'miamiL', 3.2, .84, 1.7, 'grau'); roadSign(R, r2 + 17, -1, 'miamiR', 3.2, .84, 1.7, 'grau');
    roadSign(We, 6, 1, 'flugR', 3.2, .84, 1.7, 'grau'); roadSign(S, 6, 1, 'rummelR', 3.2, .84, 1.7, 'grau');
    roadSign(B, 26, 1, 'toge', 1.5, 1.5, 1.6, 'grau', 1.6); addBlitzer(N, near(N, 30, 10), -1, 80, 'Nordstraße'); addBlitzer(R, near(R, -560, 300), 1, 100, 'Küstenring West'); addBlitzer(R, near(R, 560, -320), 1, 100, 'Küstenring Ost'); addBlitzer(We, near(We, -230, 346), -1, 80, 'Weststraße');
    // Blitzer in der Stadt: eigene kleine "Straße" als Bezug
    const c = pathFrom(Array.from({ length: 60 }, (_, i) => [-60 + i * 3, 422]), false, 177); c.w = 16; c.y.fill(7); addBlitzer(c, 38, 1, 50, 'Marktstraße');
    // Büsche am Weg
    const land = World.roads.filter(q => q.name !== 'meer'); for (let i = 0; i < 260; i++) { const Q = land[r() * land.length | 0], k = r() * Q.n | 0, p = P(Q, k, (r() < .5 ? 1 : -1) * (Q.w / 2 + 6 + r() * 14)); if (World.roadDist(p[0], p[2]) > 4 && World.terrainY(p[0], p[2]) > 4) tree('busch', p[0], p[2], .8 + r()); }
  }

  /* ---------- Absperrungen, die nur im Rennen stehen ---------- */
  function raceOnly(tracks) {
    for (const t of tracks) {
      const g = new THREE.Group(), m = new Mesher(), R = t.path; g.visible = false; t.group = g; scene.add(g); if (t.id === 'track' || t.drift) continue;
      const [a, b] = gantry(R, t.start, t.w / 2 + 1.6, m, false); for (const q of [a, b]) Col.seg(q[0], q[2], q[0], q[2] + .1, .75, q[1] + 6, t.id); startLine(R, t.start, t.w - .4, m); gridBoxes(R, t.start, m);
      const yaw = Math.atan2(R.tx[t.start], R.tz[t.start]), sg = new Mesher(), sign = (key, x, y, z, yw, w, h) => { const u = Signs.draw(key), rx = Math.cos(yw) * w / 2, rz = -Math.sin(yw) * w / 2; sg.quad([x - rx, y, z - rz], [x + rx, y, z + rz], [x + rx, y + h, z + rz], [x - rx, y + h, z - rz], [1, 1, 1], u); };
      for (const s of [0, Math.PI]) sign('ziel', R.x[t.start] + Math.sin(yaw + s) * .65, R.y[t.start] + GATE * .745, R.z[t.start] + Math.cos(yaw + s) * .65, yaw + s, 12.6, 1.66);
      const red = col('#d4302a'), wht = col('#f4f2ec');
      if (t.nodes) t.nodes.forEach(([x, z], i) => { // offene Querstraßen sperren
        const n = t.nodes.length, p = t.nodes[(i + n - 1) % n], q = t.nodes[(i + 1) % n], din = [Math.sign(x - p[0]), Math.sign(z - p[1])], dout = [Math.sign(q[0] - x), Math.sign(q[1] - z)];
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if ((dx === -din[0] && dz === -din[1]) || (dx === dout[0] && dz === dout[1])) continue; const cx = x + dx * 11, cz = z + dz * 11, yw = Math.atan2(-dx, -dz);
          for (let k = -4; k <= 4; k++) m.box(dx ? .5 : 1.86, .95, dx ? 1.86 : .5, cx + (dx ? 0 : k * 1.95), STADT.Y, cz + (dx ? k * 1.95 : 0), k % 2 ? red : wht); Col.seg(cx - (dx ? 0 : 9), cz - (dx ? 9 : 0), cx + (dx ? 0 : 9), cz + (dx ? 9 : 0), .3, STADT.Y + 1.3, t.id);
          if (dx === din[0] && dz === din[1]) { const left = din[0] * dout[1] - din[1] * dout[0] < 0; for (const k of [-4.5, 0, 4.5]) sign(left ? 'kurveL' : 'kurveR', cx + (dx ? -.3 * dx : k), STADT.Y + 1.05, cz + (dx ? k : -.3 * dz), yw, 4, 1.56); }
        }
      });
      g.add(m.mesh(Mat.two), sg.mesh(Signs.material, false, false));
    }
  }

  /* ---------- Sterne zum Einsammeln ---------- */
  function starPlaces() {
    const S = (x, z, dy = 1.3) => stars.push({ x, z, y: gy(x, z) + dy, got: false }), M = World.MTN; const R = World.road('ring'), Tq = World.road('track');
    S(M.x + 34, M.z + 10, 0); stars[0].y = 115; S(M.x - 6, M.z - 8); S(-431, 12, 0); stars[2].y = 11; S(-409, 85, 0); stars[3].y = 14; S(-420, 243, 0); stars[4].y = 21.4; S(-24, 776); S(-150 - 14, 655, 0); stars[6].y += 4.6; S(-32, -14, 4.8); S(-80, -438, 4.8); S(615, -238, 4.6); S(319, -434, 2.3); S(-557, -263, 4.6); S(101, 155, 4.4);
    const L = (() => { const a = -.86, d = World.coastR(a) - 24; return [Math.cos(a) * d, Math.sin(a) * d]; })(); S(L[0] - 9, L[1] + 4); S(-235, 268); S(City.BX(2) + 2, City.BZ(2) - 2); S(City.BX(0) + 14, City.BZ(2) + 2); S(City.BX(3) - 4, City.BZ(0) + 6); S(City.BX(1), City.BZ(1) - 26.5 + 4); S(-8, 546); S(-78, 82); S(300, 122); S(345, -262); S(440, -230); S(R.x[(R.b0 + R.b1) >> 1], R.z[(R.b0 + R.b1) >> 1]); S(-306, 122); S(330, 262, 1.2); S(190, -500); S(-560, 420); S(560, 60);
    sterne();
  }
  function sterne() { // die Sterne aus der Liste zeichnen
    const g = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? .42 : .95; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; })(), { depth: .22, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 }); g.translate(0, 0, -.11);
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#ffc400', metalness: .5, roughness: .25, emissive: '#ff9d00', emissiveIntensity: .45 }), stars.length); im.frustumCulled = false; im.castShadow = true; scene.add(im); api.starMesh = im; const d = new THREE.Object3D();
    anim.push(t => { for (let i = 0; i < stars.length; i++) { const s = stars[i]; d.position.set(s.x, s.y + Math.sin(t * 2 + i) * .18, s.z); d.rotation.y = t * 1.8 + i; d.scale.setScalar(s.got ? .0001 : 1.05); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; });
  }

  const intern = { get ms() { return ms; }, get two() { return two; }, get scene() { return scene; }, r, T, glow, anim, tor, tree, rail, ramp, roadSign, addBlitzer, stelle, frei, allee, gy, flugzeug, split, leuchtfeuer, publikum, bolzplatz, startLine, gridBoxes };
  function begin(sc) { scene = sc; ms = new Mesher(); two = new Mesher(); Japan.init(scene); dynTypes(); signTexts(); City.drawSigns(); Japan.schilder(); Japan.dynTypes(); }
  function finish(tracks) { raceOnly(tracks); buildTrees(); Japan.teppich(T.kirsche.filter(t => World.roadDist(t[0], t[2]) < 24)); Dyn.build(scene, Mat.plain); glowBuild(); Signs.finish(scene); Neon.finish(scene); split(ms, Mat.plain); split(two, Mat.two); split(Japan.gl, Japan.material, 3000); }
  /* große Sammelgeometrie in Kacheln teilen, damit nur Sichtbares gezeichnet wird */
  function split(m, mat, weit = 1500, cast = true) {
    const C = KARTE.miami ? 312 : 260, B = {}; for (let t = 0; t < m.ix.length; t += 3) { const a = m.ix[t] * 3, k = Math.floor((m.p[a] + HA) / C) + '|' + Math.floor((m.p[a + 2] + HA) / C); (B[k] ||= []).push(m.ix[t], m.ix[t + 1], m.ix[t + 2]); }
    for (const k in B) { const o = new Mesher(), map = new Map(); for (const v of B[k]) { let q = map.get(v); if (q === undefined) { q = o.p.length / 3; map.set(v, q); for (let j = 0; j < 3; j++) { o.p.push(m.p[v * 3 + j]); o.n.push(m.n[v * 3 + j]); o.c.push(m.c[v * 3 + j]); } o.u.push(m.u[v * 2], m.u[v * 2 + 1]); } o.ix.push(q); } const e = o.mesh(mat, cast); scene.add(e); if (KARTE.miami) { const s = e.geometry.boundingSphere; Fern.dazu(e, s.center.x, s.center.z, weit + s.radius); } }
  }
  let t = 0; function update(dt, p) { t += dt; if (p && Fern.liste.length) Fern.update(p); for (const f of anim) f(t, dt); }
  const api = { intern, sterne, begin, finish, tree, forest, alleen, bridge, stunts, circuit, landmarks, roadside, starPlaces, update, blitzer, stars, ball, near, P, starMesh: null, auge: null };
  return api;
})();
