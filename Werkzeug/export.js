/* Zieht Insel, Auto, Fahrdaten und Vergleichsmessungen aus dem alten Spiel (Browser) heraus */
(async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await warte(200); await warte(400); Neues.zu();
  Spiel.hot.KeyT(); if (Spiel.S.zeit !== 'tag') for (let i = 0; i < 4 && Spiel.S.zeit !== 'tag'; i++) Spiel.hot.KeyT(); for (let i = 0; i < 4 && Spiel.S.wetter !== 'sonne'; i++) Spiel.hot.KeyY();
  document.getElementById('goFree').click(); await warte(1200); for (let i = 0; i < 30; i++) Spiel.advance(1 / 30); Spiel.setPause(true); Spiel.test = true;
  const sch = async (n, b) => { const r = await fetch('/' + n + (KARTE.miami ? 'mi' : 'in'), { method: 'POST', body: b }); if (!r.ok) throw n; };
  const bl = []; let pos = 0; const blob = a => { const o = pos, u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); bl.push(u.slice()); pos += u.length; const p = (4 - pos % 4) % 4; if (p) { bl.push(new Uint8Array(p)); pos += p; } return o; };
  const MI = KARTE.miami; const me = Spiel.me, scene = Spiel.scene; scene.updateMatrixWorld(true);
  /* was nachts leuchtet: Stärke am Tag und in der Nacht je Stoff. 1 Fenster, 2 Schilder, 3 Neonschilder, 4 Scheinwerfer, 5 Lampions, 6 Tafeln vom Autotreffen, 7 Leinwände, 8 Phönix */
  const NA = new Map(), NI = m => { const q = NA.get(m); if (!q) return 0; const g = (a, b) => Math.abs(q.tag - a) < .02 && Math.abs(q.nacht - b) < .02; if (m.onBeforeCompile && /uN/.test(m.onBeforeCompile.toString())) return 5; return m.emissive ? (g(0, 1) ? 1 : g(0, .3) ? 2 : g(.1, 1) || g(.14, 1) ? 3 : g(.55, 2.35) ? 4 : g(.12, .75) ? 8 : 0) : g(.82, 1.15) ? 6 : g(.82, 1) || g(.85, 1) ? 7 : 0; };
  for (const z of ['nacht', 'tag']) { Env.set(z); scene.traverse(o => { const m = o.material; if (!m || Array.isArray(m)) return; if (!NA.has(m)) NA.set(m, {}); NA.get(m)[z] = m.emissive ? m.emissiveIntensity : m.color ? m.color.r : 0; }); }
  const tex = [], texK = new Map(), mats = [], matK = new Map(), netze = [], netzK = new Map(), teile = [], raus = [];
  async function textur(t) {
    if (texK.has(t.image)) return texK.get(t.image); const im = t.image; let c = im;
    if (im.data && !im.getContext) return -1; if (!c.toBlob) { c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); }
    const i = tex.length; texK.set(im, i); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let alpha = 0; for (let k = 3; k < d.length; k += 4) if (d[k] < 250) { alpha = 1; break; }
    tex.push({ w: c.width, h: c.height, off: blob(d), wdh: t.wrapS === THREE.RepeatWrapping ? 1 : 0, srgb: t.encoding === THREE.sRGBEncoding ? 1 : 0, alpha }); return i;
  }
  async function material(m, inst, anim) {
    const o = { art: m.type.replace('Mesh', '').replace('Material', ''), farbe: m.color ? m.color.toArray() : [1, 1, 1], vc: m.vertexColors ? 1 : 0, tex: m.map ? await textur(m.map) : -1, tr: m.transparent ? 1 : 0, at: m.alphaTest || 0, zwei: m.side === THREE.DoubleSide ? 1 : 0, op: m.opacity, add: m.blending === THREE.AdditiveBlending ? 1 : 0, rau: m.roughness ?? 1, met: m.metalness ?? 0, klar: m.clearcoat || 0, leucht: m.emissive ? m.emissive.clone().multiplyScalar(m.emissiveIntensity).toArray() : [0, 0, 0], leuchtTex: m.emissiveMap ? 1 : 0, inst, wind: anim ? 1 : 0, nass: m.customProgramCacheKey && m.customProgramCacheKey() === 'nass' ? (m.defines && m.defines.WIESE ? 2 : 1) : 0, ni: NI(m), em: m.emissiveMap && m.emissiveMap !== m.map ? await textur(m.emissiveMap) : -1 };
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
  const dynM = new Map(); for (const k in Dyn.types) if (Dyn.types[k].mesh) dynM.set(Dyn.types[k].mesh, k);
  const fernO = new Map(Fern.liste.map(q => [q[0], q[3]])), autos = new Set([...Spiel.cars.map(c => c.model.root), ...Scheunen.liste.flatMap(h => [h.auto.root, h.ring, ...h.tor.map(t => t.e)])]), dyn = {}, feld = new Map(), ZELLE = 180;
  async function geh(o, sicht, weit = 0) {
    if (autos.has(o)) return; if (MI && fernO.has(o)) weit = (w => w <= 600 ? Math.ceil(w / 100) * 100 : Math.ceil(w / 400) * 400)(fernO.get(o)); sicht = sicht && (o.visible || fernO.has(o));
    if (o.geometry && sicht) {
      const m = o.material, A = o.geometry.attributes, grund = !o.isMesh ? o.type : Array.isArray(m) ? 'viele' : m.type.includes('Shader') && !A.hh ? 'Shader' : A.glied ? 'NPC' : m.type.includes('Basic') && !m.map && m.transparent ? 'Schatten' : (MI ? o.isInstancedMesh && o.count === 5566 : o.count > 3000) ? 'Gras' : o.isInstancedMesh && !(MI && fernO.has(o)) && o.count === Props.stars.length && m.type.includes('Standard') ? 'Sterne' : !A.normal ? 'ohneNormale' : '';
      if (grund) raus.push(grund + ' ' + (o.geometry.index ? o.geometry.index.count : 0)); else {
        const wind = /uT\*1\.3/.test(m.onBeforeCompile ? m.onBeforeCompile.toString() : '');
        if (A.hh) { // Fuji: Farben fest einrechnen
          const q = roh(o.geometry, o.matrixWorld), n = q.P.length / 3, be = new THREE.Color('#6f93bd'), sn = new THREE.Color('#ffffff'), c = new THREE.Color(); for (let i = 0; i < n; i++) { const y = A.hh.getX(i), a = Math.atan2(A.position.getZ(i), A.position.getX(i)), z = Math.sin(a * 13) * .5 + Math.sin(a * 29 + 1) * .32 + Math.sin(a * 53 + 2) * .18; c.copy(be).lerp(sn, smooth(-.012, .012, y - .5 - .085 * z)); q.C.set(c.toArray(), i * 3); }
          teile.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), 0), fern: 1 });
        } else if (o.isInstancedMesh) {
          const q = roh(o.geometry, null, m.map), id = netz(q.P, q.N, q.C, q.U, q.I), n = o.count, X = new Float32Array(n * 16), F = new Float32Array(n * 3).fill(1), M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); X.set(M.elements, i * 16); if (o.instanceColor) F.set([o.instanceColor.getX(i), o.instanceColor.getY(i), o.instanceColor.getZ(i)], i * 3); }
          const T = { netz: id, mat: await material(m, o.instanceColor ? 1 : 0, wind), n, X, F, ic: o.instanceColor ? 1 : 0 }; if (dynM.has(o)) { T.dyn = dynM.get(o); teile.push(T); } else { if (weit) T.weit = weit; const k = MI ? o.uuid : id + '|' + T.mat, a = feld.get(k); if (a) a.push(T); else feld.set(k, [T]); }
        } else {
          const q = roh(o.geometry, o.matrixWorld, m.map), mi = await material(m, 0, 0), wo = new Map();
          for (let i = 0; i < q.I.length; i += 3) { const a = q.I[i], b = q.I[i + 1], c = q.I[i + 2], x = (q.P[a * 3] + q.P[b * 3] + q.P[c * 3]) / 3, z = (q.P[a * 3 + 2] + q.P[b * 3 + 2] + q.P[c * 3 + 2]) / 3, k = 'm' + mi + '|' + weit + '|' + Math.floor(x / ZELLE) + '|' + Math.floor(z / ZELLE); let s = wo.get(k); if (!s) wo.set(k, s = []); s.push(a, b, c); }
          for (const [k, L] of wo) { let F = feld.get(k); if (!F) feld.set(k, F = { mi, weit, P: [], N: [], C: [], U: [], I: [] }); const um = new Map(); for (const a of L) { let j = um.get(a); if (j === undefined) { j = F.P.length / 3; um.set(a, j); F.P.push(q.P[a * 3], q.P[a * 3 + 1], q.P[a * 3 + 2]); F.N.push(q.N[a * 3], q.N[a * 3 + 1], q.N[a * 3 + 2]); F.C.push(q.C[a * 3], q.C[a * 3 + 1], q.C[a * 3 + 2]); F.U.push(q.U[a * 2], q.U[a * 2 + 1]); } F.I.push(j); } }
        }
      }
    }
    for (const c of o.children) await geh(c, sicht, weit);
  }
  /* ---------- was sich bewegt: wird einzeln abgelegt, die Bewegung rechnet das neue Spiel selbst ---------- */
  const bew = [], kl = o => o.isInstancedMesh ? Array.from(o.instanceMatrix.array) : [o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z], anders = (a, b) => a.some((v, i) => Math.abs(v - b[i]) > 1e-7), alleO = []; scene.traverse(o => alleO.push(o));
  const regt = (f, a, b) => { f(a); const v = alleO.map(kl); f(b); return alleO.filter((o, i) => !o.isLight && anders(v[i], kl(o))); }, T4 = [0, 3.7, 47, 1234.5]; let nr = {};
  const welt4 = o => { o.updateMatrixWorld(true); if (!o.isInstancedMesh) return o.matrixWorld.toArray(); const r = [], M = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.premultiply(o.matrixWorld); r.push(...M.elements); } return r; };
  const neuB = (art, o, P, probe) => { bew.push({ art, o, P, i: nr[art] = (nr[art] ?? -1) + 1, probe }); autos.add(o); };
  for (const f of Props.intern.anim) {
    const s = f.toString(), g = t => f(t, 0); if (s.includes('schlag += dt')) { // Glocke: Ablauf nach dem Läuten
      f(0, 100); if (!Gipfel.laeuten()) throw 'Glocke'; const S = [[10, .3], [11, .35], [12, 1], [20, 15]], O = regt(t => f(t, 0), 1, 2); Gipfel.laeuten(); const alt = alleO.map(kl); f(0, 0); const d = [[], [], []], Z = alleO.filter(o => o.isInstancedMesh && o.count === 90 && o.material.type === 'MeshBasicMaterial'), him = Z[0]; if (Z.length !== 1) throw 'Himmel ' + Z.length;
      f(0, 100); Gipfel.laeuten(); f(0, .45); const a = alleO.map(kl); f(0, .6); const M = alleO.filter((o, i) => o.isMesh && !o.isInstancedMesh && anders(a[i], kl(o))), glo = M.find(o => Math.abs(o.rotation.x) > 1e-6), bal = M.find(o => o !== glo); if (M.length !== 2) throw 'Glocke ' + M.length;
      f(0, 200); Gipfel.laeuten(); let s0 = 0; for (const [t, dt] of S) { f(t, dt); s0 += dt; [glo, bal, him].forEach((o, i) => d[i].push({ t, s: s0, m: welt4(o) })); } f(0, 300);
      const r = rng(808), n = 90, L = []; for (let i = 0; i < n; i++) { const a = r() * TAU, R = 5 + r() * 19; L.push(Math.cos(a) * R, Math.sin(a) * R, .8 + i / n * 11 * (.6 + .4 * r()), 2.1 + r() * 1.7, .75 + r() * .6, r() * 9); }
      neuB('glocke', glo, [...glo.position.toArray(), Gipfel.platz.x, Gipfel.platz.z, Gipfel.platz.r], d[0]); neuB('balken', bal, bal.position.toArray(), d[1]); neuB('himmel', him, [Gipfel.platz.x, World.terrainY(Gipfel.platz.x, Gipfel.platz.z), World.MTN.z, ...L], d[2]); continue;
    }
    if (s.includes('1.8 + i')) { const O = regt(g, 1, 2); if (O.length !== 1) throw 'Stern'; neuB('stern', O[0], Props.stars.flatMap(q => [q.x, q.y, q.z]), T4.map(t => (g(t), { t, m: welt4(O[0]) }))); continue; }
    const O = regt(g, 1, 2), art = s.includes('.9 + o') ? ['windrad'] : s.includes('wheel.rotation.z') ? ['rad', 'gondel'] : s.includes('t * .05 + i') ? ['ballon'] : s.includes('t * .8 + i') ? ['boot'] : s.includes('t * .23) + .22') ? ['phoenix'] : s.includes('NEIG') ? ['linse'] : s.includes('t * .045') ? ['jet'] : s.includes('t * .12') ? ['mrad', 'mgondel'] : null; if (!art) throw 'unbekannt ' + s.slice(0, 200);
    for (const o of O) {
      if (art[0] === 'linse' && !(o.isMesh && o.material.type === 'MeshLambertMaterial')) continue; g(0); const p = o.position.toArray(), a = o.isInstancedMesh ? art[1] : art[0]; let P = p, L = [o]; if (o.type === 'Group') L = o.children.slice(0, a === 'mrad' ? 1 : 9); if (a === 'mrad') autos.add(o.children[1]);
      const i = nr[a] === undefined ? 0 : nr[a] + 1; if (a === 'windrad') P = [...p, o.rotation.z]; if (a === 'boot') P = [...p, o.rotation.y - Math.sin(i) * .3]; if (a === 'ballon') P = [p[0] - Math.sin(i) * 26, p[1] - Math.sin(i * 2) * 5, p[2] - Math.cos(i) * 26, o.scale.x]; if (a === 'phoenix') P = [...p, o.scale.x];
      if (a === 'gondel' || a === 'mgondel') { const e = welt4(o), n = o.count; P = [0, 1, 2].map(k => { let s = 0; for (let q = 0; q < n; q++) s += e[q * 16 + 12 + k]; return s / n; }); P.push(a === 'gondel' ? 14 : 22); }
      for (const q of L) neuB(a, q, P, T4.map(t => (g(t), { t, m: welt4(q) })));
    }
  }
  { // Winkekatzen und Koi: eigene Uhr
    let ts = []; const si = Math.sin, sv = { dt: 0 }, uhr = () => { ts = []; Math.sin = x => { ts.push(x); return si(x); }; Japan.update(0, Spiel.cam, 720, 1e7, 1e7); Math.sin = si; return ts.length ? ts[0] / 2.6 : -1; };
    if (uhr() >= 0) { let kx = 0, kz = 0; const zu = t => Japan.update(t - uhr(), Spiel.cam, 720, kx, kz), koiO = alleO.find(o => o.isInstancedMesh && o.count === 9 && o.material.side === 2 && o.material.type === 'MeshLambertMaterial' && o.instanceColor); for (const o of regt(zu, 1, 2).filter(o => !o.isInstancedMesh && o.isMesh)) neuB('pfote', o, [...o.position.toArray(), o.rotation.z], T4.map(t => (zu(t), { t, m: welt4(o) })));
      if (!koiO) throw "Koi fehlt"; { let gef = null; for (let a = -900; a <= 900 && !gef; a += 200) for (let b = -900; b <= 900 && !gef; b += 200) { kx = a; kz = b; zu(1); const v = kl(koiO); zu(2); if (anders(v, kl(koiO))) gef = [a, b]; } if (!gef) throw 'Koi'; const at = (i, t) => { const w = t * (.22 + i % 3 * .07) * (i % 2 ? 1 : -1) + i * 1.7, R = 2.6 + i % 4 * 1.25 + Math.sin(t * .4 + i) * .5; return [Math.cos(w) * R, Math.sin(w) * R]; }; zu(0); const e = welt4(koiO), q = at(0, 0); neuB('koi', koiO, [e[12] - q[0], e[13], e[14] - q[1]], T4.map(t => (zu(t), { t, m: welt4(koiO) }))); } }
  }
  neuB('ball', Spiel.ball.mesh, [Props.ball.x, Props.ball.z, Props.ball.r], []);
  const leinM = (() => { let m = null; scene.traverse(o => { const q = o.material; if (q && q.map && q.type === 'MeshBasicMaterial' && q.map.image && q.map.image.width === 512 && q.map.image.height === 288 && !q.map.generateMipmaps) m = o; }); return m; })();
  let leinC = null; if (leinM) { leinM.geometry.computeBoundingSphere(); const c = leinM.geometry.boundingSphere.center; leinC = document.createElement('canvas'); leinC.width = 1024; leinC.height = 576; const g = leinC.getContext('2d'); for (let i = 0; i < 4; i++) { Japan.update(4.7, Spiel.cam, 720, c.x, c.z); Japan.update(.6, Spiel.cam, 720, c.x, c.z); g.drawImage(leinM.material.map.image, i % 2 * 512, (i >> 1) * 288); } }
  await geh(scene, true);
  for (const [k, F] of feld) if (Array.isArray(F)) { const n = F.reduce((s, t) => s + t.n, 0), X = new Float32Array(n * 16), C = new Float32Array(n * 3); let i = 0; for (const t of F) { X.set(t.X, i * 16); C.set(t.F, i * 3); i += t.n; } teile.push({ netz: F[0].netz, mat: F[0].mat, n, X, F: C, ic: F[0].ic, weit: F[0].weit }); } else teile.push({ netz: netz(new Float32Array(F.P), new Float32Array(F.N), new Float32Array(F.C), new Float32Array(F.U), new Uint32Array(F.I)), mat: F.mi, weit: F.weit || undefined });
  for (const t of teile) if (t.n) { t.x = blob(t.X); t.f = blob(t.F); delete t.X; delete t.F; }
  /* Bewegtes ablegen */
  const bewegt = [], bprobe = []; for (const b of bew) { const o = b.o, q = roh(o.geometry, null, o.material.map), e = { art: b.art, i: b.i, netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(o.material, o.instanceColor ? 1 : 0), P: b.P, n: o.isInstancedMesh ? o.count : 1, s: o.castShadow ? 1 : 0 }; if (o.instanceColor) e.F = Array.from(o.instanceColor.array); bprobe.push({ art: b.art, i: b.i, nr: bewegt.length, probe: b.probe }); bewegt.push(e); }
  let bluete = []; if (Japan.nahe) for (let i = -90; i < 90; i++) for (let j = -90; j < 90; j++) { const v = Japan.nahe((i + .5) * 22, (j + .5) * 22); if (v > 0) bluete.push([i, j, +v.toFixed(4)]); }
  let lein = null; if (leinC) { const i = tex.length; tex.push({ w: 1024, h: 576, off: blob(leinC.getContext('2d').getImageData(0, 0, 1024, 576).data), wdh: 0, srgb: 1, alpha: 0 }); const m = await material(leinM.material, 0); mats[m].tex = i; mats[m].ni = 9; lein = m; }
  /* Umwerfbares */
  const dl = []; for (const k in Dyn.types) { const T = Dyn.types[k]; if (T.list.length) dl.push({ name: k, r: T.r, loss: T.loss, up: T.up, fly: T.fly || 0, rest: T.rest || 0, spin: T.spin || 1, hauf: T.stack !== undefined || T.name === 'kiste' || T.name === 'fass' ? 1 : 0, o: T.list.map(o => [o.x, o.y, o.z, o.yaw, o.s]) }); }
  /* Sora */
  const c = me, mo = c.model, wm = [], inv = new THREE.Matrix4(); mo.root.position.set(0, 0, 0); mo.root.rotation.set(0, 0, 0); mo.body.position.set(0, 0, 0); mo.body.rotation.set(0, 0, 0); for (const w of mo.wheels) { w.w.rotation.set(0, 0, 0); w.st.rotation.y = 0; } mo.root.updateMatrixWorld(true);
  const auto = { teile: [], raeder: [] }; for (const o of mo.body.children) { if (!o.visible || !o.geometry) continue; const q = roh(o.geometry, o.matrixWorld, o.material.map); auto.teile.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(o.material, 0), heck: o.material === mo.tail ? 1 : 0 }); }
  for (const w of mo.wheels) { inv.copy(w.st.matrixWorld).invert(); const q = roh(w.w.geometry, null, w.w.material.map); auto.raeder.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(w.w.material, 0), x: w.st.position.x, y: w.st.position.y, z: w.st.position.z, sturz: w.st.rotation.z }); }
  const zahl = o => Object.fromEntries(Object.entries(o).filter(([, x]) => typeof x === 'number')); auto.p = zahl(c.p); auto.S = zahl(c.S); auto.tief = mo.tief; auto.haube = Cars.hood[c.id];
  /* Fahrwelt */
  const L = a => Array.from(a, x => Math.fround(x)), col = [...new Set([...Col.grid.m.values()].flat())].filter(o => !o.g), W = World;
  const welt = { N: W.N, CELL: W.CELL, HALF: W.HALF, H: blob(W.H), AREAS: W.AREAS.filter(a => a.surf).map(a => ({ id: a.id, x: a.x, z: a.z, hw: a.hw, hd: a.hd, h: a.h, gitter: a.gitter ? 1 : 0 })), X0: STADT.X0, Z0: STADT.Z0,
    roads: W.roads.map(r => ({ name: r.name, n: r.n, zu: r.closed ? 1 : 0, w: r.w, prio: r.prio, br: r.br, x: L(r.x), z: L(r.z), y: L(r.y), tx: L(r.tx), tz: L(r.tz) })), trichter: W.muendungen.map(m => ({ x: m.x, z: m.z, R: m.R, NA: m.NA, NB: m.NB, g: m.g.flat(2) })),
    rampen: W.ramps.map(r => ({ x: r.x, z: r.z, yaw: r.yaw, w: r.w, l: r.l, y0: r.y0, y1: r.y1, p: r.p, top: r.top || 0, ab: r.ab, R: r.R, holz: r.wood ? 1 : 0 })), col: col.map(o => [o.t, ...(o.t === 0 ? [o.x, o.z, o.r, o.top, 0, 0] : o.t === 1 ? [o.x, o.z, o.hx, o.hz, o.c, o.s, o.top] : [o.x1, o.z1, o.x2, o.z2, o.r, o.top]), o.bot === undefined ? -1e9 : o.bot]) };
  welt.werk = City.WERK; welt.scheunen = Scheunen.liste.map(h => ({ id: h.id, x: h.x, y: h.y, z: h.z, yaw: h.yaw, kreis: h.kreis, riegel: col.indexOf(h.riegel), stand: col.indexOf(h.stand) }));
  welt.miami = MI ? 1 : 0; if (MI) welt.start = [Miami.START.x, Miami.START.z, Miami.START.yaw]; else { const R = W.road('ring'), i = R.b0 - 24; welt.start = [R.x[i] - R.tz[i] * 3.2, R.z[i] + R.tx[i] * 3.2, Math.atan2(R.tx[i], R.tz[i])]; }
  const tore = []; for (const h of Scheunen.liste) for (const t of h.tor) { const q = roh(t.e.geometry, null); tore.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(t.e.material, 0), x: t.e.position.x, y: t.e.position.y, z: t.e.position.z, s: t.s }); }
  /* Vergleich 1: Bodenhöhe an vielen Stellen; Vergleich 2: Testfahrten Schritt für Schritt */
  const r = rng(4711), bod = []; for (let i = 0; i < 12000; i++) { let x, z; if (i % 2) { const q = W.roads[r() * W.roads.length | 0], k = r() * q.n | 0; x = q.x[k] + (r() - .5) * 24; z = q.z[k] + (r() - .5) * 24; } else { x = (r() - .5) * (MI ? 3300 : 1700); z = (r() - .5) * (MI ? 3300 : 1700); } x = Math.fround(x); z = Math.fround(z); const g = W.ground(x, z); bod.push([x, z, g.y, g.s, g.by, g.st ? 1 : 0]); } for (const q of W.ramps) for (let k = 0; k < 60; k++) { const x = Math.fround(q.x + (r() - .5) * q.R * 2), z = Math.fround(q.z + (r() - .5) * q.R * 2), g = W.ground(x, z); bod.push([x, z, g.y, g.s, g.by, g.st ? 1 : 0]); }
  const fahrt = []; const orte = [['Start', ...welt.start]]; for (const q of W.roads) { const k = q.n * .4 | 0; orte.push([q.name, q.x[k], q.z[k], Math.atan2(q.tx[k], q.tz[k])]); } for (const q of W.ramps.slice(0, 6)) orte.push(['Rampe', q.x - Math.sin(q.yaw) * (q.l / 2 + 40), q.z - Math.cos(q.yaw) * (q.l / 2 + 40), q.yaw]);
  c.hand = true; c.not = 0; const mess = me => [me.x, me.y, me.z, me.yaw, me.vx, me.vy, me.vz, me.pitch, me.roll, me.dr, me.gr ? 1 : 0]; const alt = c.on; c.on = {};
  for (const [name, x, z, yaw] of orte) { c.place(x, z, yaw); c.nitro = 1; const rr = rng(77 + fahrt.length), T = [], E = []; let e = null; for (let i = 0; i < 120 * 14; i++) { if (i % 90 === 0) { e = name === 'Rampe' && i < 500 ? [1, 0, 0, 0, i > 100 ? 1 : 0] : [rr() < .85 ? 1 : 0, rr() < .15 ? 1 : 0, [-1, 0, 0, 1][rr() * 4 | 0], rr() < .16 ? 1 : 0, rr() < .25 ? 1 : 0]; E.push(e); }
      const h = 1 / 120, t = e[2], ra = (Math.abs(t) < Math.abs(c.steer) || t * c.steer < 0 ? 17 : lerp(9.5, 8, clamp(c.speed / 55, 0, 1))) * (c.p.lenk || 1); c.steer += clamp(t - c.steer, -ra * h, ra * h); Object.assign(c.in, { thr: e[0], brk: e[1], steer: c.steer, hb: !!e[3], nitro: !!e[4] }); c.step(h); Phys.statics(c); if (i % 30 === 29) T.push(mess(c)); } fahrt.push({ name, x, z, yaw, E, T }); }
  c.on = alt; const kopf = { tex, mats, netze, teile, dyn: dl, auto, welt, tore, bewegt, bluete }; await sch('bewegtjson', JSON.stringify(bprobe)); await sch('kopfjson', JSON.stringify(kopf)); await sch('datenbin', new Blob(bl)); await sch('testjson', JSON.stringify({ bod, fahrt, nass: Wetter.nass }));
  const zz = {}; raus.forEach(x => { x = x.split(' ')[0]; zz[x] = (zz[x] || 0) + 1; }); return JSON.stringify({ tex: tex.length, mats: mats.length, netze: netze.length, teile: teile.length, inst: teile.reduce((s, t) => s + (t.n || 0), 0), dreiecke: teile.reduce((s, t) => s + netze[t.netz].i / 3 * (t.n || 1), 0) | 0, MB: pos / 1e6, dyn: dl.length, col: col.length, auto: auto.teile.length, zeit: Spiel.S.zeit, nass: Wetter.nass, raus: zz, fahrt: fahrt.length, bewegt: bewegt.map(b => b.art + b.i + (b.n > 1 ? 'x' + b.n : '')).join(' '), bluete: bluete.length, lein });
})().catch(e => 'FEHLER ' + (e && e.stack || e))
