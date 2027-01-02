'use strict';
/* Anzeigen: Tacho, Minikarte, große Karte und Meldungen */

const $ = id => document.getElementById(id);

const Hud = (() => {
  const F = 'px "Barlow Semi Condensed",sans-serif', WASSER = '#24729c';
  const km = v => Math.round(Math.abs(v) * 3.6), num = v => Math.round(v).toLocaleString('de-DE');
  const zeit = s => { if (!s || !isFinite(s)) return '–'; const c = Math.round(s * 100), r = c % 6000; return Math.floor(c / 6000) + ':' + String(Math.floor(r / 100)).padStart(2, '0') + ',' + String(r % 100).padStart(2, '0'); };
  const HALF = World.HALF; let map, mini, mg, tac, tg, dial; const line = {};

  function init() {
    map = World.mapCanvas(); mini = $('mini'); mg = mini.getContext('2d'); tac = $('tacho'); tg = tac.getContext('2d');
    for (const t of Tracks.list) { const p = new Path2D(); for (let i = 0; i < t.n; i += 2) p[i ? 'lineTo' : 'moveTo'](t.path.x[i], t.path.z[i]); p.closePath(); line[t.id] = p; }
    { const R = World.road('meer'), p = line.meer = new Path2D(); for (let i = 0; i < R.n; i += 3) p[i ? 'lineTo' : 'moveTo'](R.x[i], R.z[i]); }
  }
  /* Zeichenflächen an die Bildschirmauflösung anpassen (nur wenn sichtbar) */
  function resize() { const d = Math.min(2, window.devicePixelRatio || 1); for (const c of [mini, tac]) { const s = Math.round(c.clientWidth * d); if (s && c.width !== s) { c.width = c.height = s; dial = null; } } }

  /* Pfeil für das eigene Auto, Spitze nach oben */
  function arrow(g, s, fill = '#e0261c') { g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .72, s * .8); g.lineTo(0, s * .42); g.lineTo(-s * .72, s * .8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = s * .42; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = fill; g.fill(); }
  const dot = (g, x, y, r, f, st = '#151618', w = r * .5) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = w; g.strokeStyle = st; g.stroke(); g.fillStyle = f; g.fill(); };

  let auftrag = null, navi = null; // laufender Auftrag und eigene Markierung: { weg, ziel }
  const pfad = (g, W, b, rand, farbe) => { if (W.length < 2) return; g.beginPath(); W.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = rand; g.lineWidth = b * 1.7; g.stroke(); g.strokeStyle = farbe; g.lineWidth = b; g.stroke(); };
  const wege = (g, b) => { if (navi) pfad(g, navi.weg, b, '#0c2f5c', '#2f9bff'); if (auftrag) pfad(g, auftrag.weg, b, '#0f3d22', '#3fdc7c'); };
  function drawMini(me, others, track, geist) { // Sterne, Aufträge und versteckte Autos stehen absichtlich nicht auf der Karte: man soll sie suchen
    const s = mini.width, r = s / 2, q = s / 190, z = q * .62 * lerp(1, .68, clamp(me.speed / 65, 0, 1)), R = r * 1.55 / z, phi = me.yaw - Math.PI, g = mg;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = WASSER; g.fillRect(0, 0, s, s); g.translate(r, r * 1.2); g.rotate(phi); g.scale(z, z); g.translate(-me.x, -me.z);
    const x0 = Math.max(-HALF, me.x - R), z0 = Math.max(-HALF, me.z - R), x1 = Math.min(HALF, me.x + R), z1 = Math.min(HALF, me.z + R);
    if (x1 > x0 && z1 > z0) g.drawImage(map, (x0 + HALF) / 2, (z0 + HALF) / 2, (x1 - x0) / 2, (z1 - z0) / 2, x0, z0, x1 - x0, z1 - z0);
    if (Math.abs(me.x) + R > HALF) { g.save(); g.beginPath(); g.rect(MEER.raus > 0 ? HALF : -HALF - 4000, me.z - 2 * R, 4000, 4 * R); g.clip(); g.lineJoin = 'round'; g.strokeStyle = '#8b8674'; g.lineWidth = 13; g.stroke(line.meer); g.strokeStyle = '#fffdf6'; g.lineWidth = 8; g.stroke(line.meer); g.restore(); } // Meeresbrücke jenseits der Karte
    if (track) { g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 17; g.stroke(line[track.id]); g.strokeStyle = '#1d2f5e'; g.lineWidth = 11; g.stroke(line[track.id]); }
    const A = track ? null : auftrag;
    if (A) pfad(g, A.weg, 5 * q / z, '#0f3d22', '#3fdc7c'); else if (navi && !track) pfad(g, navi.weg, 5 * q / z, '#0c2f5c', '#2f9bff');
    for (const o of others) if (Math.abs(o.x - me.x) < R && Math.abs(o.z - me.z) < R) dot(g, o.x, o.z, (track ? 4.4 : 3) * q / z, track ? o.farbe : '#fdfdfa', '#151618', 2 * q / z);
    if (geist && Math.abs(geist.x - me.x) < R && Math.abs(geist.z - me.z) < R) { g.globalAlpha = .8; dot(g, geist.x, geist.z, 4.4 * q / z, geist.farbe, '#fff', 2 * q / z); g.globalAlpha = 1; }
    g.setTransform(q, 0, 0, q, r, r * 1.2); arrow(g, 9.5);
    // Ziel eines angenommenen Auftrags: bleibt am Rand der Karte sichtbar
    const marke = (x, y, f, t) => { const dx = (x - me.x) * z, dy = (y - me.z) * z, c = Math.cos(phi), n = Math.sin(phi); let u = dx * c - dy * n, v = dx * n + dy * c + r * .2; const l = Math.hypot(u, v), m = r * .86; if (l > m) { u *= m / l; v *= m / l; } g.setTransform(q, 0, 0, q, r + u, r + v); dot(g, 0, 0, 8.5, f, '#151618', 2.5); g.fillStyle = '#151618'; g.font = '700 14' + F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, .8); };
    if (A && A.ziel) marke(A.ziel.x, A.ziel.z, '#3fdc7c', '★'); else if (!A && navi && !track) { marke(navi.ziel.x, navi.ziel.z, '#2f9bff', ''); dot(g, 0, 0, 3, '#fff', '#fff', 0); }
    // Norden
    const a = phi - Math.PI / 2; g.setTransform(q, 0, 0, q, r + Math.cos(a) * r * .84, r + Math.sin(a) * r * .84); dot(g, 0, 0, 8.5, '#fdfdfa', '#151618', 2); g.fillStyle = '#151618'; g.font = '700 13' + F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, .8);
  }

  const A0 = Math.PI * .75, SW = Math.PI * 1.5, MAX = 360;
  function drawTacho(c) {
    const s = tac.width, q = s / 230, g = tg;
    if (!dial) {
      dial = document.createElement('canvas'); dial.width = dial.height = s; const d = dial.getContext('2d'); d.setTransform(q, 0, 0, q, s / 2, s / 2);
      d.beginPath(); d.arc(0, 0, 111, 0, TAU); d.fillStyle = '#151618e6'; d.fill(); d.lineWidth = 4; d.strokeStyle = '#fdfdfa'; d.stroke();
      d.textAlign = 'center'; d.textBaseline = 'middle'; d.strokeStyle = d.fillStyle = '#fdfdfa'; d.font = '600 16' + F;
      for (let v = 0; v <= MAX; v += 10) { const a = A0 + SW * v / MAX, x = Math.cos(a), y = Math.sin(a), big = v % 40 === 0, in0 = big ? 78 : v % 20 ? 87 : 83; d.lineWidth = big ? 3.4 : v % 20 ? 1.4 : 2.2; d.beginPath(); d.moveTo(x * in0, y * in0); d.lineTo(x * 91, y * 91); d.stroke(); if (big) d.fillText(v, x * 63, y * 63); }
      d.fillStyle = '#ffffff24'; d.beginPath(); d.arc(0, 0, 104, A0, A0 + SW); d.arc(0, 0, 96.5, A0 + SW, A0, true); d.closePath(); d.fill();
      d.fillStyle = '#c9ccd0'; d.font = '500 15' + F; d.fillText('km/h', 0, 33);
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s, s); g.drawImage(dial, 0, 0); g.setTransform(q, 0, 0, q, s / 2, s / 2);
    // Nitro als blauer Bogen außen
    if (c.nitro > .005) { g.fillStyle = c.nOn ? '#9fe0ff' : '#2f9cff'; g.beginPath(); g.arc(0, 0, 104, A0, A0 + SW * c.nitro); g.arc(0, 0, 96.5, A0 + SW * c.nitro, A0, true); g.closePath(); g.fill(); }
    const v = Math.abs(c.vf) * 3.6, a = A0 + SW * clamp(v, 0, MAX + 6) / MAX; g.rotate(a); g.fillStyle = '#ff4a2c'; g.beginPath(); g.moveTo(40, -4); g.lineTo(93, -1.4); g.lineTo(93, 1.4); g.lineTo(40, 4); g.closePath(); g.fill(); g.rotate(-a);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fdfdfa'; g.font = '700 50' + F; g.fillText(Math.round(v), 0, 3);
    g.font = '600 18' + F; g.fillStyle = '#ffcf5c'; g.fillText(c.vf < -.6 ? 'Rückwärts' : 'Gang ' + c.gear, 0, 68); g.fillStyle = c.nitro > .05 ? '#7cc4ff' : '#8a8f95'; g.font = '600 13' + F; g.fillText('Nitro', 0, 89);
  }

  /* Übersichtskarte in der Pause */
  function drawMap(cv, me, track) {
    const g = cv.getContext('2d'), k = 450 / HALF; g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(map, 0, 0, 900, 900); g.setTransform(k, 0, 0, k, 450, 450); const q = .5 / k;
    if (track) { g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 34 * q; g.stroke(line[track.id]); g.strokeStyle = '#1d2f5e'; g.lineWidth = 22 * q; g.stroke(line[track.id]); }
    if (!track) { wege(g, 12 * q); if (navi) dot(g, navi.ziel.x, navi.ziel.z, 20 * q, '#2f9bff', '#fff', 9 * q); if (auftrag && auftrag.ziel) dot(g, auftrag.ziel.x, auftrag.ziel.z, 20 * q, '#3fdc7c', '#151618', 7 * q); }
    g.setTransform(1, 0, 0, 1, clamp(450 + me.x * k, 24, 876), clamp(450 + me.z * k, 24, 876)); g.rotate(Math.PI - me.yaw); arrow(g, 19);
  }

  /* Bausteine für die große Karte vom Navi */
  const meer = (g, b, h) => { g.fillStyle = WASSER; g.fillRect(0, 0, b, h); };
  function karte(g) { g.lineJoin = 'round'; g.strokeStyle = '#8b8674'; g.lineWidth = 13; g.stroke(line.meer); g.strokeStyle = '#fffdf6'; g.lineWidth = 8; g.stroke(line.meer); g.drawImage(map, -HALF, -HALF, 2 * HALF, 2 * HALF);
    const r = 110, h = HALF; for (const [x, z, b, t, x0, z0, x1, z1] of [[-h, -h, r, 2 * h, -h, 0, r - h, 0], [h - r, -h, r, 2 * h, h, 0, h - r, 0], [-h, -h, 2 * h, r, 0, -h, 0, r - h], [-h, h - r, 2 * h, r, 0, h, 0, h - r]]) { const v = g.createLinearGradient(x0, z0, x1, z1); v.addColorStop(0, WASSER); v.addColorStop(1, WASSER + '00'); g.fillStyle = v; g.fillRect(x, z, b, t); } // Rand vom Kartenbild geht weich ins Meer über
    g.save(); g.beginPath(); g.rect(MEER.raus > 0 ? h - r : -h - 4000, -h, 4000 + r, 2 * h); g.clip(); g.strokeStyle = '#fffdf6'; g.lineWidth = 8; g.stroke(line.meer); g.restore(); }

  let mT, pT;
  const zusatz = (e, t) => { const i = document.createElement('i'); i.lang = 'ja'; i.className = 'ja'; i.textContent = t; e.prepend(i); }; // japanisches Schmuckwort
  function msg(t, sub = '', o = {}) { const e = $('meldung'); e.textContent = t; if (o.ja) zusatz(e, o.ja); if (sub) { const s = document.createElement('small'); s.textContent = sub; e.append(s); } e.className = 'an' + (o.blau ? ' blau' : ''); clearTimeout(mT); mT = setTimeout(() => e.classList.remove('an'), o.t || 2000); }
  function points(t, sub = '', hold = 0, ja = '') { const e = $('punkte'); e.textContent = t; if (ja) zusatz(e, ja); if (sub) { const s = document.createElement('span'); s.textContent = sub; e.append(s); } e.classList.add('an'); clearTimeout(pT); if (hold) pT = setTimeout(() => e.classList.remove('an'), hold); }
  const hush = () => { clearTimeout(mT); clearTimeout(pT); $('meldung').classList.remove('an'); $('punkte').classList.remove('an'); $('foto').classList.remove('an'); };
  /* Tastenliste, z. B. [['Leertaste', 'Handbremse']] */
  function keys(el, list) { el.textContent = ''; for (const [k, t] of list) { const s = document.createElement('span'); s.className = 'kb'; for (const q of k.split(' ')) { const b = document.createElement('kbd'); b.textContent = q; s.append(b); } s.append(t); el.append(s); } }

  return { set auftrag(a) { auftrag = a; }, set navi(n) { navi = n; }, pfeil: arrow, meer, karte, wege, init, resize, drawMini, drawTacho, drawMap, msg, points, hush, keys, km, num, zeit };
})();
