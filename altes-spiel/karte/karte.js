'use strict';
/* 3D-Karte der Insel und von Miami. Baut die Welt mit denselben Dateien wie das Spiel (js/world.js, js/city.js ...),
   dadurch sieht sie immer genauso aus. Hier stehen nur Kamera, Schilder und Bedienung. */
(() => {
  const $ = id => document.getElementById(id), feld = $('feld'), view = $('bild'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, handy = matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 1, 8000), v = new THREE.Vector3(), MI = KARTE.miami, F = World.HALF / 900, WEIT = MI ? 4400 : 2100, GANZ = MI ? { x: -90, z: 210, d: 3150, yaw: 2.72, p: .7 } : { x: 15, z: 95, d: 1680, yaw: 2.72, p: .62 }; // F = so viel größer als die Insel
  const K = { ...GANZ }; let ren, W = 1, H = 1, flug = null, tour = null, zeit = 'tag', gewaehlt = null, orte = [], pins = [], sonne, linien, uhr = 10, regen = false;
  const VORAB = ''; // schon auf der Karte, aber noch nicht hochgeladen. Nach dem Hochladen leeren: ''
  const an = { orte: true, strecken: false, rampen: false, blitzer: false, sterne: false, scheunen: false };
  const boden = (x, z) => Math.max(0, World.terrainY(x, z)), m = n => String(Math.round(n * 10) / 10).replace('.', ',') + ' m';

  /* ---------- Orte: die Stellen kommen aus den Spieldaten, nur die Texte stehen hier ---------- */
  function sammeln() {
    if (MI) miami(); else insel(); meer();
    for (const q of orte) { q.y = /Meeres|Tor in/.test(q.name) ? 11 : boden(q.x, q.z); pins.push(q); }
    stifte();
  }
  function meer() { // die große Brücke, auf beiden Karten
    const [x, z] = MEER.tor, r = MEER.raus, ziel = MI ? 'zur Insel' : 'nach Costa Brisa'; o('Meeresbrücke', [x - r * 1500, z], 780, MI ? 2.5 : 3.8, .3, `Über 4 Kilometer lang. Sie führt ${ziel}.`, 62); o('Tor in der Mitte', [x, z], 170, MI ? 2.2 : 4.1, .22, `Fährst du hindurch, geht es ${ziel} weiter.`, 38);
  }
  const o = (name, p, d, yaw, neig, text, h = 14) => { if (p) orte.push({ art: 'ort', name, x: p[0], z: p[1], d, yaw, p: neig, text, h }); };
  function miami() {
    const { X } = STADT, A = World.area, st = A('field'), H = MIAMI.HUGEL;
    o('Ocean Drive', [X(35) - 8, 250], 230, 4.15, .3, 'Bunte Hotels mit Neonlicht, direkt am Strand. Hier startest du.', 30);
    o('Strand', [1185, -120], 210, 3.7, .36, 'Sonnenschirme, bunte Rettungstürme und eine Seebrücke.', 12);
    o('Werkstatt', [City.WERK.x, City.WERK.z], 100, Math.PI / 2 * 3, .4, 'Halte im Kreis an und drück E. Dann kannst du dein Auto wechseln und tunen.', 16);
    o('Downtown', [X(18), 20], 620, 4.1, .3, 'Hochhäuser am Wasser. Nachts leuchten ihre Kanten.', 130);
    o('Riesenrad', [224, -62], 150, 4.3, .26, 'Dreht sich an der Bucht vor den Hochhäusern.', 52);
    o('Hafen', [560, 262], 340, 3.6, .42, 'Kreuzfahrtschiffe, Kräne und bunte Container.', 34);
    o('Autotreffen', [Treffen.ORT.x, Treffen.ORT.z], 95, Treffen.ORT.yaw + .5, .38, 'Nachts stehen hier getunte Autos mit Neonlicht und Musik. Stell auf Nacht, dann siehst du sie.', 12);
    o('Inselweg', [540, -252], 420, 3.7, .38, 'Kleine Brücken führen von Insel zu Insel nach Brisa Beach.', 16);
    o('Flughafen', [-620, -560], 420, 2.6, .46, 'Große Jets, ein Tower und Rampen auf der Landebahn.', 34);
    o('Drift-Runde', [1085, -1225], 420, 2.6, .45, '13 km rund um ganz Costa Brisa. Hier ist der Start mit Tribüne.', 24);
    o('Rennstrecke', [-420, -1114], 420, 2.7, .5, 'Der Palmenring mit Tribünen und schnellen Kurven.', 20);
    o('Stadion', [st.x, st.z], 230, 3.3, .5, 'Fahr hinein und schieb den großen Ball ins Tor.', 24);
    o('Wynwood', [X(20), -660], 260, 2.5, .5, 'Bunte Häuser mit großen Wandbildern.', 24);
    o('Little Havana', [X(11), 0], 260, 2.5, .48, 'Kleine Läden, Cafés und die Calle Ocho.', 22);
    o('Everglades', [-1165, 60], 280, 4.3, .34, 'Sumpf mit Luftbooten, Flamingos und Alligatoren.', 14);
    o('Aussichtsberg', [H.x, H.z], 230, 2.7, .36, 'Der einzige Berg weit und breit. Von oben siehst du ganz Costa Brisa.', 26);
    o('Villa Coral', [128, 1010], 190, .5, .4, 'Ein Palast am Wasser mit Pool.', 22);
    o('Leuchtturm', [632, 1310], 170, 2.75, .26, 'Steht auf der Insel im Süden. Eine lange Brücke führt hin.', 38);
  }
  function insel() {
    const block = k => { for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) if (City.PLAN[j][i] === k) return [City.BX(i), City.BZ(j)]; return null; }, A = World.area, M = World.MTN, R = World.road('ring'), b = (R.b0 + R.b1) >> 1, lt = World.coastR(-.86) - 24, tor = World.coastR(1.735) + 24;
    const c = A('city'), a = A('apron'), f = A('field'), r = A('fair'), T = Tracks.get('track').path, S = Tracks.get('track').start;
    o('Stadt', [c.x, c.z], 430, 2.6, .72, 'Hier wohnen die Leute der Insel. Am Straßenrand geben sie dir Aufträge.', 60);
    o('Werkstatt', [City.WERK.x, City.WERK.z], 95, Math.PI / 2 * 3, .4, 'Halte im Kreis an und drück E. Dann kannst du dein Auto wechseln und tunen.', 16);
    o('Tempel', block('markt'), 120, Math.PI, .42, 'Große Pagode, Tempelhalle und ein rotes Tor mitten in der Stadt.', 44);
    o('Park', block('park'), 95, Math.PI, .5, 'Ein ruhiger Garten mit roter Brücke und einem Teich voller Koi.', 16);
    o('Neko-Markt', block('laden'), 105, Math.PI, .4, 'Auf dem Dach winkt eine große Glückskatze.', 28);
    o('Fernsehturm', block('platz'), 190, 2.4, .32, 'Der rot-weiße Turm leuchtet nachts.', 72);
    o('Tankstelle', block('tanke'), 105, .35, .46, 'Die Turbo-Tanke am Nordrand der Stadt.', 16);
    o('Rennstrecke', [T.x[S], T.z[S]], 330, 2.5, .6, 'Der Inselring mit engen Kurven und Tribünen.', 26);
    o('Flugplatz', [a.x - 20, a.z + 10], 330, 2.2, .5, 'Lange Landebahn mit großen Rampen. Auf dem Vorfeld steht das Sportflugzeug.', 24);
    o('Autotreffen', [Treffen.ORT.x, Treffen.ORT.z], 95, Treffen.ORT.yaw + .5, .38, 'Nachts stehen hier getunte Autos mit Neonlicht und Musik. Stell auf Nacht, dann siehst du sie.', 12);
    o('Gipfel', [M.x, M.z], 125, 2.75, .3, 'Ganz oben steht der goldene Windtempel. Läutest du die große Glocke, steigen Himmelslaternen auf.', 36);
    o('Bolzplatz', [f.x, f.z], 130, 2.6, .5, 'Schieb den großen Ball mit dem Auto ins Tor.', 12);
    o('Rummel', [r.x, r.z], 150, 2.7, .4, 'Riesenrad, Buden und bunte Laternen.', 42);
    o('Strand', [-24, 690], 230, 2.75, .45, 'Sand, Palmen und eine lange Seebrücke hinaus aufs Meer.', 12);
    o('Tor im Meer', [Math.cos(1.735) * tor, Math.sin(1.735) * tor], 110, 3.3, .25, 'Das große rote Torii steht draußen im Wasser.', 24);
    o('Große Brücke', [R.x[b], R.z[b]], 300, 2.1, .34, 'Führt den Küstenring über die Bucht.', 26);
    o('Leuchtturm', [Math.cos(-.86) * lt, Math.sin(-.86) * lt], 150, 2.75, .28, 'Nachts dreht sich sein Licht über die Küste.', 36);
    o('Bauernhof', [-78, 66], 130, 2.6, .45, 'Ein altes Gehöft mit Strohballen und Zäunen.', 18);
    o('Momiji-Pass', [212, -396], 230, .35, .62, 'Kurze, enge Driftstrecke mit Kehren am Hang. Halte im Kreis am Zufahrtsweg an und drück E.', 24);
    o('Windräder', [232, -478], 260, 2.6, .36, 'Vier Windräder auf dem Hügel im Norden.', 54);
  }
  function stifte() {
    World.ramps.forEach(q => { if (q.l > 100) return; pins.push({ art: 'rampen', name: q.top ? (q.wood ? 'Holzbrücke' : 'Sprunghügel') : q.wood ? 'Holzrampe' : 'Rampe', x: q.x, z: q.z, y: q.y1, h: 3, d: 75, yaw: q.yaw + .9, p: .38, text: `${m(q.l)} lang, ${q.top ? 'in der Mitte' : 'vorne'} ${m(q.y1 - q.y0)} hoch.` }); });
    Props.blitzer.forEach(q => pins.push({ art: 'blitzer', name: 'Blitzer ' + q.name, x: q.x, z: q.z, y: q.y, h: 2, d: 70, yaw: Math.atan2(q.dx, q.dz), p: .32, text: `Erlaubt sind ${q.limit} km/h. Fahr schneller durch, dann gibt es ein Foto.` }));
    // Sterne und Verstecke zeigt nur diese Karte, im Spiel stehen sie absichtlich auf keiner
    for (const q of Scheunen.liste) pins.push({ art: 'scheunen', name: q.name, x: q.x, z: q.z, y: q.y, h: 8, d: 62, yaw: q.yaw + Math.PI + .45, p: .3, text: 'Was hier wohl drin steht? Halte vor dem Tor im Kreis an und drück E.' });
    Props.stars.forEach((q, i) => pins.push({ art: 'sterne', name: 'Stern ' + (i + 1), x: q.x, z: q.z, y: q.y, h: 2, d: 60, yaw: 2.6, p: .42, text: (h => h > 2.5 ? `Schwebt ${m(h)} über dem Boden. Du brauchst Schwung.` : 'Einfach durchfahren.')(q.y - boden(q.x, q.z)) }));
  }
  const BILD = { scheunen: 'M12 3 2.500 10v11H8v-8h8v8h5.500V10z', sterne: 'M12 2l3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z', rampen: 'M3 18 21 18 21 6z', blitzer: 'M3 7h4l2-2h6l2 2h4v12H3zM12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' };
  function schilder() {
    for (const q of pins) { const b = q.el = document.createElement('button'); b.className = 'pin ' + q.art; b.title = q.name; if (q.art === 'ort') b.textContent = q.name; else { b.setAttribute('aria-label', q.name); b.innerHTML = `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${BILD[q.art]}"/></svg>`; } b.addEventListener('click', () => waehle(q)); $('pins').append(b); }
    for (const q of orte) { const b = q.nav = document.createElement('button'); b.textContent = q.name; b.addEventListener('click', () => waehle(q)); $('orte').append(b); }
  }
  function waehle(q, vonTour) {
    if (!vonTour) tour = null; gewaehlt = q; for (const o of orte) o.nav.setAttribute('aria-pressed', o === q); $('info').hidden = !q; knopf(); if (!q) return;
    if (q.name === 'Gipfel' && !vonTour) setTimeout(Gipfel.laeuten, 1500); $('infoName').textContent = q.name; $('infoText').textContent = q.text; if (q.nav) { const n = $('orte'); n.scrollTo({ left: q.nav.offsetLeft - (n.clientWidth - q.nav.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); } fliege(q, 0, true);
  }

  /* ---------- Kamera ---------- */
  function fliege(z, dauer, ort) {
    const yaw = K.yaw + angDiff(z.yaw, K.yaw), weg = Math.hypot(z.x - K.x, z.z - K.z); flug = { t: 0, T: dauer || clamp(1 + weg / 700 / F, 1.1, 2.4), a: { ...K }, b: { x: z.x, z: z.z, d: ort && W < H ? z.d * 1.35 : z.d, yaw, p: z.p }, hoch: weg * .45 }; if (calm) flug.t = flug.T;
  }
  function grenzen() { K.d = clamp(K.d, 22, WEIT); K.p = clamp(K.p, .1, 1.55); const r = Math.hypot(K.x, K.z), R = 3300; if (r > R) { K.x *= R / r; K.z *= R / r; } }
  let ty = 0; function kamera(dt) {
    if (flug) { const f = flug; f.t += dt; const t = clamp(f.t / f.T, 0, 1), e = t * t * t * (t * (t * 6 - 15) + 10); for (const k of ['x', 'z', 'yaw', 'p']) K[k] = lerp(f.a[k], f.b[k], e); K.d = Math.exp(lerp(Math.log(f.a.d), Math.log(f.b.d), e)) + Math.sin(e * Math.PI) * f.hoch * .5; if (t >= 1) flug = null; }
    else if (tour) { K.yaw += dt * .11; if ((tour.t -= dt) <= 0) { tour.i = (tour.i + 1) % orte.length; tour.t = 6.5; waehle(orte[tour.i], true); } }
    const s = (k, l) => (tasten.has(k) ? 1 : 0) - (tasten.has(l) ? 1 : 0), rechts = s('KeyD', 'KeyA') + s('ArrowRight', 'ArrowLeft'), vor = s('KeyW', 'KeyS') + s('ArrowUp', 'ArrowDown'); if (tasten.size) { schieben(-rechts * dt * 620, vor * dt * 620); K.yaw += s('KeyQ', 'KeyE') * dt * 1.3; K.p += s('KeyR', 'KeyF') * dt * .8; K.d *= Math.exp((s('Minus', 'Plus') + s('Slash', 'BracketRight') + s('NumpadSubtract', 'NumpadAdd')) * dt * 1.4); }
    grenzen(); ty = flug || Math.abs(boden(K.x, K.z) - ty) > 60 ? damp(ty, boden(K.x, K.z), 7, dt) : damp(ty, boden(K.x, K.z), 5, dt); stelle();
  }
  function stelle() {
    const c = Math.cos(K.p) * K.d, x = K.x - Math.sin(K.yaw) * c, z = K.z - Math.cos(K.yaw) * c, y = Math.max(ty + 2 + Math.sin(K.p) * K.d, boden(x, z) + 4); cam.position.set(x, y, z); cam.lookAt(K.x, ty + 2, K.z);
    cam.near = clamp(K.d * .06, .6, 90); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); sicht(); $('nadel').style.transform = `rotate(${((K.yaw - Math.PI) * 180 / Math.PI).toFixed(1)}deg)`;
  }
  function schieben(dx, dy) { const q = K.d * 2 * Math.tan(cam.fov * Math.PI / 360) / H, s = Math.sin(K.yaw), c = Math.cos(K.yaw), t = dy * q / Math.max(.35, Math.sin(K.p)), u = dx * q; K.x += c * u + s * t; K.z += -s * u + c * t; }
  function treffer(px, py) { v.set(px / W * 2 - 1, 1 - py / H * 2, .5).unproject(cam).sub(cam.position).normalize(); if (v.y > -.02) return null; const t = (ty - cam.position.y) / v.y; return t < K.d * 3 ? [cam.position.x + v.x * t, cam.position.z + v.z * t] : null; }
  function zoom(f, px, py) { const a = K.d; K.d = clamp(K.d * f, 22, WEIT); const q = px == null ? null : treffer(px, py); if (q) { const k = 1 - K.d / a; K.x += (q[0] - K.x) * k; K.z += (q[1] - K.z) * k; } }
  const halt = () => { flug = null; if (tour) { tour = null; knopf(); } };

  /* ---------- Bedienung ---------- */
  const tasten = new Set(), finger = new Map();
  function bedienung() {
    view.addEventListener('contextmenu', e => e.preventDefault());
    view.addEventListener('pointerdown', e => { halt(); view.focus({ preventScroll: true }); try { view.setPointerCapture(e.pointerId); } catch (q) { } finger.set(e.pointerId, { x: e.clientX, y: e.clientY, dreh: e.button === 2 || e.button === 1 || e.shiftKey || e.ctrlKey }); view.classList.add('zieht'); $('hilfe').classList.add('weg'); });
    view.addEventListener('pointermove', e => {
      const f = finger.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y;
      if (finger.size === 1) { if (f.dreh) { K.yaw -= dx * .006; K.p += dy * .005; } else schieben(dx, dy); f.x = e.clientX; f.y = e.clientY; }
      else { const [a, b] = [...finger.values()], vor = [b.x - a.x, b.y - a.y], my = (a.y + b.y) / 2; f.x = e.clientX; f.y = e.clientY; if (f === a || f === b) { const n = [b.x - a.x, b.y - a.y], R = view.getBoundingClientRect(); zoom(clamp(Math.hypot(...vor) / Math.max(20, Math.hypot(...n)), .7, 1.4), (a.x + b.x) / 2 - R.left, (a.y + b.y) / 2 - R.top); K.yaw += angDiff(Math.atan2(n[1], n[0]), Math.atan2(vor[1], vor[0])); K.p += ((a.y + b.y) / 2 - my) * .008; } }
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) view.addEventListener(n, e => { finger.delete(e.pointerId); if (!finger.size) view.classList.remove('zieht'); });
    feld.addEventListener('wheel', e => { e.preventDefault(); halt(); const r = view.getBoundingClientRect(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * .0011), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    view.addEventListener('dblclick', e => { const r = view.getBoundingClientRect(), q = treffer(e.clientX - r.left, e.clientY - r.top); if (q) fliege({ x: q[0], z: q[1], d: Math.max(60, K.d * .45), yaw: K.yaw, p: K.p }); });
    const T = /^(Key[WASDQERF]|Arrow\w+|Minus|Plus|Slash|BracketRight|Numpad(Add|Subtract))$/; addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { halt(); waehle(null); return; } const amPlatz = e.target === view || e.target === document.body; if (T.test(e.code) && (amPlatz || !/^Arrow/.test(e.code))) { halt(); tasten.add(e.code); e.preventDefault(); } }); addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
    const klick = (id, f) => $(id).addEventListener('click', f); klick('ganz', () => { halt(); waehle(null); fliege(GANZ, 0, true); }); klick('oben', () => { halt(); const o = K.p > 1.3; fliege(!o && K.d > 900 ? { x: 0, z: 25 * F, d: (MI ? 4250 : 1950) * Math.max(1, 1.05 * H / W), yaw: Math.PI, p: 1.55 } : { ...K, p: o ? .6 : 1.55, yaw: o ? K.yaw : Math.PI }, 1.1); }); klick('rund', () => { if (tour) return halt(); tour = { i: -1, t: 0 }; flug = null; knopf(); });
    klick('norden', () => { halt(); fliege({ ...K, yaw: Math.PI }, .8); }); klick('plus', () => { halt(); fliege({ ...K, d: K.d * .6 }, .4); }); klick('minus', () => { halt(); fliege({ ...K, d: Math.min(WEIT, K.d / .6) }, .4); }); klick('zu', () => waehle(null));
    for (const b of $('welt').children) { b.setAttribute('aria-pressed', b.dataset.v === KARTE.id); b.addEventListener('click', () => { if (b.dataset.v !== KARTE.id) KARTE.wechsel(b.dataset.v); }); }
    for (const b of $('zeigen').querySelectorAll('[data-k]')) b.addEventListener('click', () => { an[b.dataset.k] = !an[b.dataset.k]; knopf(); }); for (const b of $('zeit').children) b.addEventListener('click', () => tageszeit(b.dataset.z)); klick('regen', () => wetter(!regen));
  }
  function knopf() { $('rund').setAttribute('aria-pressed', !!tour); $('rund').textContent = tour ? 'Anhalten' : 'Rundflug'; for (const b of $('zeigen').querySelectorAll('[data-k]')) b.setAttribute('aria-pressed', an[b.dataset.k]); for (const b of $('zeit').children) b.setAttribute('aria-pressed', b.dataset.z === zeit); $('regen').setAttribute('aria-pressed', regen); if (linien) linien.visible = an.strecken; $('legende').hidden = !an.strecken; if (Props.starMesh) Props.starMesh.visible = an.sterne; }
  function sicht() { scene.fog.near = 700 + K.d * 1.3; scene.fog.far = 4400 * F; } // auf der Karte bleibt die Sicht weit, auch wenn Tageslauf und Regen den Nebel neu setzen
  function tageszeit(z) { if (z === 'wechsel') { if (zeit !== z) uhr = { tag: 15, abend: 17.6, nacht: 3 }[zeit] || 15; Env.uhrzeit(uhr, true); } else Env.set(z); zeit = z; schattenAlt = null; knopf(); }
  function wetter(an, sofort) { regen = an; Wetter.setze(an ? 'regen' : 'sonne', sofort); knopf(); }

  /* Schilder an ihren Platz schieben. Überlappen zwei, bleibt nur das vordere stehen */
  const tafeln = [$('name'), $('rechts'), $('info')]; function schilderStellen() {
    const F = feld.getBoundingClientRect(), belegt = tafeln.map(e => e.getBoundingClientRect()).map(r => [r.left - F.left, r.top - F.top, r.right - F.left, r.bottom - F.top]); for (const q of pins) { q.zeig = q === gewaehlt || an[q.art === 'ort' ? 'orte' : q.art]; if (!q.zeig) continue; v.set(q.x, q.y + q.h, q.z); const dist = v.distanceTo(cam.position); v.project(cam); q.sx = (v.x + 1) / 2 * W; q.sy = (1 - v.y) / 2 * H; if (q === gewaehlt && q.sx > 0 && q.sx < W) q.sy = Math.max(q.sy, 46); q.dist = q === gewaehlt ? -1 : dist + (q.art === 'ort' ? 0 : 3000); q.zeig = v.z < 1 && q.sx > -40 && q.sx < W + 40 && q.sy > -10 && q.sy < H + 40; }
    const L = pins.filter(q => q.zeig).sort((a, b) => a.dist - b.dist); for (const q of L) { q.bw ||= q.el.offsetWidth || (q.art === 'ort' ? q.name.length * 9 + 22 : 30); const w = q.bw / 2 + 3, r = [q.sx - w, q.sy - 40, q.sx + w, q.sy]; if (q !== gewaehlt && belegt.some(b => r[0] < b[2] && r[2] > b[0] && r[1] < b[3] && r[3] > b[1])) { q.zeig = false; continue; } belegt.push(r); }
    for (const q of pins) { if (q.zeig !== q.war) { q.el.style.display = q.zeig ? 'block' : 'none'; q.war = q.zeig; } if (q.zeig) { q.el.style.transform = `translate(${q.sx.toFixed(1)}px,${q.sy.toFixed(1)}px) translate(-50%,-100%)`; q.el.classList.toggle('an', q === gewaehlt); } }
  }

  /* Schatten: einmal für den ganzen Ausschnitt rechnen und erst neu, wenn man woanders hinschaut */
  const schattenLicht = new THREE.Vector3(); let schattenAlt = null, SG = 2048; function schatten() {
    if (zeit === 'wechsel' && schattenAlt && schattenLicht.dot(Env.licht) < .9999) { sonne.shadow.needsUpdate = true; schattenLicht.copy(Env.licht); }
    sonne.position.set(K.x, 0, K.z).addScaledVector(Env.licht, 1600 * F); sonne.target.position.set(K.x, 0, K.z); const R = K.d > 620 * F ? 840 * F : MI && K.d > 480 ? 720 : K.d > 240 ? 420 : K.d > 90 ? 190 : 90, x = R > 800 ? 0 : K.x, z = R > 800 ? 0 : K.z, a = schattenAlt;
    if (!a || a[0] !== R || Math.hypot(a[1] - x, a[2] - z) > R * .3) { if (a && (flug || a[3] > 0)) { a[3] -= 1; if (flug && a[0] >= R) return richten(a); } schattenAlt = [R, x, z, 6]; const c = sonne.shadow.camera; Object.assign(c, { left: -R, right: R, top: R, bottom: -R, near: 100, far: 3200 * F }); c.updateProjectionMatrix(); sonne.shadow.bias = -.0004; sonne.shadow.normalBias = R / SG * 2.4; sonne.shadow.needsUpdate = true; } richten(schattenAlt);
  }
  function richten(a) { sonne.target.position.set(a[1], 0, a[2]); sonne.position.copy(sonne.target.position).addScaledVector(Env.licht, 1600 * F); }

  /* ---------- Aufbau ---------- */
  function strecken() {
    linien = new THREE.Group(); const FARBE = { track: '#ff4a2e', ring: '#ffd23a', city: '#35d0ff', mtrack: '#ff4a2e', mring: '#ffd23a', mcity: '#35d0ff', mdrift: '#ff4fa8', pass: '#ff4fa8' }; for (const t of [...Tracks.list].sort((a, b) => b.path.n - a.path.n)) { const p = t.path, P = [], ix = [], B = 3.2 * F; for (let i = 0; i < p.n; i++) { for (const s of [-1, 1]) P.push(p.x[i] + p.tz[i] * B * s, p.y[i] + 1.2, p.z[i] - p.tx[i] * B * s); const j = (i + 1) % p.n; ix.push(i * 2, i * 2 + 1, j * 2, j * 2, i * 2 + 1, j * 2 + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: FARBE[t.id] || '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: .88, depthTest: false, depthWrite: false, toneMapped: false, fog: false })); o.frustumCulled = false; o.renderOrder = 8; linien.add(o); const e = document.createElement('span'); e.style.setProperty('--c', FARBE[t.id] || '#fff'); e.textContent = `${t.name}, ${(p.n * p.ds / 1000).toFixed(1).replace('.', ',')} km`; $('legende').append(e); } linien.visible = false; scene.add(linien);
  }
  let fuji; // aus großer Höhe sähe man seinen Fuß als helle Scheibe auf dem Meer
  function wolken() { fuji = scene.children.find(o => o.position.x === 2715); scene.traverse(o => { if (!o.isInstancedMesh || !o.material.emissive || o.count !== 238) return; const d = new THREE.Matrix4(), n = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, d); if (Math.hypot(d.elements[12], d.elements[14]) < 1750 * F) o.setMatrixAt(i, n); } o.instanceMatrix.needsUpdate = true; }); }
  const niemand = { x: 9999, y: 0, z: 9999, vx: 0, vz: 0, speed: 0, yaw: 0, S: { L: 4 } };
  function schritt(dt) {
    const L = Traffic.list, cars = L.map(o => o.c), n = Math.max(1, Math.ceil(dt * 120 - .01)), h = dt / n; for (let i = 0; i < n; i++) { Traffic.update(h, cars, niemand); for (const c of cars) { c.step(h); Phys.statics(c); Phys.dyn(c); } Phys.pairs(cars); } for (const c of cars) c.sync(dt);
    if (zeit === 'wechsel') Env.uhrzeit(uhr = (uhr + dt / 2.5) % 24); Wetter.update(dt, cam, ren.domElement.height); // Zeitraffer: ein Tag dauert hier eine Minute
    const blick = { x: K.x, y: ty, z: K.z }; Dyn.update(dt, K.x, K.z); Props.update(dt, MI && cam.position); Treffen.update(dt, cam.position, niemand, false, false); Scheunen.update(dt); NPC.update(dt, cars, niemand, blick, false, false); Japan.update(dt, cam, ren.domElement.height, K.x, K.z); v.set(K.x, ty, K.z); Env.update(dt, v, cam);
  }
  let letzte = 0, mess = [], pr = 1; function bild(t) {
    requestAnimationFrame(bild); if (document.hidden) { letzte = 0; return; } const ms = letzte ? t - letzte : 16; letzte = t; const dt = Math.min(.05, ms / 1000); kamera(dt); schritt(calm ? 0.0001 : dt); schatten(); sicht(); if (fuji) fuji.visible = cam.position.y < 330; ren.render(scene, cam); Wetter.merke(ren, cam, K.d < 500); schilderStellen();
    mess.push(ms); if (mess.length === 90) { const q = mess.sort((a, b) => a - b)[45]; mess = []; if (q > 27 && pr > .8) { pr = Math.max(.8, pr * .8); ren.setPixelRatio(pr); ren.setSize(W, H, false); } } // langsame Geräte: etwas gröber zeichnen
  }
  function groesse() { W = Math.max(1, feld.clientWidth); H = Math.max(1, feld.clientHeight); ren.setPixelRatio(pr); ren.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 54 : 42; for (const q of pins) q.bw = 0; stelle(); }

  async function start(alt) {
    const sag = (t, p) => { $('ladeText').textContent = t; $('ladeBalken').style.width = p + '%'; return new Promise(r => setTimeout(r, 15)); };
    try { ren = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return fehler(); }
    ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; pr = Math.min(devicePixelRatio || 1, handy ? 1.3 : 1.75); SG = handy ? 2048 : 4096;
    await sag('Schriften werden geholt', 4); await Promise.race([Promise.all([document.fonts.load('700 40px "Barlow Semi Condensed"'), document.fonts.load('40px "Dela Gothic One"', '全開'), document.fonts.load('700 40px "Noto Sans JP"', '全開')]).catch(() => { }), new Promise(r => setTimeout(r, 3000))]);
    const L = [
      ['Insel wird aufgeschüttet', () => World.makeTerrain()], ['Straßen werden geteert', () => { World.makeRoads(); World.hoefeEben(); }], ['Meer wird eingelassen', () => Env.init(scene, ren, SG)], ['Rasen wird ausgerollt', () => { World.terrainMesh(scene); World.roadMeshes(scene); Mat.init(); Signs.init(); Neon.init(); }], ['Strecken werden gebaut', () => { Props.begin(scene); Props.auge = cam.position; Tracks.build(); }], ['Häuser werden gebaut', () => City.build(scene, Props.tree)],
      ['Rampen werden aufgestellt', () => { Props.bridge(); Props.stunts(); Props.circuit(Tracks.get('track').start); Treffen.bauen(); Drift.bauen(); Scheunen.bauen(scene); }], ['Bäume werden gepflanzt', () => { Props.landmarks(); Props.roadside(); Props.alleen(); Props.forest(); Props.starPlaces(); }], ['Laternen werden angeschlossen', () => Props.finish(Tracks.list)], ['Autos und Leute kommen', () => { Cars.init(); Cars.parked(scene); Traffic.init(); NPC.init(scene); Treffen.init(scene, { S: {}, store() { }, ruhig: () => calm, rennen: () => false }); Scheunen.init(scene, { S: { fund: [], paint: {}, tune: {} }, ruhig: () => calm, faehrt: () => false, fund() { } }); Traffic.spawn(handy ? 9 : 18, scene, 9999, 9999); }],
      ['Schilder werden aufgehängt', () => { if (MI) { Env.shadow(SG); Env.water.scale.set(2, 1, 2); Env.water.matrixAutoUpdate = true; Env.water.updateMatrixWorld(true); cam.far = 14000; } sonne = scene.children.find(o => o.isDirectionalLight); sonne.shadow.autoUpdate = false; wolken(); strecken(); sammeln(); schilder(); bedienung(); Env.set('tag'); Wetter.init(scene); Wetter.setze('sonne', true); }]
    ];
    if (MI) { const M = Miami.laden({ scene, ren, cam }).slice(0, -1); M.push(...L.slice(-2)); L.length = 0; L.push(...M); }
    for (let i = 0; i < L.length; i++) { await sag(L[i][0], 8 + i / L.length * 90); L[i][1](); }
    $('ganz').textContent = MI ? 'Ganz Costa Brisa' : 'Ganze Insel'; if (MI) { $('ort').textContent = 'Costa Brisa'; view.setAttribute('aria-label', view.getAttribute('aria-label').replace('der Insel', 'von Costa Brisa')); } if (handy) $('hilfe').textContent = 'Ein Finger: verschieben. Zwei Finger: drehen und zoomen'; $('stand').textContent = 'Stand: Version ' + NEUES[0].n + (VORAB ? ' + ' + VORAB : ''); if (alt && alt.K && (alt.karte || 'insel') === KARTE.id) { Object.assign(K, alt.K); for (const k in an) an[k] = !!alt.an[k]; if (alt.uhr >= 0) uhr = alt.uhr; tageszeit(alt.zeit === 'wechsel' || Env.TIMES[alt.zeit] ? alt.zeit : 'tag'); if (alt.regen) wetter(true, true); } knopf(); ty = boden(K.x, K.z); groesse(); new ResizeObserver(groesse).observe(feld); schritt(.016); $('laden').hidden = true; requestAnimationFrame(bild);
  }
  function fehler() { $('ladeText').textContent = 'Die Karte konnte nicht geladen werden. Lade die Seite bitte neu.'; $('ladeBalken').parentNode.hidden = true; }
  window.Karte = { K, waehle, fliege, tageszeit, wetter, an, knopf, get orte() { return orte; }, get pins() { return pins; }, get ren() { return ren; }, get tour() { return tour; }, get flug() { return flug; }, scene, cam };
  // Kommt eine neue Fassung, bleibt der Blick an derselben Stelle
  const hot = window.claude && window.claude.hot, los = d => start(d).catch(e => { console.error(e); fehler(); }); if (hot && hot.snapshot) hot.snapshot(() => ({ karte: KARTE.id, K: { ...K }, an: { ...an }, zeit, uhr, regen })); if (hot && hot.ready) hot.ready(los); else los(hot && hot.data);
})();
