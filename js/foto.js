'use strict';
/* Fotomodus: das Spiel steht still, die Kamera fliegt frei um das Auto, das Bild kommt als Datei auf den Computer */
const Foto = (() => {
  const $ = id => document.getElementById(id), WEIT = 140, HOCH = 90, FILTER = { normal: '', kraeftig: 'saturate(1.4) contrast(1.08)', retro: 'sepia(.45) saturate(1.2) contrast(.95) brightness(1.04)', sw: 'grayscale(1) contrast(1.15)' };
  const LAUF = { KeyW: [0, 0, 1], ArrowUp: [0, 0, 1], KeyS: [0, 0, -1], ArrowDown: [0, 0, -1], KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0], KeyE: [0, 1, 0], KeyQ: [0, -1, 0] };
  let A, an = false, vor = null, zurueck = false, laeuft = false, filter = 'normal', x = 0, y = 0, z = 0, yaw = 0, nick = 0, dYaw = 0, dNick = 0, zoom = 30, schraeg = 0, tT = 0; const v = [0, 0, 0], unten = new Set(), finger = new Map(), dir = new THREE.Vector3(), P = new THREE.Vector3(), knoepfe = [];
  const blick = t => 88 * Math.pow(12 / 88, t / 100), vonBlick = f => clamp(100 * Math.log(f / 88) / Math.log(12 / 88), 0, 100); // Zoom 0 bis 100 ist ein Blickwinkel von 88 bis 12 Grad
  const zeigen = () => { $('fZoom').value = zoom; $('fSchraeg').value = schraeg; for (const b of $('fFilter').children) { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.v === filter); } A.view.style.filter = FILTER[filter]; };
  function hinter() { // Platz schräg hinter dem Auto
    const c = A.me(), a = c.yaw + .55; x = c.x - Math.sin(a) * 7; z = c.z - Math.cos(a) * 7; y = c.yv + 2; zielen(); schraeg = 0; zoom = vonBlick(50); platz(x, z); zielen();
  }
  function zielen() { const c = A.me(), dx = c.x - x, dy = c.yv + .6 - y, dz = c.z - z; yaw = dYaw = Math.atan2(dx, dz); nick = dNick = Math.atan2(dy, Math.hypot(dx, dz)); }
  /* Boden, Hauswände und das eigene Auto halten die Kamera auf */
  function platz(nx, nz) {
    const c = A.me(), d = Math.hypot(nx - c.x, nz - c.z); if (d > WEIT) { nx = c.x + (nx - c.x) * WEIT / d; nz = c.z + (nz - c.z) * WEIT / d; }
    const im = (a, b) => { const ex = a - c.x, ez = b - c.z, s = Math.sin(c.yaw), k = Math.cos(c.yaw); return Math.abs(ex * s + ez * k) < c.S.L / 2 + .25 && Math.abs(ex * k - ez * s) < 1.2 && y < c.yv + 1.75 && y > c.yv - .5; }, zu = (a, b) => A.blocked(a, y, b) || im(a, b);
    if (!zu(nx, nz) || zu(x, z)) { x = nx; z = nz; } else if (!zu(nx, z)) x = nx; else if (!zu(x, nz)) z = nz;
    const b = World.ground(x, z), g = Math.max(b.st && !b.ramp && y < b.y - 1.5 ? b.by : b.y, 0) + .3; y = clamp(y, g, Math.max(g, c.y + HOCH));
  }
  function stellen() {
    const c = A.cam; c.position.set(x, y, z); P.set(x + Math.sin(yaw) * Math.cos(nick), y + Math.sin(nick), z + Math.cos(yaw) * Math.cos(nick)); c.up.set(0, 1, 0); c.lookAt(P); if (schraeg) c.rotateZ(-schraeg * Math.PI / 180);
    c.fov = blick(zoom); c.aspect = Math.max(1, innerWidth) / Math.max(1, innerHeight); if (c.view) c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  function pad(dt) {
    let g = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected && q.mapping === 'standard') { g = q; break; } } catch (e) { } if (!g) return null; const w = i => g.buttons[i] ? g.buttons[i].value : 0, tot = a => Math.abs(a) > .14 ? a : 0, tap = i => { const p = w(i) > .5, q = knoepfe[i]; knoepfe[i] = p; return p && q === false; };
    const s = blick(zoom) / 58; dYaw -= tot(g.axes[2] || 0) * 2.2 * s * dt; dNick = clamp(dNick - tot(g.axes[3] || 0) * 1.7 * s * dt, -1.5, 1.5); const f = tap(0), r = tap(1); if (f) bild(); if (r) ende(); return [tot(g.axes[0] || 0), w(7) - w(6), -tot(g.axes[1] || 0)];
  }
  function lauf(dt) {
    dt = Math.min(dt, .05); const w = [0, 0, 0]; for (const c of unten) if (LAUF[c]) LAUF[c].forEach((q, i) => w[i] += q); const g = pad(dt); if (!an) return; if (g) g.forEach((q, i) => w[i] += q);
    const l = Math.max(1, Math.hypot(...w)), sp = unten.has('ShiftLeft') || unten.has('ShiftRight') ? 28 : 8, k = 1 - Math.exp(-9 * dt), m = 1 - Math.exp(-22 * dt); for (let i = 0; i < 3; i++) { v[i] += (w[i] / l * sp - v[i]) * k; if (Math.abs(v[i]) < .002) v[i] = 0; }
    yaw += (dYaw - yaw) * m; nick += (dNick - nick) * m; const s = Math.sin(yaw), c = Math.cos(yaw); y += v[1] * dt; platz(x + (s * v[2] - c * v[0]) * dt, z + (c * v[2] + s * v[0]) * dt); stellen(); if (tT > 0 && (tT -= dt) <= 0) $('fFertig').classList.remove('an');
  }
  function start(ausPause) {
    if (an) return; an = true; zurueck = ausPause; const c = A.cam, m = A.me(); vor = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, v: c.view && c.view.enabled ? { ...c.view } : null }; c.getWorldDirection(dir);
    x = c.position.x; y = c.position.y; z = c.position.z; yaw = dYaw = Math.atan2(dir.x, dir.z); nick = dNick = Math.asin(clamp(dir.y, -1, 1)); zoom = vonBlick(c.fov); schraeg = 0; v.fill(0); unten.clear(); finger.clear(); knoepfe.length = 0; const d = Math.hypot(x - m.x, z - m.z); if (d < 3.2 || d > 60) hinter();
    document.body.classList.add('fotomodus'); $('fotomodus').hidden = false; zeigen(); A.view.focus({ preventScroll: true });
  }
  function ende(still) {
    if (!an) return; an = false; const c = A.cam; c.position.copy(vor.p); c.quaternion.copy(vor.q); c.fov = vor.f; if (vor.v) c.setViewOffset(vor.v.fullWidth, vor.v.fullHeight, vor.v.offsetX, vor.v.offsetY, vor.v.width, vor.v.height); c.updateProjectionMatrix(); c.updateMatrixWorld();
    A.view.style.filter = ''; document.body.classList.remove('fotomodus'); $('fotomodus').hidden = true; $('fFertig').classList.remove('an'); unten.clear(); finger.clear(); if (!still) A.ende(zurueck);
  }
  const name = () => { const d = new Date(), q = n => String(n).padStart(2, '0'); return `Kazejima ${d.getFullYear()}-${q(d.getMonth() + 1)}-${q(d.getDate())} ${q(d.getHours())}.${q(d.getMinutes())}.${q(d.getSeconds())}.jpg`; };
  function melden(t, s, url) { $('fText').textContent = t; $('fOrt').textContent = s; const i = $('fMini'); i.hidden = !url; if (url) i.src = url; $('fFertig').classList.add('an'); tT = 4.5; }
  async function bild() {
    if (!an || laeuft) return; laeuft = true; const b = $('fBlitz'); try {
      const c = document.createElement('canvas'), [w, h] = A.gross(() => stellen(), (roh) => { c.width = roh.width; c.height = roh.height; const g = c.getContext('2d'); g.filter = FILTER[filter] || 'none'; g.drawImage(roh, 0, 0); });
      b.classList.remove('an'); void b.offsetWidth; b.classList.add('an'); Snd.play.knips(); const mini = document.createElement('canvas'); mini.width = 240; mini.height = Math.round(240 * h / w); mini.getContext('2d').drawImage(c, 0, 0, mini.width, mini.height); const klein = mini.toDataURL('image/jpeg', .8);
      const datei = await new Promise(r => c.toBlob(r, 'image/jpeg', .95)); if (!datei) throw new Error('kein Bild'); let ort = '';
      if (window.SpielExe >= 3) { try { const r = await fetch('/foto', { method: 'POST', body: datei }); if (r.ok) ort = 'Im Ordner Bilder, Kazejima'; } catch (e) { } }
      if (!ort) { const a = document.createElement('a'), u = URL.createObjectURL(datei); a.href = u; a.download = name(); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); ort = 'Im Ordner Downloads'; }
      Foto.letztes = { w, h, groesse: datei.size, datei }; melden('Bild gespeichert', ort, klein);
    } catch (e) { melden('Das hat nicht geklappt', 'Versuch es noch einmal', ''); } laeuft = false;
  }
  function init(o) {
    A = o; const V = A.view;
    addEventListener('keydown', e => {
      if (!an || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, regler = t.tagName === 'INPUT', knopf = t.tagName === 'BUTTON'; if (e.code === 'Tab' || knopf && (e.code === 'Enter' || e.code === 'Space') || regler && e.code.startsWith('Arrow')) { e.stopImmediatePropagation(); return; }
      e.stopImmediatePropagation(); if (/^F\d/.test(e.code)) return; e.preventDefault(); if (LAUF[e.code] || e.code.startsWith('Shift')) { unten.add(e.code); return; } if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter') bild(); else if (e.code === 'Escape' || e.code === 'KeyB' || e.code === 'KeyP') ende(); else if (e.code === 'KeyR') { hinter(); zeigen(); }
    }, true);
    addEventListener('keyup', e => unten.delete(e.code), true); addEventListener('blur', () => { unten.clear(); finger.clear(); });
    V.addEventListener('pointerdown', e => { if (!an) return; finger.set(e.pointerId, [e.clientX, e.clientY]); try { V.setPointerCapture(e.pointerId); } catch (q) { } });
    V.addEventListener('pointermove', e => {
      const f = finger.get(e.pointerId); if (!an || !f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1], s = blick(zoom) / 58;
      if (finger.size === 1) { dYaw -= dx * .0042 * s; dNick = clamp(dNick - dy * .0042 * s, -1.5, 1.5); }
      else { const o = [...finger].find(q => q[0] !== e.pointerId)[1], a = Math.hypot(f[0] - o[0], f[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]), t = (b - a) * .03, r = -dx * .01; y += dy * .01; platz(x + Math.sin(yaw) * t - Math.cos(yaw) * r, z + Math.cos(yaw) * t + Math.sin(yaw) * r); } // zwei Finger: schieben und näher heran
      f[0] = e.clientX; f[1] = e.clientY;
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => finger.delete(e.pointerId));
    V.addEventListener('wheel', e => { if (!an) return; e.preventDefault(); zoom = clamp(zoom - Math.sign(e.deltaY) * 4, 0, 100); zeigen(); }, { passive: false });
    $('fZoom').addEventListener('input', e => zoom = +e.target.value); $('fSchraeg').addEventListener('input', e => schraeg = +e.target.value);
    for (const b of $('fFilter').children) b.addEventListener('click', () => { filter = b.dataset.v; zeigen(); });
    $('fKnips').addEventListener('click', bild); $('fAuto').addEventListener('click', () => { hinter(); zeigen(); }); $('fEnde').addEventListener('click', () => ende());
    $('fotomodus').addEventListener('pointerup', e => { if (e.target.closest('button, input')) setTimeout(() => an && A.view.focus({ preventScroll: true }), 0); }); // danach geht die Leertaste wieder an den Auslöser
  }
  return { init, start, ende, lauf, bild, stellen, letztes: null, get an() { return an; }, get lage() { return { x, y, z, yaw, nick, zoom, schraeg, filter }; } };
})();
