/* Zieht alle Autos mit Tuning-Teilen, Scheunen, Schriften und Vergleichswerte aus dem alten Spiel heraus */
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


  const zahl = o => Object.fromEntries(Object.entries(o).filter(([, x]) => typeof x === 'number')), F32 = a => new Float32Array(a);
  /* zwei Abwandlungen vom alten Autobaukasten: einmal ohne Auspuff, einmal Felgen mit Kennzahlen statt Farben */
  const quelle = await (await fetch('js/cars.js')).text(), bau = (...er) => { let t = quelle; for (const [a, b] of er) { if (t.split(a).length !== 2) throw 'fehlt ' + a; t = t.replace(a, b); } return new Function(t.replace("'use strict';", '').replace('const Cars =', 'return')
    .replace('return { SPECS,', 'return { wheelGeo, tuned, SPECS,'))(); };
  const OA = bau(['of /klein|kante|maul|sky|oni|hako/.test(S.grille) && Q.auspuff < 2 ? [1] : [1, -1]) { part.cyl(.055', 'of []) { part.cyl(.055']);
  const FE = bau(['RM = RADF[farbe] || F0.c', 'RM = [101, 101, 101]'], ["LP = farbe || felge ? (farbe === 2 ? RM : [.62, .64, .67]) : F0.lippe || RM", 'LP = [201, 201, 201]']);
  /* Netz ablegen, zweite Bildkoordinate dazu (Folie für Aufkleber) */
  const leg = (P, N, C, U, U2, I) => { if (!I.length) return -1; const i = netz(F32(P), F32(N), F32(C), F32(U), new Uint32Array(I)); if (U2 && netze[i].u2 === undefined) netze[i].u2 = blob(F32(U2)); return i; };
  const arr = g => ({ P: g.attributes.position ? Array.from(g.attributes.position.array) : [], N: g.attributes.normal ? Array.from(g.attributes.normal.array) : [], C: g.attributes.color ? Array.from(g.attributes.color.array) : [], I: g.index ? Array.from(g.index.array) : [] });
  /* nur die Dreiecke, die in g dazugekommen sind */
  function neu(g, basis) {
    const a = arr(g), b = arr(basis), ecke = (q, t) => { let s = ''; for (let k = 0; k < 3; k++) { const v = q.I[t * 3 + k] * 3; s += q.P[v].toFixed(5) + ',' + q.P[v + 1].toFixed(5) + ',' + q.P[v + 2].toFixed(5) + ','; } return s; }, na = a.I.length / 3, nb = b.I.length / 3, L = na - nb; let t = 0; while (t < nb && ecke(a, t) === ecke(b, t)) t++;
    for (let k = t; k < nb; k++) if (ecke(a, k + L) !== ecke(b, k)) throw 'Rest passt nicht'; const o = { P: [], N: [], C: [], I: [] }, m = new Map(); for (let i = t * 3; i < (t + L) * 3; i++) { const v = a.I[i]; let j = m.get(v); if (j === undefined) { m.set(v, j = o.P.length / 3); for (const k of 'PNC') o[k].push(a[k][v * 3], a[k][v * 3 + 1], a[k][v * 3 + 2]); } o.I.push(j); } return o;
  }
  const lack = q => { const U = []; for (let i = 0; i < q.P.length / 3; i++) { U.push(q.C[i * 3], 0); if (q.C[i * 3] !== q.C[i * 3 + 1]) throw 'Lackfarbe'; } return leg(q.P, q.N, q.P.map(() => 1), U, U.map(() => -1), q.I); };
  const teilN = q => leg(q.P, q.N, q.C, new Array(q.P.length / 3 * 2).fill(0), null, q.I);
  /* Lack mit Folie: Bildkoordinaten der Folie an den gleichen Vierecken */
  function mitFolie(g, kl) {
    const a = arr(g); if (!a.I.length) return -1; const kp = kl.attributes.position.array, ku = kl.attributes.uv.array, M = new Map(), key = (p, o) => { let s = ''; for (let i = 0; i < 12; i++) s += p[o * 3 + i].toFixed(4) + ','; return s; }; for (let v = 0; v < kp.length / 3; v += 4) M.set(key(kp, v), v);
    const n = a.P.length / 3, U = [], U2 = new Array(n * 2).fill(-1); let tr = 0; for (let v = 0; v < n; v++) U.push(a.C[v * 3], 0); for (let v = 0; v + 4 <= n; v++) { const k = M.get(key(a.P, v)); if (k === undefined) continue; for (let i = 0; i < 4; i++) { U2[(v + i) * 2] = ku[(k + i) * 2]; U2[(v + i) * 2 + 1] = 1 - ku[(k + i) * 2 + 1]; } tr++; v += 3; } mitFolie.n += tr; return leg(a.P, a.N, a.P.map(() => 1), U, U2, a.I);
  } mitFolie.n = 0;
  const autos = [], rest = [];
  for (const id of Cars.ORDER) {
    const S = Cars.SPECS[id], a = { id, name: S.name, kanji: S.kanji, info: S.info, stats: S.stats, fund: S.fund || '', streif: S.streif || '', panda: S.panda ? 1 : 0, P: zahl(S), haube: Cars.hood[id], kits: [], spoiler: [], felgen: [] }; mitFolie.n = 0; let nk = 0;
    for (let k = 0; k < 3; k++) {
      const B = OA.geometry(id, { kit: k, spoiler: 1 }), f = Cars.geometry(id, { kit: k, spoiler: 1 }), T = [0, 1, 2].map(x => teilN(neu(Cars.geometry(id, { kit: k, spoiler: 1, auspuff: x }).part, B.part))); nk += B.kleb.attributes.position.count / 4;
      const kF = { ...B.kF }; kF.umriss = kF.umriss.map(q => q.map(v => +v.toFixed(4))); a.kits.push({ lack: mitFolie(B.paint, B.kleb), zweit: mitFolie(B.alt, B.kleb), teil: teilN(arr(B.part)), licht: teilN(arr(B.hl)), heck: teilN(arr(B.tl)), auspuff: T, rad: B.rad, schildV: B.plate.f, schildH: B.plate.r, rx: B.plate.rx || 0, kF });
    }
    if (mitFolie.n !== nk) rest.push(id + ' Folie ' + mitFolie.n + '/' + nk);
    const O = OA.geometry(id, { spoiler: 1 }); for (let v = 0; v < 6; v++) { const B = OA.geometry(id, { spoiler: v }); a.spoiler.push([lack(neu(B.paint, O.paint)), teilN(neu(B.part, O.part))]); for (const k of ['alt', 'hl', 'tl']) if (arr(B[k]).I.length !== arr(O[k]).I.length) rest.push(id + ' Spoiler ' + v + ' ' + k); }
    for (let fe = 0; fe < 6; fe++) { const q = arr(FE.wheelGeo(id, fe, 0)), n = q.P.length / 3, U = [], C = []; for (let i = 0; i < n; i++) { const c = q.C[i * 3], k = c > 200 ? 2 : c > 50 ? 1 : 0; U.push(k, k ? c / (k === 2 ? 201 : 101) : 1); C.push(...(k ? [1, 1, 1] : [q.C[i * 3], q.C[i * 3 + 1], q.C[i * 3 + 2]])); } a.felgen.push(leg(q.P, q.N, C, U, null, q.I)); }
    a.felge = (S.felge && S.felge.c) || (S.clad ? [.09, .095, .1] : [.5, .52, .55]); a.lippe = (S.felge && S.felge.lippe) || a.felge; autos.push(a);
  }
  /* Scheunentore */
  const tore = Scheunen.liste.map(h => h.tor.map(t => { const q = roh(t.e.geometry, null); return { netz: netz(q.P, q.N, q.C, q.U, q.I), x: t.e.position.x, y: t.e.position.y, z: t.e.position.z, s: t.s }; }));
  const stoff = {}; { const c = Spiel.me.model; for (const o of c.body.children) if (o.geometry && o.material.vertexColors && o.material.type === 'MeshStandardMaterial') stoff.teil ??= await material(o.material, 0); for (const o of c.body.children) if (o.geometry && o.material.type === 'MeshStandardMaterial' && !o.material.vertexColors) { if (o.material === c.tail) stoff.heck = await material(o.material, 0); else stoff.licht ??= await material(o.material, 0); } stoff.tor = await material(Scheunen.liste[0].tor[0].e.material, 0); }
  /* Schriften: jedes Zeichen als Abstandsbild (127 = Rand), 72 Punkte hoch */
  const PX = 72, RA = 12, zeichen = [], hZ = new Set(); { const f = (a, b) => { for (let i = a; i <= b; i++) hZ.add(String.fromCodePoint(i)); }; f(32, 126); f(0xC0, 0x17F); f(0x3041, 0x3096); f(0x30A1, 0x30FC); for (const c of decodeURIComponent(document.getElementById('kanji').href.split('text=')[1].split('&')[0])) hZ.add(c); } const er = c => /[\p{Script=Latin}\p{Script=Hiragana}\p{Script=Katakana}ー0-9 .!?&+#'-]/u.test(c);
  const fonts = [`400 ${PX}px ${DELA}`, `italic 700 ${PX}px ${FONT}`, `700 ${PX}px ${FONT}`]; for (const f of fonts) await document.fonts.load(f, 'Abc あア改風'); await document.fonts.ready;
  const cv = document.createElement('canvas'), SU = 3, KW = 150, KH = 130; cv.width = KW * SU; cv.height = KH * SU; const g = cv.getContext('2d', { willReadFrequently: true });
  const edt = (f, n, m) => { const d = new Float32Array(n * m), z = new Float32Array(Math.max(n, m) + 1), v = new Int32Array(Math.max(n, m)), t = new Float32Array(Math.max(n, m)); const ein = (o, st, k) => { for (let i = 0; i < k; i++) t[i] = f[o + i * st]; let q = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let i = 1; i < k; i++) { let s; do { const r = v[q]; s = (t[i] + i * i - t[r] - r * r) / (2 * (i - r)); } while (s <= z[q] && --q > -1); q++; v[q] = i; z[q] = s; z[q + 1] = 1e20; } q = 0; for (let i = 0; i < k; i++) { while (z[q + 1] < i) q++; f[o + i * st] = (i - v[q]) ** 2 + t[v[q]]; } }; for (let x = 0; x < n; x++) ein(x, n, m); for (let y = 0; y < m; y++) ein(y * n, 1, n); return f; };
  for (let k = 0; k < 3; k++) for (const c of hZ) {
    if (!er(c) && !/\p{Script=Han}/u.test(c)) continue; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(SU, 0, 0, SU, 0, 0); g.font = fonts[k]; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#000'; const w = g.measureText(c).width; g.fillText(c, 36, KH / 2); const D = g.getImageData(0, 0, cv.width, cv.height).data, n = cv.width, m = cv.height, a = new Float32Array(n * m), b = new Float32Array(n * m); let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1; for (let i = 0; i < n * m; i++) { const v = D[i * 4 + 3] / 255; a[i] = v > .5 ? 0 : 1e12; b[i] = v > .5 ? 1e12 : 0; if (v > .5) { const x = i % n, y = i / n | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (x1 < 0) { zeichen.push([k, c.codePointAt(0), +(w / PX).toFixed(5), 0, 0, 0, 0, 0]); continue; } edt(a, n, m); edt(b, n, m); const X0 = Math.max(0, Math.floor(x0 / SU) - RA), Y0 = Math.max(0, Math.floor(y0 / SU) - RA), X1 = Math.min(KW, Math.ceil(x1 / SU) + RA + 1), Y1 = Math.min(KH, Math.ceil(y1 / SU) + RA + 1), W = X1 - X0, H = Y1 - Y0, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((Y0 + y) * SU + 1) * n + (X0 + x) * SU + 1, d = (Math.sqrt(b[i]) - Math.sqrt(a[i])) / SU; o[y * W + x] = Math.max(0, Math.min(255, Math.round(127 + d * 10))); }
    zeichen.push([k, c.codePointAt(0), +(w / PX).toFixed(5), blob(o), W, H, X0 - 36, Y0 - KH / 2]);
  }
  /* leeres Kennzeichen (ohne Namen) und das vom Sora zum Vergleich */
  const schild = async t => { const m = Cars.build('skyline', '#fff', { plate: t }), im = m.body.children.map(o => o.material.map).find(x => x && x.image.width === 512).image; const r = await textur({ image: im, wrapS: 0, encoding: THREE.sRGBEncoding }); return r; }; const kenn = [await schild(' '), await schild('Sora'), await schild('Wüstenfuchs 77')];
  /* Vergleich Aufkleber */
  const bild = Kleber.LEER.split(''); for (let i = 0; i < 40; i++) bild[(i % 8) * 48 + i] = String(i % 10); const proben = [[{ m: 1, mf: 2, nr: '7', t: 'Kazejima', tf: 0, s: 0 }, 'skyline'], [{ m: 2, mf: 4, nr: '86', t: '', tf: 2, s: 0 }, 'kitsune'], [{ m: 3, mf: 9, t: 'Sakura さくら', tf: 1, s: 1 }, 'tengu'], [{ m: 4, mf: 7, nr: '330', tf: 1 }, 'blitz'], [{ m: 5, mf: 1, t: 'Rennteam Süd', tf: 4, s: 2 }, 'donner'], [{ m: 6, mf: 0, nr: '1', t: '風', tf: 0 }, 'flitzer'], [{ m: 7, mf: 3 }, 'oni'], [{ m: 8, bild: bild.join(''), t: 'Test', tf: 5 }, 'brocken']], kleb = [];
  for (const [k, id] of proben) { const F = Kleber.folie(), q = Kleber.teil(k); F.zeichne(q, Cars.geometry(id, {}).kF); const im = F.m.map.image; kleb.push({ id, k: q, tex: await textur({ image: im, wrapS: 0, encoding: THREE.sRGBEncoding }) }); F.weg(); }
  /* Vergleich Fahrverhalten: jedes Auto einmal Serie und einmal umgebaut */
  const c0 = Spiel.me, alt = c0.on, fahrt = [], st = World.road('ring'), Z = [[.1, {}], [.45, { motor: 3, turbo: 3, reifen: 3, fahrwerk: 3, bremsen: 3, nitro: 3, tief: 3, kit: 2, auspuff: 2 }], [.7, { motor: 1, turbo: 2, reifen: 1, fahrwerk: 2, bremsen: 1, nitro: 1, tief: 1 }]];
  for (const id of Cars.ORDER) for (const [wo, tune] of Z) { const c = new Car(id, '#ffffff', { tune, player: true }), i = st.n * wo | 0, x = Math.fround(st.x[i]), z = Math.fround(st.z[i]), yaw = Math.atan2(st.tx[i], st.tz[i]); c.hand = true; c.place(x, z, yaw); c.nitro = 1; const r = rng(500 + fahrt.length), E = [], T = []; let e; for (let s = 0; s < 1200; s++) { if (s % 90 === 0) { e = [r() < .88 ? 1 : 0, r() < .12 ? 1 : 0, [-1, 0, 0, 1][r() * 4 | 0], r() < .14 ? 1 : 0, r() < .25 ? 1 : 0]; E.push(e); }
      const h = 1 / 120, t = e[2], ra = (Math.abs(t) < Math.abs(c.steer) || t * c.steer < 0 ? 17 : lerp(9.5, 8, clamp(c.speed / 55, 0, 1))) * (c.p.lenk || 1); c.steer += clamp(t - c.steer, -ra * h, ra * h); Object.assign(c.in, { thr: e[0], brk: e[1], steer: c.steer, hb: !!e[3], nitro: !!e[4] }); c.step(h); Phys.statics(c); if (s % 30 === 29) T.push([c.x, c.y, c.z]); }
    fahrt.push({ id, tune: Cars.teil(tune), x, z, yaw, E, T, p: zahl(c.p), werte: Cars.werte(id, tune), ton: c.ton, tief: c.model.tief }); c.model.dispose(); }
  await sch('kopfdrei', JSON.stringify({ tex, mats, netze, autos, tore, stoff, zeichen, px: PX, kenn, kleb, RAUCH: Cars.RAUCH, NEON: Cars.NEON, PAINT: Cars.PAINT, LEISTUNG: Cars.LEISTUNG, OPTIK: Cars.OPTIK, KFARBEN: Kleber.FARBEN, MUSTER: Kleber.MUSTER, SCHRIFT: Kleber.SCHRIFT, werk: City.WERK })); await sch('datendrei', new Blob(bl)); await sch('testdrei', JSON.stringify(fahrt));
  return JSON.stringify({ autos: autos.length, netze: netze.length, mats: mats.length, stoff, zeichen: zeichen.length, tex: tex.map(t => [t.w, t.h]), MB: pos / 1e6, rest, spoiler: autos.map(a => a.id + ':' + a.spoiler.map(q => q.map(v => v < 0 ? 0 : 1).join('')).join(' ')), tore: tore.length, nass: Wetter.nass });
})().catch(e => 'FEHLER ' + (e && e.stack || e))
