'use strict';
/* Aufträge: Leute in der Stadt winken am Straßenrand. Wer im gelben Kreis anhält und mit E bestätigt, bekommt eine Aufgabe.
   Fünf Arten: Fahrgast, Pakete, heiße Suppe, Burnout-Show und Blitzerfoto. */
const Auftrag = (() => {
  const RING = 3.4, MI = KARTE.miami, NAMEN = MI ? ['Luis', 'Carmen', 'Diego', 'Rosa', 'Tony', 'Maria', 'José', 'Emma', 'Jake', 'Lola', 'Rico', 'Mia'] : ['Mika', 'Yuki', 'Kenta', 'Hana', 'Sora', 'Emi', 'Taro', 'Rin', 'Daiki', 'Aiko', 'Jun', 'Nana'], ZIEL = '#35c46a', GELB = '#ffc21a';
  // Orte außerhalb der Stadt: Name, x, z, Text
  const ORTE = MI ? [['Flughafen', -560, -478, 'Mein Flug geht gleich!'], ['Hafen', 480, 252, 'Das Kreuzfahrtschiff legt gleich ab!'], ['Leuchtturm', 640, 1262, 'Dort ist es wunderschön.'], ['Sumpf', -1118, 60, 'Ich will Alligatoren sehen!'], ['Stadion', -430, -1214, 'Das Spiel fängt gleich an!'], ['Aussichtsberg', MIAMI.HUGEL.x, MIAMI.HUGEL.z, 'Von oben sieht man ganz Costa Brisa.'], ['Villa Coral', 98, 960, 'Dort steigt heute eine Party!'], ['Nordstrand', 1010, -1116, 'Dort ist es schön ruhig.']] : [['Flugplatz', -372, 118, 'Mein Flugzeug geht gleich!'], ['Strand', -13, 640, 'Ich will schwimmen gehen!'], ['Gipfel', -262, -334, 'Von oben sieht man die ganze Insel.'], ['Rummel', -14, 547, 'Das Riesenrad wartet!'], ['Rennstrecke', 268, 128, 'Das Rennen fängt gleich an!'], ['Nordküste', 38, -545, 'Dort ist es schön ruhig.']];
  const ARTEN = ['taxi', 'paket', 'suppe', 'burnout', 'blitz', 'taxi', 'paket'], MANN = ['mann', 'frau', MI ? 'frau' : 'kimono', 'mann', 'frau'];
  const SUPPE = MI ? 'Kaffee' : 'Suppe'; let scene, api, plaetze = [], kunden = [], gast, lauf = null, ringe = [], saeule, an = false, netz = null, weg = [], uhr = 0, wegT = 0, pause = 0, nr = 0, letzte = '', fernT = 2;
  const r = Math.random, wahl = a => a[r() * a.length | 0], T = () => $('auftrag');

  /* ---------- Straßennetz für die Wegsuche: Straßen, Stadtraster, Flugplatz ---------- */
  function netzBauen() {
    const K = [], kante = (a, b) => { const d = Math.hypot(K[a].x - K[b].x, K[a].z - K[b].z); K[a].e.push([b, d]); K[b].e.push([a, d]); }, neu = (x, z) => K.push({ x, z, e: [] }) - 1, naechste = (x, z, von, bis) => { let b = 1e9, i = -1; for (let k = von; k < bis; k++) { const d = Math.hypot(K[k].x - x, K[k].z - z); if (d < b) { b = d; i = k; } } return [i, b]; };
    const kette = P => { let v = -1; const a = K.length; for (const [x, z] of P) { const k = neu(x, z); if (v >= 0) kante(v, k); v = k; } return [a, K.length]; }, S = [];
    const teile = (a, b) => { const n = 9; return Array.from({ length: n + 1 }, (_, i) => [lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)]); }, stadt = [], ecke = {};
    for (const t of STADT.teile) for (let i = t.i0; i <= t.i1; i++) for (let j = t.j0; j <= t.j1; j++) ecke[i + '|' + j] = neu(STADT.X(i), STADT.Z(j));
    const strasse = (a, b) => { const P = teile([K[a].x, K[a].z], [K[b].x, K[b].z]).slice(1, -1); let v = a; for (const [x, z] of P) { const k = neu(x, z); kante(v, k); v = k; } kante(v, b); };
    for (const t of STADT.teile) for (let i = t.i0; i <= t.i1; i++) for (let j = t.j0; j <= t.j1; j++) { if (i < t.i1) strasse(ecke[i + '|' + j], ecke[i + 1 + '|' + j]); if (j < t.j1) strasse(ecke[i + '|' + j], ecke[i + '|' + (j + 1)]); }
    if (MI) for (const j of [18, 21, 26]) strasse(ecke['15|' + j], ecke['17|' + j]); // unter der Hochstraße hindurch
    stadt.push(0, K.length);
    for (const R of World.roads) { if (/^(drift|pass)/.test(R.name)) continue; const P = []; for (let i = 0; i < R.n; i += 3) P.push([R.x[i], R.z[i]]); if (!R.closed) P.push([R.x[R.n - 1], R.z[R.n - 1]]); const [a, b] = kette(P); if (R.closed) kante(b - 1, a); S.push([a, b, R]); }
    if (MI) S.push(kette([[424, 250], [480, 252], [660, 262]]).concat(null), kette([[-612, -450], [-560, -478], [-460, -490]]).concat(null)); else S.push(kette([[-346, 236], [-372, 200], [-376, 118], [-400, 50], [-434, 40]]).concat(null), kette([[194, 133], [215, 126], [268, 128], [215, 118]]).concat(null));
    if (MI) { const [a, b] = S[1]; for (let k = a; k < b; k++) { const q = naechste(K[k].x, K[k].z, stadt[0], stadt[1]); if (q[1] < 7) kante(k, q[0]); } } // die Miami-Runde läuft auf den Stadtstraßen mit
    for (const [a, b, R] of S) if (!R || !R.closed) for (const k of [a, b - 1]) { let q = naechste(K[k].x, K[k].z, stadt[0], stadt[1]); if (q[1] < 16) kante(k, q[0]); for (const [c, d] of S) if (c !== a) { q = naechste(K[k].x, K[k].z, c, d); if (q[1] < 14) kante(k, q[0]); } }
    netz = K;
  }
  function suche(x0, z0, x1, z1) { // kürzester Weg auf den Straßen (Dijkstra mit einfachem Haufen)
    if (!netz) netzBauen(); const K = netz, nah = (x, z) => { let b = 1e9, i = 0; K.forEach((q, k) => { const d = Math.hypot(q.x - x, q.z - z); if (d < b) { b = d; i = k; } }); return i; }, a = nah(x1, z1), b = nah(x0, z0), D = new Float64Array(K.length).fill(1e9), V = new Int32Array(K.length).fill(-1), H = [[0, a]]; D[a] = 0;
    const rein = q => { let i = H.push(q) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= q[0]) break; H[i] = H[p]; i = p; } H[i] = q; }, raus = () => { const o = H[0], q = H.pop(); if (H.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= q[0]) break; H[i] = H[c]; i = c; } H[i] = q; } return o; };
    while (H.length) { const [d, k] = raus(); if (k === b) break; if (d > D[k]) continue; const v = V[k] < 0 ? null : K[V[k]], ux = v ? K[k].x - v.x : 0, uz = v ? K[k].z - v.z : 0, ul = Math.hypot(ux, uz) || 1;
      for (const [n, l0] of K[k].e) { const l = l0 + (v && l0 > .5 && ((K[n].x - K[k].x) * ux + (K[n].z - K[k].z) * uz) / l0 / ul < .7 ? 14 : 0); if (d + l < D[n]) { D[n] = d + l; V[n] = k; rein([D[n], n]); } } } // Abbiegen zählt wie 14 m extra, sonst geht es im Zickzack durch die Stadt
    const W = []; if (D[b] < 1e8) for (let k = b; k >= 0; k = V[k]) W.push([K[k].x, K[k].z, K[k].e.length > 2]); W.push([x1, z1]); return { w: W, l: laenge(W) + (W.length ? Math.hypot(W[0][0] - x0, W[0][1] - z0) : 0) };
  }
  function nahe(x, z) { if (!netz) netzBauen(); let b = 1e9, i = 0; netz.forEach((q, k) => { const d = Math.hypot(q.x - x, q.z - z); if (d < b && Math.abs(q.x) < World.HALF) { b = d; i = k; } }); return { x: netz[i].x, z: netz[i].z, d: b }; } // nächster Punkt auf einer Straße dieser Karte
  const laenge = W => { let l = 0; for (let i = 1; i < W.length; i++) l += Math.hypot(W[i][0] - W[i - 1][0], W[i][1] - W[i - 1][1]); return l; };

  /* ---------- Aufbau ---------- */
  function init(sc, a) {
    scene = sc; api = a;
    // Haltestellen: freie Stellen am Bordstein. Kreis auf der Straße, die Person dahinter auf dem Gehweg
    for (const { x: bx, z: bz } of STADT.bloecke) for (let s = 0; s < 4; s++) for (const u of [-13, 0, 13]) {
      const n = [[0, 1], [0, -1], [1, 0], [-1, 0]][s], t = [n[1], n[0]], P = o => [bx + n[0] * o + t[0] * u, bz + n[1] * o + t[1] * u], [x, z] = P(31), [px, pz] = P(27.1);
      if (MI && World.roadAt(x, z)) continue; // nicht auf der Rennrunde
      if (NPC.frei(px, pz) < .5 || [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4], [1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]].some(([a, b]) => NPC.frei(x + a, z + b) < .6) || Math.hypot(x - City.WERK.x, z - City.WERK.z) < 26) continue; plaetze.push({ x, z, px, pz, yaw: Math.atan2(n[0], n[1]) });
    }
    const flach = (f, r0, r1) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: .85, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); m.renderOrder = 2; return m; };
    const zeichen = (f, t) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#1a1512'; g.beginPath(); g.arc(64, 56, 52, 0, TAU); g.moveTo(44, 100); g.lineTo(64, 126); g.lineTo(84, 100); g.fill(); g.fillStyle = f; g.beginPath(); g.arc(64, 56, 45, 0, TAU); g.fill(); g.fillStyle = '#1a1512'; g.font = '700 74px "Barlow Semi Condensed",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 60); const q = new THREE.CanvasTexture(c); q.encoding = THREE.sRGBEncoding; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: q, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(1.5, 1.5, 1); s.renderOrder = 6; return s; };
    for (let k = 0; k < 5; k++) { const p = NPC.extra(scene, MANN[k]), g = new THREE.Group(), ring = flach(GELB, RING - .45, RING), innen = flach(GELB, 0, RING - .45), s = zeichen(GELB, '!'); innen.material.opacity = .16; g.add(ring, innen); scene.add(g, s); kunden.push({ p, g, ring, s, platz: null, art: '', name: '' }); }
    gast = NPC.extra(scene, 'frau');
    const z = new THREE.Group(), zr = flach(ZIEL, RING - .45, RING), zi = flach(ZIEL, 0, RING - .45); zi.material.opacity = .2; z.add(zr, zi); scene.add(z);
    const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 128); v.addColorStop(0, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(255,255,255,.75)'); g.fillStyle = v; g.fillRect(0, 0, 4, 128);
    saeule = new THREE.Mesh(new THREE.CylinderGeometry(RING - .3, RING - .3, 46, 28, 1, true).translate(0, 23, 0), new THREE.MeshBasicMaterial({ color: ZIEL, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false })); saeule.renderOrder = 4; z.add(saeule); ringe = { ziel: z, zr }; z.visible = false; verstecken();
  }
  const weit = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  function verstecken() { for (const k of kunden) { k.g.visible = k.s.visible = false; k.p.aus = true; k.platz = null; } gast.aus = true; if (ringe.ziel) ringe.ziel.visible = false; weg = []; $('auftrag').hidden = true; }
  function stellen(k, i) { // einen Kunden an eine freie Haltestelle stellen
    const me = api.me(), frei = plaetze.filter(p => kunden.every(q => q === k || !q.platz || weit(q.platz, p) > 60) && Math.hypot(p.x - me.x, p.z - me.z) > 25); if (!frei.length) return;
    if (MI) frei.sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)); // Miami ist groß: Kunden warten in deiner Nähe
    const p = MI ? frei[Math.pow(r(), 1.6) * Math.min(frei.length, 260) | 0] : wahl(frei), da = kunden.filter(q => q !== k && q.platz).map(q => q.art), rest = ARTEN.filter(a => !da.includes(a)); k.platz = p; k.art = wahl(rest.length ? rest : ARTEN); k.name = wahl(NAMEN.filter(n => !kunden.some(q => q !== k && q.name === n)));
    Object.assign(k.p, { x: p.px, z: p.pz, fx: p.px, fz: p.pz, yaw: p.yaw, fyaw: p.yaw, y: STADT.YS, h: 0, vy: 0, schreck: 0, wink: 0, aus: false }); k.g.position.set(p.x, STADT.Y + .06, p.z); k.g.visible = k.s.visible = true;
  }
  function start() { ende(); an = true; if (!netz) netzBauen(); kunden.forEach(stellen); pause = 1.2; }
  function stop() { ende(); an = false; verstecken(); }

  /* ---------- Ablauf ---------- */
  const zeitFuer = l => Math.round(15 + l / 14), herzen = n => '♥'.repeat(n) + '♡'.repeat(3 - n);
  function annehmen(k) {
    const me = api.me(), P = k.platz, L = lauf = { k, art: k.art, name: k.name, ziele: [], i: 0, t: 0, max: 0, voll: 100, show: 0, text: '', titel: '' }, stadt = (von, min, max) => { const q = plaetze.filter(p => weit(p, von) > min && weit(p, von) < max); return wahl(q.length ? q : plaetze); };
    if (L.art === 'taxi') { const o = wahl(ORTE.filter(q => q[0] !== letzte)); letzte = o[0]; L.ziele = [{ x: o[1], z: o[2], n: o[0] }]; L.titel = 'Fahrgast: ' + k.name; L.text = 'Bring mich zum Ziel: ' + o[0]; L.wort = o[3]; k.p.aus = true; }
    if (L.art === 'paket') { let v = P; for (let i = 0; i < 3; i++) { v = stadt(v, 90, 210); L.ziele.push({ x: v.x, z: v.z, n: `Paket ${i + 1} von 3`, p: v }); } L.titel = 'Pakete für ' + k.name; L.text = 'Bring drei Pakete in die Stadt'; L.wort = 'Bitte schnell ausliefern!'; }
    if (L.art === 'suppe') { const v = stadt(P, 190, 420); L.ziele = [{ x: v.x, z: v.z, n: SUPPE + ' abgeben', p: v }]; L.titel = (MI ? 'Kubanischer Kaffee von ' : 'Heiße Suppe von ') + k.name; L.text = MI ? 'Nicht anstoßen, sonst schwappt er über' : 'Nicht anstoßen, sonst schwappt sie über'; L.wort = 'Fahr vorsichtig!'; }
    if (L.art === 'burnout') { L.soll = 10000; L.max = L.t = 40; L.titel = 'Burnout-Show für ' + k.name; L.text = 'Gas und Bremse zusammen drücken'; L.wort = 'Zeig mir einen Burnout!'; }
    if (L.art === 'blitz') { const b = wahl(Props.blitzer.slice().sort((a, b) => weit({ x: a.tx, z: a.tz }, P) - weit({ x: b.tx, z: b.tz }, P)).slice(0, 4)); L.b = b; L.tempo = b.limit + 40; L.ziele = [{ x: b.tx, z: b.tz, n: b.name, durch: true }]; L.titel = 'Blitzerfoto für ' + k.name; L.text = `Lass dich mit ${L.tempo} km/h blitzen`; L.wort = 'Ich sammle Blitzerfotos!'; }
    if (L.ziele.length) { let x = me.x, z = me.z, l = 0; for (const q of L.ziele) { l += suche(x, z, q.x, q.z).l; x = q.x; z = q.z; } L.max = L.t = zeitFuer(l) + (L.ziele.length - 1) * 4 + (L.art === 'suppe' ? 8 : L.art === 'blitz' ? 25 : 0); }
    for (const q of kunden) { q.g.visible = q.s.visible = false; if (q !== k) q.p.aus = true; } if (!k.p.aus) k.p.wink = 2.5; Snd.play.lap(); Hud.msg(L.wort, L.text, { t: 3600, ja: '依頼' }); zielSetzen(); karte();
  }
  function zielSetzen() {
    const L = lauf, q = L && L.ziele[L.i]; ringe.ziel.visible = !!q; weg = []; wegT = 0; if (!q) return; ringe.ziel.position.set(q.x, World.ground(q.x, q.z).y + .06, q.z); gast.aus = true;
    if (q.p) Object.assign(gast, { x: q.p.px, z: q.p.pz, fx: q.p.px, fz: q.p.pz, yaw: q.p.yaw, fyaw: q.p.yaw, y: STADT.YS, h: 0, vy: 0, schreck: 0, wink: 0, aus: false, boden: false, wegIn: 0 });
  }
  function ende() { lauf = null; Hud.auftrag = null; if (ringe.ziel) ringe.ziel.visible = false; weg = []; $('auftrag').hidden = true; $('pAuftrag').hidden = true; }
  function weiter() { ende(); for (const k of kunden) if (k.platz) { k.p.aus = false; k.g.visible = k.s.visible = true; } pause = 2.5; }
  function abbruch(grund = 'Auftrag abgebrochen', sub = '') { if (!lauf) return; const k = lauf.k; k.p.aus = false; Hud.msg(grund, sub, { t: 2600, blau: true }); Snd.play.nope(); gast.aus = true; weiter(); stellen(k); }
  function geschafft() {
    const L = lauf, S = api.S, me = api.me(), z = L.t / L.max; let n = z > .38 ? 3 : z > .15 ? 2 : 1; if (L.art === 'suppe') n = Math.min(n, L.voll >= 85 ? 3 : L.voll >= 50 ? 2 : 1);
    S.auftr++; S.herz += n; api.store(); Snd.play.win(); Fx.confetti(me.x, me.y, me.z); me.nitro = 1;
    const frei = S.auftr === api.ZIEL_LACK; Hud.msg(frei ? 'Neuer Lack freigeschaltet!' : 'Auftrag geschafft ' + herzen(n), frei ? 'Rosé-Gold gibt es jetzt in der Werkstatt' : S.auftr < api.ZIEL_LACK ? `Noch ${api.ZIEL_LACK - S.auftr} bis zum Lack Rosé-Gold` : `Schon ${S.auftr} Aufträge erledigt`, { t: frei ? 5500 : 3400, ja: 'ありがとう' }); if (frei) api.lack();
    if (L.art === 'taxi') { // aussteigen, winken, später gehen
      const c = Math.cos(me.yaw), s = Math.sin(me.yaw); let x = me.x + c * 2.3, w = me.z - s * 2.3; if (NPC.frei(x, w) < .4) { x = me.x - c * 2.3; w = me.z + s * 2.3; } const y = Math.atan2(me.x - x, me.z - w); Object.assign(gast, { x, z: w, fx: x, fz: w, yaw: y, fyaw: y, y: World.ground(x, w).y, h: 0, vy: 0, schreck: 0, wink: 5, aus: false, boden: true, wegIn: 14 });
    } else { gast.wink = 4; gast.wegIn = 14; if (L.art === 'burnout') L.k.p.wink = 5; }
    const k = L.k; weiter(); if (L.art === 'burnout') { k.g.visible = k.s.visible = false; k.platz = null; k.neu = 9; } else stellen(k);
  }
  /* Karte links oben: Aufgabe, Zeit, Entfernung und Richtungspfeil */
  let alt = ''; const setz = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
  function karte() {
    const L = lauf, me = api.me(); $('auftrag').hidden = !L; $('pAuftrag').hidden = !L; if (!L) return; const q = L.ziele[L.i], e = $('auftrag'); setz('aufTitel', L.titel); setz('aufText', L.art === 'paket' ? q.n : L.text); setz('aufZeit', Hud.zeit(Math.max(.01, L.t)).split(',')[0]); $('aufBalken').style.width = clamp(L.t / L.max * 100, 0, 100) + '%'; e.classList.toggle('knapp', L.t < 10);
    let info = ''; if (L.art === 'suppe') info = `${SUPPE}: ${Math.round(L.voll)} %`; if (L.art === 'burnout') info = `${Hud.num(Math.min(L.show, L.soll))} von ${Hud.num(L.soll)}`; const d = q ? wegRest(me, q) : 0; if (q) info = (d > 950 ? (d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(d / 10) * 10 + ' m') + (info ? '  ·  ' + info : ''); setz('aufInfo', info);
    const p = $('aufPfeil'); p.style.display = q ? '' : 'none'; if (q) { let zx = q.x, zz = q.z; if (weg.length > 3 && d > 60) { let i = 0, b = 1e9; weg.forEach((w, k) => { const a = Math.hypot(w[0] - me.x, w[1] - me.z); if (a < b) { b = a; i = k; } }); let l = 0; while (i < weg.length - 1 && l < 26) { l += Math.hypot(weg[i + 1][0] - weg[i][0], weg[i + 1][1] - weg[i][1]); i++; } [zx, zz] = weg[i]; } p.style.transform = `rotate(${(-angDiff(Math.atan2(zx - me.x, zz - me.z), api.blick())).toFixed(2)}rad)`; }
  }
  function wegRest(me, q) { if (weg.length < 2) return Math.hypot(q.x - me.x, q.z - me.z); let b = 1e9, i = 0; weg.forEach((w, k) => { const a = Math.hypot(w[0] - me.x, w[1] - me.z); if (a < b) { b = a; i = k; } }); return laenge(weg.slice(i)) + (i < weg.length - 1 ? 0 : Math.hypot(q.x - me.x, q.z - me.z)); }

  function update(dt, cam) {
    if (!an) return; uhr += dt; const me = api.me(), puls = .5 + .5 * Math.sin(uhr * 4); if (pause > 0) pause -= dt;
    for (const k of kunden) {
      if (k.neu > 0 && (k.neu -= dt) <= 0) stellen(k); if (!k.platz || !k.g.visible) continue; const p = k.p, d = Math.hypot(me.x - k.platz.x, me.z - k.platz.z); k.ring.material.opacity = .55 + puls * .4; k.s.position.set(p.x, p.y + p.h + 2.75 + Math.sin(uhr * 2.4) * .09, p.z); const e = clamp(Math.hypot(cam.x - p.x, cam.z - p.z) / 26, 1, 4.5); k.s.scale.set(1.3 * e, 1.3 * e, 1); k.s.position.y += (e - 1) * .65; if (d < 34 && p.wink <= 0) p.wink = 1.6;
    }
    if (MI && !lauf && (fernT -= dt) <= 0) { fernT = 2; for (const k of kunden) if (k.platz && Math.hypot(k.platz.x - me.x, k.platz.z - me.z) > 900) stellen(k); }
    if (gast.wegIn > 0 && !gast.aus && (gast.wegIn -= dt) <= 0) gast.aus = true;
    if (!lauf) { // im gelben Kreis anhalten
      const k = pause > 0 ? null : kunden.find(k => k.platz && k.g.visible && Math.hypot(me.x - k.platz.x, me.z - k.platz.z) < RING + .6); if (!k) return; if (me.speed > 2.2 || me.bo > .1) { if (me.speed < 14) Hud.points('Anhalten für den Auftrag', '', 500); } else api.kreis('Auftrag annehmen', () => annehmen(k)); return;
    }
    const L = lauf, q = L.ziele[L.i]; L.t -= dt; if (L.t <= 0) return abbruch('Zeit vorbei', 'Such dir einen neuen Auftrag');
    if (q) {
      ringe.zr.material.opacity = .6 + puls * .4; const nah = Math.hypot(me.x - q.x, me.z - q.z); saeule.material.opacity = clamp((nah - 5) / 25, 0, 1) * .8; if ((wegT -= dt) <= 0) { wegT = 1.5; weg = nah > 45 ? suche(me.x, me.z, q.x, q.z).w : []; } if (nah < 40 && q.p && gast.wink <= 0) gast.wink = 1.6;
      if (q.durch && nah < 12 && me.vx * L.b.dx + me.vz * L.b.dz < -4) Hud.points('Falsche Seite: dreh um und fahr zurück', '', 2200); // Blitzer lösen nur in einer Fahrtrichtung aus
      if (!q.durch && nah < RING + .8 && Math.abs(me.y - World.ground(q.x, q.z).y) < 2) { if (me.speed > 2.5) { if (me.speed < 14) Hud.points('Anhalten', '', 400); } else api.kreis({ taxi: 'Fahrgast aussteigen lassen', paket: 'Paket abgeben', suppe: SUPPE + ' abgeben' }[L.art], abgeben); }
    }
    Hud.auftrag = { weg, ziel: q }; if ((nr = (nr + 1) % 4) === 0) karte();
  }
  function abgeben() { const L = lauf; if (!L) return; if (++L.i >= L.ziele.length) return geschafft(); gast.wink = 3; Snd.play.star(); Hud.msg('Abgeliefert', `Noch ${L.ziele.length - L.i} ${L.ziele.length - L.i > 1 ? 'Pakete' : 'Paket'}`, { t: 1500 }); zielSetzen(); karte(); }
  /* Meldungen aus dem Spiel */
  function stoss(v) { const L = lauf; if (!L || L.art !== 'suppe' || v < 2.5) return; L.voll = Math.max(0, L.voll - Math.min(45, v * 2.4)); if (L.voll <= 0) abbruch(MI ? 'Der Kaffee ist verschüttet' : 'Die Suppe ist verschüttet', 'Beim nächsten Mal vorsichtiger'); else Hud.points(SUPPE + ' schwappt über!', '', 900); }
  function burnout(v) { const L = lauf; if (!L || L.art !== 'burnout' || !v) return; if (Math.hypot(api.me().x - L.k.p.x, api.me().z - L.k.p.z) > 45) { if (r() < .05) Hud.points('Zu weit weg', '', 900); return; } L.show += v; if (L.show >= L.soll) geschafft(); }
  function blitz(b, v) { const L = lauf; if (!L || L.art !== 'blitz' || b !== L.b) return; if (v >= L.tempo) geschafft(); else Hud.msg('Zu langsam', `${v} km/h, du brauchst ${L.tempo}`, { t: 2200 }); }
  const punkte = () => an && !lauf ? kunden.filter(k => k.platz && k.g.visible).map(k => k.platz) : [];
  return { init, start, stop, update, abbruch, stoss, burnout, blitz, punkte, suche, nahe, annehmen, get lauf() { return lauf; }, get kunden() { return kunden; }, get plaetze() { return plaetze; }, get gast() { return gast; }, ORTE };
})();
