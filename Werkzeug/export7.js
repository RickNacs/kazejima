/* Navi, Aufträge, Wetter: Straßennetz, Haltestellen, Orte, Blitzer, Regenschirm und Vergleichswerte */
(async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await warte(200); await warte(400); Neues.zu();
  Spiel.hot.KeyT(); if (Spiel.S.zeit !== 'tag') for (let i = 0; i < 4 && Spiel.S.zeit !== 'tag'; i++) Spiel.hot.KeyT(); for (let i = 0; i < 4 && Spiel.S.wetter !== 'sonne'; i++) Spiel.hot.KeyY();
  document.getElementById('goFree').click(); await warte(1200); for (let i = 0; i < 30; i++) Spiel.advance(1 / 30); Spiel.setPause(true); Spiel.test = true;
  const sch = async (n, b) => { const r = await fetch('/' + n + (KARTE.miami ? 'mi' : 'in'), { method: 'POST', body: b }); if (!r.ok) throw n; };
  const MI = KARTE.miami, me = Spiel.me, cam = Spiel.cam, r = rng(8123), F = Math.fround, text = await (await fetch('js/auftrag.js')).text(), er = (t, a, b) => { if (t.split(a).length !== 2) throw 'fehlt ' + a; return t.replace(a, b); };
  /* Straßennetz: die gleiche Rechnung wie im Spiel, nur mit Zugriff auf das Ergebnis */
  const A2 = new Function(er(er(text, 'const Auftrag =', 'return'), 'return { init,', 'return { get netz() { if (!netz) netzBauen(); return netz; }, init,'))(), K = A2.netz;
  const orte = Spiel.ORTE.map(o => { let [n, x, z] = o; if (n === 'Rennstrecke') { const t = Tracks.list[0]; x = t.path.x[t.start]; z = t.path.z[t.start]; } if (n === 'Brücke') { const R = World.road('ring'), i = R.b0 - 24; x = R.x[i] - R.tz[i] * 3.2; z = R.z[i] + R.tx[i] * 3.2; } return { name: n, x, z, u: o[4], v: o[5] }; });
  /* Regenschirm */
  let schirm = null; Spiel.scene.traverse(o => { if (o.isInstancedMesh && o.count === NPC.list.length && o.material.side === THREE.DoubleSide && o.material.vertexColors) schirm = o; }); const sg = schirm.geometry, schirmFarben = []; const L = a => Array.from(a, F);
  /* Wege und Ansagen */
  const zufall = () => { const q = K[r() * K.length | 0]; return [q.x + (r() - .5) * 6, q.z + (r() - .5) * 6]; }, wege = [], ansagen = [];
  for (let i = 0; i < 60; i++) { let [x0, z0] = zufall(), [x1, z1] = zufall(); if (Math.abs(x0) > World.HALF || Math.abs(x1) > World.HALF) continue; const w = Auftrag.suche(x0, z0, x1, z1); wege.push({ a: [x0, z0, x1, z1], l: w.l, n: w.w.length, p: w.w.filter((q, k) => k % 7 === 0).map(q => [q[0], q[1], q[2] ? 1 : 0]) }); }
  const txt = id => document.getElementById(id).textContent;
  for (let i = 0; i < 24; i++) {
    const [x0, z0] = zufall(), [x1, z1] = zufall(); if (Math.abs(x0) > World.HALF || Math.abs(x1) > World.HALF) continue; me.place(x0, z0, r() * 6); if (!Navi.setzen(x1, z1)) continue; const ziel = { ...Navi.ziel }, W = Navi.weg.map(q => q.slice()), E = Navi.ecken.map(q => [q.s, q.d]), S = [];
    let l = 0; const G = [0]; for (let k = 1; k < W.length; k++) G.push(l += Math.hypot(W[k][0] - W[k - 1][0], W[k][1] - W[k - 1][1]));
    for (let s = 5; s < l - 30 && S.length < 60; s += 17 + r() * 30) { let k = 0; while (k < W.length - 2 && G[k + 1] < s) k++; const u = (s - G[k]) / Math.max(.01, G[k + 1] - G[k]), dx = W[k + 1][0] - W[k][0], dz = W[k + 1][1] - W[k][1], d = Math.hypot(dx, dz) || 1, q = (r() - .5) * 8; me.x = W[k][0] + dx * u - dz / d * q; me.z = W[k][1] + dz * u + dx / d * q; me.yaw = Math.atan2(dx, dz) + (r() < .12 ? 3 : (r() - .5) * .6); for (let n = 0; n < 4; n++) Navi.update(1 / 60); if (!Navi.ziel) break; S.push([me.x, me.z, me.yaw, txt('naviText'), txt('naviWeit'), Navi.weg.length]); }
    ansagen.push({ a: [x0, z0, x1, z1], ziel, n: W.length, l, E, S }); Navi.loeschen();
  }
  /* Wetterkurve */
  const kurve = []; Wetter.setze('sonne', true); Wetter.setze('regen', false); for (let i = 0; i < 30 * 70; i++) { if (i === 30 * 20) Wetter.setze('sonne', false); Wetter.update(1 / 30, cam, 720, false); if (i % 15 === 14) kurve.push([Wetter.regen, Wetter.nass]); }
  /* Testfahrten im Nassen */
  const W0 = World, orteF = [['Start', me.x, me.z, me.yaw]]; orteF.length = 0; for (const q of W0.roads) { const k = q.n * .4 | 0; orteF.push([q.name, q.x[k], q.z[k], Math.atan2(q.tx[k], q.tz[k])]); } orteF.push(['Wiese', W0.roads[0].x[60] + 25, W0.roads[0].z[60] + 25, 1]);
  const fahrt = [], c = me, mess = m => [m.x, m.y, m.z]; c.hand = true; c.not = 0; const alt = c.on; c.on = {};
  for (const halb of [0, 1]) { Wetter.setze('regen', true); if (halb) { Wetter.setze('sonne', false); for (let i = 0; i < 20; i++) Wetter.update(1, cam, 720, false); } for (const [name, x, z, yaw] of orteF) { c.place(x, z, yaw); c.nitro = 1; const rr = rng(77 + fahrt.length), T = [], E = []; let e = null; for (let i = 0; i < 120 * 14; i++) { if (i % 90 === 0) { e = [rr() < .85 ? 1 : 0, rr() < .15 ? 1 : 0, [-1, 0, 0, 1][rr() * 4 | 0], rr() < .16 ? 1 : 0, rr() < .25 ? 1 : 0]; E.push(e); }
    const h = 1 / 120, t = e[2], ra = (Math.abs(t) < Math.abs(c.steer) || t * c.steer < 0 ? 17 : lerp(9.5, 8, clamp(c.speed / 55, 0, 1))) * (c.p.lenk || 1); c.steer += clamp(t - c.steer, -ra * h, ra * h); Object.assign(c.in, { thr: e[0], brk: e[1], steer: c.steer, hb: !!e[3], nitro: !!e[4] }); c.step(h); Phys.statics(c); if (i % 30 === 29) T.push(mess(c)); } fahrt.push({ name, x, z, yaw, nass: Wetter.nass, E, T }); } }
  c.on = alt; const daten = { half: World.HALF, netz: { x: L(K.map(q => q.x)), z: L(K.map(q => q.z)), e: K.map(q => q.e.flat()) }, plaetze: Auftrag.plaetze.map(p => [p.x, p.z, p.px, p.pz, p.yaw]), ziele: Auftrag.ORTE, orte, blitzer: Props.blitzer.map(b => ({ id: b.id, name: b.name, x: b.x, y: b.y, z: b.z, tx: b.tx, tz: b.tz, dx: b.dx, dz: b.dz, w: b.w, limit: b.limit })) };
  const netz = { P: L(sg.attributes.position.array), N: L(sg.attributes.normal.array), C: L(sg.attributes.color.array), I: sg.index ? Array.from(sg.index.array) : null };
  await sch('siebendaten', JSON.stringify(daten)); await sch('siebenschirm', JSON.stringify(netz)); await sch('siebentest', JSON.stringify({ wege, ansagen, kurve, fahrt }));
  return JSON.stringify({ knoten: K.length, plaetze: daten.plaetze.length, orte: orte.map(o => [o.name, Math.round(o.x), Math.round(o.z)]), blitzer: daten.blitzer.length, wege: wege.length, ansagen: ansagen.map(a => a.S.length), fahrt: fahrt.map(f => [f.name, +f.nass.toFixed(2)]), schirm: netz.P.length / 3, kurve: kurve.length, blitz0: daten.blitzer[0] });
})().catch(e => 'FEHLER ' + (e && e.stack || e))
