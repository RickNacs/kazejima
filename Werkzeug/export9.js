/* Nacht: Lichtpunkte, Lichtflecken, Leuchtturm, Lichter am Riesenrad und Vergleichswerte vom Tageslauf */
(async () => {
  const warte = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !(window.Spiel && Spiel.state !== 'load'); i++) await warte(200); await warte(400); Neues.zu();
  Spiel.hot.KeyT(); for (let i = 0; i < 4 && Spiel.S.zeit !== 'tag'; i++) Spiel.hot.KeyT(); for (let i = 0; i < 4 && Spiel.S.wetter !== 'sonne'; i++) Spiel.hot.KeyY();
  document.getElementById('goFree').click(); await warte(1200); for (let i = 0; i < 30; i++) Spiel.advance(1 / 30); Spiel.setPause(true); Spiel.test = true;
  const scene = Spiel.scene, MI = KARTE.miami, vor = new Map(); Env.set('tag'); scene.updateMatrixWorld(true); scene.traverse(o => vor.set(o, o.visible)); Env.set('nacht'); const neu = []; scene.traverse(o => { if (o.visible && !vor.get(o)) neu.push(o); });
  const L = a => Array.from(a, v => +v.toFixed(4)), pt = neu.find(o => o.isPoints), sp = neu.find(o => o.isSprite), pool = neu.find(o => o.isMesh && o.material.map && o.material.opacity === .6), rad = neu.find(o => o.isMesh && o.material.isMeshBasicMaterial && !o.material.map), A = pt.geometry.attributes, B = pool.geometry.attributes, aus = {};
  aus.punkte = { p: L(A.position.array), c: L(A.color.array), g: L(A.gr.array) }; aus.flecken = { p: L(B.position.array), c: L(B.color.array), u: L(B.uv.array), i: Array.from(pool.geometry.index.array) }; aus.turm = sp.position.toArray();
  if (rad) { rad.updateMatrixWorld(true); const g = rad.geometry.clone(); g.applyMatrix4(rad.matrixWorld); aus.rad = { p: L(g.attributes.position.array), c: L(g.attributes.color.array), i: Array.from(g.index.array), farbe: rad.material.color.toArray() }; }
  /* Tageslauf: Farben und Licht zu jeder halben Stunde, trocken und nass */
  const sun = scene.children.find(o => o.isDirectionalLight), hemi = scene.children.find(o => o.isHemisphereLight), wu = Env.water.material.uniforms, su = Env.su, wolk = scene.children.find(o => o.isInstancedMesh && o.count === 34 * 7), t = c => c.toArray(), kurve = [];
  const mess = (n, h, k) => kurve.push({ n, h, k, night: Env.night, name: Env.name, dir: t(Env.dir), licht: t(Env.licht), sun: t(sun.color), si: sun.intensity, sky: t(hemi.color), gnd: t(hemi.groundColor), hi: hemi.intensity, zen: t(su.zen.value), hor: t(su.hor.value), glow: t(su.glow.value), sunc: t(su.sunc.value), disc: su.disc.value.toArray(), N: su.night.value, berg: t(su.berg.value), schnee: t(su.schnee.value), deep: t(wu.deep.value), shal: t(wu.shal.value), wsun: t(wu.sunc.value), cloud: t(wolk.material.color), cs: t(wolk.material.emissive), csi: wolk.material.emissiveIntensity, near: scene.fog.near, far: scene.fog.far, exp: Spiel.ren.toneMappingExposure });
  for (const k of [0, .4, 1]) { Env.regen(k, false); for (const z of ['tag', 'abend', 'nacht']) { Env.set(z); mess(z, -1, k); } for (let h = 0; h < 24; h += .5) { Env.uhrzeit(h, true); mess('', h, k); } }
  Env.regen(0, false); Env.set('tag');
  /* Punkte beim Autotreffen */
  const S = Spiel.S, w = []; for (const [tu, ne, st] of [[{}, null, null], [{ kit: 1, spoiler: 2, tief: 2 }, '#ff2f8e', null], [{ motor: 3, turbo: 2, kit: 2, spoiler: 5, felge: 3, felgf: 2, tief: 3, auspuff: 2, lack: 3 }, '#10d8ff', '#ffffff'], [{ motor: 1, reifen: 2, fahrwerk: 3, bremsen: 1, nitro: 2 }, null, '#ffffff']]) { const a = [S.tune[S.car], S.neon[S.car], S.stripe[S.car]]; S.tune[S.car] = tu; S.neon[S.car] = ne; S.stripe[S.car] = st; w.push([tu, ne ? 1 : 0, st ? 1 : 0, Treffen.wert()]); [S.tune[S.car], S.neon[S.car], S.stripe[S.car]] = a; }
  aus.wert = w; aus.treffen = { ort: Treffen.ORT, platz: Treffen.platz, start: Treffen.START, y: World.area(MI ? 'port' : 'apron').h };
  const r = await fetch('/nacht' + (MI ? 'mi' : 'in'), { method: 'POST', body: JSON.stringify(aus) }), r2 = await fetch('/nachttest' + (MI ? 'mi' : 'in'), { method: 'POST', body: JSON.stringify(kurve) });
  return JSON.stringify({ ok: r.ok && r2.ok, punkte: aus.punkte.g.length, flecken: aus.flecken.p.length / 3, turm: aus.turm, rad: !!rad, kurve: kurve.length, wert: w.map(q => q[3]), treffen: aus.treffen, neu: neu.length });
})().catch(e => 'FEHLER ' + (e && e.stack || e))
