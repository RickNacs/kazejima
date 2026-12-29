'use strict';
/* Fahrphysik: Antrieb, Grip, Drift, Sprünge und Zusammenstöße.
   Gierwinkel yaw: 0 = Richtung +z, positiv = links herum. */

const GRAV = 16, HAFT = 1.75; // Haftung der Reifen in normaler Fahrt; im Drift rutscht das Auto weiter wie gewohnt
/* engste mögliche Kurve (1/Radius) bei Tempo v: je schneller, desto stärker drückt der Fahrtwind das Auto auf die Straße */
const abtrieb = v => 1 + Math.min(v * v, 5600) * .00011;
// Kurvenlage: von Hand gefahren klebt das Auto auf trockener Straße bei hohem Tempo noch viel fester; Nässe nimmt das wieder weg
const lage = (v, hand, off = 0) => abtrieb(v) * (hand ? 1 + .62 * smooth(8, 36, v) * (1 - Wetter.nass) * (1 - off * .6) : 1);
const kurve = (P, grip, v, hand, off) => Math.min(1 / P.turnR, grip * Wetter.grip * HAFT * lage(v, hand, off) * 1.05 / (v * v + 1));

class Car {
  constructor(id, color, opt = {}) {
    this.model = Cars.build(id, color, opt); this.S = this.model.S; this.id = id; this.name = opt.name || ''; this.player = !!opt.player;
    this.p = Cars.tuned(id, opt.tune); this.ton = this.model.ton; // Fahrwerte, bei Gegnern anpassbar
    this.in = { thr: 0, brk: 0, steer: 0, hb: false, nitro: false };
    this.on = {}; this.nitro = 1; this.place(0, 0, 0);
  }
  place(x, z, yaw, y) {
    this.x = x; this.z = z; this.yaw = yaw; this.y = this.yv = y === undefined ? World.ground(x, z).y : y; this.vx = this.vy = this.vz = this.w = 0; this.steer = 0; this.pitch = this.roll = 0; this.gr = true; this.air = 0; this.jump0 = null; this.e = 0; this.hub = 0;
    this.auf = World.ground(x, z).st; if (this.auf && this.y < World.ground(x, z).y - .9) this.auf = null; this.gA = this.y; this.gB = 0; this.eck = this.eck || [0, 0, 0, 0]; this.dr = 0; this.beta = 0; this.off = 0; this.sand = 0; this.ax = 0; this.ay = 0; this.br = 0; this.bp = 0; this.bh = 0; this.bvr = this.bvp = this.bvh = 0; this.vf = this.vl = 0; this.gear = 1; this.rpm = .2; this.shift = 0; this.nOn = false; this.hitT = 0; this.wet = false; this.spin = 0; this.bo = 0; this.ueb = 0;
  }
  get speed() { return Math.hypot(this.vx, this.vz); }

  step(dt) {
    const P = this.p, I = this.in, sf = Math.sin(this.yaw), cf = Math.cos(this.yaw), hb = (this.S.zf - this.S.zr) / 2, ht = this.S.tr / 2, G = World.ground, x = this.x, z = this.z;
    // Boden unter der Mitte: Rampen und Brücken zählen nur, wenn das Auto wirklich oben ist und nicht daneben oder darunter
    let off = 0, sand = 0, q = G(x, z); const st = q.st && q.y - this.y <= (this.auf === q.st ? .9 : Math.max(.4, q.stufe)) ? q.st : null, my = st ? q.y : q.by;
    // die vier Räder; ein Rad über der Kante hängt frei in der Luft und zieht das Auto nicht hinunter
    let ra = st && st.hAt ? st : null; const E = this.eck, tp0 = Math.tan(this.pitch), tr0 = Math.tan(this.roll);
    for (let i = 0; i < 4; i++) {
      const lz = i < 2 ? hb : -hb, lx = i % 2 ? -ht : ht; q = G(x + sf * lz + cf * lx, z + cf * lz - sf * lx); const soll = this.y + lz * tp0 + lx * tr0; let y = q.by, s = q.bs, frei = false;
      if (q.st && (st === q.st ? q.y - soll < 1.2 : q.y - q.by < q.stufe && q.y - soll < .7)) { y = q.y; s = q.s; if (q.ramp) ra = q.ramp; } else if (st && y < my + lz * tp0 + lx * tr0 - .4) frei = true;
      E[i] = frei ? NaN : y; if (s && !frei) { off++; if (s === 2) sand++; else if (s === 3) off--; }
    }
    if (st) for (let i = 0; i < 4; i++) if (E[i] !== E[i]) { const a = E[i ^ 1], b = E[i ^ 2], c = E[i ^ 3]; E[i] = a + b - c; if (E[i] !== E[i]) E[i] = my + (i < 2 ? hb : -hb) * tp0 + (i % 2 ? -ht : ht) * tr0; }
    this.auf = st; const a = E[0], b = E[1], c = E[2], d = E[3];
    const gy = (a + b + c + d) / 4, tp = Math.atan2((a + b - c - d) / 2, 2 * hb), tr = clamp(Math.atan2((a + c - b - d) / 2, 2 * ht), -.6, .6);
    let vf = this.vx * sf + this.vz * cf, vl = this.vx * cf - this.vz * sf;

    // hoch und runter: Boden, Kuppen, Sprünge
    const was = this.gr, hang = vf * Math.tan(tp) + vl * Math.tan(tr), rate = (gy - this.gA) / dt; this.gA = gy;
    // Schwung nach oben gibt nur ein Hang, den das Auto wirklich hinauffährt; eine Kante oder ein Bordstein schleudert es nicht hoch
    let gv = clamp(hang > 1 ? Math.min(hang, rate > hang * 1.6 + 4 ? 1.5 : Math.max(0, rate) + 1) : hang, -32, 32);
    if (!ra) this.gB = gv; else if (gv > 1) { // auf einer Rampe zählt nur das Tempo in Rampenrichtung, nicht quer über die Kante
      const u = (x - ra.x) * ra.s + (z - ra.z) * ra.c, vu = this.vx * ra.s + this.vz * ra.c, w = Math.sign(vu); let m = 0; for (const e of [0, .7, 1.4, 2]) m = Math.max(m, (ra.hAt(u + w * (e + .3)) - ra.hAt(u + w * (e - .3))) / .6); gv = Math.min(gv, Math.max(m * Math.abs(vu), this.gB) + 1);
    }
    this.vy -= GRAV * dt; this.y += this.vy * dt; const gap = this.y - gy; this.e *= Math.exp(-20 * dt);
    if (was && gap > 0 && gap < .7 && this.vy - gv < 6) { this.e = clamp(this.e + gap, -.12, .2); this.y = gy; this.vy = gv; } // Wellen und Kuppen: Räder bleiben am Boden; nur Rampen und echte Kanten heben ab
    else if (gap <= 0) {
      this.e = clamp(this.e + gap, -.12, .2);
      const hit = gv - this.vy; this.y = gy; if (this.vy < gv) this.vy = gv; this.gr = true;
      if (!was) { this.bvh -= Math.min(hit, 16) * .16; if (this.on.land) this.on.land(this, hit, this.air); this.air = 0; if (hit > 15) { vf *= .94; } }
    } else { if (was) this.jump0 = [this.x, this.z]; this.gr = false; this.air += dt; }

    off /= 4; sand /= 4; this.off = this.gr ? off : 0; this.sand = sand; const av = Math.abs(vf), sp = Math.hypot(vf, vl);
    // Nitro
    this.nOn = I.nitro && this.nitro > .01 && I.thr > 0 && vf > 2; if (this.nOn) this.nitro = Math.max(0, this.nitro - dt * (P.nVerb || .3)); else this.nitro = Math.min(1, this.nitro + dt * .035);
    // Gänge, nur für Klang und Schaltruck
    const top = P.top * (1 - this.off * (1 - P.offTop)) * (this.nOn ? 1.2 : 1), GE = Car.GEARS; let g = this.gear; const r = av / P.top;
    if (this.shift > 0) this.shift -= dt; else if (g < 6 && r > GE[g] * (.99) && I.thr > 0) { this.gear++; this.shift = .16; } else if (g > 1 && r < GE[g - 1] * .8) { this.gear--; this.shift = .09; }
    const lo = GE[this.gear - 1] * .55, rt = clamp((r - lo) / (GE[this.gear] - lo), 0, 1.06), free = !this.gr || this.dr > .5 ? .25 * I.thr : 0; this.rpm = damp(this.rpm, this.shift > 0 ? .38 + rt * .3 : clamp(.22 + rt * .78 + free + (av < 3 ? I.thr * .3 : 0), .14, 1.04), this.shift > 0 ? 16 : 10, dt);

    // Burnout: im Stand Gas und Bremse (oder Handbremse) zusammen. Die Hinterräder drehen durch, mit Lenken kreist das Heck um die Vorderräder
    const bo = this.player && this.hand && this.gr && I.thr > .5 && (I.brk > .5 || I.hb) && !this.wet && sp < (this.bo > .25 ? 7.5 : 3.5); this.bo = bo ? Math.min(1, this.bo + dt * 3.2) : Math.max(0, this.bo - dt * 2.2);
    let ax = 0;
    if (bo) {
      const st = this.steer, wz = st * 3.4 * this.bo; this.w += (wz - this.w) * (1 - Math.exp(-5 * dt)); this.dr = 0; this.beta = 0; this.gear = 1; this.nOn = false;
      vf += (Math.abs(st) * 1.1 - vf) * (1 - Math.exp(-6 * dt)); vl += (-this.w * this.S.zf * .85 - vl) * (1 - Math.exp(-9 * dt)); this.ay = this.w * 5; ax = 5 + Math.sin(this.spin * 1.7) * 3;
      this.rpm = damp(this.rpm, .9 + Math.random() * .12, 9, dt);
    } else if (this.gr) {
      const grip = P.grip * (1 - off * (1 - (this.hand ? Math.max(.84, P.offGrip) : P.offGrip))) * (1 - sand * .12) * (1 - off * Wetter.nass * (1.45 - P.offGrip) * .42), idle = !I.thr && !I.brk;
      if (I.thr > 0) { if (vf < -1) ax += P.brake; else { const k = vf / top; if (k < 1) ax += P.acc * I.thr * (1 - .35 * Wetter.nass * smooth(16, 5, vf) * (1 - off)) * (this.shift > 0 ? .3 : 1) * (1 - Math.pow(Math.max(0, k), 2.4)) * (1 - off * (.25 + .16 * Wetter.nass * (1.45 - P.offGrip))); if (this.nOn) ax += (P.nKraft || 9) * clamp(1.6 - k * 1.5, 0, 1); } }
      if (this.player && I.thr > 0 && this.dr < .3) ax -= lerp(8, 9, Wetter.nass) * smooth(.6, 1, Math.abs(this.steer)) * smooth(18, 34, vf); // Kurvenhilfe: voll eingeschlagen nimmt das Auto von selbst etwas Gas weg
      if (vf > top) ax -= (vf - top) * .8;
      if (I.brk > 0) { if (vf > 1) ax -= P.brake * I.brk * (1 - off * (.3 + .2 * Wetter.nass)) * (1 - .4 * Wetter.nass); else ax -= P.acc * .6 * I.brk * clamp(1 + vf / 13, 0, 1); }
      if (I.hb && av > .3) ax -= Math.sign(vf) * 6.5;
      ax -= vf * (.012 + .1 * off * (1 - P.offTop) * 1.6) + (idle ? Math.sign(vf) * Math.min(1, av) * 1.6 : 0);
      if (idle && av < .8) vf *= Math.exp(-7 * dt); else ax -= GRAV * .6 * Math.sin(tp);
      vf += ax * dt;

      // seitlich: Grip und Drift
      const beta = Math.atan2(vl, Math.max(av, 2.5)); this.beta = beta;
      // Drift: Handbremse löst ihn aus, Lenken und Gas halten ihn, Gegenlenken wechselt die Seite
      const hold = I.thr > .25 && Math.abs(this.steer) > .3 && sp > 9; if (I.hb && av > 6) this.dr = Math.min(1, this.dr + dt * 6);
      else if (this.hand && Wetter.nass > .4 && this.dr < .32 + off * .16 && vf > 12 - off * 5 && Math.abs(this.steer) > .7 - off * .25 && (I.thr > .8 || I.brk > .6)) this.dr = Math.min(.32 + off * .16, this.dr + dt * (.75 + off * .9) * Wetter.nass); // nass: mit Vollgas oder Bremse in der Kurve bricht das Heck aus, auf der Wiese noch eher
      else if (this.hand && this.ueb >= 1 && this.dr < lerp(.5, .38, Wetter.nass)) this.dr = Math.min(lerp(.5, .38, Wetter.nass), Math.max(.12, this.dr) + dt * 2.6); // zu lange zu stark eingelenkt: das Heck bricht aus
      else if (this.hand && P.quer && I.thr > .5 && I.brk < .5 && vf > 8 && this.dr < .72 && Math.abs(this.steer) > (this.dr > .1 ? .4 : .58) && !(this.not > 0 && Math.abs(this.steer) - this.not < .45)) this.dr = Math.min(.72, this.dr + dt * 1.7); // Drift-Auto: Lenken und Gas reichen, das Heck kommt sanft von selbst
      else this.dr = Math.max(0, this.dr - dt * (hold ? .16 / P.drift : this.ueb > 0 ? 4.5 : 2.6) * (1 - .4 * Wetter.nass));
      if (this.hand) {
        // ueb: wie sehr die Reifen in der Kurve überlastet sind. Normale Kurven bleiben fest, erst nach gut einer Sekunde am Anschlag bricht das Heck aus; Bremsen beschleunigt das
        const voll = Math.abs(this.steer) > .82 && vf > 15 && !(this.not > 0 && Math.abs(this.steer) - this.not < .45);
        this.ueb = voll ? Math.min(1, this.ueb + dt * (I.brk > .5 ? 1.5 : .85)) : Math.max(0, this.ueb - dt * 3.5);
      }
      const D = smooth(.12, .5, this.dr), gl = grip * Wetter.grip * lerp(HAFT * lage(av, this.hand, off), I.hb ? .56 : this.hand ? lerp(1.55 * lage(av, true, off), 1.75, Wetter.nass) : .88, D), fl = clamp(-vl * lerp(lerp(this.hand ? 21 : 17, 5.5, Wetter.nass), 11, D), -gl, gl), k = kurve(P, grip, vf, this.hand, off) * (this.player ? 1 + (this.hand ? .28 : .14) * I.brk + (this.hand && !I.thr ? .08 : 0) : 1), al = smooth(3, 12, sp) * (vf >= 0 ? 1 : -1);
      // von Hand gelenkt: kurzes Antippen lenkt fein, und das Auto dreht nie hektisch
      const st = this.hand ? Math.sign(this.steer) * Math.pow(Math.abs(this.steer), 1.2) : this.steer, kk = this.hand ? Math.min(k, 2.5 / Math.max(1, av)) : k;
      let wt = st * vf * kk + beta * al * 1.5 + (Math.abs(beta) > .7 ? (beta - Math.sign(beta) * .7) * 5 * al : 0);
      if (D > 0) wt = lerp(wt, fl * Math.cos(beta) / Math.max(6, sp) + (beta + this.steer * (.5 + .13 * P.drift) * (I.hb ? 1.15 : 1) * smooth(5, 16, sp)) * 3.4, D);
      this.w += (wt - this.w) * (1 - Math.exp(-(D > .3 ? 8 : this.hand ? lerp(22, 16, Wetter.nass) : 16) * dt)); const s0 = Math.hypot(vf, vl); vl += fl * dt; if (D > 0 && !I.hb) { const q = lerp(1, s0 / Math.max(.1, Math.hypot(vf, vl)), D * .55); if (q > 1 && q < 1.05) { vf *= q; vl *= q; } } this.ay = this.w * vf;
    } else { this.w = this.w * Math.exp(-.35 * dt) + this.steer * 1.1 * dt; this.ay = 0; }
    if (this.wet) { const q = Math.exp(-3.2 * dt); vf *= q; vl *= q; } // Wasser bremst
    this.ax = damp(this.ax, ax, 9, dt); this.vf = vf; this.vl = vl;
    this.vx = sf * vf + cf * vl; this.vz = cf * vf - sf * vl; this.yaw += this.w * dt; this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.gr) { const s = 1 - Math.exp(-34 * dt); this.pitch += (tp - this.pitch) * s; this.roll += (tr - this.roll) * s; }
    else { this.pitch += (clamp(Math.atan2(this.vy, Math.max(sp, 9)) * .6, -.55, .5) - this.pitch) * (1 - Math.exp(-1.7 * dt)); this.roll *= Math.exp(-1.4 * dt); }
    this.wet = this.y < -.7; if (this.hitT > 0) this.hitT -= dt;
  }

  /* Modell an die Physik angleichen */
  sync(dt) {
    // e federt kleine Stufen ab, hub hält Räder und Stoßstangen über dem Boden, auch wenn es steil bergauf geht oder das Auto schief landet
    const m = this.model, s = this.S, sy = Math.sin(this.yaw), cy = Math.cos(this.yaw), tp = Math.tan(this.pitch), tr = Math.tan(this.roll), y0 = this.y + this.e, rad = []; let need = 0;
    const tauch = (lx, lz, frei) => { const q = World.ground(this.x + sy * lz + cy * lx, this.z + cy * lz - sy * lx); return (q.st && q.st !== this.auf && q.y - q.by > .4 ? q.by : q.y) - (y0 + lz * tp + lx * tr + frei); };
    for (const lz of [s.zf, s.zr]) for (const lx of [s.tr / 2, -s.tr / 2]) { const d = tauch(lx, lz, 0); rad.push(d); need = Math.max(need, d - .03); }
    need = Math.min(1.2, Math.max(need, tauch(0, s.L / 2, .2), tauch(0, -s.L / 2, .2))); this.hub = lerp(this.hub, need, 1 - Math.exp((need > this.hub ? -32 : -12) * dt)); this.yv = y0 + this.hub;
    m.root.position.set(this.x, this.yv, this.z); m.root.rotation.set(-this.pitch, this.yaw, this.roll, 'YXZ'); const bq = World.ground(this.x, this.z); m.ground(this.gr ? 0 : Math.max(0, this.yv - (bq.y > this.yv + .6 ? bq.by : bq.y)));
    // Karosserie federt nach
    const n = Math.min(4, Math.ceil(dt / .008)), h = dt / n; for (let i = 0; i < n; i++) { this.bvr += ((clamp(this.ay * .0042, -.085, .085) - this.br) * 130 - this.bvr * 13) * h; this.br += this.bvr * h; this.bvp += ((clamp(-this.ax * .0034, -.05, .085) - this.bp) * 120 - this.bvp * 12) * h; this.bp += this.bvp * h; this.bvh += (-this.bh * 150 - this.bvh * 13) * h; this.bh = clamp(this.bh + this.bvh * h, -.14, .12); }
    // Federweg begrenzen, damit kein Kotflügel in den Reifen eintaucht; die Karosserie kippt um ihre Mitte statt um den Boden
    const frei = s.arch - s.rw + .05 - m.tief, bh = Math.max(this.bh, -frei * .6), neig = Math.abs(this.br) * s.tr / 2 + Math.abs(this.bp) * s.zf, q = Math.min(1, Math.max(0, frei + bh) / Math.max(.001, neig)), br = this.br * q, bp = this.bp * q;
    m.body.rotation.set(bp, 0, br); m.body.position.set(br * .6, bh - m.tief, -bp * .6); this.spin = (this.spin + (this.bo > .05 ? 26 * this.bo : this.in.hb && this.gr ? 0 : this.vf + (this.dr > .4 ? this.in.thr * 14 : 0)) / s.rw * dt) % TAU;
    const st = this.steer * lerp(s.einschlag || .44, .16, clamp(Math.abs(this.vf) / 40, 0, 1)) * (s.quer ? 1 - .9 * smooth(.12, .4, Math.abs(this.beta)) : 1) + (Math.abs(this.beta) > .15 && this.vf > 5 ? clamp(this.beta * (s.quer ? .8 : .55), s.quer ? -.52 : -.3, s.quer ? .52 : .3) : 0);
    m.wheels.forEach((w, i) => { if (i < 2) { w.st.rotation.y = st; w.w.rotation.x = (w.w.rotation.x + this.vf / s.rw * dt) % TAU; } else w.w.rotation.x = this.spin; w.st.position.y = damp(w.st.position.y, s.rw + (this.gr ? clamp(rad[i] - this.hub, -.08, .03) : -.06), 24, dt); });
    const brake = this.in.brk > 0 && this.vf > .5 || this.in.hb; m.tail.emissiveIntensity = damp(m.tail.emissiveIntensity, brake ? 2.4 : .3 + Env.night * .7, 18, dt);
  }
  dispose() { this.model.dispose(); }
}
Car.GEARS = [0, .17, .31, .46, .63, .81, 1.3];

const Phys = (() => {
  const RAD = .93;
  function push(car, nx, nz, pen, off, o) {
    car.x += nx * pen; car.z += nz * pen; const vn = car.vx * nx + car.vz * nz; if (vn >= 0) return;
    car.vx -= 1.22 * vn * nx; car.vz -= 1.22 * vn * nz; const tx = -nz, tz = nx, vt = car.vx * tx + car.vz * tz, f = Math.sign(vt) * Math.min(Math.abs(vt), -vn * .2); car.vx -= f * tx; car.vz -= f * tz;
    const s = nx * Math.cos(car.yaw) - nz * Math.sin(car.yaw); car.w += clamp(off * s * -vn * .09, -2.4, 2.4);
    if (vn < -2.5) { car.bvr += s * vn * .02; if (car.on.hit && car.hitT <= 0) { car.hitT = .16; car.on.hit(car, -vn, car.x - nx, car.y + .6, car.z - nz); } }
  }
  function statics(car) {
    const sf = Math.sin(car.yaw), cf = Math.cos(car.yaw), L = car.S.L * .34;
    for (const off of [L, 0, -L]) {
      const cx = car.x + sf * off, cz = car.z + cf * off;
      for (const o of Col.grid.at(cx, cz)) {
        if (car.y > o.top || car.y < o.bot || (o.g && o.g !== Col.group)) continue; let nx, nz, pen;
        if (o.t === 0) { nx = cx - o.x; nz = cz - o.z; const d = Math.hypot(nx, nz), R = RAD + o.r; if (d >= R || d < 1e-4) continue; nx /= d; nz /= d; pen = R - d; }
        else if (o.t === 1) {
          const dx = cx - o.x, dz = cz - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, qx = clamp(lx, -o.hx, o.hx), qz = clamp(lz, -o.hz, o.hz); let ax = lx - qx, az = lz - qz, d = Math.hypot(ax, az);
          if (d >= RAD) continue; if (d < 1e-5) { const ex = o.hx - Math.abs(lx), ez = o.hz - Math.abs(lz); if (ex < ez) { ax = Math.sign(lx) || 1; az = 0; pen = ex + RAD; } else { ax = 0; az = Math.sign(lz) || 1; pen = ez + RAD; } } else { ax /= d; az /= d; pen = RAD - d; }
          nx = ax * o.c + az * o.s; nz = -ax * o.s + az * o.c;
        } else {
          const ex = o.x2 - o.x1, ez = o.z2 - o.z1, t = clamp(((cx - o.x1) * ex + (cz - o.z1) * ez) / (ex * ex + ez * ez), 0, 1); nx = cx - o.x1 - ex * t; nz = cz - o.z1 - ez * t; const d = Math.hypot(nx, nz), R = RAD + o.r; if (d >= R || d < 1e-4) continue; nx /= d; nz /= d; pen = R - d;
        }
        push(car, nx, nz, pen, off, o);
      }
    }
    // Rampen haben feste Wände: hinauf kommt man nur über das flache Ende
    for (const r of World.ramps) {
      const X = car.x - r.x, Z = car.z - r.z; if (car.auf === r || Math.abs(X) > r.R + 3 || Math.abs(Z) > r.R + 3) continue;
      for (const off of [L, 0, -L]) {
        const dx = car.x + sf * off - r.x, dz = car.z + cf * off - r.z, u = dx * r.s + dz * r.c, v = dx * r.c - dz * r.s, hw = r.w / 2, hl = r.l / 2, qu = clamp(u, -hl, hl), qv = clamp(v, -hw, hw); let nu = u - qu, nv = v - qv, d = Math.hypot(nu, nv), pen; if (d >= RAD) continue;
        const h = r.hAt(qu); if (h - car.y - off * Math.tan(car.pitch) < r.stufe(qu) || h - World.ground(r.x + qu * r.s + qv * r.c, r.z + qu * r.c - qv * r.s).by < r.stufe(qu)) continue;
        if (d > 1e-4) { nu /= d; nv /= d; pen = RAD - d; } else { const eS = hw - Math.abs(v), eE = r.top ? 1e9 : hl - u; if (eS < eE) { nu = 0; nv = Math.sign(v) || 1; pen = eS + RAD; } else { nu = 1; nv = 0; pen = eE + RAD; } }
        push(car, nu * r.s + nv * r.c, nu * r.c - nv * r.s, Math.min(pen, .14), off);
      }
    }
  }
  function dyn(car) {
    const sf = Math.sin(car.yaw), cf = Math.cos(car.yaw), L = car.S.L * .34; let loss = 0;
    const test = (o, cx, cz) => { const dx = o.px - cx, dz = o.pz - cz, R = RAD + o.T.r * o.s; if (dx * dx + dz * dz > R * R || Math.abs(o.py - car.y - .4) > 1.5) return; const d = Math.hypot(dx, dz) || 1, l = Dyn.hit(o, car, dx / d, dz / d); if (l) { loss = Math.max(loss, l); if (car.on.prop) car.on.prop(car, o); if (o.T.stack !== undefined || o.T.name === 'kiste' || o.T.name === 'fass') for (const e of Dyn.grid.at(o.x, o.z)) if (!e.on && e.T === o.T && Math.hypot(e.px - o.px, e.pz - o.pz) < 1.9) { Dyn.hit(e, { vx: car.vx * .3, vz: car.vz * .3 }, dx / d, dz / d); } } };
    for (const off of [L, -L]) { const cx = car.x + sf * off, cz = car.z + cf * off; for (const o of Dyn.grid.at(cx, cz)) if (!o.on) test(o, cx, cz); if (car.player) for (const o of Dyn.live) if (o.t > .5) test(o, cx, cz); }
    if (loss) { car.vx *= 1 - loss; car.vz *= 1 - loss; }
  }
  function pairs(cars) {
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const A = cars[i], B = cars[j], dx = B.x - A.x, dz = B.z - A.z; if (dx * dx + dz * dz > 30 || Math.abs(A.y - B.y) > 1.5) continue;
      const La = A.S.L * .33, Lb = B.S.L * .33; let best = 0, nx = 0, nz = 0, oa = 0, ob = 0;
      for (const p of [La, 0, -La]) for (const q of [Lb, 0, -Lb]) { const ex = B.x + Math.sin(B.yaw) * q - A.x - Math.sin(A.yaw) * p, ez = B.z + Math.cos(B.yaw) * q - A.z - Math.cos(A.yaw) * p, d = Math.hypot(ex, ez), pen = 2 * RAD - d; if (pen > best && d > .01) { best = pen; nx = ex / d; nz = ez / d; oa = p; ob = q; } }
      if (!best) continue; const ma = A.S.mass, mb = B.S.mass, t = ma + mb; A.x -= nx * best * mb / t; A.z -= nz * best * mb / t; B.x += nx * best * ma / t; B.z += nz * best * ma / t;
      const vn = (B.vx - A.vx) * nx + (B.vz - A.vz) * nz; if (vn >= 0) continue; const J = -1.28 * vn / (1 / ma + 1 / mb); A.vx -= J / ma * nx; A.vz -= J / ma * nz; B.vx += J / mb * nx; B.vz += J / mb * nz;
      const sa = -(nx * Math.cos(A.yaw) - nz * Math.sin(A.yaw)), sb = nx * Math.cos(B.yaw) - nz * Math.sin(B.yaw); A.w += clamp(oa * sa * J / ma * .11, -1.6, 1.6); B.w += clamp(ob * sb * J / mb * .11, -1.6, 1.6);
      if (vn < -2) for (const c of [A, B]) if (c.on.hit && c.hitT <= 0) { c.hitT = .2; c.on.hit(c, -vn * .8, (A.x + B.x) / 2, A.y + .6, (A.z + B.z) / 2); }
    }
  }
  /* der große Ball auf dem Bolzplatz */
  function ballStep(b, cars, dt, goal) {
    b.vy -= 13 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const g = World.ground(b.x, b.z).y + b.r;
    if (b.y < g) { b.y = g; b.vy = b.vy < -1 ? -b.vy * .62 : 0; const f = Math.exp(-.45 * dt); b.vx *= f; b.vz *= f; const e = .6, sx = (World.terrainY(b.x + e, b.z) - World.terrainY(b.x - e, b.z)) / (2 * e), sz = (World.terrainY(b.x, b.z + e) - World.terrainY(b.x, b.z - e)) / (2 * e); if (Math.abs(sx) + Math.abs(sz) > .05) { b.vx -= sx * 7 * dt; b.vz -= sz * 7 * dt; } }
    for (const c of cars) { if (Math.abs(c.x - b.x) > 6 || Math.abs(c.z - b.z) > 6) continue; const L = c.S.L * .34; for (const off of [L, 0, -L]) { const dx = b.x - c.x - Math.sin(c.yaw) * off, dy = b.y - c.y - .7, dz = b.z - c.z - Math.cos(c.yaw) * off, d = Math.hypot(dx, dy, dz), R = b.r + .95; if (d >= R) continue; const nx = dx / d, ny = dy / d, nz = dz / d; b.x += nx * (R - d); b.y += Math.max(0, ny * (R - d)); b.z += nz * (R - d); const v = (b.vx - c.vx) * nx + (b.vy - c.vy) * ny + (b.vz - c.vz) * nz; if (v < 0) { b.vx -= 1.55 * v * nx; b.vy -= 1.3 * v * ny - Math.min(5, -v * .16); b.vz -= 1.55 * v * nz; c.vx *= .985; c.vz *= .985; if (goal && v < -1.5) goal('kick', -v); } } }
    for (const o of Col.grid.at(b.x, b.z)) { if (b.y - b.r > o.top || o.g) continue; let nx, nz, R; if (o.t === 0) { nx = b.x - o.x; nz = b.z - o.z; R = b.r + o.r; } else if (o.t === 1) { const dx = b.x - o.x, dz = b.z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, ax = lx - clamp(lx, -o.hx, o.hx), az = lz - clamp(lz, -o.hz, o.hz); nx = ax * o.c + az * o.s; nz = -ax * o.s + az * o.c; R = b.r; } else continue; const d = Math.hypot(nx, nz); if (d >= R || d < .001) continue; nx /= d; nz /= d; b.x += nx * (R - d); b.z += nz * (R - d); const v = b.vx * nx + b.vz * nz; if (v < 0) { b.vx -= 1.6 * v * nx; b.vz -= 1.6 * v * nz; } }
  }
  return { statics, dyn, pairs, ballStep, RAD };
})();
