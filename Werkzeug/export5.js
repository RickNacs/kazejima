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

  /* ---------- Strecken ---------- */
  const F = a => Array.from(a, Math.fround), strecken = Tracks.list.map(t => ({ id: t.id, name: t.name, text: t.text, drift: t.drift ? 1 : 0, w: t.w, laps: t.laps, start: t.start, n: t.n, ds: t.path.ds, len: t.path.len, x: F(t.path.x), y: F(t.path.y), z: F(t.path.z), tx: F(t.path.tx), tz: F(t.path.tz), k: F(t.path.k), off: F(t.off), lk: F(t.lk) }));
  const drift = { grenzen: Drift.grenzen(), platz: Drift.platz(), teile: Drift.TEILE.map(q => q[0]), medaillen: Drift.MEDAILLEN };
  const gcol = [...new Set([...Col.grid.m.values()].flat())].filter(o => o.g).map(o => ({ g: o.g, o: [o.t, ...(o.t === 0 ? [o.x, o.z, o.r, o.top, 0, 0] : o.t === 1 ? [o.x, o.z, o.hx, o.hz, o.c, o.s, o.top] : [o.x1, o.z1, o.x2, o.z2, o.r, o.top]), o.bot === undefined ? -1e9 : o.bot] }));
  const gruppen = {}; for (const t of Tracks.list) { t.group.updateMatrixWorld(true); const L = gruppen[t.id] = []; for (const o of t.group.children) { const q = roh(o.geometry, o.matrixWorld, o.material.map); if (!q.I.length) continue; L.push({ netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(o.material, 0) }); } }
  /* ---------- Vergleichsrennen: sechs Computerfahrer ---------- */
  const spiel = await (await fetch('js/game.js')).text(), hol = (a, e) => { const i = spiel.indexOf(a), j = spiel.indexOf(e, i); if (i < 0 || j < 0) throw 'fehlt ' + a; return spiel.slice(i, j); };
  const IDS = ['kitsune', 'tengu', 'blitz', 'oni', 'brocken', 'skyline'], basis = (() => { const a = Cars.SPECS.skyline, b = Cars.tuned('skyline', { motor: 2, reifen: 2 }), o = {}; for (const k of ['top', 'acc', 'grip', 'brake', 'turnR']) o[k] = (a[k] + b[k]) / 2; return o; })();
  const grid = (c, t, k) => { const p = t.path, f = (t.start - (5 + k * 7) / p.ds + p.n) % p.n, i = Math.floor(f), u = f - i, j = (i + 1) % p.n, l = k % 2 ? -2.9 : 2.9; c.place(lerp(p.x[i], p.x[j], u) + p.tz[i] * l, lerp(p.z[i], p.z[j], u) - p.tx[i] * l, Math.atan2(p.tx[i], p.tz[i])); return i; };
  const eintrag = (c, a, i, t, k, w) => { let cnt = i - t.start; if (cnt > t.n / 2) cnt -= t.n; return { c, a, i, last: i, cnt, pr: cnt, done: 0, t0: 0, best: 0, fin: 0, wait: w, spread: (k - 2) * 9, good: i, lost: 0 }; };
  const zaehl = (R, h) => { const t = R.t, p = t.path, n = t.n; R.time += h; for (const e of R.list) { const c = e.c, i = e.i = e.a ? e.a.i : follow(p, c.x, c.z, e.i); let d = i - e.last; if (d > n / 2) d -= n; else if (d < -n / 2) d += n; e.cnt += d; e.last = i; e.pr = e.cnt + ((c.x - p.x[i]) * p.tx[i] + (c.z - p.z[i]) * p.tz[i]) / p.ds; if (e.fin) continue; if (e.pr >= (e.done + 1) * n) { const v = R.time - e.t0; e.t0 = R.time; e.done++; if (!e.best || v < e.best) e.best = v; if (e.done >= R.laps) e.fin = R.time; } } };
  const MI = KARTE.miami, ds = Phys.dyn, rennen = []; for (const [id, level, sek] of MI ? [['mtrack', 1, 60], ['mring', 2, 70], ['mcity', 0, 70]] : [['track', 1, 60], ['ring', 2, 70], ['city', 0, 70]]) {
    const t = Tracks.get(id), R = { t, laps: 1, level, list: [], time: 0 }, sk = [.12, .5, .95][level], W = [.3, .1, .5, .2, .4, 0]; Col.group = id;
    for (let k = 0; k < 6; k++) { const c = new Car(IDS[k], '#ffffff', { player: k === 5 }), i = grid(c, t, k); if (k === 5) c.hand = false; const a = new Racer(c, t, { base: basis, skill: clamp(sk + (2 - k) * .06, 0, 1) }); a.i = i; a.wob = k * 1.5; R.list.push(eintrag(c, a, i, t, k, W[k])); }
    const m = R.list[5], cars = [m.c, ...R.list.slice(0, 5).map(e => e.c)], T = [], z = Geist.schreiber(false, 0);
    for (let s = 0; s < sek * 120; s++) {
      for (const e of R.list) e.a.update(1 / 120, cars, R.time > e.wait); for (const c of cars) { c.step(1 / 120); Phys.statics(c); } Phys.pairs(cars); R.time += 0; zaehl(R, 1 / 120); Geist.schreiben(z, R.time, m.c, 0);
      if (s % 2) { const p = t.path, [f0, f1, lo, hi] = [[.67, .0022, .52, .88], [.9, .0017, .75, 1.02], [1.025, .0011, .955, 1.085]][level]; for (const e of R.list) if (e !== m) { const g = (m.pr - e.pr) * p.ds + e.spread; e.a.f = m.fin ? f0 : clamp(f0 + g * f1, lo, hi); if (e.fin) e.a.f = .8; } }
      if (s % 60 === 59) T.push(R.list.map(e => [e.c.x, e.c.y, e.c.z, e.pr, e.done]));
    }
    const D0 = Array.from(z.d.subarray(0, z.n * 7)), sch0 = localStorage.getItem(Geist.key(t, 97)); Geist.fertig(z, t, 97, R.time, 0, { id: 'skyline', farbe: '#0b5fc4', tune: {} }); const g = Geist.laden(scene, t, 97), S = []; for (let q = 0; q < 200; q++) { const zeit = q * sek / 200, pr = -5 + q * (m.pr + 4) / 200, st = g.stand(pr, zeit); g.stell(zeit, m.c, true); S.push([zeit, pr, st ? st.s : null, st ? st.p : null, g.x, g.y, g.z]); } g.weg(); if (sch0 === null) localStorage.removeItem(Geist.key(t, 97));
    rennen.push({ id, level, wait: W, basis, sk, ids: IDS, T, ende: R.list.map(e => [e.done, e.best, e.fin]), geist: { a: z.a, n: z.n, d: D0, S } }); for (const e of R.list) e.c.model.dispose();
  }
  /* Driftpunkte auf dem Momiji-Pass: ein Computerfahrer, der alle paar Sekunden die Handbremse zieht */
  const pass = (() => {
    const t = Tracks.get(Drift.id), c = new Car('oni', '#ffffff', { player: true }), i = grid(c, t, 0), a = new Racer(c, t, { base: basis, skill: .9 }), R = { t, laps: 2, list: [], time: 0, punkte: [0, 0, 0, 0], teil: -1 }; Col.group = Drift.id; c.hand = true; a.i = i; a.wob = 0; const m = R.me = eintrag(c, a, i, t, 0, 0); R.list.push(m);
    const D = { p: 0, t: 0 }, meld = [], lauf = new Function('race', 'me', 'D', 'Hud', 'Snd', hol('const summe = ', 'function driftLauf').replace(/const summe[^\n]*?DK =/, 'const DK =') + '; function dropDrift() { D.p = D.t = DK.t = DK.s = DK.q = 0; DK.k = 1; }' + hol('function driftLauf', 'function driftZiel') + '; return driftLauf;')(R, c, D, { num: v => Math.round(v), msg: (t1, t2) => meld.push([R.time, t1, t2]), points() { } }, { play: { lap() { } } }), T = [];
    for (let s = 0; s < 110 * 120; s++) { a.update(1 / 120, [c], true); const u = R.time % 2.4; if (u < .5 && c.vf > 9) { c.in.hb = true; c.steer = c.in.steer = clamp(c.steer * 2.2, -1, 1); } else c.in.hb = false; c.step(1 / 120); Phys.statics(c); zaehl(R, 1 / 120); if (s % 2) lauf(1 / 60); if (s % 60 === 59) T.push([c.x, c.y, c.z, m.pr, ...R.punkte]); }
    c.model.dispose(); return { basis, T, meld };
  })();
  /* Fahrhilfe im Rennen */
  const hilfe = (() => {
    const t = Tracks.get(MI ? 'mcity' : 'city'), c = new Car('blitz', '#ffffff', { player: true }), i = grid(c, t, 0), R = { t, laps: 9, list: [], time: 0 }; Col.group = MI ? 'mcity' : 'city'; c.hand = true; const m = R.me = eintrag(c, null, i, t, 0, 0); R.list.push(m); const inp = { st: 0, thr: 1, brk: 0, hb: false, nitro: false }, r = rng(99), T = [], E = [];
    const [fh, hilf] = new Function('race', 'inp', 'S', hol('const hilf = ', 'function fahrhilfe') + hol('function fahrhilfe', 'function step(') + '; return [fahrhilfe, hilf];')(R, inp, { hilfe: 'an' });
    for (let f = 0; f < 60 * 60; f++) { if (f % 45 === 0) { const e = [r() < .8 ? 0 : r() < .5 ? 1 : -1, r() < .92 ? 1 : 0, r() < .08 ? 1 : 0]; E.push(e); inp.st = e[0]; inp.thr = e[1]; inp.hb = !!e[2]; }
      fh(c); c.not = Math.abs(hilf.need); const w = inp.st ? clamp(inp.st * (hilf.need ? .85 : 1) + hilf.need * .5, -1, 1) : hilf.need * .4, br = c.vf > hilf.vmax ? clamp((c.vf - hilf.vmax) * .22, 0, .9) : 0;
      for (let q = 0; q < 2; q++) { const h = 1 / 120, ra = (Math.abs(w) < Math.abs(c.steer) || w * c.steer < 0 ? 17 : lerp(9.5, 8, clamp(c.speed / 55, 0, 1))) * (c.p.lenk || 1); c.steer += clamp(w - c.steer, -ra * h, ra * h); Object.assign(c.in, { steer: c.steer, thr: br ? 0 : inp.thr, brk: Math.max(inp.brk, br), hb: inp.hb, nitro: false }); c.step(h); Phys.statics(c); zaehl(R, h); }
      if (f % 30 === 29) T.push([c.x, c.y, c.z, m.pr]); }
    c.model.dispose(); return { E, T };
  })(); Col.group = '';
  await sch('kopffuenf', JSON.stringify({ tex, mats, netze, gruppen, gcol, strecken, drift })); await sch('datenfuenf', new Blob(bl)); await sch('testfuenf', JSON.stringify({ rennen, pass, hilfe }));
  return JSON.stringify({ strecken: strecken.map(t => [t.id, t.n, t.ds, t.len, t.start]), drift, gcol: gcol.length, gruppen: Object.fromEntries(Object.entries(gruppen).map(([k, v]) => [k, v.length])), mats: mats.length, tex: tex.map(t => [t.w, t.h]), ende: rennen.map(r => [r.id, r.ende]), punkte: pass.T.at(-1), meld: pass.meld, hilfe: hilfe.T.at(-1), nass: Wetter.nass });
})().catch(e => 'FEHLER ' + (e && e.stack || e))
