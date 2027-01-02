'use strict';
/* Computerfahrer: Renngegner und der normale Verkehr */

/* nächster Streckenpunkt in der Nähe des letzten */
function follow(p, x, z, i0, back = 8, fwd = 18) {
  const n = p.n; let b = 1e12, I = i0;
  for (let k = -back; k <= fwd; k++) { const i = (i0 + k + n * 2) % n, d = (p.x[i] - x) ** 2 + (p.z[i] - z) ** 2; if (d < b) { b = d; I = i; } }
  return I;
}

class Racer {
  constructor(car, track, o) { this.car = car; this.t = track; this.o = o; this.i = 0; this.bias = 0; this.stuck = 0; this.lost = 0; this.f = 1; this.wob = Math.random() * 9; this.setup(); }
  /* Fahrwerte vom Auto des Spielers ableiten: so bleibt jedes Rennen spannend */
  setup() { const c = this.car.p, b = this.o.base, k = this.o.skill; c.top = b.top * lerp(.9, 1.0, k); c.acc = b.acc * lerp(.8, .98, k); c.grip = b.grip * lerp(.9, 1.1, k); c.brake = b.brake; c.turnR = Math.min(5.6, b.turnR); this.v = Tracks.profile(this.t, c.grip * lerp(.74, .96, k), c.brake * .62, c.top * 1.02); }
  update(dt, cars, race) {
    const c = this.car, t = this.t, p = t.path, n = t.n, I = c.in, sf = Math.sin(c.yaw), cf = Math.cos(c.yaw), sp = Math.max(0, c.vf); this.i = follow(p, c.x, c.z, this.i);
    if (!race) { I.thr = 0; I.brk = 1; I.steer = c.steer = 0; if (c.vf < .5) I.brk = 0; return; }
    // Überholen: neben langsameren Autos vorbeiziehen
    let want = 0, slow = 1; for (const o of cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * sf + dz * cf; if (f < -3 || f > 9 + sp * .55) continue; const l = dx * cf - dz * sf; if (Math.abs(l) > 3.4) continue; const cl = sp - (o.vx * sf + o.vz * cf); if (f > 3.5 && cl < -1.5) continue; const lat = t.off[this.i] + this.bias, room = lat > 0 ? -1 : 1, s = Math.abs(l) < .5 ? room : -Math.sign(l); want += s * (3.3 - Math.abs(l)) * 1.15; if (f < 6.5 && f > 2 && Math.abs(l) < 1.6 && cl > 1) slow = .86; }
    this.bias = damp(this.bias, clamp(want, -5, 5), want ? 3 : .9, dt); this.wob += dt;
    const La = 6 + sp * .36, j = (this.i + Math.round(La / p.ds)) % n, lim = t.w / 2 - 1.7, lat = clamp(t.off[j] + this.bias + Math.sin(this.wob * .5) * .35, -lim, lim), tx = p.x[j] + p.tz[j] * lat, tz = p.z[j] - p.tx[j] * lat;
    const a = angDiff(Math.atan2(tx - c.x, tz - c.z), c.yaw), kap = 2 * Math.sin(clamp(a, -1.5, 1.5)) / Math.max(4, Math.hypot(tx - c.x, tz - c.z)), P = c.p, km = kurve(P, P.grip, c.vf); I.steer = c.steer = clamp(kap / km, -1, 1);
    const vt = Math.min(this.v[(this.i + 1) % n], this.v[(this.i + 1 + Math.round(sp * .1 / p.ds)) % n]) * Math.min(this.f, 1.08) * slow * Math.sqrt(Wetter.grip); I.thr = sp < vt ? clamp((vt - sp) * .6, .15, 1) : 0; I.brk = sp > vt + .7 ? clamp((sp - vt) * .3, .1, 1) : 0;
    // Lenkung am Anschlag und das Auto schiebt nach außen: Fuß vom Gas, bis es wieder einlenkt
    const need = Math.abs(kap / km); if (need > .98 && sp > 9) { I.thr *= clamp(1 - (need - .98) * 6, 0, 1); if (need > 1.3) I.brk = Math.max(I.brk, .4); }
    I.nitro = c.nitro > .35 && need < .5 && Math.abs(t.lk[(this.i + 12) % n]) < .003 && Math.abs(t.lk[(this.i + 24) % n]) < .004 && sp > 20 && this.f >= 1 || (I.nitro && c.nitro > .05 && I.thr > .9 && this.f >= 1);
    // festgefahren? erst zurücksetzen, sonst neu auf die Strecke
    this.stuck = sp < 2.5 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2); if (this.stuck > 1.3 && this.stuck < 2.6) { I.thr = 0; I.brk = 1; I.steer = c.steer = -I.steer; } const off = Math.hypot(c.x - p.x[this.i], c.z - p.z[this.i]) - t.w / 2; this.lost = off > 2.5 ? this.lost + dt * (off > 14 ? 2.5 : 1) : 0; if (this.stuck > 4 || this.lost > 3.2 || c.wet) { this.stuck = this.lost = 0; this.reset(); }
  }
  reset() { const p = this.t.path, i = this.i; this.car.place(p.x[i], p.z[i], Math.atan2(p.tx[i], p.tz[i]), p.y[i] + .3); this.car.vx = p.tx[i] * 8; this.car.vz = p.tz[i] * 8; }
}

/* Verkehr: fährt gemütlich rechts auf seiner Spur */
const Traffic = (() => {
  const lanes = [], list = [];
  function shift(p, lat, rev) { const q = []; for (let i = 0; i < p.n; i++) { const k = rev ? p.n - 1 - i : i; q.push([p.x[k] + p.tz[k] * lat, p.z[k] - p.tx[k] * lat]); } let len = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); } return pathFrom(q, true, len); }
  let nahe = null; // Miami: Fahrzeuge halten sich in der Umgebung des Spielers auf
  const aufMeer = () => list.reduce((n, q) => n + (q.L.meer ? 1 : 0), 0);
  function miamiSpuren() {
    const R = World.road('ring'), H = World.road('hoch'); lanes.push({ p: shift(R, -3.2, false), v: 19 }, { p: shift(R, 3.2, true), v: 19 });
    const X = STADT.X, Z = STADT.Z, ring = (t, a, b, c, d, rev) => lanes.push({ p: shift(roundedPath([[X(a), Z(b)], [X(c), Z(b)], [X(c), Z(d)], [X(a), Z(d)]], 13, 3), rev ? 3.6 : -3.6, !!rev), v: t === 'gables' ? 10.5 : 12.5 });
    for (const t of STADT.teile) { const a0 = t.id === 'beach' ? t.i0 + 1 : t.i0, a1 = t.id === 'downtown' || t.id === 'brickell' ? t.i1 - 1 : t.i1; for (let j = t.j0, k = 0; j < t.j1; j += 3, k++) { const e = Math.min(t.j1, j + 4); if (e - j < 2) continue; const m = Math.round((a0 + a1) / 2); if (a1 - a0 > 3) { ring(t.id, a0, j, m, e, k % 2); ring(t.id, m, j, a1, e, k % 2 ? 0 : 1); } else ring(t.id, a0, j, a1, e, k % 2); } }
    const M = Meer.spur(); lanes.push(M); nahe = (px, pz, min, max) => { const voll = aufMeer() >= 9; for (let v = 0; v < 60; v++) { const L = px > 1330 && !voll ? M : lanes[Math.random() * lanes.length | 0]; if (L === M && voll) continue; const i = Math.random() * L.p.n | 0, d = Math.hypot(L.p.x[i] - px, L.p.z[i] - pz); if (d > min && d < max && !list.some(q => Math.hypot(q.c.x - L.p.x[i], q.c.z - L.p.z[i]) < 16)) return [L, i]; } return null; };
  }
  function init() {
    if (KARTE.miami) return miamiSpuren();
    const R = World.road('ring'); lanes.push({ p: shift(R, -3.2, false), v: 21 }, { p: shift(R, 3.2, true), v: 21 });
    const loop = (x0, z0, x1, z1) => roundedPath([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 13, 3);
    for (const [a, b, c, d, rev] of [[-140, 206, 4, 350, 0], [76, 278, 220, 494, 0], [-68, 206, 220, 422, 1], [-140, 278, 148, 494, 1]]) { const p = loop(a, b, c, d); lanes.push({ p: shift(p, rev ? 3.6 : -3.6, !!rev), v: 11.5 }); }
    // Insel: wer auf der Meeresbrücke fährt, bekommt dort bis zu neun Autos. Danach fahren sie wieder auf ihrer alten Spur
    const M = Meer.spur(lanes[1].p); lanes.push(M); nahe = (px, pz, min, max, o) => { const auf = px < -780, L = auf ? M : o && o.heim; if (!L || auf && (o && o.L.meer || aufMeer() >= 9) && !(o && o.L.meer && aufMeer() <= 9)) return null; for (let v = 0; v < 60; v++) { const i = Math.random() * L.p.n | 0, d = Math.hypot(L.p.x[i] - px, L.p.z[i] - pz); if (d > (auf ? min : 150) && (!auf || d < max) && !list.some(q => Math.hypot(q.c.x - L.p.x[i], q.c.z - L.p.z[i]) < 16)) return [L, i]; } return null; };
  }
  function spawn(count, scene, px, pz) {
    clear(); const r = rng(Date.now() & 65535), ids = ['kei', 'flitzer', 'kitsune', 'bulli', 'kei', 'tengu', 'brocken', 'skyline', 'donner', 'blitz'], hell = ['#f3efe2', '#cfe5dc', '#f3dea6', '#bdd3e6'], cols = ['#e8e6df', '#23272e', '#8fa3ad', '#b3262b', '#1f5fa8', '#d9a514', '#3f7f5f', '#6d4a8a', '#e07a1f', '#5bb7c0'];
    for (let k = 0; k < count; k++) { const L = lanes[k % 2 ? 2 + (k >> 1) % 4 : (k >> 1) % 2], id = ids[k % ids.length], c = new Car(id, id === 'kei' ? hell[r() * 4 | 0] : cols[r() * cols.length | 0], { neon: id === 'kitsune' || id === 'tengu' ? Cars.NEON[1 + (r() * 5 | 0)][1] : '', stripe: id === 'kitsune' ? '#15171b' : null }); scene.add(c.model.root); const o = { c, L, i: 0, stuck: 0, off: 0, ign: 0 }; let i, tr = 0; do i = r() * L.p.n | 0; while (tr++ < 20 && (Math.hypot(L.p.x[i] - px, L.p.z[i] - pz) < 60 || list.some(q => Math.hypot(q.c.x - L.p.x[i], q.c.z - L.p.z[i]) < 14))); if (nahe) for (let v = 0; v < 12; v++) { const q = nahe(px, pz, 45, 420, o); if (q) { if (q[0].meer && !o.L.meer) o.heim = o.L; o.L = q[0]; i = q[1]; break; } } setAt(o, i); list.push(o); }
  }
  function setAt(o, i) { const p = o.L.p; o.i = i; o.c.place(p.x[i], p.z[i], Math.atan2(p.tx[i], p.tz[i])); o.c.vx = p.tx[i] * o.L.v * .7; o.c.vz = p.tz[i] * o.L.v * .7; o.stuck = 0; }
  function update(dt, cars, player) {
    for (const o of list) {
      const c = o.c, p = o.L.p, I = c.in, sf = Math.sin(c.yaw), cf = Math.cos(c.yaw), sp = Math.max(0, c.vf); o.i = follow(p, c.x, c.z, o.i); let v = o.L.v; const kk = Math.abs(p.k[(o.i + 4) % p.n]); v = Math.min(v, Math.sqrt(7 / Math.max(.001, kk))); o.ign -= dt; let block = false;
      for (const q of cars) if (q !== c) { const dx = q.x - c.x, dz = q.z - c.z, f = dx * sf + dz * cf, l = dx * cf - dz * sf; if (f > 1 && f < 7 + sp * 1.05 && Math.abs(l) < 2.1 && (q.player || o.ign < 0)) { v = Math.min(v, Math.max(0, (f - 6.5) * 1.1 + Math.max(0, q.vx * sf + q.vz * cf) * .6)); block = true; } }
      { const f = NPC.voraus(c, sf, cf, 7 + sp * 1.2); if (f < 1e8) { v = Math.min(v, Math.max(0, (f - 5.5) * 1.1)); block = true; } } // Fußgänger auf dem Zebrastreifen: anhalten
      const La = 5 + sp * .5, j = (o.i + Math.round(La / p.ds)) % p.n, tx = p.x[j], tz = p.z[j], d = Math.hypot(tx - c.x, tz - c.z), a = angDiff(Math.atan2(tx - c.x, tz - c.z), c.yaw), km = kurve(c.p, c.p.grip, c.vf); c.steer = I.steer = clamp(2 * Math.sin(clamp(a, -1.5, 1.5)) / Math.max(4, d) / km, -1, 1);
      I.thr = sp < v ? clamp((v - sp) * .35, 0, .6) : 0; I.brk = sp > v + .8 ? clamp((sp - v) * .25, 0, 1) : 0; if (Math.abs(a) > 1.3 && sp > 6) { I.thr = 0; I.brk = .5; }
      o.stuck = sp < 1 ? o.stuck + dt : 0; if (block && o.stuck > 5) { o.ign = 2.5; } const away = Math.hypot(c.x - p.x[o.i], c.z - p.z[o.i]), far = Math.hypot(c.x - player.x, c.z - player.z);
      if (o.L.spitze !== undefined) { const k = (o.i - o.L.spitze + p.n) % p.n; if (k > p.n - 14 || k < 10) { setAt(o, (o.L.spitze + 14) % p.n); continue; } } // Ende der Brücke, weit hinter dem Tor: drüben zurück
      if (nahe && far > 460 && (o.such = (o.such || 0) - dt) <= 0) { o.such = .25; const q = nahe(player.x + player.vx * 5, player.z + player.vz * 5, 170, 400, o); if (q && Math.hypot(q[0].p.x[q[1]] - player.x, q[0].p.z[q[1]] - player.z) > 150) { if (q[0].meer && !o.L.meer) o.heim = o.L; else if (!q[0].meer) o.heim = null; o.L = q[0]; setAt(o, q[1]); continue; } }
      if ((c.wet || (o.stuck > 9 && !block) || o.stuck > 25 || away > 40) && far > 70) setAt(o, (o.i + 30) % p.n);
    }
  }
  function clear() { for (const o of list) o.c.dispose(); list.length = 0; }
  return { init, spawn, update, clear, list, lanes };
})();
