'use strict';
/* Die Autos: Form (aus Kurven aufgebaut), Fahrwerte, Lack und Kennzeichen */

const Cars = (() => {
  /* top = Mittellinie von oben, belt = Gürtellinie, half = halbe Breite, bot = Unterkante; jeweils [z, Wert], z = Fahrtrichtung */
  const SPECS = {
    skyline: {
      name: 'Sora', kanji: '空', info: 'Japan-Legende mit Allrad und Biturbo', stats: [90, 93, 93, 44],
      acc: 14.4, top: 70, grip: 19.8, brake: 24, turnR: 5.2, offGrip: .7, offTop: .56, mass: 1540, drift: 1.05, cyl: 6, idle: 900, tone: 1.06,
      L: 4.6, rw: .35, tw: .28, zf: 1.42, zr: -1.25, tr: 1.66, arch: .4, hood: [[.985, .45], [.955, .8], [.87, .94], [.63, .985]],
      topL: [[-2.3, .92], [-2.24, 1.01], [-1.75, 1.045], [-1.46, 1.065], [-.86, 1.33], [-.4, 1.385], [.1, 1.372], [.4, 1.29], [.98, 1.0], [1.5, .965], [2, .905], [2.2, .855], [2.3, .76]],
      belt: [[-2.3, .89], [-2, .975], [-1.2, .98], [-.4, .935], [.8, .92], [1.45, .915], [2, .87], [2.3, .74]],
      half: [[-2.3, .86], [-2.2, .91], [-1.3, .955], [-.6, .898], [.5, .898], [1.42, .95], [1.95, .925], [2.2, .885], [2.3, .82]],
      bot: [[-2.3, .38], [-2.1, .22], [2.1, .18], [2.3, .25]], roofW: [[-2.2, .64], [-1.4, .62], [-.5, .615], [.3, .655], [1, .78]],
      ws: [.95, .22], rwz: [-.88, -1.44], side: [.78, -1.24], pillar: [[-.34, -.44]], head: [], wing: 'sky', grille: 'sky',
      felge: { n: 5, c: [.5, .52, .55], lippe: [.66, .68, .7], o: [-.17, .17], b: .075 }
    },
    kitsune: {
      name: 'Kitsune', kanji: '狐', info: 'Leichtes 80er-Coupé, flink und wendig', stats: [73, 76, 84, 46],
      acc: 12.5, top: 65, grip: 17.4, brake: 22, turnR: 4.8, offGrip: .62, offTop: .5, mass: 980, drift: 1.5, cyl: 4, idle: 980, tone: 1.24,
      L: 4.24, rw: .318, tw: .24, zf: 1.27, zr: -1.18, tr: 1.53, arch: .365, panda: .47, hood: [[.984, .5], [.95, .84], [.87, .955], [.62, .99]],
      topL: [[-2.12, .86], [-2.05, .955], [-1.74, 1.0], [-1.2, 1.17], [-.8, 1.285], [-.42, 1.33], [.02, 1.325], [.26, 1.27], [.86, .935], [1.3, .895], [1.86, .84], [2.05, .79], [2.12, .72]],
      belt: [[-2.12, .82], [-1.9, .905], [-1.2, .9], [-.4, .87], [.7, .86], [1.4, .845], [1.92, .8], [2.12, .7]],
      half: [[-2.12, .78], [-2.02, .825], [-1.5, .85], [-.6, .838], [.4, .838], [1.3, .85], [1.9, .825], [2.04, .795], [2.12, .74]],
      bot: [[-2.12, .4], [-2, .24], [2, .21], [2.12, .3]], roofW: [[-2.1, .58], [-1.6, .6], [-.7, .575], [-.1, .585], [.3, .61], [.86, .72]],
      ws: [.86, .2], rwz: [-.84, -1.7], side: [.68, -1.36], pillar: [[-.32, -.41]], head: [], wing: 'ente', grille: 'kante',
      felge: { n: 8, c: [.03, .031, .034], lippe: [.74, .76, .78], o: [0], b: .14 }
    },
    tengu: {
      name: 'Tengu', kanji: '天狗', info: '90er-Turbo mit Riesenflügel', stats: [91, 90, 87, 38],
      acc: 13.6, top: 70.5, grip: 18.9, brake: 23.5, turnR: 5.4, offGrip: .62, offTop: .5, mass: 1500, drift: 1.12, cyl: 6, idle: 850, tone: .98,
      L: 4.6, rw: .35, tw: .29, zf: 1.42, zr: -1.3, tr: 1.68, arch: .4, hood: [[.975, .42], [.935, .75], [.84, .91], [.6, .97]],
      topL: [[-2.3, .9], [-2.2, 1.0], [-1.6, 1.045], [-1.4, 1.075], [-.8, 1.33], [-.38, 1.375], [.08, 1.362], [.36, 1.27], [.92, .985], [1.5, .945], [2, .87], [2.2, .8], [2.3, .7]],
      belt: [[-2.3, .86], [-2, .95], [-1.2, .96], [-.4, .915], [.7, .9], [1.4, .895], [2, .84], [2.3, .68]],
      half: [[-2.3, .85], [-2.15, .92], [-1.3, .985], [-.6, .92], [.5, .915], [1.42, .975], [1.9, .935], [2.15, .87], [2.3, .76]],
      bot: [[-2.3, .38], [-2.1, .22], [2.1, .19], [2.3, .27]], roofW: [[-2.2, .62], [-1.4, .6], [-.5, .6], [.3, .64], [.95, .76]],
      ws: [.92, .2], rwz: [-.82, -1.42], side: [.74, -1.12], pillar: [[-.28, -.39]], head: [], wing: 'theke', grille: 'maul',
      felge: { n: 6, c: [.5, .29, .09], lippe: [.56, .33, .1], o: [-.11, .11], b: .075 }
    },
    blitz: {
      name: 'Blitz', kanji: '稲妻', info: 'Flacher Sportwagen, klebt in der Kurve', stats: [92, 88, 90, 25],
      acc: 13.2, top: 71, grip: 19.5, brake: 24, turnR: 5.6, offGrip: .55, offTop: .45, mass: 1300, drift: .9, cyl: 8, idle: 950, tone: 1.12,
      L: 4.5, rw: .345, tw: .27, zf: 1.36, zr: -1.3, tr: 1.66, arch: .39,
      topL: [[-2.25, .8], [-2.1, .9], [-1.7, .95], [-1.1, 1.03], [-.6, 1.13], [-.2, 1.175], [.12, 1.15], [.6, .97], [1.02, .815], [1.5, .755], [1.95, .64], [2.18, .53], [2.25, .47]],
      belt: [[-2.25, .77], [-1.9, .85], [-1.3, .88], [-.6, .82], [.4, .785], [1, .78], [1.42, .765], [1.85, .65], [2.15, .53], [2.25, .46]],
      half: [[-2.25, .84], [-2.05, .93], [-1.5, .985], [-.9, .96], [-.2, .915], [.5, .91], [1.1, .95], [1.5, .95], [1.9, .87], [2.12, .74], [2.25, .58]],
      bot: [[-2.25, .36], [-1.95, .2], [2, .17], [2.25, .24]], roofW: [[-2.2, .5], [-1.5, .52], [-.2, .55], [.4, .6], [1.1, .7]],
      ws: [.98, .13], rwz: [-.62, -1.5], side: [.86, -1.02], pillar: [[-.42, -.5]], head: [[1.72, 2.06, 3.05, 4.5]], wing: 'gross', grille: 'flach'
    },
    donner: {
      name: 'Donner', kanji: '雷', info: 'Muscle-Car mit viel Kraft, driftet gern', stats: [86, 95, 72, 40],
      acc: 14.2, top: 69, grip: 17, brake: 21, turnR: 6, offGrip: .62, offTop: .52, mass: 1650, drift: 1.25, cyl: 8, idle: 720, tone: .82,
      L: 4.85, rw: .37, tw: .28, zf: 1.5, zr: -1.42, tr: 1.66, arch: .43,
      topL: [[-2.42, .92], [-2.3, .985], [-1.9, 1.01], [-1.55, 1.05], [-.95, 1.3], [-.5, 1.375], [0, 1.365], [.42, 1.19], [.78, 1.0], [1.3, .97], [2, .925], [2.3, .87], [2.42, .8]],
      belt: [[-2.42, .88], [-2, .945], [-1.3, .96], [-.6, .905], [.6, .9], [1.4, .905], [2.1, .87], [2.42, .78]],
      half: [[-2.42, .86], [-2.2, .93], [-1.5, .975], [-.7, .935], [.4, .925], [1.4, .96], [2, .94], [2.3, .89], [2.42, .82]],
      bot: [[-2.42, .38], [-2.1, .22], [2.15, .2], [2.42, .28]], roofW: [[-2.2, .6], [-1.3, .58], [-.4, .6], [.3, .64], [.9, .74]],
      ws: [.76, .06], rwz: [-.62, -1.5], side: [.62, -1.12], pillar: [[-.32, -.42]], head: [], wing: 'lippe', grille: 'breit', scoop: 1
    },
    flitzer: {
      name: 'Flitzer', kanji: '疾風', info: 'Kleiner Kompakter, superwendig', stats: [74, 80, 86, 48],
      acc: 12.4, top: 63, grip: 18.6, brake: 23, turnR: 4.7, offGrip: .66, offTop: .55, mass: 1050, drift: .85, cyl: 4, idle: 1000, tone: 1.3,
      L: 3.9, rw: .325, tw: .23, zf: 1.24, zr: -1.2, tr: 1.56, arch: .38,
      topL: [[-1.95, 1.02], [-1.9, 1.12], [-1.72, 1.36], [-1.45, 1.45], [-.8, 1.5], [-.2, 1.495], [.25, 1.42], [.72, 1.17], [1.02, 1.0], [1.4, .93], [1.75, .82], [1.9, .7], [1.95, .62]],
      belt: [[-1.95, .96], [-1.6, .985], [-.6, .95], [.6, .925], [1.1, .9], [1.6, .8], [1.88, .66], [1.95, .58]],
      half: [[-1.95, .77], [-1.8, .85], [-1.2, .89], [0, .87], [.9, .89], [1.35, .88], [1.7, .8], [1.88, .69], [1.95, .58]],
      bot: [[-1.95, .36], [-1.7, .22], [1.75, .2], [1.95, .28]], roofW: [[-1.95, .6], [-1.6, .61], [-.4, .62], [.4, .65], [1, .72]],
      ws: [1.0, .28], rwz: [-1.5, -1.9], side: [.88, -1.42], pillar: [[-.16, -.24], [-1.0, -1.1]], head: [[1.48, 1.82, 3.05, 5]], wing: 'dach', grille: 'klein'
    },
    brocken: {
      name: 'Brocken', kanji: '岩', info: 'Geländewagen, fährt überall durch', stats: [68, 76, 66, 95],
      acc: 12, top: 60, grip: 16, brake: 20, turnR: 5.6, offGrip: .95, offTop: .92, mass: 2200, drift: 1.05, cyl: 6, idle: 700, tone: .72,
      L: 4.55, rw: .46, tw: .32, zf: 1.42, zr: -1.36, tr: 1.7, arch: .54, lift: .14,
      topL: [[-2.2, 1.8], [-2.14, 1.86], [-1.6, 1.9], [-.4, 1.91], [.36, 1.88], [.5, 1.8], [.86, 1.32], [.98, 1.24], [1.5, 1.21], [2, 1.17], [2.2, 1.1], [2.26, 1.02]],
      belt: [[-2.2, 1.2], [-1, 1.2], [.6, 1.18], [1.2, 1.16], [2, 1.12], [2.2, 1.05], [2.26, .98]],
      half: [[-2.2, .89], [-2.1, .935], [-1, .95], [.6, .95], [1.5, .95], [2.05, .93], [2.2, .88], [2.26, .82]],
      bot: [[-2.2, .5], [-1.9, .44], [2, .44], [2.26, .54]], roofW: [[-2.2, .77], [-1, .79], [.4, .79], [1, .84]],
      ws: [.95, .46], rwz: [0, 0], side: [.84, -2.02], pillar: [[-.1, -.2], [-1.16, -1.27]], head: [], wing: '', grille: 'gross', rack: 1, clad: 1, spiegel: [.1, .115, .13, 4.5]
    },
    oni: {
      name: 'Oni', kanji: '鬼', info: 'Drift-Auto: geht mit Lenken und Gas von selbst quer', stats: [80, 86, 82, 36],
      acc: 13.6, top: 66, grip: 18, brake: 22.5, turnR: 4.8, offGrip: .62, offTop: .5, mass: 1240, drift: 1.9, quer: 1, cyl: 6, idle: 980, tone: 1.12,
      L: 4.4, rw: .335, tw: .3, zf: 1.32, zr: -1.22, tr: 1.74, arch: .385, breit: 1, sturz: .075, einschlag: .6, hood: [[.98, .42], [.94, .76], [.85, .92], [.61, .975]],
      topL: [[-2.2, .84], [-2.12, .95], [-1.75, .985], [-1.38, 1.04], [-.82, 1.235], [-.42, 1.285], [.05, 1.275], [.34, 1.19], [.94, .925], [1.4, .87], [1.85, .775], [2.08, .69], [2.2, .6]],
      belt: [[-2.2, .8], [-1.95, .9], [-1.2, .905], [-.4, .86], [.7, .845], [1.35, .83], [1.85, .735], [2.1, .65], [2.2, .57]],
      half: [[-2.2, .82], [-2.08, .88], [-1.4, .9], [-.6, .868], [.4, .868], [1.3, .895], [1.85, .885], [2.06, .84], [2.2, .74]],
      bot: [[-2.2, .36], [-2.05, .2], [2.05, .17], [2.2, .22]], roofW: [[-2.2, .6], [-1.4, .58], [-.5, .575], [.3, .62], [.94, .74]],
      ws: [.9, .2], rwz: [-.8, -1.42], side: [.72, -1.2], pillar: [[-.3, -.4]], head: [], wing: 'oni', grille: 'oni',
      felge: { n: 6, c: [.84, .84, .82], lippe: [.74, .76, .78], o: [-.1, .1], b: .08 }
    },
    /* Versteckte Klassiker: stehen in alten Scheunen und Garagen (fund = auf welcher Karte) */
    hako: {
      name: 'Hako', kanji: '箱', info: 'Kantiges 70er-Coupé, liebt Landstraßen', stats: [84, 85, 83, 42], fund: 'insel',
      acc: 13.3, top: 67.5, grip: 18.2, brake: 22, turnR: 5, offGrip: .66, offTop: .54, mass: 1100, drift: 1.3, cyl: 6, idle: 900, tone: 1.02,
      L: 4.33, rw: .325, tw: .24, zf: 1.3, zr: -1.2, tr: 1.56, arch: .375, flare: [.05, .13], hood: [[.99, .5], [.965, .9], [.88, .975], [.62, .99]],
      topL: [[-2.16, .84], [-2.12, .93], [-1.6, .965], [-1.28, 1.0], [-.86, 1.27], [-.46, 1.335], [.08, 1.33], [.3, 1.27], [.74, .965], [1.2, .945], [1.9, .91], [2.1, .885], [2.16, .84]],
      belt: [[-2.16, .82], [-1.9, .9], [-1.1, .905], [-.4, .885], [.7, .89], [1.4, .885], [1.95, .865], [2.16, .82]],
      half: [[-2.16, .79], [-2.05, .82], [-1.5, .835], [-.6, .825], [.4, .825], [1.3, .83], [1.95, .82], [2.16, .8]],
      bot: [[-2.16, .4], [-2, .26], [2, .24], [2.16, .36]], roofW: [[-2.1, .6], [-1.4, .59], [-.6, .59], [-.1, .6], [.3, .62], [.74, .7]],
      ws: [.74, .24], rwz: [-.88, -1.27], side: [.58, -1.16], pillar: [[-.36, -.44]], head: [], wing: 'hako', grille: 'hako', chrom: 1,
      felge: { n: 8, c: [.05, .052, .056], lippe: [.78, .8, .82], o: [0], b: .13 }
    },
    kabuto: {
      name: 'Kabuto', kanji: '兜', info: 'Kleiner runder Oldtimer, fährt auch über Wiesen', stats: [58, 68, 72, 78], fund: 'insel',
      acc: 11.2, top: 56, grip: 17.4, brake: 21, turnR: 4.4, offGrip: .86, offTop: .8, mass: 820, drift: 1.1, cyl: 4, idle: 820, tone: .88,
      L: 3.95, rw: .34, tw: .2, zf: 1.2, zr: -1.18, tr: 1.52, arch: .385, flare: [.15, .16], hood: [[.93, .5], [.8, .8], [.66, .92], [.46, .98]],
      topL: [[-1.97, .5], [-1.9, .72], [-1.7, .93], [-1.35, 1.15], [-.9, 1.38], [-.4, 1.49], [.05, 1.47], [.36, 1.34], [.66, 1.04], [1.1, .97], [1.5, .86], [1.78, .7], [1.92, .55], [1.97, .45]],
      belt: [[-1.97, .45], [-1.85, .62], [-1.5, .8], [-.9, .9], [0, .92], [.7, .9], [1.2, .82], [1.65, .68], [1.9, .5], [1.97, .4]],
      half: [[-1.97, .4], [-1.85, .56], [-1.55, .66], [-1, .7], [0, .72], [.8, .7], [1.4, .64], [1.75, .56], [1.92, .46], [1.97, .36]],
      bot: [[-1.97, .36], [-1.7, .26], [1.7, .26], [1.97, .34]], roofW: [[-1.9, .3], [-1.5, .44], [-.9, .53], [-.2, .555], [.4, .56], [.7, .58]],
      ws: [.64, .3], rwz: [-.92, -1.3], side: [.5, -1.0], pillar: [[-.3, -.38]], head: [], wing: '', grille: 'kabuto', chrom: 1, spiegel: [.075, .06, .06, 2.2],
      felge: { n: 5, c: [.86, .82, .7], lippe: [.8, .82, .84], o: [0], b: .5 }, weisswand: 1
    },
    flamingo: {
      name: 'Flamingo', kanji: '紅鶴', info: '50er-Straßenkreuzer mit Heckflossen und viel Chrom', stats: [76, 88, 64, 44], fund: 'miami',
      acc: 13, top: 64, grip: 16.6, brake: 20, turnR: 6.1, offGrip: .66, offTop: .55, mass: 1900, drift: 1.35, cyl: 8, idle: 640, tone: .74,
      L: 5.3, rw: .355, tw: .23, zf: 1.62, zr: -1.52, tr: 1.68, arch: .4, panda: .5, streif: '#f7f3e8', flare: [.012, .16], hood: [[.99, .5], [.96, .86], [.84, .92], [.58, .96]],
      topL: [[-2.65, .8], [-2.58, .9], [-2.2, .93], [-1.4, .97], [-1.05, 1.1], [-.66, 1.33], [-.2, 1.39], [.2, 1.385], [.44, 1.31], [.78, 1.01], [1.3, .985], [2.1, .95], [2.5, .9], [2.65, .8]],
      belt: [[-2.65, .78], [-2.2, .9], [-1.2, .915], [0, .905], [1.2, .905], [2.1, .885], [2.5, .85], [2.65, .77]],
      half: [[-2.65, .86], [-2.4, .92], [-1.5, .945], [-.4, .93], [.8, .935], [1.7, .945], [2.4, .92], [2.65, .86]],
      bot: [[-2.65, .42], [-2.4, .28], [2.4, .26], [2.65, .38]], roofW: [[-2.6, .6], [-1.4, .6], [-.6, .62], [.2, .66], [.8, .76]],
      ws: [.78, .38], rwz: [-.68, -1.12], side: [.66, -.98], pillar: [[-.26, -.31]], head: [], wing: 'flossen', grille: 'flamingo', chrom: 1,
      felge: { n: 12, c: [.72, .74, .76], lippe: [.82, .84, .86], o: [0], b: .1 }, weisswand: 1
    },
    corsario: {
      name: 'Corsario', kanji: '海賊', info: 'Flacher 70er-Keil, sehr schnell und klebt am Boden', stats: [95, 91, 90, 22], fund: 'miami',
      acc: 13.9, top: 72, grip: 19.4, brake: 23.5, turnR: 5.7, offGrip: .52, offTop: .43, mass: 1350, drift: 1, cyl: 12, idle: 980, tone: 1.18,
      L: 4.3, rw: .335, tw: .3, zf: 1.3, zr: -1.2, tr: 1.74, arch: .38, flare: [.06, .1], hood: [[.985, .5], [.95, .86], [.86, .96], [.6, .985]],
      topL: [[-2.15, .84], [-2.1, .93], [-1.7, .97], [-1.0, 1.04], [-.5, 1.085], [-.1, 1.095], [.12, 1.07], [1.05, .74], [1.6, .64], [2.05, .52], [2.15, .46]],
      belt: [[-2.15, .8], [-1.8, .86], [-1.1, .84], [-.3, .79], [.6, .74], [1.3, .7], [1.8, .58], [2.15, .44]],
      half: [[-2.15, .9], [-1.9, .945], [-1.2, .95], [-.4, .92], [.5, .895], [1.3, .89], [1.9, .85], [2.15, .8]],
      bot: [[-2.15, .4], [-1.95, .22], [2, .19], [2.15, .27]], roofW: [[-2.1, .74], [-1.2, .6], [-.3, .55], [.2, .57], [1.05, .72]],
      ws: [1.03, .16], rwz: [-.56, -.58], side: [.86, -.7], pillar: [[-.34, -.4]], head: [], wing: '', grille: 'keil',
      felge: { n: 5, c: [.72, .6, .3], lippe: [.78, .66, .36], o: [0], b: .3 }
    },
    kei: {
      name: 'Kei', info: '', stats: [30, 30, 30, 30], traffic: 1, van: 1,
      acc: 7, top: 36, grip: 13, brake: 15, turnR: 4.6, offGrip: .6, offTop: .5, mass: 850, drift: 1, cyl: 3, idle: 950, tone: 1.35,
      L: 3.4, rw: .275, tw: .18, zf: 1.16, zr: -1.08, tr: 1.3, arch: .33, hood: [[.98, .4], [.94, .75], [.85, .92], [.6, .98]],
      topL: [[-1.7, 1.74], [-1.65, 1.82], [-1.2, 1.87], [.62, 1.87], [.86, 1.8], [1.4, 1.14], [1.55, 1.02], [1.66, .88], [1.7, .8]],
      belt: [[-1.7, 1.02], [0, 1.02], [1.2, 1.0], [1.52, .94], [1.7, .76]],
      half: [[-1.7, .69], [-1.62, .73], [-1, .742], [1, .742], [1.44, .725], [1.62, .68], [1.7, .61]],
      bot: [[-1.7, .34], [-1.55, .24], [1.55, .22], [1.7, .3]], roofW: [[-1.7, .64], [0, .655], [.9, .66], [1.44, .67]],
      ws: [1.42, .9], rwz: [0, 0], side: [1.16, -1.5], pillar: [[.42, .34], [-.62, -.7]], head: [[1.5, 1.64, 2.2, 3.4]], wing: '', grille: 'klein',
      felge: { n: 5, c: [.5, .52, .55], o: [0], b: .24 }
    },
    bulli: {
      name: 'Bulli', info: '', stats: [40, 40, 40, 40], traffic: 1, van: 1,
      acc: 8, top: 42, grip: 14, brake: 16, turnR: 6, offGrip: .6, offTop: .5, mass: 1900, drift: 1, cyl: 4, idle: 800, tone: .9,
      L: 4.6, rw: .35, tw: .23, zf: 1.4, zr: -1.36, tr: 1.62, arch: .41,
      topL: [[-2.3, 1.86], [-2.22, 1.95], [-1.6, 2.0], [0, 2.02], [1.1, 1.98], [1.42, 1.86], [1.95, 1.24], [2.12, 1.1], [2.25, .96], [2.3, .88]],
      belt: [[-2.3, 1.12], [0, 1.12], [1.5, 1.1], [2.05, 1.02], [2.25, .9], [2.3, .8]],
      half: [[-2.3, .87], [-2.18, .93], [-1, .95], [1.2, .95], [1.9, .91], [2.18, .83], [2.3, .72]],
      bot: [[-2.3, .36], [-2.1, .24], [2.1, .22], [2.3, .3]], roofW: [[-2.3, .74], [0, .77], [1.4, .78], [2.1, .8]],
      ws: [2.0, 1.4], rwz: [0, 0], side: [1.72, -2.05], pillar: [[.86, .76], [-.4, -.5], [-1.3, -1.38]], head: [[2.02, 2.2, 2.2, 3.6]], wing: '', grille: 'klein', twoTone: 1
    }
  };
  const ORDER = ['skyline', 'kitsune', 'tengu', 'blitz', 'donner', 'flitzer', 'brocken', 'oni', 'hako', 'kabuto', 'flamingo', 'corsario'], PARK = ['kei', 'flitzer', 'kitsune', 'brocken', 'kei', 'tengu', 'donner', 'kei', 'blitz'];
  const RAUCH = [['Weiß', '', '#f4f5f8', null], ['Pink', 'pink', '#ff4fa3', [1, .2, .52]], ['Blau', 'blau', '#3b8dff', [.1, .4, 1]], ['Grün', 'gruen', '#3fdc62', [.12, .85, .25]]]; // Reifenrauch: Name, Kürzel, Farbe im Menü, Farbe der Wolken
  const NEON = [['Aus', ''], ['Pink', '#ff2f8e'], ['Türkis', '#10d8ff'], ['Lila', '#9a40ff'], ['Grün', '#35ff58'], ['Orange', '#ff6a10']]; // Licht unter dem Auto
  const PAINT = [['Feuerrot', '#d11f1a'], ['Sonnengelb', '#ffbe00'], ['Ozeanblau', '#0b5fc4'], ['Giftgrün', '#4fae1c'], ['Orange', '#f05a0c'], ['Türkis', '#0f9f9a'], ['Weiß', '#eef0ee'], ['Silber', '#9aa5ae'], ['Schwarz', '#15171b'], ['Himbeer', '#c2185b'], ['Kirschblüte', '#f59dbd']];

  /* ---------- Tuning: Leistung in Stufen 0 bis 3, Optik als Auswahl ---------- */
  const LEISTUNG = [['motor', 'Motor', 'Mehr Kraft und Höchsttempo'], ['turbo', 'Turbolader', 'Schiebt stärker aus der Kurve'], ['reifen', 'Reifen', 'Mehr Halt in jeder Kurve'], ['fahrwerk', 'Fahrwerk', 'Lenkt schneller und enger ein'], ['bremsen', 'Bremsen', 'Kürzerer Bremsweg'], ['nitro', 'Nitro', 'Hält länger und schiebt mehr']];
  const RAD = [null, { n: 5, o: [0], b: .22 }, { n: 5, o: [-.13, .13], b: .085 }, { n: 14, o: [0], b: .06 }, { n: 3, o: [0], b: .42 }, { n: 7, o: [-.1, .1], b: .05 }], RADF = [null, [.62, .64, .67], [.02, .021, .024], [.62, .38, .07], [.85, .85, .83], [.62, .03, .02], [.3, .16, .07]];
  const OPTIK = [['kit', 'Bodykit', ['Serie', 'Sport', 'Breitbau']], ['spoiler', 'Spoiler', ['Serie', 'Ohne', 'Lippe', 'Sport', 'Rennflügel', 'Riesig']], ['felge', 'Felgen', ['Serie', 'Fünfstern', 'Doppelspeiche', 'Vielspeiche', 'Dreistern', 'Feinspeiche']], ['felgf', 'Felgenfarbe', ['Serie', 'Silber', 'Schwarz', 'Gold', 'Weiß', 'Rot', 'Bronze']], ['tief', 'Tieferlegen', ['Serie', 'Tief', 'Tiefer', 'Am Boden']], ['auspuff', 'Auspuff', ['Serie', 'Sport', 'Rennanlage']], ['lack', 'Lack', ['Glanz', 'Metallic', 'Matt', 'Perleffekt', 'Chrom']]];
  const teil = t => { const o = {}; for (const [k] of LEISTUNG) o[k] = clamp((t && t[k]) | 0, 0, 3); for (const [k, , l] of OPTIK) o[k] = clamp((t && t[k]) | 0, 0, l.length - 1); return o; };
  function tuned(id, t) { // Fahrwerte mit eingebauten Teilen
    const S = SPECS[id], q = teil(t), p = Object.assign({}, S); p.acc *= 1 + .06 * q.motor + .05 * q.turbo; p.top *= 1 + .025 * q.motor + .012 * q.turbo; p.grip *= 1 + .05 * q.reifen; p.offGrip = Math.min(1, p.offGrip + .02 * q.reifen); p.turnR *= 1 - .035 * q.fahrwerk; p.lenk = 1 + .1 * q.fahrwerk; p.grip *= 1 + .015 * q.fahrwerk; p.brake *= 1 + .1 * q.bremsen; p.nVerb = .3 * (1 - .15 * q.nitro); p.nKraft = 9 + 1.6 * q.nitro; return p;
  }
  function werte(id, t) { const q = teil(t), s = SPECS[id].stats; return [s[0] + q.motor * 3 + q.turbo * 1.5 + q.nitro, s[1] + q.motor * 4 + q.turbo * 3, s[2] + q.reifen * 4 + q.fahrwerk * 2.5 + q.bremsen * 1.5, s[3] + q.reifen * 2].map(v => Math.min(100, v / 1.22)); }

  const cache = {};
  function shellFn(S, kit = 0) {
    const fw = S.flare ? S.flare[0] + (kit > 1 ? .06 : 0) : S.breit ? kit > 1 ? .115 : .085 : kit > 1 ? .095 : .028, fb = S.flare ? S.flare[1] : S.breit ? .25 : kit > 1 ? .22 : .16;
    const top = curve(S.topL), belt = curve(S.belt), half = curve(S.half), bot = curve(S.bot), rw = curve(S.roofW), lift = S.lift || 0;
    const HOOD = S.hood || [[.95, .34], [.87, .62], [.74, .82], [.56, .93]];
    return (z) => {
      let w = half(z), y0 = bot(z); for (const a of [S.zf, S.zr]) { const d = Math.abs(z - a); w += fw * Math.exp(-(d * d) / fb); if (d < S.arch) y0 = Math.max(y0, S.rw + Math.sqrt(S.arch * S.arch - d * d)); }
      const yt = top(z), yb = Math.max(belt(z), y0 + .05), c = smooth(.07, .26, yt - yb), wr = Math.min(rw(z), w - .1), q = [[w - .045, y0], [w - .008, S.panda ? Math.max(y0 + .012, Math.min(S.panda, lerp(y0, yb, .6))) : lerp(y0, yb, .32)], [w, lerp(y0, yb, .68)], [w - .024, yb]];
      const cab = [[w - .07, yb + .022], [lerp(w - .07, wr, .84), lerp(yb, yt, .8)], [wr + .005, lerp(yb, yt, .925)], [wr * .86, yt - .014]];
      for (let i = 0; i < 4; i++) q.push([lerp(w * HOOD[i][0], cab[i][0], c), lerp(lerp(yb, yt, HOOD[i][1]), cab[i][1], c)]);
      q.push([Math.min(.27, q[7][0] * .8), yt - .003], [0, yt]); return q;
    };
  }
  /* Punkt auf der Karosserie: z längs, u um den Querschnitt (0 Schweller ... 9 Dachmitte) */
  const at = (f, z, u) => { const r = f(z), i = Math.min(8, Math.floor(u)), t = u - i; return [lerp(r[i][0], r[i + 1][0], t), lerp(r[i][1], r[i + 1][1], t), z]; };

  function geometry(id, tune) {
    const Q = teil(tune), key = [id, Q.kit, Q.spoiler, Q.auspuff].join('|'); if (cache[key]) return cache[key];
    const S = SPECS[id], f = shellFn(S, Q.kit), h = S.L / 2, z0 = S.topL[0][0], z1 = S.topL[S.topL.length - 1][0], paint = new Mesher(), part = new Mesher(), hl = new Mesher(), tl = new Mesher(), alt = new Mesher();
    const BLK = [.012, .013, .015], TRIM = [.03, .032, .035], CHR = [.62, .64, .66], GLS = [.008, .012, .016];
    // Querschnitte: rund um Radkästen und Scheibenkanten dichter
    const zs = new Set(); const add = v => { if (v >= z0 && v <= z1) zs.add(+v.toFixed(4)); };
    for (let i = 0; i <= 46; i++) add(lerp(z0, z1, i / 46)); for (const a of [S.zf, S.zr]) for (let i = 0; i <= 22; i++) add(a - S.arch * Math.cos(i / 22 * Math.PI) * .9999); for (const a of [S.zf, S.zr]) for (const q of [1, -1]) add(a + q * (S.arch + .006));
    for (const p of S.topL) add(p[0]); for (const v of [...S.ws, ...S.rwz, ...S.side, ...S.pillar.flat()]) add(v);
    const Z = [...zs].sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > .004), R = Z.map(f), inr = (v, a, b) => v > Math.min(a, b) && v < Math.max(a, b);
    // Flächen nach Material sortieren, Normalen je Streifen geglättet
    const nrm = (i, j, s) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(R.length - 1, i + 1)], dz = Z[Math.min(R.length - 1, i + 1)] - Z[Math.max(0, i - 1)]; return [a, b, dz]; };
    // Folie für Aufkleber: dieselben Flächen wie der Lack, mit eigenen Bildkoordinaten (Seiten von der Seite, der Rest von oben gesehen)
    const kl = new Mesher(), wM = Math.max(...R.map(r => r[2][0])), kF = { z0, z1, y0: Math.min(...R.map(r => r[0][1])), y1: Math.max(...R.map(r => r[3][1])), W: 2 * wM + .02, zf: S.zf, zr: S.zr, arch: S.arch, tuer: (S.side[0] + S.side[1]) / 2, haube: [z1, Math.max(...S.ws)], dach: [Math.min(...S.ws), S.rwz[0] || S.rwz[1] ? Math.max(...S.rwz) : z0] }; { const r = f(kF.tuer); kF.unten = r[0][1]; kF.oben = r[3][1]; kF.umriss = R.map((r, i) => [Z[i], r[0][1], r[3][1]]); }
    const kH = kF.y1 - kF.y0, kG = 2 * kH + kF.W, kuv = (x, y, z, j, s) => j < 3 ? [s > 0 ? (z1 - z) / (z1 - z0) : (z - z0) / (z1 - z0), 1 - ((s > 0 ? 0 : kH) + kF.y1 - y) / kG] : [(z1 - z) / (z1 - z0), 1 - (2 * kH + kF.W / 2 + x) / kG];
    const strips = [[0, 3], [3, 9]];
    for (const [j0, j1] of strips) {
      const N = R.map((r, i) => { const o = []; for (let j = j0; j <= j1; j++) { const ja = Math.max(j0, j - 1), jb = Math.min(j1, j + 1), ia = Math.max(0, i - 1), ib = Math.min(R.length - 1, i + 1); const du = [r[jb][0] - r[ja][0], r[jb][1] - r[ja][1], 0], dv = [R[ib][j][0] - R[ia][j][0], R[ib][j][1] - R[ia][j][1], Z[ib] - Z[ia]]; let n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l); if (j === 9) n = [0, n[1] < 0 ? -n[1] : n[1], n[2]]; o[j] = n; } return o; });
      for (let i = 0; i < R.length - 1; i++) {
        const zm = (Z[i] + Z[i + 1]) / 2, cab = (R[i][9][1] - R[i][3][1] + R[i + 1][9][1] - R[i + 1][3][1]) / 2;
        for (let j = j0; j < j1; j++) {
          let m = paint, c = [1, 1, 1];
          if (j === 4 && cab > .13 && inr(zm, ...S.side)) { m = part; c = GLS; for (const p of S.pillar) if (inr(zm, ...p)) c = TRIM; }
          else if (j >= 7 && (inr(zm, ...S.ws) || inr(zm, ...S.rwz))) { m = part; c = GLS; }
          else if (j === 0 && S.clad) { m = part; c = TRIM; }
          else if (j === 0 && S.panda) m = alt; // zweifarbig: unten in der Streifenfarbe
          else if (S.twoTone && j >= 3) c = [2, 2, 2];
          else if (j === 8 && !S.panda) m = alt;
          for (const s of [1, -1]) {
            const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], b = m.p.length / 3;
            if (m !== part && (j < 3 || cab < .13 || j > 6)) { const b = kl.p.length / 3; for (const [a, k] of q) { const n = N[a][k]; kl.p.push(R[a][k][0] * s, R[a][k][1], Z[a]); kl.n.push(n[0] * s, n[1], n[2]); kl.c.push(1, 1, 1); kl.u.push(...kuv(R[a][k][0] * s, R[a][k][1], Z[a], j, s)); } s > 0 ? kl.ix.push(b, b + 1, b + 2, b, b + 2, b + 3) : kl.ix.push(b, b + 2, b + 1, b, b + 3, b + 2); }
            for (const [a, k] of q) { m.p.push(R[a][k][0] * s, R[a][k][1], Z[a]); const n = N[a][k]; m.n.push(-n[0] * -s, n[1], n[2]); m.c.push(...c); m.u.push(0, 0); }
            s > 0 ? m.ix.push(b, b + 1, b + 2, b, b + 2, b + 3) : m.ix.push(b, b + 2, b + 1, b, b + 3, b + 2);
          }
        }
      }
    }
    // Front und Heck schließen
    for (const [i, s] of [[0, -1], [R.length - 1, 1]]) for (let j = 0; j < 9; j++) { const a = R[i][j], b = R[i][j + 1], z = Z[i], q = [[-a[0], a[1], z], [a[0], a[1], z], [b[0], b[1], z], [-b[0], b[1], z]]; (S.panda && j === 0 ? alt : paint).quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), S.twoTone && j >= 3 ? [2, 2, 2] : [1, 1, 1]); }
    // aufgesetzte Flächen, die der Karosserie folgen
    const patch = (m, za, zb, ua, ub, c, n = 6, k = 3, lift = .006) => { for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = (a, b) => { const q = at(f, lerp(za, zb, a / n), lerp(ua, ub, b / k)); return [(q[0] + lift) * s, q[1] + lift * .8, q[2]]; }, v = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]; m.quad(...(s > 0 === zb > za ? v : v.reverse()), c); } };
    for (const [a, b, c, d] of S.head) { patch(part, a - .03, b + .03, c - .12, d + .12, BLK, 6, 3, .004); patch(hl, a, b, c, d, [1, 1, 1], 6, 3, .009); }
    // Außenspiegel: rundes Gehäuse aus Lack, schwarzer Rand, Glas in derselben Form, Fuß an der Tür
    const spiegel = s => {
      const [B, H, T, E] = S.spiegel || [.108, .066, .13, 3.2], n = 28, mz = S.side[0] - .15, mq = at(f, mz, 4.05), cx = mq[0] + B + .055, cy = mq[1] + H + .012, M = Mesher.mat(cx * s, cy, mz, 1, 1, 1, -.1 * s);
      const ring = (k, z, dx = 0) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), e = 2 / E; o.push([(Math.sign(c) * Math.abs(c) ** e * B * k + dx) * s, Math.sign(q) * Math.abs(q) ** e * H * k, z]); } return o; };
      const haut = (L, c, m) => { const g = new THREE.BufferGeometry(), v = [], ix = []; for (const l of L) for (const q of l) v.push(...q); for (let a = 0; a < L.length - 1; a++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [a * n + i, a * n + j, (a + 1) * n + j, (a + 1) * n + i]; s < 0 ? ix.push(q[0], q[1], q[2], q[0], q[2], q[3]) : ix.push(q[0], q[2], q[1], q[0], q[3], q[2]); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); g.computeVertexNormals(); m.add(g, M, c); };
      const D = [[1, 0], [1, .3], [.95, .55], [.82, .77], [.6, .92], [.32, .985], [.001, 1]].map(([k, t]) => ring(k, -T * .4 + t * T, -(1 - k) * B * .25)); haut(D.reverse(), [1, 1, 1], paint);
      haut([ring(1, -T * .4), ring(.9, -T * .4 - .004), ring(.86, -T * .4 + .006)], BLK, part); haut([ring(.87, -T * .4 + .004), ring(.001, -T * .4 + .004)], [.2, .27, .34], part);
      const X0 = mq[0] - .03, X1 = cx - B * .35, y = cy - H * .72; part.rod([X0 * s, y - .02, mz + .02], [X1 * s, y + .012, mz + .012], .02, BLK, 10); part.box(.04, .05, .13, (mq[0] - .006) * s, y - .045, mz + .02, BLK);
    };
    // Türfugen, Griffe, Schweller
    for (const p of [S.side[0] - .02, S.pillar[0][1]]) patch(part, p, p - .014, .35, 3, BLK, 1, 5, .003); if (S.pillar[1]) patch(part, S.pillar[1][1], S.pillar[1][1] - .014, .8, 3, BLK, 1, 4, .003);
    patch(part, S.side[0] - .03, S.pillar[0][1], .34, .36, BLK, 5, 1, .003);
    for (const s of [1, -1]) { const q = at(f, S.pillar[0][1] + .2, 2.45); part.box(.03, .035, .17, (q[0] + .012) * s, q[1], q[2], TRIM); spiegel(s); part.box(.05, .11, S.zf - S.zr - 2 * S.arch - .04, (f((S.zf + S.zr) / 2)[0][0] - .012) * s, f(0)[0][1] - .05, (S.zf + S.zr) / 2, TRIM); }
    // Räder sitzen bündig unter dem Kotflügel, nie außerhalb
    const wx = z => Math.min(S.tr / 2 + (Q.kit > 1 ? .06 : 0), Math.min(f(z)[0][0], f(z - S.arch * .85)[0][0], f(z + S.arch * .85)[0][0]) - S.tw * .53 - .012), rad = [wx(S.zf) - .022, wx(S.zr)];
    // Unterboden und Radkästen (nur die obere Hälfte, unten bleibt der Kasten offen)
    const xi = Math.min(...rad) - S.tw / 2 - .075, bo = curve(S.bot), UB = [.007, .0075, .009];
    for (let i = 0; i < R.length - 1; i++) { // unten rundum geschlossen: vom Blechrand nach innen, Wand hinunter, Boden zur anderen Seite
      const P = [i, i + 1].map(k => { const [x, y] = R[k][0], b = Math.min(y, bo(Z[k])); return [[x, y, Z[k]], [Math.min(xi, x), y, Z[k]], [Math.min(xi, x), b, Z[k]]]; }), [A, B] = P;
      for (const s of [1, -1]) for (let k = 0; k < 2; k++) { const q = [A[k], B[k], B[k + 1], A[k + 1]].map(v => [v[0] * s, v[1], v[2]]); if (k && A[1][1] - A[2][1] < 1e-4 && B[1][1] - B[2][1] < 1e-4) continue; part.quad(...(s > 0 ? q : q.reverse()), UB); }
      const m = v => [-v[0], v[1], v[2]]; part.quad(A[2], B[2], m(B[2]), m(A[2]), UB);
    }
    // Front
    const zF = z1 + .004, r1 = R[R.length - 1], wF = r1[2][0], yb = r1[0][1], yt = r1[3][1], H = yt - yb, zR = z0 - .004, r0 = R[0], wR = r0[2][0], y0 = r0[0][1], y1 = r0[3][1];
    if (S.grille === 'flach') { part.box(wF * 1.5, H * .3, .075, 0, yb + .015, zF - .03, BLK); for (const s of [1, -1]) part.box(.2, H * .46, .08, s * wF * .8, yb + .04, zF - .03, BLK); part.box(wF * 2.3, .035, .3, 0, yb - .07, z1 - .16, TRIM); }
    if (S.grille === 'breit') { part.box(wF * 1.8, H * .5, .06, 0, yb + H * .44, zF - .03, BLK); for (let k = 0; k < 4; k++) part.box(wF * 1.76, .012, .075, 0, yb + H * (.5 + k * .11), zF - .03, TRIM); part.box(wF * 1.5, H * .2, .06, 0, yb + .06, zF - .03, BLK); for (const s of [1, -1]) { hl.cyl(.085, .085, .05, s * wF * .72, yb + H * .69, zF - .01, [1, 1, 1], 18, 0, Math.PI / 2); part.cyl(.103, .103, .04, s * wF * .72, yb + H * .69, zF - .012, CHR, 18, 0, Math.PI / 2); } part.box(wF * 2.1, .035, .34, 0, yb - .06, z1 - .18, TRIM); }
    if (S.grille === 'klein') { part.box(wF * 1.25, H * .2, .075, 0, yb + H * .66, zF - .03, BLK); part.box(wF * 1.7, H * .27, .075, 0, yb + .03, zF - .03, BLK); part.box(.3, .018, .085, 0, yb + H * .745, zF - .03, CHR); }
    if (S.grille === 'gross') { part.box(wF * 1.86, H * .52, .06, 0, yb + H * .42, zF - .03, BLK); for (let k = -3; k <= 3; k++) part.box(.07, H * .44, .09, k * .13, yb + H * .46, zF - .04, TRIM); for (const s of [1, -1]) { hl.cyl(.115, .115, .06, s * wF * .72, yb + H * .69, zF - .005, [1, 1, 1], 18, 0, Math.PI / 2); part.cyl(.14, .14, .05, s * wF * .72, yb + H * .69, zF - .008, CHR, 18, 0, Math.PI / 2); } part.box(1.9, .2, .2, 0, yb - .02, z1 + .02, TRIM); for (const s of [1, -1]) part.rod([s * .42, yb - .02, z1 + .1], [s * .42, yb + .52, z1 + .14], .03, CHR, 8); part.rod([-.42, yb + .52, z1 + .14], [.42, yb + .52, z1 + .14], .03, CHR, 8); }
    if (S.grille === 'kante') { // schwarze Stoßstange, schmaler Grill, hochgeklappte Scheinwerfer
      part.box(wF * 2.02, H * .4, .09, 0, yb + .01, zF - .03, BLK); part.box(wF * 1.9, .02, .09, 0, yb + H * .4, zF - .03, TRIM); part.box(wF * 1.16, H * .2, .06, 0, yb + H * .62, zF - .03, BLK); part.box(wF * .5, H * .13, .1, 0, yb + .04, zF - .03, [.004, .004, .005]); part.box(wF * 2.1, .035, .28, 0, yb - .06, z1 - .15, TRIM);
      for (const s of [1, -1]) { part.box(.19, H * .17, .07, s * wF * .8, yb + H * .63, zF - .03, [1, .3, .02]); hl.box(.15, .065, .05, s * wF * .62, yb + H * .12, zF - .0, [1, 1, 1]); const y = f(z1 - .3)[7][1] - .05, X = s * .52, z = z1 - .32; paint.box(.36, .17, .22, X, y, z, [1, 1, 1], 0, -.05); part.box(.335, .135, .02, X, y + .022, z + .112, BLK); hl.box(.28, .1, .02, X, y + .04, z + .122, [1, 1, 1]); }
    }
    if (S.grille === 'sky') { // breites Trapezmaul, schmaler Schlitz, schräge Scheinwerfer, Schlitze in der Haube
      part.box(wF * 1.22, H * .42, .085, 0, yb + .02, zF - .03, BLK); part.box(wF * 1.02, H * .26, .02, 0, yb + H * .12, zF + .016, [.2, .205, .21]); for (let k = 0; k < 4; k++) part.box(wF * 1.04, .01, .03, 0, yb + H * (.13 + k * .07), zF + .018, BLK);
      part.box(wF * .86, H * .13, .07, 0, yb + H * .72, zF - .03, BLK); part.box(.13, .035, .02, 0, yb + H * .755, zF + .012, [.7, .02, .015]); part.box(wF * 2.12, .035, .3, 0, yb - .035, z1 - .15, TRIM);
      for (const s of [1, -1]) {
        part.box(.17, H * .24, .085, s * wF * .87, yb + .06, zF - .035, BLK); part.box(.13, .035, .04, s * wF * .85, yb + H * .43, zF - .018, [1, .32, .03]);
        part.box(.47, H * .31, .07, s * wF * .73, yb + H * .57, zF - .035, BLK, 0, 0, s * .07); hl.box(.43, H * .235, .06, s * wF * .73, yb + H * .61, zF - .022, [.5, .53, .57], 0, 0, s * .07); // große Klarglasleuchte, darin zwei runde Linsen
        for (const [x, r] of [[.57, .058], [.86, .05]]) { part.cyl(r + .012, r + .012, .04, s * wF * x, yb + H * (.715 + (x - .73) * .16), zF - .005, [.05, .052, .056], 18, 0, Math.PI / 2); hl.cyl(r, r, .045, s * wF * x, yb + H * (.715 + (x - .73) * .16), zF - .004, [1, 1, 1], 18, 0, Math.PI / 2); }
        patch(part, z1 - .3, z1 - .02, 2.02, 2.95, BLK, 4, 2, .004); patch(hl, z1 - .27, z1 - .02, 2.2, 2.85, [.5, .53, .57], 4, 2, .008); part.box(.2, .012, .3, s * .36, f(1.3)[8][1] - .002, 1.3, BLK, s * .12, .055);
      }
    }
    if (S.grille === 'oni') { // Dämonengesicht: weites Maul mit Ladeluftkühler und zwei Fangzähnen, schräge böse Augen
      part.box(wF * 1.5, H * .56, .085, 0, yb + H * .1, zF - .03, BLK); part.box(wF * 1.08, H * .4, .02, 0, yb + H * .12, zF + .014, [.42, .43, .45]); for (let k = 0; k < 5; k++) part.box(wF * 1.1, .009, .028, 0, yb + H * (-.03 + k * .075), zF + .016, BLK); for (const s of [1, -1]) part.box(.05, H * .42, .03, s * wF * .56, yb + H * .12, zF + .014, [.5, .51, .53]);
      part.box(wF * 1.1, H * .1, .05, 0, yb + H * .74, zF - .02, BLK); part.box(wF * 2.5, .03, .4, 0, yb - .055, z1 - .14, BLK); part.box(.045, .1, .06, wF * .36, yb - .01, zF + .03, [.85, .03, .02]);
      const auge = (m, za, zb, a0, a1, b0, b1, c, lift, n = 8, k = 4) => { for (const s of [1, -1]) for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = (a, b) => { const t = a / n, q = at(f, lerp(za, zb, t), lerp(lerp(a0, b0, t), lerp(a1, b1, t), b / k)); return [(q[0] + lift * .5) * s, q[1] + lift, q[2] + lift * .5]; }, v = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]; m.quad(...(s > 0 ? v : v.reverse()), c); } };
      auge(part, z1 - .56, z1 - .06, 2.75, 4.1, 4.3, 6.7, BLK, .005); auge(hl, z1 - .5, z1 - .09, 3.0, 3.75, 4.9, 6.35, [1, 1, 1], .011);
      for (const s of [1, -1]) { for (const [t0, t1, q] of [[0, .4, .036], [.4, .72, .025], [.72, 1, .013]]) { const p = t => [s * wF * (.6 - .07 * t), yb + H * (.4 - .5 * t), zF + .02 + .012 * t]; part.rod(p(t0), p(t1), q, [.86, .86, .82], 10); } part.box(.16, H * .3, .07, s * wF * .9, yb + H * .12, zF - .05, BLK); for (const [y, l] of [[.3, .3], [.52, .24]]) part.box(.15, .012, l, s * (f(z1 - .3)[2][0] + .005), yb + H * y, z1 - .3, BLK, 0, .2, s * .12); part.rod([s * wF * .6, yb - .05, z1 + .03], [s * wF * .6, yb + H * .2, zF - .01], .008, CHR, 6); }
      patch(part, 1.02, 1.42, 6.15, 7.3, BLK, 5, 2, .004); for (let k = 0; k < 3; k++) patch(paint, 1.09 + k * .12, 1.13 + k * .12, 6.15, 7.3, [1, 1, 1], 1, 2, .012);
      for (const s of [1, -1]) { part.box(.028, .012, .028, s * .52, f(1.62)[7][1] + .008, 1.62, CHR); } // Haubenhalter
    }
    const leiste = (y, za, zb, c, d = .011, n = 26) => { for (const s of [1, -1]) { let o = null; for (let i = 0; i <= n; i++) { const z = lerp(za, zb, i / n), q = f(z); let k = 0; while (k < 3 && q[k + 1][1] < y) k++; const p = [(lerp(q[k][0], q[k + 1][0], clamp((y - q[k][1]) / Math.max(.001, q[k + 1][1] - q[k][1]), 0, 1)) + .004) * s, y, z]; if (o) part.rod(o, p, d, c, 6); o = p; } } }; // gerade Zierleiste auf fester Höhe
    const rund = (x, y, r, s, z = zF, k = 1) => { hl.cyl(r, r, .05, s * x, y, z - .005, [1, 1, 1], 20, 0, Math.PI / 2); part.cyl(r + .018 * k, r + .018 * k, .04, s * x, y, z - .012, CHR, 20, 0, Math.PI / 2); };
    if (S.grille === 'hako') { // schwarzer Kasten mit vier runden Lampen, schmale Chromstoßstange
      part.box(wF * 1.94, H * .46, .06, 0, yb + H * .47, zF - .025, BLK); for (let k = 0; k < 4; k++) part.box(wF * 1.0, .01, .07, 0, yb + H * (.54 + k * .095), zF - .025, TRIM); part.box(.16, .05, .02, 0, yb + H * .66, zF + .012, [.7, .03, .02]);
      for (const s of [1, -1]) { rund(wF * .84, yb + H * .7, .078, s, zF + .012); rund(wF * .6, yb + H * .7, .078, s, zF + .012); part.box(.17, .05, .05, s * wF * .78, yb + H * .12, zF - .015, [1, .4, .03]); }
      part.box(wF * 2.08, .085, .1, 0, yb + H * .24, zF + .01, CHR); part.box(wF * 1.8, .1, .16, 0, yb - .06, z1 - .06, BLK);
      leiste(.74, 2.1, -2.1, CHR, .009);
    }
    if (S.grille === 'kabuto') { // große runde Lampen auf den Kotflügeln, Chrombügel
      for (const s of [1, -1]) { const z = z1 - .2, q = f(z); const X = .56, Y = .66; hl.cyl(.112, .112, .05, s * X, Y, z + .11, [1, 1, 1], 24, 0, Math.PI / 2 - .12); part.cyl(.132, .132, .05, s * X, Y, z + .1, CHR, 24, 0, Math.PI / 2 - .12); paint.cyl(.13, .1, .34, s * X, Y - .005, z - .22, [1, 1, 1], 24, 0, Math.PI / 2 - .12); part.rod([s * .42, .3, z1 + .02], [s * .42, .5, z1 + .06], .02, CHR, 8); part.rod([s * .42, .3, z0 - .02], [s * .42, .5, z0 - .06], .02, CHR, 8); }
      for (const [z, d] of [[z1 + .06, -1], [z0 - .06, 1]]) { const P = [-.78, -.6, -.3, 0, .3, .6, .78].map(x => [x, .37, z + d * Math.pow(Math.abs(x) / .78, 3) * .2]); for (let i = 0; i < 6; i++) part.rod(P[i], P[i + 1], .042, CHR, 10); }
      part.rod([0, .72, 1.75], [0, .98, 1.05], .009, CHR, 6); for (const s of [1, -1]) { const y = .3; part.box(.2, .035, S.zf - S.zr - 2 * S.arch - .05, s * (f(0)[1][0] + .07), y, 0, BLK); part.box(.014, .02, S.zf - S.zr - 2 * S.arch - .05, s * (f(0)[1][0] + .17), y + .012, 0, CHR); }
      patch(part, .5, -1.0, 2.62, 2.72, CHR, 10, 1, .004); for (let k = 0; k < 6; k++) part.box(.4, .008, .02, 0, f(-1.42 - k * .035)[9][1] + .004, -1.42 - k * .035, BLK, 0, -.6);
    }
    if (S.grille === 'flamingo') { // Chromgrill mit Zähnen, Doppellampen, Stoßstange mit Hörnern
      part.box(wF * 1.86, H * .5, .06, 0, yb + H * .28, zF - .025, BLK); part.box(wF * 1.9, .03, .08, 0, yb + H * .78, zF - .01, CHR); part.box(wF * 1.2, .022, .08, 0, yb + H * .5, zF - .01, CHR); for (let k = -6; k <= 6; k++) part.box(.024, H * .42, .07, k * .085, yb + H * .33, zF - .006, CHR);
      for (const s of [1, -1]) { rund(wF * .88, yb + H * .6, .082, s, zF + .012); rund(wF * .67, yb + H * .6, .082, s, zF + .012); part.cyl(.055, .075, .14, s * .42, yb + H * .12, zF + .03, CHR, 14, 0, Math.PI / 2); }
      part.box(wF * 2.16, .13, .13, 0, yb + .0, zF + .02, CHR); part.box(wF * 1.6, .05, .06, 0, yb + .05, zF + .085, [.4, .42, .44]); leiste(.79, 2.5, -2.45, CHR, .013, 34); leiste(.5, .98, -.9, CHR, .01, 8); part.rod([0, .955, 1.75], [0, .945, 2.35], .016, CHR, 8);
    }
    if (S.grille === 'keil') { // flache Keilnase, Klappscheinwerfer zu, Lufteinlässe hinter den Türen
      part.box(wF * 1.8, .09, .07, 0, yb + .03, zF - .025, BLK); part.box(wF * 2.14, .03, .34, 0, yb - .04, z1 - .15, BLK); for (const s of [1, -1]) { hl.box(.3, .045, .03, s * wF * .7, yb + .055, zF + .006, [1, 1, 1]); part.box(.1, .045, .03, s * wF * .93, yb + .055, zF - .0, [1, .4, .03]); }
      const kl = (m, a, b, c, d, w, l) => patch(m, a, b, c, d, w, 3, 3, l); kl(part, 1.5, 1.84, 4.9, 7.1, BLK, .003); kl(paint, 1.515, 1.825, 5.0, 7.0, [1, 1, 1], .008); patch(part, 1.1, 1.36, 7.4, 8.6, BLK, 2, 2, .004);
      patch(part, -.62, -.98, 1.5, 3.3, BLK, 4, 4, .005); patch(part, -.74, -1.0, 3.95, 4.9, BLK, 3, 2, .005); for (let k = 0; k < 6; k++) { const z = -.68 - k * .2, y = f(z)[9][1]; part.box(.98 - k * .02, .022, .15, 0, y + .004, z, BLK, 0, .02); }
      leiste(.5, .86, -.78, BLK, .009, 12);
    }
    if (S.breit) for (const a of [S.zf, S.zr]) for (const s of [1, -1]) { // angeschraubte Verbreiterungen: dunkle Fuge mit Schrauben
      const g = S.arch + .075, P = t => { const z = a + Math.cos(t) * g, y = S.rw + Math.sin(t) * g, q = f(z); let k = 0; while (k < 2 && q[k + 1][1] < y) k++; return [(lerp(q[k][0], q[k + 1][0], clamp((y - q[k][1]) / Math.max(.001, q[k + 1][1] - q[k][1]), 0, 1)) + .002) * s, y, z]; };
      for (let i = 0; i < 18; i++) part.rod(P(lerp(.32, Math.PI - .32, i / 18)), P(lerp(.32, Math.PI - .32, (i + 1) / 18)), .006, BLK, 5); for (let i = 0; i < 7; i++) { const q = P(lerp(.42, Math.PI - .42, i / 6)); part.cyl(.015, .015, .018, q[0] + s * .004, q[1] - .03, q[2], CHR, 8, 0, 0, Math.PI / 2); }
    }
    if (S.grille === 'maul') { // großer Lufteinlass, eckige Scheinwerfer
      part.box(wF * 1.2, H * .46, .085, 0, yb + .015, zF - .03, BLK); for (let k = 0; k < 3; k++) part.box(wF * 1.1, .012, .095, 0, yb + H * (.12 + k * .13), zF - .03, [.16, .165, .17]); part.box(wF * .7, H * .15, .06, 0, yb + H * .72, zF - .03, BLK); part.box(wF * 2.3, .04, .34, 0, yb - .07, z1 - .17, TRIM);
      for (const s of [1, -1]) { part.box(.19, H * .36, .085, s * wF * .86, yb + .03, zF - .035, BLK); part.box(.46, H * .33, .06, s * wF * .7, yb + H * .6, zF - .03, BLK); hl.box(.24, H * .23, .06, s * wF * .8, yb + H * .65, zF - .025, [1, 1, 1]); hl.cyl(.055, .055, .05, s * wF * .5, yb + H * .765, zF - .02, [1, 1, 1], 14, 0, Math.PI / 2); part.box(.1, .05, .05, s * wF * .99, yb + H * .52, zF - .09, [1, .3, .02]); part.box(.26, .012, .3, s * .4, f(1.2)[8][1] - .004, 1.2, BLK, 0, .06); }
    }
    // Heck: Leuchten, Diffusor, Auspuff
    const hR = y1 - y0; if (id === 'brocken' || S.van) { for (const s of [1, -1]) tl.box(.12, .42, .05, s * (wR - .1), y0 + hR * .42, zR - .02, [1, 1, 1]); part.box(wR * 1.5, S.van ? .46 : .4, .03, 0, y1 + .12, zR - .01, GLS); part.box(wR * 2.04, .18, .16, 0, y0 - .02, z0 + .02, TRIM); if (id === 'brocken') { part.cyl(.4, .4, .2, 0, y0 + .5, z0 - .02, BLK, 20, 0, -Math.PI / 2); paint.cyl(.3, .3, .02, 0, y0 + .5, z0 - .22, [1, 1, 1], 20, 0, -Math.PI / 2); } }
    else if (S.grille === 'breit') { part.box(wR * 1.9, hR * .34, .03, 0, y0 + hR * .52, zR - .008, BLK); for (const s of [1, -1]) for (let k = 0; k < 3; k++) tl.box(.13, hR * .24, .04, s * (wR - .13 - k * .17), y0 + hR * .57, zR - .012, [1, 1, 1]); }
    else if (S.grille === 'flach') { part.box(wR * 1.9, hR * .3, .03, 0, y0 + hR * .6, zR - .008, BLK); tl.box(wR * 1.8, .03, .04, 0, y0 + hR * .78, zR - .012, [1, 1, 1]); for (const s of [1, -1]) tl.box(.34, hR * .16, .04, s * (wR - .24), y0 + hR * .64, zR - .012, [1, 1, 1]); }
    else if (S.grille === 'kante') { part.box(wR * 1.94, hR * .38, .03, 0, y0 + hR * .5, zR - .008, BLK); part.box(wR * 2.02, hR * .34, .08, 0, y0 + .01, zR + .01, BLK); for (const s of [1, -1]) { tl.box(.27, hR * .26, .04, s * (wR - .31), y0 + hR * .56, zR - .012, [1, 1, 1]); part.box(.1, hR * .26, .04, s * (wR - .09), y0 + hR * .56, zR - .012, [1, .3, .02]); part.box(.1, hR * .1, .045, s * (wR - .5), y0 + hR * .64, zR - .012, [.8, .8, .78]); } }
    else if (S.grille === 'sky') { // vier runde Rückleuchten direkt im Blech
      for (const s of [1, -1]) for (const [x, r] of [[.2, .1], [.445, .1]]) { const X = s * (wR - x), Y = y0 + hR * .69; part.cyl(r + .018, r + .018, .03, X, Y, zR + .012, BLK, 24, 0, -Math.PI / 2); tl.cyl(r, r, .045, X, Y, zR + .012, [1, 1, 1], 24, 0, -Math.PI / 2); part.cyl(r * .55, r * .55, .05, X, Y, zR + .012, [.16, .01, .01], 18, 0, -Math.PI / 2); tl.cyl(r * .36, r * .36, .055, X, Y, zR + .012, [1, 1, 1], 14, 0, -Math.PI / 2); } part.box(wR * 1.9, .014, .02, 0, y0 + hR * .4, zR - .002, BLK); part.box(wR * 1.7, hR * .2, .05, 0, y0 + .005, zR + .005, BLK); tl.box(.3, .022, .02, 0, y0 + hR * .86, zR - .004, [1, 1, 1]);
    }
    else if (S.grille === 'hako') { part.box(wR * 1.92, hR * .4, .03, 0, y0 + hR * .47, zR - .008, BLK); for (const s of [1, -1]) { for (const x of [.17, .37]) { part.cyl(.088, .088, .04, s * (wR - x), y0 + hR * .68, zR + .015, CHR, 20, 0, -Math.PI / 2); tl.cyl(.074, .074, .05, s * (wR - x), y0 + hR * .68, zR + .015, [1, 1, 1], 20, 0, -Math.PI / 2); } } part.box(wR * 2.06, .085, .1, 0, y0 + hR * .16, zR - .01, CHR); }
    else if (S.grille === 'kabuto') { for (const s of [1, -1]) { const z = z0 + .25; part.cyl(.075, .085, .1, s * .6, .64, z - .0, CHR, 16, 0, -Math.PI / 2 + .3); tl.cyl(.066, .07, .11, s * .6, .64, z - .006, [1, 1, 1], 16, 0, -Math.PI / 2 + .3); } }
    else if (S.grille === 'flamingo') { part.box(wR * 1.8, hR * .3, .03, 0, y0 + hR * .5, zR - .006, BLK); for (let k = -5; k <= 5; k++) part.box(.02, hR * .26, .04, k * .11, y0 + hR * .52, zR - .01, CHR); part.box(wR * 2.14, .14, .13, 0, y0 + .0, zR - .02, CHR); for (const s of [1, -1]) part.cyl(.1, .1, .1, s * wR * .8, y0 + .07, zR - .05, CHR, 18, 0, -Math.PI / 2); }
    else if (S.grille === 'keil') { part.box(wR * 1.94, hR * .56, .03, 0, y0 + hR * .4, zR - .008, BLK); for (const s of [1, -1]) for (let k = 0; k < 3; k++) { tl.box(.115, hR * .2, .04, s * (wR - .13 - k * .14), y0 + hR * .62, zR - .014, k === 2 ? [1, .5, .2] : [1, 1, 1]); } for (let k = 0; k < 4; k++) part.box(wR * .7, .012, .045, 0, y0 + hR * (.6 + k * .08), zR - .012, TRIM); }
    else if (S.grille === 'oni') { // schmales Lichtband, darunter schräge Krallen
      part.box(wR * 1.92, hR * .42, .03, 0, y0 + hR * .6, zR - .008, BLK); tl.box(wR * 1.8, .022, .04, 0, y0 + hR * .76, zR - .014, [1, 1, 1]); for (const s of [1, -1]) for (let k = 0; k < 3; k++) tl.box(.045, hR * .27, .04, s * (wR - .16 - k * .1), y0 + hR * .57, zR - .014, [1, 1, 1], 0, 0, s * .45); part.box(wR * 1.75, hR * .26, .06, 0, y0 + .01, zR + .008, BLK); part.box(.045, .09, .06, -wR * .3, y0 - .01, zR - .03, [.85, .03, .02]);
    }
    else if (S.grille === 'maul') { part.box(wR * 1.92, hR * .5, .03, 0, y0 + hR * .46, zR - .008, BLK); for (const s of [1, -1]) for (const [x, r] of [[.17, .094], [.4, .08]]) { const X = s * (wR - x), Y = y0 + hR * .71; part.cyl(r + .02, r + .02, .04, X, Y, zR + .02, TRIM, 20, 0, -Math.PI / 2); tl.cyl(r, r, .05, X, Y, zR + .02, [1, 1, 1], 20, 0, -Math.PI / 2); part.cyl(r * .4, r * .4, .055, X, Y, zR + .02, BLK, 14, 0, -Math.PI / 2); } }
    else for (const s of [1, -1]) { const X = s * (wR - .17); part.box(.21, hR * .42, .03, X, y0 + hR * .47, zR - .006, BLK); tl.box(.18, hR * .2, .04, X, y0 + hR * .665, zR - .012, [1, 1, 1]); part.box(.18, hR * .07, .04, X, y0 + hR * .58, zR - .012, [1, .3, .02]); part.box(.18, hR * .07, .04, X, y0 + hR * .495, zR - .012, [.75, .75, .73]); }
    if (id !== 'brocken' && id !== 'bulli' && !S.chrom) { part.box(wR * 1.6, .13, .12, 0, y0 - .065, z0 + .042, TRIM); for (let k = -2; k <= 2; k++) part.box(.02, .12, .16, k * .17, y0 - .1, z0 + .02, BLK); }
    const py = y0 + (id === 'brocken' ? -.1 : /kante|maul|sky|oni/.test(S.grille) ? .01 : -.03), pr = (S.grille === 'oni' ? 1.75 : /maul|sky/.test(S.grille) ? 1.5 : 1) * [1, 1.25, 1.55][Q.auspuff]; for (const s of /klein|kante|maul|sky|oni|hako/.test(S.grille) && Q.auspuff < 2 ? [1] : [1, -1]) { part.cyl(.055 * pr, .055 * pr, .16, s * wR * .62, py, z0 + .06, CHR, 12, 0, -Math.PI / 2); part.cyl(.043 * pr, .043 * pr, .165, s * wR * .62, py, z0 + .058, BLK, 12, 0, -Math.PI / 2); }
    // Bodykit: Frontlippe, Schweller und breiter Heckabschluss
    if (Q.kit) { const b = Q.kit > 1 ? .05 : 0; part.box(wF * 2.16 + b * 2, .03, .42, 0, yb - .09, z1 - .13, BLK); for (const s of [1, -1]) { part.box(.03, .12, .3, s * (wF + .1 + b), yb - .08, z1 - .24, BLK); const W = f((S.zf + S.zr) / 2)[1][0], l = S.zf - S.zr - 2 * S.arch - .02, y = f(0)[0][1]; paint.box(.09, .11, l, s * (W + .015 + b * .6), y - .03, (S.zf + S.zr) / 2, [1, 1, 1]); part.box(.13, .022, l + .06, s * (W + .035 + b * .6), y - .055, (S.zf + S.zr) / 2, BLK); part.box(.14, .012, .1, s * (wF + .02), yb + H * .34, z1 - .2, BLK, 0, .3); } part.box(wR * 1.9 + b * 2, .03, .3, 0, y0 - .08, z0 + .1, BLK); for (let k = -3; k <= 3; k++) part.box(.018, .13, .28, k * .19, y0 - .13, z0 + .06, BLK); }
    // Anbauteile
    const wing = ['serie', 'ohne', 'lippe2', 'sport', 'renn', 'riesig'][Q.spoiler], WG = wing === 'serie' ? S.wing : wing, dy = curve(S.topL)(z0 + .22), dw = curve(S.half)(z0 + .3);
    if (WG === 'sky') { paint.box(1.62, .032, .3, 0, 1.36, z0 + .2, [1, 1, 1], 0, .1); part.box(1.5, .02, .1, 0, 1.24, z0 + .27, TRIM, 0, .05); for (const s of [1, -1]) { paint.box(.04, .38, .24, s * .66, .99, z0 + .27, [1, 1, 1], 0, -.12); paint.box(.025, .15, .34, s * .82, 1.27, z0 + .2, [1, 1, 1]); } }
    if (WG === 'lippe2') paint.box(dw * 1.8, .05, .18, 0, dy - .02, z0 + .14, [1, 1, 1], 0, .24);
    if (WG === 'sport') { paint.box(dw * 1.7, .035, .26, 0, dy + .16, z0 + .2, [1, 1, 1], 0, .1); for (const s of [1, -1]) paint.box(.05, .2, .18, s * dw * .74, dy - .03, z0 + .24, [1, 1, 1]); }
    if (WG === 'renn') { part.box(1.66, .03, .32, 0, dy + .36, z0 + .18, TRIM, 0, .12); for (const s of [1, -1]) { part.box(.025, .42, .16, s * .46, dy - .04, z0 + .26, BLK, 0, -.1); paint.box(.02, .19, .4, s * .84, dy + .26, z0 + .18, [1, 1, 1]); } }
    if (WG === 'riesig') { paint.box(1.98, .035, .4, 0, dy + .62, z0 + .12, [1, 1, 1], 0, .14); part.box(1.9, .025, .2, 0, dy + .43, z0 + .2, BLK, 0, .08); for (const s of [1, -1]) { part.box(.035, .68, .2, s * .5, dy - .04, z0 + .27, BLK, 0, -.16); paint.box(.025, .34, .52, s * 1.0, dy + .38, z0 + .12, [1, 1, 1]); } }
    if (S.wing === 'gross') { paint.box(1.62, .035, .3, 0, 1.17, z0 + .2, [1, 1, 1], 0, .12); for (const s of [1, -1]) { part.box(.03, .3, .2, s * .52, .89, z0 + .26, TRIM); part.box(.02, .13, .34, s * .81, 1.12, z0 + .2, TRIM); } }
    if (S.wing === 'lippe') paint.box(wR * 1.8, .05, .16, 0, .975, z0 + .13, [1, 1, 1], 0, .22);
    if (S.wing === 'dach') paint.box(1.12, .04, .3, 0, 1.425, z0 + .2, [1, 1, 1], 0, .1);
    if (S.wing === 'ente') part.box(wR * 1.76, .05, .2, 0, .965, z0 + .12, BLK, 0, .26);
    if (S.wing === 'theke') { paint.box(1.7, .035, .32, 0, 1.33, z0 + .2, [1, 1, 1], 0, .1); paint.box(1.56, .025, .14, 0, 1.2, z0 + .24, [1, 1, 1], 0, .06); for (const s of [1, -1]) { paint.box(.035, .36, .22, s * .7, .99, z0 + .26, [1, 1, 1]); part.box(.02, .2, .38, s * .86, 1.21, z0 + .2, TRIM); } }
    if (WG === 'hako') part.box(wR * 1.7, .04, .16, 0, dy + .0, z0 + .1, BLK, 0, .3);
    if (S.wing === 'flossen') for (const s of [1, -1]) { // Heckflossen mit Raketenleuchten
      const L = [[-1.25, .0], [-1.7, .06], [-2.1, .14], [-2.45, .24], [-2.72, .3]], P = L.map(([z, h], i) => { const q = f(Math.max(z, z0 + .02)); return { z, x: q[4][0] - .02, y: q[3][1] - .02, h: h + .03, w: .075 }; });
      for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], A = (p, dx, t) => [s * (p.x + dx * (t ? .35 : 1) + (t ? .03 : 0)), t ? p.y + p.h : p.y, p.z], F = (...v) => paint.quad(...(s > 0 ? v : v.reverse()), [1, 1, 1]); F(A(b, a.w, 0), A(a, a.w, 0), A(a, a.w, 1), A(b, a.w, 1)); F(A(a, -a.w, 0), A(b, -a.w, 0), A(b, -a.w, 1), A(a, -a.w, 1)); F(A(b, a.w, 1), A(a, a.w, 1), A(a, -a.w, 1), A(b, -a.w, 1)); part.rod(A(a, 0, 1), A(b, 0, 1), .014, CHR, 6); }
      const e = P[P.length - 1]; paint.quad(...(s > 0 ? [[s * (e.x + .075), e.y, e.z], [s * (e.x - .075), e.y, e.z], [s * (e.x + .004), e.y + e.h, e.z], [s * (e.x + .056), e.y + e.h, e.z]] : [[s * (e.x - .075), e.y, e.z], [s * (e.x + .075), e.y, e.z], [s * (e.x + .056), e.y + e.h, e.z], [s * (e.x + .004), e.y + e.h, e.z]]), [1, 1, 1]);
      for (const h of [.07, .17]) { part.cyl(.052, .052, .06, s * (e.x + .01), e.y + h, e.z + .02, CHR, 16, 0, -Math.PI / 2); tl.cyl(.0, .042, .13, s * (e.x + .01), e.y + h, e.z + .01, [1, 1, 1], 16, 0, -Math.PI / 2); }
    }
    if (WG === 'oni') { // Entenbürzel und hoher Carbonflügel
      paint.box(dw * 1.78, .07, .26, 0, dy - .01, z0 + .15, [1, 1, 1], 0, .24); part.box(1.72, .03, .34, 0, dy + .4, z0 + .14, TRIM, 0, .13); part.box(1.7, .035, .03, 0, dy + .44, z0 - .02, BLK); for (const s of [1, -1]) { part.box(.022, .46, .15, s * .42, dy + .0, z0 + .28, BLK, 0, -.22); paint.box(.022, .24, .44, s * .87, dy + .36, z0 + .14, [1, 1, 1]); }
    }
    if (S.scoop) { paint.box(.52, .085, .62, 0, .955, 1.32, [1, 1, 1], 0, .05); part.box(.44, .055, .02, 0, .972, 1.632, BLK); }
    if (S.rack) { for (const s of [1, -1]) part.box(.05, .05, 1.9, s * .66, 1.95, -.72, TRIM); for (let k = 0; k < 5; k++) part.box(1.36, .035, .05, 0, 1.97, -1.6 + k * .44, TRIM); part.box(1.06, .1, .08, 0, 1.94, .3, TRIM); for (let k = 0; k < 4; k++) hl.cyl(.055, .055, .02, -.39 + k * .26, 1.99, .345, [1, 1, 1], 12, 0, Math.PI / 2); for (const a of [S.zf, S.zr]) for (const s of [1, -1]) for (let i = 0; i < 12; i++) { const u = i / 12 * Math.PI, v = (i + 1) / 12 * Math.PI, g = S.arch + .02, W = f(a)[1][0] - .01; part.rod([s * W, S.rw + Math.sin(u) * g, a + Math.cos(u) * g], [s * W, S.rw + Math.sin(v) * g, a + Math.cos(v) * g], .045, TRIM, 6); } }
    // Kennzeichenplätze (Mitte, Neigung)
    const plate = { f: [0, S.grille === 'breit' ? yb + H * .26 : S.grille === 'gross' ? yb + .1 : S.grille === 'kante' ? yb + H * .3 : S.grille === 'hako' ? yb + H * .02 : S.grille === 'flamingo' ? yb + .06 : S.grille === 'kabuto' ? .46 : S.grille === 'keil' ? yb + .06 : yb + H * .4, z1 + (S.grille === 'gross' ? .14 : S.grille === 'flamingo' ? .13 : S.grille === 'hako' ? .1 : S.grille === 'kabuto' ? .13 : /kante|maul|sky|oni/.test(S.grille) ? .052 : .036)], r: [0, id === 'brocken' ? y0 + .1 : S.van ? y0 + .34 : S.grille === 'kabuto' ? .62 : S.grille === 'flamingo' ? y0 + .07 : S.grille === 'hako' ? y0 + hR * .16 + .172 : y0 + hR * .3, z0 - (id === 'brocken' ? .075 : S.grille === 'flamingo' ? .1 : S.grille === 'kabuto' ? .01 : S.grille === 'hako' ? .05 : .036)], rx: id === 'brocken' ? .52 : 0 };
    return cache[key] = { S, paint: paint.build(), alt: alt.build(), part: part.build(), hl: hl.build(), tl: tl.build(), plate, rad, kleb: kl.build(), kF };
  }
  const radCache = {};
  function wheelGeo(id, felge = 0, farbe = 0) {
    const key = [id, felge, farbe].join('|'); if (radCache[key]) return radCache[key]; const S = SPECS[id], m = new Mesher(), r = S.rw, w = S.tw, TY = [.017, .017, .019], F0 = S.felge || (S.clad ? { n: 6, c: [.09, .095, .1], o: [0], b: .2 } : { n: 5, c: [.5, .52, .55], o: [-.13, .13], b: .085 }), FG = RAD[felge] || F0, RM = RADF[farbe] || F0.c, LP = farbe || felge ? (farbe === 2 ? RM : [.62, .64, .67]) : F0.lippe || RM, seg = 28;
    const lathe = (p, c) => { const g = new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), seg); g.rotateZ(-Math.PI / 2); m.add(g, new THREE.Matrix4(), c); };
    lathe([[r * .66, -w * .47], [r * .8, -w / 2], [r * .93, -w * .49], [r, -w * .38], [r, w * .38], [r * .93, w * .49], [r * .8, w / 2], [r * .66, w * .47]], TY);
    if (S.weisswand) for (const s of [1, -1]) lathe([[r * .77, s * w * .492], [r * .77, s * w * .506], [r * .89, s * w * .5], [r * .89, s * w * .486]], [.86, .85, .8]);
    for (const s of [1, -1]) { // Felge: Horn liegt auf dem Reifen auf, dahinter geht das Bett lückenlos bis zur Scheibe
      const X = s * w * .4, k = v => s * w * v; lathe([[r * .755, k(.49)], [r * .75, k(.53)], [r * .72, k(.535)], [r * .7, k(.5)]], LP.map(v => v * 1.2)); lathe([[r * .7, k(.5)], [r * .665, k(.44)], [r * .655, k(.18)]], LP);
      const disc = new THREE.CircleGeometry(r * .66, seg); disc.rotateY(s * Math.PI / 2); m.add(disc, Mesher.mat(s * w * .2, 0, 0, 1, 1, 1), [.02, .021, .023]); const br = new THREE.CircleGeometry(r * .46, 20); br.rotateY(s * Math.PI / 2); m.add(br, Mesher.mat(s * w * .22, 0, 0, 1, 1, 1), [.2, .2, .21]);
      const n = FG.n; for (let i = 0; i < n; i++) for (const o of FG.o) { const a = i / n * TAU + o, g = new THREE.BoxGeometry(w * .1, r * .61, r * FG.b); g.translate(0, r * .375, 0); g.rotateX(a); m.add(g, Mesher.mat(X, 0, 0, 1, 1, 1), RM); }
      const hub = new THREE.CylinderGeometry(r * .15, r * .17, w * .16, 12); hub.rotateZ(-s * Math.PI / 2); m.add(hub, Mesher.mat(X + s * .008, 0, 0, 1, 1, 1), RM.map(v => v * .7));
    }
    return radCache[key] = m.build();
  }

  /* ---------- Materialien ---------- */
  let partMat, wheelMat, hlMat, shMat, dark = .4; const shGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  /* weicher Schatten direkt unter dem Auto, auch wenn die Grafikstufe keine echten Schatten hat */
  const shade = (S, m) => { const o = new THREE.Mesh(shGeo, m); o.scale.set(S.tr + 1.15, 1, S.L + .95); o.position.y = .06; o.renderOrder = 1; return o; };
  function init() {
    const T = canvasTex(64, 128, (g, w, h) => { const d = g.createImageData(w, h), a = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.max(0, Math.abs(x / (w - 1) - .5) - .16) / .34, v = Math.max(0, Math.abs(y / (h - 1) - .5) - .33) / .17, k = Math.max(0, 1 - Math.hypot(u, v)), i = (y * w + x) * 4; a[i] = a[i + 1] = a[i + 2] = 255 * k * k * (3 - 2 * k); a[i + 3] = 255; } g.putImageData(d, 0, 0); }, false, false);
    shMat = new THREE.MeshBasicMaterial({ color: '#080b12', alphaMap: T, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: dark });
    partMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .35, envMapIntensity: 1.15 });
    wheelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .5, side: THREE.DoubleSide });
    hlMat = new THREE.MeshStandardMaterial({ color: '#eef4f6', roughness: .12, metalness: .3, emissive: '#fff4d8', emissiveIntensity: .55 }); Env.onSet.push(n => { hlMat.emissiveIntensity = .55 + n * 1.8; neonK = lerp(.34, 1, Math.min(1, n * 1.15)); });
  }
  const ROSE = '#e58a7b'; // Belohnung für zehn Aufträge
  const GOLD = '#e8a317'; // Belohnung für alle Sterne: echter Metalllack
  const LACK = [[.2, .42, .8, 1, 0], [.72, .34, 1.15, 1, 0], [.1, .82, .45, 0, 0], [.45, .3, 1.1, 1, 1], [1, .07, 1.5, 1, 0]]; // je Lackart: Metall, Rauheit, Spiegelung, Klarlack, Farbwechsel
  const tint = (m, c, art = 0) => { const L = c === GOLD || c === ROSE ? [.95, .24, 1.35, 1, 0] : LACK[art] || LACK[0]; m.color.set(c);[m.metalness, m.roughness, m.envMapIntensity, m.clearcoat, m.iridescence] = L; m.iridescenceIOR = 1.9; m.iridescenceThicknessRange = [180, 420]; m.needsUpdate = true; return m; };
  const paintMat = (c, art) => tint(new THREE.MeshPhysicalMaterial({ vertexColors: true, clearcoat: 1, clearcoatRoughness: .03 }), c, art);
  function plateTex(text) { // japanisches Format: oben Ort und Klasse, unten groß der eigene Text, grün auf weiß
    return canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#16181b'; Signs.rr(g, 0, 0, w, h, 26); g.fill(); g.fillStyle = '#fbfbf5'; Signs.rr(g, 7, 7, w - 14, h - 14, 20); g.fill(); g.strokeStyle = g.fillStyle = '#0b5a3a'; g.lineWidth = 5; Signs.rr(g, 17, 17, w - 34, h - 34, 13); g.stroke();
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 60px ${KANJI}`; g.fillText('横浜 330', w / 2, 66); g.fillStyle = '#8b9096'; for (const x of [92, w - 92]) { g.beginPath(); g.arc(x, 62, 9, 0, TAU); g.fill(); }
      g.fillStyle = '#0b5a3a'; g.font = `700 58px ${KANJI}`; g.fillText('ぜ', 62, 172); Signs.fit(g, text, 290, 174, 376, 148, 700);
    });
  }
  const plateGeo = new THREE.PlaneGeometry(.37, .185), SQ = new THREE.Quaternion(), SY = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

  let neonTex, neonK = .3; const TUBE = new THREE.BoxGeometry(1, 1, 1);
  function neonMat(c) {
    if (!neonTex) neonTex = canvasTex(64, 128, (g, w, h) => { const d = g.createImageData(w, h), a = d.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.max(0, Math.abs(x / (w - 1) - .5) - .17) / .33, v = Math.max(0, Math.abs(y / (h - 1) - .5) - .31) / .19, k = Math.max(0, 1 - Math.hypot(u, v)), i = (y * w + x) * 4; a[i] = a[i + 1] = a[i + 2] = 255 * k * k; a[i + 3] = 255; } g.putImageData(d, 0, 0); }, false, false);
    return new THREE.MeshBasicMaterial({ color: c || '#000000', map: neonTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, fog: false });
  }

  /* Baut ein fahrbereites Auto-Modell zusammen */
  function build(id, color, opt = {}) {
    const Q = teil(opt.tune), G = geometry(id, opt.tune), S = G.S, root = new THREE.Group(), body = new THREE.Group(), pm = paintMat(color, Q.lack), am = opt.stripe ? paintMat(opt.stripe, Q.lack) : pm, tm = new THREE.MeshStandardMaterial({ color: '#8d0f0c', emissive: '#ff1a10', emissiveIntensity: .35, roughness: .3 });
    const add = (g, m, p = body) => { const o = new THREE.Mesh(g, m); o.castShadow = true; p.add(o); return o; };
    add(G.paint, pm).receiveShadow = true; const alt = add(G.alt, am), prt = add(G.part, partMat); add(G.hl, hlMat).castShadow = false; add(G.tl, tm).castShadow = false; prt.receiveShadow = alt.receiveShadow = true; root.add(body); const sh = shade(S, shMat.clone()); root.add(sh);
    // Neonlicht: Schein auf dem Boden und zwei Röhren am Schweller
    const nm = neonMat(opt.neon), nt = new THREE.MeshBasicMaterial({ color: opt.neon || '#000000', toneMapped: false }), ng = new THREE.Mesh(shGeo, nm), tubes = [1, -1].map(q => { const o = new THREE.Mesh(TUBE, nt), z = (S.zf + S.zr) / 2; o.scale.set(.03, .03, S.zf - S.zr - 2 * S.arch - .1); o.position.set(q * (curve(S.half)(z) - .05), curve(S.bot)(z) - .055, z); body.add(o); return o; });
    ng.scale.set(S.tr + 2.5, 1, S.L + 2.1); ng.position.y = .07; ng.renderOrder = 2; root.add(ng); const setNeon = c => { ng.visible = !!c; for (const o of tubes) o.visible = !!c; if (c) { nm.color.set(c); nt.color.set(c); } }; setNeon(opt.neon);
    const wheels = [[1, S.zf], [-1, S.zf], [1, S.zr], [-1, S.zr]].map(([s, z]) => { const st = new THREE.Group(), w = add(wheelGeo(id, Q.felge, Q.felgf), wheelMat, st); st.position.set(s * G.rad[z === S.zf ? 0 : 1], S.rw, z); st.rotation.z = s * (S.sturz || 0) * (z === S.zf ? 1 : .6); root.add(st); return { st, w }; });
    let folie = null, klebTeil = null; const setKleb = k => { // Aufkleber: die Folie entsteht erst, wenn das Auto welche hat
      if (typeof Kleber === 'undefined') return; const an = !Kleber.leer(k); if (an && !folie) { folie = Kleber.folie(); klebTeil = new THREE.Mesh(G.kleb, folie.m); klebTeil.receiveShadow = true; body.add(klebTeil); } if (klebTeil) klebTeil.visible = an; if (an) folie.zeichne(k, G.kF);
    }; if (opt.kleb) setKleb(opt.kleb);
    let pt = null, plates = []; if (opt.plate) { pt = new THREE.MeshLambertMaterial({ map: plateTex(opt.plate) }); for (const [p, ry] of [[G.plate.f, 0], [G.plate.r, Math.PI]]) { const o = new THREE.Mesh(plateGeo, pt); o.position.set(p[0] + (ry && G.plate.rx ? G.plate.rx : 0), p[1], p[2]); o.rotation.y = ry; body.add(o); plates.push(o); } }
    return {
      id, S, root, body, wheels, tail: tm, tief: Q.tief * .027, ton: [1, .88, .76][Q.auspuff], knall: Q.auspuff,
      ground(h) { // Schatten bleibt beim Springen am Boden
        sh.material.opacity = dark * clamp(1 - h / 9, 0, 1); sh.visible = h < 9; nm.opacity = neonK * clamp(1 - h / 3.5, 0, 1); if (h < .12) { sh.position.set(0, .06, 0); sh.quaternion.identity(); ng.position.set(0, .07, 0); ng.quaternion.identity(); return; }
        SQ.copy(root.quaternion).invert(); sh.position.set(0, .08 - h, 0).applyQuaternion(SQ); sh.quaternion.copy(SQ).multiply(SY.setFromAxisAngle(UP, root.rotation.y)); ng.position.copy(sh.position); ng.quaternion.copy(sh.quaternion);
      },
      paint(c) { tint(pm, c, Q.lack); }, stripe(c) { alt.material = c ? (alt.material === pm ? paintMat(c, Q.lack) : alt.material) : pm; if (c) tint(alt.material, c, Q.lack); },
      neon: setNeon, kleb: setKleb,
      plate(t) { if (!pt) return; pt.map.dispose(); pt.map = plateTex(t); pt.needsUpdate = true; },
      dispose() { root.removeFromParent(); if (folie) folie.weg(); sh.material.dispose(); nm.dispose(); nt.dispose(); pm.dispose(); tm.dispose(); if (pt) { pt.map.dispose(); pt.dispose(); } }
    };
  }
  /* Parkende Autos: alle gleichen Modelle zusammen zeichnen */
  function parked(scene) {
    const B = {}; for (const [x, z, yaw, k, c] of City.parked) { const id = PARK[k % PARK.length]; (B[KARTE.miami ? id + '@' + Math.floor(x / 240) + '|' + Math.floor(z / 240) : id] ||= []).push([x, z, yaw, c]); const S = SPECS[id]; Col.box(x, z, .95, S.L / 2, yaw, World.ground(x, z).y + 1.6); }
    const d = new THREE.Object3D(), c = new THREE.Color(), pms = {};
    for (const key in B) {
      const id = key.split('@')[0], G = geometry(id), L = B[key], fern = o => { scene.add(o); if (KARTE.miami) { const [a, b] = key.split('@')[1].split('|'); Fern.dazu(o, (+a + .5) * 240, (+b + .5) * 240, 400); } }, pm = pms[id] ||= new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, metalness: .28, clearcoat: 1, clearcoatRoughness: .06 });
      for (const [g, m, tint] of [[G.paint, pm, 1], [G.alt, pm, 1], [G.part, partMat], [G.hl, hlMat], [G.tl, new THREE.MeshStandardMaterial({ color: '#8d0f0c', roughness: .3 })]]) { const im = new THREE.InstancedMesh(g, m, L.length); im.frustumCulled = false; im.castShadow = true; L.forEach(([x, z, yaw, cc], i) => { d.position.set(x, World.ground(x, z).y, z); d.rotation.set(0, yaw, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); if (tint) im.setColorAt(i, c.set(cc)); }); fern(im); }
      const wm = new THREE.InstancedMesh(wheelGeo(id), wheelMat, L.length * 4), S = G.S, p = new THREE.Object3D(); wm.frustumCulled = false; wm.castShadow = true; L.forEach(([x, z, yaw], i) => { d.position.set(x, World.ground(x, z).y, z); d.rotation.set(0, yaw, 0); d.updateMatrix(); [[1, S.zf], [-1, S.zf], [1, S.zr], [-1, S.zr]].forEach(([s, wz], k) => { p.position.set(s * G.rad[wz === S.zf ? 0 : 1], S.rw, wz); p.updateMatrix(); p.matrix.premultiply(d.matrix); wm.setMatrixAt(i * 4 + k, p.matrix); }); }); fern(wm);
      const sm = new THREE.InstancedMesh(shGeo, shMat, L.length); sm.frustumCulled = false; sm.renderOrder = 1; L.forEach(([x, z, yaw], i) => { d.position.set(x, World.ground(x, z).y + .05, z); d.rotation.set(0, yaw, 0); d.scale.set(S.tr + 1.15, 1, S.L + .95); d.updateMatrix(); d.scale.set(1, 1, 1); sm.setMatrixAt(i, d.matrix); }); fern(sm);
    }
  }
  const hood = {}; for (const id in SPECS) { const z = SPECS[id].ws[0]; hood[id] = { z: z - .06, y: curve(SPECS[id].topL)(z) + .47, back: SPECS[id].L / 2 + .1, up: curve(SPECS[id].topL)(-1.2) + .1 }; } // Blick über die Motorhaube: knapp vor der Frontscheibe, beim Umsehen hinter dem Heck
  return { SPECS, ORDER, LEISTUNG, OPTIK, teil, tuned, werte, PAINT, NEON, RAUCH, GOLD, ROSE, hood, shade(v) { dark = v; if (shMat) shMat.opacity = v; }, init, build, parked, geometry };
})();
