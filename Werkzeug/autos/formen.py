# Gesicht, Heck und Eigenheiten jedes Autos
from auto import *
EINST = {
 'kitsune': dict(glatt=.025, bogen=dict(v=.10, h=.05, ws=.05, hs=.04), falz=.012, kante=.035, stossv=.485, stossh=.55, tuerv=.76, griffm='schwarz', haubw=.84),
 'tengu': dict(glatt=.04, bogen=dict(v=.2, h=.12, ws=.09, hs=.06), falz=.03, hoch=.7, kante=.07, stossv=None, stossh=.5, rf=.12, haubw=.78),
 'blitz': dict(glatt=.05, bogen=dict(v=.16, h=.1, ws=.1, hs=.06), falz=.035, hoch=.68, kante=.07, rf=.12, stossh=.5, haubw=.78, innenh=-.75, rueckbank=False, tuerv=.84, koffer=False, schulter=.06),
 'donner': dict(glatt=.03, bogen=dict(v=.07, h=.05, ws=.07, hs=.05), falz=.03, hoch=.74, kante=.045, stossv=.50, stossh=.6, haubw=.8, griff='buegel'),
 'flitzer': dict(glatt=.04, bogen=dict(v=.12, h=.06, ws=.08, hs=.05), falz=.02, kante=.06, stossv=.5, stossh=.6, tuerv=.84, koffer=False, steil=True, innenh=-1.72, haubw=.8, rueckbank=True, saeule=.05),
 'brocken': dict(glatt=.02, bogen=dict(v=.03, h=.02, ws=.03, hs=.02), falz=.008, kante=.035, tuerv=.84, koffer=False, radlauf='plast', innenh=-1.95, griff='buegel', griffm='schwarz', haubw=.88, haube=(2.12, .99), sitzz=.25, serienlippe=False, unterheck=False, schwellerleiste=False, schweller=.1, auspz=.05, saeule=.05),
 'oni': dict(glatt=.035, bogen=dict(v=.16, h=.07, ws=.08, hs=.05), falz=.022, kante=.05, stossv=None, stossh=.5, haubw=.8),
 'hako': dict(glatt=.018, bogen=dict(v=.03, h=.03, ws=.04, hs=.03), falz=.01, hoch=.8, kante=.022, griff='buegel', haubw=.9, kofw=.86, unterheck=False, serienlippe=False, schwellerleiste=False, spiegelart='kotfluegel', saeule=.05),
 'kabuto': dict(glatt=.06, bogen=dict(v=.05, h=.05, ws=.05, hs=.04), falz=.03, hoch=.62, kante=.06, rf=.14, griff='buegel', haube=(1.72, .74), haubw=.62, bogenhoch=.95, koffer=False, innenh=-1.1, schulter=.08, unterheck=False, serienlippe=False, schwellerleiste=False, tank=False, saeule=.06, tuerv=.56, sitzm='leder', sitzz=.02, topf=False, auspz=-.04),
 'flamingo': dict(glatt=.025, bogen=dict(v=.05, h=.05, ws=.09, hs=.07), falz=.014, hoch=.8, kante=.035, griff='buegel', haubw=.86, kofw=.72, unterheck=False, serienlippe=False, schwellerleiste=False, sitzm='creme', tuerv=.78, auspz=.06),
 'corsario': dict(glatt=.02, bogen=dict(v=.07, h=.05, ws=.05, hs=.02), falz=.03, hoch=.7, kante=.035, innenh=-.5, rueckbank=False, stossh=.52, koffer=False, tuerv=.84, haube=(1.95, 1.1), haubw=.40, bogenrand=.03, sitzz=.02, saeule=.04, griffy=.12, fensteru=.03),
 'kei': dict(glatt=.025, bogen=dict(v=.06, h=.03, ws=.05, hs=.02), falz=.01, kante=.045, stossv=.5, stossh=.5, haubenfuge=False, koffer=False, innenh=-1.5, tuer4=True, tuerv=1.1, sitzz=-.3, saeule=.05, sitzm='sitz', dreieck=.0),
 'bulli': dict(glatt=.03, bogen=dict(v=.07, h=.03, ws=.06, hs=.02), falz=.012, kante=.05, haubenfuge=False, koffer=False, innenh=-2.05, tuerv=1.66, sitzz=-.45, teiler=1.07, saeule=.05, griff='buegel', griffm='schwarz', dreieck=0),
 'skyline': dict(glatt=.03, bogen=dict(v=.16, h=.07, ws=.08, hs=.05), falz=.02, hoch=.74, kante=.05, tuerv=.84, stossv=.50, stossh=.56, schweller=.10, haubb=.0, haubw=.80),
}
def skyline(s):
    w = .86
    # Scheinwerfer: große Klarglasleuchten, innen Linse und Napf
    L = [(.40, .715), (.44, .585), (.845, .555), (.875, .70), (.80, .745)]
    s.rahmenlampe(L, [lambda: s.auge(.53, .655, .052, tief=.035, art='linse'), lambda: s.auge(.68, .655, .056, tief=.045, art='napf'), lambda: s.leuchtfeld([(.77, .60), (.835, .59), (.85, .685), (.79, .70)], 'blinker', True, .035)], tief=.07, M='schwarz')
    s.gitter([(-.35, .715), (-.33, .625), (.33, .625), (.35, .715)], .05, 'quer', 3, 'schwarz', .006, 'lack'); s.kasten(.11, .03, .012, 0, .67, s.vorn(0, .67) - .004, 'rot', .005)
    s.gitter([(-.56, .455), (-.50, .25), (.50, .25), (.56, .455)], .09, 'waben', 7, 'schwarz', .0035, 'schwarz', kuehler=True, r=.035)
    s.gitter([(.62, .42), (.60, .27), (.80, .285), (.80, .42)], .05, 'quer', 4, 'schwarz', .004, paar=True, r=.03); s.auge(.70, .355, .038, tief=.015, art='linse', ring='schwarz')
    # Heck: vier runde Leuchten
    for x in (.67, .435): s.tasche([(x + .108 * math.cos(t), .775 + .108 * math.sin(t)) for t in np.linspace(0, math.tau, 24, False)], .03, 'schwarz', False, True, 0); s.auge(x, .775, .088, False, .006, 'heckrund', 'schwarz')
    s.tasche([(-.27, .735), (-.27, .50), (.27, .50), (.27, .735)], .03, 'lack', False, r=.03); s.leuchtfeld([(-.13, .915), (-.13, .895), (.13, .895), (.13, .915)], 'heck', paar=False, d=-.004)
    s.tasche([(-.60, .345), (-.56, .26), (.56, .26), (.60, .345)], .05, 'schwarz', False, r=.03); s.leuchtfeld([(.64, .44), (.64, .405), (.80, .41), (.80, .445)], 'rot', d=-.002)
    s.auspuff(.46, .285, .056, False); s.griffm = 'lack'
    for z in (1.28, 1.38):  # Haubenschlitze
        s.fuge([(-.5, z), (-.24, z + .02)], 'y', .7, 3, g=.02, tief=.02, form=s.biegen); s.fuge([(.24, z + .02), (.5, z)], 'y', .7, 3, g=.02, tief=.02, form=s.biegen)
    s.schild = ([0, .50, s.vorn(0, .50) + .012], [0, .615, s.hinten(0, .615) - .0], 0)

def kitsune(s):
    s.klappauge(.49, 1.70, .36, .15, .27); s.gitter([(-.30, .655), (-.30, .575), (.30, .575), (.30, .655)], .035, 'quer', 3, 'schwarz', .004, 'schwarz', r=.012); s.kasten(.16, .022, .01, 0, .69, s.vorn(0, .69) + .001, 'rot', .003)
    s.rahmenlampe([(.36, .665), (.36, .565), (.70, .575), (.745, .66)], [lambda: s.leuchtfeld([(.52, .655), (.52, .575), (.69, .585), (.725, .65)], 'blinker', True, .02), lambda: s.leuchtfeld([(.375, .65), (.375, .58), (.505, .575), (.505, .655)], 'weiss', True, .02)], tief=.03, M='spiegel', r=.012)
    s.stange(.445, .085, .012, 'schwarz', True, dick=.05, um=.35, e=5); s.gitter([(-.42, .375), (-.38, .265), (.38, .265), (.42, .375)], .06, 'waben', 5, 'schwarz', .003, kuehler=True); s.auge(.56, .33, .042, tief=.0, art='rund', ring='schwarz')
    s.tasche([(-.76, .79), (-.765, .605), (.765, .605), (.76, .79)], .02, 'glanz', False, r=.02)
    for P, M in (([(.50, .775), (.50, .62), (.745, .62), (.74, .775)], 'heck'), ([(.395, .775), (.395, .70), (.49, .70), (.49, .775)], 'blinker'), ([(.395, .69), (.395, .62), (.49, .62), (.49, .69)], 'weiss')): s.leuchtfeld(P, M, False, .004)
    for y in (.66, .70, .74): s.vornleiste(y, .74, 'glanz', .0035, -.004, False)
    s.stange(.48, .1, .012, 'schwarz', False, dick=.05, um=.35, e=5); s.auspuff(.48, .245, .036, False); s.leiste(.475, .80, -.72, 'schwarz', .011); s.schild = ([0, .47, s.vorn(0, .46) + .045], [0, .695, s.hinten(0, .695) - .004], 0)
def tengu(s):
    L = [(.33, .575), (.46, .495), (.80, .495), (.865, .60), (.74, .655), (.5, .64)]
    s.rahmenlampe(L, [lambda: s.auge(.47, .568, .052, tief=.03), lambda: s.auge(.605, .575, .058, tief=.045, art='napf'), lambda: s.auge(.725, .575, .045, tief=.05, art='napf'), lambda: s.leuchtfeld([(.77, .52), (.805, .52), (.845, .60), (.78, .625)], 'blinker', True, .04)], tief=.075, r=.05)
    s.gitter([(-.40, .44), (-.46, .245), (.46, .245), (.40, .44)], .1, 'quer', 5, 'schwarz', .006, 'schwarz', r=.06, kuehler=True); s.gitter([(.54, .41), (.56, .26), (.78, .28), (.76, .40)], .07, 'quer', 3, 'schwarz', .005, paar=True, r=.045); s.auge(.66, .335, .035, tief=.01, ring='schwarz')
    s.dreh([(.0001, .004), (.03, .003), (.036, 0)][::-1], 'chrom', (0, .60, s.vorn(0, .60)), 'z', 20)
    s.rahmenlampe([(.27, .82), (.30, .665), (.78, .665), (.83, .75), (.79, .83)], [lambda: s.auge(.70, .75, .066, False, .022, 'heckrund', 'chrom'), lambda: s.auge(.545, .75, .06, False, .018, 'heckrund', 'chrom'), lambda: s.leuchtfeld([(.33, .80), (.34, .69), (.455, .69), (.455, .80)], 'weiss', False, .018, .02)], False, .04, .045, 'klar')
    s.tasche([(-.25, .72), (-.25, .52), (.25, .52), (.25, .72)], .025, 'lack', False, r=.04); s.auspuff(.5, .285, .062, False); s.schild = ([0, .47, s.vorn(0, .48) + .012], [0, .62, s.hinten(0, .62)], 0)
def blitz(s):
    s.taschey([(.44, 2.03), (.52, 2.10), (.70, 1.96), (.80, 1.70), (.72, 1.66), (.55, 1.86)], .05, 'schwarz', 'klar', .04)
    for x, z, r in ((.52, 1.99, .038), (.62, 1.87, .038), (.71, 1.76, .032)): y = s.oben(x, z) - .012; s.dreh([(r * 1.1, -.04), (r * 1.1, 0), (r * .95, .005)], 'chrom', (x, y - .006, z), 'z', 18, rx=-.75, spiegel=True); s.dreh([(r * .95, .0), (r * .6, .012), (.0001, .018)], 'licht', (x, y - .006, z), 'z', 16, rx=-.75, spiegel=True, glatt=80)
    s.gitter([(-.30, .365), (-.34, .235), (.34, .235), (.30, .365)], .07, 'waben', 5, 'schwarz', .003, kuehler=True); s.gitter([(.40, .38), (.42, .245), (.64, .26), (.62, .385)], .07, 'quer', 3, 'schwarz', .005, paar=True, r=.03)
    s.leuchtfeld([(.50, .435), (.51, .41), (.64, .415), (.62, .445)], 'blinker', True, -.001); s.dreh([(.03, 0), (.026, .003), (.0001, .004)], 'gold', (0, .44, s.vorn(0, .44)), 'z', 18, rx=-.5)
    s.gitter([(-.74, .755), (-.76, .585), (.76, .585), (.74, .755)], .035, 'quer', 7, 'schwarz', .004, 'schwarz', False, r=.03)
    for x in (.63, .46): s.auge(x, .67, .066, False, -.005, 'heckrund', 'schwarz')
    s.taschex([(-.5, .64), (-.56, .44), (-.84, .40), (-.80, .68)], .09, 'schwarz', .05); [s.fuge([(-.42, z), (0, z - .03), (.42, z)], 'y', .6, 3, g=.028, tief=.025) for z in (-1.66, -1.76, -1.86)]
    s.tasche([(-.62, .41), (-.58, .31), (.58, .31), (.62, .41)], .08, 'schwarz', False, r=.03); s.auspuff(.26, .34, .05, True); s.schild = ([0, .30, s.vorn(0, .32) + .012], [0, .49, s.hinten(0, .49) - .012], 0)
def donner(s):
    s.gitter([(-.80, .745), (-.775, .535), (.775, .535), (.80, .745)], .085, 'quer', 5, 'schwarz', .006, 'glanz', r=.045)
    for x, r in ((.655, .073), (.475, .066)): s.auge(x, .64, r, art='rund', ring='chrom', z=s.vorn(x, .64) - .012)
    s.kasten(.14, .05, .012, 0, .64, s.vorn(0, .64) - .012, 'chrom', .005); s.gitter([(-.52, .40), (-.48, .285), (.48, .285), (.52, .40)], .07, 'waben', 5, 'schwarz', .0035, kuehler=True); s.rahmenlampe([(.60, .40), (.60, .33), (.79, .34), (.79, .40)], [lambda: s.leuchtfeld([(.70, .39), (.70, .345), (.78, .35), (.78, .39)], 'blinker', True, .012), lambda: s.auge(.648, .365, .026, tief=.02)], tief=.04, r=.012)
    b = s.oben(0, 1.35); P = eck([(1.78, b - .05), (1.66, b + .055), (1.25, b + .06), (.95, b + .01), (.95, b - .05)], [.01, .03, .12, .05, .01], 5); o = prisma(P, 'x', -.27, .27, 'lack'); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > 1.2], offset=.03, segments=3, affect='EDGES', profile=.5); bm.to_mesh(o.data); bm.free(); o = bool_(o, s.kl(.44, .032, .12, 0, b + .024, 1.72, 'schwarz', .01)); s.teile.append((o, 35, 'teil'))
    s.tasche([(-.82, .845), (-.82, .675), (.82, .675), (.82, .845)], .03, 'glanz', False, r=.025)
    for k in range(3): x = .775 - k * .155; s.leuchtfeld([(x - .135, .825), (x - .135, .695), (x, .695), (x, .825)], 'heck', False, .008, .012); s.leuchtfeld([(x - .10, .79), (x - .10, .73), (x - .035, .73), (x - .035, .79)], 'dunkelrot', False, .006, .008)
    s.tasche([(-.24, .585), (-.24, .41), (.24, .41), (.24, .585)], .025, 'lack', False, r=.02); s.stange(.60, .05, .006, 'chrom', False, dick=.03, um=.3); s.stange(.475, .04, .004, 'chrom', True, dick=.03, um=.25); s.auspuff(.52, .285, .05, True); s.schild = ([0, .44, s.vorn(0, .44) + .03], [0, .50, s.hinten(0, .50) + .01], 0)
def flitzer(s):
    L = [(.33, .665), (.36, .575), (.70, .56), (.765, .69), (.66, .735)]; s.rahmenlampe(L, [lambda: s.auge(.46, .628, .046, tief=.03), lambda: s.auge(.585, .638, .052, tief=.05, art='napf'), lambda: s.leuchtfeld([(.66, .58), (.70, .58), (.745, .685), (.675, .71)], 'blinker', True, .04)], tief=.075, r=.035)
    s.gitter([(-.27, .655), (-.25, .60), (.25, .60), (.27, .655)], .04, 'quer', 2, 'schwarz', .005, 'chrom', r=.02); s.dreh([(.034, 0), (.03, .006), (.0001, .007)], 'chrom', (0, .628, s.vorn(0, .628) - .004), 'z', 20)
    s.gitter([(-.40, .41), (-.44, .27), (.44, .27), (.40, .41)], .07, 'waben', 6, 'schwarz', .003, r=.04, kuehler=True); s.gitter([(.52, .40), (.53, .30), (.68, .31), (.67, .40)], .05, 'quer', 3, 'schwarz', .004, paar=True, r=.03); s.auge(.6, .353, .035, tief=.01, ring='schwarz')
    s.rahmenlampe([(.50, .96), (.56, .72), (.80, .72), (.83, .98)], [lambda: s.leuchtfeld([(.59, .87), (.60, .80), (.80, .80), (.81, .95), (.57, .95)], 'heck', False, .02, .02), lambda: s.auge(.66, .765, .026, False, .02, 'napf', 'chrom')], False, .035, .035)
    s.fuge(eck([(-.52, 1.3), (-.55, .62), (.55, .62), (.52, 1.3)], .06, 5, False), 'z', s.z0 - .5, s.z0 + .5); s.tasche([(-.24, .90), (-.24, .71), (.24, .71), (.24, .90)], .02, 'lack', False, r=.025); s.auspuff(.42, .285, .04, False); s.schild = ([0, .47, s.vorn(0, .47) + .012], [0, .805, s.hinten(0, .805) + .012], 0)
def brocken(s):
    s.gitter([(-.47, 1.0), (-.47, .79), (.47, .79), (.47, 1.0)], .05, 'laengs', 9, 'dunkelalu', .012, 'schwarz', r=.02, dm=.012); s.tasche([(.50, 1.01), (.50, .78), (.80, .78), (.80, 1.01)], .02, 'schwarz', True, True, .03); s.auge(.65, .895, .093, art='rund', ring='dunkelalu', z=s.vorn(.65, .895) - .012)
    zf = s.vorn(0, .8); s.stange(.64, .2, .07, 'plast', True, w=.93, dick=.17, um=.3, e=4.5, basis=.75); s.auge(.62, .64, .045, art='rund', ring='schwarz', z=zf + .145); s.kasten(.42, .07, .02, 0, .62, zf + .16, 'schwarz', .01); s.rohr([(-.12, .62, zf + .165), (.12, .62, zf + .165)], .02, 'alu', 8)
    s.rohr(rund([(-.40, .58, zf + .15), (-.40, 1.06, zf + .17), (.40, 1.06, zf + .17), (.40, .58, zf + .15)], [.1, .1], 5, [2, 4, 2]), .026, 'dunkelalu', 10); s.rohr([(-.40, .86, zf + .165), (.40, .86, zf + .165)], .018, 'dunkelalu', 8); s.leuchtfeld([(.815, .98), (.815, .86), (.90, .86), (.90, .98)], 'blinker', True, -.004)
    for g in (1, -1): s.kasten(.02, .05, .11, g * (s.seite(1.95, 1.02) + .004), 1.02, 1.95, 'blinker', .008)
    L = S = s.S; l = S['zf'] - S['zr'] - 2 * S['arch'] - .1; zm = (S['zf'] + S['zr']) / 2; x = s.seite(zm, .6); s.kasten(.17, .035, l, x + .05, .49, zm, 'plast', .015, spiegel=True, seg=2); s.rohr([(x + .13, .49, zm - l / 2), (x + .13, .49, zm + l / 2)], .025, 'dunkelalu', 8, spiegel=True); s.kasten(.03, .1, l, x + .002, .60, zm, 'plast', .01, spiegel=True)
    zh = s.hinten(0, .9); s.stange(.60, .17, .05, 'plast', False, w=.93, dick=.16, um=.3, e=4.5, basis=.75); s.rahmenlampe([(.74, 1.16), (.74, .80), (.88, .80), (.88, 1.16)], [lambda: s.leuchtfeld([(.752, 1.145), (.752, 1.0), (.87, 1.0), (.87, 1.145)], 'heck', False, .012), lambda: s.leuchtfeld([(.752, .985), (.752, .91), (.87, .91), (.87, .985)], 'blinker', False, .012), lambda: s.leuchtfeld([(.752, .895), (.752, .815), (.87, .815), (.87, .895)], 'weiss', False, .012)], False, .02, .012, 'klar')
    s.fuge(eck([(-.70, 1.9), (-.70, .76), (.70, .76), (.70, 1.9)], .05, 4, False), 'z', s.z0 - .5, s.z0 + .5); r = .36; s.dreh([(r * .6, -.02), (r * .9, -.03), (r, .02), (r, .16), (r * .92, .2), (r * .62, .2), (r * .6, .17)], 'gummi', (-.06, 1.13, zh - .03), '-z', 36); s.dreh([(r * .62, .18), (r * .55, .13), (r * .3, .15), (r * .25, .18), (.0001, .185)], 'lack', (-.06, 1.13, zh - .03), '-z', 30)
    for x in (.66, -.66): s.rohr([(x, s.oben(x * .98, .22) + .06, .22), (x, s.oben(x, -1.9) + .075, -1.95)], .017, 'schwarz', 8)
    for z in np.linspace(.1, -1.85, 6): s.rohr([(x, s.oben(0, z) + .065, z) for x in np.linspace(-.66, .66, 3)], .013, 'schwarz', 6); [s.kasten(.03, .07, .05, g * .66, s.oben(.66, z) + .03, z, 'schwarz', .005) for g in (1, -1)]
    y = s.oben(0, .2) + .1; s.kasten(1.1, .075, .07, 0, y, .28, 'schwarz', .015); [s.kasten(.115, .05, .012, -.45 + i * .18, y, .318, 'licht', .005) for i in range(6)]; s.rohr([(.80, 1.18, .95), (.83, 1.5, .78), (.80, 1.93, .42)], .03, 'schwarz', 8); s.kasten(.1, .12, .08, .80, 1.99, .42, 'schwarz', .02)
    s.auspuff(.55, .47, .035, False); s.schild = ([0, .71, zf + .185], [.0, .60, zh - .145], .52)
def oni(s):
    L = [(.20, .49), (.38, .455), (.79, .565), (.80, .645), (.60, .615)]; s.rahmenlampe(L, [lambda: s.auge(.48, .537, .04, tief=.028, ring='rot'), lambda: s.auge(.63, .575, .04, tief=.045, ring='rot'), lambda: s.leuchtfeld([(.225, .49), (.37, .465), (.40, .475), (.40, .487), (.26, .497)], 'licht', True, .012, .004)], tief=.07, r=.018)
    s.gitter([(-.52, .425), (-.60, .225), (.60, .225), (.52, .425)], .1, 'waben', 6, 'schwarz', .0035, 'schwarz', r=.03, kuehler=True); s.gitter([(.66, .40), (.65, .25), (.79, .27), (.78, .42)], .06, 'quer', 3, 'schwarz', .005, paar=True, r=.025)
    for g in (1, -1): x = .47 * g; z = s.vorn(x, .42); s.rohr([(x, .43, z - .03), (x * .99, .36, z + .006), (x * .96, .29, z + .018), (x * .92, .235, z + .012)], [.03, .027, .017, .002], 'weiss', 10)
    s.rohr([(.36, .22, s.vorn(.36, .24)), (.36, .20, s.vorn(.36, .24) + .05), (.36, .15, s.vorn(.36, .24) + .06)], [.008, .012, .008], 'rot', 6)
    s.taschey([(.14, 1.42), (.16, 1.05), (.42, 1.05), (.46, 1.42)], .03, 'schwarz', r=.03)
    for k in range(3):
        for g in (1, -1): z = 1.11 + k * .11; s.kasten(.27, .012, .09, g * .30, s.oben(.3, z) - .008, z, 'lack', .004, rx=-.25, rz=-g * .05)
    s.tasche([(-.80, .80), (-.80, .645), (.80, .645), (.80, .80)], .025, 'glanz', False, r=.02); s.leuchtfeld([(-.78, .785), (-.78, .768), (.78, .768), (.78, .785)], 'heck', False, .01, .003, False)
    for k in range(3): x = .74 - k * .1; s.leuchtfeld([(x - .05, .755), (x - .10, .66), (x - .055, .66), (x, .755)], 'heck', False, .01, .006)
    s.tasche([(-.62, .36), (-.58, .235), (.58, .235), (.62, .36)], .08, 'schwarz', False, r=.02); [s.flosse([(s.z0 - .0, .35), (s.z0 + .2, .35), (s.z0 + .2, .22), (s.z0 - .0, .22)], x, .008, 'carbon') for x in np.linspace(-.45, .45, 6)]; s.auspuff(.42, .29, .065, False)
    for g in (1, -1): s.dreh([(.014, 0), (.014, .006), (.0001, .007)], 'alu', (g * .5, s.oben(.5, 1.72) - .001, 1.72), 'y', 12)
    s.schild = ([0, .46, s.vorn(0, .46) + .012], [0, .5, s.hinten(0, .5) - .012], 0)
def hako(s):
    s.gitter([(-.775, .80), (-.775, .565), (.775, .565), (.775, .80)], .05, 'quer', 8, 'dunkelalu', .004, 'chrom', r=.025)
    for x in (.675, .50): s.auge(x, .683, .07, art='rund', z=s.vorn(x, .683) - .018)
    s.kasten(.11, .035, .012, 0, .685, s.vorn(0, .685) - .008, 'rot', .004); s.stange(.50, .075, .03, 'chrom', True, dick=.045, um=.3); s.leuchtfeld([(.52, .435), (.52, .39), (.72, .39), (.72, .435)], 'blinker', True, -.006); s.gitter([(-.40, .44), (-.40, .385), (.40, .385), (.40, .44)], .04, 'quer', 2, 'schwarz', .004, r=.012)
    s.tasche([(-.765, .80), (-.765, .60), (.765, .60), (.765, .80)], .018, 'glanz', False, r=.02); [s.auge(x, .70, .068, False, .0, 'heckrund', 'chrom') for x in (.66, .485)]; s.vornleiste(.795, .76, 'chrom', .006, 0, False); s.vornleiste(.605, .76, 'chrom', .006, 0, False); s.stange(.50, .075, .03, 'chrom', False, dick=.045, um=.3)
    f = lambda z: float(s.belt(z)) - .055; s.leiste(f, 2.02, -2.02, 'chrom', .006, 40); s.fuge([(-.72, .645), (-.9, .655), (-1.9, .67)], 'x', -3, 3, g=.008, tief=.006); s.auspuff(.5, .30, .032, False); s.schild = ([0, .42, s.vorn(0, .42) + .02], [0, .70, s.hinten(0, .70) + .004], 0)
def kabuto(s):
    z = s.vorn(.50, .62); s.dreh([(.06, -.34), (.11, -.2), (.128, -.08), (.13, .0)], 'lack', (.575, .655, z + .02), 'z', 28, rx=-.1, spiegel=True, glatt=60); s.auge(.575, .655, .115, art='rund', z=z + .02, rx=-.1)
    for vorn, zz in ((True, s.z1), (False, s.z0)):
        g = 1 if vorn else -1; L = [(x, .40, zz + g * (.10 - .16 * abs(x / .8)**3)) for x in np.linspace(-.76, .76, 15)]; s.rohr(L, [.02] + [.038] * 13 + [.02], 'chrom', 10); [s.rohr([(x, .33, zz + g * .10), (x, .43, zz + g * .145), (x, .52, zz + g * .11)], [.016, .026, .016], 'chrom', 8, spiegel=True) for x in (.36,)]; s.rohr([(.36, .40, zz - g * .15), (.36, .40, zz + g * .09)], .02, 'schwarz', 6, spiegel=True)
    s.dreh([(.045, 0), (.04, .006), (.0001, .009)], 'chrom', (0, s.oben(0, 1.6) - .002, 1.6), 'y', 20, rx=.35); s.rohr([(0, s.oben(0, v) + .004, v) for v in np.linspace(1.5, .78, 10)], .007, 'chrom', 6); S = s.S; zm = (S['zf'] + S['zr']) / 2; l = S['zf'] - S['zr'] - 2 * S['arch'] + .06; x = s.seite(zm, .4); s.kasten(.2, .03, l, x + .05, .29, zm, 'gummi', .012, spiegel=True, seg=2); s.rohr([(x + .15, .295, zm - l / 2), (x + .15, .295, zm + l / 2)], .012, 'chrom', 8, spiegel=True)
    s.leiste(lambda v: float(s.belt(v)) - .035, .98, -1.35, 'chrom', .007, 30); s.auge(.62, .62, .05, False, -.03, 'heckrund', 'chrom'); s.dreh([(.045, 0), (.03, .03), (.012, .05), (.0001, .055)], 'blinker', (.60, s.oben(.60, 1.3) - .004, 1.3), 'y', 12, spiegel=True)
    for k in range(7): z = -1.40 - k * .035; s.fuge([(-.22, z), (.22, z)], 'y', .7, 3, g=.014, tief=.02)
    s.fuge(dicht(eck([(-.34, -1.55), (-.30, -1.34), (.30, -1.34), (.34, -1.55)], .05, 4, False), .08), 'y', .55, 3); s.kasten(.12, .05, .05, 0, .83, s.hinten(0, .83) - .01, 'chrom', .015); s.auspuff(.24, .27, .024, True, 'chrom'); s.schild = ([0, .40, s.z1 + .16], [0, .66, s.hinten(0, .62) - .03], .25)
def flamingo(s):
    s.flossen('teil')
    s.tasche([(-.85, .79), (-.85, .545), (.85, .545), (.85, .79)], .05, 'schwarz', r=.05); s.rohr([(x, y, s.vorn(x, y) + .002) for x, y in dicht(eck([(-.85, .79), (-.85, .545), (.85, .545), (.85, .79)], .05, 4), .06)], .011, 'chrom', 6, True)
    for x in (.745, .57): s.auge(x, .672, .078, art='rund', z=s.vorn(x, .672) - .01)
    for x in np.linspace(-.44, .44, 15): s.rohr([(x, .56, s.vorn(x, .6) - .018), (x, .78, s.vorn(x, .74) - .018)], .008, 'chrom', 6)
    for y in (.61, .67, .73): s.vornleiste(y, .465, 'chrom', .009, -.01)
    s.stange(.45, .13, .05, 'chrom', True, dick=.1, um=.35, e=2.4); s.dreh([(.06, -.04), (.058, .03), (.045, .08), (.02, .11), (.0001, .115)], 'chrom', (.46, .47, s.vorn(.46, .47) + .08), 'z', 18, spiegel=True, glatt=70); s.rahmenlampe([(.60, .385), (.60, .34), (.78, .34), (.78, .385)], [lambda: s.leuchtfeld([(.61, .38), (.61, .345), (.77, .345), (.77, .38)], 'blinker', True, .01)], tief=.02, r=.008)
    s.leiste(.79, 2.5, -2.45, 'chrom', .010, 46); s.leiste(.50, .98, -.9, 'chrom', .012, 14); s.leiste(.33, 1.1, -1.0, 'chrom', .014, 12); s.rohr([(0, s.oben(0, z) + .006, z) for z in np.linspace(1.1, 2.4, 9)], .01, 'chrom', 6); s.dreh([(.0001, .05), (.02, .02), (.03, -.02), (.018, -.1), (.0001, -.16)][::-1], 'chrom', (0, s.oben(0, 2.42) + .03, 2.44), 'z', 12)
    s.tasche([(-.78, .74), (-.78, .58), (.78, .58), (.78, .74)], .03, 'schwarz', False, r=.04); [s.rohr([(x, .59, s.hinten(x, .62) + .01), (x, .73, s.hinten(x, .72) + .01)], .007, 'chrom', 6) for x in np.linspace(-.72, .72, 21)]; s.vornleiste(.66, .77, 'chrom', .009, -.005, False); s.stange(.46, .14, .05, 'chrom', False, dick=.1, um=.35, e=2.4); s.auge(.72, .47, .05, False, -.118, 'heckrund', 'chrom'); s.auspuff(.5, .30, .032, True, 'chrom'); s.schild = ([0, .455, s.vorn(0, .45) + .118], [0, .49, s.hinten(0, .49) - .115], 0)
def corsario(s):
    s.gitter([(-.46, .36), (-.46, .285), (.46, .285), (.46, .36)], .06, 'quer', 3, 'schwarz', .004, r=.015); s.rahmenlampe([(.50, .365), (.50, .285), (.80, .295), (.80, .37)], [lambda: s.leuchtfeld([(.51, .355), (.51, .295), (.66, .30), (.66, .36)], 'licht', True, .018), lambda: s.leuchtfeld([(.67, .36), (.67, .30), (.79, .305), (.79, .365)], 'blinker', True, .018)], tief=.035, r=.01)
    for g in (1, -1): s.fuge(dicht(eck([(g * .40, 1.82), (g * .40, 1.52), (g * .74, 1.52), (g * .70, 1.82)], .03, 4), .08), 'y', .45, 3, True, .006)
    s.taschey([(.18, 1.34), (.22, 1.14), (.5, 1.14), (.46, 1.34)], .025, 'schwarz', r=.02); s.taschex([(-.52, .63), (-.30, .50), (-.84, .42), (-.84, .66)], .1, 'schwarz', .025); s.taschex([(-.76, .88), (-.76, .815), (-1.05, .84), (-1.02, .905)], .05, 'schwarz', .012)
    for k in range(7): z = -.68 - k * .17; w = .46 - k * .006; s.taschey([(-w, z), (w, z), (w, z - .1), (-w, z - .1)], .03, 'schwarz', r=.01, paar=False, y=.7); s.kasten(w * 2 - .01, .012, .13, 0, s.oben(0, z - .05) + .006, z - .055, 'schwarz', .003, rx=.18)
    s.tasche([(-.82, .80), (-.80, .58), (.80, .58), (.82, .80)], .03, 'schwarz', False, r=.02)
    for k in range(3): x = .78 - k * .125; s.leuchtfeld([(x - .11, .775), (x - .11, .63), (x, .63), (x, .775)], ('blinker', 'heck', 'heck')[k], False, .006, .012)
    for y in np.linspace(.605, .78, 6): s.vornleiste(y, .38, 'dunkelalu', .005, -.012, False)
    s.leiste(.50, .86, -.28, 'schwarz', .008); s.tasche([(-.6, .44), (-.6, .33), (.6, .33), (.6, .44)], .06, 'schwarz', False, r=.02); [s.auspuff(x, .345, .034, True) for x in (.30, .39)]; s.schild = ([0, .32, s.vorn(0, .32) + .012], [0, .505, s.hinten(0, .505) - .012], 0)
def kei(s):
    s.rahmenlampe([(.33, .80), (.35, .635), (.60, .625), (.655, .82)], [lambda: s.auge(.46, .715, .066, tief=.045, art='napf'), lambda: s.leuchtfeld([(.565, .64), (.60, .64), (.64, .80), (.575, .80)], 'blinker', True, .03)], tief=.07, r=.03); s.gitter([(-.29, .745), (-.29, .675), (.29, .675), (.29, .745)], .03, 'quer', 2, 'schwarz', .006, 'chrom', r=.015); s.gitter([(-.34, .40), (-.34, .30), (.34, .30), (.34, .40)], .05, 'quer', 3, 'schwarz', .005, r=.02); s.auge(.48, .36, .034, tief=.0, art='rund', ring='schwarz')
    s.rahmenlampe([(.585, .96), (.585, .62), (.70, .62), (.70, .96)], [lambda: s.leuchtfeld([(.595, .95), (.595, .80), (.69, .80), (.69, .95)], 'heck', False, .012), lambda: s.leuchtfeld([(.595, .79), (.595, .72), (.69, .72), (.69, .79)], 'blinker', False, .012), lambda: s.leuchtfeld([(.595, .71), (.595, .63), (.69, .63), (.69, .71)], 'weiss', False, .012)], False, .02, .012, 'klar')
    s.fuge(eck([(-.56, 1.78), (-.57, .53), (.57, .53), (.56, 1.78)], .05, 4, False), 'z', s.z0 - .5, s.z0 + .5); s.kasten(.34, .035, .03, 0, .90, s.hinten(0, .9) - .006, 'chrom', .01); s.fuge([(-.72, 1.10), (-1.45, 1.10)], 'x', -3, 3, g=.02, tief=.012); s.auspuff(.36, .25, .022, False); s.schild = ([0, .47, s.vorn(0, .47) + .012], [0, .75, s.hinten(0, .75) - .006], 0)
def bulli(s):
    s.tasche([(-.72, .86), (-.70, .655), (.70, .655), (.72, .86)], .03, 'schwarz', r=.03); [s.vornleiste(y, .42, 'schwarz', .006, -.008) for y in np.linspace(.68, .84, 6)]; s.auge(.575, .757, .078, art='rund', z=s.vorn(.575, .757) - .012); s.dreh([(.085, .0), (.085, .008), (.072, .010), (.07, .004)], 'chrom', (0, .757, s.vorn(0, .757) - .006), 'z', 28); [s.kasten(.105 - abs(q) * 1.2, .009, .008, 0, .757 + q, s.vorn(0, .757), 'chrom', .002) for q in (-.03, 0, .03)]
    s.leuchtfeld([(.60, .615), (.60, .565), (.72, .565), (.74, .62)], 'blinker', True, -.004); s.stange(.45, .15, .03, 'plast', True, dick=.1, um=.4, e=4); s.stange(.46, .15, .03, 'plast', False, dick=.1, um=.4, e=4)
    s.rahmenlampe([(.74, 1.02), (.74, .64), (.88, .64), (.88, 1.02)], [lambda: s.leuchtfeld([(.752, 1.01), (.752, .86), (.87, .86), (.87, 1.01)], 'heck', False, .012), lambda: s.leuchtfeld([(.752, .85), (.752, .76), (.87, .76), (.87, .85)], 'blinker', False, .012), lambda: s.leuchtfeld([(.752, .75), (.752, .65), (.87, .65), (.87, .75)], 'weiss', False, .012)], False, .02, .012, 'klar')
    s.fuge(eck([(-.70, 1.9), (-.71, .58), (.71, .58), (.70, 1.9)], .06, 4, False), 'z', s.z0 - .5, s.z0 + .5); s.leiste(1.07, 1.95, -2.1, 'chrom', .007, 30); s.fuge([(.5, 1.16), (-2.0, 1.16)], 'x', -3, -.3, g=.016, tief=.012); s.auspuff(.45, .26, .026, False); s.schild = ([0, .455, s.vorn(0, .46) + .09], [0, .80, s.hinten(0, .80) - .006], 0)
FORM = {k: globals()[k] for k in EINST}
