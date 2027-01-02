/* Töne für Glocke und Ball, dazu Testschüsse mit dem Fußball */
(async () => {
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await new Promise(r => setTimeout(r, 200));
  const MI = KARTE.miami, F = World.area('field'), B = Props.ball, L = [], r = rng(99);
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * TAU + .1, v = 6 + r() * 40, b = { x: B.x, z: B.z, y: World.ground(B.x, B.z).y + B.r + (k % 5 ? 0 : 7), vx: 0, vy: 0, vz: 0, r: B.r }, c = { x: B.x - Math.sin(a) * 20 + (r() - .5) * 2, z: B.z - Math.cos(a) * 20 + (r() - .5) * 2, yaw: a + (r() - .5) * .1, S: { L: 4.4 }, vx: 0, vy: 0, vz: 0 }; c.y = World.ground(c.x, c.z).y; c.vx = Math.sin(c.yaw) * v; c.vz = Math.cos(c.yaw) * v; const s = [c.x, c.y, c.z, c.yaw, c.vx, c.vz, b.y], E = []; let n = 0;
    for (let i = 0; i < 120 * 7; i++) { c.x += c.vx / 120; c.z += c.vz / 120; Phys.ballStep(b, [c], 1 / 120, () => n++); if (i % 60 === 59) E.push([b.x, b.y, b.z, b.vx, b.vy, b.vz, c.vx, c.vz]); } L.push({ s, E, n });
  }
  await fetch('/balljson' + (MI ? 'mi' : 'in'), { method: 'POST', body: JSON.stringify(L) }); if (MI) return 'ball ' + L.length;
  let t = await (await fetch('js/fx.js')).text(); t = t.slice(t.indexOf('const Snd = (() => {')); const er = (a, b) => { if (t.split(a).length < 2) throw 'fehlt ' + a; t = t.replace(a, b); };
  er('ac = new X()', 'ac = window.OFF'); er("ac.state !== 'running'", 'false'); er('setInterval(seq, 90)', '0'); t = t.replace('const Snd =', 'return'); const bauen = new Function(t), o = {};
  const ab = (n, f) => { let mx = 0; for (const v of f) mx = Math.max(mx, Math.abs(v)); o[n] = { vol: mx, d: Array.from(f, v => Math.round(v / mx * 32000)) }; }, rendern = async (dauer, fn) => { window.OFF = new OfflineAudioContext(1, Math.ceil(dauer * 32000), 32000); const S = bauen(); S.init(); S.setMusic(false); fn(S); return (await OFF.startRendering()).getChannelData(0); };
  ab('glocke', await rendern(8, S => S.play.glocke())); ab('kick', await rendern(.4, S => S.play.kick(5))); await fetch('/tonelf', { method: 'POST', body: JSON.stringify(o) }); return JSON.stringify(Object.entries(o).map(([k, v]) => [k, v.vol, v.d.length])) + ' ball ' + L.map(q => q.n).join();
})().catch(e => 'FEHLER ' + (e && e.stack || e))
