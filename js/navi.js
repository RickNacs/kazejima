'use strict';
/* Navi: auf der großen Karte ein Ziel markieren, danach zeigt es den Weg über die Straßen.
   Der Weg steht auf der kleinen Karte, als Pfeile auf der Straße und mit Ansage links oben. */
const Navi = (() => {
  const BLAU = '#2f9bff', PFEILE = 14, ABSTAND = 9, DA = 14, OFF = 40, $ = id => document.getElementById(id), hyp = Math.hypot;
  let A, ziel = null, weg = [], S = [], ecken = [], idx = 0, wegT = 0, nr = 0, uhr = 0, saeule, pfeile, letzter = '';

  /* ---------- Weg ---------- */
  function setzen(x, z, name) { // Ziele liegen immer auf der nächsten Straße, sonst käme man nicht hin
    const q = Auftrag.nahe(x, z), n = A.orte.find(o => hyp(o.x - q.x, o.z - q.z) < 45); ziel = { x: q.x, z: q.z, name: name || (n ? n.name : 'Deine Markierung') };
    if (hyp(A.me().x - ziel.x, A.me().z - ziel.z) < DA) { loeschen(); return false; } suchen(); zeigInfo(); return true;
  }
  function loeschen() { ziel = null; weg = []; S = []; ecken = []; Hud.navi = null; ruhe(); zeigInfo(); }
  function suchen() {
    const me = A.me(); weg = Auftrag.suche(me.x, me.z, ziel.x, ziel.z).w.filter((p, i, W) => !i || hyp(p[0] - W[i - 1][0], p[1] - W[i - 1][1]) > .2); idx = 0; wegT = 1; letzter = '';
    S = [0]; for (let i = 1; i < weg.length; i++) S.push(S[i - 1] + hyp(weg[i][0] - weg[i - 1][0], weg[i][1] - weg[i - 1][1])); ecken = [];
    for (let i = 1; i < weg.length - 1; i++) if (weg[i][2]) { // Abbiegen gibt es nur an Kreuzungen, eine Kurve ist keine Ansage wert
      const s = S[i], a = richtung(s - 22, s - 4), b = richtung(s + 4, s + 22), d = angDiff(b, a); if (Math.abs(d) < .7 || s < 5) continue; const v = ecken[ecken.length - 1];
      if (v && s - v.s < 26) { if (Math.abs(d) > Math.abs(v.d)) Object.assign(v, { s, d }); } else ecken.push({ s, d });
    }
    Hud.navi = { weg, ziel };
  }
  function bei(s, ab = 0) { // Punkt nach s Metern Weg
    let i = ab; const n = weg.length; s = clamp(s, 0, S[n - 1]); while (i < n - 2 && S[i + 1] < s) i++; const p = weg[i], q = weg[Math.min(n - 1, i + 1)], u = S[i + 1] > S[i] ? (s - S[i]) / (S[i + 1] - S[i]) : 0; return [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  }
  const richtung = (a, b) => { const p = bei(a), q = bei(b); return Math.atan2(q[0] - p[0], q[1] - p[1]); };
  /* Wo auf dem Weg ist das Auto? Gesucht wird nur in der Nähe der letzten Stelle, sonst springt es in Serpentinen */
  function stelle(me) {
    let b = 1e9, s = 0; const e = Math.min(weg.length - 1, idx + 40); let neu = idx;
    for (let i = Math.max(0, idx - 6); i < e; i++) { const p = weg[i], q = weg[i + 1], dx = q[0] - p[0], dz = q[1] - p[1], u = clamp(((me.x - p[0]) * dx + (me.z - p[1]) * dz) / (dx * dx + dz * dz), 0, 1), d = hyp(p[0] + dx * u - me.x, p[1] + dz * u - me.z); if (d < b) { b = d; neu = i; s = S[i] + u * (S[i + 1] - S[i]); } }
    if (weg.length < 2) return { d: 0, s: 0 }; idx = neu; return { d: b, s };
  }
  const meter = d => d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.max(10, Math.round(d / 10) * 10) + ' m';
  const rest = s => weg.length < 2 ? hyp(A.me().x - ziel.x, A.me().z - ziel.z) : S[S.length - 1] - s;

  /* ---------- Beim Fahren ---------- */
  function init(scene, a) {
    A = a; const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,.8)'); g.fillStyle = v; g.fillRect(0, 0, 4, 128);
    saeule = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 60, 24, 1, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: BLAU, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); saeule.renderOrder = 4; saeule.visible = false; scene.add(saeule);
    const f = new THREE.Shape(); [[0, 1.5], [1.45, .1], [1.45, -1.15], [0, .3], [-1.45, -1.15], [-1.45, .1]].forEach((p, i) => f[i ? 'lineTo' : 'moveTo'](p[0], p[1])); f.closePath();
    pfeile = new THREE.InstancedMesh(new THREE.ShapeGeometry(f).rotateX(Math.PI / 2 - .75).translate(0, 1.05, 0), new THREE.MeshBasicMaterial({ color: '#1f9dff', transparent: true, opacity: .95, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), PFEILE); pfeile.frustumCulled = false; pfeile.renderOrder = 2; pfeile.visible = false; scene.add(pfeile); karteBauen();
  }
  function ruhe() { if (saeule) saeule.visible = pfeile.visible = false; $('navi').hidden = true; }
  /* Höhe der Fahrbahn: unter und über Brücken zählt die Ebene, die zur letzten Höhe passt */
  const hoehe = (x, z, y) => { const g = World.ground(x, z); return g.st && !g.ramp && Math.abs(g.by - y) < Math.abs(g.y - y) ? g.by : g.y; };
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), G = new THREE.Vector3(1, 1, 1);
  function legen(s) { // die Pfeile schweben schräg über der Straße, damit man sie auch hinter dem Auto gut sieht, nur die vordersten kommen dazu
    const e = S[S.length - 1], k0 = Math.ceil((s + 12) / ABSTAND), key = k0 + '|' + weg.length + '|' + weg[0]; if (key === letzter) return; letzter = key; let y = A.me().y, n = 0;
    for (let k = k0; k < k0 + PFEILE && k * ABSTAND < e - 3; k++) { const q = k * ABSTAND, [x, z] = bei(q), a = richtung(q - 2, q + 2); y = hoehe(x, z, y); const y1 = hoehe(x + Math.sin(a) * 1.4, z + Math.cos(a) * 1.4, y), y0 = hoehe(x - Math.sin(a), z - Math.cos(a), y); E.set(-Math.atan2(y1 - y0, 2.4), a, 0); P.set(x, Math.max(y, (y0 + y1) / 2) + .09, z); pfeile.setMatrixAt(n++, M.compose(P, Q.setFromEuler(E), G)); }
    pfeile.count = n; pfeile.instanceMatrix.needsUpdate = true;
  }
  const setz = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  function update(dt) {
    if (!ziel || Auftrag.lauf) { if (saeule.visible || !$('navi').hidden) ruhe(); return; } // ein angenommener Auftrag geht vor, danach führt das Navi weiter
    const me = A.me(), luft = hyp(me.x - ziel.x, me.z - ziel.z); uhr += dt; if (luft < DA) { const n = ziel.name; loeschen(); Snd.play.star(); Hud.msg('Ziel erreicht', n === 'Deine Markierung' ? '' : n, { t: 2400, blau: true, ja: '到着' }); return; }
    let q = stelle(me); if ((wegT -= dt) <= 0 && (q.d > OFF || weg.length < 2)) { suchen(); q = stelle(me); } if (!saeule.visible) { saeule.visible = true; letzter = ''; } saeule.position.set(ziel.x, World.ground(ziel.x, ziel.z).y, ziel.z); saeule.material.opacity = clamp((luft - 8) / 30, 0, 1) * .85;
    pfeile.visible = weg.length > 1; if (pfeile.visible) { legen(q.s); pfeile.material.opacity = .8 + .12 * Math.sin(uhr * 4); }
    if ((nr = (nr + 1) % 4) || weg.length < 1) return; $('navi').hidden = false; const e = ecken.find(o => o.s > q.s + 3), r = rest(q.s), vor = weg.length > 1 ? bei(q.s + 26) : [ziel.x, ziel.z], a = Math.atan2(vor[0] - me.x, vor[1] - me.z);
    let t = 'Geradeaus'; if (q.d < 25 && Math.abs(angDiff(a, me.yaw)) > 2.1) t = 'Bitte wenden'; else if (e && e.s - q.s < 260) t = (e.s - q.s < 22 ? 'Jetzt ' : `In ${meter(e.s - q.s)} `) + (e.d > 0 ? 'links' : 'rechts'); else if (r < 260) t = 'Gleich am Ziel'; else if (!e || e.s - q.s > 260) t = 'Der Straße folgen';
    setz('naviText', t); setz('naviZiel', ziel.name); setz('naviWeit', meter(r)); $('naviPfeil').style.transform = `rotate(${(-angDiff(a, A.blick())).toFixed(2)}rad)`;
  }

  /* ---------- Große Karte ---------- */
  let cv, g, offen = false, zurueck = null, cx = 0, cz = 0, zoom = 1, B = 1, H = 1, d = 1, malen = false, kreuz = null; const finger = new Map(), knoepfe = []; let zug = null, namen = [];
  const passt = () => Math.min(B, H - (H < 520 ? 60 : 120)) / (World.HALF * 2), k = () => passt() * zoom, vonX = x => (x - cx) * k() + B / 2, vonZ = z => (z - cz) * k() + mitte(), zuX = u => (u - B / 2) / k() + cx, zuZ = v => (v - mitte()) / k() + cz, mitte = () => H / 2 - (H < 520 ? 26 : 40);
  const tipp = () => document.body.classList.contains('touch') ? 'Tippe auf die Karte' : 'Klick auf die Karte';
  function zeigInfo() {
    const t = ziel ? `${ziel.name}, noch ${meter(rest(weg.length > 1 ? stelle(A.me()).s : 0))}` : tipp() + ', um ein Ziel zu setzen'; for (const id of ['gkInfo', 'pNaviInfo']) $(id).textContent = t; for (const id of ['gkWeg', 'pNaviWeg']) $(id).hidden = !ziel; $('gkZu').textContent = ziel && !(zurueck && zurueck.pause) ? 'Losfahren' : 'Zurück'; malen = true; A.neu();
  }
  function auf(pause) { offen = true; zurueck = { pause }; const me = A.me(); $('gkarte').hidden = false; document.body.classList.add('grossekarte'); groesse(); zoom = 1; cx = cz = 0; kreuz = null; knoepfe.length = 0; begrenzen(); zeigInfo(); $('gkZu').focus({ preventScroll: true }); if (Math.abs(me.x) > World.HALF) cx = clamp(me.x, -World.HALF, World.HALF); zeichnen(); }
  function zu() { if (!offen) return; offen = false; finger.clear(); zug = null; $('gkarte').hidden = true; document.body.classList.remove('grossekarte'); A.zu(zurueck.pause); }
  function groesse() { if (!offen) return; d = Math.min(2, window.devicePixelRatio || 1); B = innerWidth; H = innerHeight; cv.width = Math.round(B * d); cv.height = Math.round(H * d); begrenzen(); zeichnen(); }
  function begrenzen() { zoom = clamp(zoom, 1, 6); const h = World.HALF, x = Math.max(0, h - B / 2 / k() + 60 / k()), z = Math.max(0, h - H / 2 / k() + 100 / k()); cx = clamp(cx, -x, x); cz = clamp(cz, -z, z); malen = true; }
  function naeher(f, u = B / 2, v = mitte()) { const x = zuX(u), z = zuZ(v); zoom = clamp(zoom * f, 1, 6); cx = x - (u - B / 2) / k(); cz = z - (v - mitte()) / k(); begrenzen(); }
  function zeichnen() {
    malen = false; const s = k(), h = World.HALF; g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = 'high'; Hud.meer(g, B, H); g.save(); g.translate(vonX(0), vonZ(0)); g.scale(s, s); Hud.karte(g); Hud.wege(g, clamp(5 * Math.sqrt(zoom), 5, 9) / s); g.restore();
    const eng = B < 560 || H < 520, F = eng ? 13 : 16; g.font = `700 ${F}px "Barlow Semi Condensed",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; namen = []; // zu dicht: Name erst beim Heranzoomen
    for (const o of A.orte) { const w = g.measureText(o.name).width + (eng ? 12 : 18), b = F + 12, x = vonX(o.u), y = vonZ(o.v); if (namen.some(q => Math.abs(q[0] - x) < (q[2] + w / 2) * .72 && Math.abs(q[1] - y) < (q[3] + b / 2) * .62)) continue; g.beginPath(); g.roundRect(x - w / 2, y - b / 2, w, b, 7); g.fillStyle = '#d92f17'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.fillText(o.name, x, y + 1); namen.push([x, y, w / 2 + 3, b / 2 + 4, o]); }
    if (ziel) nadel(vonX(ziel.x), vonZ(ziel.z)); const me = A.me(); g.save(); g.translate(clamp(vonX(me.x), 16, B - 16), clamp(vonZ(me.z), 16, H - 16)); g.rotate(Math.PI - me.yaw); Hud.pfeil(g, 13); g.restore();
    if (kreuz) { const [x, y] = kreuz; g.lineCap = 'round'; for (const [w, f] of [[6, '#1a1512'], [3, '#fff']]) { g.lineWidth = w; g.strokeStyle = f; g.beginPath(); g.moveTo(x - 16, y); g.lineTo(x - 5, y); g.moveTo(x + 5, y); g.lineTo(x + 16, y); g.moveTo(x, y - 16); g.lineTo(x, y - 5); g.moveTo(x, y + 5); g.lineTo(x, y + 16); g.stroke(); } }
  }
  function nadel(x, y) { g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 5, y - 13, x - 14, y - 16, x - 14, y - 27); g.arc(x, y - 27, 14, Math.PI, 0); g.bezierCurveTo(x + 14, y - 16, x + 5, y - 13, x, y); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = BLAU; g.fill(); g.beginPath(); g.arc(x, y - 27, 5.5, 0, TAU); g.fillStyle = '#fff'; g.fill(); }
  function marke(u, v) { const n = namen.slice().reverse().find(q => Math.abs(q[0] - u) < q[2] && Math.abs(q[1] - v) < q[3]), o = n && n[4]; melden(o ? setzen(o.x, o.z, o.name) : setzen(zuX(u), zuZ(v))); }
  const ort = n => { const o = A.orte.find(q => q.name === n); if (o && A.frei()) melden(setzen(o.x, o.z, o.name)); }; // Ortsknopf auf der Pausenkarte
  function melden(ok) { if (ok) Snd.play.click(); else for (const id of ['gkInfo', 'pNaviInfo']) $(id).textContent = 'Da stehst du schon'; }
  /* Gedrückte Pfeiltasten und das Gamepad bewegen die Karte */
  const unten = new Set(), PFEIL = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
  function taste(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code; if (PFEIL[c]) { unten.add(c); e.preventDefault(); return; } if (e.repeat && !/^[+-]$/.test(e.key)) return;
    if (c === 'Escape' || c === 'KeyK') { e.preventDefault(); zu(); } else if (e.key === '+') naeher(1.3); else if (e.key === '-') naeher(1 / 1.3); else if (c === 'Delete' || c === 'KeyX') loeschen();
  }
  function lauf(dt) {
    let x = 0, y = 0; for (const c of unten) { x += PFEIL[c][0]; y += PFEIL[c][1]; } if (x || y) { cx += x * 700 * dt / k(); cz += y * 700 * dt / k(); begrenzen(); }
    let p = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected && q.mapping === 'standard') { p = q; break; } } catch (e) { }
    if (p) { const w = i => p.buttons[i] ? p.buttons[i].value : 0, tap = i => { const a = w(i) > .5, b = knoepfe[i]; knoepfe[i] = a; return a && b === false; }, t = a => Math.abs(a) > .15 ? a : 0, ax = t(p.axes[0] || 0), ay = t(p.axes[1] || 0), z = w(7) - w(6);
      if (ax || ay) { if (!kreuz) kreuz = [vonX(clamp(A.me().x, -World.HALF, World.HALF)), vonZ(A.me().z)]; kreuz[0] += ax * 520 * dt; kreuz[1] += ay * 520 * dt; const u = clamp(kreuz[0], 40, B - 40), v = clamp(kreuz[1], 40, H - 110); cx += (kreuz[0] - u) / k(); cz += (kreuz[1] - v) / k(); kreuz = [u, v]; begrenzen(); } if (Math.abs(z) > .1) naeher(Math.exp(z * 1.6 * dt), ...(kreuz || []));
      const a = tap(0), b = tap(1), c = tap(12), l = tap(2), s = tap(9); if (a && kreuz) marke(...kreuz); if (l) loeschen(); if (b || c || s) return zu(); }
    if (malen) zeichnen();
  }
  function karteBauen() {
    cv = $('gkBild'); g = cv.getContext('2d'); $('gkZu').addEventListener('click', zu); $('gkWeg').addEventListener('click', loeschen); $('pNaviWeg').addEventListener('click', loeschen); $('gkPlus').addEventListener('click', () => naeher(1.5)); $('gkMinus').addEventListener('click', () => naeher(1 / 1.5));
    addEventListener('keyup', e => unten.delete(e.code)); addEventListener('blur', () => unten.clear()); cv.addEventListener('wheel', e => { e.preventDefault(); naeher(Math.exp(-clamp(e.deltaY, -240, 240) * .0018), e.clientX, e.clientY); }, { passive: false }); cv.addEventListener('contextmenu', e => { e.preventDefault(); loeschen(); });
    cv.addEventListener('pointerdown', e => { if (e.button) return; kreuz = null; try { cv.setPointerCapture(e.pointerId); } catch (f) { } finger.set(e.pointerId, [e.clientX, e.clientY]); zug = finger.size === 1 ? { x: e.clientX, y: e.clientY, weit: false } : zug && Object.assign(zug, { weit: true }); });
    cv.addEventListener('pointermove', e => {
      const f = finger.get(e.pointerId); if (!f || !zug) return; const vor = [...finger.values()].map(q => q.slice()); const dx = e.clientX - f[0], dy = e.clientY - f[1]; if (!zug.weit && hyp(e.clientX - zug.x, e.clientY - zug.y) < 7) return; if (!zug.weit) { zug.weit = true; f[0] = e.clientX; f[1] = e.clientY; return; } f[0] = e.clientX; f[1] = e.clientY;
      if (finger.size === 2) { const [a, b] = [...finger.values()], [m, n] = vor; naeher(hyp(a[0] - b[0], a[1] - b[1]) / Math.max(1, hyp(m[0] - n[0], m[1] - n[1])), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } cx -= dx / finger.size / k(); cz -= dy / finger.size / k(); begrenzen();
    });
    const los = e => { if (!finger.delete(e.pointerId)) return; if (e.type === 'pointerup' && zug && !zug.weit && !finger.size) marke(e.clientX, e.clientY); if (!finger.size) zug = null; }; cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
    $('mapBig').addEventListener('click', e => { if (!A.frei()) return; const r = e.currentTarget.getBoundingClientRect(), h = World.HALF * 2; melden(setzen(((e.clientX - r.left) / r.width - .5) * h, ((e.clientY - r.top) / r.height - .5) * h)); });
  }
  return { init, update, ruhe, setzen, ort, loeschen, auf, zu, taste, lauf, groesse, zeigInfo, get offen() { return offen; }, get ziel() { return ziel; }, get weg() { return weg; }, get ecken() { return ecken; }, get pfeile() { return pfeile; } };
})();
