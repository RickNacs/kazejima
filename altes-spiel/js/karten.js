'use strict';
/* Welche Karte wird gespielt? Kazejima (die Insel) oder Miami. Hier stehen auch die Baupläne:
   STADT = Straßenraster der Stadtteile, MIAMI = Gelände, Flächen und Straßen von Miami. */
const KARTE = (() => {
  const KEY = 'kazejima-karte'; let id = 'insel';
  try { id = localStorage.getItem(KEY) || id; } catch (e) { } if (/^karte:/.test(window.name)) id = window.name.slice(6);
  let mit = null; const st = id.indexOf('|'); if (st > 0) { try { mit = JSON.parse(id.slice(st + 1)); } catch (e) { } id = id.slice(0, st); } // Fahrt über die Meeresbrücke, wenn es keinen Speicher gibt
  if (id !== 'miami') id = 'insel';
  return {
    id, miami: id === 'miami', mit, name: id === 'miami' ? 'Costa Brisa' : 'Kazejima',
    wechsel(neu, fahrt) { try { localStorage.setItem(KEY, neu); window.name = ''; if (localStorage.getItem(KEY) !== neu) throw 0; } catch (e) { window.name = 'karte:' + neu + (fahrt ? '|' + JSON.stringify(fahrt) : ''); } location.reload(); } // ohne Speicher merkt es sich das Fenster selbst
  };
})();

/* Die große Meeresbrücke: jede Karte hat eine Hälfte. raus = Richtung aufs Meer (x), tor = Mitte der Brücke, dort wechselt man die Karte.
   Die Insel liegt östlich vor Miami, die Fahrtrichtung bleibt darum auf beiden Seiten gleich. von = ab wie vielen Metern sie abhebt */
const MEERE = {
  insel: { raus: -1, tor: [-2700, 45], von: 21, pts: [[-642, 45], [-700, 45], [-790, 44], [-1100, 14], [-1500, -62], [-1900, -58], [-2280, 18], [-2500, 43], [-2620, 45], [-2700, 45], [-2900, 45], [-3120, 45]] },
  miami: { raus: 1, tor: [3240, -36], von: 18, pts: [[1119, -36], [1180, -36], [1300, -37], [1640, -84], [2040, -146], [2440, -122], [2820, -56], [3040, -38], [3150, -36], [3240, -36], [3440, -36], [3660, -36]] }
}, MEER = MEERE[KARTE.id], MEERSTRASSE = { name: 'meer', w: 13, kind: 'road', prio: 1, meer: MEER.von, lam: .01, pts: MEER.pts };

/* Straßenraster: 72 m von Kreuzung zu Kreuzung. Ein Stadtteil reicht von Kreuzung (i0, j0) bis (i1, j1) */
const STADT = (() => {
  const M = KARTE.miami, X0 = M ? -1404 : -140, Z0 = M ? -1404 : 206, y = M ? 4.5 : 7;
  const teile = M ? [
    { id: 'beach', i0: 32, j0: 4, i1: 35, j1: 30 }, { id: 'downtown', i0: 17, j0: 15, i1: 22, j1: 22 }, { id: 'brickell', i0: 17, j0: 24, i1: 22, j1: 29 },
    { id: 'midtown', i0: 17, j0: 7, i1: 22, j1: 13 }, { id: 'havana', i0: 8, j0: 16, i1: 15, j1: 22 }, { id: 'gables', i0: 8, j0: 24, i1: 15, j1: 31 }
  ] : [{ id: 'city', i0: 0, j0: 0, i1: 5, j1: 4 }];
  const X = i => X0 + i * 72, Z = j => Z0 + j * 72, bloecke = [], da = new Set();
  for (const t of teile) { t.x0 = X(t.i0) - 8; t.x1 = X(t.i1) + 8; t.z0 = Z(t.j0) - 8; t.z1 = Z(t.j1) + 8; for (let j = t.j0; j < t.j1; j++) for (let i = t.i0; i < t.i1; i++) { bloecke.push({ i, j, t: t.id, x: X(i) + 36, z: Z(j) + 36 }); da.add(i + '|' + j); } }
  return {
    X0, Z0, X, Z, BX: i => X(i) + 36, BZ: j => Z(j) + 36, Y: y, YS: y + .14, teile, bloecke, hat: (i, j) => da.has(i + '|' + j),
    teil: id => teile.find(t => t.id === id), abstand: (x, z) => Math.min(...teile.map(t => Math.hypot(Math.max(t.x0 - x, x - t.x1, 0), Math.max(t.z0 - z, z - t.z1, 0)))),
    /* nächste Straße im Raster eines Stadtteils */
    linie(t, x, z, yaw) { const i = clamp(Math.round((x - X0) / 72), t.i0, t.i1), j = clamp(Math.round((z - Z0) / 72), t.j0, t.j1), a = X(i), b = Z(j); return Math.abs(x - a) < Math.abs(z - b) ? { x: a, z: clamp(z, Z(t.j0), Z(t.j1)), y, yaw: Math.cos(yaw) > 0 ? 0 : Math.PI } : { x: clamp(x, X(t.i0), X(t.i1)), z: b, y, yaw: Math.sin(yaw) > 0 ? Math.PI / 2 : -Math.PI / 2 }; }
  };
})();

const MIAMI = !KARTE.miami ? null : (() => {
  const h = STADT.Y, HUGEL = { x: -600, z: 1205, h: 33, s: 74 }, KEY = { x: 640, z: 1130, a: 165, b: 235 }, INSELN = [[400, 50], [540, 52], [680, 50]];
  /* Küsten. Das Festland reicht von den Everglades im Westen bis an die Bucht, davor liegt Miami Beach */
  const ost = z => 262 + 14 * Math.sin(z * .0052 + 1) + 7 * Math.sin(z * .017), west = z => -1465 + 22 * Math.sin(z * .006) + 12 * Math.sin(z * .021 + 2), nord = x => -1508 + 14 * Math.sin(x * .007), sued = x => 1452 + 18 * Math.sin(x * .006 + 1) + 8 * Math.sin(x * .02);
  const strand = z => 1238 + 9 * Math.sin(z * .0065 + .6) + 4 * Math.sin(z * .023), fluss = x => 252 + 7 * Math.sin(x * .0105);
  const eck = (dx, dz, R) => { dx += R; dz += R; return (dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz)) - R; }; // Abstand zu einem Rechteck mit runden Ecken, außen positiv
  const SEEN = [[-830, -850, 62, 40], [-560, -800, 46, 34], [-420, -930, 34, 24], [-900, 760, 30, 44], [-300, 1150, 62, 42], [-120, 1330, 48, 32], [140, -1330, 44, 60], [-880, 1230, 54, 70]], sumpfK = (x, z) => smooth(-1032, -1092, x + 22 * noise2(z * .013, 4.5) + 9 * noise2(z * .045, x * .03));
  function lage(x, z) { // wie weit liegt die Stelle im Land? negativ = im Wasser. Dazu, welches Land es ist
    const w = noise2(x * .02, z * .02) * 5, g = 34 * noise2(x * .0062 + 3, z * .0062) * (1 - smooth(-1100, 60, x) * smooth(1250, 850, Math.abs(z))), m = -eck(Math.max(west(z) - x, x - ost(z)), Math.max(nord(x) - z, z - sued(x)), 170) + w + Math.max(-18, g); let b = m, l = 0;
    const s = -eck(Math.max(832 - x, x - strand(z)), Math.max(-1300 - z, z - 905), 110) + w * .4; if (s > b) { b = s; l = 1; }
    const kx = (x - KEY.x) / KEY.a, kz = (z - KEY.z) / KEY.b, k = (1 - Math.hypot(kx, kz)) * KEY.a + w + 26 * noise2(x * .011, z * .011 + 7); if (k > b) { b = k; l = 2; }
    for (const [ix, r] of INSELN) { const v = r - Math.hypot(x - ix, z + 252); if (v > b) { b = v; l = 3; } } return [b, l];
  }
  function baseH(x, z) {
    const [d, l] = lage(x, z); if (d < 0) return Math.max(lerp(-8, -14, smooth(1000, 1400, x)), d * lerp(.13, .055, smooth(1040, 1230, x)));
    if (l === 1) { const e = strand(z) - x; return e < 104 ? h * Math.pow(clamp(e / 104, 0, 1), .85) : h * smooth(0, 34, d); } // breiter flacher Strand zum Meer hin
    if (l === 2) return h * Math.pow(smooth(0, 70, d), .8) + .5 * fbm(x * .02, z * .02, 2) * smooth(40, 90, d);
    if (l === 3) return h * smooth(0, 24, d);
    let y = h * smooth(0, 34, d) + (.5 + .9 * fbm(x * .008 + 5, z * .008, 3)) * smooth(60, 160, d) * .7;
    y += HUGEL.h * Math.exp(-((x - HUGEL.x) ** 2 + (z - HUGEL.z) ** 2) / (2 * HUGEL.s * HUGEL.s));
    for (const [a, b, c, e] of SEEN) { const q = Math.hypot((x - a) / c, (z - b) / e) + .12 * noise2(x * .03, z * .03); if (q < 1.5) y = lerp(-2.6, y, smooth(.72, 1.35, q)); }
    const su = sumpfK(x, z); if (su > 0) y = lerp(y, Math.max(-.6, .62 + 2.1 * fbm(x * .0125 + 9, z * .0125 - 4, 3)) * smooth(0, 30, d), su); // Sumpf mit flachen Tümpeln
    if (x > -1090) { const f = Math.abs(z - fluss(x)); if (f < 40) y = lerp(-4.2, y, smooth(12, 34, f)); }
    return y;
  }
  const R = (id, x, z, hw, hd, o) => Object.assign({ id, x, z, hw, hd, h, m: 30, surf: 1 }, o);
  const AREAS = [
    ...STADT.teile.map(t => R(t.id, (t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, (t.x1 - t.x0) / 2, (t.z1 - t.z0) / 2, { gitter: t, f: '#f2efe6', m: t.id === 'beach' ? 26 : 36 })),
    R('s1', -252, STADT.Z(18), 64, 8, { m: 20, f: '#fffdf6' }), R('s2', -252, STADT.Z(21), 64, 8, { m: 20, f: '#fffdf6' }), R('s3', -252, STADT.Z(26), 64, 8, { m: 20, f: '#fffdf6' }), // Querstraßen unter der Hochstraße
    R('runway', -640, -590, 300, 22, { f: '#8d9095' }), R('apron', -620, -490, 190, 44, { f: '#a5a7aa' }), R('port', 560, 262, 140, 60, { m: 15, f: '#b9bcc0' }), R('station', -1122, 60, 27, 17, { h: 2.4, m: 20, f: '#d8c69c' }),
    R('field', -430, -1265, 58, 40, { h: h + .1, m: 46, surf: 0, f: '#5ea846' }), { id: 'summit', x: HUGEL.x, z: HUGEL.z, r: 17, h: h + 31, m: 20, surf: 0 }, R('leucht', 632, 1296, 24, 18, { m: 26, surf: 0 }), R('villa', 128, 1010, 62, 50, { surf: 0, m: 30 })
  ];
  const spirale = () => { const p = [[-742, 934], [-752, 985], [-764, 1040]]; for (let i = 0; i <= 26; i++) { const t = i / 26, a = -2.42 - t * 9.2, q = lerp(178, 15, Math.pow(t, .92)); p.push([HUGEL.x + Math.cos(a) * q, HUGEL.z + Math.sin(a) * q]); } return p; };
  const gerade = (x0, z0, x1, z1, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)]);
  const strassen = [
    { name: 'track', w: 14, kind: 'track', prio: 3, closed: true, lam: .003, blend: 18, pts: [[-700, -1119], [-560, -1114], [-400, -1114], [-240, -1114], [-90, -1119], [12, -1150], [44, -1220], [2, -1288], [-80, -1290], [-132, -1240], [-205, -1226], [-258, -1284], [-250, -1370], [-312, -1428], [-430, -1440], [-560, -1424], [-618, -1366], [-602, -1288], [-664, -1228], [-758, -1258], [-800, -1348], [-872, -1378], [-930, -1308], [-918, -1200], [-830, -1134]] },
    { name: 'ring', w: 13, kind: 'road', prio: 3, closed: true, bridge: true, deck: 8.6, buckel: 7, lam: .004, pts: [[180, 684], ...gerade(180, 600, 180, 210, 6), [184, 150], [208, 117], [255, 108], ...gerade(340, 107, 800, 107, 5), [852, 104], [886, 84], [899, 44], ...gerade(900, -20, 900, -960, 9), [897, -1008], [878, -1034], [836, -1044], ...gerade(760, -1045, 340, -1045, 5), ...gerade(240, -1044, -880, -1044, 9), [-950, -1030], [-990, -985], [-1000, -920], ...gerade(-1000, -820, -1000, 780, 14), [-990, 860], [-950, 912], [-880, 932], ...gerade(-800, 934, -80, 930, 7), [40, 918], [120, 885], [164, 830], [178, 762]] },
    { name: 'hoch', w: 14, kind: 'road', prio: 2, viadukt: [-850, 770], deck: 12.2, lam: .006, pts: gerade(-252, -1041, -252, 928, 20) },
    { name: 'wyn', w: 11, kind: 'road', prio: 1, pts: gerade(36, -903, 36, -1041, 3) }, { name: 'mid1', w: 11, kind: 'road', prio: 1, pts: gerade(-36, -463, -36, -329, 3) }, { name: 'mid2', w: 11, kind: 'road', prio: 1, pts: gerade(180, -463, 180, -329, 3) },
    ...[[19, 'fluss1'], [10, 'fluss2'], [14, 'fluss3']].map(([i, name]) => ({ name, w: 11, kind: 'road', prio: 1, bridge: true, deck: 8.2, rampe: 9, lam: .008, pts: gerade(STADT.X(i), 183, STADT.X(i), 321, 3) })),
    { name: 'venedig', w: 11, kind: 'road', prio: 1, bridge: true, deck: 7.4, rampe: 10, lam: .008, pts: gerade(183, -252, 897, -252, 10) },
    { name: 'hafen', w: 12, kind: 'road', prio: 1, bridge: true, deck: 9.5, rampe: 14, lam: .006, pts: [[182, 180], [232, 184], [300, 205], [360, 232], [424, 250]] },
    { name: 'flughafen', w: 11, kind: 'road', prio: 1, pts: gerade(-612, -255, -612, -450, 3) }, { name: 'west', w: 11, kind: 'road', prio: 1, pts: gerade(-831, -36, -997, -36, 3) }, { name: 'gables', w: 11, kind: 'road', prio: 1, pts: gerade(-831, 612, -997, 612, 3) }, { name: 'sued', w: 11, kind: 'road', prio: 1, pts: gerade(-540, 831, -540, 931, 2) },
    { name: 'glades', w: 9, kind: 'plain', prio: 1, verge: 3, blend: 9, pts: [[-1003, 60], [-1060, 61], [-1145, 60], [-1215, 84], [-1298, 40], [-1344, -80], [-1312, -216], [-1210, -304], [-1100, -330], [-1003, -330]] },
    { name: 'key', w: 11, kind: 'road', prio: 1, bridge: true, deck: 9, rampe: 16, lam: .005, pts: [[173, 800], [260, 826], [380, 880], [490, 962], [572, 1034], [630, 1110], [648, 1190], [636, 1284]] },
    MEERSTRASSE, { name: 'huegel', w: 9.5, kind: 'berg', prio: 1, lam: .02, verge: 3.5, blend: 14, pts: spirale() },
    { name: 'renn', w: 11, kind: 'road', prio: 1, pts: gerade(-150, -1047, -150, -1112, 2) }, { name: 'stadion', w: 9, kind: 'plain', prio: 1, pts: gerade(-430, -1118, -430, -1222, 3) }, { name: 'villa', w: 9, kind: 'plain', prio: 1, pts: [[70, 911], [84, 950], [100, 968]] },
    // Drift-Runde: außen um die ganze Karte. Im Meer eine flache Brücke, durch den Sumpf ein niedriger Damm. nass = ab welcher Tiefe eine Brücke nötig ist
    { name: 'drift', w: 16, kind: 'track', prio: .5, closed: true, bridge: true, deck: 4.7, rampe: 12, nass: -1, tief: 1.7, lam: .006, verge: 3.5, blend: 14, pts: [[960,-1225],[1070,-1225],[1190,-1212],[1275,-1140],[1335,-1040],[1370,-960],[1335,-870],[1296,-790],[1330,-705],[1378,-620],[1345,-530],[1300,-450],[1335,-360],[1372,-280],[1345,-190],[1308,-110],[1306,-36],[1338,50],[1380,130],[1345,220],[1300,300],[1335,390],[1380,470],[1345,560],[1300,640],[1335,730],[1320,820],[1240,868],[1140,842],[1040,832],[950,862],[925,945],[985,1015],[985,1105],[900,1150],[868,1230],[880,1320],[815,1392],[715,1412],[610,1440],[500,1412],[440,1335],[350,1318],[290,1385],[200,1425],[100,1410],[40,1352],[-40,1392],[-140,1405],[-215,1345],[-300,1298],[-380,1345],[-450,1408],[-560,1412],[-680,1408],[-790,1395],[-890,1385],[-985,1392],[-1052,1330],[-1030,1235],[-1080,1150],[-1180,1140],[-1270,1190],[-1360,1160],[-1392,1070],[-1340,990],[-1240,985],[-1140,985],[-1072,925],[-1095,835],[-1190,800],[-1290,812],[-1380,770],[-1396,670],[-1325,600],[-1220,595],[-1115,565],[-1072,485],[-1130,420],[-1230,425],[-1330,420],[-1398,350],[-1385,255],[-1350,170],[-1392,85],[-1412,-10],[-1395,-110],[-1410,-210],[-1392,-310],[-1320,-385],[-1220,-405],[-1115,-420],[-1066,-495],[-1115,-575],[-1215,-585],[-1320,-590],[-1392,-660],[-1375,-755],[-1290,-805],[-1185,-795],[-1090,-820],[-1062,-910],[-1130,-985],[-1235,-985],[-1335,-1015],[-1390,-1100],[-1350,-1195],[-1250,-1225],[-1145,-1210],[-1062,-1260],[-1055,-1360],[-985,-1445],[-880,-1478],[-770,-1462],[-660,-1484],[-540,-1484],[-420,-1488],[-300,-1480],[-190,-1462],[-90,-1482],[10,-1468],[110,-1420],[205,-1440],[290,-1490],[385,-1455],[430,-1370],[510,-1310],[605,-1350],[680,-1410],[775,-1380],[830,-1290],[880,-1232]] },
    { name: 'driftN', w: 11, kind: 'road', prio: 1, pts: [[STADT.X(33), -1114], [STADT.X(33), -1165], [STADT.X(33), -1226]] }, { name: 'driftO', w: 11, kind: 'road', prio: 1, pts: [[STADT.X(33), 754], [STADT.X(33), 800], [STADT.X(33), 851]] },
    { name: 'driftS', w: 11, kind: 'road', prio: 1, pts: [[20, 921], [17, 1000], [26, 1120], [40, 1240], [44, 1352]] }, { name: 'driftW', w: 10, kind: 'plain', prio: 1, blend: 9, pts: [[-1341, -79], [-1370, -88], [-1402, -92]] }
  ];
  /* Holzrampen: [x, z, Richtung, Länge, Höhe]. Die am Fluss springen übers Wasser */
  const HOLZ = [[-108, 207, 0, 13, 3], [-540, 298, Math.PI, 13, 3], [1178, 610, Math.PI, 12, 2.4], [1176, -640, 0, 12, 2.4], [-1190, -60, 2.2, 11, 2.2], [-1250, 330, -.6, 11, 2.2], [-1120, 700, .4, 11, 2.2], [-250, 1130, -1.9, 12, 2.6], [-80, 1250, 1.1, 12, 2.6], [660, 980, .5, 11, 2.2], [-930, -760, .3, 12, 2.6], [-60, -1400, -1.57, 11, 2.2]];
  /* Farben des Bodens */
  const F = {}; function farbe(x, z, y, n1, n2, rd, pr) {
    if (!F.a) Object.assign(F, { g1: col('#7fb550'), g2: col('#5c9a3e'), g3: col('#a9ba5c'), s1: col('#f3e3bd'), s2: col('#dcc79a'), nass: col('#c2a878'), m1: col('#8a8f45'), m2: col('#5f7338'), schlamm: col('#5b5236'), gv: col('#b0a88f'), a: 1 });
    const [d, l] = lage(x, z), sumpf = l === 0 ? sumpfK(x, z) : 0;
    let c = mixCol(F.g1, F.g2, clamp(.5 + n1 * .95 + n2 * .25, 0, 1)); c = mixCol(c, F.g3, clamp(n2 * .7 - n1 * .5, 0, .75));
    if (sumpf > 0) { const m = mixCol(mixCol(F.m1, F.m2, clamp(.5 + n1 + n2 * .5, 0, 1)), F.schlamm, 1 - smooth(-.1, .7, y + n2 * .2)); c = mixCol(c, m, sumpf); }
    if (rd < 3) c = mixCol(c, F.gv, .5 * (1 - smooth(0, 3, rd)));
    const sand = l === 1 ? x > 1100 ? 1 - smooth(3.9, 4.35, y + n2 * .15) : 1 - smooth(1.6, 3, y + n2) : l === 2 ? 1 - smooth(2.6, 3.8, y + n2 * .5) : (1 - smooth(1.2, 2.6, y + n2 * .6)) * (1 - sumpf); c = mixCol(c, mixCol(F.s1, F.s2, clamp(.4 + n2 * .6, 0, 1)), sand * (Math.abs(z - fluss(x)) < 60 && l === 0 && x < 230 ? .25 : 1));
    if (y < .7 && !sumpf) c = mixCol(F.nass, c, smooth(-.1, .7, y)); return c;
  }
  const sand = (x, z, y) => x > 1100 ? y < 4.2 && x > 1126 : y < 2.6 && x > -1035;
  return { SEEN, sumpfK, HALF: 1560, HUGEL, KEY, INSELN, AREAS, baseH, lage, strand, ost, fluss, strassen, HOLZ, farbe, sand };
})();
