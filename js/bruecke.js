'use strict';
/* Die große Meeresbrücke zwischen der Insel und Miami. Jede Karte hat ihre Hälfte, in der Mitte steht das Tor.
   Verlauf und Tor stehen als MEER in karten.js, hier wird sie sichtbar gebaut und der Verkehr bekommt seine Spur. */
const Meer = (() => {
  const MI = KARTE.miami, L4 = 3.2, P = (R, i, l, dy) => Props.P(R, i, l, dy), road = () => World.road('meer');
  const torIndex = () => Props.near(road(), MEER.tor[0], MEER.tor[1]);

  function schilder() {
    const { draw, rr, fit } = Neon; for (const [k, t, u, c, d] of [['meerMiami', 'COSTA BRISA', 'Willkommen in der Sonne', '#ff5cb4', '#3fe3f2'], ['meerInsel', 'KAZEJIMA', 'Willkommen auf der Windinsel', '#ff5a3c', '#ffd66b']]) draw(k, 640, 176, g => { g.fillStyle = '#15131c'; rr(g, 2, 2, 636, 172, 20); g.fill(); g.strokeStyle = d; g.lineWidth = 6; rr(g, 11, 11, 618, 154, 14); g.stroke(); g.textAlign = 'center'; g.fillStyle = c; fit(g, t, 320, 104, 560, 104); g.fillStyle = d; fit(g, u, 320, 148, 560, 34); });
  }
  function bauen() {
    const I = Props.intern, ms = I.ms, two = I.two, R = road(), e = R.w / 2, a = R.br[0][0], n = R.n, con = col('#dcd8cf'), dk = mulCol(con, .62), up = (v, h) => [v[0], v[1] + h, v[2]], T = torIndex(); schilder();
    const F = (MI ? ['#33e1ff', '#ff4fa8'] : ['#ff5a3c', '#ffc24a']).map(c => col(c)), strahl = Japan.strahler, licht = (x, y, z, h, c, r) => Japan.lichter.push([x, y, z, h, c, r]);
    for (let i = Math.max(R.c0, a - 3); i < n - 1; i++) for (const s of [1, -1]) { // Fahrbahnplatte mit Lichtband
      const p = P(R, i, s * (e + .9)), q = P(R, i + 1, s * (e + .9)), p2 = P(R, i, s * (e + .1), .22), q2 = P(R, i + 1, s * (e + .1), .22); two.quad(up(p, -1.5), up(q, -1.5), up(q, .22), up(p, .22), con); two.quad(p2, q2, up(q, .22), up(p, .22), con); two.quad(up(p2, -.25), up(q2, -.25), q2, p2, mulCol(con, .85));
      const u = P(R, i, s * (e + .98)), v = P(R, i + 1, s * (e + .98)); strahl(1.15, g => g.quad(up(u, -.8), up(v, -.8), up(v, -.25), up(u, -.25), F[(i / 60 | 0) % 2])); if (s > 0) two.quad(up(p, -1.5), up(q, -1.5), P(R, i + 1, -(e + .9), -1.5), P(R, i, -(e + .9), -1.5), dk);
    }
    R.bridgeRail = true; I.rail(R, a - 3, n - 1, e + .5); I.rail(R, a - 3, n - 1, -e - .5); R.bridgeRail = false;
    const H = 46, w = col('#fdfcf7'), red = col('#cf3a2b'), blk = col('#221f24'), abstand = 134, erster = a + 74, pyl = []; for (let i = erster; i < n - 40; i += abstand) if (Math.abs(i - T) > 36) pyl.push(i);
    for (let i = a + 6; i < n - 3; i += 15) { // Pfeiler im Wasser
      if (pyl.some(q => Math.abs(q - i) < 8)) continue; const p = P(R, i, 0), g = World.terrainY(p[0], p[2]); if (p[1] - g < 3.6) continue; const dq = MI && World.roadAt(p[0], p[2], { r: null }, 'drift'); if (dq && dq.e < 4) continue; // die Drift-Runde führt hier hindurch
      const yaw = Math.atan2(R.tx[i], R.tz[i]); ms.box(e * 2, 1.4, 2, p[0], p[1] - 2.8, p[2], con, yaw);
      for (const l of [-e * .6, e * .6]) { const v = P(R, i, l), y0 = Math.min(g, -1) - 1.5; ms.cyl(.95, 1.05, p[1] - 2.6 - y0, v[0], y0, v[2], con, 12); Col.circle(v[0], v[2], 1.1, p[1] - 2.4); if (g < -.5) ms.cyl(1.9, 1.9, 1.7, v[0], -1, v[2], dk, 10); }
    }
    for (const m of pyl) { // Pylone mit Schrägseilen: auf der Insel rot wie ein Torii, in Miami weiß mit Neonkante
      const y = R.y[m], yaw = Math.atan2(R.tx[m], R.tz[m]), L = e + 2, innen = MI ? .8 : .12, O = []; ms.box(L * 2 + 5, 3.4, 7, R.x[m], -1.6, R.z[m], dk, yaw);
      for (const s of [1, -1]) {
        const p = P(R, m, s * L), t = [lerp(p[0], R.x[m], innen), y + H, lerp(p[2], R.z[m], innen)]; ms.cyl(1.25, 1.6, y + 9, p[0], -8, p[2], MI ? w : red, 12); ms.rod(p, t, 1.15, MI ? w : red, 12); Col.circle(p[0], p[2], 1.35, y + 12); O.push([p, t]); licht(t[0], t[1] + 1, t[2], 0, [1, .2, .15]);
        for (const d of [-1.24, 1.24]) { const dx = R.tx[m] * d, dz = R.tz[m] * d; strahl(1.15, g => g.rod([p[0] + dx, y + 1.5, p[2] + dz], [t[0] + dx, t[1], t[2] + dz], .2, F[1], 5)); } if (!MI) for (const k of [.36, .7]) { const c = [0, 1, 2].map(j => lerp(p[j], t[j], k)); ms.cyl(1.32, 1.32, 1.2, c[0], c[1], c[2], blk, 12); }
        for (let k = 1; k <= 9; k++) for (const d of [-1, 1]) { const i = m + d * k * 6, q = P(R, i, s * (e + .9), .2), h = .5 + k * .054; if (i > a && i < n - 1) ms.rod(q, [0, 1, 2].map(j => lerp(p[j], t[j], h)), .1, MI ? w : mulCol(red, .95), 5); }
      }
      const quer = (h, hh, d, breit, c) => { const k = h / H, l = L * (1 - innen * k) * 2 + breit; ms.box(l, hh, d, R.x[m], y + h, R.z[m], c, yaw); };
      if (MI) { quer(H * .62, 2, 1.8, 0, w); quer(H - 4, 4.6, 2.2, 1, w); } else { quer(H * .7, 1.9, 1.7, 0, red); quer(H * .9, 2.4, 2, 5, red); quer(H * .9 + 2.4, 1.1, 2.8, 8, blk); }
    }
    for (let i = a + 12, k = 0; i < n - 4; i += 14, k++) { // Laternen, abwechselnd links und rechts
      const s = k % 2 ? 1 : -1, p = P(R, i, s * (e + .7)), q = P(R, i, s * (e - 2)); if (Math.abs(i - T) < 6) continue; const c = MI ? w : blk; ms.cyl(.09, .13, 7.4, p[0], p[1], p[2], c, 6); ms.rod([p[0], p[1] + 7.3, p[2]], [q[0], q[1] + 7.6, q[2]], .08, c, 5); strahl(1, g => g.box(.5, .16, .9, q[0], q[1] + 7.4, q[2], col('#ffe9bd'), Math.atan2(R.tx[i], R.tz[i]) + Math.PI / 2)); licht(q[0], q[1] + 7.3, q[2], 7.2, [1, .8, .5], 9);
    }
    tor(R, T, e, ms, strahl, licht);
  }
  /* Das Tor in der Mitte: riesiges Torii mit Neonringen davor und dahinter. Steht auf beiden Karten gleich */
  function tor(R, T, e, ms, strahl, licht) {
    const x = R.x[T], y = R.y[T], z = R.z[T], dir = MEER.raus, yaw = Math.atan2(-dir, 0), H = 34, W = e * 2 + 7, blk = col('#221f24'), pk = col('#ff4fa8'), tq = col('#33e1ff');
    ms.box(9, 5, W + 6, x, -3.2, z, col('#8c867c')); for (const s of [-1, 1]) { const q = z + s * W / 2; ms.box(5, y + 1.4, 3, x, 0, q, col('#c9c3b6')); Col.circle(x, q, 1.6, y + 24); }
    strahl(.5, g => Japan.torii(g, x, y, z, yaw, W, H, { tief: 2, r: 1.25 }));
    for (const [d, c] of [[-13, pk], [13, tq]]) { const X = x + d, r0 = e + 3.4, N = 40; let v = null; for (let k = 0; k <= N; k++) { const w = -.42 + (Math.PI + .84) * k / N, p = [X, y + 5 + Math.sin(w) * r0, z + Math.cos(w) * r0]; if (v) { ms.rod(v, p, .42, blk, 6); const o = d < 0 ? -.4 : .4, f = q => [q[0] + o, q[1], q[2]], h = q => [q[0] - o, q[1], q[2]]; strahl(1.2, g => { g.rod(f(v), f(p), .2, c, 5); g.rod(h(v), h(p), .2, c, 5); }); } v = p; } for (const s of [-1, 1]) { Col.circle(X, z + s * (e + 3), .8, y + 9); licht(X, y + 6, z + s * r0, 0, c, 0); } }
    const ziel = MI ? 'meerInsel' : 'meerMiami', heim = MI ? 'meerMiami' : 'meerInsel', B = 15, h = B * 176 / 640; ms.box(.5, h + .5, B + .5, x, y + 17, z, blk); for (const s of [-1, 1]) ms.rod([x, y + 17 + h, z + s * 5], [x, y + H * .7, z + s * 5], .12, blk, 5);
    Neon.put(ziel, B, h, x - dir * .3, y + 17.2, z, yaw, null); Neon.put(heim, B, h, x + dir * .3, y + 17.2, z, yaw + Math.PI, null); licht(x, y + H * .62, z, H * .62, [1, .5, .4], W * .7);
  }

  /* ---------- Verkehr ---------- */
  const bogen = (a, c, b, L, n = 7) => { for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; L.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } };
  function gleich(L, ds) { // geschlossene Linie gleichmäßig neu abtasten
    const S = [0]; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; S.push(S[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } const len = S[L.length], m = Math.round(len / ds), Q = []; for (let k = 0, i = 0; k < m; k++) { const s = k * len / m; while (S[i + 1] < s) i++; const a = L[i], b = L[(i + 1) % L.length], t = (s - S[i]) / Math.max(1e-6, S[i + 1] - S[i]); Q.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t)]); } return pathFrom(Q, true, len);
  }
  function spur(kueste) { // von der Brücke herunter, eine Runde an Land und wieder hinauf. kueste = Spur des Küstenrings (nur Insel)
    const R = road(), L = [], q = (i, l) => { const p = P(R, i, l); return [p[0], p[2]]; }, j = 9; for (let i = R.n - 1; i > j; i--) L.push(q(i, L4)); const rein = q(j, L4), raus = q(j, -L4);
    if (MI) { const { X, Z } = STADT, o = 3.6, r = 9, E = [[X(33) + o, rein[1], -1, 0, 0, -1], [X(33) + o, Z(18) + o, 0, -1, 1, 0], [X(35) - o, Z(18) + o, 1, 0, 0, 1], [X(35) - o, raus[1], 0, 1, 1, 0]]; L.push(rein); for (const [x, z, ax, az, bx, bz] of E) bogen([x - ax * r, z - az * r], [x, z], [x + bx * r, z + bz * r], L); L.push(raus); }
    else { const nah = (x, z) => { let b = 1e12, I = 0; for (let i = 0; i < kueste.n; i++) { const d = (kueste.x[i] - x) ** 2 + (kueste.z[i] - z) ** 2; if (d < b) { b = d; I = i; } } return I; }, g = i => [kueste.x[i], kueste.z[i]], A = nah(R.x[0], rein[1] + 15), B = nah(R.x[0], raus[1] - 15), C = nah(R.x[0], R.z[0]); bogen(rein, [kueste.x[C], rein[1]], g(A), L); for (let i = A + 1; i % kueste.n !== B; i++) L.push(g(i % kueste.n)); bogen(g(B), [kueste.x[C], raus[1]], raus, L); }
    for (let i = j + 1; i < R.n; i++) L.push(q(i, -L4)); const p = gleich(L, 3); let s = 0; for (let i = 0; i < p.n; i++) if (p.x[i] * MEER.raus > p.x[s] * MEER.raus) s = i; return { p, v: 20, meer: 1, spitze: s };
  }
  return { bauen, spur, road, torIndex };
})();
