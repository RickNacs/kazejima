'use strict';
/* Aufkleber: Muster, Nummer und Schriftzug. Alles wird auf eine Folie gemalt, die genau der Karosserie folgt */
const Kleber = (() => {
  const MUSTER = ['Ohne', 'Flammen', 'Blitz', 'Kirschblüten', 'Wellen', 'Rennkaro', 'Schrägstreifen', 'Tiger', 'Selbst gemalt'], SELBST = 8, SCHRIFT = ['Kräftig', 'Schräg', 'Schmal'];
  const FARBEN = [['Weiß', '#f7f5ee'], ['Schwarz', '#121316'], ['Rot', '#dd2414'], ['Orange', '#ff7a12'], ['Gelb', '#ffcf17'], ['Grün', '#2fbf4a'], ['Türkis', '#12c4c9'], ['Blau', '#1c62e0'], ['Lila', '#8a3fe0'], ['Pink', '#ff4fa3']];
  const SX = 48, SY = 8, LEER = '.'.repeat(SX * SY); // Malfeld für eigene Muster
  const ERLAUBT = /[^\p{Script=Latin}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}ー0-9 .!?&+#'-]/gu;
  const text = (s, n) => String(s == null ? '' : s).replace(ERLAUBT, '').slice(0, n), ziffern = s => String(s == null ? '' : s).replace(/\D/g, '').slice(0, 3);
  function teil(o) { // gespeicherte Angaben prüfen
    o = o && typeof o === 'object' ? o : {}; const z = (v, n, d = 0) => Number.isInteger(v) && v >= 0 && v < n ? v : d;
    return { m: z(o.m, MUSTER.length), mf: z(o.mf, FARBEN.length), nr: ziffern(o.nr), t: text(o.t, 16), tf: z(o.tf, FARBEN.length), s: z(o.s, SCHRIFT.length), bild: typeof o.bild === 'string' && o.bild.length === SX * SY && /^[.0-9]+$/.test(o.bild) ? o.bild : LEER };
  }
  const leer = o => { const k = teil(o); return !(k.nr || k.t.trim() || k.m && (k.m !== SELBST || k.bild !== LEER)); };
  const misch = (c, d, t) => '#' + new THREE.Color(c).lerp(new THREE.Color(d), t).getHexString(), zweite = i => [misch('#f7f5ee', '#8b93a0', .5), '#4a4e57', '#ff8a1c', '#ffd21c', '#ff8d12', '#b6ea3c', '#d5fbff', '#57c8ff', '#e09bff', '#ffd0e6'][i];
  const zug = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
  const bluete = (g, x, y, r, a, c, mitte) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(r * .62, -r * .3, r * .52, -r * .95, r * .16, -r); g.lineTo(0, -r * .8); g.lineTo(-r * .16, -r); g.bezierCurveTo(-r * .52, -r * .95, -r * .62, -r * .3, 0, 0); g.fill(); } g.fillStyle = mitte; g.beginPath(); g.arc(0, 0, r * .2, 0, TAU); g.fill(); g.restore(); };
  /* Flammenzungen von links (vorn) nach rechts: L Länge, H Höhe, z = Liste [Spitze x, Spitze y, Tal x, Tal y] */
  const flamme = (g, z, H, dick) => { g.beginPath(); g.moveTo(-.1, dick * H * .5); let x = -.1, y = dick * H * .5; for (const [sx, sy, tx, ty] of z) { g.bezierCurveTo(x + (sx - x) * .45, y - H * .02, sx - (sx - x) * .35, sy + H * .1, sx, sy); g.bezierCurveTo(sx - (sx - tx) * .5, sy + H * .1, tx - (sx - tx) * .28, ty - H * .12, tx, ty); x = tx; y = ty; } g.lineTo(-.1, H * (1 - dick * .3)); g.closePath(); g.fill(); };
  const blitz = (g, L, H, y0, y1) => { const n = 5, p = [], q = []; for (let i = 0; i <= n; i++) { const x = L * i / n, d = 1 - i / n * .86, y = lerp(y0, y1, i / n) + (i % 2 ? 1 : -1) * H * .13; p.push([x - (i % 2 ? .06 : -.06), y - H * .15 * d]); q.unshift([x + (i % 2 ? .06 : -.06), y + H * .15 * d]); } zug(g, [...p, ...q]); };
  /* Seite: x = 0 ist die Nase, y = 0 die Fensterkante */
  function seite(g, k, F, L, H) {
    const c = FARBEN[k.mf][1], d = zweite(k.mf), r = rng(17); g.fillStyle = c;
    if (k.m === 1) { flamme(g, [[L * .5, H * .1, L * .24, H * .33], [L * .72, H * .36, L * .3, H * .53], [L * .56, H * .62, L * .22, H * .74], [L * .42, H * .88, L * .1, H * .95]], H, .12); g.fillStyle = d; flamme(g, [[L * .36, H * .2, L * .17, H * .38], [L * .52, H * .42, L * .2, H * .56], [L * .38, H * .66, L * .13, H * .78]], H, .5); }
    if (k.m === 2) { g.fillStyle = d; g.save(); g.translate(.03, H * .07); blitz(g, L, H, H * .42, H * .6); g.restore(); g.fillStyle = c; blitz(g, L, H, H * .42, H * .6); }
    if (k.m === 3) for (let i = 0; i < 46; i++) { const q = Math.sqrt(r()), x = L * lerp(.12, 1, q), y = H * r(), s = lerp(.035, .13, r() * q); bluete(g, x, y, s, r() * TAU, i % 3 ? c : d, i % 3 ? d : c); }
    if (k.m === 4) { const s = .13; for (let j = 0; j < 9; j++) for (let i = -1; i < L / s + 1; i++) { const x = i * s + (j % 2 ? s / 2 : 0), y = H * (.56 + .13 * Math.sin(x * 2.1 + .6)) + j * s * .36; if (y > H + s) continue; for (const [q, f] of [[.56, c], [.44, d], [.34, c], [.22, d], [.12, c]]) { g.fillStyle = f; g.beginPath(); g.arc(x, y + s * .4, s * q, 0, TAU); g.fill(); } } }
    if (k.m === 5) { const s = H / 6; for (let i = 0; i < L / s; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) { const x = i * s, t = clamp((x / L - .38) / .4, 0, 1); if (t <= 0) continue; const q = s * (.15 + .87 * t); g.fillRect(x + (s - q) / 2, j * s + (s - q) / 2, q, q); } }
    if (k.m === 6) [[.3, .05], [.36, .1], [.45, .24], [.63, .1], [.71, .05]].forEach(([x, b], i) => { g.fillStyle = i % 2 ? d : c; const a = x * L, w = b * L * .8; zug(g, [[a + .32, -.05], [a + w + .32, -.05], [a + w - .22, H + .05], [a - .22, H + .05]]); });
    if (k.m === 7) for (let i = 0; i < 17; i++) { const x = L * (i + .5) / 17, u = i % 2, w = .05 + r() * .05, h = H * (.5 + r() * .32), b = (r() - .5) * .3; g.beginPath(); if (u) { g.moveTo(x - w, -.02); g.quadraticCurveTo(x + b * .2 - w * .5, h * .5, x + b, h); g.quadraticCurveTo(x + b * .3 + w * 1.4, h * .5, x + w, -.02); } else { g.moveTo(x - w, H + .02); g.quadraticCurveTo(x + b * .2 - w * .5, H - h * .5, x + b, H - h); g.quadraticCurveTo(x + b * .3 + w * 1.4, H - h * .5, x + w, H + .02); } g.fill(); }
    if (k.m === SELBST) for (let i = 0; i < SX * SY; i++) if (k.bild[i] !== '.') { g.fillStyle = FARBEN[+k.bild[i]][1]; g.fillRect((i % SX) * L / SX - .002, (i / SX | 0) * H / SY - .002, L / SX + .004, H / SY + .004); }
  }
  /* Oben: x = 0 ist die Nase, y quer übers Auto (Breite W) */
  function oben(g, k, F, L, W) {
    const c = FARBEN[k.mf][1], d = zweite(k.mf), r = rng(23), M = W / 2, h0 = 0, h1 = F.z1 - F.haube[1]; g.fillStyle = c; const kasten = (a, b, fn) => { if (b - a < .15) return; g.save(); g.beginPath(); g.rect(a, 0, b - a, W); g.clip(); g.translate(a, 0); fn(b - a); g.restore(); }, dach = fn => kasten(F.z1 - F.dach[0], F.z1 - F.dach[1], fn), haube = fn => kasten(h0, h1, fn);
    if (k.m === 1) haube(l => { for (const [f, s] of [[c, 1], [d, .68]]) { g.fillStyle = f; for (const q of [1, -1]) { g.save(); g.translate(0, M); g.scale(1, q); g.beginPath(); g.moveTo(-.1, 0); g.lineTo(l * .4 * s, 0); g.quadraticCurveTo(l * .5 * s, M * .06, l * .95 * s, M * .12); g.quadraticCurveTo(l * .55 * s, M * .2, l * .38 * s, M * .34); g.quadraticCurveTo(l * .55 * s, M * .36, l * .84 * s, M * .5); g.quadraticCurveTo(l * .5 * s, M * .5, l * .32 * s, M * .66); g.quadraticCurveTo(l * .5 * s, M * .7, l * .66 * s, M * .86); g.quadraticCurveTo(l * .3 * s, M * .8, l * .2 * s, M); g.lineTo(-.1, M); g.closePath(); g.fill(); g.restore(); } } });
    if (k.m === 2) haube(l => { const p = [[0, .3], [.52, .06], [.46, .2], [1, -.1], [.38, .02], [.46, -.14], [0, .04]].map(([x, y]) => [x * l, M + (y - .06) * W]); g.fillStyle = d; g.save(); g.translate(.02, .035); zug(g, p); g.restore(); g.fillStyle = c; zug(g, p); });
    if (k.m === 3) for (let i = 0; i < 60; i++) { const x = L * r(), y = W * r(); bluete(g, x, y, lerp(.04, .12, r()), r() * TAU, i % 3 ? c : d, i % 3 ? d : c); }
    if (k.m === 4) haube(l => { const s = .17; for (let i = Math.ceil(l * .55 / (s * .36)); i >= 0; i--) for (let j = -1; j < W / s + 1; j++) { const y = j * s + (i % 2 ? s / 2 : 0), x = i * s * .36 - .02; if (x > l * (.34 + .1 * Math.cos((y - M) * 5))) continue; for (const [q, f] of [[.56, c], [.44, d], [.34, c], [.22, d], [.12, c]]) { g.fillStyle = f; g.beginPath(); g.arc(x, y, s * q, 0, TAU); g.fill(); } } });
    if (k.m === 5) dach(l => { const s = l / Math.max(4, Math.round(l / .15)); for (let i = 0; i * s < l - .01; i++) for (let j = 0; j < W / s; j++) if ((i + j) % 2) g.fillRect(i * s, j * s, s, s); });
    if (k.m === 6) for (const f of [haube, dach]) f(l => [[.08, .06], [.2, .2], [.5, .08]].forEach(([x, b], i) => { g.fillStyle = i % 2 ? d : c; const a = x * l; zug(g, [[a - .1, 0], [a + b * l - .1, 0], [a + b * l + .5, W], [a + .5, W]]); }));
    if (k.m === 7) for (const q of [0, 1]) for (let i = 0; i < 15; i++) { const x = L * (i + .3 + q * .4) / 15, w = .04 + r() * .05, h = W * (.24 + r() * .2), b = (r() - .5) * .3, y = v => q ? W - v : v; g.beginPath(); g.moveTo(x - w, y(0)); g.quadraticCurveTo(x - w * .4, y(h * .5), x + b, y(h)); g.quadraticCurveTo(x + w * 1.4, y(h * .5), x + w, y(0)); g.fill(); }
  }
  const RAND = FARBEN.map((f, i) => i === 1 || i === 7 || i === 8 || i === 2 ? '#f7f5ee' : '#121316'); // Schrift bekommt einen Rand, damit man sie immer lesen kann
  const mess = document.createElement('canvas').getContext('2d');
  function wort(g, t, x, y, b, h, art, farbe, rand) { // passt sich in das Feld b mal h ein
    const F = [`400 100px ${DELA}`, `italic 700 100px ${FONT}`, `700 100px ${FONT}`][art], schief = art === 1; mess.font = F; const w = mess.measureText(t).width + (schief ? 14 : 0), s = Math.min(b / w, h / 78); g.save(); g.translate(x, y); g.scale(s, s); g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle'; if (rand) { g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = rand; g.strokeText(t, 0, 4); } g.fillStyle = farbe; g.fillText(t, 0, 4); g.restore();
  }
  function nummer(g, nr, x, y, r, f) { const hell = f !== 1; g.fillStyle = hell ? '#121316' : '#f7f5ee'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = hell ? '#f7f5ee' : '#121316'; g.beginPath(); g.arc(x, y, r * .93, 0, TAU); g.fill(); wort(g, nr, x, y, r * 1.5, r * 1.12, 2, hell ? (f ? FARBEN[f][1] : '#121316') : '#f7f5ee'); }
  /* F = Maße der Karosserie. Aufteilung der Folie: rechte Seite, linke Seite, darunter oben */
  const BREIT = 2048, mass = F => { const L = F.z1 - F.z0, H = F.y1 - F.y0; return { L, H, W: F.W, K: BREIT / L, h: Math.ceil((2 * H + F.W) * BREIT / L) }; };
  function malen(g, k, F) {
    const { L, H, W, K, h } = mass(F), T = F.z1 - F.tuer, m = (F.oben + F.unten) / 2, yM = F.y1 - m, hoch = F.oben - F.unten, lang = F.zf - F.zr - 2 * F.arch - .16, vorn = F.z1 - F.zf + F.arch + .08; g.clearRect(0, 0, BREIT, h);
    for (const s of [0, 1]) {
      g.save(); g.setTransform(K, 0, 0, K, 0, s * H * K); g.beginPath(); g.rect(0, 0, L, H); g.clip(); if (s) { g.save(); g.translate(L, 0); g.scale(-1, 1); } seite(g, k, F, L, H); if (s) g.restore();
      const X = a => s ? L - a : a, r = Math.min(.29, hoch * .47), t = k.t.trim(); if (k.nr) nummer(g, k.nr, X(t ? vorn + r + .04 : T), yM, r, k.tf); if (t) { const a = k.nr ? vorn + 2 * r + .12 : vorn, b = vorn + lang; wort(g, t, X((a + b) / 2), yM, b - a - .04, Math.min(.36, hoch * .66), k.s, FARBEN[k.tf][1], RAND[k.tf]); } g.restore();
    }
    g.save(); g.setTransform(K, 0, 0, K, 0, 2 * H * K); g.beginPath(); g.rect(0, 0, L, W); g.clip(); oben(g, k, F, L, W);
    if (k.nr) { const l = F.haube[0] - F.haube[1], d = F.dach[0] - F.dach[1]; if (l > .5) { const r = Math.min(.27, l * .3); g.save(); g.translate(F.z1 - (F.haube[0] + F.haube[1]) / 2, W / 2); g.rotate(Math.PI / 2); nummer(g, k.nr, 0, 0, r, k.tf); g.restore(); } if (d > .45) { g.save(); g.translate(F.z1 - (F.dach[0] + F.dach[1]) / 2, W / 2); g.rotate(-Math.PI / 2); nummer(g, k.nr, 0, 0, Math.min(.4, d * .36, W * .24), k.tf); g.restore(); } } // Haube von vorn lesbar, Dach von hinten
    g.restore();
  }
  function folie() { // Material und Leinwand für ein Auto
    const c = document.createElement('canvas'), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.premultiplyAlpha = true;
    const m = new THREE.MeshPhysicalMaterial({ map: t, transparent: true, depthWrite: false, roughness: .34, metalness: .05, clearcoat: .8, clearcoatRoughness: .06, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'vec4 kl=texture2D(map,vUv);if(kl.a<.01)discard;kl.rgb/=pow(kl.a,2.2);diffuseColor*=vec4(min(kl.rgb,vec3(1.)),kl.a);'); };
    return { m, zeichne(k, F) { const M = mass(F); if (c.width !== BREIT || c.height !== M.h) { c.width = BREIT; c.height = M.h; t.dispose(); } malen(c.getContext('2d'), teil(k), F); t.needsUpdate = true; }, weg() { t.dispose(); m.dispose(); } };
  }
  /* Malfeld in der Werkstatt: eine Autoseite von links, Kästchen für Kästchen */
  function malfeld(k, F, geaendert) {
    const { L, H } = mass(F), box = document.createElement('div'), c = document.createElement('canvas'), g = c.getContext('2d'), W = 960, h = Math.round(W * H / L), X = z => (F.z1 - z) / L * W, Y = y => (F.y1 - y) / H * h; let bild = k.bild.split(''), farbe = k.mf, strich = null; const alt = [];
    c.width = W; c.height = h; c.className = 'malfeld'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Malfeld: Seite vom Auto, vorn ist links');
    const zeig = () => {
      g.clearRect(0, 0, W, h); g.save(); g.beginPath(); F.umriss.forEach(([z, u, o], i) => i ? g.lineTo(X(z), Y(o)) : g.moveTo(X(z), Y(o))); for (const [z, u] of [...F.umriss].reverse()) g.lineTo(X(z), Y(u)); g.closePath(); g.fillStyle = malfeld.lack || '#9aa5ae'; g.fill(); g.clip();
      const a = W / SX, b = h / SY; for (let i = 0; i < SX * SY; i++) if (bild[i] !== '.') { g.fillStyle = FARBEN[+bild[i]][1]; g.fillRect((i % SX) * a, (i / SX | 0) * b, a + .5, b + .5); }
      g.strokeStyle = '#0003'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < SX; i++) { g.moveTo(i * a, 0); g.lineTo(i * a, h); } for (let i = 1; i < SY; i++) { g.moveTo(0, i * b); g.lineTo(W, i * b); } g.stroke(); g.restore();
    };
    const ort = e => { const r = c.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * SX), Math.floor((e.clientY - r.top) / r.height * SY)]; }, setz = (x, y) => { if (x >= 0 && y >= 0 && x < SX && y < SY) bild[y * SX + x] = farbe < 0 ? '.' : String(farbe); };
    const bis = ([x, y]) => { const [a, b] = strich, n = Math.max(1, Math.abs(x - a), Math.abs(y - b)); for (let i = 0; i <= n; i++) setz(Math.round(lerp(a, x, i / n)), Math.round(lerp(b, y, i / n))); strich = [x, y]; zeig(); };
    c.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); alt.push(bild.join('')); if (alt.length > 40) alt.shift(); try { c.setPointerCapture(e.pointerId); } catch (q) { } strich = ort(e); bis(strich); }); c.addEventListener('pointermove', e => { if (strich) bis(ort(e)); });
    const ende = () => { if (!strich) return; strich = null; geaendert(bild.join('')); }; c.addEventListener('pointerup', ende); c.addEventListener('pointercancel', ende); c.style.touchAction = 'none';
    const p = document.createElement('div'); p.className = 'stifte'; p.setAttribute('role', 'radiogroup'); p.setAttribute('aria-label', 'Stift'); const stift = (n, f, i) => { const b = document.createElement('button'); b.style.setProperty('--c', f); b.title = n; b.setAttribute('aria-label', n); b.setAttribute('role', 'radio'); b.dataset.i = i; b.addEventListener('click', () => { farbe = malfeld.stift = i; wahl(); }); if (i < 0) b.classList.add('radierer'); p.append(b); }, wahl = () => { for (const b of p.children) b.setAttribute('aria-checked', +b.dataset.i === farbe); };
    if (malfeld.stift != null) farbe = malfeld.stift; FARBEN.forEach(([n, f], i) => stift(n, f, i)); stift('Radierer', '#fff', -1); wahl();
    const q = document.createElement('div'); q.className = 'knopf'; for (const [t, fn] of [['Schritt zurück', () => { if (!alt.length) return; bild = alt.pop().split(''); zeig(); geaendert(bild.join('')); }], ['Leer machen', () => { alt.push(bild.join('')); bild = LEER.split(''); zeig(); geaendert(LEER); }]]) { const b = document.createElement('button'); b.className = 'chip'; b.textContent = t; b.addEventListener('click', fn); q.append(b); }
    box.className = 'malen'; box.append(c, p, q); zeig(); return box;
  }
  return { malfeld, MUSTER, FARBEN, SCHRIFT, SELBST, SX, SY, LEER, teil, leer, text, ziffern, folie, mass };
})();
