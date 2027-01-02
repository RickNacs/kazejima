p='D:/KazejimaUnreal/Werkzeug/export.js'; t=open(p,encoding='utf-8').read()
def er(a,b):
    global t; assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
er("  await geh(scene, true);\n", r"""  /* ---------- was sich bewegt: wird einzeln abgelegt, die Bewegung rechnet das neue Spiel selbst ---------- */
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
      neuB('glocke', glo, glo.position.toArray(), d[0]); neuB('balken', bal, bal.position.toArray(), d[1]); neuB('himmel', him, [Gipfel.platz.x, World.terrainY(Gipfel.platz.x, Gipfel.platz.z), World.MTN.z, ...L], d[2]); continue;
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
    if (uhr() >= 0) { let kx = 0, kz = 0; const zu = t => Japan.update(t - uhr(), Spiel.cam, 720, kx, kz), koiO = alleO.find(o => o.isInstancedMesh && o.count === 9 && o.material.side === 2 && o.material.type === 'MeshLambertMaterial' && o.instanceColor && o.geometry.attributes.position.count > 300); for (const o of regt(zu, 1, 2).filter(o => !o.isInstancedMesh && o.isMesh)) neuB('pfote', o, [...o.position.toArray(), o.rotation.z], T4.map(t => (zu(t), { t, m: welt4(o) })));
      if (koiO) { let gef = null; for (let a = -900; a <= 900 && !gef; a += 200) for (let b = -900; b <= 900 && !gef; b += 200) { kx = a; kz = b; zu(1); const v = kl(koiO); zu(2); if (anders(v, kl(koiO))) gef = [a, b]; } if (!gef) throw 'Koi'; const at = (i, t) => { const w = t * (.22 + i % 3 * .07) * (i % 2 ? 1 : -1) + i * 1.7, R = 2.6 + i % 4 * 1.25 + Math.sin(t * .4 + i) * .5; return [Math.cos(w) * R, Math.sin(w) * R]; }; zu(0); const e = welt4(koiO), q = at(0, 0); neuB('koi', koiO, [e[12] - q[0], e[13], e[14] - q[1]], T4.map(t => (zu(t), { t, m: welt4(koiO) }))); } }
  }
  neuB('ball', Spiel.ball.mesh, [Props.ball.x, Props.ball.z, Props.ball.r], []);
  const leinM = (() => { let m = null; scene.traverse(o => { const q = o.material; if (q && q.map && q.type === 'MeshBasicMaterial' && q.map.image && q.map.image.width === 512 && q.map.image.height === 288 && !q.map.generateMipmaps) m = o; }); return m; })();
  let leinC = null; if (leinM) { leinM.geometry.computeBoundingSphere(); const c = leinM.geometry.boundingSphere.center; leinC = document.createElement('canvas'); leinC.width = 1024; leinC.height = 576; const g = leinC.getContext('2d'); for (let i = 0; i < 4; i++) { Japan.update(4.7, Spiel.cam, 720, c.x, c.z); Japan.update(.6, Spiel.cam, 720, c.x, c.z); g.drawImage(leinM.material.map.image, i % 2 * 512, (i >> 1) * 288); } }
  await geh(scene, true);
""")
er("  /* Umwerfbares */\n", r"""  /* Bewegtes ablegen */
  const bewegt = [], bprobe = []; for (const b of bew) { const o = b.o, q = roh(o.geometry, null, o.material.map), e = { art: b.art, i: b.i, netz: netz(q.P, q.N, q.C, q.U, q.I), mat: await material(o.material, o.instanceColor ? 1 : 0), P: b.P, n: o.isInstancedMesh ? o.count : 1, s: o.castShadow ? 1 : 0 }; if (o.instanceColor) e.F = Array.from(o.instanceColor.array); bprobe.push({ art: b.art, i: b.i, nr: bewegt.length, probe: b.probe }); bewegt.push(e); }
  let bluete = []; if (Japan.nahe) for (let i = -90; i < 90; i++) for (let j = -90; j < 90; j++) { const v = Japan.nahe((i + .5) * 22, (j + .5) * 22); if (v > 0) bluete.push([i, j, +v.toFixed(4)]); }
  let lein = null; if (leinC) { const i = tex.length; tex.push({ w: 1024, h: 576, off: blob(leinC.getContext('2d').getImageData(0, 0, 1024, 576).data), wdh: 0, srgb: 1, alpha: 0 }); const m = await material(leinM.material, 0); mats[m].tex = i; mats[m].ni = 9; lein = m; }
  /* Umwerfbares */
""")
er("dyn: dl, auto, welt, tore };","dyn: dl, auto, welt, tore, bewegt, bluete }; await sch('bewegtjson', JSON.stringify(bprobe));")
er("fahrt: fahrt.length });","fahrt: fahrt.length, bewegt: bewegt.map(b => b.art + b.i + (b.n > 1 ? 'x' + b.n : '')).join(' '), bluete: bluete.length, lein });")
open(p,'w',encoding='utf-8',newline='').write(t)
