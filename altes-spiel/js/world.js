'use strict';
/* Die Insel: Gelände, Straßennetz und die Abfrage "wie hoch ist der Boden hier?" */

Mesher.prototype.rod = function (a, b, r, c, seg = 5) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length() || 1e-3;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l));
  const g = Mesher.cache['rod' + seg] || (Mesher.cache['rod' + seg] = new THREE.CylinderGeometry(1, 1, 1, seg, 1, true));
  return this.add(g, new THREE.Matrix4().compose(new THREE.Vector3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), q, new THREE.Vector3(r, l, r)), c);
};

const World = (() => {
  const CELL = 5, HALF = KARTE.miami ? MIAMI.HALF : 900, N = 2 * HALF / CELL + 1, SN = HALF / 5; // SN = Zahl der 10-m-Felder je Seite
  const H = new Float32Array(N * N);            // Höhe
  const PR = new Float32Array(N * N);           // geschützt (hier liegt schon etwas Gebautes)
  const RD = new Float32Array(N * N).fill(200); // Abstand zur nächsten Straße
  const ASPHALT = 0, GRASS = 1, SAND = 2, WOOD = 3;

  const BAY = .62, MTN = { x: -250, z: -330, h: 108, s: 92 };

  /* ebene Flächen: Stadt, Flugplatz, Bolzplatz ... */
  const AREAS = KARTE.miami ? MIAMI.AREAS : [
    { id: 'city', x: 40, z: 350, hw: 188, hd: 152, h: 7, m: 46, surf: 1, gitter: STADT.teile[0] },
    { id: 'runway', x: -420, z: 110, hw: 20, hd: 250, h: 6, m: 40, surf: 1 },
    { id: 'apron', x: -362, z: 140, hw: 40, hd: 100, h: 6, m: 36, surf: 1 },
    { id: 'paddock', x: 300, z: 134, hw: 110, hd: 20, h: 8, m: 30, surf: 1 },
    { id: 'startflat', x: 300, z: 98, hw: 150, hd: 46, h: 8, m: 50, surf: 0 },
    { id: 'field', x: -235, z: 245, hw: 58, hd: 40, h: 6, m: 34, surf: 0 },
    { id: 'fair', x: -60, z: 546, hw: 50, hd: 22, h: 5, m: 26, surf: 1 },
    { id: 'summit', x: -250, z: -330, r: 27, h: 110, m: 27, surf: 0 }
  ];
  /* ebene Höfe für die versteckten Autos, siehe scheunen.js */
  const HOEFE = KARTE.miami ? [{ auto: 'flamingo', x: -1004, z: 1240 }, { auto: 'corsario', x: 208, z: -1076 }] : [{ auto: 'hako', x: -500, z: 76 }, { auto: 'kabuto', x: 496, z: 124 }];
  const area = id => AREAS.find(a => a.id === id);

  const roads = [], ramps = [], SEG = new Array(SN * SN), FERNE = new Map(), drin = (a, b) => a >= 0 && b >= 0 && a < SN && b < SN, fern = (a, b) => (b + 1024) * 4096 + a + 1024; // FERNE = Straßen draußen auf dem Meer, jenseits des Geländes

  function coastR(a) {
    let d = angDiff(a, BAY);
    return 740 + 34 * Math.sin(3 * a + .5) + 22 * Math.sin(5 * a + 2.1) + 10 * Math.sin(9 * a + .7) - 330 * Math.exp(-(d * d) / (.105 * .105));
  }
  function baseH(x, z) {
    if (KARTE.miami) return MIAMI.baseH(x, z);
    const inl = coastR(Math.atan2(z, x)) - Math.hypot(x, z) + noise2(x * .018, z * .018) * 10;
    if (inl < 0) return Math.max(-14, inl * .13);
    let h = 3 * Math.min(1, inl / 48);
    const land = smooth(45, 210, inl);
    h += land * (3 + 15 * (fbm(x * .0045 + 3, z * .0045 - 7, 4) * .5 + .5) + 1.1 * fbm(x * .03, z * .03, 2));
    h += 27 * Math.exp(-((x - 260) ** 2 + (z + 520) ** 2) / (2 * 78 * 78)) * smooth(20, 110, inl);
    h += 14 * Math.exp(-((x - 235) ** 2 + (z + 462) ** 2) / (2 * 48 * 48)) * smooth(20, 110, inl); // Kuppe für den Momiji-Pass
    const d2 = (x - MTN.x) ** 2 + (z - MTN.z) ** 2;
    if (d2 < 150000) h += MTN.h * Math.exp(-d2 / (2 * MTN.s * MTN.s)) * (.93 + .24 * fbm(x * .013, z * .013, 3));
    return h;
  }
  function areaDist(a, x, z) {
    if (a.r) return Math.hypot(x - a.x, z - a.z) - a.r;
    const dx = Math.abs(x - a.x) - a.hw, dz = Math.abs(z - a.z) - a.hd;
    return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0);
  }

  function makeTerrain() {
    for (const q of HOEFE) q.h = baseH(q.x, q.z);
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const x = i * CELL - HALF, z = j * CELL - HALF; let h = baseH(x, z);
      for (const a of AREAS) {
        const d = areaDist(a, x, z); if (d > a.m) continue;
        h = lerp(a.h, h, smooth(4, a.m, d)); PR[k] = Math.max(PR[k], 1 - smooth(2, 10, d)); RD[k] = Math.min(RD[k], a.surf ? d : Math.max(d, 3.1));
      }
      for (const q of HOEFE) { const d = Math.hypot(x - q.x, z - q.z) - 12; if (d < 17) h = lerp(q.h, h, smooth(3, 17, d)); }
      H[k] = h;
    }
  }

  /* Straßen ziehen den Boden mit: Höfe danach noch einmal eben machen */
  function hoefeEben() { for (const q of HOEFE) { const h = terrainY(q.x, q.z), a = Math.round((q.x + HALF) / CELL), b = Math.round((q.z + HALF) / CELL); for (let j = b - 4; j <= b + 4; j++) for (let i = a - 4; i <= a + 4; i++) { const d = Math.hypot(i * CELL - HALF - q.x, j * CELL - HALF - q.z), k = j * N + i; H[k] = lerp(h, H[k], smooth(11.5, 17, d)); } } }
  function terrainY(x, z) {
    const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL, i = Math.floor(gx), j = Math.floor(gz);
    if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return -14;
    const fx = gx - i, fz = gz - j, k = j * N + i, b = H[k + 1], c = H[k + N];
    if (fx + fz < 1) { const a = H[k]; return a + (b - a) * fx + (c - a) * fz; }
    const d = H[k + N + 1]; return d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  function sample(F, x, z) {
    const gx = clamp((x + HALF) / CELL, 0, N - 1.001), gz = clamp((z + HALF) / CELL, 0, N - 1.001), i = gx | 0, j = gz | 0, k = j * N + i, u = gx - i, v = gz - j;
    return lerp(lerp(F[k], F[k + 1], u), lerp(F[k + N], F[k + N + 1], u), v);
  }
  const roadDist = (x, z) => sample(RD, x, z);

  /* ---------- Straßen ---------- */
  function roadAt(x, z, out, nur) {
    const ci = Math.floor((x + HALF) / 10), cj = Math.floor((z + HALF) / 10);
    const L = drin(ci, cj) ? SEG[cj * SN + ci] : FERNE.get(fern(ci, cj)); if (!L) return null;
    let best = 1e9; const o = out || RQ; o.r = null;
    for (let k = 0; k < L.length; k += 2) {
      const r = roads[L[k]]; if (nur && r.name !== nur) continue; const i = L[k + 1], j = (i + 1) % r.n, ax = r.x[i], az = r.z[i], dx = r.x[j] - ax, dz = r.z[j] - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), px = x - ax - dx * t, pz = z - az - dz * t, d = Math.hypot(px, pz), e = d - r.w / 2;
      const s = e < 0 ? -100 - r.prio * 10 + d * .01 : e;
      if (s < best) { best = s; o.r = r; o.i = i; o.t = t; o.e = e; o.y = r.y[i] + (r.y[j] - r.y[i]) * t; o.lat = (px * r.tz[i] - pz * r.tx[i]) >= 0 ? d : -d; }
    }
    return o.r ? o : null;
  }
  const leer = () => ({ r: null, i: 0, t: 0, e: 0, y: 0, lat: 0 }), RQ = leer(), RO = leer(), RU = leer();
  const kreuzt = (x, z) => KARTE.miami && x > 1230 && x < 1400 && z > -75 && z < 0; // hier führt die Meeresbrücke über die Drift-Runde

  function addRoad(o) {
    const r = Object.assign(resample(o.pts, o.closed, 3), { name: o.name, w: o.w, kind: o.kind, prio: o.prio || 0, b0: 0, b1: -1, br: [] });
    const n = r.n, base = new Float32Array(n), pin = new Uint8Array(n), at = i => o.closed ? (i + n) % n : clamp(i, 0, n - 1);
    for (let i = 0; i < n; i++) {
      const x = r.x[i], z = r.z[i], a = o.viadukt && z > o.viadukt[0] && z < o.viadukt[1] ? null : AREAS.find(A => areaDist(A, x, z) < 1), q = roadAt(x, z);
      if (q && q.e < 1 && !(o.name === 'drift' && q.r.name === 'meer')) { base[i] = q.y; pin[i] = 1; } else if (a) { base[i] = a.h; pin[i] = 1; } else base[i] = Math.max(o.tief || 3.6, terrainY(x, z));
    }
    if (o.meer) { // Meeresbrücke: hebt an der Küste ab und bleibt oben, in der Mitte leicht gewölbt
      const ab = Math.round(o.meer / r.ds), y0 = base[pin.lastIndexOf(1)]; for (let i = 0; i < n; i++) if (!pin[i]) { const s = (i - ab) * r.ds; base[i] = lerp(y0, 11, smooth(4, 170, s)) + 8 * smooth(350, 950, s) * (1 - smooth(1050, 1700, s)); } r.br.push([ab, n + 20]); r.b0 = ab; r.b1 = n + 20;
    } else if (o.deck) abschnitte(r, o, base, pin);
    else if (o.bridge) {
      let i0 = -1, i1 = -1; for (let i = 0; i < n; i++) if (terrainY(r.x[i], r.z[i]) < 1.2) { if (i0 < 0) i0 = i; i1 = i; }
      r.b0 = i0 - 5; r.b1 = i1 + 5; const c = (r.b0 + r.b1) / 2, hw = (r.b1 - r.b0) / 2 + 28;
      for (let i = Math.ceil(c - hw); i <= c + hw; i++) { const q = at(i); base[q] = Math.max(base[q], 3.6 + 9.5 * (.5 + .5 * Math.cos(Math.PI * (i - c) / hw))); }
      r.br.push([r.b0, r.b1]);
    }
    r.y.set(base); const y = r.y, lam = o.lam || .005;
    for (let it = 0; it < 600; it++) for (let i = 0; i < n; i++) if (!pin[i]) y[i] = (y[at(i - 1)] + y[at(i + 1)]) * .5 * (1 - lam) + base[i] * lam;
    carve(r, o.verge || 5, o.blend || 24);
    roads.push(r); const ri = roads.length - 1, m = r.w / 2 + 2.5;
    for (let i = 0; i < (o.closed ? n : n - 1); i++) {
      const j = (i + 1) % n, x0 = Math.min(r.x[i], r.x[j]) - m, x1 = Math.max(r.x[i], r.x[j]) + m, z0 = Math.min(r.z[i], r.z[j]) - m, z1 = Math.max(r.z[i], r.z[j]) + m;
      for (let a = Math.floor((x0 + HALF) / 10); a <= Math.floor((x1 + HALF) / 10); a++) for (let b = Math.floor((z0 + HALF) / 10); b <= Math.floor((z1 + HALF) / 10); b++)
        if (drin(a, b)) (SEG[b * SN + a] || (SEG[b * SN + a] = [])).push(ri, i); else { const k = fern(a, b), L = FERNE.get(k); if (L) L.push(ri, i); else FERNE.set(k, [ri, i]); }
    }
    return r;
  }
  /* Miami: beliebig viele Brücken je Straße. deck = Höhe der Fahrbahn, rampe = Länge der Auffahrt in Punkten, buckel = zusätzliche Höhe in der Mitte langer Brücken */
  function abschnitte(r, o, base, pin) {
    const n = r.n, at = i => r.closed ? (i + n) % n : clamp(i, 0, n - 1), R = o.rampe || 24, L = r.br; let a = -1;
    if (o.viadukt) { let i0 = -1, i1 = 0; for (let i = 0; i < n; i++) if (r.z[i] > o.viadukt[0] && r.z[i] < o.viadukt[1]) { if (i0 < 0) i0 = i; i1 = i; } L.push([i0, i1]); }
    else for (let i = 0; i <= n; i++) { const w = i < n && terrainY(r.x[i], r.z[i]) < (o.nass || 1.2); if (w && a < 0) a = i; if (!w && a >= 0) { const l = L[L.length - 1]; if (l && a - 5 - l[1] < 12) l[1] = i + 4; else L.push([a - 5, i + 4]); a = -1; } }
    for (const [p, q] of L) { const c = (p + q) / 2, h = (q - p) / 2; for (let i = p - R; i <= q + R; i++) { const k = at(i), t = smooth(0, 1, 1 - Math.max(0, Math.abs(i - c) - h) / R), y = o.deck + (o.buckel && h > 50 ? o.buckel * Math.pow(Math.cos(clamp((i - c) / h, -1, 1) * Math.PI / 2), 2) : 0); if (pin[k] && !(i > p && i < q)) continue; base[k] = Math.max(base[k], lerp(base[k], y, t)); } }
    if (L.length) [r.b0, r.b1] = L[0];
  }
  const aufBruecke = (r, i, m = 0) => { for (const b of r.br) if (i >= b[0] + m && i <= b[1] - m) return b; return null; };
  /* Gelände an die Straße anpassen: Dämme und Einschnitte */
  function carve(r, verge, blend) {
    const R = r.w / 2 + verge + blend, D = new Float32Array(N * N).fill(1e9), Y = new Float32Array(N * N), n = r.n;
    for (let i = 0; i < (r.closed ? n : n - 1); i++) {
      if (aufBruecke(r, i, 3)) continue;
      const j = (i + 1) % n, ax = r.x[i], az = r.z[i], dx = r.x[j] - ax, dz = r.z[j] - az, l2 = dx * dx + dz * dz;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, r.x[j]) - R + HALF) / CELL)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, r.x[j]) + R + HALF) / CELL));
      const j0 = Math.max(0, Math.ceil((Math.min(az, r.z[j]) - R + HALF) / CELL)), j1 = Math.min(N - 1, Math.floor((Math.max(az, r.z[j]) + R + HALF) / CELL));
      for (let b = j0; b <= j1; b++) for (let a = i0; a <= i1; a++) {
        const x = a * CELL - HALF, z = b * CELL - HALF, t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1), d = Math.hypot(x - ax - dx * t, z - az - dz * t), k = b * N + a;
        if (d < D[k]) { D[k] = d; Y[k] = r.y[i] + (r.y[j] - r.y[i]) * t; }
      }
    }
    const e = r.w / 2;
    for (let k = 0; k < N * N; k++) {
      const d = D[k]; if (d >= R) continue;
      const ty = Y[k] - (d < e + 1.2 ? .26 : .1), h = lerp(ty, H[k], smooth(e + verge, R, d));
      H[k] = lerp(h, H[k], PR[k]);
      PR[k] = Math.max(PR[k], 1 - smooth(e + 2, e + 10, d)); RD[k] = Math.min(RD[k], d - e);
    }
  }

  const spiral = () => {
    const p = [[0, -180], [-60, -174], [-110, -159]];
    for (let i = 0; i <= 30; i++) { const t = i / 30, a = 1.1 + t * 8.48, r = lerp(215, 22, Math.pow(t, .94)); p.push([MTN.x + Math.cos(a) * r, MTN.z + Math.sin(a) * r]); }
    return p;
  };
  const ringPts = () => { const p = []; for (let i = 0; i < 30; i++) { const a = Math.PI / 2 + i / 30 * TAU, r = 628 + 20 * Math.sin(2 * a + 1) + 12 * Math.sin(5 * a + .4); p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; };

  function inselStrassen() {
    addRoad({ name: 'track', w: 14, kind: 'track', prio: 3, closed: true, lam: .003, blend: 28, pts: [[180, 70], [300, 78], [430, 72], [512, 42], [540, -30], [505, -98], [484, -160], [508, -222], [478, -290], [415, -326], [345, -318], [300, -268], [322, -208], [385, -165], [395, -98], [338, -48], [260, -62], [222, -130], [160, -152], [108, -96], [110, 8]] });
    addRoad({ name: 'ring', w: 13, kind: 'road', prio: 3, closed: true, bridge: true, lam: .003, pts: ringPts() });
    addRoad({ name: 'north', w: 11, kind: 'road', prio: 2, pts: [[4, 204], [0, 150], [16, 70], [40, -20], [24, -110], [0, -180], [10, -260], [52, -360], [54, -460], [36, -540], [28.6, -600]] });
    addRoad({ name: 'berg', w: 9.5, kind: 'berg', prio: 1, lam: .02, verge: 3.5, blend: 18, pts: spiral() });
    addRoad({ name: 'pass', w: 10, kind: 'berg', prio: 1, closed: true, lam: .004, verge: 2.5, blend: 12, pts: [[150, -474], [190, -462], [235, -454], [268, -453], [289, -446], [296, -432], [287, -419], [266, -415], [225, -411], [196, -405], [183, -393], [189, -380], [210, -375], [255, -375], [293, -372], [310, -363], [310, -349], [293, -340], [255, -338], [205, -334], [160, -331], [128, -334], [108, -350], [104, -374], [118, -396], [124, -416], [112, -436], [114, -460], [128, -474]] });
    addRoad({ name: 'passweg', w: 9, kind: 'road', prio: .5, verge: 3, blend: 12, pts: [[54, -385], [78, -381], [105, -373]] });
    addRoad({ name: 'south', w: 11, kind: 'road', prio: 1, pts: [[76, 497], [78, 545], [82, 620]] });
    addRoad({ name: 'west', w: 11, kind: 'road', prio: 1, pts: [[-143, 350], [-200, 350], [-262, 340], [-316, 310], [-346, 236]] });
    addRoad({ name: 'strand', w: 10, kind: 'road', prio: 1, pts: [[-434, 40], [-520, 44], [-590, 41], [-642, 45]] });
    addRoad({ name: 'boxen', w: 10, kind: 'road', prio: 1, pts: [[17, 66], [60, 92], [120, 118], [194, 133]] });
    addRoad({ name: 'boxen2', w: 10, kind: 'plain', prio: 1, pts: [[215, 118], [214, 98], [214, 76]] });
    addRoad({ name: 'hafen', w: 10, kind: 'road', prio: 1, pts: [[224, 350], [285, 350], [345, 378], [400, 418], [437, 450]] });
    addRoad({ name: 'rummel', w: 9, kind: 'plain', prio: 1, pts: [[77, 545], [40, 547], [-12, 547]] });
    addRoad(MEERSTRASSE);
  }
  function makeRoads() {
    if (KARTE.miami) for (const o of MIAMI.strassen) addRoad(o); else inselStrassen();
    // unter festen Flächen das Gelände etwas absenken, damit nichts durchscheint
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) for (const a of AREAS) if (a.surf && areaDist(a, i * CELL - HALF, j * CELL - HALF) < -1) H[k] = a.h - .3;
    rampenplaetze(); einmuendungen(); freilegen();
  }
  /* ---------- Holzrampen am Hang: [x, z, Richtung, Länge, Höhe] ----------
     Unter jeder wird der Boden eingeebnet, sonst ragt die Wiese durch die Bretter. y = Höhe des Platzes */
  const HOLZ = (KARTE.miami ? MIAMI.HOLZ : [[-150, 655, -1.7, 11, 2.2], [-40, 0, 2.6, 12, 2.6], [-90, -430, 2.2, 12, 2.4], [610, -250, .4, 11, 2.2], [330, -430, -1.9, 12, 2.6], [-560, -250, 2.9, 11, 2.2], [110, 152, -1.2, 10, 2]]).map(([x, z, yaw, l, h]) => ({ x, z, yaw, l, h, w: 7, y: 0 }));
  function rampenplaetze() {
    for (const r of HOLZ) {
      const s = Math.sin(r.yaw), c = Math.cos(r.yaw); let n = 0; r.y = 0;
      for (const u of [-1, -.5, 0, .5, 1]) for (const v of [-1, 0, 1]) { r.y += terrainY(r.x + u * r.l / 2 * s + v * r.w / 2 * c, r.z + u * r.l / 2 * c - v * r.w / 2 * s); n++; } r.y /= n;
      for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
        const dx = i * CELL - HALF - r.x, dz = j * CELL - HALF - r.z; if (dx * dx + dz * dz > 1600) continue;
        const u = Math.max(0, Math.abs(dx * s + dz * c) - r.l / 2), v = Math.max(0, Math.abs(dx * c - dz * s) - r.w / 2);
        H[k] = lerp(H[k], r.y, (1 - smooth(7.2, 25, Math.hypot(u, v))) * smooth(3, 14, RD[k]));
      }
    }
  }

  /* ---------- Einmündungen: wo eine Straße auf eine andere oder auf einen Platz trifft ----------
     Die Nebenstraße hört vor der Hauptstraße auf; dazwischen liegt ein Trichter mit runden Ecken. g[a][b] = Punkte des Trichters, a = 0 an der Hauptstraße */
  const muendungen = [], hoch = r => .02 + r.prio * .014;
  function einmuendungen() {
    for (const r of roads) { r.c0 = 0; r.c1 = r.closed ? r.n : r.n - 1; }
    for (const r of roads) if (!r.closed) for (const ende of [0, 1]) {
      const E = ende ? r.n - 1 : 0, dir = ende ? 1 : -1, ex = r.x[E], ez = r.z[E]; let M = null, d0 = 1e9, k0 = 0; // dir: Zählrichtung zur Kreuzung hin
      for (const m of roads) if (m !== r && m.name !== 'meer') for (let i = 0; i < m.n; i++) { const d = Math.hypot(m.x[i] - ex, m.z[i] - ez) - m.w / 2; if (d < -1 && d < d0) { d0 = d; M = m; k0 = i; } }
      const A = M ? null : AREAS.find(a => a.surf && areaDist(a, ex, ez) < 0); if (!M && !A) continue;
      // P(s, q): Punkt an der Hauptkante, s längs in Metern, q quer nach innen; nah(x, z): zugehöriges s
      const F = M ? 7 : 5.5; let P, nah, weit, seite = 1, hin = .37, up = .03;
      if (M) {
        const wrap = f => M.closed ? (f % M.n + M.n) % M.n : clamp(f, 0, M.n - 1.001), an = (f, l) => { f = wrap(f); const i = Math.floor(f), j = (i + 1) % M.n, t = f - i, tx = lerp(M.tx[i], M.tx[j], t), tz = lerp(M.tz[i], M.tz[j], t), h = Math.hypot(tx, tz); return [lerp(M.x[i], M.x[j], t) + tz / h * l, lerp(M.y[i], M.y[j], t), lerp(M.z[i], M.z[j], t) - tx / h * l]; };
        nah = (x, z) => { let b = 1e9, s = 0; for (let f = -24; f <= 24; f += .1) { const q = an(k0 + f, 0), d = (q[0] - x) ** 2 + (q[2] - z) ** 2; if (d < b) { b = d; s = f; } } return s * M.ds; };
        const v = clamp(E - dir * 5, 0, r.n - 1), a = an(k0, 0), b = an(k0, 1); seite = (r.x[v] - a[0]) * (b[0] - a[0]) + (r.z[v] - a[2]) * (b[2] - a[2]) > 0 ? 1 : -1;
        P = (s, q) => an(k0 + s / M.ds, seite * (M.w / 2 - q)); weit = (x, z) => { const q = an(k0 + nah(x, z) / M.ds, 0); return Math.hypot(q[0] - x, q[2] - z) - M.w / 2; }; up = hoch(M); hin = M.kind === 'track' ? .26 : .365;
      } else {
        let v = E; while (areaDist(A, r.x[v], r.z[v]) < 0) v -= dir; const quer = Math.abs(r.x[v] - A.x) - A.hw > Math.abs(r.z[v] - A.z) - A.hd, g = Math.sign(quer ? r.x[v] - A.x : r.z[v] - A.z);
        P = (s, q) => quer ? [A.x + g * (A.hw - q), A.h, A.z + clamp(s, -A.hd, A.hd)] : [A.x + clamp(s, -A.hw, A.hw), A.h, A.z + g * (A.hd - q)]; nah = (x, z) => quer ? z - A.z : x - A.x; weit = (x, z) => quer ? g * (x - A.x) - A.hw : g * (z - A.z) - A.hd;
      }
      let c = E; while (weit(r.x[c], r.z[c]) < F && c - dir > 0 && c - dir < r.n - 1) c -= dir; if (ende) r.c1 = c; else r.c0 = c;
      const hw = r.w / 2, tx = r.tx[c] * dir, tz = r.tz[c] * dir, uB = hoch(r), B = l => [r.x[c] + r.tz[c] * l, r.y[c], r.z[c] - r.tx[c] * l], D = weit(r.x[c], r.z[c]);
      const fuss = l => { const b = B(l), k = D / Math.max(.4, Math.abs((weit(b[0] + tx, b[2] + tz) - weit(b[0], b[2])))); return nah(b[0] + tx * k, b[2] + tz * k); }; let lA = -hw, sA = fuss(-hw), sB = fuss(hw); if (sA > sB) { [sA, sB] = [sB, sA]; lA = hw; }
      const s0 = sA - F, s1 = sB + F, NA = 12, NB = 18, ein = M ? .02 : .12, kurve = (s, k, l) => { const a = P(s, ein), m = P(k, ein), b = B(l); return t => { const u = 1 - t, y = a[1] + up + (b[1] + uB - a[1] - up) * t; return [u * u * a[0] + 2 * u * t * m[0] + t * t * b[0], y, u * u * a[2] + 2 * u * t * m[2] + t * t * b[2]]; }; };
      const Lk = kurve(s0, sA, lA), Rk = kurve(s1, sB, -lA), g = [], a0 = Lk(0), a1 = Rk(0), b0 = Lk(1), b1 = Rk(1);
      for (let a = 0; a <= NA; a++) { const u = a / NA, L = Lk(u), R = Rk(u), z = []; for (let b = 0; b <= NB; b++) { const t = b / NB, U = P(lerp(s0, s1, t), ein), V = B(lerp(lA, -lA, t)); U[1] += up; V[1] += uB; z.push([0, 1, 2].map(q => lerp(U[q], V[q], u) + lerp(L[q], R[q], t) - lerp(lerp(a0[q], a1[q], t), lerp(b0[q], b1[q], t), u))); } g.push(z); }
      const all = g.flat(), cx = all.reduce((q, v) => q + v[0], 0) / all.length, cz = all.reduce((q, v) => q + v[2], 0) / all.length;
      muendungen.push({ r, M, A, g, NA, NB, P, B, s0, s1, sA, sB, c, dir, lA, up, uB, hin, x: cx, z: cz, R: Math.max(...all.map(v => Math.hypot(v[0] - cx, v[2] - cz))) });
      for (const [x, , z] of all) { const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) { if (a < 0 || b < 0 || a >= N || b >= N) continue; const k = b * N + a, d = Math.hypot(a * CELL - HALF - x, b * CELL - HALF - z); RD[k] = Math.min(RD[k], d); PR[k] = Math.max(PR[k], 1 - smooth(1.5, 8, d)); } }
    }
  }
  /* Höhe des Trichters an einer Stelle, sonst null */
  function trichter(x, z, y) {
    for (const m of muendungen) {
      if ((x - m.x) ** 2 + (z - m.z) ** 2 > (m.R + .9) ** 2) continue; const g = m.g;
      for (let a = 0; a < m.NA; a++) for (let b = 0; b < m.NB; b++) for (const T of [[g[a][b], g[a][b + 1], g[a + 1][b]], [g[a + 1][b + 1], g[a + 1][b], g[a][b + 1]]]) {
        const [p, q, w] = T, e = (q[0] - p[0]) * (w[2] - p[2]) - (w[0] - p[0]) * (q[2] - p[2]); if (Math.abs(e) < 1e-6) continue; const u = ((x - p[0]) * (w[2] - p[2]) - (w[0] - p[0]) * (z - p[2])) / e, v = ((q[0] - p[0]) * (z - p[2]) - (x - p[0]) * (q[2] - p[2])) / e; if (u >= -.001 && v >= -.001 && u + v <= 1.001) return p[1] + (q[1] - p[1]) * u + (w[1] - p[1]) * v - .03;
      }
      let d = .9, h = 0; // knapp daneben: weicher Übergang zur Wiese, wie an den Straßen
      for (const b of [0, m.NB]) for (let a = 0; a < m.NA; a++) { const p = g[a][b], q = g[a + 1][b], ux = q[0] - p[0], uz = q[2] - p[2], t = clamp(((x - p[0]) * ux + (z - p[2]) * uz) / (ux * ux + uz * uz || 1), 0, 1), e = Math.hypot(p[0] + ux * t - x, p[2] + uz * t - z); if (e < d) { d = e; h = p[1] + (q[1] - p[1]) * t - .03; } }
      if (d < .9) return lerp(h, y, d / .9);
    }
    return null;
  }
  const amTrichter = (x, z, m = 0) => muendungen.some(o => Math.hypot(x - o.x, z - o.z) < o.R + m && o.g.some(q => q.some(v => Math.hypot(v[0] - x, v[2] - z) < 1 + m)));
  /* Kein Bodendreieck darf durch Asphalt ragen: die ganze Fahrbahn abtasten und die Ecken darunter so weit senken wie nötig */
  function freilegen() {
    const druck = (x, z, y) => {
      const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL, i = Math.floor(gx), j = Math.floor(gz); if (i < 0 || j < 0 || i >= N - 1 || j >= N - 1) return 0;
      const d = terrainY(x, z) - y; if (d <= .002) return 0;
      const u = gx - i, v = gz - j, k = j * N + i, o = u + v < 1, a = o ? 1 - u - v : u + v - 1, b = o ? u : 1 - v, c = o ? v : 1 - u, f = (d + .01) / (a * a + b * b + c * c);
      H[o ? k : k + N + 1] -= a * f; H[k + 1] -= b * f; H[k + N] -= c * f; return 1;
    };
    for (let it = 0; it < 40; it++) {
      let n = 0;
      for (const r of roads) for (let i = 0; i < (r.closed ? r.n : r.n - 1); i++) {
        const j = (i + 1) % r.n, e = r.w / 2 + .2, m = Math.ceil(e);
        for (let t = 0; t < 1; t += .34) for (let q = -m; q <= m; q++) { const l = q / m * e; n += druck(r.x[i] + (r.x[j] - r.x[i]) * t + (r.tz[i] + (r.tz[j] - r.tz[i]) * t) * l, r.z[i] + (r.z[j] - r.z[i]) * t - (r.tx[i] + (r.tx[j] - r.tx[i]) * t) * l, r.y[i] + (r.y[j] - r.y[i]) * t - .12); }
      }
      for (const m of muendungen) for (let a = 0; a <= m.NA; a++) for (let b = 0; b <= m.NB; b++) { const q = m.g[a][b]; n += druck(q[0], q[2], q[1] - .14); if (a < m.NA && b < m.NB) { const w = m.g[a + 1][b + 1]; n += druck((q[0] + w[0]) / 2, (q[2] + w[2]) / 2, (q[1] + w[1]) / 2 - .14); } }
      for (const a of AREAS) if (a.surf) for (const s of [0, 1]) { // innen liegt der Boden schon tiefer, es geht um den Rand
        const L = s ? a.hw : a.hd; for (let u = -L; u <= L; u += 1) for (const v of [-1, 1]) for (const w of [0, 1.3, 2.6]) n += druck(a.x + (s ? u : v * (a.hw - w)), a.z + (s ? v * (a.hd - w) : u), a.h - .05);
      }
      if (!n) break;
    }
  }
  const road = name => roads.find(r => r.name === name);

  /* ---------- Rampen, Stege: {x,z,yaw,w,l,y0,y1,p} ---------- */
  function addRamp(o) {
    o.c = Math.cos(o.yaw); o.s = Math.sin(o.yaw); o.R = Math.hypot(o.w, o.l) / 2 + 3; o.p = o.p || 1;
    o.hAt = u => { const t = clamp(u / o.l + .5, 0, 1); return o.top ? o.y0 + (o.y1 - o.y0) * smooth(0, o.top, Math.min(t, 1 - t)) : o.y0 + (o.y1 - o.y0) * Math.pow(t, o.p); };
    o.ab = -o.l / 2; o.stufe = u => u < o.ab + 2.6 || (o.top && u > o.l / 2 - 2.6) ? .7 : .3; // so hoch darf die Kante sein, damit man hinaufkommt: an den flachen Enden mehr als an der Seite
    ramps.push(o); for (const v of [-.5, 0, .5]) for (let u = -o.l / 2; u < 0; u += .25) if (o.hAt(u) > ground(o.x + u * o.s + v * o.w * o.c, o.z + u * o.c - v * o.w * o.s).by + .02) { o.ab = Math.max(o.ab, u); break; } // am Hang ragt die Rampe erst weiter oben aus dem Boden
    return o;
  }

  /* y, s = oberste Fläche; st = Bauwerk (Rampe, Steg, Brücke), dem sie gehört; by, bs = Boden ohne Bauwerk */
  const Q = { y: 0, s: 1, ramp: null, st: null, by: 0, bs: 1, stufe: .3 };
  function ground(x, z) {
    let y = terrainY(x, z), s = (KARTE.miami ? MIAMI.sand(x, z, y) : y < 3.1) ? SAND : GRASS; Q.ramp = Q.st = null;
    for (let k = 0; k < AREAS.length; k++) {
      const a = AREAS[k]; if (!a.surf || x < a.x - a.hw || x > a.x + a.hw || z < a.z - a.hd || z > a.z + a.hd) continue;
      y = a.h; s = ASPHALT;
      if (a.gitter) { const u = (x - STADT.X0 + 8) % 72, v = (z - STADT.Z0 + 8) % 72; if (u > 16 && v > 16) y += .14 * Math.min(1, Math.min(u - 16, 72 - u, v - 16, 72 - v) / .35); }
      break;
    }
    let q = roadAt(x, z), unten = null; if (kreuzt(x, z)) { const a = roadAt(x, z, RO, 'meer'); if (a && a.e < .9) { const b = roadAt(x, z, RU, 'drift'); if (b && b.e < .9) unten = b.y; q = a; } } const br = q && q.e < .9 && aufBruecke(q.r, q.i, 3);
    if (br) { Q.by = unten === null ? y : unten; Q.bs = unten === null ? s : ASPHALT; Q.st = q.r; Q.stufe = q.e < 0 && (q.i < br[0] + 7 || q.i > br[1] - 7) ? 2 : .3; y = q.y; s = ASPHALT; } // Brücke: bis zum Geländer eben, darunter liegt der Strand oder das Meer
    else if (q && q.e < .9) { y = q.e < 0 ? q.y : lerp(q.y, y, q.e / .9); if (q.e < .3) s = ASPHALT; }
    if (!Q.st && !(q && q.e < 0)) { const h = trichter(x, z, y); if (h !== null) { y = h; s = ASPHALT; } }
    for (let k = 0; k < ramps.length; k++) {
      const r = ramps[k], dx = x - r.x, dz = z - r.z; if (dx > r.R || dx < -r.R || dz > r.R || dz < -r.R) continue;
      const u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s; if (Math.abs(v) > r.w / 2 || Math.abs(u) > r.l / 2) continue;
      const h = r.hAt(u); if (h > y) { if (!Q.st) { Q.by = y; Q.bs = s; } y = h; s = r.wood ? WOOD : ASPHALT; Q.ramp = Q.st = r; Q.stufe = r.stufe(u); }
    }
    if (!Q.st) { Q.by = y; Q.bs = s; } Q.y = y; Q.s = s; return Q;
  }

  /* Nächste Straßenstelle, zum Zurücksetzen */
  function nearestRoad(x, z, yaw) {
    const c = AREAS.find(a => a.gitter && areaDist(a, x, z) < 4); if (c) return STADT.linie(c.gitter, x, z, yaw);
    let b = 1e12, R = null, I = 0;
    for (const r of roads) for (let i = 0; i < r.n; i++) { const d = (r.x[i] - x) ** 2 + (r.z[i] - z) ** 2; if (d < b) { b = d; R = r; I = i; } }
    let y = Math.atan2(R.tx[I], R.tz[I]); if (Math.cos(y - yaw) < 0) y += Math.PI;
    return { x: R.x[I], z: R.z[I], y: R.y[I], yaw: y, road: R, i: I, d: Math.sqrt(b) };
  }

  /* ---------- Sichtbare Netze ---------- */
  function terrainMesh(scene) {
    const tex = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h); const r = rng(3);
      for (let i = 0; i < 2600; i++) { const v = 205 + r() * 50 | 0; g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = 1 + r(); const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 7, y - 3 - r() * 8); g.stroke(); }
    }, true);
    const mat = Wetter.nasse(new THREE.MeshLambertMaterial({ vertexColors: true, map: tex }), true);
    const cs = col('#ead7a4'), cw = col('#c7ad78'), g1 = col('#7fae47'), g2 = col('#548f3a'), g3 = col('#a6b257'), r1 = col('#9a9186'), r2 = col('#77706a'), gv = col('#a99f86');
    const C = new Float32Array(N * N * 3), NO = new Float32Array(N * N * 3), h = (i, j) => H[clamp(j, 0, N - 1) * N + clamp(i, 0, N - 1)];
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const x = i * CELL - HALF, z = j * CELL - HALF, y = H[k], dx = (h(i + 1, j) - h(i - 1, j)) / 10, dz = (h(i, j + 1) - h(i, j - 1)) / 10, l = 1 / Math.hypot(dx, 1, dz);
      NO[k * 3] = -dx * l; NO[k * 3 + 1] = l; NO[k * 3 + 2] = -dz * l;
      const n1 = noise2(x * .017, z * .017), n2 = noise2(x * .09 + 9, z * .09);
      let c = mixCol(g1, g2, clamp(.5 + n1 * .95 + n2 * .25, 0, 1)); c = mixCol(c, g3, clamp(n2 * .7 - n1 * .5, 0, .75));
      const md = Math.hypot(x - MTN.x, z - MTN.z), rk = Math.max(smooth(.1, .24, 1 - l + n2 * .05), smooth(70, 100, y + n2 * 14) * .8) * (md < 330 || l < .8 ? 1 : 0);
      c = mixCol(c, mixCol(r1, r2, clamp(.5 + n2, 0, 1)), rk);
      if (md < 330) c = mixCol(c, [.93, .95, 1], smooth(82, 90, y + n2 * 7 + n1 * 5) * (1 - smooth(.42, .62, 1 - l)) * .96); // Schneekappe auf dem Kaze-Berg
      if (RD[k] < 3) c = mixCol(c, gv, .55 * (1 - smooth(0, 3, RD[k])));
      if (y < 4) c = mixCol(cs, c, smooth(2.7, 3.7, y + n2 * .5 + (PR[k] > .5 ? 1.2 : 0)));
      if (y < .7) c = mixCol(cw, c, smooth(-.1, .7, y));
      if (KARTE.miami) c = MIAMI.farbe(x, z, y, n1, n2, RD[k], PR[k]);
      C.set(mulCol(c, .94 + n2 * .1), k * 3);
    }
    const S = KARTE.miami ? 39 : 36, T = (N - 1) / S;
    for (let cj = 0; cj < T; cj++) for (let ci = 0; ci < T; ci++) {
      const ix = []; let top = -99;
      for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
        const k = (cj * S + b) * N + ci * S + a, q = Math.max(H[k], H[k + 1], H[k + N], H[k + N + 1]); if (q < -2.5) continue; top = Math.max(top, q);
        const v = b * (S + 1) + a; ix.push(v, v + S + 1, v + 1, v + 1, v + S + 1, v + S + 2);
      }
      if (!ix.length) continue;
      const P = [], NN = [], CC = [], U = [];
      for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) {
        const i = ci * S + a, j = cj * S + b, k = j * N + i, x = i * CELL - HALF, z = j * CELL - HALF;
        P.push(x, H[k], z); U.push(x / 6, z / 6); NN.push(NO[k * 3], NO[k * 3 + 1], NO[k * 3 + 2]); CC.push(C[k * 3], C[k * 3 + 1], C[k * 3 + 2]);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(CC, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(ix); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
    }
    return C;
  }

  const roadTex = {};
  function roadMaterial(kind) {
    if (roadTex[kind]) return roadTex[kind];
    const W = { road: 13, track: 14, berg: 9.5, plain: 10 }[kind];
    const map = canvasTex(512, 512, (g, w, h) => {
      const px = w / W, py = h / 12;
      g.fillStyle = kind === 'track' ? '#4b4d52' : kind === 'plain' ? '#6d6c69' : '#5d5f63'; g.fillRect(0, 0, w, h);
      // Fahrspuren: etwas dunkler durch Reifenabrieb
      const bands = kind === 'track' ? [[W * .33, 3.2], [W * .67, 3.2]] : [[W * .16, .8], [W * .32, .8], [W * .68, .8], [W * .84, .8]];
      for (const [c, b] of bands) { const q = g.createLinearGradient((c - b) * px, 0, (c + b) * px, 0); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.5, 'rgba(0,0,0,.17)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect((c - b) * px, 0, 2 * b * px, h); }
      const r = rng(11);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.03 + r() * .05})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); }
      if (kind !== 'track') for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(25,25,28,.35)'; g.lineWidth = 1.6; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += (r() - .5) * 60, y += r() * 26); g.stroke(); }
      grain(g, w, h, 20);
      g.fillStyle = 'rgba(240,240,236,.93)';
      if (kind === 'road') { g.fillRect(w / 2 - .08 * px, 0, .16 * px, 6 * py); }
      if (kind === 'road' || kind === 'berg') { g.fillRect(.28 * px, 0, .17 * px, h); g.fillRect(w - .45 * px, 0, .17 * px, h); }
      if (kind === 'track') { g.fillRect(.15 * px, 0, .22 * px, h); g.fillRect(w - .37 * px, 0, .22 * px, h); }
    }, true);
    map.anisotropy = 16;
    return roadTex[kind] = Wetter.nasse(new THREE.MeshLambertMaterial({ map }));
  }
  /* Band entlang der Straße zwischen zwei seitlichen Abständen (links positiv) */
  function ribbon(r, i0, i1, prof, uv, cols) {
    const P = [], NN = [], U = [], C = [], ix = [], w = prof.length;
    for (let s = i0; s <= i1; s++) {
      const i = r.closed ? (s + r.n) % r.n : clamp(s, 0, r.n - 1), nx = r.tz[i], nz = -r.tx[i], a = r.closed ? (i + r.n - 1) % r.n : Math.max(0, i - 1), b = r.closed ? (i + 1) % r.n : Math.min(r.n - 1, i + 1);
      const g = (r.y[b] - r.y[a]) / Math.max(.1, Math.hypot(r.x[b] - r.x[a], r.z[b] - r.z[a])), l = 1 / Math.hypot(1, g);
      for (let q = 0; q < w; q++) {
        const [lat, dy, u] = prof[q]; P.push(r.x[i] + nx * lat, r.y[i] + dy, r.z[i] + nz * lat); NN.push(-r.tx[i] * g * l, l, -r.tz[i] * g * l); U.push(u, s * r.ds / uv);
        if (cols) { const c = cols(s, q); C.push(c[0], c[1], c[2]); }
      }
      if (s < i1) { const o = (s - i0) * w; for (let q = 0; q < w - 1; q++) ix.push(o + q, o + q + 1, o + w + q, o + q + 1, o + w + q + 1, o + w + q); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeBoundingSphere(); return g;
  }
  function roadMeshes(scene) {
    const add = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.matrixAutoUpdate = false; scene.add(o); return o; };
    const kies = new THREE.MeshLambertMaterial({ vertexColors: true }), k0 = col('#8f887a'), k1 = col('#8a8f62');
    for (const r of roads) {
      const e = r.w / 2, up = .02 + r.prio * .014, prof = [[e, up, 0], [0, up, .5], [-e, up, 1]], n = r.c1;
      for (let i = r.c0; i < n; i += 40) add(ribbon(r, i, Math.min(n, i + 40), prof, 12), roadMaterial(r.kind));
      // Bankett: schmaler Kiesstreifen zwischen Asphalt und Wiese, beide Seiten in einem Netz
      const g = ribbon(r, r.c0, n, [[e + .7, -.42, 0], [e, up, 0], [-e, up, 0], [-e - .7, -.42, 0]], 12, (s, q) => mulCol(q % 3 ? k0 : k1, .92 + .2 * noise2(s * .83 + q * 7, r.w + q)));
      g.setIndex([...g.index.array].filter((_, i) => Math.floor(i / 6) % 3 !== 1)); add(g, kies);
    }
    // rot-weiße Randsteine in den Kurven der Rennstrecke
    const red0 = col('#d4302a'), pink = col('#ff4fa8'), wht = col('#f2f0ea'), cm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), ms = new Mesher(); for (const t of roads) if (t.name === 'track' || t.name === 'drift' || t.name === 'pass') { const dr = t.name === 'drift', eng = t.name === 'pass', red = dr ? pink : red0, ka = eng ? 4.6 : 6.9, kb = eng ? 5.55 : dr ? 7.95 : 8.1;
    const pt = (i, lat, y) => { i = (i + t.n) % t.n; return [t.x[i] + t.tz[i] * lat, t.y[i] + y, t.z[i] - t.tx[i] * lat]; };
    for (let i = 0; i < t.n; i++) if (Math.abs(t.k[i]) > (eng ? .018 : dr ? .009 : .0062)) for (const sd of [1, -1]) {
      if (muendungen.some(m => m.M === t && Math.hypot(t.x[i] + t.tz[i] * sd * 7.5 - m.x, t.z[i] - t.tx[i] * sd * 7.5 - m.z) < m.R)) continue;
      const a = sd * ka, b = sd * kb, c = i % 2 ? red : wht, q = [pt(i, a, .07), pt(i + 1, a, .07), pt(i + 1, b, .12), pt(i, b, .12)];
      ms.quad(...(sd < 0 ? q.reverse() : q), c);
    } }
    scene.add(ms.mesh(cm, false)); trichterMeshes(scene, k0, k1);
  }
  function trichterMeshes(scene, k0, k1) {
    const TON = { track: '#4b4d52', plain: '#6d6c69' }, ton = r => mulCol(col(TON[r && r.kind] || '#5d5f63'), .9), as = new Mesher(), li = new Mesher(), ki = new Mesher(), W = [.86, .86, .83], T = 9;
    const flach = (m, a, b, c, d, f, uv) => { const n = (b[0] - a[0]) * (d[2] - a[2]) - (d[0] - a[0]) * (b[2] - a[2]); m.quad(...(n < 0 ? [a, b, c, d] : [a, d, c, b]), f); if (uv) { const L = m.u.length; (n < 0 ? [a, b, c, d] : [a, d, c, b]).forEach((q, i) => { m.u[L - 8 + i * 2] = q[0] / T; m.u[L - 7 + i * 2] = q[2] / T; }); } };
    const band = (L, br, f) => { for (let i = 0; i < L.length - 1; i++) { const n = k => { const a = L[Math.max(0, k - 1)], b = L[Math.min(L.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return [(b[2] - a[2]) / l * br / 2, -(b[0] - a[0]) / l * br / 2]; }, p = n(i), q = n(i + 1), a = L[i], b = L[i + 1], y = .006; flach(li, [a[0] + p[0], a[1] + y, a[2] + p[1]], [b[0] + q[0], b[1] + y, b[2] + q[1]], [b[0] - q[0], b[1] + y, b[2] - q[1]], [a[0] - p[0], a[1] + y, a[2] - p[1]], f); } };
    for (const m of muendungen) {
      const { g, NA, NB, P, B, r, M } = m, f0 = ton(M), f1 = ton(r), hoeh = (q, d) => [q[0], q[1] + d, q[2]];
      for (let a = 0; a < NA; a++) for (let b = 0; b < NB; b++) flach(as, g[a][b], g[a][b + 1], g[a + 1][b + 1], g[a + 1][b], mixCol(f0, f1, (a + .5) / NA), 1);
      if (M) { // Randlinie der Hauptstraße im Trichter überdecken und gestrichelt weiterführen
        const n = Math.ceil((m.s1 - m.s0) / 1.5), S = i => lerp(m.s0, m.s1, i / n); for (let i = 0; i < n; i++) flach(as, hoeh(P(S(i), 0), m.up + .002), hoeh(P(S(i + 1), 0), m.up + .002), hoeh(P(S(i + 1), .56), m.up + .002), hoeh(P(S(i), .56), m.up + .002), f0, 1);
        const a = m.sA - 1.5, b = m.sB + 1.5, k = Math.round((b - a - 1) / 2); for (let i = 0; i <= k; i++) { const c = a + i * (b - a - 1) / k; band([hoeh(P(c, m.hin), m.up), hoeh(P(c + 1, m.hin), m.up)], .2, W); }
      }
      if (r.kind !== 'plain') { // geschwungene Randlinien und Haltelinie
        for (const e of [0, NB]) { const L = []; for (let a = 0; a <= NA; a++) { const q = g[a][e], v = g[Math.max(0, a - 1)][e], w = g[Math.min(NA, a + 1)][e], l = Math.hypot(w[0] - v[0], w[2] - v[2]) || 1, i = lerp(m.hin, .365, a / NA); let nx = (w[2] - v[2]) / l, nz = -(w[0] - v[0]) / l; const o = g[Math.min(NA, a + 1)][NB / 2]; if (nx * (o[0] - q[0]) + nz * (o[2] - q[2]) < 0) { nx = -nx; nz = -nz; } L.push([q[0] + nx * i, q[1], q[2] + nz * i]); } band(L, .17, W); }
        const re = -m.dir, q = l => { const b = B(l); b[1] += m.uB; return b; }, x = r.tx[m.c] * m.dir, z = r.tz[m.c] * m.dir, v = (p, d) => [p[0] + x * d, p[1] + .008, p[2] + z * d], a = q(re * .12), b = q(re * (r.w / 2 - .5)); flach(li, v(a, .25), v(b, .25), v(b, .8), v(a, .8), W);
      }
      for (const e of [0, NB]) for (let a = 0; a < NA; a++) { // Kiesrand an den runden Ecken
        const p = g[a][e], q = g[a + 1][e], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; let nx = (q[2] - p[2]) / l, nz = -(q[0] - p[0]) / l; const c = g[NA][NB / 2]; if (nx * (c[0] - p[0]) + nz * (c[2] - p[2]) > 0) { nx = -nx; nz = -nz; } flach(ki, p, q, [q[0] + nx * .7, q[1] - .44, q[2] + nz * .7], [p[0] + nx * .7, p[1] - .44, p[2] + nz * .7], mixCol(k0, k1, .5));
      }
    }
    const tex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f0f0f0'; g.fillRect(0, 0, w, h); const r = rng(23); for (let i = 0; i < 1100; i++) { g.fillStyle = `rgba(${r() < .5 ? '255,255,255' : '0,0,0'},${.03 + r() * .05})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 1 + r() * 4); } grain(g, w, h, 20); }, true); tex.anisotropy = 16;
    const V = (m, o) => { const e = new THREE.Mesh(m.build(), Wetter.nasse(new THREE.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)))); e.receiveShadow = true; e.matrixAutoUpdate = false; scene.add(e); };
    V(ki, { side: THREE.DoubleSide }); V(as, { map: tex, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); V(li, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  }

  /* Karte der Insel als Bild (2 m je Bildpunkt) */
  function mapCanvas() {
    const c = document.createElement('canvas'), tmp = document.createElement('canvas'); c.width = c.height = HALF; tmp.width = tmp.height = N;
    const t = tmp.getContext('2d'), d = t.createImageData(N, N);
    for (let k = 0; k < N * N; k++) {
      const y = H[k], sh = k % N ? clamp((H[k] - H[k - 1]) * 9, -26, 26) : 0; let q = KARTE.miami && y > 0 && y < 4 && (i => i < -1040)(k % N * CELL - HALF) ? [128 - y * 6, 142, 84] : y < 0 ? [58 + y * 1.6, 156 + y * 3, 184 + y * 2] : y < 3 ? [235, 216, 165] : y > 62 ? [176, 168, 156] : [142 - y * .35, 186 - y * .3, 96 - y * .1];
      d.data.set([q[0] - sh, q[1] - sh, q[2] - sh, 255], k * 4);
    }
    t.putImageData(d, 0, 0); const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, HALF, HALF);
    const X = v => (v + HALF) / 2;
    const rect = (a, f) => { g.fillStyle = f; g.fillRect(X(a.x - a.hw), X(a.z - a.hd), a.hw, a.hd); };
    if (KARTE.miami) { for (const a of AREAS) if (a.f) rect(a, a.f); g.fillStyle = '#c9c3b4'; for (const b of STADT.bloecke) g.fillRect(X(b.x - 28), X(b.z - 28), 28, 28); } else {
    rect(area('city'), '#f4f2ea'); g.fillStyle = '#c9c3b4'; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) g.fillRect(X(-132 + i * 72), X(214 + j * 72), 28, 28);
    rect(area('runway'), '#8d9095'); rect(area('apron'), '#a5a7aa'); rect(area('paddock'), '#c9c9c6'); rect(area('fair'), '#e2d2b4'); g.fillStyle = '#5ea846'; g.fillRect(X(-285), X(213), 50, 32);
    }
    g.lineJoin = g.lineCap = 'round';
    for (const pass of [0, 1]) for (const r of [...roads].reverse()) {
      g.beginPath(); for (let i = 0; i < r.n; i += 2) g[i ? 'lineTo' : 'moveTo'](X(r.x[i]), X(r.z[i])); if (r.closed) g.closePath();
      const k = r.kind === 'track'; g.strokeStyle = pass ? (k ? '#3d4046' : '#fffdf6') : (k ? '#fff' : '#8b8674'); g.lineWidth = r.w / 2 * (pass ? 1 : 1.55) + (pass ? .6 : 1.4); g.stroke();
    }
    return c;
  }

  return { N, CELL, HALF, H, PR, RD, AREAS, HOEFE, hoefeEben, MTN, BAY, ASPHALT, GRASS, SAND, WOOD, area, areaDist, coastR, roads, road, ramps, HOLZ, addRamp, makeTerrain, makeRoads, terrainY, ground, roadAt, roadDist, aufBruecke, nearestRoad, terrainMesh, roadMeshes, muendungen, trichter, amTrichter, ribbon, mapCanvas };
})();
