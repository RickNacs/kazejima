'use strict';
/* Die drei Rennstrecken: Verlauf, Ideallinie und wie schnell man wo fahren kann */

const Tracks = (() => {
  const list = [];
  function make(o) {
    const p = o.path, n = p.n, off = new Float32Array(n), lim = o.w / 2 - (o.margin || 2.2), X = i => p.x[i] + p.tz[i] * off[i], Z = i => p.z[i] - p.tx[i] * off[i], w = i => (i % n + n) % n;
    // Ideallinie: Biegung der Linie so klein wie möglich machen, ohne die Straße zu verlassen
    for (const k of [14, 9, 6, 4, 2, 1]) for (let it = 0; it < 90; it++) for (let i = 0; i < n; i++) {
      const a = w(i - k), b = w(i + k), aa = w(i - 2 * k), bb = w(i + 2 * k), tx = (4 * (X(a) + X(b)) - X(aa) - X(bb)) / 6, tz = (4 * (Z(a) + Z(b)) - Z(aa) - Z(bb)) / 6;
      const d = clamp((tx - p.x[i]) * p.tz[i] - (tz - p.z[i]) * p.tx[i], -lim, lim); off[i] += (d - off[i]) * .5;
    }
    o.off = off; o.n = n; o.lx = new Float32Array(n); o.lz = new Float32Array(n); o.lk = new Float32Array(n);
    for (let i = 0; i < n; i++) { o.lx[i] = X(i); o.lz[i] = Z(i); }
    for (let i = 0; i < n; i++) { const a = w(i - 2), b = w(i + 2), h1 = Math.atan2(o.lx[i] - o.lx[a], o.lz[i] - o.lz[a]), h2 = Math.atan2(o.lx[b] - o.lx[i], o.lz[b] - o.lz[i]); o.lk[i] = angDiff(h2, h1) / (2 * p.ds); }
    list.push(o); return o;
  }
  /* Tempo je Streckenpunkt: Kurvengrip und Bremsweg */
  function profile(t, grip, brake, vmax) {
    const n = t.n, v = new Float32Array(n), ds = t.path.ds;
    for (let i = 0; i < n; i++) v[i] = Math.min(vmax, Math.sqrt(grip / Math.max(1e-4, Math.abs(t.lk[i]))));
    for (let q = 2 * n - 1; q >= 0; q--) { const i = q % n, j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * brake * ds)); }
    return v;
  }
  function miami() {
    const R = World.road('track'), K = World.road('ring'), X = STADT.X, Z = STADT.Z, nodes = [[35, 25], [35, 22], [35, 19], [35, 16], [34, 16], [34, 18], [33, 18], [33, 21], [34, 21], [34, 23], [33, 23], [33, 27], [34, 27], [35, 27]].flatMap(([i, j], q, L) => { const [a, b] = L[(q + 1) % L.length], n = Math.abs(a - i) + Math.abs(b - j); return Array.from({ length: n }, (_, k) => [X(i + (a - i) / n * k), Z(j + (b - j) / n * k)]); }), c = roundedPath(nodes, 17, 3); c.y.fill(STADT.Y);
    make({ id: 'mtrack', name: 'Palmenring', text: 'Rennstrecke rund um das Stadion', path: R, w: 14, laps: 3, start: Props.near(R, -430, -1114) });
    make({ id: 'mring', name: 'Brisa-Runde', text: 'Einmal um ganz Costa Brisa, über alle großen Brücken', path: K, w: 13, laps: 1, start: Props.near(K, 900, -200) });
    make({ id: 'mcity', name: 'Ocean Drive', text: 'Am Strand entlang und durch South Beach', path: c, w: 15, laps: 3, margin: 2.6, start: Props.near(c, X(35), Z(21) + 30), nodes });
    make({ id: 'mdrift', drift: true, name: 'Drift-Runde', text: '13 km rund um Costa Brisa. Du sammelst Driftpunkte, ohne Gegner', path: World.road('drift'), w: 16, laps: 1, start: Drift.start() });
    return list;
  }
  function build() {
    if (KARTE.miami) return miami();
    const R = World.road('track'), K = World.road('ring');
    const nodes = [[-68, 494], [4, 494], [76, 494], [148, 494], [220, 494], [220, 422], [220, 350], [148, 350], [148, 278], [148, 206], [76, 206], [4, 206], [-68, 206], [-68, 278], [-140, 278], [-140, 350], [-140, 422], [-68, 422]];
    const c = roundedPath(nodes, 17, 3); c.y.fill(7);
    make({ id: 'track', name: 'Inselring', text: 'Rennstrecke mit engen Kurven und Tribünen', path: R, w: 14, laps: 3, start: Props.near(R, 345, 77) });
    make({ id: 'ring', name: 'Küstenrunde', text: 'Vollgas rund um die Insel und über die Brücke', path: K, w: 13, laps: 1, start: Props.near(K, 50, 626) });
    make({ id: 'pass', drift: true, name: 'Momiji-Pass', text: 'Enge Kehren am Hang. Du sammelst Driftpunkte, ohne Gegner', path: World.road('pass'), w: 10, laps: 2, start: Drift.start() });
    make({ id: 'city', name: 'Stadtkurs', text: 'Enge Ecken mitten durch die Stadt', path: c, w: 15, laps: 3, margin: 2.6, start: Props.near(c, 52, 494), nodes });
    return list;
  }
  return { list, build, profile, get: id => list.find(t => t.id === id) };
})();
