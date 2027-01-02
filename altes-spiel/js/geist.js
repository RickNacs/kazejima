'use strict';
/* Geister-Auto: jede Fahrt wird zehnmal in der Sekunde mitgeschrieben. Die beste je Strecke und Rundenzahl fährt beim
   nächsten Mal durchsichtig mit. Auf den Driftstrecken zählt die Fahrt mit den meisten Punkten, sonst die schnellste */
const Geist = (() => {
  const VOR = 'kazejima-geist-', LAUF = VOR + 'lauf' + (KARTE.miami ? '-miami' : ''), HZ = 10, FELD = 7, MAX = 24000; // Felder: Schritt x, y, z in cm, Winkel yaw, pitch, roll, Punkte seit dem letzten Bild
  const key = (t, runden) => VOR + t.id + '-' + runden, W = 32767 / Math.PI, i16 = v => clamp(Math.round(v), -32767, 32767);

  /* ---------- packen und auspacken ---------- */
  function packen(z, n = z.n) { const b = new Uint8Array(z.d.buffer, 0, n * FELD * 2); let s = ''; for (let i = 0; i < b.length; i += 8190) s += String.fromCharCode.apply(null, b.subarray(i, i + 8190)); return btoa(s); }
  function auspacken(s) { const t = atob(s), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); if (!b.length || b.length % (FELD * 2)) throw new Error('Geist beschädigt'); return new Int16Array(b.buffer); }
  const lesen = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v === 1 && Array.isArray(o.a) && o.a.length === 3 && o.a.every(Number.isFinite) && Number.isFinite(o.zeit) && Number.isFinite(o.punkte) && typeof o.d === 'string' ? o : null; } catch (e) { return null; } };
  const kopf = (t, runden) => { const o = lesen(key(t, runden)); return o && { zeit: o.zeit, punkte: o.punkte, auto: o.auto && Cars.SPECS[o.auto.id] ? Cars.SPECS[o.auto.id].name : '' }; };

  /* ---------- mitschreiben ---------- */
  function schreiber(alt, zeit, marke) {
    const z = { d: new Int16Array(FELD * 1200), n: 0, a: null, x: 0, y: 0, z: 0, p: 0, ok: true, marke: marke || Math.random().toString(36).slice(2, 10) };
    if (alt) { // nach dem Schließen mitten im Rennen: Mitschrift bis zu dieser Stelle zurückholen
      z.ok = false; try { const o = JSON.parse(localStorage.getItem(LAUF)), n = Math.floor(zeit * HZ) + 1; if (o && o.marke === marke && zeit > 0) { const d = auspacken(o.d), m = Math.min(n, d.length / FELD); if (n - m <= 25) { z.d = new Int16Array(FELD * Math.max(1200, 2 * n)); z.d.set(d.subarray(0, m * FELD)); z.n = m; z.a = o.a; [z.x, z.y, z.z] = o.a; for (let i = 0; i < m; i++) { z.x += d[i * FELD]; z.y += d[i * FELD + 1]; z.z += d[i * FELD + 2]; z.p += d[i * FELD + 6]; } z.ok = true; } } } catch (e) { } if (zeit <= 0) z.ok = true;
    }
    return z;
  }
  function schreiben(z, zeit, c, punkte) {
    if (!z.ok) return; while (z.n <= zeit * HZ) {
      if (z.n >= MAX) { z.ok = false; return; } if ((z.n + 1) * FELD > z.d.length) { const d = new Int16Array(z.d.length * 2); d.set(z.d); z.d = d; }
      const x = Math.round(c.x * 100), y = Math.round(c.yv * 100), q = Math.round(c.z * 100); if (!z.a) { z.a = [x, y, q]; z.x = x; z.y = y; z.z = q; }
      const D = z.d, i = z.n++ * FELD, yaw = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw)); D[i] = i16(x - z.x); D[i + 1] = i16(y - z.y); D[i + 2] = i16(q - z.z); D[i + 3] = i16(yaw * W); D[i + 4] = i16(c.pitch * W); D[i + 5] = i16(c.roll * W); D[i + 6] = i16(punkte - z.p); z.x += D[i]; z.y += D[i + 1]; z.z += D[i + 2]; z.p += D[i + 6];
    }
  }
  const merken = z => { if (!z || !z.ok || !z.n) return; try { localStorage.setItem(LAUF, JSON.stringify({ marke: z.marke, a: z.a, d: packen(z) })); } catch (e) { } };
  /* Fahrt zu Ende: aufheben, wenn sie besser ist als der bisherige Geist. Antwort: '' nichts, 'erster' oder 'besser' */
  function fertig(z, t, runden, zeit, punkte, auto) {
    try { localStorage.removeItem(LAUF); } catch (e) { } if (!z || !z.ok || z.n < 20) return ''; const alt = lesen(key(t, runden)); if (alt && (t.drift ? punkte <= alt.punkte : zeit >= alt.zeit)) return '';
    try { localStorage.setItem(key(t, runden), JSON.stringify({ v: 1, zeit, punkte, auto, a: z.a, d: packen(z) })); return alt ? 'besser' : 'erster'; } catch (e) { return ''; } // Speicher voll: der alte Geist bleibt
  }

  /* ---------- durchsichtiges Auto ---------- */
  const tiefe = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });
  const haut = farbe => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { f: { value: new THREE.Color('#0fb4ff').lerp(new THREE.Color(farbe), .12) }, k: { value: 1 } },
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 f;uniform float k;varying vec3 n;varying vec3 v;void main(){float r=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(mix(f*1.15,vec3(.8,1.,1.),smoothstep(.25,.95,r)),k*(.46+.5*pow(r,1.3)));\n#include <encodings_fragment>\n}'
  });
  function laden(scene, t, runden) {
    const o = lesen(key(t, runden)); if (!o) return null; let D; try { D = auspacken(o.d); } catch (e) { return null; }
    const n = D.length / FELD, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), A = new Float32Array(n), N = new Float32Array(n), R = new Float32Array(n), P = new Float32Array(n), F = new Float32Array(n); let [x, y, z] = o.a, p = 0;
    for (let i = 0; i < n; i++) { const q = i * FELD; x += D[q]; y += D[q + 1]; z += D[q + 2]; p += D[q + 6]; X[i] = x / 100; Y[i] = y / 100; Z[i] = z / 100; A[i] = D[q + 3] / W; N[i] = D[q + 4] / W; R[i] = D[q + 5] / W; P[i] = p; }
    // Fortschritt auf der Strecke in Punkten: damit lässt sich der Vorsprung in Sekunden ablesen
    { const w = t.path, L = t.n; let i = 0, b = 1e18; for (let k = 0; k < L; k++) { const d = (w.x[k] - X[0]) ** 2 + (w.z[k] - Z[0]) ** 2; if (d < b) { b = d; i = k; } } let c = i - t.start; if (c > L / 2) c -= L; if (c < -L / 2) c += L; let hoch = -1e9; for (let k = 0; k < n; k++) { const j = follow(w, X[k], Z[k], i); let d = j - i; if (d > L / 2) d -= L; else if (d < -L / 2) d += L; c += d; i = j; hoch = Math.max(hoch, c + ((X[k] - w.x[i]) * w.tx[i] + (Z[k] - w.z[i]) * w.tz[i]) / w.ds); F[k] = hoch; } }
    const id = o.auto && Cars.SPECS[o.auto.id] ? o.auto.id : 'skyline', a = o.auto || {}, farbe = /^#[0-9a-f]{6}$/i.test(a.farbe) ? a.farbe : '#ffffff', m = Cars.build(id, farbe, { tune: a.tune && typeof a.tune === 'object' ? a.tune : {}, neon: '#22c8ff' }), h = haut(farbe), wurzel = m.root, netze = [];
    m.ground(0); const [schatten, schein] = wurzel.children.filter(c => c.isMesh); schatten.visible = false; // kein Schatten, dafür ein blauer Schein auf der Straße
    wurzel.traverse(c => { if (c.isMesh && c.visible && c !== schein) netze.push(c); }); for (const c of netze) { c.castShadow = c.receiveShadow = false; const v = new THREE.Mesh(c.geometry, tiefe); v.renderOrder = 20; c.material = h; c.renderOrder = 21; c.add(v); } // erst nur die Tiefe, sonst sähe man das Innenleben
    m.body.position.y = -m.tief; scene.add(wurzel); wurzel.visible = false; const S = m.S, g = { x: X[0], y: Y[0], z: Z[0], zeit: o.zeit, punkte: o.punkte, name: Cars.SPECS[id].name, sichtbar: false, farbe: '#2fd0ff' }; let zeiger = 0, spin = 0, vor = -1;
    const cr = (Q, i, u) => { const b = Q[i], c = Q[Math.min(n - 1, i + 1)], a = Q[Math.max(0, i - 1)], d = Q[Math.min(n - 1, i + 2)]; return .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); };
    const sprung = i => Math.hypot(X[i + 1] - X[i], Z[i + 1] - Z[i]) > 13; // zurückgesetzt: nicht durch die Landschaft gleiten
    /* zeit = Rennzeit, me = eigenes Auto: ganz nah wird der Geist fast unsichtbar, damit er nie die Sicht nimmt */
    g.stell = (zeit, me, an, fotoNah) => {
      const s = clamp(zeit * HZ, 0, n - 1), i = Math.min(n - 2, Math.floor(s)), u = s - i, hart = sprung(i) || i > 0 && sprung(i - 1) || i < n - 2 && sprung(i + 1), nimm = Q => sprung(i) ? Q[u < .5 ? i : i + 1] : hart ? lerp(Q[i], Q[i + 1], u) : cr(Q, i, u);
      g.x = nimm(X); g.y = nimm(Y); g.z = nimm(Z); const da = angDiff(A[i + 1], A[i]), yaw = A[i] + da * u; wurzel.position.set(g.x, g.y, g.z); wurzel.rotation.set(-lerp(N[i], N[i + 1], u), yaw, lerp(R[i], R[i + 1], u), 'YXZ');
      const v = ((X[i + 1] - X[i]) * Math.sin(yaw) + (Z[i + 1] - Z[i]) * Math.cos(yaw)) * HZ, dz = vor < 0 ? 0 : clamp(zeit - vor, 0, .1); vor = zeit; if (!sprung(i)) spin = (spin + v / S.rw * dz) % TAU; const st = Math.abs(v) > 3 ? clamp(Math.atan(da * HZ * (S.zf - S.zr) / v), -.45, .45) : 0; m.wheels.forEach((w, k) => { w.w.rotation.x = spin; if (k < 2) w.st.rotation.y = st; });
      const d = Math.hypot(g.x - me.x, g.z - me.z), ende = 1 - smooth(0, 1.2, zeit - o.zeit); h.uniforms.k.value = lerp(.0, 1, smooth(2.2, 9, d)) * ende * (fotoNah || 1); schein.material.opacity = .55 * h.uniforms.k.value; g.sichtbar = wurzel.visible = !!an && h.uniforms.k.value > .02 && d < 600;
    };
    /* Vorsprung des Geistes an deiner Stelle der Strecke: Sekunden (minus = du bist schneller) und seine Punkte dort */
    g.stand = (pr, zeit) => { if (pr < F[0]) return null; while (zeiger > 0 && F[zeiger] > pr) zeiger--; while (zeiger < n - 1 && F[zeiger + 1] <= pr) zeiger++; const j = Math.min(n - 1, zeiger + 1), u = F[j] > F[zeiger] ? clamp((pr - F[zeiger]) / (F[j] - F[zeiger]), 0, 1) : 0; return { s: zeit - (zeiger + u) / HZ, p: lerp(P[zeiger], P[j], u) }; };
    g.weg = () => { m.dispose(); h.dispose(); }; return g;
  }
  return { schreiber, schreiben, merken, fertig, laden, kopf, key };
})();
