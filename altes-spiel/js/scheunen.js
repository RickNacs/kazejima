'use strict';
/* Versteckte Autos: alte Scheunen (Insel) und Garagen (Costa Brisa) abseits der Straßen. Im Kreis anhalten, E drücken,
   das Tor geht auf und der Klassiker gehört dir. Die ebenen Plätze stehen in World.HOEFE.
   Im Hof zeigt +z vom Gebäude weg zur nächsten Straße, u läuft quer dazu */
const Scheunen = (() => {
  const MI = KARTE.miami, liste = World.HOEFE.map(h => ({ id: h.auto, x: h.x, z: h.z, y: 0, yaw: 0, weg: null, auf: 0, ziel: 0, t: -1, tipp: false, name: MI ? 'Alte Garage' : 'Alte Scheune' }));
  const B = 3.7, T0 = -10, T1 = -1.4, HW = 3.35, HF = 2.3, TB = 2.25, TH = 2.85; // halbe Breite, hinten, vorn, Wandhöhe, Giebel, halbe Torbreite, Torhöhe
  const hof = (h, u, v) => { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [h.x + s * v + c * u, h.z + c * v - s * u]; };
  let S = null, haken = null, bereit = false;

  /* Hier wachsen keine Bäume und kein Gras: Hof und Fahrspur */
  function nah(x, z, hofR, wegR) {
    for (const h of liste) {
      if (Math.hypot(x - h.x, z - h.z) < hofR) return true; if (!h.weg) continue;
      const [a, b, c, d] = h.weg, ex = c - a, ez = d - b, t = clamp(((x - a) * ex + (z - b) * ez) / (ex * ex + ez * ez), 0, 1); if (Math.hypot(x - a - ex * t, z - b - ez * t) < wegR) return true;
    }
    return false;
  }

  /* Fläche genau auf den Boden legen */
  function legen(g, x, z, d) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, World.terrainY(x + p.getX(i), z + p.getZ(i)) + d); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
  function boden(scene, h) { // plattgefahrene Erde mit weichem Rand und zwei Reifenspuren bis zur Straße
    const bild = (w, H, f) => { const t = canvasTex(w, H, (g, W, Hh) => { const d = g.createImageData(W, Hh), a = d.data; for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, k = .82 + .3 * (NOISE[(x * 131 + y * 977) & 65535] * .5 + .5); a[i] = 134 * k; a[i + 1] = 104 * k; a[i + 2] = 70 * k; a[i + 3] = 255 * clamp(f(x / (W - 1), y / (Hh - 1)), 0, 1); } g.putImageData(d, 0, 0); }); return new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
    boden.a ||= bild(256, 256, (u, v) => { const r = Math.hypot(u - .5, v - .5) * 2, w = Math.atan2(v - .5, u - .5); return (1 - smooth(.66, .97, r + .07 * Math.sin(w * 5) + .05 * Math.sin(w * 11 + 1))) * .92; });
    boden.b ||= bild(128, 16, u => .85 * (Math.exp(-(((u - .27) / .1) ** 2)) + Math.exp(-(((u - .73) / .1) ** 2))));
    // Erdfläche; unter dem Holzboden der Scheune liegt sie tiefer
    const p = new THREE.Mesh(legen(new THREE.PlaneGeometry(21, 21, 42, 42).rotateX(-Math.PI / 2), h.x, h.z, .05), boden.a); { const q = p.geometry.attributes.position, si = Math.sin(h.yaw), co = Math.cos(h.yaw); for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), u = x * co - z * si, v = x * si + z * co; if (Math.abs(u) < B - .05 && v < T1 - .1 && v > T0) q.setY(i, q.getY(i) - .4); } } p.position.set(h.x, 0, h.z); p.renderOrder = 1; p.receiveShadow = true; scene.add(p); Fern.dazu(p, h.x, h.z, 700);
    const [a, b, c, d] = h.weg, L = Math.hypot(c - a, d - b), n = Math.ceil(L / .8), nx = (d - b) / L, nz = -(c - a) / L, m = new Mesher(), W = 1.5, P = (i, k) => { const t = i / n, q = Math.sin(t * Math.PI) * 2.2 * Math.sin(t * 5), x = lerp(a, c, t) + nx * (k + q), z = lerp(b, d, t) + nz * (k + q); return [x, World.terrainY(x, z) + .055, z]; };
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const u0 = k / 4, u1 = (k + 1) / 4, A = P(i, lerp(-W, W, u0)), Bq = P(i, lerp(-W, W, u1)), C = P(i + 1, lerp(-W, W, u1)), D = P(i + 1, lerp(-W, W, u0)); m.quad(A, D, C, Bq, [1, 1, 1]); const q = m.u.length - 8; [u0, 0, u0, 1, u1, 1, u1, 0].forEach((v, j) => m.u[q + j] = v); }
    const w = new THREE.Mesh(m.build(), boden.b); w.renderOrder = 1; w.receiveShadow = true; scene.add(w); Fern.dazu(w, (a + c) / 2, (b + d) / 2, 600);
  }

  function gebaeude(scene, h, nr) {
    const r = rng(77 + nr * 13 + (MI ? 5 : 0)), m = new Mesher(), dk = col(MI ? '#5b4a3c' : '#3a2a20'), holz = MI ? ['#7fb3aa', '#8cbcb0', '#74a59c', '#a9764f', '#86b5ab'].map(col) : ['#7a4a34', '#6d4230', '#85533a', '#5f3a2a', '#754a38'].map(col), dach = (MI ? ['#a8603f', '#9b5638', '#b56c48', '#8d8f8c'] : ['#5d6468', '#545b60', '#6a7074', '#8a5a3c']).map(col), F = () => mulCol(holz[r() * holz.length | 0], .88 + r() * .24);
    const bw = MI ? .24 : .33, giebel = x => HW + HF * (1 - Math.abs(x) / B);
    // Wände aus einzelnen Brettern (in Costa Brisa schmales, verrostetes Wellblech)
    for (const s of [-1, 1]) for (let z = T0; z < T1 - .01; z += bw) m.box(MI && Math.round(z / bw) % 2 ? .1 : .14, HW + .1, bw - .015, s * B, 0, z + bw / 2, F());
    for (let x = -B; x < B - .01; x += bw) { const c = x + bw / 2, H = giebel(c) - .12; m.box(bw - .015, H, .14, c, 0, T0, F()); const u = Math.abs(c) < TB ? TH + .12 : 0; m.box(bw - .015, H - u, .14, c, u, T1, F()); }
    // Gerüst, Torrahmen, Dach
    for (const x of [-B, B]) for (const z of [T0, T1]) m.box(.26, HW + .1, .26, x, 0, z, dk); for (const s of [-1, 1]) { m.box(.2, TH + .1, .24, s * (TB + .1), 0, T1 + .03, dk); m.box(.12, .16, T1 - T0, s * (B - .12), HW - .2, (T0 + T1) / 2, dk); } m.box(TB * 2 + .4, .22, .26, 0, TH + .05, T1 + .03, dk);
    const LZ = T1 - T0 + 1.3, zM = (T0 + T1) / 2 + .1, ab = Math.atan2(HF, B), lang = Math.hypot(B, HF) + .55; for (const s of [-1, 1]) for (let k = 0, n = Math.round(LZ / (MI ? .4 : .55)); k < n; k++) { const z = zM - LZ / 2 + (k + .5) * LZ / n, c = Math.cos(ab) * lang / 2, q = Math.sin(ab) * lang / 2; m.box(lang, k % 2 ? .07 : .1, LZ / n - .01, s * (c - .02), HW + HF + .06 - q, z, mulCol(dach[r() < .72 ? r() * 3 | 0 : 3], .9 + r() * .2), 0, 0, -s * ab); }
    m.box(.34, .1, LZ + .1, 0, HW + HF + .04, zM, dk); for (let z = T0 + 1.6; z < T1 - 1; z += 2.4) m.box(B * 2 - .2, .16, .16, 0, HW - .1, z, dk);
    m.box(B * 2 - .1, .05, T1 - T0 - .1, 0, 0, (T0 + T1) / 2, col('#5a4a3a')); for (let x = -B + .4; x < B; x += .62) m.box(.02, .012, T1 - T0 - .2, x, .05, (T0 + T1) / 2, col('#2f261e'));
    // Gerümpel: Reifen, Fässer, Kisten, auf der Insel Strohballen
    const reifen = (x, y, z, rx = 0, ry = 0) => { m.cyl(.34, .34, .2, x, y, z, col('#1b1c1e'), 14, ry, rx); m.cyl(.19, .19, .21, x, y - .004, z, col('#8c8a84'), 12, ry, rx); }; for (let k = 0; k < 4; k++) reifen(-B - .75 + r() * .1, k * .2, T1 - 1.1 + r() * .1); reifen(B + .42, .35, T1 - .8, Math.PI / 2, Math.PI / 2 - .25);
    const fass = (x, z, c, y = 0) => { m.cyl(.3, .3, .86, x, y, z, c, 14); for (const q of [.27, .56]) m.cyl(.315, .315, .04, x, y + q, z, mulCol(c, .7), 14); m.cyl(.27, .27, .02, x, y + .85, z, mulCol(c, .6), 14); }; fass(B + .75, T1 - 2.4, col('#2f6a9a')); fass(B + 1.15, T1 - 3.1, col('#a8482a')); fass(-B + .6, T0 + .7, col('#a8482a'));
    if (MI) { for (const [x, y, z, w] of [[-B - 1, 0, T1 - 3, .8], [-B - .9, .8, T1 - 3.05, .6], [-B - 1.1, 0, T1 - 4.1, .7]]) { m.box(w, w, w, x, y, z, col('#a98456'), r() * .4); m.box(w + .03, .07, w + .03, x, y + w * .5, z, col('#7d5f3b'), 0); } } else for (const [x, y, z] of [[-B - 1.1, 0, T1 - 3.2], [-B - 1.1, 0, T1 - 4.7], [-B - 1.05, .78, T1 - 3.9]]) { m.box(1, .78, 1.4, x, y, z, col('#d9b65a'), r() * .16); for (const q of [-.35, .35]) m.box(1.02, .8, .04, x, y - .01, z + q, col('#8a6a30')); }
    m.box(1.7, .07, .6, B - .5, .95, T0 + 1.6, col('#6d5138'), Math.PI / 2); for (const q of [.9, 2.3]) m.box(.5, .95, .07, B - .5, 0, T0 + q, dk); m.box(.3, .22, .2, B - .5, 1.02, T0 + 1.3, col('#c22d1e')); // Werkbank
    // Lampe über dem Tor
    m.box(.06, .06, .5, 0, TH + .62, T1 + .3, dk); m.cyl(.06, .2, .16, 0, TH + .44, T1 + .52, col('#2b2f33'), 12);
    const g = new THREE.Group(); g.position.set(h.x, h.y, h.z); g.rotation.y = h.yaw; const mesh = new THREE.Mesh(m.build(), Mat.two); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); scene.add(g); h.g = g; Fern.dazu(g, h.x, h.z, 900);
    { const [x, z] = hof(h, 0, T1 + .52); Japan.strahler(1, q => q.cyl(.08, .08, .1, x, h.y + TH + .36, z, col('#ffd9a0'), 10)); Japan.lichter.push([x, h.y + TH + .3, z, TH + .3, [.3, .19, .085], 9]); }
    // zwei Torflügel, außen angeschlagen
    h.tor = [-1, 1].map(s => {
      const t = new Mesher(), n = Math.round(TB / bw), w = TB / n; for (let k = 0; k < n; k++) t.box(w - .015, TH - .08, .07, -s * (k + .5) * w, .06, 0, F()); for (const y of [.35, TH - .5]) t.box(TB - .1, .17, .05, -s * TB / 2, y, .06, dk); t.box(.15, 2.55, .045, -s * TB / 2, .32, .065, dk, 0, 0, s * .72 * (s > 0 ? 1 : 1)); t.box(.05, .34, .06, -s * (TB - .16), 1.25, .1, col('#c9b36a'));
      for (const y of [.4, TH - .45]) t.box(.4, .06, .03, -s * .2, y + .05, .1, col('#1d1c1b')); const e = new THREE.Mesh(t.build(), Mat.two); e.position.set(s * TB, 0, T1 + .1); e.castShadow = e.receiveShadow = true; g.add(e); return { e, s };
    });
    // Zusammenstöße
    const fest = (u, v, hx, hz, top) => { const [x, z] = hof(h, u, v); return Col.box(x, z, hx, hz, h.yaw, top); }, top = h.y + HW + 1, mz = (T0 + T1) / 2, lz = (T1 - T0) / 2;
    for (const s of [-1, 1]) { fest(s * B, mz, .14, lz, top); fest(s * (B + TB + .1) / 2, T1, (B - TB) / 2, .14, top); } fest(0, T0, B, .14, top); h.riegel = fest(0, T1, TB, .16, top); fest(-B - .95, T1 - 3.4, .75, 1.7, h.y + 1.5); fest(B + .95, T1 - 2.75, .5, .7, h.y + 1); h.stand = fest(0, -5.6, .95, 2.2, -99);
  }

  function schild(scene, h) { // alter Wegweiser dort, wo die Spur auf die Straße trifft
    const [, , c, d] = h.weg, s = Math.sin(h.yaw), k = Math.cos(h.yaw), x = c + k * 2.5, z = d - s * 2.5, y = World.terrainY(x, z), m = new Mesher(), hz = col('#6b4a32'), w = col('#e9d9b4'), ro = col('#b0402a');
    m.box(.14, 1.9, .14, 0, -.15, 0, hz, 0, .05); m.box(1.15, .36, .06, .1, 1.18, .1, w, 0, 0, .06); m.add(new THREE.CylinderGeometry(.25, .25, .06, 3), Mesher.mat(-.55, 1.33, .1, 1, 1, 1, 0, Math.PI / 2, 0), w); // Pfeil zur Scheune
    for (const q of [-.12, .3]) m.cyl(.085, .085, .03, q, 1.27, .135, col('#26282b'), 12, 0, Math.PI / 2); m.box(.66, .1, .03, .09, 1.3, .14, ro, 0, 0, .06); m.box(.34, .1, .03, .07, 1.39, .14, ro, 0, 0, .06);
    m.cyl(.34, .34, .2, .42, .34, .3, col('#1b1c1e'), 14, .3, Math.PI / 2 - .3); const e = new THREE.Mesh(m.build(), Mat.two); e.position.set(x, y, z); e.rotation.y = h.yaw + Math.PI / 2; e.castShadow = true; scene.add(e); Fern.dazu(e, x, z, 320); Col.circle(x, z, .16, y + 1.6);
  }

  /* Vor dem Pflanzen der Bäume aufrufen, die Straßen müssen schon liegen */
  function bauen(scene) {
    liste.forEach((h, nr) => {
      h.y = World.terrainY(h.x, h.z); let best = 1e9, zx = 0, zz = 0, w = 0; for (const R of World.roads) for (let i = 0; i < R.n; i++) { const d = Math.hypot(R.x[i] - h.x, R.z[i] - h.z); if (d < best && Math.abs(R.y[i] - World.terrainY(R.x[i], R.z[i])) < 1.5) { best = d; zx = R.x[i]; zz = R.z[i]; w = R.w; } }
      const ex = (zx - h.x) / best, ez = (zz - h.z) / best, ende = best - w / 2 - .6; h.yaw = Math.atan2(ex, ez); h.weg = [h.x + ex * 7, h.z + ez * 7, h.x + ex * ende, h.z + ez * ende]; const [kx, kz] = hof(h, 0, 4.6); h.kreis = { x: kx, z: kz, r: 3.8 };
      boden(scene, h); gebaeude(scene, h, nr); schild(scene, h);
    });
  }

  const gefunden = h => S.fund.includes(h.id), STAUB = '#8b7d68';
  function init(scene, o) {
    haken = o; S = o.S; bereit = true;
    for (const h of liste) {
      const da = gefunden(h); h.auto = Cars.build(h.id, da ? S.paint[h.id] : STAUB, { tune: da ? S.tune[h.id] : { lack: 2 }, kleb: da ? S.kleb[h.id] : null, stripe: Cars.SPECS[h.id].streif && da ? Cars.SPECS[h.id].streif : null }); h.auto.root.position.set(0, .06, -5.6); h.g.add(h.auto.root); h.auto.ground(0);
      if (da) { h.auf = h.ziel = 1; h.riegel.top = -99; } stellen(h);
      // Ring auf dem Boden
      h.ring = new THREE.Mesh(legen(new THREE.RingGeometry(3.45, 3.8, 64, 1).rotateX(-Math.PI / 2), h.kreis.x, h.kreis.z, .09), new THREE.MeshBasicMaterial({ color: '#ffc24a', transparent: true, opacity: .85, depthWrite: false, toneMapped: false })); h.ring.position.set(h.kreis.x, 0, h.kreis.z); h.ring.renderOrder = 3; scene.add(h.ring); Fern.dazu(h.ring, h.x, h.z, 260);
    }
  }
  function stellen(h) { for (const t of h.tor) t.e.rotation.y = -t.s * -1 * lerp(0, 1.95, h.auf * h.auf * (3 - 2 * h.auf)); }

  function oeffnen(h) { if (h.ziel || gefunden(h)) return false; h.ziel = 1; h.t = 0; return true; }
  function update(dt) {
    if (!bereit) return;
    for (const h of liste) {
      if (h.auf < h.ziel) { h.auf = Math.min(h.ziel, h.auf + dt / (haken.ruhig() ? .4 : 1.7)); stellen(h); if (h.auf >= 1) h.riegel.top = -99; }
      if (h.t >= 0) { h.t += dt; if (h.t > 1.9) { h.t = -1; const sp = Cars.SPECS[h.id]; if (!gefunden(h)) S.fund.push(h.id); h.auto.dispose(); h.auto = Cars.build(h.id, S.paint[h.id], { stripe: sp.streif || null }); h.auto.root.position.set(0, .06, -5.6); h.g.add(h.auto.root); h.auto.ground(0); haken.fund(h, sp); } }
      const weg = S.car === h.id && haken.faehrt(); h.auto.root.visible = !weg; h.stand.top = weg ? -99 : h.y + 1.4;
    }
  }
  return { liste, nah, hof, bauen, init, update, oeffnen, gefunden, get anzahl() { return Cars.ORDER.filter(id => Cars.SPECS[id].fund).length; } };
})();
