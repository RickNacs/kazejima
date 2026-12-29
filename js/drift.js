'use strict';
/* Die Driftstrecken. Insel: der Momiji-Pass, kurz und eng (Verlauf in world.js, Straße „pass“). Costa Brisa: die Drift-Runde, 13 km rund um die Karte (Verlauf in karten.js, Straße „drift“).
   Hier steht, wo Start und Abschnitte sind, was Medaillen bringt und was neben der Strecke steht */
const MomijiPass = () => {
  const P = (R, i, l, dy) => Props.P(R, i, l, dy), road = () => World.road('pass'), start = () => Props.near(road(), 212, -458);
  const TEILE = [['Abfahrt 1'], ['Auffahrt 1'], ['Abfahrt 2'], ['Auffahrt 2']], MEDAILLEN = [['Bronze', 4000], ['Silber', 9000], ['Gold', 15000]];
  let gr = null; const grenzen = () => gr || (gr = (() => { const R = road(), t = (Props.near(R, 160, -331) - start() + R.n) % R.n; return [t, R.n, R.n + t, 2 * R.n]; })());
  const medaille = p => { let m = -1; MEDAILLEN.forEach(([, v], i) => { if (p >= v) m = i; }); return m; };
  const platz = () => { const R = World.road('passweg'), i = Props.near(R, 84, -379); return { x: R.x[i], y: R.y[i], z: R.z[i], r: 4.4 }; };
  function bauen() {
    const I = Props.intern, ms = I.ms, R = road(), W = World.road('passweg'), e = R.w / 2, S = start(), dark = col('#2a2628'), gy = (x, z) => World.ground(x, z).y, bei = (x, z, m) => World.amTrichter(x, z, m);
    I.startLine(R, S, R.w - .5, I.two); I.tor(R, S, e + 1.9, 8.4, '峠'); I.tor(W, Props.near(W, 73, -382), 6.2, 7.6, '峠');
    { const q = platz(), v = (w, r) => { const x = q.x + Math.cos(w) * r, z = q.z + Math.sin(w) * r; return [x, gy(x, z) + .09, z]; }, or = col('#ff9a2b'), N = 40; Japan.strahler(1.1, g => { for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; g.quad(v(b, 3.45), v(a, 3.45), v(a, 3.85), v(b, 3.85), or); g.quad(v(b, 4.05), v(a, 4.05), v(a, 4.18), v(b, 4.18), [1, 1, 1]); } }); }
    const N = World.road('north'), j = Props.near(N, 54, -385); I.roadSign(N, j - 8, 1, 'passR', 3.2, .84, 1.7, 'grau'); I.roadSign(N, j + 8, -1, 'passL', 3.2, .84, 1.7, 'grau');
    // Leitplanken: außen in den Kehren und überall, wo es daneben hinuntergeht
    for (const s of [1, -1]) { const an = []; for (let i = 0; i < R.n; i++) { const p = P(R, i, s * (e + 7)); an.push(R.k[i] * -s > .022 || World.terrainY(p[0], p[2]) < R.y[i] - 1.1); } for (let i = 0; i < R.n; i++) if ([-3, -2, -1, 0, 1, 2, 3].some(d => an[(i + d + R.n) % R.n])) I.rail(R, i, i + 1, s * (e + 1.2)); }
    // Pfeiltafeln in den Kehren, hinter der Leitplanke
    for (let i = 0; i < R.n; i += 4) { const k = R.k[i]; if (Math.abs(k) < .032) continue; const s = -Math.sign(k), p = P(R, i, s * (e + 2.6)); if (bei(p[0], p[2], 3)) continue; const h = Math.max(gy(p[0], p[2]) + .5, R.y[i] + .55), yaw = Math.atan2(R.x[i] - p[0], R.z[i] - p[2]) + s * -.55; Signs.put(k > 0 ? 'kurveL' : 'kurveR', 2.5, .98, p[0], h, p[2], yaw); for (const q of [-.8, .8]) ms.box(.09, 1.9, .09, p[0] + Math.cos(yaw) * q - Math.sin(yaw) * .09, h - 1, p[2] - Math.sin(yaw) * q - Math.cos(yaw) * .09, dark); Col.circle(p[0], p[2], .6, h + 1.2); }
    // Papierlaternen am Rand, nachts leuchten sie den Weg aus
    for (let i = 5, n = 0; i < R.n - 3; i += 6, n++) { const s = n % 2 ? 1 : -1, p = P(R, i, s * (e + 2.3)), q = P(R, i, s * (e + 1.2)); if (bei(p[0], p[2], 2) || Math.abs(i - S) < 4 || Math.abs(R.k[i]) > .032 && s === -Math.sign(R.k[i])) continue; const h = gy(p[0], p[2]), y = Math.max(h, R.y[i]) + 3.5; ms.cyl(.07, .1, y - h + .1, p[0], h, p[2], dark, 6); ms.rod([p[0], y, p[2]], [q[0], y, q[2]], .05, dark, 4); Japan.laterne(q[0], y - .55, q[2], .36, n % 3 ? '#e8301a' : '#ffcf7a'); Japan.lichter.push([q[0], y - .5, q[2], y - .5 - R.y[i], [1, .55, .28], 9]); Col.circle(p[0], p[2], .2, y); }
    // rote Ahornbäume, daher der Name
    I.allee(R, 0, R.n, 3.1, 'ahorn', 5, 3.5); I.allee(W, 4, W.n - 3, 3, 'ahorn', 4.6, 1);
  }
  return { id: 'pass', bauen, start, grenzen, medaille, platz, TEILE, MEDAILLEN };
};
const Drift = !KARTE.miami ? MomijiPass() : (() => {
  const P = (R, i, l, dy) => Props.P(R, i, l, dy), road = () => World.road('drift');
  /* Abschnitte: Name und Stelle, an der sie enden */
  const TEILE = [['Ozean', 880, 1320], ['Südküste', -985, 1392], ['Everglades', -985, -1445], ['Nordküste', 0, 0]], MEDAILLEN = [['Bronze', 15000], ['Silber', 35000], ['Gold', 60000]];
  const start = () => Props.near(road(), 1085, -1225);
  let gr = null; const grenzen = () => gr || (gr = TEILE.map(([, x, z], k) => { const R = road(); return k === TEILE.length - 1 ? R.n : (Props.near(R, x, z) - start() + R.n) % R.n; }));
  const medaille = p => { let m = -1; MEDAILLEN.forEach(([, v], i) => { if (p >= v) m = i; }); return m; };
  const platz = () => { const R = road(), i = start() - 6; return { x: R.x[i], y: R.y[i], z: R.z[i], r: 7 }; };

  function bauen() {
    const I = Props.intern, ms = I.ms, two = I.two, R = road(), e = R.w / 2, S = start(), pk = col('#ff4fa8'), tq = col('#33e1ff'), dark = col('#22252c'), strahl = Japan.strahler, licht = (x, y, z, h, c, r) => Japan.lichter.push([x, y, z, h, c, r]), gy = World.terrainY;
    const { draw, rr, fit } = Neon; draw('driftTor', 640, 100, g => { g.fillStyle = '#15131c'; g.fillRect(0, 0, 640, 100); g.textAlign = 'center'; g.fillStyle = '#ff5cb4'; fit(g, 'DRIFT-RUNDE', 320, 60, 600, 62); g.fillStyle = '#3fe3f2'; fit(g, '13 km rund um Costa Brisa', 320, 90, 600, 26); });
    // Start und Ziel mit Neontor
    { const p = P(R, S, 0), yaw = Math.atan2(R.tx[S], R.tz[S]), l = e + 1.8, H = 11.6; Miami.tor(ms, p, yaw, l, H); I.startLine(R, S, R.w - .6, two); for (const s of [0, Math.PI]) Neon.put('driftTor', 13.6, 2.12, p[0] + Math.sin(yaw + s) * .55, p[1] + H * .7 + .2, p[2] + Math.cos(yaw + s) * .55, yaw + s, null); for (const s of [-1, 1]) { const q = P(R, S, s * l); Col.circle(q[0], q[2], .8, q[1] + H); strahl(1.2, g => g.box(1.2, .3, 1.2, q[0], q[1] + H * .7 + 3, q[2], s > 0 ? pk : tq, yaw)); licht(q[0], q[1] + 6, q[2], 6, s > 0 ? [1, .4, .7] : [.3, .9, 1], 12); } }
    { const q = platz(), N = 40; strahl(1.1, g => { for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, v = (w, r) => [q.x + Math.cos(w) * r, q.y + .1, q.z + Math.sin(w) * r]; g.quad(v(a, 5.6), v(b, 5.6), v(b, 5.15), v(a, 5.15), pk); g.quad(v(a, 5.15), v(b, 5.15), v(b, 5.6), v(a, 5.6), pk); } }); } // Startkreis
    { // Tribüne am Start, Blick auf die Strecke
      const L = 72, cx = 1100, i = Props.near(R, cx, -1225), z0 = R.z[i] - e - 7, y = gy(cx, z0 - 4) - .5, sitz = []; for (let k = 0; k < 7; k++) { ms.box(L, 1 + k * .6, 1, cx, y, z0 - k, k % 2 ? col('#d8dbe0') : col('#c3c8cf')); for (let n = 0; n < 78; n++) if (I.r() < .8) sitz.push([cx - L / 2 + .9 + n * .9, y + 1 + k * .6, z0 - k, 0]); }
      ms.box(L, 7.4, .4, cx, y, z0 - 7.2, dark); ms.box(L + 2, .25, 10, cx, y + 9.6, z0 - 3.6, pk, 0, .08); for (let k = 0; k < 7; k++) ms.box(.25, 9.6, .25, cx - L / 2 + 1 + k * (L - 2) / 6, y, z0 - 6.8, dark); strahl(1.1, g => g.box(L + 2, .22, .22, cx, y + 9.2, z0 + 1.4, tq)); Col.box(cx, z0 - 3.4, L / 2, 4, 0, y + 11); I.publikum(sitz, [cx, y + 4, z0 - 3], 60); for (const s of [-1, 1]) licht(cx + s * 24, y + 9, z0 + 1, 9, [1, .85, .7], 13);
    }
    const an = i => World.aufBruecke(R, i, -3), quer = (x, z, m) => World.roads.some(o => o !== R && o.name !== 'meer' && (() => { for (let i = 0; i < o.n; i++) if (Math.hypot(o.x[i] - x, o.z[i] - z) < o.w / 2 + m) return true; return false; })());
    // Pfeiltafeln außen an den Kurven
    for (let i = 0; i < R.n; i += 8) { const k = R.k[i]; if (Math.abs(k) < .0125) continue; const s = -Math.sign(k), br = an(i), p = P(R, i, s * (e + (br ? .75 : 4.6))); if (!br && (quer(p[0], p[2], 4) || World.amTrichter(p[0], p[2], 3))) continue; const h = br ? R.y[i] + .9 : gy(p[0], p[2]) + .7, yaw = Math.atan2(R.x[i] - p[0], R.z[i] - p[2]) + s * -.75; Signs.put(k > 0 ? 'kurveL' : 'kurveR', 3, 1.17, p[0], h, p[2], yaw); for (const q of [-1, 1]) ms.box(.1, 1.9, .1, p[0] + Math.cos(yaw) * q - Math.sin(yaw) * .1, h - .8, p[2] - Math.sin(yaw) * q - Math.cos(yaw) * .1, dark); if (!br) Col.circle(p[0], p[2], .8, h + 1.3); }
    // Reifen außen in den Kurven an Land
    for (let i = 0; i < R.n; i += 2) { const k = R.k[i]; if (Math.abs(k) < .014 || an(i) || i % 8 === 0) continue; const p = P(R, i, -Math.sign(k) * (e + 3.4)), h = gy(p[0], p[2]); if (h < .5 || quer(p[0], p[2], 3) || Scheunen.nah(p[0], p[2], 14, 5) || World.amTrichter(p[0], p[2], 2)) continue; Dyn.add('reifen', p[0], h, p[2], i); }
    // Leuchtpfosten an Land, auf dem Wasser leuchten die Brückenränder
    for (let i = 4; i < R.n; i += 8) { if (an(i)) continue; for (const s of [1, -1]) { const p = P(R, i, s * (e + 1.1)); if (quer(p[0], p[2], 1.5) || World.amTrichter(p[0], p[2], 1)) continue; const h = Math.min(gy(p[0], p[2]), R.y[i]); ms.box(.16, R.y[i] + .75 - h, .16, p[0], h, p[2], col('#fdfcf7')); strahl(1.3, g => g.box(.19, .3, .19, p[0], R.y[i] + .75, p[2], s > 0 ? pk : tq)); } }
    for (let i = 10, k = 0; i < R.n; i += 22, k++) { const s = k % 2 ? 1 : -1, p = P(R, i, s * (e + (an(i) ? .7 : 2.6))), q = P(R, i, s * (e - 2)); if (Math.abs(p[2] + 36) < 26 && p[0] > 1100 || Math.abs(i - S) < 5 || !an(i) && (quer(p[0], p[2], 2) || World.amTrichter(p[0], p[2], 2))) continue; const y = R.y[i], h = an(i) ? y : gy(p[0], p[2]) - .2; ms.cyl(.09, .13, y + 7.4 - h, p[0], h, p[2], col('#fdfcf7'), 6); ms.rod([p[0], y + 7.3, p[2]], [q[0], y + 7.6, q[2]], .08, col('#fdfcf7'), 5); strahl(1, g => g.box(.5, .16, .9, q[0], y + 7.4, q[2], col('#ffe9bd'), Math.atan2(R.tx[i], R.tz[i]) + Math.PI / 2)); licht(q[0], y + 7.3, q[2], 7.2, [1, .8, .55], 10); if (!an(i)) Col.circle(p[0], p[2], .25, y + 7); }
  }
  return { id: 'mdrift', bauen, start, grenzen, medaille, platz, TEILE, MEDAILLEN };
})();
