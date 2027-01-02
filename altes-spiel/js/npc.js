'use strict';
/* Menschen in der Stadt: laufen auf den Gehwegen, gehen über Zebrastreifen, unterhalten sich und springen vor Autos zur Seite. Überfahren kann man niemanden. */
const NPC = (() => {
  const { BX, BZ, Y, YS, bloecke, hat } = STADT, MI = KARTE.miami, BAHN = [24.7, 25.7];
  const list = [], einzel = [], arten = [], wege = {}, ecken = []; let r = rng(77), rennen = false, da = false, huiT = 0;
  const HAUT = ['#f3cfa8', '#e8b98c', '#d49a6a', '#a86f45', '#74482c'], OBEN = ['#d92f17', '#1d2f5e', '#fbf4e4', '#ffcf5c', '#2f8f6a', '#e987a8', '#5b7fa8', '#26282c', '#e07a1f', '#7a5aa0'], UNTEN = ['#2b3550', '#26282c', '#6a5a48', '#8a93a0', '#3f5a86', '#c9bb9c'], HAAR = ['#17120f', '#17120f', '#2a1c14', '#5a3a22', '#8b5a2b', '#9a9a9a', '#d8a24a'];

  /* ---------- Figuren: Teil 0 Körper, 1/2 Beine, 3/4 Arme. Stoff 0 feste Farbe, 1 Haut, 2 oben, 3 unten, 4 Haare ---------- */
  function figur(art) {
    const m = new Mesher(), T = [], kug = new THREE.SphereGeometry(1, 10, 8), W = [1, 1, 1];
    const teil = (t, s, fn) => { const a = m.p.length / 3; fn(); for (let i = a; i < m.p.length / 3; i++) T.push(t, s); };
    const ball = (x, y, z, a, b, c, f = W) => m.add(kug, Mesher.mat(x, y, z, a, b, c, 0, 0, 0, 0), f), rock = art === 'frau', robe = art === 'kimono', kind = art === 'kind', sport = art === 'sport', schuh = col(robe ? '#8a5a35' : kind || sport ? '#f3efe2' : '#1d1b1e');
    for (const s of [-1, 1]) {
      const t = s < 0 ? 1 : 2, x = s * .095;
      teil(t, rock || kind || robe || sport ? 1 : 3, () => { m.cyl(.078, .066, .44, x, .44, 0, W, 8); m.cyl(.064, .05, .4, x, .06, 0, W, 8); }); teil(t, 0, () => { m.box(.105, .075, .25, x, 0, .035, schuh); });
      if (kind || sport) teil(t, 3, () => m.cyl(.1, .095, .3, x, .6, 0, W, 8));
      teil(s < 0 ? 3 : 4, 2, () => { m.cyl(.06, robe ? .1 : .052, robe ? .4 : .32, s * .245, robe ? .98 : 1.06, 0, W, 8); ball(s * .235, 1.38, 0, .075, .07, .075); }); teil(s < 0 ? 3 : 4, art === 'mann' ? 2 : 1, () => m.cyl(.046, .038, .25, s * .245, .82, 0, W, 7)); teil(s < 0 ? 3 : 4, 1, () => ball(s * .245, .79, .01, .045, .06, .045));
    }
    if (robe) { teil(0, 2, () => { m.cyl(.175, .215, .82, 0, .16, 0, W, 12); m.cyl(.16, .175, .46, 0, .96, 0, W, 12); }); teil(0, 3, () => { m.cyl(.186, .186, .2, 0, .98, 0, W, 12); m.box(.24, .22, .09, 0, .98, -.2, W); }); }
    else { teil(0, 2, () => { m.cyl(.19, .16, .5, 0, .9, 0, W, 12); ball(0, 1.39, 0, .2, .065, .125); }); teil(0, 3, () => rock ? m.cyl(.165, .3, .42, 0, .52, 0, W, 14) : m.cyl(.165, .16, .13, 0, .8, 0, W, 12)); }
    teil(0, 1, () => { m.cyl(.05, .06, .12, 0, 1.4, 0, W, 8); ball(0, 1.6, 0, .132, .155, .14); ball(0, 1.585, .137, .017, .022, .02); });
    teil(0, 0, () => { for (const s of [-1, 1]) ball(s * .05, 1.615, .124, .016, .022, .013, col('#1a1512')); m.box(.05, .011, .012, 0, 1.53, .125, col('#a5452f')); });
    teil(0, 4, () => { ball(0, 1.655, -.028, .148, .13, .148); if (rock) { ball(0, 1.52, -.075, .135, .2, .085); } if (robe) ball(0, 1.8, -.06, .07, .065, .07); if (kind) for (const s of [-1, 1]) ball(s * .14, 1.6, -.03, .035, .075, .05); });
    if (kind) teil(0, 0, () => { m.box(.27, .33, .15, 0, 1.02, -.23, col('#c9261a')); m.box(.275, .15, .155, 0, 1.2, -.232, col('#a51d13')); });
    if (robe) teil(0, 0, () => { m.cyl(.012, .012, .24, 0, 1.79, -.06, col('#e8a317'), 6, 0, 0, Math.PI / 2 - .3); });
    if (sport) teil(0, 0, () => { for (const s of [-1, 1]) m.box(.085, .055, .02, s * .052, 1.592, .133, col('#15171b')); m.box(.03, .012, .02, 0, 1.62, .138, col('#15171b')); m.cyl(.155, .162, .07, 0, 1.7, -.025, col('#fbf8ee'), 12); m.cyl(.26, .26, .015, 0, 1.695, -.025, col('#fbf8ee'), 14); });
    if (rock) teil(4, 0, () => m.box(.07, .17, .2, .3, .58, 0, col('#8b3a2a')));
    const g = m.build(); g.setAttribute('glied', new THREE.Float32BufferAttribute(T, 2)); return g;
  }
  const KOPF = `attribute vec2 glied; attribute vec4 gang; attribute vec3 cHaut, cOben, cUnten, cHaar;
    vec3 dreh(vec3 p, float y, float a) { float c = cos(a), s = sin(a); p.y -= y; return vec3(p.x, c * p.y - s * p.z + y, s * p.y + c * p.z); }
    vec3 lauf(vec3 p, float hoch, float n) { float t = glied.x, w = sin(gang.x), v = t < 1.5 || t > 3.5 ? 1. : -1.;
      if (t < .5) return p;
      if (t < 2.5) { if (hoch < .47) p = dreh(p, .47 * n, max(0., sin(gang.x * 1. + (v > 0. ? 0. : 3.1416) + 1.9)) * gang.y * 1.5); return dreh(p, .88 * n, -w * v * gang.y); }
      return dreh(p, 1.37 * n, -w * v * gang.y * .85 - (t > 3.5 ? gang.z : gang.w)); }\n`;
  const stoff = s => { // gleiche Bewegung für Bild und Schatten
    s.vertexShader = KOPF + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = lauf(position, position.y, 1.);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = lauf(normal, position.y, 0.);')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\n float q = glied.y; vColor = q < .5 ? color : q < 1.5 ? cHaut : q < 2.5 ? cOben : q < 3.5 ? cUnten : cHaar;\n#endif');
  };

  /* ---------- Wege: je Gehwegseite zwei Spuren, die um Laternen, Bäume und Tonnen herumführen ---------- */
  function frei(x, z) { // Abstand zum nächsten Hindernis, höchstens 1.5
    let d = 1.5; for (const o of Col.grid.at(x, z)) { if (o.g || o.top < YS + .3) continue; let e; if (o.t === 0) e = Math.hypot(x - o.x, z - o.z) - o.r; else if (o.t === 1) { const a = x - o.x, b = z - o.z, u = Math.abs(a * o.c - b * o.s) - o.hx, v = Math.abs(a * o.s + b * o.c) - o.hz; e = u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v); } else { const a = o.x2 - o.x1, b = o.z2 - o.z1, t = clamp(((x - o.x1) * a + (z - o.z1) * b) / (a * a + b * b || 1), 0, 1); e = Math.hypot(x - o.x1 - a * t, z - o.z1 - b * t) - o.r; } if (e < d) d = e; }
    for (const o of Dyn.grid.at(x, z)) { const e = Math.hypot(x - o.x, z - o.z) - (o.T.r || .3) * (o.s || 1); if (e < d) d = e; } return d;
  }
  const punkt = (i, j, s, u, o) => { const x = BX(i), z = BZ(j); return s === 0 ? [x + u, z + o] : s === 1 ? [x + u, z - o] : s === 2 ? [x + o, z + u] : [x - o, z + u]; }; // Seite 0 +z, 1 -z, 2 +x, 3 -x
  function weg(i, j, s, b) {
    const k = i + '|' + j + '|' + s + '|' + b; if (wege[k]) return wege[k]; const L = BAHN[b], n = 34, m = 17, C = []; let kos = [];
    for (let a = 0; a <= n; a++) { const u = lerp(-L, L, a / n), neu = [], von = []; for (let c = 0; c < m; c++) { const o = 23.9 + c * .2, [x, z] = punkt(i, j, s, u, o), f = frei(x, z), e = (a === 0 || a === n ? 60 : 1.2) * (o - L) ** 2 + (f < .75 ? 40 * (.75 - f) ** 2 + (f < .3 ? 200 : 0) : 0); let best = 1e9, w = 0; for (let d = 0; d < m; d++) { const g = a ? kos[d] + 9 * ((c - d) * .2) ** 2 : 0; if (g < best) { best = g; w = d; } } neu.push(best + e); von.push(w); } C.push(von); kos = neu; }
    let c = kos.indexOf(Math.min(...kos)); const P = []; for (let a = n; a >= 0; a--) { P[a] = punkt(i, j, s, lerp(-L, L, a / n), 23.9 + c * .2); c = C[a][c]; } return wege[k] = P;
  }

  /* ---------- Leute ---------- */
  function route(p) { // an der Ecke: weiter am Block entlang oder über den Zebrastreifen
    const { i, j, sx, sz } = p.e, W = [];
    W.push([{ i, j, sx: -sx, sz }, 0], [{ i, j, sx, sz: -sz }, 0]);
    if (!rennen) { if (hat(i + sx, j)) W.push([{ i: i + sx, j, sx: -sx, sz }, 1], [{ i: i + sx, j, sx: -sx, sz }, 1]); if (hat(i, j + sz)) W.push([{ i, j: j + sz, sx, sz: -sz }, 1], [{ i, j: j + sz, sx, sz: -sz }, 1]); }
    const gl = (a, b) => b && a.i === b.i && a.j === b.j && a.sx === b.sx && a.sz === b.sz, w = W.filter(q => !gl(q[0], p.vor)), [e, zebra] = w[r() * w.length | 0], L = BAHN[p.b];
    if (zebra) p.w = [[BX(i) + sx * L, BZ(j) + sz * L], [BX(e.i) + e.sx * L, BZ(e.j) + e.sz * L]];
    else { const s = e.sx !== sx ? (sz > 0 ? 0 : 1) : sx > 0 ? 2 : 3, P = weg(i, j, s, p.b); p.w = (e.sx !== sx ? sx : sz) > 0 ? P.slice().reverse() : P; }
    p.vor = p.e; p.e = e; p.k = 1; p.zebra = !!zebra; p.warte = zebra ? .3 + r() * .9 : 0;
  }
  function setzen(p, px, pz, min, max) { // irgendwo an einem Gehweg absetzen
    const B = max < 1e8 ? bloecke.filter(b => Math.hypot(b.x - px, b.z - pz) < max + 40) : bloecke; if (!B.length) return;
    for (let v = 0; v < 40; v++) {
      const { i, j } = B[r() * B.length | 0]; p.e = { i, j, sx: r() < .5 ? 1 : -1, sz: r() < .5 ? 1 : -1 }; p.vor = null; p.b = r() * 2 | 0; const alt = rennen; rennen = true; route(p); rennen = alt;
      p.k = 1 + (r() * (p.w.length - 2) | 0); const [x, z] = p.w[p.k], d = Math.hypot(x - px, z - pz); if ((d < min || d > max) && v < 39) continue; p.x = x; p.z = z; break;
    }
    Object.assign(p, { y: YS, vy: 0, h: 0, sx: 0, sz: 0, schreck: 0, ruhe: 0, wink: 0, amp: 0, yaw: r() * TAU, warte: 0 });
  }
  const GB = MI ? bloecke.filter(b => (b.t === 'beach' && b.j > 13) || b.t === 'downtown') : bloecke;
  function gruppe(a, b) { // zwei Leute bleiben stehen und unterhalten sich, wo neben dem Weg Platz ist
    for (let v = 0; v < 60; v++) {
      const { i, j } = GB[r() * GB.length | 0], s = r() * 4 | 0, u = r() * 40 - 20, o = 22.6 + r() * 1.1, [x, z] = punkt(i, j, s, u, o); if (frei(x, z) < 1 || list.some(q => q.fest && Math.hypot(q.fx - x, q.fz - z) < 6)) continue;
      if ([0, 1].some(k => weg(i, j, s, k).some(q => Math.hypot(q[0] - x, q[1] - z) < 1.1))) continue;
      const w = r() * TAU, c = Math.cos(w) * .48, d = Math.sin(w) * .48; for (const [p, m] of [[a, 1], [b, -1]]) Object.assign(p, { fest: true, fx: x + c * m, fz: z + d * m, x: x + c * m, z: z + d * m, fyaw: Math.atan2(-c * m, -d * m), yaw: Math.atan2(-c * m, -d * m) }); return;
    }
  }
  function init(scene) {
    ['mann', 'frau', MI ? 'sport' : 'kimono', 'kind'].forEach((k, ai) => {
      const n = [60, 58, 27, 25][ai], g = figur(k), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), tief = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mat.onBeforeCompile = stoff; tief.onBeforeCompile = stoff; mat.customProgramCacheKey = tief.customProgramCacheKey = () => 'npc';
      const im = new THREE.InstancedMesh(g, mat, n), at = (nm, z) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * z), z); g.setAttribute(nm, a); return a; }; im.customDepthMaterial = tief; im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const gang = at('gang', 4), F = [['cHaut', HAUT], ['cOben', k === 'kimono' ? ['#c2185b', '#1d2f5e', '#2f6f5e', '#6d3f8a', '#e987a8', '#b3541e'] : OBEN], ['cUnten', k === 'kimono' ? ['#ffcf5c', '#fbf4e4', '#d92f17'] : k === 'sport' ? ['#2f9ad0', '#ff7a5c', '#ffd23a', '#35b98a', '#f2f2ee'] : k === 'frau' ? [...UNTEN, '#d92f17', '#ffcf5c'] : UNTEN], ['cHaar', k === 'kind' ? HAAR.filter(h => h !== '#9a9a9a') : HAAR]].map(([nm, f]) => [at(nm, 3), f]);
      for (let i = 0; i < n; i++) { for (const [a, f] of F) a.setXYZ(i, ...col(f[r() * f.length | 0])); list.push({ art: ai, nr: i, gr: k === 'kind' ? .68 + r() * .1 : (k === 'mann' ? 1 : .94) + r() * .08, v: (k === 'kimono' ? .95 : k === 'kind' ? 1.45 : 1.2) + r() * .4, ph: r() * 6 }); }
      arten.push({ im, gang, n }); scene.add(im);
    });
    { // Regenschirme: gut die Hälfte der Leute hat einen dabei
      const g = new Mesher(), n = 10, R = .62; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, q = (w, r, y) => [Math.sin(w) * r, y, Math.cos(w) * r], f = i % 2 ? [1, 1, 1] : [.84, .84, .84]; g.tri([0, .3, 0], q(a, R * .55, .22), q(b, R * .55, .22), f); g.quad(q(a, R * .55, .22), q(a, R, 0), q(b, R, 0), q(b, R * .55, .22), f); }
      g.rod([0, .36, 0], [0, -1.02, 0], .014, [.12, .12, .13], 5);
      schirm = new THREE.InstancedMesh(g.build(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), list.length); schirm.frustumCulled = false; schirm.castShadow = true; schirm.visible = false; const F = ['#d92f17', '#1d2f5e', '#fbf4e4', '#ffcf5c', '#2f8f6a', '#e987a8', '#26282c', '#5b7fa8']; list.forEach((p, i) => { p.sn = i; p.schirm = r() < .62; schirm.setMatrixAt(i, NULL); schirm.setColorAt(i, new THREE.Color(...col(F[r() * F.length | 0]))); }); scene.add(schirm);
    }
    bau = { stoff, F: k => ({ cHaut: HAUT, cOben: k === 'kimono' ? ['#c2185b', '#1d2f5e', '#2f6f5e', '#6d3f8a'] : OBEN, cUnten: k === 'kimono' ? ['#ffcf5c', '#fbf4e4'] : UNTEN, cHaar: HAAR }) };
    for (const p of list) setzen(p, 0, 0, 0, 1e9); for (let k = 0; k < 20; k++) { const a = list[k], b = list[60 + k]; if (!a.fest && !b.fest) gruppe(a, b); }
  }
  /* einzelne Figur für Aufträge: steht fest an ihrem Platz, weicht Autos aber genauso aus. aus = unsichtbar, boden = steht außerhalb der Stadt */
  let bau, schirm; function extra(scene, k) {
    const g = figur(k), mat = new THREE.MeshLambertMaterial({ vertexColors: true }), tief = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); mat.onBeforeCompile = tief.onBeforeCompile = bau.stoff; mat.customProgramCacheKey = tief.customProgramCacheKey = () => 'npc';
    const im = new THREE.InstancedMesh(g, mat, 1), gang = new THREE.InstancedBufferAttribute(new Float32Array(4), 4), F = bau.F(k); g.setAttribute('gang', gang); for (const n in F) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(col(F[n][r() * F[n].length | 0])), 3)); im.customDepthMaterial = tief; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.visible = false; scene.add(im);
    const p = { A: { im, gang }, art: Math.max(0, ['mann', 'frau', 'kimono', 'kind'].indexOf(k)), nr: 0, gr: 1, v: 1.3, ph: r() * 6, fest: true, aus: true, x: 0, z: 0, fx: 0, fz: 0, y: Y, yaw: 0, fyaw: 0, h: 0, vy: 0, sx: 0, sz: 0, schreck: 0, ruhe: 0, wink: 0, amp: 0, warte: 0 }; einzel.push(p); return p;
  }
  /* zur Seite springen: weg von der Fahrlinie, aber nicht in eine Wand */
  function sprung(p, c, l, vx, vz, zeit) {
    let s = l >= 0 ? 1 : -1; const nx = vz, nz = -vx, ziel = q => { const w = 2.5 - l * q; return [p.x + nx * q * w, p.z + nz * q * w, w]; }; let [x, z, w] = ziel(s); if (frei(x, z) < .3) { const a = ziel(-s); if (frei(a[0], a[1]) >= .3) { s = -s; [x, z, w] = a; } }
    const t = clamp(zeit * .8, .16, .5); p.sx = nx * s * w / t; p.sz = nz * s * w / t; p.vy = 4.9 * t; p.flug = t; p.h = Math.max(p.h, .01); p.schreck = 1.5 + r() * .8; p.c = c;
    if (c.player && huiT <= 0) { huiT = .5; Snd.play.hui(); }
  }
  function update(dt, cars, me, cam, imRennen, hupe) {
    const nah = Math.max(0, STADT.abstand(cam.x, cam.z) - 8); const an = nah < 230; if (an !== da) { da = an; for (const a of arten) a.im.visible = an; } schirm.visible = an && Wetter.regen > .3; for (const p of einzel) p.A.im.visible = !p.aus; const alle = (an ? list : []).concat(einzel.filter(p => !p.aus)); if (!alle.length) return;
    huiT -= dt; if (rennen !== imRennen) { rennen = imRennen; for (const p of list) if (!p.fest && p.zebra) setzen(p, me.x, me.z, 0, 1e9); }
    for (const p of alle) {
      const dm = Math.hypot(p.x - cam.x, p.z - cam.z); if (!p.fest && nah < 40 && dm > 150 && r() < dt) setzen(p, cam.x, cam.z, 95, 145);
      let tempo = 0, ziel = p.yaw;
      if (dm < 140) for (const c of cars) { // Autos im Blick behalten
        const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 3600 || Math.abs(c.y - p.y) > 2.5) continue; const sp = Math.hypot(c.vx, c.vz);
        if (sp > 2.2 && p.h <= 0) { const vx = c.vx / sp, vz = c.vz / sp, f = dx * vx + dz * vz - c.S.L / 2, l = dx * vz - dz * vx; if (f > -1.5 && f < 1 + sp * .62 && Math.abs(l) < 1.75) sprung(p, c, l, vx, vz, Math.max(0, f) / sp); }
      }
      if (p.h > 0) { p.vy -= 9.8 * dt; p.h += p.vy * dt; p.flug -= dt; if (p.flug > 0 || p.h > .5) { const x = p.x + p.sx * dt, z = p.z + p.sz * dt; if (frei(x, z) > .15) { p.x = x; p.z = z; } } if (p.h <= 0) p.h = p.sx = p.sz = 0; }
      else if (p.schreck > 0) { p.schreck -= dt; if (p.c) ziel = Math.atan2(p.c.x - p.x, p.c.z - p.z); }
      else if (p.fest) { const dx = p.fx - p.x, dz = p.fz - p.z, d = Math.hypot(dx, dz); if (d > .12) { tempo = Math.min(1.3, d * 3); ziel = Math.atan2(dx, dz); p.x += dx / d * tempo * dt; p.z += dz / d * tempo * dt; } else ziel = p.fyaw; }
      else if (p.warte > 0 || (p.zebra && p.k === 1 && !p.los)) { // am Zebrastreifen schauen, ob die Straße frei ist
        const [a, b] = p.w; ziel = Math.atan2(b[0] - a[0], b[1] - a[1]); p.warte -= dt; if (p.warte <= 0) { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; p.los = !cars.some(c => { const sp = Math.hypot(c.vx, c.vz), dx = mx - c.x, dz = mz - c.z, d = Math.hypot(dx, dz); if (d < 9 && sp > .5) return true; if (sp < 2 || d > 75) return false; const f = (dx * c.vx + dz * c.vz) / sp; return f > 0 && f / sp < 3.4 && Math.abs(dx * c.vz - dz * c.vx) / sp < 9; }); if (!p.los) p.warte = .4 + r() * .5; }
      } else if (p.ruhe > 0) p.ruhe -= dt;
      else {
        const t = p.w[p.k], v = p.w[p.k - 1], gx = t[0] - v[0], gz = t[1] - v[1], g = Math.hypot(gx, gz) || 1, rx = t[0] - gz / g * .28, rz = t[1] + gx / g * .28, dx = rx - p.x, dz = rz - p.z, d = Math.hypot(dx, dz); // etwas rechts halten
        tempo = p.v * (p.zebra ? 1.25 : 1); ziel = Math.atan2(dx, dz); const m = Math.min(d, tempo * dt); if (d > .001) { p.x += dx / d * m; p.z += dz / d * m; }
        if (d < .35) { if (++p.k >= p.w.length) { p.los = false; route(p); } else if (!p.zebra && r() < .006) p.ruhe = 2 + r() * 5; }
      }
      if (dm < 140) for (const c of cars) { // nie im Auto stehen
        const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 16 || Math.abs(c.y - p.y) > 2.5) continue;
        const s = Math.sin(c.yaw), k = Math.cos(c.yaw), a = dx * k - dz * s, b = dx * s + dz * k, hw = 1.35, hl = c.S.L / 2 + .35; // nie im Auto stehen
        if (Math.abs(a) < hw && Math.abs(b) < hl && p.y + p.h < c.y + 1.5) { const q = a >= 0 ? hw : -hw, x = c.x + q * k + b * s, z = c.z - q * s + b * k; if (frei(x, z) > .1) { p.x = x; p.z = z; } else { p.h = c.y + 1.55 - p.y; p.vy = 2; } p.schreck = Math.max(p.schreck, 1); p.c = c; }
      }
      if (hupe && p.h <= 0 && p.wink <= 0 && Math.hypot(p.x - me.x, p.z - me.z) < 16 && me.speed < 9) p.wink = 1.8 + r();
      if (p.wink > 0) { p.wink -= dt; if (!tempo) ziel = Math.atan2(me.x - p.x, me.z - p.z); }
      const bx = Math.abs(((p.x - STADT.X0) % 72 + 72) % 72 - 36), bz = Math.abs(((p.z - STADT.Z0) % 72 + 72) % 72 - 36), drin = bx < 28 && bz < 28 && hat(Math.floor((p.x - STADT.X0) / 72), Math.floor((p.z - STADT.Z0) / 72)); p.y = p.boden ? World.ground(p.x, p.z).by : damp(p.y, drin ? YS : Y, 14, dt);
      if (p.h <= 0) p.yaw += angDiff(ziel, p.yaw) * (1 - Math.exp(-9 * dt)); p.amp = damp(p.amp, p.h > 0 ? .7 : tempo ? (p.art === 2 && !MI ? .24 : .52) : 0, 10, dt); p.ph += dt * (tempo ? tempo * 4.6 / p.gr : 2.2);
      zeichne(p);
    }
    if (schirm.visible) schirm.instanceMatrix.needsUpdate = true; for (const a of arten.concat(einzel.map(p => p.A))) { a.im.instanceMatrix.needsUpdate = true; a.gang.needsUpdate = true; }
  }
  const NULL = new THREE.Matrix4().makeScale(0, 0, 0), M = new THREE.Matrix4(), QQ = new THREE.Quaternion(), PP = new THREE.Vector3(), SS = new THREE.Vector3(), OB = new THREE.Vector3(0, 1, 0);
  function zeichne(p) {
    const A = p.A || arten[p.art], auf = p.h > 0 ? 2.3 : p.schreck > .5 ? 2.5 + Math.sin(p.ph * 6) * .25 : 0, w = p.wink > 0 ? 2.7 + Math.sin(p.wink * 11) * .3 : 0, rede = p.fest && !auf && !w && p.amp < .05 ? .45 + .4 * Math.sin(p.ph * .9 + p.nr) : 0;
    M.compose(PP.set(p.x, p.y + p.h + Math.abs(Math.cos(p.ph)) * p.amp * .05, p.z), QQ.setFromAxisAngle(OB, p.yaw), SS.setScalar(p.gr)); A.im.setMatrixAt(p.nr, M);
    const nass = p.schirm && Wetter.regen > .35 && !auf; if (p.schirm && schirm.visible) { if (nass) { const g = p.gr, s = Math.sin(p.yaw), c = Math.cos(p.yaw), x = .2 * g, z = .3 * g; M.compose(PP.set(p.x + c * x + s * z, p.y + p.h + 1.98 * g, p.z - s * x + c * z), QQ, SS); } else M.copy(NULL); schirm.setMatrixAt(p.sn, M); }
    A.gang.setXYZW(p.nr, p.ph, p.amp, nass ? .82 : Math.max(auf, w, rede), auf);
  }
  /* für den Verkehr: wie weit ist der nächste Fußgänger auf der Straße vor diesem Auto weg? */
  function voraus(c, s, k, weit) { let d = 1e9; if (!da) return d; for (const p of list) { if (p.y > Y + .09) continue; const dx = p.x - c.x, dz = p.z - c.z, f = dx * s + dz * k; if (f > 1 && f < weit && f < d && Math.abs(dx * k - dz * s) < 2.4) d = f; } return d; }
  return { init, extra, update, voraus, list, wege, frei, weg };
})();
