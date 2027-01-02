/* Zieht Gras, Karte, Verkehr und Fußgänger aus dem alten Spiel (Browser) heraus */
(async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await warte(200); await warte(400); Neues.zu();
  Spiel.hot.KeyT(); if (Spiel.S.zeit !== 'tag') for (let i = 0; i < 4 && Spiel.S.zeit !== 'tag'; i++) Spiel.hot.KeyT(); for (let i = 0; i < 4 && Spiel.S.wetter !== 'sonne'; i++) Spiel.hot.KeyY();
  document.getElementById('goFree').click(); await warte(1200); for (let i = 0; i < 30; i++) Spiel.advance(1 / 30); Spiel.setPause(true); Spiel.test = true;
  const sch = async (n, b) => { const r = await fetch('/' + n, { method: 'POST', body: b }); if (!r.ok) throw n; };
  const bl = []; let pos = 0; const blob = a => { const o = pos, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); bl.push(u.slice()); pos += u.length; const p = (4 - pos % 4) % 4; if (p) { bl.push(new Uint8Array(p)); pos += p; } return o; };
  const me = Spiel.me, scene = Spiel.scene; scene.updateMatrixWorld(true);
  const tex = [], texK = new Map(), mats = [], matK = new Map(), netze = [], netzK = new Map(), teile = [], raus = [];
  async function textur(t) {
    if (texK.has(t.image)) return texK.get(t.image); const im = t.image; let c = im;
    if (im.data && !im.getContext) return -1; if (!c.toBlob) { c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); }
    const i = tex.length; texK.set(im, i); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let alpha = 0; for (let k = 3; k < d.length; k += 4) if (d[k] < 250) { alpha = 1; break; }
    tex.push({ w: c.width, h: c.height, off: blob(d), wdh: t.wrapS === THREE.RepeatWrapping ? 1 : 0, srgb: t.encoding === THREE.sRGBEncoding ? 1 : 0, alpha }); return i;
  }
  async function material(m, inst, anim) {
    const o = { art: m.type.replace('Mesh', '').replace('Material', ''), farbe: m.color ? m.color.toArray() : [1, 1, 1], vc: m.vertexColors ? 1 : 0, tex: m.map ? await textur(m.map) : -1, tr: m.transparent ? 1 : 0, at: m.alphaTest || 0, zwei: m.side === THREE.DoubleSide ? 1 : 0, op: m.opacity, add: m.blending === THREE.AdditiveBlending ? 1 : 0, rau: m.roughness ?? 1, met: m.metalness ?? 0, klar: m.clearcoat || 0, leucht: m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray() : [0, 0, 0], leuchtTex: m.emissiveMap ? 1 : 0, inst, wind: anim ? 1 : 0 };
    const k = JSON.stringify(o); if (matK.has(k)) return matK.get(k); const i = mats.length; matK.set(k, i); mats.push(o); return i;
  }
  /* ein Netz (dedupliziert) ablegen: Ort 3f, Normale 3f, Farbe 3f, uv 2f */
  function netz(P, N, C, U, I) {
    let h = 5381; const mix = a => { const u = new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); for (let i = 0; i < u.length; i++) h = Math.imul(h, 33) ^ u[i]; }; mix(P); mix(C); mix(I); const k = P.length + '|' + I.length + '|' + h + '|' + U[0] + '|' + U[U.length - 1];
    if (netzK.has(k)) return netzK.get(k); const i = netze.length; netzK.set(k, i); netze.push({ v: P.length / 3, i: I.length, p: blob(P), n: blob(N), c: blob(C), u: blob(U), ix: blob(I) }); return i;
  }
  const nm = new THREE.Matrix3(), v = new THREE.Vector3();
  function roh(g, M, map) {
    const A = g.attributes, n = A.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3).fill(1), U = new Float32Array(n * 2); nm.getNormalMatrix(M || new THREE.Matrix4()); if (map) map.updateMatrix();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(A.position, i); if (M) v.applyMatrix4(M); P.set([v.x, v.y, v.z], i * 3); v.fromBufferAttribute(A.normal, i); if (M) v.applyMatrix3(nm).normalize(); N.set([v.x, v.y, v.z], i * 3);
      if (A.color) C.set([A.color.getX(i), A.color.getY(i), A.color.getZ(i)], i * 3); if (A.uv) { let a = A.uv.getX(i), b = A.uv.getY(i); if (map) { const e = map.matrix.elements, x = a * e[0] + b * e[3] + e[6]; b = a * e[1] + b * e[4] + e[7]; a = x; if (map.flipY) b = 1 - b; } U.set([a, b], i * 2); }
    }
    let I; if (g.index) I = Uint32Array.from(g.index.array); else { I = new Uint32Array(n); for (let i = 0; i < n; i++) I[i] = i; } const dr = g.drawRange; if (dr && dr.count !== Infinity) I = I.slice(dr.start, dr.start + dr.count); return { P, N, C, U, I };
  }

  const W = World, L = a => Array.from(a, x => Math.fround(x)), zahl = o => Object.fromEntries(Object.entries(o).filter(([, x]) => typeof x === 'number'));
  /* Gras: dieselben Büschel wie im alten Spiel, je 14-m-Feld fest ausgerechnet */
  const CS = 14, PER = 46, GC = ['#7fae47', '#5f9c40', '#a6b257', '#6aa544'], FC = ['#f5f1e4', '#ffd84a', '#e8553f', '#b48be0'], FL = W.area('field'), frei = (x, z, y) => { const q = W.roadAt(x, z); return !q || q.e > 1.6 || q.y - y > 2.6; };
  const felder = [], B = [], i0 = Math.floor(-W.HALF / CS), i1 = Math.floor(W.HALF / CS); let nG = 0;
  for (let i = i0; i <= i1; i++) for (let j = i0; j <= i1; j++) { const k = (i + 1000) * 4096 + j + 1000, r = rng(k * 7 + 3), a = nG;
    for (let q = 0; q < PER; q++) { const px = (i + r()) * CS, pz = (j + r()) * CS, y = W.terrainY(px, pz), ok = y > 4.1 && y < 72 && W.roadDist(px, pz) > 1.6 && frei(px, pz, y) && !Scheunen.nah(px, pz, 10.5, 1.9) && W.areaDist(FL, px, pz) > .5 && !W.ramps.some(o => Math.abs(px - o.x) < o.R && Math.abs(pz - o.z) < o.R) && noise2(px * .05, pz * .05) + r() * .9 > .1, fl = r() < .05, yaw = r() * TAU, h = ok ? .75 + r() * .9 : 0, f = fl ? 4 + (r() * 4 | 0) : r() * 4 | 0; if (ok) { B.push(px, y - .03, pz, yaw, h, f); nG++; } }
    if (nG > a) felder.push([i, j, a, nG - a]); }
  let grasM = null; const npcM = []; scene.traverse(o => { if (!o.isInstancedMesh) return; if (o.geometry.attributes.glied) { if (o.count > 1) npcM.push(o); } else if (o.count === 121 * PER) grasM = o; });
  const gq = roh(grasM.geometry, null), gras = { CS, felder, d: blob(new Float32Array(B)), n: nG, netz: netz(gq.P, gq.N, gq.C.map(v => v / 1.25), gq.U, gq.I), farben: [...GC, ...FC].map(f => new THREE.Color(f).multiplyScalar(1.25).toArray()) };
  /* Karte: Insel und Meeresbrücke auf einem Bild, 2 m je Bildpunkt */
  const MI = KARTE.miami, KX0 = MI ? -W.HALF : -3300, KX1 = MI ? 3720 : W.HALF, KL = MI ? 0 : (W.HALF - KX0) / 2 - W.HALF, c0 = document.createElement('canvas'); c0.width = (KX1 - KX0) / 2; c0.height = W.HALF; const g0 = c0.getContext('2d'); g0.fillStyle = '#24729c'; g0.fillRect(0, 0, c0.width, c0.height); g0.drawImage(W.mapCanvas(), KL, 0);
  { const R = W.road('meer'), X = x => (x - KX0) / 2, Z = z => (z + W.HALF) / 2; g0.save(); g0.beginPath(); g0.rect(MI ? W.HALF : 0, 0, c0.width - W.HALF, c0.height); g0.clip(); g0.lineJoin = 'round'; for (const [f, b] of [['#8b8674', 6.5], ['#fffdf6', 4]]) { g0.beginPath(); for (let i = 0; i < R.n; i += 3) g0[i ? 'lineTo' : 'moveTo'](X(R.x[i]), Z(R.z[i])); g0.strokeStyle = f; g0.lineWidth = b; g0.stroke(); } g0.restore(); }
  const karte = { x0: KX0, z0: -W.HALF, w: c0.width * 2, h: c0.height * 2, tex: await textur({ image: c0, wrapS: 0, encoding: THREE.sRGBEncoding }) };
  /* Fußgänger */
  const leute = { arten: npcM.map(o => { const q = roh(o.geometry, null), gl = o.geometry.attributes.glied; for (let i = 0; i < gl.count; i++) { q.U[i * 2] = gl.getX(i); q.U[i * 2 + 1] = gl.getY(i); } const A = o.geometry.attributes, f = []; for (let i = 0; i < o.count; i++) { const z = []; for (const n of ['cHaut', 'cOben', 'cUnten', 'cHaar']) z.push(A[n].getX(i), A[n].getY(i), A[n].getZ(i)); f.push(z.map(v => +v.toFixed(4))); } return { netz: netz(q.P, q.N, q.C, q.U, q.I), n: o.count, f }; }), liste: NPC.list.map(p => [p.art, p.nr, +p.gr.toFixed(4), +p.v.toFixed(4)]), X0: STADT.X0, Z0: STADT.Z0, Y: STADT.Y, YS: STADT.YS, i1: STADT.teile[0].i1, j1: STADT.teile[0].j1, sport: MI ? 1 : 0, teile: STADT.teile.map(t => ({ i0: t.i0, j0: t.j0, i1: t.i1, j1: t.j1, g: !MI || t.id === 'downtown' ? t.j0 : t.id === 'beach' ? 14 : 99 })) };
  /* Verkehr: Spuren und Autos (je Art drei Farben) */
  const spuren = Traffic.lanes.map(l => ({ v: l.v, meer: l.meer ? 1 : 0, spitze: l.spitze === undefined ? -1 : l.spitze, ds: l.p.ds, x: L(l.p.x), z: L(l.p.z), tx: L(l.p.tx), tz: L(l.p.tz), k: L(l.p.k) }));
  const ids = ['kei', 'flitzer', 'kitsune', 'bulli', 'kei', 'tengu', 'brocken', 'skyline', 'donner', 'blitz'], hell = ['#f3efe2', '#cfe5dc', '#f3dea6', '#bdd3e6'], cols = ['#e8e6df', '#23272e', '#8fa3ad', '#b3262b', '#1f5fa8', '#d9a514', '#3f7f5f', '#6d4a8a', '#e07a1f', '#5bb7c0'], autos = [], inv = new THREE.Matrix4(), ausg = {};
  if (!MI) for (let v = 0; v < 3; v++) for (let k = 0; k < ids.length; k++) {
    const id = ids[k], c = new Car(id, id === 'kei' ? hell[(k + v * 2 + (k ? 1 : 0)) % 4] : cols[(k * 3 + v * 7 + 1) % cols.length], { neon: '', stripe: id === 'kitsune' ? '#15171b' : null }), mo = c.model; mo.root.position.set(0, 0, 0); mo.root.rotation.set(0, 0, 0); mo.body.position.set(0, 0, 0); mo.body.rotation.set(0, 0, 0); for (const w of mo.wheels) { w.w.rotation.set(0, 0, 0); w.st.rotation.y = 0; } mo.root.updateMatrixWorld(true);
    const a = { id, k, teile: [], raeder: [], p: zahl(c.p), S: zahl(c.S), tief: mo.tief, ton: c.ton || 1 };
    for (const o of mo.body.children) { if (!o.visible || !o.geometry || !o.geometry.attributes.normal || o.material.type.includes('Shader')) { ausg[id + ' ' + (o.material ? o.material.type : o.type)] = 1; continue; } const q = roh(o.geometry, o.matrixWorld, o.material.map); if (!q.I.length) continue; a.teile.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(o.material, 0), heck: o.material === mo.tail ? 1 : 0 }); }
    for (const w of mo.wheels) { const q = roh(w.w.geometry, null, w.w.material.map); a.raeder.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(w.w.material, 0), x: w.st.position.x, y: w.st.position.y, z: w.st.position.z, sturz: w.st.rotation.z }); }
    autos.push(a);
  }
  /* Vergleich: 12 Autos fahren 20 Sekunden allein, Weg und Tempo alle halbe Sekunde */
  NPC.update(0, [], me, { x: -9000, y: 0, z: 0 }, false, false); Traffic.clear(); const list = Traffic.list, TR = Traffic.lanes, start = [], T = [];
  for (let n = 0; n < 12; n++) { const l = MI ? n > 10 ? TR.length - 1 : Math.floor(n * TR.length / 11) : n % TR.length, p = TR[l].p, i = Math.floor(p.n * ((n * .137 + .05) % 1)), a = n % 10, c = new Car(ids[a], '#ffffff', {}), o = { c, L: TR[l], i, stuck: 0, off: 0, ign: 0, such: 1e9 }; c.place(p.x[i], p.z[i], Math.atan2(p.tx[i], p.tz[i])); c.vx = p.tx[i] * o.L.v * .7; c.vz = p.tz[i] * o.L.v * .7; list.push(o); start.push([a, l, i]); }
  const cs = list.map(o => o.c), sp = { x: 0, z: 0, vx: 0, vz: 0 }; for (let s = 0; s < 120 * 20; s++) { Traffic.update(1 / 120, cs, sp); for (const c of cs) { c.step(1 / 120); Phys.statics(c); } Phys.pairs(cs); if (s % 60 === 59) T.push(cs.map(c => [c.x, c.y, c.z, c.yaw, c.speed])); }
  await sch('kopfzwei', JSON.stringify({ tex, mats, netze, gras, karte, leute, spuren, autos })); await sch('datenzwei', new Blob(bl)); await sch('testzwei', JSON.stringify({ start, T }));
  return JSON.stringify({ gras: nG, felder: felder.length, karte: [c0.width, c0.height], leute: leute.arten.map(a => a.n), spuren: spuren.map(s => s.x.length), autos: autos.length, teile: autos.map(a => a.teile.length).join(), tex: tex.length, mats: mats.length, netze: netze.length, MB: pos / 1e6, laut: [Spiel.S.lautT, Spiel.S.lautM], ausg });
})().catch(e => 'FEHLER ' + (e && e.stack || e))