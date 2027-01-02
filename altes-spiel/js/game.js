'use strict';
/* Spielablauf: Laden, Menü, Rennen, freie Fahrt, Kamera und Steuerung */

(() => {
  const body = document.body, view = $('view'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, V3 = THREE.Vector3;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(58, 1, .5, 5000), photoCam = new THREE.PerspectiveCamera(20, 1.6, .5, 5000), focus = new V3();
  let ren, me = null, cars = [], solid = [], others = [], state = 'load', paused = false, dirty = true, last = 0, clock = 0, race = null, shake = 0, W = 1, H = 1;

  /* ---------- Spielstand (bleibt im Browser gespeichert) ---------- */
  const KEY = 'vollgas-insel-v1', MI = KARTE.miami, STERNE = MI ? 'starsM' : 'stars', VOR = MI ? 'm' : '', STR = MI ? 'trackM' : 'track', DRF = MI ? 'driftM' : 'driftI'; // jede Karte hat eigene Sterne und Rekordblitze
  const S = { stand: 4, car: 'skyline', tune: {}, paint: { skyline: '#0b5fc4', kitsune: '#eef0ee', tengu: '#15171b', blitz: '#d11f1a', donner: '#f05a0c', flitzer: '#ffbe00', brocken: '#4fae1c', oni: '#c2185b', hako: '#9aa5ae', kabuto: '#8fc4c0', flamingo: '#f59dbd', corsario: '#d11f1a' }, stripe: { skyline: false, kitsune: true, tengu: false, blitz: false, donner: true, flitzer: false, brocken: false, oni: false, hako: false, kabuto: false, flamingo: true, corsario: false }, neon: { skyline: '#10d8ff', kitsune: '#ff2f8e', tengu: '#10d8ff', blitz: '', donner: '', flitzer: '', brocken: '', oni: '#9a40ff', hako: '', kabuto: '', flamingo: '', corsario: '' }, rauch: {}, kleb: {}, plate: '', zeit: 'wechsel', uhr: 10, wetter: 'wechsel', track: 'track', trackM: 'mtrack', level: 1, laps: { track: 3, ring: 1, city: 3, mtrack: 3, mring: 1, mcity: 3, mdrift: 1 }, sound: true, music: true, lautT: 70, lautM: 70, grafik: 'auto', hilfe: 'an', geist: 'an', cam: 0, best: {}, lap: {}, stars: [], starsM: [], fund: [], radar: {}, jump: 0, drift: 0, driftM: 0, driftI: 0, burnout: 0, auftr: 0, herz: 0 };
  const rauchArt = () => Cars.RAUCH.find(q => q[1] === (S.rauch[S.car] || '')) || Cars.RAUCH[0];
  const meins = id => !Cars.SPECS[id].fund || S.fund.includes(id), MEINE = () => Cars.ORDER.filter(meins); // versteckte Autos gehören erst nach dem Fund dazu
  function take(o) { // gespeicherten Stand übernehmen, Unpassendes auslassen
    if (o) for (const k in S) { const a = S[k], b = o[k]; if (b == null || typeof a !== typeof b || Array.isArray(a) !== Array.isArray(b)) continue; S[k] = typeof a === 'object' && !Array.isArray(a) ? Object.assign(a, b) : b; }
    if (o && !(o.stand >= 2)) { S.car = 'skyline'; S.plate = ''; } // nach der Tuning-Erweiterung einmal das neue Auto zeigen
    if (o && !(o.stand >= 3) && S.plate === 'RickNacs') S.plate = ''; // das alte Standard-Kennzeichen wird einmal zum Autonamen
    if (o && !(o.stand >= 4)) { S.uhr = { abend: 17, nacht: 21 }[S.zeit] || 10; S.zeit = 'wechsel'; } S.stand = 4; // seit es den Tageslauf gibt, läuft er einmal von selbst an
    S.fund = [...new Set(S.fund)].filter(id => Cars.SPECS[id] && Cars.SPECS[id].fund); if (!Cars.ORDER.includes(S.car) || !meins(S.car)) S.car = 'skyline'; if (S.zeit !== 'wechsel' && !Env.TIMES[S.zeit]) S.zeit = 'wechsel'; if (!(S.uhr >= 0 && S.uhr < 24)) S.uhr = 10; if (!['sonne', 'regen', 'wechsel'].includes(S.wetter)) S.wetter = 'wechsel'; S.stars = S.stars.filter(i => i >= 0); S.starsM = S.starsM.filter(i => i >= 0); if (!['mtrack', 'mring', 'mcity', 'mdrift'].includes(S.trackM)) S.trackM = 'mtrack'; if (!['track', 'ring', 'city', 'pass'].includes(S.track)) S.track = 'track'; for (const k of ['lautT', 'lautM']) S[k] = S[k] >= 5 && S[k] <= 100 ? S[k] : 70;
  }
  try { take(JSON.parse(localStorage.getItem(KEY))); } catch (e) { /* ohne Speicher geht es auch */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };

  /* Angefangene Fahrt: wo du bist und wie das Rennen steht. So geht es nach dem Schließen genau dort weiter */
  const fkey = m => 'kazejima-fahrt' + (m ? '-miami' : ''), FKEY = fkey(MI), FALT = 'chronon-fahrt', rund = v => Math.round(v * 1000) / 1000, ort = c => ({ x: rund(c.x), z: rund(c.z), yaw: rund(c.yaw), vx: rund(c.vx), vz: rund(c.vz), nitro: rund(c.nitro) });
  function fahrtJetzt() {
    if (state === 'free') return { art: 'frei', ich: ort(me) }; if (state !== 'race' || !race || race.over) return null; const R = race;
    return { art: 'rennen', strecke: R.t.id, runden: R.laps, stufe: R.level, zeit: R.time, marke: R.schrift.marke, punkte: R.punkte.map(rund), autos: R.list.map(e => ({ ...ort(e.c), id: e.c.id, name: e.c.name, farbe: e.c.farbe, i: e.i, last: e.last, cnt: e.cnt, pr: e.pr, done: e.done, t0: e.t0, best: e.best, fin: e.fin, wait: e.wait, spread: e.spread, good: e.good, ai: e.a ? e.a.i : 0, bias: e.a ? e.a.bias : 0 })) };
  }
  try { const alt = localStorage.getItem(FALT); if (alt) { if (!localStorage.getItem(FKEY)) localStorage.setItem(FKEY, alt); localStorage.removeItem(FALT); } } catch (e) { } // Fahrt aus der Zeit vor dem neuen Namen
  let merkZeit = 0; function merken() { if (!me || state === 'load' || state === 'shop' || fading) return; const f = fahrtJetzt(); try { if (f) { localStorage.setItem(FKEY, JSON.stringify(f)); if (f.art === 'rennen') Geist.merken(race.schrift); } else localStorage.removeItem(FKEY); } catch (e) { } }
  function fahrtLesen(o) {
    const zahl = (q, ...k) => k.every(n => Number.isFinite(q[n])), da = q => q && zahl(q, 'x', 'z', 'yaw', 'vx', 'vz', 'nitro') && Math.max(Math.abs(q.x), Math.abs(q.z)) < World.HALF + 200 || zahl(q, 'x', 'z') && Math.abs(q.z - MEER.tor[1]) < 200 && q.x * MEER.raus > 0 && q.x * MEER.raus < MEER.tor[0] * MEER.raus;
    try { if (!o) o = JSON.parse(localStorage.getItem(FKEY)); } catch (e) { return null; } if (!o) return null; if (o.art === 'frei') return da(o.ich) ? o : null;
    if (o.art !== 'rennen' || !Tracks.list.some(t => t.id === o.strecke) || !zahl(o, 'runden', 'stufe', 'zeit') || !(o.stufe in [0, 1, 2]) || !Array.isArray(o.autos) || o.autos.length !== (Tracks.get(o.strecke).drift ? 1 : 6)) return null; const n = Tracks.get(o.strecke).path.n;
    return o.autos.every((a, k) => da(a) && zahl(a, 'i', 'last', 'cnt', 'pr', 'done', 't0', 'best', 'fin', 'wait', 'spread', 'good', 'ai', 'bias') && [a.i, a.last, a.good, a.ai].every(i => Number.isInteger(i) && i >= 0 && i < n) && Cars.ORDER.includes(a.id) && (k === o.autos.length - 1 || typeof a.name === 'string' && a.name.includes('-') && typeof a.farbe === 'string')) ? o : null;
  }
  const hin = (c, q) => { c.place(q.x, q.z, q.yaw); c.vx = q.vx; c.vz = q.vz; c.nitro = clamp(q.nitro, 0, 1); };
  function weiter(o) {
    if (o.art === 'frei') { me.place(o.ich.x, o.ich.z, o.ich.yaw); startFree(o); hin(me, o.ich); } else { S[STR] = o.strecke; startRace(o); }
    cut(); C.yaw = me.yaw; C.near = 1; advance(.016); if (o.bruecke && !document.hidden) { view.focus({ preventScroll: true }); Hud.msg(MI ? 'Willkommen in Costa Brisa' : 'Willkommen auf Kazejima', 'Die Brücke führt dich bis an Land', { t: 3600, ja: MI ? '' : '風島' }); return; } setPause(true); $('pauseTitle').textContent = 'Willkommen zurück';
  }

  /* ---------- Grafikstufen: passt sich von selbst an den Rechner an ---------- */
  const LEVELS = [{ pr: .7, sh: 0, gr: false }, { pr: 1.2, sh: 0, gr: false }, { pr: 1, sh: 1024, gr: true }, { pr: 1.5, sh: 2048, gr: true }, { pr: 2, sh: 2048, gr: true }];
  const Q = { l: -1, max: 4, t: [], wait: 3 }, handy = matchMedia('(pointer: coarse)').matches && !matchMedia('(hover: hover)').matches;
  function quality(l) { l = clamp(l, 0, 4); if (l === Q.l) return; const a = LEVELS[Q.l] || {}, b = LEVELS[l]; Q.l = l; ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, b.pr)); ren.setSize(W, H, false); if (a.sh !== b.sh) Env.shadow(b.sh); Cars.shade(b.sh ? .36 : .68); Fx.grassOn(b.gr); Q.t.length = 0; Q.wait = 2; dirty = true; }
  function applyGrafik() { Q.max = 4; Q.fix = false; Q.t0 = 0; quality(S.grafik === 'niedrig' ? 0 : S.grafik === 'hoch' ? 4 : handy ? 1 : 3); }
  function watch(ms) {
    if (S.grafik !== 'auto' || Q.fix || document.hidden || ms > 250) { Q.t.length = 0; return; } if (Q.wait > 0) { Q.wait -= ms / 1000; return; }
    Q.t.push(ms); if (Q.t.length < 120) return; const m = Q.t.sort((a, b) => a - b)[60]; Q.t.length = 0;
    if (m <= 23) { Q.t0 = 0; if (m < 17.4 && Q.l < Math.min(3, Q.max)) quality(Q.l + 1); return; }
    if (!Q.t0) { Q.t0 = m; Q.l0 = Q.l; }
    if (Q.l < Q.l0 && Q.l <= 1 && m > Q.t0 * .88) { Q.fix = true; quality(Q.l0); } // Sparen hilft nicht (etwa Stromsparmodus mit 30 Bildern): schöne Stufe behalten
    else if (Q.l > 0) { Q.max = Q.l - 1; quality(Q.l - 1); }
  }

  /* ---------- Steuerung: Tastatur, Touch, Gamepad ---------- */
  const KEYS = { ArrowUp: 'thr', KeyW: 'thr', ArrowDown: 'brk', KeyS: 'brk', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hb', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro', KeyH: 'horn', KeyV: 'back' };
  const down = new Set(), fingers = new Map(), pb = [], inp = { thr: 0, brk: 0, st: 0, ana: false, hb: false, nitro: false, back: false, horn: false };
  const driving = () => (state === 'race' || state === 'free') && !paused;
  function readInput() {
    let l = 0, r = 0; inp.thr = inp.brk = 0; inp.hb = inp.nitro = inp.back = inp.horn = inp.ana = false;
    const use = k => { if (k === 'left') l = 1; else if (k === 'right') r = 1; else if (k === 'thr' || k === 'brk') inp[k] = 1; else if (k) inp[k] = true; };
    for (const c of down) use(KEYS[c]); for (const f of fingers.values()) use(f.k); inp.st = l - r;
    let g = null; try { for (const q of navigator.getGamepads ? navigator.getGamepads() : []) if (q && q.connected && q.mapping === 'standard') { g = q; break; } } catch (e) { }
    if (!g) return; const v = i => g.buttons[i] ? g.buttons[i].value : 0, tap = i => { const p = v(i) > .5, w = pb[i]; pb[i] = p; return p && !w; };
    if (Bericht.offen) { if (tap(1)) Bericht.zu(); return; } if (Neues.offen) { const a = tap(0), b = tap(9); if (a || b) Neues.zu(); return; }
    const x = g.axes[0] || 0; if (Math.abs(x) > .1) { inp.st = -Math.sign(x) * Math.pow((Math.abs(x) - .1) / .9, 1.4); inp.ana = true; } if (v(14) > .5) inp.st = 1; if (v(15) > .5) inp.st = -1;
    if (v(7) > .04) inp.thr = v(7); if (v(6) > .04) inp.brk = v(6); if (v(1) > .5 || v(5) > .5 || v(2) > .5) inp.hb = true; if (v(0) > .5) inp.nitro = true; if (v(4) > .5) inp.back = true; if (v(11) > .5) inp.horn = true;
    if (tap(0) && kreis) hot.KeyE(); if (tap(9) && (state === 'race' || state === 'free')) setPause(!paused); if (tap(12)) hot.KeyK(); if (tap(3)) hot.KeyC(); if (tap(8)) hot.KeyR();
  }
  const hot = {
    KeyC() { if (!driving()) return; S.cam = (S.cam + 1) % 4; store(); if (S.cam === 2 || S.cam === 3) cut(); else glide(.6); Hud.points('Kamera: ' + ['nah', 'fern', 'Motorhaube', 'von oben'][S.cam], '', 1200); },
    KeyR() { if (driving() && !(race && race.time < 0)) resetMe(); },
    KeyT() { if (state !== 'load') setZeit({ tag: 'abend', abend: 'nacht', nacht: 'wechsel', wechsel: 'tag' }[S.zeit]); },
    KeyY() { if (state === 'load') return; const v = { sonne: 'regen', regen: 'wechsel', wechsel: 'sonne' }[S.wetter]; setWetter(v); if (driving()) Hud.points({ sonne: 'Trocken', regen: 'Regen', wechsel: 'Wechselnd' }[v], '', 1300); },
    KeyE() { if (state !== 'free' || paused || fading || !kreis) return; const f = kreis.f; kreis = null; zeigKreis(); f(); }, KeyX() { if (state === 'free' && !paused) Auftrag.abbruch(); }, KeyG() { if (state === 'free' && !paused) toShop('free'); }, KeyB() { if (fading || state !== 'race' && state !== 'free') return; const p = paused; if (!p) setPause(true); Foto.start(p); },
    KeyK() { if (fading || state !== 'free' || Navi.offen) return; const p = paused; if (!p) setPause(true); Navi.auf(p); },
    KeyM() { setMusic(!S.music); }, KeyF() { full(); },
    KeyP() { if (state === 'race' || state === 'free') setPause(!paused); }, Escape() { if (state === 'setup') toMenu(true); else if (state === 'shop') shopEnd(); else hot.KeyP(); }
  };
  addEventListener('keydown', e => {
    if (Navi.offen) { Navi.taste(e); return; }
    if (e.target.tagName === 'INPUT') { if (e.code === 'Enter' || e.code === 'Escape') e.target.blur(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (state === 'shop' && !fading && werkTaste(e)) return;
    const k = KEYS[e.code]; if (k && driving()) { down.add(e.code); if (body.classList.contains('touch')) { body.classList.remove('touch'); Hud.resize(); } e.preventDefault(); if (document.activeElement && document.activeElement !== body && document.activeElement !== view) document.activeElement.blur(); return; }
    if (e.repeat) return; if (hot[e.code]) { hot[e.code](); e.preventDefault(); return; }
    if ((state === 'menu' || state === 'shop') && !e.target.closest('.seg,.farben')) { if (e.code === 'ArrowLeft') pick(-1); if (e.code === 'ArrowRight') pick(1); }
  });
  addEventListener('keyup', e => down.delete(e.code));
  /* Werkstatt: mit W und Leertaste (oder W und S) lässt sich ein Burnout testen. Wer mit Tab durch die Knöpfe geht, drückt sie weiter mit der Leertaste */
  let werkMaus = true, werkHalt = false; addEventListener('pointerdown', () => { werkMaus = true; }, true);
  function werkTaste(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return false; if (e.code === 'Tab' || e.code.startsWith('Arrow')) { werkMaus = false; return false; }
    if (!['KeyW', 'KeyS', 'Space'].includes(e.code)) return false; const b = document.activeElement; if (e.code === 'Space' && !werkMaus && !down.has('KeyW') && b && b.tagName === 'BUTTON') return false;
    if (b && b !== body) b.blur(); down.add(e.code); e.preventDefault(); return true;
  }
  { const b = $('shopBurn'), aus = () => { werkHalt = false; b.classList.remove('an'); }; b.addEventListener('pointerdown', e => { if (e.button) return; werkHalt = true; b.classList.add('an'); }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, aus); b.addEventListener('contextmenu', e => e.preventDefault()); b.addEventListener('click', e => { if (!e.detail) rauchT = 2.2; }); }
  function werkBurnout(dt) { // das Auto bleibt dabei auf der Stelle stehen
    const an = !fading && (werkHalt || inp.thr > .5 && (inp.hb || inp.brk > .5)); rauchT = Math.max(0, rauchT - dt); const z = an ? 1 : rauchT > 0 ? .8 : 0; if (!z && !me.bo) return false;
    me.bo = z ? Math.min(z, me.bo + dt * 3.2) : Math.max(0, me.bo - dt * 2.2); me.in.thr = z ? 1 : 0; me.rpm = damp(me.rpm, z ? .9 + Math.random() * .12 : .2, 9, dt); me.bvh += (Math.random() - .5) * .3 * me.bo; Fx.car(me, dt, true); return me.bo > 0;
  }
  const letGo = () => { down.clear(); fingers.clear(); document.querySelectorAll('#touch .an').forEach(b => b.classList.remove('an')); };
  addEventListener('blur', () => { letGo(); if (driving() && !Spiel.test) setPause(true); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); if (driving() && !Spiel.test) setPause(true); merken(); } }); addEventListener('pagehide', merken); addEventListener('beforeunload', merken);
  // Touch: Finger dürfen von einer Taste zur nächsten rutschen
  const touch = $('touch'), under = e => { const b = document.elementFromPoint(e.clientX, e.clientY); return b && b.closest('#touch button'); };
  function finger(e, b) { const f = fingers.get(e.pointerId); if (f && f.b === b) return; if (f) f.b.classList.remove('an'); if (b) { fingers.set(e.pointerId, { b, k: b.dataset.k }); b.classList.add('an'); } else fingers.delete(e.pointerId); }
  touch.addEventListener('pointerdown', e => { const b = under(e); if (b) { e.preventDefault(); finger(e, b); } });
  addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) finger(e, under(e) || null); }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (fingers.has(e.pointerId)) finger(e, null); });
  addEventListener('pointerdown', e => { Snd.init(); if (e.pointerType === 'touch' && !body.classList.contains('touch')) { body.classList.add('touch'); Hud.resize(); } }, true); addEventListener('keydown', () => Snd.init(), true); if (handy) body.classList.add('touch');
  addEventListener('contextmenu', e => { if (e.target === view || e.target.closest('#touch')) e.preventDefault(); });
  // Auto im Menü mit der Maus drehen
  let grab = null; view.addEventListener('pointerdown', e => { view.focus({ preventScroll: true }); if (state === 'menu' || state === 'shop') grab = [e.clientX, C.orb]; }); addEventListener('pointermove', e => { if (grab) C.orb = grab[1] - (e.clientX - grab[0]) * .009; }); addEventListener('pointerup', () => grab = null);

  /* ---------- Kamera ---------- */
  // Die Kamera wird rund um das Auto beschrieben: Winkel a, Abstand d, Höhe h, Blickpunkt voraus la und hoch ly
  const mk = () => ({ a: 0, d: 6, h: 2, la: 0, ly: 1, f: 58, ox: 0, oy: 0 }), C = { yaw: 0, orb: 0, d: 6, y: 0, p: 0, f: 58, near: 1, lift: 0, fl: 0, r: mk(), w: mk(), r0: mk(), t: 1, dur: 1, pos: new V3(), look: new V3(), sp: new V3(), sl: new V3(), top: 1 };
  const glide = s => { Object.assign(C.r0, C.r); C.t = 0; C.dur = s; }, cut = () => { C.t = 1; if (me) { C.yaw = me.yaw; C.y = me.yv; C.p = me.pitch; } C.sp.set(0, -999, 0); };
  function blocked(x, y, z) { for (const o of Col.grid.at(x, z)) { if (o.t !== 1 || o.top < y || Math.min(o.hx, o.hz) < 2.6) continue; const dx = x - o.x, dz = z - o.z; if (Math.abs(dx * o.c - dz * o.s) < o.hx + .4 && Math.abs(dx * o.s + dz * o.c) < o.hz + .4) return true; } return false; }
  function room() { // freie Fläche neben den Bedienfeldern: dort soll das Auto stehen
    let x0 = 0, x1 = W, y0 = 0, y1 = H; const R = id => $(id).getBoundingClientRect(), wide = W > 760 || W > H;
    if (state === 'menu') { const m = document.querySelector('.mast').getBoundingClientRect(), g = document.querySelector('.garage').getBoundingClientRect(); y1 = g.top; if (wide) x0 = m.right; else y0 = m.bottom; }
    else if (state === 'shop') { const p = document.querySelector('#shop .panel').getBoundingClientRect(); if (W > H) x0 = p.right; else y1 = p.top; }
    else if (state === 'setup' || state === 'result') { const p = document.querySelector(`#${state} .panel`).getBoundingClientRect(); if (state === 'setup' ? wide : W >= 1100) x0 = p.right; else if (state === 'result' && p.top > 150) y1 = p.top; }
    return { ox: ((x0 + x1) / 2) / W - .5, oy: ((y0 + y1) / 2) / H - .5, w: x1 - x0, h: Math.max(80, y1 - y0) };
  }
  /* Umsehen: rechte Maustaste halten und ziehen; nach dem Loslassen schwenkt die Kamera zurück */
  const blick = { an: false, x: 0, y: 0, a: 0, p: 0, za: 0, zp: 0 }, blickEnde = () => { blick.an = false; };
  view.addEventListener('pointerdown', e => { if (e.button !== 2 || !driving()) return; Object.assign(blick, { an: true, x: e.clientX, y: e.clientY, za: blick.a, zp: blick.p }); try { view.setPointerCapture(e.pointerId); } catch (q) { } });
  addEventListener('pointermove', e => { if (!blick.an) return; if (!(e.buttons & 2)) return blickEnde(); blick.za -= (e.clientX - blick.x) * .007; blick.zp = clamp(blick.zp + (e.clientY - blick.y) * .005, -.3, 1.15); blick.x = e.clientX; blick.y = e.clientY; });
  addEventListener('mouseup', e => { if (e.button === 2) blickEnde(); }); addEventListener('pointerup', e => { if (e.button === 2) blickEnde(); }); addEventListener('blur', blickEnde);
  function umsehen(dt) { const b = blick; if (!driving()) { b.an = false; b.a = b.p = b.za = b.zp = 0; return; } if (b.an) { b.a = damp(b.a, b.za, 22, dt); b.p = damp(b.p, b.zp, 22, dt); } else { b.a = angDiff(b.a, 0); b.a = damp(b.a, 0, 4.5, dt); b.p = damp(b.p, 0, 4.5, dt); } }
  function schwenk(w) { const b = blick, k = Math.min(1, (Math.abs(b.a) + Math.abs(b.p)) * 1.6); if (k < .001) return; const v = w.h - w.ly, d = Math.hypot(w.d, v), e = clamp(Math.atan2(v, w.d) + b.p, -.08, 1.5); w.a += b.a; w.d = Math.cos(e) * d; w.h = w.ly + Math.sin(e) * d; w.la *= 1 - k; }
  let free = { ox: 0, oy: 0, w: 1, h: 1 };
  function orbit(w, a, h, size) { w.a = a; w.h = h; w.la = 0; w.ly = .62; w.f = 38; w.ox = free.ox; w.oy = free.oy; const target = Math.min(free.w * .66, free.h * 1.75) * size; w.d = clamp(4.7 * H / (2 * Math.tan(w.f * Math.PI / 360) * Math.max(60, target)), 6.5, 22); }
  function chase(w, c, dt) {
    const m = S.cam, sp = c.speed, b = c.vf > 4 ? clamp(c.beta, -.9, .9) * .62 : 0; C.yaw += angDiff(c.yaw + b + (c.dr < .3 ? clamp(c.w * .13, -.2, .2) : 0), C.yaw) * (1 - Math.exp(-(m === 3 ? 2 : 7.5) * dt)); C.yaw = angDiff(C.yaw, 0);
    C.d = damp(C.d, 1 + sp * .003 + (c.nOn ? .14 : 0) - (c.in.brk > .5 && c.vf > 8 ? .07 : 0), 3.5, dt); C.p = damp(C.p, c.gr ? c.pitch : c.pitch * .3, 5, dt); C.f = damp(C.f, sp * .19 + (c.nOn ? 7 : 0), 4, dt);
    w.a = C.yaw + (inp.back ? Math.PI : 0); w.ox = w.oy = 0; const big = c.S.lift ? .35 : 0;
    if (m === 3) { w.d = 15 + sp * .1; w.h = 34 + sp * .2; w.la = 7 + sp * .12; w.ly = 0; w.f = 48; schwenk(w); return; }
    const d = (m === 1 ? 8.8 : 6) + (c.S.L - 4.4) * .7; w.d = d * C.d; w.h = (m === 1 ? 3.3 : 2.05) + big - Math.sin(C.p) * d * .72; w.la = 3.2; w.ly = 1.02 + big + Math.sin(C.p) * 2.2; w.f = 58 + C.f; schwenk(w);
    keepOut(w, c, dt);
  }
  /* nicht durch Hauswände schauen: Kamera rückt heran und steigt */
  function keepOut(w, c, dt) {
    let n = 1; const s = Math.sin(w.a), k = Math.cos(w.a), lo = Math.min(1, 3.6 / w.d); for (let q = .3; q <= 1.01; q += .1) if (blocked(c.x - s * w.d * q, c.yv + 1.4, c.z - k * w.d * q)) { n = Math.max(lo, q - .15); break; } C.near = damp(C.near, n, n < C.near ? 16 : 3, dt); w.d *= C.near; w.h += (1 - C.near) * 2.6;
  }
  function camera(dt) {
    umsehen(dt);
    const w = C.w, c = me; let f; C.top = 1;
    if (state === 'setup') { // Flug über die gewählte Strecke
      const p = Tracks.get(S[STR]).path; C.fl = (C.fl + dt * 46 / p.ds) % p.n; const at = (o, i, dy) => { const a = Math.floor(i) % p.n, b = (a + 1) % p.n, u = i % 1; return o.set(lerp(p.x[a], p.x[b], u), lerp(p.y[a], p.y[b], u) + dy, lerp(p.z[a], p.z[b], u)); };
      at(C.pos, C.fl, 15); at(C.look, C.fl + 17, 0); if (C.sp.y < -900) { C.sp.copy(C.pos); C.sl.copy(C.look); } const k = 1 - Math.exp(-3 * dt); C.sp.lerp(C.pos, k); C.sl.lerp(C.look, k); C.pos.copy(C.sp); C.look.copy(C.sl); f = 60; w.ox = free.ox; w.oy = 0; C.r.ox = w.ox; C.r.oy = 0;
    } else if (driving() && S.cam === 2 && !(race && (race.time < -1.6 || race.over))) { // Blick über die Motorhaube
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), b = inp.back ? -1 : 1, H0 = Cars.hood[c.id], top = b > 0 ? H0.y : H0.up, u = b > 0 ? H0.z : -H0.back, sp = Math.sin(c.pitch), y = c.yv + top + c.bh; C.f = damp(C.f, c.speed * .16 + (c.nOn ? 6 : 0), 4, dt); C.pos.set(c.x + s * u, y + sp * u, c.z + k * u); { const g = c.yaw + blick.a; C.look.set(C.pos.x + Math.sin(g) * 20 * b, y - 1.3 + sp * 20 * b * Math.cos(blick.a) - Math.sin(blick.p) * 20, C.pos.z + Math.cos(g) * 20 * b); } f = 62 + C.f; C.r.ox = C.r.oy = 0; C.yaw = c.yaw; C.y = c.yv; Object.assign(C.r, { a: c.yaw, d: 2, h: top, la: 6, ly: 1, f });
    } else {
      if (state === 'menu') { if (!grab && !calm) { C.sw += dt; C.orb += Math.cos(C.sw * .17) * .12 * dt; } orbit(w, C.orb, 1.5, 1); } // schwenkt langsam hin und her
      else if (state === 'shop') { if (!grab && !calm) { C.sw += dt; C.orb += Math.cos(C.sw * .2) * .1 * dt; } orbit(w, C.orb, 1.45, 1); }
      else if (state === 'result') { C.orb += dt * .16; orbit(w, C.orb, 2.2, .95); keepOut(w, c, dt); }
      else if (race && race.time < -1.6) { const k = smooth(-4.4, -1.6, race.time); w.a = c.yaw + lerp(2.5, Math.PI * 2, k); w.d = lerp(7.5, 6, k); w.h = lerp(1.1, 2.05, k); w.la = lerp(0, 3.2, k); w.ly = lerp(.7, 1.02, k); w.f = lerp(44, 58, k); w.ox = w.oy = 0; C.yaw = c.yaw; }
      else if (race && race.over) { C.orb = angDiff(C.yaw, 0) + (race.time - race.over) * .5; orbit(w, C.orb, 2, .7); w.ox = w.oy = 0; keepOut(w, c, dt); }
      else chase(w, c, dt);
      const r = C.r; if (C.t < 1) { C.t = Math.min(1, C.t + dt / C.dur); const k = smooth(0, 1, C.t), q = C.r0; for (const n in r) r[n] = n === 'a' ? q.a + angDiff(w.a, q.a) * k : lerp(q[n], w[n], k); } else Object.assign(r, w);
      C.y = Math.abs(c.yv - C.y) > 12 ? c.yv : damp(C.y, c.yv, c.gr ? 14 : 8, dt); const s = Math.sin(r.a), k = Math.cos(r.a); C.pos.set(c.x - s * r.d, C.y + r.h, c.z - k * r.d); C.look.set(c.x + s * r.la, C.y + r.ly, c.z + k * r.la);
      const bo = World.ground(C.pos.x, C.pos.z), g = Math.max(bo.st && !bo.ramp && me.y < bo.y - 1.5 ? bo.by : bo.y, 0) + .7, need = Math.max(0, g - C.pos.y); C.lift = need > C.lift ? need : damp(C.lift, need, 4, dt); C.pos.y += C.lift; f = r.f;
    }
    if (W < H * 1.25) f = clamp(2 * Math.atan(Math.tan(f * Math.PI / 360) * (state === 'menu' || state === 'shop' ? 1 : 1.25 * H / W)) * 180 / Math.PI, f, 88); // Hochformat: mehr Blickfeld
    cam.position.copy(C.pos); if (!calm && driving()) { shake = Math.max(0, shake - dt * 2.4); const q = shake * shake * .32 + (me.gr && me.off > .5 ? clamp(me.speed / 60, 0, 1) * .025 : 0) + (me.nOn ? .012 : 0); if (q) { cam.position.x += (Math.random() - .5) * q; cam.position.y += (Math.random() - .5) * q; cam.position.z += (Math.random() - .5) * q; } }
    cam.lookAt(C.look); C.neig = damp(C.neig || 0, (state === 'free' || state === 'race') && !paused && !calm && me.gr ? clamp(me.ay * .0011, -.055, .055) * smooth(12, 35, me.speed) : 0, 5, dt); if (Math.abs(C.neig) > .0005) cam.rotateZ(C.neig); cam.fov = f; cam.aspect = W / H; const x = C.r.ox, y = C.r.oy; if (Math.abs(x) + Math.abs(y) > .002) cam.setViewOffset(W, H, -x * W, -y * H, W, H); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix();
  }

  /* ---------- eigenes Auto ---------- */
  const schild = () => S.plate || Cars.SPECS[S.car].name; // Kennzeichen: eigener Text, sonst der Name vom Auto
  const streif = (id, c) => Cars.SPECS[id].streif || stripeFor(c);
  const stripeFor = c => { const q = new THREE.Color(c); return q.r * .3 + q.g * .6 + q.b * .1 > .3 ? '#15171b' : '#f4f2ec'; };
  function newMe() {
    const o = me && [me.x, me.z, me.yaw]; if (me) me.dispose(); const p = S.paint[S.car]; me = new Car(S.car, p, { tune: S.tune[S.car], plate: schild(), stripe: S.stripe[S.car] ? streif(S.car, p) : null, neon: S.neon[S.car], kleb: S.kleb[S.car], name: 'Du', player: true }); me.farbe = p; me.rauch = rauchArt()[3]; me.ghost = 0; if (o) me.place(...o); scene.add(me.model.root);
    me.on = {
      hit(c, v, x, y, z) { Snd.play.crash(v); if (v > 4) Fx.spark(x, y, z, Math.min(34, 4 + v * 1.1 | 0)); shake = Math.min(1.1, Math.max(shake, v / 22)); if (v > 6) dropDrift(); Auftrag.stoss(v); },
      prop() { Snd.play.prop(); shake = Math.max(shake, .18); },
      land(c, v, air) { if (air > .12) Snd.play.land(v); if (v > 8) shake = Math.max(shake, Math.min(.8, v / 26)); if (air > .3) Auftrag.stoss(v); if (air > .4) for (let i = 0; i < 14; i++) c.off > .5 ? Fx.dust(c.x + (Math.random() - .5) * 2, c.y, c.z + (Math.random() - .5) * 3, c.vx, c.vz, false) : Fx.smoke(c.x + (Math.random() - .5) * 2, c.y, c.z + (Math.random() - .5) * 3, c.vx, c.vz, .3, c.rauch); if (air > .85 && c.jump0) jumped(Math.hypot(c.x - c.jump0[0], c.z - c.jump0[1])); }
    };
  }
  const spotAt = { x: 0, z: 0, yaw: 0 };
  function toSpot() { me.place(spotAt.x, spotAt.z, spotAt.yaw); }
  function menuCam() { C.orb = spotAt.yaw + 2.55; C.sw = 0; }
  function refresh() { cars = [me]; if (race) for (const e of race.list) { if (e.c !== me) cars.push(e.c); } else for (const o of Traffic.list) cars.push(o.c); others = cars.filter(c => c !== me); }
  function clearAll() { kreis = null; zeigKreis(); Auftrag.stop(); Navi.ruhe(); Traffic.clear(); if (race) { for (const e of race.list) if (e.c !== me) e.c.dispose(); if (race.geist) race.geist.weg(); race = null; } for (const t of Tracks.list) t.group.visible = false; Col.group = ''; Dyn.resetAll(); Fx.clear(); Hud.hush(); lamp(0); $('falsch').classList.remove('an'); dropDrift(); me.ghost = 0; me.model.root.visible = true; refresh(); }
  function resetMe() {
    if (race) { const p = race.t.path, i = race.me.good; me.place(p.x[i], p.z[i], Math.atan2(p.tx[i], p.tz[i]), p.y[i] + .25); race.me.i = i; race.me.lost = 0; } else { const q = World.nearestRoad(me.x, me.z, me.yaw); me.place(q.x - Math.cos(q.yaw) * 2.6, q.z + Math.sin(q.yaw) * 2.6, q.yaw, q.y + .25); }
    me.ghost = 2; me.sunk = false; dropDrift(); cut();
  }

  /* ---------- Zustände ---------- */
  function setState(s) { state = s; body.dataset.state = s; if (s === 'race' || s === 'free') { Hud.resize(); view.focus({ preventScroll: true }); } dirty = true; free = room(); }
  let fading = false; function fade(fn) { if (fading) return; fading = true; const b = $('blende'); b.style.opacity = 1; setTimeout(() => { try { fn(); } finally { b.style.opacity = 0; fading = false; dirty = true; } }, calm ? 20 : 300); }
  function toMenu(quick) { fade(() => { setPause(false); clearAll(); newMe(); toSpot(); refresh(); menuCam(); setState('menu'); showCar(); cut(); }); }
  /* ---------- Werkstatt: Auto wechseln, Leistung und Optik ---------- */
  let shopVon = 'menu', woher = null, reiter = 'auto';
  function toShop(von) { fade(() => { shopVon = von; woher = von === 'free' && Math.hypot(me.x - City.WERK.x, me.z - City.WERK.z) > 8 ? [me.x, me.z, me.yaw, me.y + .1] : null; setPause(false); clearAll(); newMe(); const q = City.WERK; rauchT = 0; me.place(q.x, q.z, q.yaw); refresh(); C.orb = -.75 - Math.PI / 2; C.sw = 0; C.near = 1; C.lift = 0; setState('shop'); showShop(); showCar(); free = room(); cut(); if (document.fonts) document.fonts.ready.then(() => { if (state === 'shop' && S.kleb[S.car]) me.model.kleb(S.kleb[S.car]); }); }); }
  function shopEnd() {
    if (shopVon === 'menu') return toMenu(); fade(() => { setState('free'); newMe(); if (woher) { me.place(...woher); me.ghost = 1.5; } me.nitro = 1; C.yaw = me.yaw; C.near = 1; cut(); Traffic.spawn(Q.l < 2 ? 9 : MI ? 20 : 16, scene, me.x, me.z); refresh(); showStars(); Auftrag.start(); Hud.msg('Gute Fahrt', Cars.SPECS[S.car].name, { t: 1900, ja: '出発' }); });
  }
  const teile = () => S.tune[S.car] = Cars.teil(S.tune[S.car]);
  function umbau(k, v, laut) { teile()[k] = v; store(); newMe(); refresh(); if (laut) { me.bvh = -1.1; Snd.play.prop(); } showShop(); showCar(); }
  const knopf = (t, fn, o = {}) => { const b = document.createElement('button'); b.textContent = t; for (const k in o) b.setAttribute(k, o[k]); b.addEventListener('click', fn); return b; };
  function waehler(name, wert, fn) { const d = document.createElement('div'), s = document.createElement('span'), w = document.createElement('div'), b = document.createElement('b'); d.className = 'zeile'; s.textContent = name; w.className = 'waehl'; b.textContent = wert; w.append(knopf('‹', () => fn(-1), { 'aria-label': name + ': zurück' }), b, knopf('›', () => fn(1), { 'aria-label': name + ': weiter' })); d.append(s, w); return d; }
  /* Aufkleber: Muster, Nummer, Schriftzug. Jedes Auto hat seine eigenen */
  let klebT = 0; const klebt = () => S.kleb[S.car] = Kleber.teil(S.kleb[S.car]);
  function klebSeite(el) {
    const K = klebt(), F = Kleber.FARBEN, neu = (o, spaet) => { Object.assign(K, o); store(); clearTimeout(klebT); const c = me.model; if (spaet) klebT = setTimeout(() => { if (me.model === c) c.kleb(K); }, 120); else c.kleb(K); }, ganz = o => { neu(o); showShop(); }, rund = (v, d, n) => (v + d + n) % n;
    const farbe = (name, k) => { const z = waehler(name, F[K[k]][0], d => ganz({ [k]: rund(K[k], d, F.length) })), i = document.createElement('i'); i.style.setProperty('--c', F[K[k]][1]); z.querySelector('b').prepend(i); el.append(z); };
    const feld = (name, k, n, tipp, sauber, o) => { const z = document.createElement('label'), s = document.createElement('span'), i = document.createElement('input'); z.className = 'zeile'; s.textContent = name; i.className = 'tippfeld'; i.value = K[k]; i.maxLength = n; i.placeholder = tipp; i.autocomplete = 'off'; i.spellcheck = false; if (o) i.inputMode = o; let mitte = false; const los = () => { if (mitte) return; const v = sauber(i.value); if (v !== i.value) i.value = v; neu({ [k]: v }, true); }; i.addEventListener('compositionstart', () => mitte = true); i.addEventListener('compositionend', () => { mitte = false; los(); }); i.addEventListener('input', los); z.append(s, i); el.append(z); };
    el.append(waehler('Muster', Kleber.MUSTER[K.m], d => ganz({ m: rund(K.m, d, Kleber.MUSTER.length) }))); if (K.m === Kleber.SELBST) { const q = S.paint[S.car]; Kleber.malfeld.lack = q; el.append(Kleber.malfeld(K, Cars.geometry(S.car, S.tune[S.car]).kF, b => neu({ bild: b }))); } else if (K.m) farbe('Farbe vom Muster', 'mf');
    feld('Nummer', 'nr', 3, 'keine', Kleber.ziffern, 'numeric'); feld('Schriftzug', 't', 16, 'Dein Text', v => Kleber.text(v, 16)); farbe('Farbe der Schrift', 'tf'); el.append(waehler('Schriftart', Kleber.SCHRIFT[K.s], d => ganz({ s: rund(K.s, d, Kleber.SCHRIFT.length) })));
    const z = document.createElement('div'); z.className = 'knopf'; z.append(knopf('Alle Aufkleber abziehen', () => ganz({ m: 0, nr: '', t: '' }), { class: 'chip' })); el.append(z);
  }
  function showShop() {
    const el = $('shopInhalt'), T = teile(), fokus = document.activeElement && el.contains(document.activeElement) ? [...el.querySelectorAll('button')].indexOf(document.activeElement) : -1, y = el.scrollTop; for (const b of $('reiter').children) b.setAttribute('aria-checked', b.dataset.v === reiter); el.textContent = '';
    if (reiter === 'auto') { const g = document.createElement('div'); g.className = 'autos'; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', 'Auto'); for (const id of MEINE()) { const s = Cars.SPECS[id], b = knopf('', () => { S.car = id; store(); newMe(); me.y = me.yv = me.y + .4; me.bvh = -1.4; refresh(); showShop(); showCar(); }, { role: 'radio', 'aria-checked': id === S.car }), i = document.createElement('i'), n = document.createElement('b'), t = document.createElement('small'); i.style.setProperty('--c', S.paint[id] === Cars.GOLD ? '#e8a317' : S.paint[id]); n.textContent = s.name; t.textContent = s.info; const q = document.createElement('span'); q.append(n, t); b.append(i, q); g.append(b); } for (const id of Cars.ORDER) if (!meins(id)) { const d = document.createElement('div'), i = document.createElement('i'), n = document.createElement('b'), t = document.createElement('small'), q = document.createElement('span'); d.className = 'zu'; i.textContent = '?'; n.textContent = 'Verstecktes Auto'; t.textContent = Cars.SPECS[id].fund === 'miami' ? 'Steht in einer alten Garage in Costa Brisa' : 'Steht in einer alten Scheune auf Kazejima'; q.append(n, t); d.append(i, q); g.append(d); } el.append(g); }
    if (reiter === 'leistung') { for (const [k, n, info] of Cars.LEISTUNG) { const d = document.createElement('div'), s = document.createElement('span'), t = document.createElement('small'), g = document.createElement('div'); d.className = 'zeile'; s.textContent = n; t.textContent = info; s.append(t); g.className = 'seg'; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', n); ['Serie', '1', '2', '3'].forEach((q, i) => g.append(knopf(q, () => umbau(k, i, true), { role: 'radio', 'aria-checked': T[k] === i, 'aria-label': i ? 'Stufe ' + i : 'Serie' }))); d.append(s, g); el.append(d); } const alle = v => () => { for (const [k] of Cars.LEISTUNG) T[k] = v; umbau('motor', v, true); }, z = document.createElement('div'); z.className = 'knopf'; z.append(knopf('Alles auf Serie', alle(0), { class: 'chip' }), knopf('Alles auf Stufe 3', alle(3), { class: 'chip' })); el.append(z); }
    if (reiter === 'optik') {
      const p = document.createElement('div'); p.className = 'farben'; p.setAttribute('role', 'radiogroup'); p.setAttribute('aria-label', 'Farbe'); fillPaints(p); el.append(p);
      const opt = k => { const [, n, l] = Cars.OPTIK.find(q => q[0] === k); el.append(waehler(n, l[T[k]], d => umbau(k, (T[k] + d + l.length) % l.length, k !== 'lack' && k !== 'felgf'))); }; opt('lack');
      el.append(waehler(Cars.SPECS[S.car].panda ? 'Zweifarbig' : 'Streifen', S.stripe[S.car] ? 'An' : 'Aus', () => { streifen(); showShop(); })); for (const k of ['kit', 'spoiler', 'felge', 'felgf', 'tief', 'auspuff']) opt(k);
      el.append(waehler('Neonlicht', (Cars.NEON.find(q => q[1] === (S.neon[S.car] || '')) || Cars.NEON[0])[0], d => { neonWeiter(d); showShop(); }));
      { const r = rauchArt(), z = waehler('Reifenrauch', r[0], d => { rauchWeiter(d); showShop(); }), i = document.createElement('i'); i.style.setProperty('--c', r[2]); z.querySelector('b').prepend(i); el.append(z); }
    }
    if (reiter === 'kleber') klebSeite(el);
    el.scrollTop = y; if (reiter === 'auto') { const b = el.querySelector('[aria-checked=true]'); if (b) b.scrollIntoView({ block: 'nearest' }); } if (fokus >= 0) { const b = el.querySelectorAll('button')[fokus]; if (b) b.focus({ preventScroll: true }); }
  }
  /* Kreise: wer darin anhält, bestätigt mit E, dem Knopf auf dem Bildschirm oder A am Gamepad */
  let kreis = null, kreisT = ''; const angebot = (t, f) => { if (kreisT !== t) $('punkte').classList.remove('an'); kreis = { t, f }; };
  function zeigKreis() { const t = kreis ? kreis.t : ''; if (t === kreisT) return; kreisT = t; $('kreis').hidden = !t; if (t) { $('kreisText').textContent = t; $('punkte').classList.remove('an'); } }
  function gipfelPlatz() { if (MI) return; const q = Gipfel.platz, d = Math.hypot(me.x - q.x, me.z - q.z); if (d > q.r || fading || !Gipfel.frei) return; if (me.speed < 2.2 && me.bo < .1) angebot('Glocke läuten', () => { if (!Gipfel.laeuten()) return; Snd.play.glocke(); Hud.points('Der Wind trägt deinen Wunsch davon', '', 4200); }); else if (me.speed < 14) Hud.points('Anhalten für die Glocke', '', 500); }
  /* Mitte der Meeresbrücke: hier geht es auf der anderen Karte mit gleichem Tempo weiter */
  function meeresTor() {
    const M = MEER, d = (me.x - M.tor[0]) * M.raus; if (d < 0 || d > 400 || fading || Math.abs(me.z - M.tor[1]) > 12) return; const Z = MEERE[MI ? 'insel' : 'miami'], a = ort(me), v = MI ? 'insel' : 'miami';
    const f = { art: 'frei', bruecke: 1, ich: { ...a, x: rund(Z.tor[0] - Z.raus * 34), z: rund(Z.tor[1] + clamp(me.z - M.tor[1], -5, 5)) } }, hier = { art: 'frei', ich: { x: M.tor[0] - M.raus * 60, z: M.tor[1] - M.raus * 3.2, yaw: rund(Math.atan2(-M.raus, 0)), vx: 0, vz: 0, nitro: a.nitro } };
    if (Auftrag.lauf) Auftrag.abbruch('Auftrag abgebrochen', 'Du hast die Karte verlassen'); dropDrift(); store(); fade(() => { state = 'load'; body.dataset.state = 'load'; $('loadText').textContent = MI ? 'Über das Meer nach Kazejima' : 'Über das Meer nach Costa Brisa'; ladeKarte(MI ? 'insel' : 'miami'); ladeStand(3); try { localStorage.setItem(FKEY, JSON.stringify(hier)); localStorage.setItem(fkey(!MI), JSON.stringify(f)); } catch (e) { } setTimeout(() => KARTE.wechsel(v, f), 60); });
  }
  function scheunenPlatz() { // versteckte Autos: Tor öffnen, danach umsteigen
    if (fading || Auftrag.lauf) return; for (const h of Scheunen.liste) {
      const k = h.kreis, d = Math.hypot(me.x - k.x, me.z - k.z), da = Scheunen.gefunden(h); if (d < 75 && !da && !h.tipp) { h.tipp = true; Hud.points('Hier riecht es nach altem Motoröl', 'Schau dich mal um', 3200); }
      if (d > k.r) continue; if (!da && h.ziel || da && S.car === h.id) return; if (me.speed < 2.2 && me.bo < .1) { if (!da) angebot('Tor öffnen', () => { if (Scheunen.oeffnen(h)) Snd.play.tor(); }); else angebot(`In den ${Cars.SPECS[h.id].name} umsteigen`, () => fade(() => { S.car = h.id; store(); newMe(); me.place(k.x, k.z, h.yaw); me.nitro = 1; refresh(); showCar(); cut(); C.yaw = me.yaw; C.near = 1; Snd.play.lap(); })); } else if (me.speed < 14 && !da) Hud.points('Anhalten vor dem Tor', '', 500);
    }
  }
  function gefunden(h, sp) { store(); showCar(); const n = S.fund.length, N = Scheunen.anzahl, [x, z] = Scheunen.hof(h, 0, -.6); Fx.poof(x, h.y + 1, z, 30, [.9, .8, .62]); Fx.confetti(me.x, me.y, me.z); Snd.play.win(); Hud.msg(sp.name + ' gefunden!', n === N ? 'Das war der letzte. Alle versteckten Autos gehören dir' : `${sp.info}. Noch ${N - n} versteckt`, { t: 5600, ja: sp.kanji }); }
  function werkstattPlatz() { const q = City.WERK, d = Math.hypot(me.x - q.x, me.z - q.z); if (d > 4.2 || fading) return; if (me.speed < 2.2 && me.bo < .1) angebot('In die Werkstatt fahren', () => toShop('free')); else if (me.speed < 14) Hud.points('Anhalten für die Werkstatt', '', 500); }
  function toSetup() { fade(() => { clearAll(); setState('setup'); showSetup(); C.fl = Tracks.get(S[STR]).start; cut(); }); }
  function startFree(o) {
    const go = () => { setState('free'); Traffic.spawn(Q.l < 2 ? 9 : MI ? 20 : 16, scene, me.x, me.z); refresh(); showStars(); Auftrag.start(); if (!o) Hud.msg('Freie Fahrt', S[STERNE].length < Props.stars.length ? `Noch ${Props.stars.length - S[STERNE].length} Sterne sind versteckt. In der Stadt gibt es Aufträge` : 'In der Stadt warten Aufträge auf dich', { t: 3200, ja: '出発' }); help(); };
    if (state === 'menu') { me.place(me.x, me.z, me.yaw); C.yaw = me.yaw; C.y = me.yv; C.near = 1; C.lift = 0; glide(1.5); go(); } else fade(() => { clearAll(); toSpot(); cut(); go(); });
  }
  let helpT = 0; function help() { helpT = 11; Hud.keys($('hilfe'), [['W A S D', 'Fahren'], ['Leertaste', 'Driften'], ['N', 'Nitro'], ...(race ? [['C', 'Kamera']] : [['W + S', 'Burnout']]), ['R', 'Zurücksetzen'], ...(race ? [] : [['G', 'Werkstatt'], ['K', 'Karte und Navi']]), ['Esc', 'Pause']]); $('hilfe').classList.add('an'); }
  function setPause(v) {
    if (v === paused || (v && !(state === 'race' || state === 'free'))) return; paused = v; body.classList.toggle('paused', v); letGo(); if (v) merken(); dirty = true; Snd.horn(false); if (!v) { last = 0; view.focus({ preventScroll: true }); return; }
    Snd.update(me, cars, { x: 0, z: 0, rx: 1, rz: 0 }, false); Snd.regen(0); Hud.drawMap($('mapBig'), me, race && race.t); Navi.zeigInfo(); $('pauseTitle').textContent = race ? race.t.name : 'Pause'; const d = $('rekorde'); d.textContent = '';
    $('zHilfe').style.display = race ? '' : 'none'; $('zGeist').style.display = race ? '' : 'none'; showGeist.forEach(f => f());
    for (const [a, b] of [['Sterne', `${S[STERNE].length} von ${Props.stars.length}`], ['Versteckte Autos', `${S.fund.length} von ${Scheunen.anzahl}`], ['Weitester Sprung', S.jump ? Math.round(S.jump) + ' m' : '–'], ['Bester Drift', S.drift ? Hud.num(S.drift) : '–'], ['Aufträge', S.auftr ? `${S.auftr} (${S.herz} ♥)` : '–'], ['Bester Burnout', S.burnout ? Hud.num(S.burnout) : '–'], ['Schnellstes Blitzerfoto', Object.values(S.radar).length ? Math.max(...Object.values(S.radar)) + ' km/h' : '–']]) { const t = document.createElement('dt'), e = document.createElement('dd'); t.textContent = a; e.textContent = b; d.append(t, e); } $('pResume').focus({ preventScroll: true });
  }

  /* ---------- Rennen ---------- */
  const NAMES = ['Turbo-Taro', 'Kurven-Kenji', 'Drift-Daiki', 'Vollgas-Vera', 'Bremsen-Bernd', 'Raketen-Ryo', 'Schalt-Sakura', 'Reifen-Rolf', 'Auspuff-Akira', 'Getriebe-Goro', 'Hupen-Hana', 'Nitro-Nori'], LV = ['Gemütlich', 'Normal', 'Knallhart'];
  const mix = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const lamp = n => { $('ampel').className = ['', 'an r', 'an ry', 'an g', 'an'][n]; };
  function grid(c, t, k) { const p = t.path, f = (t.start - (5 + k * 7) / p.ds + p.n) % p.n, i = Math.floor(f), u = f - i, j = (i + 1) % p.n, l = k % 2 ? -2.9 : 2.9; c.place(lerp(p.x[i], p.x[j], u) + p.tz[i] * l, lerp(p.z[i], p.z[j], u) - p.tx[i] * l, Math.atan2(p.tx[i], p.tz[i])); return i; }
  /* Gegner richten sich nach deinem Auto und rüsten bei Tuning zur Hälfte mit: Tuning lohnt sich, das Rennen bleibt aber eins */
  function gegnerBasis() { const a = Cars.SPECS[S.car], b = Cars.tuned(S.car, S.tune[S.car]), o = {}; for (const k of ['top', 'acc', 'grip', 'brake', 'turnR']) o[k] = (a[k] + b[k]) / 2; return o; }
  function startRace(alt) {
    clearAll(); newMe(); const t = Tracks.get(S[STR]), laps = alt ? alt.runden : t.drift ? t.laps : S.laps[t.id], lv = alt ? alt.stufe : S.level, sk = [.12, .5, .95][lv], names = mix(NAMES), basis = gegnerBasis(), ids = mix([...Cars.ORDER.filter(id => !Cars.SPECS[id].fund), 'kitsune', 'tengu']), cols = mix(Cars.PAINT.map(p => p[1]).filter(c => c !== me.farbe)); t.group.visible = true; Col.group = t.id;
    if (alt) alt.autos.forEach((a, k) => { if (k < alt.autos.length - 1) { names[k] = a.name; ids[k] = a.id; cols[k] = a.farbe; } });
    const N = t.drift ? 1 : 6; race = { t, laps, level: lv, list: [], punkte: alt && Array.isArray(alt.punkte) && alt.punkte.length === 4 && alt.punkte.every(Number.isFinite) ? alt.punkte : [0, 0, 0, 0], teil: -1, time: -4.4, over: 0, wrong: 0, order: [], tick: 0, me: null, schrift: Geist.schreiber(!!alt, alt ? alt.zeit : 0, alt && alt.marke), geist: Geist.laden(scene, t, laps) };
    for (let k = 0; k < N; k++) {
      const mine = k === N - 1, c = mine ? me : new Car(ids[k], cols[k], { name: names[k], plate: names[k].split('-')[1], stripe: k % 2 || ids[k] === 'kitsune' ? stripeFor(cols[k]) : null, neon: k % 2 ? Cars.NEON[1 + k % 5][1] : '' }), i = grid(c, t, k); if (!mine) { c.farbe = cols[k]; scene.add(c.model.root); c.on = { hit(q, v, x, y, z) { if (Math.hypot(x - me.x, z - me.z) < 60 && v > 5) Fx.spark(x, y, z, 8); } }; }
      const a = mine ? null : new Racer(c, t, { base: basis, skill: clamp(sk + (2 - k) * .06, 0, 1) }); if (a) a.i = i; let cnt = i - t.start; if (cnt > t.n / 2) cnt -= t.n;
      race.list.push({ c, a, i, last: i, cnt, pr: cnt, done: 0, t0: 0, best: 0, fin: 0, wait: Math.random() * [.9, .4, .15][lv], spread: (k - 2) * 9, good: i, lost: 0 });
    }
    if (alt) { race.time = alt.zeit; race.list.forEach((e, k) => { const a = alt.autos[k]; hin(e.c, a); for (const n of ['i', 'last', 'cnt', 'pr', 'done', 't0', 'best', 'fin', 'wait', 'spread', 'good']) e[n] = a[n]; if (e.a) { e.a.i = a.ai; e.a.bias = a.bias; } }); }
    race.me = race.list[N - 1]; race.order = race.list.slice(); refresh(); setState('race'); cut(); C.yaw = me.yaw; C.near = 1; C.lift = 0; help(); buildStand(); raceHud(); if (!alt) Hud.msg(t.name, t.drift ? 'Drifte so viel du kannst! Links und rechts im Wechsel gibt Kombos' : `${laps} ${laps > 1 ? 'Runden' : 'Runde'}, ${LV[lv]}`, { t: 2300, blau: true });
  }
  function countdown(dt) {
    const a = race.time; race.time += dt; const b = race.time, hit = v => a < v && b >= v; if (hit(-1.7)) { lamp(1); Snd.play.beep(); } if (hit(-.8)) { lamp(2); Snd.play.beep(); }
    me.in.thr = inp.thr; me.rpm = damp(me.rpm, inp.thr ? .72 + Math.sin(clock * 34) * .04 : .17, 7, dt); if (inp.thr && !race.gas) race.gas = b; if (!inp.thr) race.gas = 0;
    if (b >= 0) { race.time = 0; lamp(3); Snd.play.go(); if (race.gas && race.gas > -.38) { me.vx += Math.sin(me.yaw) * 7; me.vz += Math.cos(me.yaw) * 7; me.nitro = 1; Hud.msg('Perfekter Start', '', { t: 1400, ja: '完璧' }); } }
  }
  function raceStep(h) {
    const R = race, t = R.t, p = t.path, n = t.n; R.time += h; if (!R.over) Geist.schreiben(R.schrift, R.time, me, t.drift ? summe() : 0);
    for (const e of R.list) {
      const c = e.c, i = e.a ? e.a.i : (e.i = follow(p, c.x, c.z, e.i)); if (e.a && e.c === me) e.i = i; let d = i - e.last; if (d > n / 2) d -= n; else if (d < -n / 2) d += n; e.cnt += d; e.last = i; e.pr = e.cnt + ((c.x - p.x[i]) * p.tx[i] + (c.z - p.z[i]) * p.tz[i]) / p.ds; if (e.fin) continue;
      if (e.pr >= (e.done + 1) * n) { const v = R.time - e.t0; e.t0 = R.time; e.done++; if (!e.best || v < e.best) e.best = v; if (e.done >= R.laps) { e.fin = R.time; if (e === R.me) finish(v); } else if (e === R.me) { const rec = record(v); if (t.drift) continue; Snd.play.lap(); Hud.msg(e.done === R.laps - 1 ? 'Letzte Runde' : 'Runde ' + (e.done + 1), Hud.zeit(v) + (rec ? ', neue Bestzeit' : ''), { blau: true, ja: e.done === R.laps - 1 ? '最終周' : '' }); } }
    }
  }
  function record(v) { const id = race.t.id, o = S.lap[id]; if (o && v >= o) return false; S.lap[id] = v; store(); return !!o; }
  const rank = () => { race.order.sort((a, b) => a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.pr - a.pr); return race.order.indexOf(race.me) + 1; };
  /* Fahrt für den Geist aufheben */
  function geistFertig(punkte) { const R = race; Geist.schreiben(R.schrift, R.time, me, punkte); return Geist.fertig(R.schrift, R.t, R.laps, R.time, punkte, { id: S.car, farbe: S.paint[S.car], tune: S.tune[S.car] || {} }); }
  const geistText = () => race.gNeu === 'erster' ? 'Diese Fahrt fährt beim nächsten Mal als Geister-Auto mit.' : race.gNeu ? 'Das ist dein neues Geister-Auto.' : '', dazu = (a, b) => b ? a + (/[.!]$/.test(a) ? ' ' : '. ') + b : a;
  function finish(v) {
    if (race.t.drift) return driftZiel(v);
    const R = race, r = rank(), id = R.t.id + R.laps, old = S.best[id]; R.over = R.time; $('time').textContent = Hud.zeit(R.time); R.rec = record(v); if (!old || R.time < old) { S.best[id] = R.time; R.recT = !!old; } R.gNeu = geistFertig(0); store(); lamp(0); $('falsch').classList.remove('an');
    Hud.msg(r === 1 ? 'Gewonnen!' : r + '. Platz', 'Zeit ' + Hud.zeit(R.time), { t: 3300, ja: r === 1 ? '優勝' : '' }); if (r === 1) { Snd.play.win(); Fx.confetti(me.x, me.y, me.z); } else r <= 3 ? Snd.play.lap() : Snd.play.lose(); R.me.a = new Racer(me, R.t, { base: Cars.SPECS[me.id], skill: .3 }); R.me.a.i = R.me.i; R.me.a.f = .8; me.nitro = 0;
  }
  function raceFrame(dt) {
    const R = race, m = R.me, p = R.t.path; if (R.time > 1.65 && R.time < 2.4) lamp(0);
    // Gegner fahren etwas langsamer, wenn sie weit vorn sind, und etwas schneller, wenn sie zurückliegen: [Grundtempo, Anpassung je Meter, kleinstes, größtes]
    const [f0, f1, lo, hi] = [[.67, .0022, .52, .88], [.9, .0017, .75, 1.02], [1.025, .0011, .955, 1.085]][R.level]; for (const e of R.list) if (e.a && e !== m) { const g = (m.pr - e.pr) * p.ds + e.spread; e.a.f = m.fin ? f0 : clamp(f0 + g * f1, lo, hi); if (e.fin) e.a.f = .8; }
    if (R.over) { if (R.time > R.over + 3.6 && state === 'race' && !fading) fade(showResult); return; }
    const i = m.i, dx = me.x - p.x[i], dz = me.z - p.z[i], off = Math.hypot(dx, dz), along = me.vx * p.tx[i] + me.vz * p.tz[i]; if (off < R.t.w / 2 + .5 && me.gr) { m.good = i; m.lost = 0; } else if (off > R.t.w / 2 + 5) m.lost += dt;
    if ((off > 38 || m.lost > 7) && !fading) { Hud.points('Zurück auf die Strecke', '', 1500); fade(resetMe); }
    R.wrong = along < -4 ? R.wrong + dt : 0; $('falsch').classList.toggle('an', R.wrong > .9); if ((R.tick -= dt) <= 0) { R.tick = .2; raceHud(); } $('time').textContent = Hud.zeit(R.time || .001);
  }
  function buildStand() { const o = $('stand'); o.textContent = ''; for (const e of race.list) { const li = document.createElement('li'), s = document.createElement('span'); li.append('', s); li.style.setProperty('--c', e.c.farbe); if (e === race.me) li.className = 'ich'; e.li = li; o.append(li); } }
  /* ---------- Drift-Runde: Punkte statt Plätze ---------- */
  const summe = () => race.punkte.reduce((a, b) => a + b, 0), DK = { k: 1, t: 0, s: 0, q: 0 };
  function driftLauf(dt) {
    const R = race, m = R.me, p = R.t.path, b = me.beta, a = Math.abs(b), c = m.cnt, G = Drift.grenzen(); let j = G.findIndex(g => c < g); if (j < 0) j = 3;
    if (j !== R.teil) { if (R.teil >= 0 && j > R.teil) { Hud.msg(Drift.TEILE[R.teil][0] + ' geschafft', Hud.num(R.punkte[R.teil]) + ' Punkte. Jetzt: ' + Drift.TEILE[j][0], { blau: true, t: 2400 }); Snd.play.lap(); } R.teil = j; }
    const auf = me.gr && Math.hypot(me.x - p.x[m.i], me.z - p.z[m.i]) < R.t.w / 2 + .6 && me.vx * p.tx[m.i] + me.vz * p.tz[m.i] > 3;
    if (auf && a > .2 && me.vf > 5 && me.speed > 9) {
      const s = Math.sign(b); if (s !== DK.s) { if (DK.s && DK.q > .4) DK.k = Math.min(5, DK.k + 1); DK.s = s; DK.q = 0; } DK.q += dt; DK.t = 1.3; const v = me.speed * a * dt * 14; D.p += v * DK.k; R.punkte[j] += v * DK.k; me.nitro = Math.min(1, me.nitro + dt * a * .32);
      if (D.p > 40) Hud.points('Drift ' + Hud.num(D.p), DK.k > 1 ? 'Kombo ×' + DK.k : '', 0, 'ドリフト');
    } else if (DK.t > 0 && (DK.t -= dt) <= 0) { const v = D.p; dropDrift(); if (v > 40) Hud.points('+' + Hud.num(v), '', 1100, 'ドリフト'); }
  }
  function driftZiel(v) {
    const R = race, P = Math.round(summe()), m = Drift.medaille(P), old = S[DRF]; R.over = R.time; record(v); R.recT = P > old && old > 0; if (P > old) S[DRF] = P; R.gNeu = geistFertig(P); store(); lamp(0); $('falsch').classList.remove('an'); raceHud();
    Hud.msg(m < 0 ? 'Im Ziel!' : 'Medaille in ' + Drift.MEDAILLEN[m][0] + '!', Hud.num(P) + ' Punkte', { t: 3300, ja: m === 2 ? '優勝' : '' }); if (m === 2) { Snd.play.win(); Fx.confetti(me.x, me.y, me.z); } else Snd.play.lap(); R.me.a = new Racer(me, R.t, { base: Cars.SPECS[me.id], skill: .3 }); R.me.a.i = R.me.i; R.me.a.f = .8; me.nitro = 0;
  }
  const kopf = L => [...$('resBody').parentElement.tHead.rows[0].cells].forEach((c, i) => { c.textContent = L[i]; });
  function driftErgebnis() {
    const R = race, P = Math.round(summe()), m = Drift.medaille(P), tb = $('resBody'); tb.textContent = ''; kopf(['', 'Abschnitt', 'Punkte', 'Medaille']); const zeile = (L, ich) => { const tr = document.createElement('tr'); if (ich) tr.className = 'ich'; for (const v of L) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); };
    Drift.TEILE.forEach(([n], i) => zeile([i + 1, n, Hud.num(R.punkte[i]), ''])); zeile(['', 'Zusammen', Hud.num(P), m < 0 ? '–' : Drift.MEDAILLEN[m][0]], true); const w = Drift.MEDAILLEN[m + 1];
    $('resTitle').textContent = m < 0 ? 'Geschafft' : Drift.MEDAILLEN[m][0]; $('resJa').textContent = m === 2 ? '優勝' : '結果'; $('resSub').textContent = dazu(`${R.t.name}, Zeit ${Hud.zeit(R.over)}` + (R.recT ? '. Neuer Rekord!' : '') + (w ? `. ${w[0]} gibt es ab ${Hud.num(w[1])} Punkten` : ''), geistText()); C.orb = me.yaw + 2.6; Hud.hush(); setState('result'); cut(); $('rAgain').focus({ preventScroll: true });
  }
  function treffenPlatz() {
    const q = Treffen.platz, d = Math.hypot(me.x - q.x, me.z - q.z); if (d > 26 || fading || Auftrag.lauf || Treffen.lauf) return; if (Env.night <= .8) { if (d < 12 && me.speed < 14) Hud.points('Das Autotreffen ist nur nachts', '', 500); return; }
    if (d > q.r) return; if (me.speed < 2.2 && me.bo < .1) angebot('Dein Auto zeigen', () => Treffen.zeigen()); else if (me.speed < 14) Hud.points('Anhalten und dein Auto zeigen', '', 500);
  }
  function driftPlatz() { if (fading || Auftrag.lauf) return; const q = Drift.platz(); if (Math.hypot(me.x - q.x, me.z - q.z) > q.r) return; if (me.speed < 2.2 && me.bo < .1) angebot(Tracks.get(Drift.id).name + ' starten', () => { S[STR] = Drift.id; store(); fade(startRace); }); else if (me.speed < 14) Hud.points(MI ? 'Anhalten für die Drift-Runde' : 'Anhalten für den Momiji-Pass', '', 500); }
  /* Abstand zum Geist an derselben Stelle der Strecke: Sekunden, auf den Driftstrecken Punkte. Grün heißt, du bist besser */
  function geistHud() {
    const R = race, an = R.geist && S.geist === 'an', z = $('geistRow'); z.hidden = !an; if (!an) return; const q = R.time > 0 && !R.over ? R.geist.stand(R.me.pr, R.time) : null, e = $('geist'); if (R.over) return; if (!q) { e.textContent = '–'; e.className = ''; return; }
    const d = R.t.drift ? summe() - q.p : -q.s, gut = d >= 0; e.textContent = (gut ? R.t.drift ? '+' : '−' : R.t.drift ? '−' : '+') + (R.t.drift ? Hud.num(Math.abs(d)) : Math.abs(d).toFixed(1).replace('.', ',') + ' s'); e.className = gut ? 'gut' : 'schlecht';
  }
  function raceHud() {
    geistHud();
    $('lapL').textContent = race.t.drift ? 'Abschnitt' : 'Runde'; $('bestL').textContent = race.t.drift ? 'Rekord' : 'Beste'; $('posOf').textContent = race.t.drift ? 'Punkte' : 'von 6'; if (race.t.drift) { $('pos').textContent = Hud.num(summe()); $('lap').textContent = Math.max(0, race.teil) + 1 + '/4'; $('best').textContent = S[DRF] ? Hud.num(S[DRF]) : '–'; return; }
    const R = race, r = rank(), ds = R.t.path.ds; $('pos').textContent = r; $('lap').textContent = Math.min(R.laps, R.me.done + 1) + '/' + R.laps; $('best').textContent = Hud.zeit(S.lap[R.t.id]); const o = $('stand');
    R.order.forEach((e, k) => { if (o.children[k] !== e.li) o.insertBefore(e.li, o.children[k] || null); e.li.firstChild.data = `${k + 1}  ${e.c.name}`; const g = Math.round((e.pr - R.me.pr) * ds); e.li.lastChild.textContent = e === R.me ? '' : e.fin ? 'Ziel' : (g > 0 ? '+' : g < 0 ? '−' : '') + Math.abs(g) + ' m'; });
  }
  function showResult() {
    if (race.t.drift) return driftErgebnis(); kopf(['Platz', 'Name', 'Zeit', 'Beste Runde']);
    const R = race, n = R.t.n, ds = R.t.path.ds, L = R.list.map(e => ({ e, t: e.fin || R.time + Math.max(1, (R.laps * n - e.pr) * ds / Math.max(18, e.pr * ds / R.time)) })).sort((a, b) => a.t - b.t), r = L.findIndex(q => q.e === R.me) + 1, tb = $('resBody'); tb.textContent = '';
    L.forEach((q, i) => { const tr = document.createElement('tr'); if (q.e === R.me) tr.className = 'ich'; for (const v of [i + 1, q.e.c.name, Hud.zeit(q.t), Hud.zeit(q.e.best || q.t / R.laps)]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); });
    $('resTitle').textContent = r === 1 ? 'Gewonnen!' : r + '. Platz'; $('resJa').textContent = r === 1 ? '優勝' : '結果'; $('resSub').textContent = dazu(`${R.t.name}, ${R.laps} ${R.laps > 1 ? 'Runden' : 'Runde'}, ${LV[R.level]}` + (R.recT ? '. Neue Bestzeit!' : R.rec ? '. Neue beste Runde!' : ''), geistText()); C.orb = me.yaw + 2.6; Hud.hush(); setState('result'); cut(); $('rAgain').focus({ preventScroll: true });
  }

  /* ---------- Freie Fahrt: Sterne, Blitzer, Sprünge, Drifts, Fußball ---------- */
  const showStars = () => $('starCount').textContent = S[STERNE].length + '/' + Props.stars.length;
  function star(i) {
    const s = Props.stars[i]; s.got = true; if (!S[STERNE].includes(i)) S[STERNE].push(i); store(); showStars(); Snd.play.star(); Fx.poof(s.x, s.y, s.z, 26, [2.2, 1.5, .3]); me.nitro = 1; const n = S[STERNE].length, N = Props.stars.length;
    if (n === N) { Snd.play.win(); Fx.confetti(me.x, me.y, me.z); Hud.msg('Alle Sterne gefunden!', 'Der Goldlack in der Garage ist jetzt frei', { t: 6000 }); buildPaints(); } else Hud.msg(`Stern ${n} von ${N}`, 'Nitro ist wieder voll');
  }
  function jumped(d) { if (state !== 'free' || d < 14) return; const rec = d > S.jump + .5; Hud.msg(`${Math.round(d)} m weit gesprungen`, rec ? 'Neuer Rekord' : `Rekord: ${Math.round(S.jump)} m`); if (rec) { S.jump = d; store(); } }
  const D = { p: 0, t: 0 }, Bo = { p: 0, t: 0 }; function dropDrift() { D.p = D.t = Bo.p = Bo.t = DK.t = DK.s = DK.q = 0; DK.k = 1; $('punkte').classList.remove('an'); }
  function drift(dt) {
    const a = Math.abs(me.beta); if (me.gr && a > .2 && me.vf > 5 && me.speed > 9) { D.p += me.speed * a * dt * 14; D.t = .75; me.nitro = Math.min(1, me.nitro + dt * a * .32); if (D.p > 40 && state === 'free') Hud.points('Drift ' + Hud.num(D.p), '', 0, 'ドリフト'); }
    else if (D.t > 0 && (D.t -= dt) <= 0) { const v = D.p; D.p = 0; if (state !== 'free') return; if (v > 120 && v > S.drift) { S.drift = v; store(); Hud.points('Drift ' + Hud.num(v), 'Neuer Rekord', 1900, 'ドリフト'); } else if (v > 40) Hud.points('Drift ' + Hud.num(v), v > 120 ? 'Rekord ' + Hud.num(S.drift) : '', 1100, 'ドリフト'); }
  }
  /* Burnout: Punkte für die Zeit mit durchdrehenden Reifen, Kreise zählen mehr */
  function burnout(dt) {
    if (me.bo > .4) { const v = dt * 420 * me.bo * (me.off > .5 ? .5 : 1) * (1 + Math.min(1.4, Math.abs(me.w) * .6)); Bo.p += v; Bo.t = .8; if (state === 'free' && Bo.p > 60) Hud.points('Burnout ' + Hud.num(Bo.p), '', 0, '全開'); return v; }
    if (Bo.t > 0 && (Bo.t -= dt) <= 0) { const v = Bo.p; Bo.p = 0; if (state !== 'free') return 0; if (v > 300 && v > S.burnout) { S.burnout = v; store(); Hud.points('Burnout ' + Hud.num(v), 'Neuer Rekord', 1900, '全開'); } else if (v > 60) Hud.points('Burnout ' + Hud.num(v), v > 300 ? 'Rekord ' + Hud.num(S.burnout) : '', 1100, '全開'); }
    return 0;
  }
  function radar(dt) {
    for (const b of Props.blitzer) {
      if (b.t > 0) b.t -= dt; const dx = me.x - b.tx, dz = me.z - b.tz; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) { b.s = null; continue; } const s = dx * b.dx + dz * b.dz, l = Math.abs(dx * b.dz - dz * b.dx), was = b.s; b.s = s;
      if (was === null || was === undefined || was >= 0 || s < 0 || l > b.w * .75 || b.t > 0) continue; const v = Hud.km(me.speed); if (v <= b.limit + 3) continue; b.t = 4; b.shot = true; snap(b, v);
    }
  }
  let photoT = 0; function snap(b, v) {
    const id = VOR + b.id, o = S.radar[id] || 0, rec = v > o; if (rec) { S.radar[id] = v; store(); } Auftrag.blitz(b, v); $('fotoTempo').textContent = v + ' km/h'; $('fotoText').textContent = `${b.name}, erlaubt ${b.limit}` + (rec && o ? '. Neuer Rekord!' : ''); photoT = 3.6;
    const d = Math.hypot(me.x - b.x, me.z - b.z); photoCam.position.set(b.x, b.y + .5, b.z); photoCam.lookAt(me.x, me.y + .7, me.z); photoCam.aspect = W / H; const need = 2 * Math.atan(1.65 / d) * 180 / Math.PI; photoCam.fov = clamp(W / H < 1.6 ? need * 1.6 / (W / H) : need, 5, 80); photoCam.updateProjectionMatrix(); const f = scene.fog.near; scene.fog.near = 900; me.sync(0); const ex = ren.toneMappingExposure; ren.toneMappingExposure = ex * 1.35; ren.render(scene, photoCam); ren.toneMappingExposure = ex; scene.fog.near = f;
    const g = $('fotoBild').getContext('2d'), cw = view.width, ch = view.height, sw = Math.min(cw, ch * 1.6), sh = sw / 1.6; g.drawImage(view, (cw - sw) / 2, (ch - sh) / 2, sw, sh, 0, 0, 320, 200); g.fillStyle = '#000a'; g.fillRect(0, 182, 320, 18); g.fillStyle = '#fff'; g.font = '600 13px "Barlow Semi Condensed",sans-serif'; g.textBaseline = 'middle'; g.fillText(`${v} km/h   ${b.name}   ${schild()}`, 8, 191.5); $('foto').classList.add('an');
    Snd.play.flash(); const e = $('blitzlicht'); e.style.transition = 'none'; e.style.opacity = calm ? .25 : .8; e.getBoundingClientRect(); e.style.transition = 'opacity .45s'; e.style.opacity = 0;
  }
  const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1.7, mesh: null, goal: 0, away: 0, n: 0 };
  function makeBall() {
    const g = new THREE.IcosahedronGeometry(1, 11), P = g.attributes.position, c = new Float32Array(P.count * 3), v = new V3(), q = (1 + Math.sqrt(5)) / 2, T = []; for (const a of [-1, 1]) for (const b of [-q, q]) T.push(new V3(0, a, b), new V3(a, b, 0), new V3(b, 0, a)); T.forEach(t => t.normalize());
    for (let i = 0; i < P.count; i += 3) { v.set(0, 0, 0); for (let k = 0; k < 3; k++) v.add(new V3().fromBufferAttribute(P, i + k)); v.normalize(); const f = T.some(t => t.dot(v) > .935) ? .02 : .86; c.fill(f, i * 3, i * 3 + 9); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('normal', P.clone()); ball.mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); ball.mesh.scale.setScalar(ball.r); ball.mesh.castShadow = ball.mesh.receiveShadow = true; scene.add(ball.mesh); ballHome(0);
  }
  function ballHome(h) { ball.x = Props.ball.x; ball.z = Props.ball.z; ball.y = World.ground(ball.x, ball.z).y + ball.r + h; ball.vx = ball.vy = ball.vz = ball.goal = ball.away = 0; }
  const bx = new V3(), bq = new THREE.Quaternion(); function ballFrame(dt) {
    const b = ball, v = Math.hypot(b.vx, b.vz); if (v > .02) { bx.set(b.vz / v, 0, -b.vx / v); b.mesh.quaternion.premultiply(bq.setFromAxisAngle(bx, v / b.r * dt)); } b.mesh.position.set(b.x, b.y, b.z);
    if (b.goal > 0) { if ((b.goal -= dt) <= 0) ballHome(7); return; } const F = World.area('field'), u = b.x - F.x, s = u < -50.6 ? 'links' : u > 50.6 ? 'rechts' : ''; if (s && Math.abs(u) < 54 && Math.abs(b.z - F.z) < 6.8 && b.y < F.h + 5) { b.goal = 2.6; b.vx *= .15; b.vz *= .3; if (Math.hypot(me.x - b.x, me.z - b.z) < 160) { b.n++; Snd.play.goal(); Fx.confetti(b.x, b.y, b.z); Hud.msg('Tor!', b.n > 1 ? `Schon ${b.n} Tore heute` : 'Sauber reingeschoben'); } return; }
    if (Math.hypot(u, b.z - F.z) > 75 || b.y < 1) { if ((b.away += dt) > 5) ballHome(7); } else b.away = 0;
  }

  /* ---------- Orte auf der Karte: ein Klick stellt das Navi ein, gesprungen wird nicht ---------- */
  const ORTE = MI ? [...Miami.ORTE, ['Autotreffen', ...Treffen.START, 760, 345]] : [['Stadt', .6, 300, 0, 50, 372], ['Werkstatt', City.WERK.x + 13.5, City.WERK.z - 40, 0, 125, 190], ['Rennstrecke', 0, 0, 0, 330, -30], ['Flugplatz', -420, -126, 0, -480, 60], ['Autotreffen', ...Treffen.START, -400, -65], ['Momiji-Pass', 66, -383, Math.PI / 2, 215, -395], ['Gipfel', -258, -333, 1.27, -250, -330], ['Strand', -13, 636, -.86, 60, 690], ['Bolzplatz', -262, 245, Math.PI / 2, -262, 262], ['Rummel', 8, 547, -Math.PI / 2, -130, 566], ['Brücke', 0, 0, 0, 640, 330], ['Costa Brisa', -684, 41.8, -Math.PI / 2, -690, -125]];

  /* ---------- Bild für Bild ---------- */
  /* Fahrhilfe im Rennen: bremst rechtzeitig vor engen Kurven und lenkt sanft mit. Wer gegenlenkt oder driftet, behält das Steuer */
  const hilf = { need: 0, vmax: 999 };
  function fahrhilfe(c) {
    hilf.need = 0; hilf.vmax = 999; if (!race || race.t.drift || S.hilfe === 'aus' || !c.gr || c.vf < 4 || c.dr > .36 || inp.hb) return; const p = race.t.path, n = p.n, i = race.me.i, sp = c.vf, dx = c.x - p.x[i], dz = c.z - p.z[i], lat = dx * p.tz[i] - dz * p.tx[i], W2 = race.t.w / 2; if (Math.abs(lat) > W2 + 7) return;
    const G = c.p.grip * Wetter.grip * HAFT * lerp(.9, .74, Wetter.nass), far = Math.min(n >> 1, Math.round((6 + sp * 1.7) / p.ds)); for (let e = 0; e < far; e += 2) { const k = Math.abs(p.k[(i + e) % n]); if (k > .004) hilf.vmax = Math.min(hilf.vmax, Math.sqrt(G * lage(sp, true) / k + 2 * c.p.brake * .6 * Math.max(0, e * p.ds - 3))); }
    const La = 6 + sp * .42, j = (i + Math.round(La / p.ds)) % n, l = clamp(lat, -(W2 - 2.4), W2 - 2.4), tx = p.x[j] + p.tz[j] * l, tz = p.z[j] - p.tx[j] * l, a = angDiff(Math.atan2(tx - c.x, tz - c.z), c.yaw); if (Math.abs(a) > 1.2) return;
    hilf.need = clamp(2 * Math.sin(a) / Math.max(5, Math.hypot(tx - c.x, tz - c.z)) / kurve(c.p, c.p.grip, sp, true), -1, 1);
  }
  function step(dt) {
    const n = Math.max(1, Math.ceil(dt * 120 - .01)), h = dt / n, go = !race || race.time >= 0, bl = !race && (Math.abs(ball.x - me.x) < 260 && Math.abs(ball.z - me.z) < 260); if (!go) { countdown(dt); return; }
    solid = me.ghost > 0 ? others : cars; fahrhilfe(me); me.not = Math.abs(hilf.need); me.hand = !(race && race.me.a); const auto = race && race.me.a, t = inp.st ? clamp(inp.st * (hilf.need ? .85 : 1) + hilf.need * .5, -1, 1) : hilf.need * .4, br = me.vf > hilf.vmax ? clamp((me.vf - hilf.vmax) * .22, 0, .9) : 0;
    for (let q = 0; q < n; q++) {
      if (!auto) { const c = me, r = (inp.ana ? 16 : Math.abs(t) < Math.abs(c.steer) || t * c.steer < 0 ? 17 : lerp(9.5, 8, clamp(c.speed / 55, 0, 1))) * (c.p.lenk || 1); c.steer += clamp(t - c.steer, -r * h, r * h); const I = c.in; I.steer = c.steer; I.thr = br ? 0 : inp.thr; I.brk = Math.max(inp.brk, br); I.hb = inp.hb; I.nitro = inp.nitro; }
      if (race) for (const e of race.list) { if (e.a) e.a.update(h, cars, race.time > e.wait); } else if (Traffic.list.length) Traffic.update(h, cars, me);
      for (const c of cars) { c.step(h); Phys.statics(c); Phys.dyn(c); } Phys.pairs(solid); if (bl) Phys.ballStep(ball, solid, h, (k, v) => Snd.play.kick(v)); if (race) raceStep(h);
    }
  }
  function rules(dt) { // alles, was einmal pro Bild geprüft wird
    if (me.ghost > 0) { me.ghost -= dt; me.model.root.visible = me.ghost <= 0 || calm || Math.floor(me.ghost * 9) % 2 === 0; }
    if (helpT > 0 && (helpT -= dt * (me.speed > 3 ? 1.4 : .6)) <= 0) $('hilfe').classList.remove('an'); if (photoT > 0 && (photoT -= dt) <= 0) $('foto').classList.remove('an');
    if (me.wet && !me.sunk) { me.sunk = true; Fx.splash(me.x, me.z); Snd.play.splash(); if (state === 'free') Hud.points('Platsch!', '', 1300); setTimeout(() => { if (me.sunk) fade(resetMe); }, 350); }
    if (race) { if (race.time >= 0) { raceFrame(dt); if (!race.over) (race.t.drift ? driftLauf : drift)(dt); } return; } drift(dt); Auftrag.burnout(burnout(dt)); radar(dt); ballFrame(dt); kreis = null; werkstattPlatz(); gipfelPlatz(); driftPlatz(); treffenPlatz(); scheunenPlatz(); meeresTor(); Auftrag.update(dt, cam.position); Navi.update(dt); zeigKreis();
    for (let i = 0; i < Props.stars.length; i++) { const s = Props.stars[i]; if (!s.got && Math.abs(s.x - me.x) < 2.9 && Math.abs(s.z - me.z) < 2.9 && Math.abs(s.y - me.y - .6) < 2.6) star(i); }
  }
  let hudT = 0; const ear = { x: 0, z: 0, rx: 1, rz: 0 };
  function frame(now) {
    requestAnimationFrame(frame); const ms = last ? now - last : 16; last = now; if (Foto.an) { Foto.lauf(ms / 1000); if (Foto.an) { fotoSzene(ren.domElement.height); draw(); } return; } if (Navi.offen) Navi.lauf(Math.min(.05, ms / 1000)); if (paused || state === 'load') { if (dirty && state !== 'load') { dirty = false; draw(0); } return; } watch(ms); advance(Math.min(.05, ms / 1000)); draw(1); if (now - merkZeit > 1500) { merkZeit = now; merken(); }
  }
  function advance(dt) {
    clock += dt; readInput(); const run = state === 'race' || state === 'free' || state === 'result'; if (run) { step(dt); if (state !== 'result') { rules(dt); tagLauf(dt); } }
    for (const c of cars) { const d = Math.hypot(c.x - cam.position.x, c.z - cam.position.z); if (c !== me) c.model.root.visible = d < 520; if (c === me || d < 520) c.sync(dt); if (run) Fx.car(c, dt, d < 130); }
    const probe = state === 'shop' && werkBurnout(dt);
    Dyn.update(dt, me.x, me.z); Props.update(dt, cam.position); camera(dt); Treffen.update(dt, cam.position, me, state === 'free' && !paused, inp.horn && run); Scheunen.update(dt); if (race && race.geist) race.geist.stell(Math.max(0, race.time), me, S.geist === 'an' && state === 'race'); NPC.update(dt, cars, me, cam.position, !!race, inp.horn && run); light(); Fx.update(dt, cam, ren.domElement.height); Japan.update(dt, cam, ren.domElement.height, state === 'setup' ? cam.position.x : me.x, state === 'setup' ? cam.position.z : me.z); const f = state === 'setup' ? cam.position : me; if (Q.l > 1) Fx.grassUpdate(f.x, f.z);
    focus.set(0, 0, -1).applyQuaternion(cam.quaternion); focus.multiplyScalar(state === 'menu' || state === 'shop' ? 14 : state === 'setup' ? 75 : 46).add(cam.position); focus.y = state === 'setup' ? World.terrainY(focus.x, focus.z) : me.y; Wetter.update(dt, cam, ren.domElement.height, !!race); Env.update(dt, focus, cam);
    const e = cam.matrixWorld.elements; ear.x = cam.position.x; ear.z = cam.position.z; ear.rx = e[0]; ear.rz = e[2]; Snd.update(me, cars, ear, run, probe); Snd.regen(Wetter.regen * (run ? 1 : .55), run ? me.speed : 0); if (run) Snd.horn(inp.horn && state !== 'result');
    if (run && state !== 'result') { Hud.drawTacho(me); if ((hudT -= dt) <= 0) { hudT = .03; Hud.drawMini(me, others, race && race.t, race && race.geist && race.geist.sichtbar ? race.geist : null); } }
  }
  /* Fotomodus: nichts bewegt sich, nur Himmel, Licht, Gras und Regen richten sich nach der freien Kamera */
  function fotoSzene(h) {
    const p = cam.position; me.model.root.visible = true; for (const c of cars) if (c !== me) c.model.root.visible = Math.hypot(c.x - p.x, c.z - p.z) < 520; Props.update(0, p); light(); Fx.update(0, cam, h); Japan.update(0, cam, h, p.x, p.z); if (Q.l > 1) Fx.grassUpdate(p.x, p.z);
    focus.set(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(clamp(Math.hypot(me.x - p.x, me.z - p.z), 5, 46)).add(p); focus.y = me.y; Wetter.update(0, cam, h, true); Env.update(0, focus, cam);
  }
  function fotoGross(stell, nimm) { // für die Datei einmal viel feiner zeichnen, als der Bildschirm es zeigt
    const k = Math.min(Q.l > 1 ? 3840 : 2560, ren.capabilities.maxTextureSize) / Math.max(W, H), w = Math.round(W * k), h = Math.round(H * k), pr = ren.getPixelRatio();
    try { ren.setPixelRatio(1); ren.setSize(w, h, false); stell(); fotoSzene(h); draw(); if (Wetter.nass > .02) draw(); nimm(ren.domElement); } finally { ren.setPixelRatio(pr); ren.setSize(W, H, false); stell(); fotoSzene(ren.domElement.height); draw(); } return [w, h];
  }
  function draw() { ren.render(scene, cam); Wetter.merke(ren, cam, Q.l > 1); }

  /* Scheinwerfer: nur nachts und in der Dämmerung. Etwas höher als echt, sonst streift das Licht nur über den Boden */
  let beam; function light() { const on = Env.night > .2 && state !== 'setup'; if (!beam) { if (!on) return; beam = new THREE.SpotLight('#fff1cf', 1, 95, .5, .85, 1.1); beam.castShadow = false; scene.add(beam, beam.target); } beam.visible = on; if (!on) return; if (state === 'shop') { beam.intensity = 2.6; beam.position.set(cam.position.x, me.yv + 5.5, cam.position.z); beam.target.position.set(me.x, me.yv + .5, me.z); return; } beam.intensity = lerp(1.3, 5, smooth(.4, .95, Env.night)); const s = Math.sin(me.yaw), k = Math.cos(me.yaw), L = me.S.L / 2 - .2, p = Math.sin(me.pitch); beam.position.set(me.x + s * L, me.yv + 3.4 + p * L, me.z + k * L); beam.target.position.set(me.x + s * 27, me.yv - .4 + p * 27, me.z + k * 27); }

  /* ---------- Menüs ---------- */
  function radio(id, get, set) { const el = $(id), bs = [...el.querySelectorAll('button')], show = () => { for (const b of bs) { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.v === String(get())); } }; for (const b of bs) b.addEventListener('click', () => { set(b.dataset.v); show(); }); show(); return show; }
  const on = (id, fn) => $(id).addEventListener('click', fn); let showWetter = [], showZeit = [], showGeist = [], showLevel, showGrafik;
  /* Tageslauf: eine Spielstunde dauert 30 Sekunden, ein ganzer Tag also 12 Minuten. Die Uhr läuft nur beim Fahren. Beim Autotreffen wartet sie, damit dort nicht mitten in der Show der Morgen kommt */
  const zeigZeit = () => S.zeit === 'wechsel' ? Env.uhrzeit(S.uhr, true) : Env.set(S.zeit);
  function tagLauf(dt) {
    if (S.zeit !== 'wechsel' || Env.night > .8 && !race && (Treffen.lauf || Math.hypot(me.x - Treffen.platz.x, me.z - Treffen.platz.z) < 60)) return;
    const a = S.uhr; S.uhr = (a + dt / 30) % 24; Env.uhrzeit(S.uhr); if (Math.floor(a * 3) !== Math.floor(S.uhr * 3)) store(); if (race || state !== 'free') return;
    if (a < 17.6 && S.uhr >= 17.6) Hud.points('Die Sonne geht unter', 'Bald gehen die Laternen an', 2600); if (a < 5.6 && S.uhr >= 5.6) Hud.points('Die Sonne geht auf', 'Ein neuer Tag beginnt', 2600);
  }
  function setZeit(z) { S.zeit = z; store(); zeigZeit(); showZeit.forEach(f => f()); dirty = true; if (driving()) Hud.points({ tag: 'Tag', abend: 'Abend', nacht: 'Nacht', wechsel: 'Tag und Nacht im Wechsel' }[z], '', 1100); }
  function setWetter(v) { S.wetter = v; store(); Wetter.setze(v, paused); showWetter.forEach(f => f()); dirty = true; }
  function setMusic(v) { S.music = v; store(); Snd.setMusic(v); $('btnMusic').setAttribute('aria-pressed', v); zeigLaut(); }
  function setSound(v) { S.sound = v; store(); Snd.setSound(v); $('btnSound').classList.toggle('aus', !v); zeigLaut(); }
  /* Lautstärke: 70 ist der normale Pegel, darüber wird es lauter als bisher; 0 schaltet aus */
  /* Nur in der EXE: neue Version auf Knopfdruck holen. Der Spielstand und die Fahrt werden vorher gespeichert */
  function neuBauen() {
    if (!window.SpielApp) return; const b = $('btnNeu'), t = b.querySelector('span'), info = $('neuInfo'); let stand = null, zt, laeuft = false; b.hidden = false;
    const sag = s => { info.textContent = s; info.hidden = false; clearTimeout(zt); zt = setTimeout(() => info.hidden = true, 6000); };
    const zeig = () => { const da = stand && stand.neueste > stand.version; b.classList.toggle('neu', !!da); b.title = da ? `Version ${stand.neu}` : `Version ${Neues.name}`; t.textContent = laeuft ? 'Wird geholt …' : 'Aktualisieren'; };
    const schau = async () => { const r = await fetch('/stand.json'); if (!r.ok) throw 0; stand = await r.json(); zeig(); };
    b.addEventListener('click', async () => {
      if (laeuft) return; laeuft = true; zeig();
      try { await schau(); if (stand.neueste <= stand.version) { sag(`Du hast schon die neueste Version (${Neues.name}).`); Neues.alle(); } else { store(); merken(); const r = await fetch('/aktualisieren', { method: 'POST' }); if (!r.ok) throw 0; const n = await r.json().catch(() => ({})); if (n.neustart) { t.textContent = 'Startet neu …'; sag('Das Spiel schließt sich gleich und öffnet sich neu.'); setTimeout(() => { laeuft = false; zeig(); }, 20000); await new Promise(() => { }); } location.reload(); return; } }
      catch (e) { sag('Das Aktualisieren hat nicht geklappt. Dein Spiel läuft unverändert weiter. Versuche es noch einmal.'); }
      laeuft = false; zeig();
    });
    const still = () => { if (!driving() && !laeuft) schau().catch(() => { }); }; still(); setInterval(still, 15000);
  }
  const regler = []; function zeigLaut() { const f = v => Math.pow(v / 70, 1.6); Snd.laut(f(S.lautT), f(S.lautM)); for (const r of regler) { const v = r.k === 'lautT' ? (S.sound ? S.lautT : 0) : S.music ? S.lautM : 0; r.i.value = v; r.i.style.setProperty('--v', v + '%'); r.o.textContent = v ? v + ' %' : 'Aus'; r.i.setAttribute('aria-valuetext', r.o.textContent); } }
  function lautBauen() {
    for (const box of [$('lautBox'), $('pLaut')]) for (const [k, name] of [['lautT', 'Geräusche'], ['lautM', 'Musik']]) {
      const l = document.createElement('label'), n = document.createElement('span'), i = document.createElement('input'), o = document.createElement('output'); n.textContent = name; Object.assign(i, { type: 'range', min: 0, max: 100, step: 5 }); i.setAttribute('aria-label', 'Lautstärke ' + name); l.append(n, o, i); box.append(l); regler.push({ k, i, o });
      i.addEventListener('input', () => { const v = +i.value, an = k === 'lautT' ? setSound : setMusic; if (v) S[k] = v; an(v > 0); });
      i.addEventListener('change', () => { if (k === 'lautT' && S.sound) Snd.play.star(); if (driving()) i.blur(); });
    }
    const zu = v => { $('lautBox').hidden = v; $('btnSound').setAttribute('aria-expanded', !v); }; $('btnSound').addEventListener('click', () => zu(!$('lautBox').hidden));
    addEventListener('pointerdown', e => { if (!e.target.closest('#lautBox, #btnSound')) zu(true); }); addEventListener('keydown', e => { if (e.code === 'Escape' && !$('lautBox').hidden) { zu(true); e.stopPropagation(); } }, true);
  }
  function full() { const d = document, r = d.documentElement; try { if (d.fullscreenElement) d.exitFullscreen(); else r.requestFullscreen().catch(() => Hud.points('Vollbild ist hier nicht möglich', '', 1600)); } catch (e) { } }
  function pick(dir) { const O = MEINE(); S.car = O[(O.indexOf(S.car) + dir + O.length) % O.length]; store(); newMe(); if (state === 'shop') showShop(); else toSpot(); me.y = me.yv = me.y + .55; me.bvh = -1.6; refresh(); showCar(); }
  function showCar() {
    const s = Cars.SPECS[S.car], wt = Cars.werte(S.car, S.tune[S.car]); $('carName').textContent = s.name; $('plate').value = schild(); $('carKanji').textContent = s.kanji; $('carInfo').textContent = s.info; for (const w of [$('carStats'), $('shopStats')]) { w.textContent = ''; ['Tempo', 'Anzug', 'Kurven', 'Gelände'].forEach((n, i) => { const a = document.createElement('span'), b = document.createElement('i'); a.textContent = n; b.style.setProperty('--w', wt[i] + '%'); w.append(a, b); }); } $('shopName').textContent = s.name;
    $('stripe').setAttribute('aria-pressed', !!S.stripe[S.car]); $('stripe').textContent = s.panda ? 'Zweifarbig' : 'Streifen'; showNeon(); for (const b of document.querySelectorAll('.farben button')) b.setAttribute('aria-checked', b.dataset.v === S.paint[S.car]);
  }
  function showNeon() { const v = S.neon[S.car] || '', b = $('neon'), n = (Cars.NEON.find(q => q[1] === v) || Cars.NEON[0])[0]; b.style.setProperty('--n', v || '#0000'); b.classList.toggle('an', !!v); b.setAttribute('aria-label', 'Neonlicht unter dem Auto: ' + n); b.title = 'Neonlicht: ' + n; }
  const ZIEL_LACK = 10, buildPaints = () => { fillPaints($('paints')); showCar(); };
  function fillPaints(el) {
    const all = Math.max(S.stars.length, S.starsM.length) >= 30; el.textContent = '';
    for (const [n, c] of [...Cars.PAINT, ['Gold', Cars.GOLD], ['Rosé-Gold', Cars.ROSE]]) { const b = document.createElement('button'), gold = c === Cars.GOLD; b.dataset.v = c; b.style.setProperty('--c', gold ? 'linear-gradient(135deg,#fff0b0,#e8a317 45%,#9a6200)' : c); b.setAttribute('role', 'radio'); const rose = c === Cars.ROSE, zu = gold && !all || rose && S.auftr < ZIEL_LACK; if (rose) b.style.setProperty('--c', 'linear-gradient(135deg,#ffe3d8,#e58a7b 45%,#9c4a40)'); b.title = zu ? gold ? 'Gold: finde alle 30 Sterne auf einer Karte' : `Rosé-Gold: erledige ${ZIEL_LACK} Aufträge in der Stadt` : n; b.setAttribute('aria-label', b.title); b.disabled = zu; b.addEventListener('click', () => { S.paint[S.car] = c; store(); me.model.paint(c); me.farbe = c; if (S.stripe[S.car]) me.model.stripe(stripeFor(c)); showCar(); }); el.append(b); }
  }
  function streifen() { const v = S.stripe[S.car] = !S.stripe[S.car]; store(); me.model.stripe(v ? streif(S.car, S.paint[S.car]) : null); showCar(); }
  let rauchT = 0; function rauchWeiter(d) { const N = Cars.RAUCH, i = N.indexOf(rauchArt()), n = N[(i + d + N.length) % N.length]; S.rauch[S.car] = n[1]; store(); me.rauch = n[3]; rauchT = 2.2; } // in der Werkstatt drehen kurz die Räder durch, damit man die Farbe sieht
  function neonWeiter(d) { const N = Cars.NEON, i = N.findIndex(q => q[1] === (S.neon[S.car] || '')); S.neon[S.car] = N[(i + d + N.length) % N.length][1]; store(); me.model.neon(S.neon[S.car]); showNeon(); }
  function buildTracks() {
    const el = $('strecken'); el.textContent = ''; for (const t of Tracks.list) {
      const p = t.path, b = document.createElement('button'); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < t.n; i++) { x0 = Math.min(x0, p.x[i]); x1 = Math.max(x1, p.x[i]); z0 = Math.min(z0, p.z[i]); z1 = Math.max(z1, p.z[i]); } const k = Math.min(100 / (x1 - x0), 66 / (z1 - z0)), dx = 60 - (x0 + x1) / 2 * k, dz = 40 - (z0 + z1) / 2 * k; let d = ''; for (let i = 0; i < t.n; i += 4) d += (i ? 'L' : 'M') + (p.x[i] * k + dx).toFixed(1) + ' ' + (p.z[i] * k + dz).toFixed(1);
      b.innerHTML = `<svg viewBox="0 0 120 80" aria-hidden="true"><path d="${d}Z"/></svg><span><b></b><small></small></span><em><strong></strong><span></span></em>`; b.querySelector('b').textContent = t.name; b.querySelector('small').textContent = t.text; b.querySelector('strong').textContent = (p.len / 1000).toFixed(1).replace('.', ',') + ' km'; b.dataset.v = t.id; el.append(b);
    }
  }
  function showSetup() { const t = Tracks.get(S[STR]), gk = Geist.kopf(t, t.drift ? t.laps : S.laps[t.id]); $('geistInfo').textContent = gk ? (t.drift ? Hud.num(gk.punkte) + ' Punkte' : Hud.zeit(gk.zeit)) + (gk.auto ? ' im ' + gk.auto : '') : 'kommt nach deiner ersten Fahrt'; for (const k of ['level', 'laps']) $(k).closest('.zeile').style.display = t.drift ? 'none' : ''; $('laps').textContent = S.laps[S[STR]]; for (const b of $('strecken').children) { b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', b.dataset.v === S[STR]); b.querySelector('em span').textContent = b.dataset.v === Drift.id ? S[DRF] ? 'Rekord ' + Hud.num(S[DRF]) : 'noch kein Rekord' : S.lap[b.dataset.v] ? 'Beste Runde ' + Hud.zeit(S.lap[b.dataset.v]) : 'noch keine Zeit'; } for (const q of Tracks.list) q.group.visible = q === t; }
  /* Kartenwahl: die andere Karte wird frisch geladen, jede merkt sich ihre eigene Fahrt */
  function kartenwahl() {
    for (const id of ['karteWahl', 'pKarte']) radio(id, () => KARTE.id, v => { if (v === KARTE.id || fading) return; merken(); store(); fade(() => { state = 'load'; body.dataset.state = 'load'; $('loadText').textContent = v === 'miami' ? 'Auf nach Costa Brisa' : 'Zurück nach Kazejima'; ladeKarte(v); ladeStand(3); setTimeout(() => KARTE.wechsel(v), 60); }); });
    if (!MI) return; document.querySelector('#goRace small').textContent = 'Drei Rennen und eine Drift-Runde'; $('freiText').textContent = 'Einfach los und Costa Brisa erkunden'; document.querySelector('.logo small').textContent = 'Costa Brisa'; body.classList.add('miami');
  }
  function menus() {
    for (const id of ['geistWahl', 'pGeist']) showGeist.push(radio(id, () => S.geist, v => { S.geist = v; store(); showGeist.forEach(f => f()); if (race) { raceHud(); advance(0); } dirty = true; }));
    radio('pHilfe', () => S.hilfe, v => { S.hilfe = v; store(); });
    buildPaints(); buildTracks(); kartenwahl(); showZeit = [radio('zeit', () => S.zeit, setZeit), radio('pZeit', () => S.zeit, setZeit)]; showWetter = [radio('wetter', () => S.wetter, setWetter), radio('pWetter', () => S.wetter, setWetter)]; showLevel = radio('level', () => S.level, v => { S.level = +v; store(); }); showGrafik = radio('pGrafik', () => S.grafik, v => { S.grafik = v; store(); applyGrafik(); });
    on('goRace', () => toSetup()); on('goFree', () => startFree()); on('carPrev', () => pick(-1)); on('carNext', () => pick(1)); on('stripe', streifen); on('neon', () => neonWeiter(1)); on('goShop', () => toShop('menu')); on('shopEnd', shopEnd); on('pShop', () => toShop('free')); for (const b of $('reiter').children) { b.setAttribute('role', 'radio'); b.addEventListener('click', () => { reiter = b.dataset.v; $('shopInhalt').scrollTop = 0; showShop(); }); }
    const pl = $('plate'); pl.value = schild(); pl.addEventListener('focus', () => { if (!S.plate) pl.select(); }); let pt; pl.addEventListener('input', () => { const v = pl.value.replace(/[^A-Za-zÄÖÜäöüß0-9 -]/g, ''); if (v !== pl.value) pl.value = v; S.plate = ''; if (v.trim() !== schild()) S.plate = v.trim(); store(); clearTimeout(pt); pt = setTimeout(() => me.model.plate(schild()), 120); }); pl.addEventListener('blur', () => { pl.value = schild(); });
    on('setupBack', () => toMenu()); for (const b of $('strecken').children) b.addEventListener('click', () => { S[STR] = b.dataset.v; store(); showSetup(); C.fl = Tracks.get(S[STR]).start; cut(); }); const lap = d => { S.laps[S[STR]] = clamp(S.laps[S[STR]] + d, 1, 9); store(); showSetup(); }; on('lapMinus', () => lap(-1)); on('lapPlus', () => lap(1)); on('startRace', () => fade(startRace));
    on('btnMusic', () => setMusic(!S.music)); lautBauen(); neuBauen(); on('btnFull', full); on('btnPause', () => setPause(true)); if (!document.fullscreenEnabled) $('btnFull').hidden = true; setMusic(S.music); setSound(S.sound);
    on('pResume', () => setPause(false)); for (const b of ['pBericht', 'btnBericht']) on(b, () => { if (!fading) Bericht.auf(); }); Bericht.init({ lage: () => `Version ${Neues.name}, ${KARTE.name}, ${Cars.SPECS[S.car].name}, ${race ? 'Rennen ' + race.t.name : state === 'free' ? 'Freie Fahrt' : 'Menü'}, Ort ${Math.round(me.x)}/${Math.round(me.z)}, ${{ tag: 'Tag', abend: 'Abend', nacht: 'Nacht', wechsel: 'Tag und Nacht wechseln' }[S.zeit]}, ${Wetter.nass > .1 ? 'nass' : 'trocken'}, Grafik ${S.grafik}` }); on('pGross', () => hot.KeyK()); $('mini').addEventListener('click', () => { if (driving()) hot.KeyK(); }); on('pFoto', () => Foto.start(true)); Foto.init({ view, cam, me: () => me, blocked, gross: fotoGross, ende(ausPause) { dirty = true; if (ausPause) $('pFoto').focus({ preventScroll: true }); else setPause(false); } }); on('pRestart', () => fade(() => { setPause(false); startRace(); })); on('kreis', () => hot.KeyE()); on('pReset', () => { setPause(false); resetMe(); }); on('pAuftrag', () => { setPause(false); Auftrag.abbruch(); }); on('pMenu', () => toMenu()); on('rAgain', () => fade(startRace)); on('rMenu', () => toMenu());
    for (const o of ORTE) { const b = document.createElement('button'); b.textContent = o[0]; b.style.left = (o[4] + World.HALF) / World.HALF * 50 + '%'; b.style.top = (o[5] + World.HALF) / World.HALF * 50 + '%'; b.title = 'Navi hierhin stellen'; b.addEventListener('click', () => Navi.ort(o[0])); $('karte').append(b); }
    Hud.keys($('tasten'), [['W A S D', 'Fahren'], ['Leertaste', 'Handbremse, Drift'], ['W + S', 'Burnout im Stand'], ['N', 'Nitro'], ['C', 'Kamera'], ['V', 'Nach hinten sehen'], ['Rechtsklick', 'Halten: umsehen'], ['R', 'Zurücksetzen'], ['H', 'Hupe'], ['K', 'Karte und Navi'], ['G', 'Werkstatt'], ['E', 'Im Kreis bestätigen'], ['X', 'Auftrag abbrechen'], ['T', 'Tageszeit'], ['Z', 'Wetter'], ['M', 'Musik'], ['B', 'Fotomodus'], ['F', 'Vollbild']]); addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#touch')) Snd.play.click(); });
  }

  /* ---------- Laden ---------- */
  function resize() { W = Math.max(1, innerWidth); H = Math.max(1, innerHeight); ren.setSize(W, H, false); free = room(); Hud.resize(); Navi.groesse(); dirty = true; }
  async function load(data) {
    if (data && data.s) take(data.s);
    try { ren = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('loadText').textContent = 'Dieser Browser zeigt leider keine 3D-Grafik an. Bitte probiere Chrome, Edge oder Firefox und schalte dort die Hardwarebeschleunigung ein.'; return; }
    ren.outputEncoding = THREE.sRGBEncoding; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; W = innerWidth || 1; H = innerHeight || 1; ren.setSize(W, H, false);
    const nap = () => new Promise(r => { requestAnimationFrame(() => setTimeout(r, 4)); setTimeout(r, 60); }); await Promise.race([Promise.all([...['500', '600', '700'].map(w => document.fonts.load(w + ' 40px "Barlow Semi Condensed"')), document.fonts.load('40px "Dela Gothic One"', '全開'), document.fonts.load('700 40px "Noto Sans JP"', '全開')]).catch(() => { }), new Promise(r => setTimeout(r, 3500))]);
    const L = MI ? Miami.laden({ scene, ren, cam, handy, angebot, S, store, ZIEL_LACK, buildPaints, C, makeBall, me: () => me, calm }) : [
      ['Insel wird aufgeschüttet', () => World.makeTerrain()], ['Straßen werden geteert', () => { World.makeRoads(); World.hoefeEben(); }], ['Meer wird eingelassen', () => Env.init(scene, ren, 1024)], ['Rasen wird ausgerollt', () => { World.terrainMesh(scene); World.roadMeshes(scene); Mat.init(); Signs.init(); Neon.init(); }], ['Ideallinie wird gesucht', () => { Props.begin(scene); Props.auge = cam.position; Tracks.build(); }], ['Häuser werden gebaut', () => City.build(scene, Props.tree)],
      ['Rampen werden aufgestellt', () => { Props.bridge(); Props.stunts(); Props.circuit(Tracks.get('track').start); Treffen.bauen(); Drift.bauen(); Scheunen.bauen(scene); }], ['Bäume werden gepflanzt', () => { Props.landmarks(); Props.roadside(); Props.alleen(); Props.forest(); Props.starPlaces(); }], ['Laternen werden angeschlossen', () => Props.finish(Tracks.list)], ['Autos rollen aus der Garage', () => { Cars.init(); Cars.parked(scene); Traffic.init(); NPC.init(scene); Auftrag.init(scene, { kreis: angebot, me: () => me, S, store, ZIEL_LACK, lack: buildPaints, blick: () => Math.atan2(C.look.x - C.pos.x, C.look.z - C.pos.z) }); Fx.init(scene); Fx.makeGrass(); Japan.blueten(handy ? 1400 : 2600); Japan.petals.an = !calm; makeBall(); }],
    ];
    L.push(
      ['Tank wird gefüllt', () => { Treffen.init(scene, { S, store, ruhig: () => calm, rennen: () => !!race }); Scheunen.init(scene, { S, ruhig: () => calm, faehrt: () => state === 'free', fund: gefunden }); if (MI) Object.assign(spotAt, Miami.START); else { const R = World.road('ring'), i = R.b0 - 24; Object.assign(spotAt, { x: R.x[i] - R.tz[i] * 3.2, z: R.z[i] + R.tx[i] * 3.2, yaw: Math.atan2(R.tx[i], R.tz[i]) }); } for (const s of S[STERNE]) if (Props.stars[s]) Props.stars[s].got = true; Hud.init(); Navi.init(scene, { me: () => me, blick: () => Math.atan2(C.look.x - C.pos.x, C.look.z - C.pos.z), frei: () => state === 'free' && !fading, orte: ORTE.map(o => { let [n, x, z] = o; if (n === 'Rennstrecke') { const t = Tracks.list[0]; x = t.path.x[t.start]; z = t.path.z[t.start]; } if (n === 'Brücke') ({ x, z } = spotAt); return { name: n, x, z, u: o[4], v: o[5] }; }), neu() { if (paused && me) Hud.drawMap($('mapBig'), me, race && race.t); }, zu(pause) { down.clear(); if (pause) { Hud.drawMap($('mapBig'), me, race && race.t); $('pGross').focus({ preventScroll: true }); } else setPause(false); } }); newMe(); toSpot(); refresh(); zeigZeit(); Wetter.init(scene); Wetter.setze(S.wetter, true); Wetter.melden = an => { if (driving() && !race) Hud.points(an ? 'Es regnet' : 'Der Regen hört auf', an ? 'Die Straße wird rutschig' : 'Die Straße trocknet langsam', 2600); }; applyGrafik(); menuCam(); menus(); }],
      ['Los geht’s', () => { body.dataset.state = 'menu'; state = 'menu'; resize(); cut(); advance(.016); ren.compile(scene, cam); draw(); }]
    );
    for (let i = 0; i < L.length; i++) { $('loadText').textContent = L[i][0]; ladeStand(3 + (i + .6) / L.length * 97); await nap(); if (i === L.length - 1) body.dataset.state = 'load'; L[i][1](); }
    addEventListener('resize', resize); setState('menu'); requestAnimationFrame(frame); const f = fahrtLesen(KARTE.mit || data && data.f); if (f) try { weiter(f); } catch (e) { console.error(e); try { localStorage.removeItem(FKEY); } catch (q) { } toMenu(); }
    Neues.nachUpdate();
  }
  // Für Fehlersuche und Neuladen mitten im Spiel
  const Spiel = window.Spiel = { S, schild, C, Q, inp, cam, scene, advance, draw, setPause, startFree, startRace, toMenu, toShop, shopEnd, ORTE, hot, down, ball, merken, fahrtJetzt, watch, quality, test: false, get me() { return me; }, get cars() { return cars; }, get race() { return race; }, get state() { return state; }, get ren() { return ren; }, get paused() { return paused; } };
  const fail = e => { console.error(e); body.dataset.state = 'load'; ladeFehler('Da ist beim Laden etwas schiefgegangen. Bitte lade die Seite neu.'); }, start = d => load(d).catch(fail), hr = window.claude && window.claude.hot;
  if (hr && hr.snapshot) hr.snapshot(() => ({ s: S, f: me ? fahrtJetzt() : null })); if (hr && hr.ready) hr.ready(start); else start(hr && hr.data);
})();
