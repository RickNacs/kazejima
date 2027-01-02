'use strict';
/* Autotreffen: nachts füllt sich ein Platz mit getunten Autos, Neonlicht, Musik und Leuten. Auf der Insel am Flugplatz, in Costa Brisa am Hafen.
   u läuft längs über den Platz zur Bühne, v quer dazu */
const Treffen = (() => {
  const MI = KARTE.miami, ORT = MI ? { x: 575, z: 253, yaw: Math.PI / 2 } : { x: -351, z: 76, yaw: Math.PI };
  const SU = Math.round(Math.sin(ORT.yaw)), CU = Math.round(Math.cos(ORT.yaw)), W = (u, v) => [ORT.x + u * SU + v * CU, ORT.z + u * CU - v * SU], Y = World.area(MI ? 'port' : 'apron').h;
  const NAME = MI ? 'BRISA NIGHTS' : 'KAZE NIGHTS', PK = '#ff2f8e', TK = '#10d8ff', LI = '#9a40ff', platz = (() => { const [x, z] = W(11, 0); return { x, z, r: 4.6 }; })();
  const START = (() => { const [x, z] = W(-42, 0); return [x, z, ORT.yaw]; })();
  /* [Auto, Lack, Streifen, Neon, Tuning, Punkte] */
  const T = (kit, spoiler, felge, felgf, tief, auspuff, lack) => ({ kit, spoiler, felge, felgf, tief, auspuff, lack });
  const AUTOS = [
    ['skyline', '#5a1fb0', null, TK, T(2, 5, 2, 3, 3, 2, 3), 94], ['kitsune', '#eef0ee', '#15171b', PK, T(1, 2, 1, 1, 2, 1, 0), 71], ['tengu', '#ff6a10', null, '#ff6a10', T(2, 4, 3, 2, 2, 2, 1), 86], ['blitz', '#15171b', null, LI, T(1, 3, 5, 6, 3, 1, 2), 76], ['flitzer', '#f59dbd', null, PK, T(1, 1, 4, 4, 3, 1, 3), 68], ['donner', '#0b5fc4', '#eef0ee', TK, T(1, 2, 1, 1, 1, 2, 1), 62], ['skyline', '#c9ccd2', null, LI, T(1, 4, 3, 5, 2, 1, 4), 82],
    ['tengu', '#d11f1a', null, PK, T(1, 5, 2, 4, 3, 1, 0), 79], ['brocken', '#35c98a', null, '#35ff58', T(1, 0, 4, 2, 0, 2, 2), 55], ['kitsune', '#0f9f9a', '#eef0ee', TK, T(2, 4, 2, 3, 3, 2, 1), 89], ['flitzer', '#ffbe00', null, '#ff6a10', T(2, 3, 5, 2, 2, 2, 0), 73], ['skyline', '#15171b', null, PK, T(2, 5, 3, 5, 3, 2, 2), 91], ['blitz', '#eef0ee', '#d11f1a', '#35ff58', T(2, 4, 1, 6, 2, 1, 1), 84], ['donner', '#6a2fb0', null, LI, T(1, 3, 4, 3, 2, 2, 3), 65]
  ];
  const stand = i => { const s = i < 7 ? -1 : 1, u = -24 + i % 7 * 6.4, [x, z] = W(u, s * 12.8); return { x, z, u, s, yaw: ORT.yaw + (s < 0 ? Math.PI / 2 : -Math.PI / 2) + s * -.3 }; }; // leicht schräg zur Bühne
  let G = null, an = null, sicht = false, autos = [], leute = [], koll = [], strahl = [], balken = null, ringe = [], S = null, haken = null, lauf = null, uhr = 0;

  /* ---------- fester Aufbau, steht auch am Tag ---------- */
  function bauen() {
    const ms = Props.intern.ms, dk = col('#1b1d24'), dk2 = col('#2b2f3a'), pk = col(PK), tk = col(TK), li = col(LI), licht = (u, v, y, c, r) => { const [x, z] = W(u, v); Japan.lichter.push([x, Y + y, z, y, c, r]); };
    const B = (m, wu, h, wv, u, y, v, c) => { const [x, z] = W(u, v); m.box(SU ? wu : wv, h, SU ? wv : wu, x, Y + y, z, c); }, Z = (m, r0, r1, h, u, y, v, c, n = 8) => { const [x, z] = W(u, v); m.cyl(r0, r1, h, x, Y + y, z, c, n); };
    // Stellplätze
    Japan.strahler(.75, g => { for (let i = 0; i < 14; i++) { const q = stand(i), s = Math.sin(q.yaw), c = Math.cos(q.yaw), f = [pk, tk, li][i % 3]; for (const a of [-1.55, 1.55]) g.box(.1, .025, 5.6, q.x + c * a, Y + .015, q.z - s * a, f, q.yaw); g.box(3.2, .025, .1, q.x - s * 2.8, Y + .015, q.z - c * 2.8, f, q.yaw); } });
    // Kreis zum Zeigen
    Japan.strahler(1.1, g => { const R = (r0, r1, c) => { for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = (i + 1) / 48 * TAU, p = (w, r) => [platz.x + Math.cos(w) * r, Y + .05, platz.z + Math.sin(w) * r]; g.quad(p(b, r0), p(a, r0), p(a, r1), p(b, r1), c); } }; R(4.5, 4.85, col('#ffc24a')); R(5.1, 5.25, [1, 1, 1]); });
    // Bühne mit Boxen, Pult und Lichttor
    B(ms, 5, .5, 13, 29.5, 0, 0, dk); Japan.strahler(1.2, g => { B(g, .1, .12, 13, 26.95, .36, 0, pk); for (const v of [-6.5, 6.5]) B(g, 5, .12, .1, 29.5, .36, v, tk); });
    for (const v of [-5.2, 5.2]) { B(ms, 1.5, 3.4, 1.9, 29, .5, v, dk2); for (const y of [1.15, 2.2, 3.15]) { const [x, z] = W(28.2, v); ms.cyl(.44, .44, .08, x, Y + y + .1, z, col('#0c0d10'), 16, ORT.yaw, Math.PI / 2, 0); } const [x, z] = W(29.5, v); Col.box(x, z, SU ? 2.5 : 1.4, SU ? 1.4 : 2.5, 0, Y + 5); }
    { const [x, z] = W(29.5, 0); Col.box(x, z, SU ? 2.5 : 6.5, SU ? 6.5 : 2.5, 0, Y + 4); }
    B(ms, 1, 1.05, 3.2, 28.4, .5, 0, dk2); Japan.strahler(1.1, g => { B(g, .06, .1, 3.2, 27.88, 1.4, 0, tk); B(g, .06, .1, 3.2, 27.88, .7, 0, pk); }); for (const v of [-.9, .9]) { const [x, z] = W(28.4, v); ms.cyl(.4, .4, .05, x, Y + 1.56, z, col('#0c0d10'), 18); ms.cyl(.12, .12, .06, x, Y + 1.56, z, pk, 10); }
    for (const v of [-7.3, 7.3]) { B(ms, .35, 7.4, .35, 27.4, 0, v, dk2); const [x, z] = W(27.4, v); Col.circle(x, z, .3, Y + 7); Japan.strahler(1.1, g => B(g, .1, 6.6, .1, 27.16, .4, v, v < 0 ? pk : tk)); } B(ms, .4, .4, 15, 27.4, 7.2, 0, dk2);
    // Lichterketten quer über den Platz
    const F = MI ? [PK, TK, '#ffd23a', LI] : ['#e8301a', '#fff0cf', PK, '#fff0cf']; for (const u of [-27.6, -8, 18.4]) { const E = []; for (const v of [-17.6, 17.6]) { Z(ms, .09, .14, 6.8, u, 0, v, dk2); const [x, z] = W(u, v); Col.circle(x, z, .2, Y + 6); E.push([x, Y + 6.7, z]); } Japan.kette(ms, E[0], E[1], 14, 1.1, F, .26); }
    // Imbiss
    { const u = -20, v = -17.6, [x, z] = W(u, v); B(ms, 5, 2.3, 2.1, u, .45, v, col(MI ? '#12b5a6' : '#d9381c')); B(ms, 5.1, .14, 2.2, u, 2.75, v, col('#f8eedb')); B(ms, 3.4, .1, 1, u, 2.3, v + 1.5, col('#f8eedb')); B(ms, 3.4, .1, .5, u, 1.25, v + 1.25, col('#6d4a30')); Japan.strahler(1, g => B(g, 3.2, .95, .06, u, 1.35, v + 1.06, col('#ffe3b0'))); for (const a of [-1.6, 1.6]) for (const b of [-1, 1]) { const [p, q] = W(u + a, v + b); ms.cyl(.36, .36, .2, p, Y + .3, q, dk, 12, ORT.yaw + Math.PI / 2, Math.PI / 2, 0); } Col.box(x, z, SU ? 2.5 : 1.1, SU ? 1.1 : 2.5, 0, Y + 3); licht(u, v + 2.2, 2, [1, .75, .4], 7); }
    // Eingangstor
    for (const v of [-6.4, 6.4]) { B(ms, .4, 7.2, .4, -33, 0, v, dk); const [x, z] = W(-33, v); Col.circle(x, z, .34, Y + 7); Japan.strahler(1.1, g => B(g, .12, 6.8, .12, -33.25, .2, v, v < 0 ? pk : tk)); }
    B(ms, .4, .3, 13.2, -33, 7.2, 0, dk); B(ms, .22, 2.2, 10.6, -33, 5, 0, dk);
    for (const [u, v, c] of [[-33, -6.4, [1, .3, .6]], [-33, 6.4, [.2, .85, 1]], [24, -7, [1, .3, .6]], [24, 7, [.2, .85, 1]], [11, 0, [1, .75, .4]]]) licht(u, v, u === 11 ? .3 : 4, c, u === 11 ? 9 : 13);
  }

  /* ---------- Autos, Leute, Lichtshow ---------- */
  function init(scene, o) {
    haken = o; S = o.S; G = new THREE.Group(); G.visible = false; scene.add(G); const gleich = new Map(), rest = [];
    AUTOS.forEach(([id, lack, streif, neon, tune], i) => {
      const q = stand(i), y = World.ground(q.x, q.z).y, m = Cars.build(id, lack, { tune, neon, stripe: streif }); m.root.position.set(q.x, y, q.z); m.root.rotation.y = q.yaw; m.ground(0); m.wheels.forEach((w, k) => { if (k < 2) w.st.rotation.y = q.s * .35; }); m.root.updateMatrixWorld(true);
      const A = { m, neon, glow: null, i }; m.root.traverse(e => { if (!e.isMesh) return; e.castShadow = e.receiveShadow = false; if (e.material.isMeshPhysicalMaterial) { e.material.emissive.copy(e.material.color); e.material.emissiveIntensity = .22; } if (e.renderOrder === 2) A.glow = e.material; const k = e.material.uuid; (gleich.get(k) || gleich.set(k, { mat: e.material, L: [], von: new Set() }).get(k)).L.push(e); gleich.get(k).von.add(i); }); autos.push(A); G.add(m.root);
      const c = Col.box(q.x, q.z, 1, m.S.L / 2, q.yaw, -99); koll.push([c, y + 1.7]);
    });
    // Was bei allen Autos aus demselben Material ist (Räder, Fenster, Lichter), wird zu einem Stück: spart Rechenzeit
    for (const { mat, L, von } of gleich.values()) if (von.size > 2) { const b = new Mesher(); for (const e of L) { b.add(e.geometry, e.matrixWorld); e.removeFromParent(); } const e = new THREE.Mesh(b.build(), mat); e.castShadow = false; G.add(e); }
    // Schrift über Tor und Bühne
    const schrift = (w, h, zeilen) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#12111a'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [t, y, s, f, font] of zeilen) { g.font = `${s}px ${font}`; g.fillStyle = f; g.shadowColor = f; g.shadowBlur = s * .22; g.fillText(t, w / 2, y, w - 40); g.shadowBlur = 0; g.fillStyle = '#fff'; g.globalAlpha = .55; g.fillText(t, w / 2, y, w - 40); g.globalAlpha = 1; } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; };
    const tafel = (t, B, H, u, y, dreh) => { const m = new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), e = new THREE.Mesh(new THREE.PlaneGeometry(B, H), m), [x, z] = W(u, 0); e.position.set(x, Y + y, z); e.rotation.y = ORT.yaw + dreh; scene.add(e); Fern.dazu(e, x, z, 420); Env.onSet.push(n => m.color.setScalar(n > .8 ? 1.15 : .82)); };
    const tor = schrift(1024, 200, [['AUTOTREFFEN', 78, 104, PK, DELA], [MI ? 'Jede Nacht am Hafen' : '毎晩開催  Jede Nacht', 162, 46, TK, KANJI]]); tafel(tor, 10.2, 1.99, -33.14, 6.1, Math.PI); tafel(tor, 10.2, 1.99, -32.86, 6.1, 0);
    tafel(schrift(1024, 180, [[NAME, 94, 120, TK, DELA]]), 11, 1.93, 27.12, 6.1, Math.PI);
    // tanzende Balken hinter dem Pult
    balken = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshBasicMaterial({ toneMapped: false }), 16); balken.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < 16; i++) balken.setColorAt(i, c.set(PK).lerp(new THREE.Color(TK), i / 15)); G.add(balken);
    // Lichtkegel vom Tor
    const kegel = new THREE.CylinderGeometry(.12, 1.7, 26, 14, 8, true).translate(0, -13, 0), a = kegel.attributes.position, f = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) f.fill(Math.pow(clamp(1 + a.getY(i) / 14, 0, 1), 1.6), i * 3, i * 3 + 3); kegel.setAttribute('color', new THREE.BufferAttribute(f, 3));
    [PK, TK, LI, '#ffd23a', TK, PK].forEach((k, i) => { const e = new THREE.Mesh(kegel, new THREE.MeshBasicMaterial({ color: k, vertexColors: true, transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })), [x, z] = W(27.1, -6.2 + i * 2.48); e.position.set(x, Y + 7.1, z); e.rotation.order = 'YXZ'; e.renderOrder = 3; G.add(e); strahl.push(e); });
    // Wellen im Kreis, solange man sein Auto zeigt
    for (let i = 0; i < 3; i++) { const e = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: [PK, TK, '#ffc24a'][i], transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); e.position.set(platz.x, Y + .09, platz.z); e.visible = false; G.add(e); ringe.push(e); }
    // Leute: vor der Bühne, zwischen den Autos und am Imbiss; einer legt auf
    const wer = (k, u, v, zu) => { const p = NPC.extra(scene, k), [x, z] = W(u, v), [a, b] = W(...zu); Object.assign(p, { x, z, fx: x, fz: z, y: Y, boden: true, aus: true }); p.fyaw = p.yaw = Math.atan2(a - x, b - z); leute.push(p); return p; }, X = MI ? 'sport' : 'kimono';
    wer('mann', 29.6, 0, [0, 0]).dj = true; for (const [k, u, v] of [['frau', 21.6, -4.4], ['mann', 22.4, -2.3], [X, 21.2, 2.6], ['mann', 22.6, 4.6], ['frau', 23.6, .6]]) wer(k, u, v, [28, 0]).tanz = true;
    for (const [k, u, v, a, b] of [['mann', -20.8, -8.4, -20.8, -13], ['frau', -8, -8.6, -9, -13], ['mann', -7, -8.2, -5, -13], [X, 9.6, -8.6, 8, -13], ['mann', -14.4, 8.4, -14, 13], ['frau', -1.6, 8.6, -1, 13], ['mann', 4.6, 8.3, 5, 13], ['mann', -18.6, -15.2, -20, -17], ['frau', -21, -15, -20, -17]]) wer(k, u, v, [a, b]);
  }

  /* Wie gut kommt dein Auto an? Umbauten, Neon und Streifen zählen, der Rest ist Show */
  function wert() { const t = Cars.teil(S.tune[S.car]); let p = 34; for (const [k] of Cars.OPTIK) if (t[k]) p += 6; for (const [k] of Cars.LEISTUNG) p += t[k] * .5; return Math.round(p + (S.neon[S.car] ? 8 : 0) + (S.stripe[S.car] ? 3 : 0)); }
  function tipp() { const t = Cars.teil(S.tune[S.car]); return !S.neon[S.car] ? 'Neonlicht aus der Werkstatt bringt mehr Punkte' : !t.kit ? 'Ein Bodykit bringt mehr Punkte' : !t.felge ? 'Neue Felgen bringen mehr Punkte' : !t.tief ? 'Leg dein Auto tiefer' : !t.lack ? 'Ein besonderer Lack bringt mehr Punkte' : lauf && lauf.show < 8 ? 'Mach mehr Show: Burnout und Hupe' : 'Bald gewinnst du'; }
  function zeigen() { if (lauf) return; lauf = { t: 0, show: 0 }; Hud.msg('Zeig dein Auto', 'W und S zusammen: Burnout. H: Hupe', { t: 3000 }); Snd.play.goal && Snd.play.goal(); }
  function ende(me) {
    const p = Math.min(100, wert() + Math.round(lauf.show)), r = 1 + AUTOS.filter(a => a[5] > p).length, neu = p > (S.treffen || 0), t = tipp(); lauf = null; for (const e of ringe) e.visible = false; if (neu) { S.treffen = p; haken.store(); }
    Hud.msg(r === 1 ? 'Bestes Auto der Nacht!' : `Platz ${r} von ${AUTOS.length + 1}`, `${p} von 100 Punkten. ${r === 1 ? 'Alle feiern dich.' : t + '.'}`, { t: 4600 }); if (r <= 3) { Fx.confetti(me.x, me.y, me.z); Snd.play.goal && Snd.play.goal(); } for (const q of leute) q.wink = 3 + Math.random() * 2;
  }

  /* frei: in freier Fahrt; hupe: Hupe gedrückt */
  function update(dt, blick, me, frei, hupe) {
    if (!G) return; const nacht = Env.night > .8, d = Math.hypot(blick.x - ORT.x, blick.z - ORT.z), nah = nacht && !haken.rennen() && d < 330 + Math.max(0, (blick.y - 40) * 6);
    if (nacht !== an) { an = nacht; for (const [c, h] of koll) c.top = nacht ? h : -99; } if (nah !== sicht) { sicht = nah; G.visible = nah; for (const A of autos) A.m.ground(0); if (!nah) for (const p of leute) p.aus = true; }
    if (nah) for (const p of leute) p.aus = Math.hypot(blick.x - p.fx, blick.z - p.fz) > 170 + Math.max(0, blick.y - 40) * 2;
    if (typeof Snd !== 'undefined') Snd.club(nah && frei && Math.hypot(me.x - ORT.x, me.z - ORT.z) < 75); if (!nah) { if (lauf) lauf = null; return; }
    uhr += dt; const b = typeof Snd !== 'undefined' ? Snd.schlag(uhr) : uhr * 2.1, k = b % 1, puls = Math.pow(1 - k, 2.2), tk = Math.floor(b), O = haken.ruhig();
    for (const A of autos) { if (A.glow) A.glow.opacity = O ? .9 : .62 + .5 * puls; if (!O && A.i % 3 === 1 && A.tk !== tk >> 2) { A.tk = tk >> 2; A.m.neon([PK, TK, LI, '#35ff58', '#ff6a10'][(A.i + A.tk) % 5]); } }
    for (let i = 0; i < 16; i++) { const h = O ? 1.2 : .25 + 2.5 * (.35 + .65 * Math.abs(Math.sin(i * 1.7 + tk * 2.3))) * (.35 + .65 * puls), [x, z] = W(31.6, -3.6 + i * .48); MM.compose(PP.set(x, Y + .5, z), QQ.identity(), SS.set(SU ? .16 : .36, h, SU ? .36 : .16)); balken.setMatrixAt(i, MM); } balken.instanceMatrix.needsUpdate = true;
    strahl.forEach((e, i) => { const w = O ? i : uhr * (.5 + i * .07) + i * 1.9; e.rotation.y = ORT.yaw + (lauf ? 0 : Math.sin(w) * .5); e.rotation.x = lauf ? .98 : .75 + .42 * Math.sin(w * .8 + i); e.material.opacity = O ? .2 : .16 + .2 * puls; });
    for (const p of leute) { if (p.tanz && p.wink <= 0 && Math.random() < dt * (lauf ? 1.6 : .35)) p.wink = .8 + Math.random() * 1.2; if (p.tanz || p.dj) p.gr = 1 + (O ? 0 : .025 * puls); }
    if (lauf) {
      lauf.t += dt; if (Math.hypot(me.x - platz.x, me.z - platz.z) > platz.r + 5 || !frei) { lauf = null; for (const e of ringe) e.visible = false; if (frei) Hud.msg('Zu weit weg', 'Bleib beim Zeigen im Kreis', { t: 2200 }); return; }
      if (me.bo > .5) lauf.show += dt * 2.6; if (hupe) lauf.show += dt * .8; lauf.show = Math.min(16, lauf.show); ringe.forEach((e, i) => { const q = (uhr * .7 + i / 3) % 1; e.visible = true; e.scale.setScalar(4.6 + q * 6); e.material.opacity = (1 - q) * .8; });
      Hud.points('Show ' + Math.round(lauf.show / 16 * 100) + ' %', `noch ${Math.max(0, Math.ceil(12 - lauf.t))} s`, 400); if (lauf.t >= 12) ende(me);
    }
  }
  const MM = new THREE.Matrix4(), PP = new THREE.Vector3(), QQ = new THREE.Quaternion(), SS = new THREE.Vector3();
  return { ORT, START, platz, bauen, init, update, zeigen, wert, get lauf() { return lauf; }, get an() { return sicht; } };
})();
