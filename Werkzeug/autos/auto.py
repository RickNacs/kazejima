# Ein ganzes Auto bauen: Karosserie ausschneiden, Scheiben, Fugen, Lichter, Innenraum, Anbauteile
from kern import *
def V2(*p): return [tuple(q) for q in p]
def spg(P): return [(-x, y) for x, y in P][::-1]
class Bau(Auto):
    def __init__(s, id, kit=0, **G):
        super().__init__(id, kit, **G); s.K = s.haut(0, grob=True); s.K.name = 'karosse'; s.cab = s.S['ws'] and True
        S = s.S; s.w0 = float(s.half((S['side'][0] + S['side'][1]) / 2)); s.yu = float(s.bot(0)); s.links = id in ('donner', 'flamingo', 'corsario', 'brocken', 'bulli')
    # ---- Schneiden ----
    def schn(s, C, tief=None, M=None):
        """Körper C abziehen; tief: nur bis zu dieser Tiefe unter der Haut"""
        if tief is not None: C = bool_(C, s.haut(tief, M or C.get('M') or 'schwarz', grob=True))
        s.K = bool_(s.K, C)
    def stueck(s, C, d, M, glatt=60, gruppe='teil'):
        """Stück der Haut (d unter der Oberfläche) innerhalb von C, nur die Außenseite"""
        h = bool_(s.haut(d, 'gold', grob=True), C, 'INTERSECT'); bm = bmesh.new(); bm.from_mesh(h.data); g = mi('gold'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index != g], context='FACES'); [setattr(f, 'material_index', mi(M)) for f in bm.faces]; bm.to_mesh(h.data); bm.free(); s.teile.append((h, glatt, gruppe)); h['haut'] = 1; return h
    def zkoerper(s, P, M, vorn=True): return prisma(P, 'z', (s.z1 - .75) if vorn else (s.z0 - .6), (s.z1 + .6) if vorn else (s.z0 + .6), M)
    def tasche(s, P, tief, M='schwarz', vorn=True, paar=False, r=.02, glas=None, luft=.003, glasd=.001):
        """Vertiefung vorn oder hinten, auf Wunsch mit Scheibe davor. P in (x, y)"""
        for Q in ([P, spg(P)] if paar else [P]):
            E_ = eck(Q, r, 4) if r else np.array(Q, float); s.schn(s.zkoerper(E_, M, vorn), tief, M)
            if glas: s.stueck(s.zkoerper(innen(E_, luft), 'fuge', vorn), glasd, glas)
    def fuge(s, P, achse, a, b, zu=False, g=.0055, tief=.014, form=None): s.schn(band(P, g, achse, a, b, 'fuge', zu, form), tief, 'fuge')
    def bogenform(s, V): return s.biegen(V)
    # ---- Karosserie ----
    def scheiben(s):
        S, G = s.S, s.G; rw, ws, si, pf = s.rw, S['ws'], S['side'], S['pillar']; B = []
        d = G.get('dachdicke', .03)
        # Innenraum aushöhlen
        zv, zh = ws[0] - .02, G.get('innenh', (S['rwz'][1] + .12) if S['rwz'][1] else s.z0 + .1); yb = float(s.belt((si[0] + si[1]) / 2)); rk = S['rw'] + S['arch'] + .035; bo = s.yu + .09; fv, fh = S['zf'] - S['arch'] - .05, S['zr'] + S['arch'] + .05; yd = min(yb - .05, s.top(zv) - .1)
        P = [(fh, bo), (min(fv, zv), bo), (min(fv, zv), min(rk, yd)), (zv, max(min(rk, yd), yb - .2) if zv > fv else yd), (zv, 3), (zh, 3), (zh, min(rk, yb - .04)), (fh, min(rk, yb - .04))]; s.cav = (zh, zv, bo, rk)
        C = bool_(s.haut(d, 'innen', grob=True), prisma(P, 'x', -3, 3, 'innen'), 'INTERSECT'); s.schn(C)
        # Windschutzscheibe, Heckscheibe (von oben gesehen), Seitenfenster
        def oben(za, zb, ra, rb, M):
            A = np.array([(-(rw(za) - ra), za), ((rw(za) - ra), za), ((rw(zb) - rb), zb), (-(rw(zb) - rb), zb)]); E_ = dicht(eck(A, [.07, .07, .05, .05], 5), .1); return E_
        rs = G.get('saeule', .045)
        W = oben(ws[0] - .015, ws[1] + .01, rs + .02, rs, 'schwarz'); B.append(('y', W, .55))
        if S['rwz'][0]:
            z0_, z1_ = S['rwz']; 
            if abs(z0_ - z1_) > .1: B.append(('y', oben(z1_ + .04, z0_ - .015, rs + .03, rs + .01, 'schwarz'), .55))
        else: yt = float(s.top(s.z0 + .2)); yg = float(s.belt(s.z0 + .2)); w = float(rw(s.z0 + .1)); B.append(('zh', eck([(-w + .09, yg + .05), (w - .09, yg + .05), (w - .13, yt - .14), (-w + .13, yt - .14)], .05), 0))
        for ax, P, y in B:
            def form(V): 
                return s.biegen(V)
            C = prisma(P, 'y', y, 3, 'gummi', form) if ax == 'y' else prisma(P, 'z', s.z0 - .5, s.z0 + .5, 'gummi'); s.schn(C)
            Q = innen(P, .012); C = prisma(Q, 'y', y, 3, 'fuge', form) if ax == 'y' else prisma(Q, 'z', s.z0 - .5, s.z0 + .5, 'fuge'); s.stueck(C, .006, 'glas')
            # Gummi rund um die Scheibe
            C = prisma(innen(P, -.001), 'y', y, 3, 'fuge', form) if ax == 'y' else prisma(innen(P, -.001), 'z', s.z0 - .5, s.z0 + .5, 'fuge'); C2 = prisma(innen(P, .02), 'y', y - .1, 3.1, 'fuge', form) if ax == 'y' else prisma(innen(P, .02), 'z', s.z0 - .6, s.z0 + .6, 'fuge'); s.stueck(bool_(C, C2), .004, 'glanz' if not S.get('chrom') else 'chrom')
        zl = np.linspace(si[0] - G.get('dreieck', .02), si[1], 90); un = s.belt(zl) + G.get('fensteru', .034); sl = np.abs(np.gradient(s.top(zl), zl)); ob = np.minimum(s.belt(zl) + (s.top(zl) - s.belt(zl)) * G.get('fenstero', .87), s.top(zl) - .062 * np.sqrt(1 + sl**2)); ok = ob - un > .012; zl, un, ob = zl[ok], un[ok], ob[ok]; s.fen = []
        gr = [(zl[0], pf[0][0])] + [(pf[i][1], pf[i + 1][0]) for i in range(len(pf) - 1)] + [(pf[-1][1], zl[-1])]; sch = G.get('pfeiler', .0)
        for k, (a, b) in enumerate(gr):
            m = (zl <= a + 1e-6) & (zl >= b - 1e-6); 
            if m.sum() < 4: continue
            P = np.array([(z, y) for z, y in zip(zl[m], un[m])] + [(z, y) for z, y in zip(zl[m][::-1], ob[m][::-1])]); P = weich(P, G.get('fensterr', .016)); s.fen.append(P)
            s.schn(prisma(P, 'x', -3, 3, 'gummi')); s.stueck(prisma(innen(P, .010), 'x', -3, 3, 'fuge'), .008, 'glas')
            s.stueck(bool_(prisma(innen(P, -.002), 'x', -3, 3, 'fuge'), prisma(innen(P, .012), 'x', -4, 4, 'fuge')), .003, 'chrom' if S.get('chrom') else 'glanz')
        # Zwischen den Fenstern dunkler Pfosten
        if G.get('pfosten', not S.get('chrom')) and len(s.fen) > 1:
            for i in range(len(pf)):
                a, b = pf[i]; z = np.linspace(a + .012, b - .012, 6); s.stueck(prisma(np.array([(v, s.belt(v) + .034) for v in z] + [(v, min(s.belt(v) + (s.top(v) - s.belt(v)) * G.get('fenstero', .87), s.top(v) - .07 * math.sqrt(1 + float((s.top(v + .05) - s.top(v - .05)) / .1)**2))) for v in z[::-1]]), 'x', -3, 3, 'fuge'), -.0008, 'glanz')
    def radhaeuser(s):
        S = s.S; s.bogen = []
        for z in (S['zf'], S['zr']):
            for g in (1, -1):
                n = 44; c = [(math.cos(t / n * math.tau) * S['arch'] + z, math.sin(t / n * math.tau) * S['arch'] + S['rw']) for t in range(n)]; c = [(a, max(b, S['rw'] - S['arch'] * .2) if False else b) for a, b in c]; s.schn(bool_(prisma(c, 'x', g * s.xi, g * 3, 'boden'), s.haut(.012, 'boden', grob=True), 'INTERSECT')); s.schn(prisma(c, 'x', g * (s.breite(z) - s.G.get('bogenrand', .075)), g * 3, 'boden')); s.schn(prisma([p for p in c if p[1] <= S['rw'] + .001], 'x', g * s.xi, g * 3, 'boden')); ya = S['rw'] + S['arch'] * s.G.get('bogenhoch', .76); xa = min(s.seite(z + q * S['arch'] * f, min(ya, float(s.belt(z)) - .05) if f < .8 else S['rw'] + .02) for q in (1, -1) for f in (.65, .99)) - .03; s.schn(prisma([p for p in c if p[1] <= ya], 'x', g * xa, g * 3, 'boden'))
            if s.G.get('bord', True):  # umgelegte Blechkante
                T = np.linspace(-.6, math.pi + .6, 40); R_ = S['arch'] + .002
                for g in (1, -1):
                    Q = [(s.seite(z + math.cos(t) * R_, S['rw'] + math.sin(t) * R_) - .004, S['rw'] + math.sin(t) * R_, z + math.cos(t) * R_) for t in T if S['rw'] + math.sin(t) * R_ > s.bot(z + math.cos(t) * R_) + .012]; s.rohr([(x * g, y, q) for x, y, q in Q], .0075, 'zweit_u' if False else s.unterfarbe(S['rw'] + .1), 6)
    def unterfarbe(s, y): return 'zweit' if s.S.get('panda') and y < s.S['panda'] else 'lack'
    def breitbau(s):
        """angeschraubte Kotflügelverbreiterung"""
        S = s.S; M = s.G.get('radlauf', 'lack')
        if not (S.get('breit') or s.kit > 1 or S.get('clad')): return
        for z in (S['zf'], S['zr']):
            T = np.linspace(.1, math.pi - .1, 30); k = [(0, .006), (0, .03), (.012, .036), (.05, .028), (.078, .014), (.08, .0)]; V, F = [], []; n = len(k)
            for t in T:
                for dr, dx in k: r = S['arch'] - .004 + dr; y, q = S['rw'] + math.sin(t) * r, z + math.cos(t) * r; V.append((s.seite(q, max(y, s.bot(q) + .06)) + dx, y, q))
            for i in range(len(T) - 1):
                for j in range(n - 1): F.append((i * n + j, i * n + j + 1, (i + 1) * n + j + 1, (i + 1) * n + j))
            s.add(V, [f[::-1] for f in F], M, 50, spiegel=True)
            for t in np.linspace(.35, math.pi - .35, 8): r = S['arch'] + .05; y, q = S['rw'] + math.sin(t) * r, z + math.cos(t) * r; s.dreh([(.0085, 0), (.0085, .005), (.005, .008), (.0001, .0085)], 'alu', (s.seite(q, y) + .026, y, q), 'x', 8, spiegel=True)
    def fugen(s):
        S, G = s.S, s.G; si, pf = S['side'], S['pillar']; be = s.belt; yu = s.yu + G.get('schweller', .085); F = G.get('tueren'); hinten4 = len(pf) > 1 and G.get('tuer4', True)
        za = G.get('tuerv', min(si[0] - .0, S['zf'] - S['arch'] - .07)); zb = pf[0][1] - .005; r = .05
        def oben(a, b): z = np.linspace(a, b, 8); return [(v, s.belt(v) + (s.top(v) - s.belt(v)) * G.get('tuero', .935)) for v in z]
        oz = lambda z: s.belt(z) + (s.top(z) - s.belt(z)) * .935
        # Tür: unter der Gürtellinie mit Fuge, oben am Rahmen entlang
        P = [(za, be(za) + .004), (za + .012, lerp(yu, be(za), .5)), (za - .01, yu), (zb, yu), (zb, be(zb) + .01)]
        if G.get('rahmen', False): P += [(zb - .0, oz(zb))]
        s.fuge(eck(P, [0, .2, .06, .06, 0, 0][:len(P)], 6, False), 'x', -3, 3)
        if hinten4:
            a, b = pf[0][1] - .005, pf[1][1] - .005; zr = S['zr'] + S['arch'] + .05; P = [(a - .006, yu), (max(zr, b), yu), (max(zr, b), S['rw'] + S['arch'] * .6), (b, S['rw'] + S['arch'] + .08), (b, be(b) + .01)]; s.fuge(eck(P, .05, 6, False), 'x', -3, 3)
        # Haube und Kofferraum (von oben), Stoßfänger (von der Seite und von vorn)
        hv, hh = G.get('haube', (s.z1 - .13, S['ws'][0] + .03)); m = lambda z: s.half(z) * G.get('haubw', .84)
        zz = np.linspace(hh, hv, 14); L = [(m(z), z) for z in zz]; Pn = eck([(m(hh), hh)] + [(m(z), z) for z in zz[2:-1]] + [(m(hv) * .97, hv), (0, hv + G.get('haubb', .0)), (-m(hv) * .97, hv)] + [(-m(z), z) for z in zz[2:-1][::-1]] + [(-m(hh), hh)], .05, 4, True); yy = float(s.top(s.z1 - .25)) - .17
        if G.get('haubenfuge', True): s.fuge(dicht(Pn, .09), 'y', yy, 3, True, form=s.biegen)
        if S['rwz'][1] and G.get('koffer', True):
            kv, kh = S['rwz'][1] - .03, s.z0 + .05; w = lambda z: s.half(z) * G.get('kofw', .8); Pk = [(w(kv), kv), (w(kh), kh - .5), (-w(kh), kh - .5), (-w(kv), kv)]; s.fuge(dicht(eck(Pk, [.07, 0, 0, .07], 5), .09), 'y', float(s.belt(s.z0 + .1)) - .2 + G.get('kofy', .06), 3, True, form=s.biegen)
        for art, z, y in (('v', s.z1, G.get('stossv')), ('h', s.z0, G.get('stossh'))):
            if not y: continue
            g = 1 if art == 'v' else -1; a = (S['zf'] + S['arch'] * .8) if g > 0 else (S['zr'] - S['arch'] * .8); s.fuge(eck([(a - .2 * g, y - .012), (a + .12 * g, y), (z + .6 * g, y + .003)], .05, 4, False), 'x', -3, 3)
        if G.get('tank', True): zt = S['zr'] + .0; yt = float(s.belt(zt)) - .085; rr = .062; s.fuge([(zt - .22 + rr * math.cos(t / 20 * math.tau), yt + rr * math.sin(t / 20 * math.tau)) for t in range(20)], 'x', .3, 3, True, .004)
    def griffe(s):
        S, G = s.S, s.G; art = G.get('griff', 'klappe'); L = [S['pillar'][0][1] + .13] + ([S['pillar'][1][1] + .13] if len(S['pillar']) > 1 and G.get('tuer4', True) else [])
        for z in L:
            y = float(s.belt(z)) - G.get('griffy', .085); x = s.seite(z, y)
            if art == 'klappe':
                P = eck([(z - .085, y - .022), (z + .085, y - .022), (z + .085, y + .022), (z - .085, y + .022)], .012, 3); s.schn(prisma(P, 'x', -3, 3, 'schwarz'), .022, 'schwarz'); Q = eck([(z - .08, y - .004), (z + .08, y - .004), (z + .08, y + .018), (z - .08, y + .018)], .008, 3); s.stueck(prisma(Q, 'x', -3, 3, 'fuge'), -.001, G.get('griffm', 'lack'))
            else:
                M = 'chrom' if S.get('chrom') else G.get('griffm', 'lack'); P = [(s.seite(z + q, y) + h, y, z + q) for q, h in ((-.085, .002), (-.075, .022), (-.04, .03), (.04, .03), (.07, .024), (.085, .002))]; s.rohr(P, [.009, .011, .01, .01, .011, .009], M, 8, spiegel=True); s.dreh([(.012, 0), (.012, .006), (.0001, .0065)], M, (s.seite(z - .11, y), y, z - .11), 'x', 12, spiegel=True)
    def spiegelbau(s):
        S, G = s.S, s.G; B, H, T, E_ = S.get('spiegel') or [.108, .064, .13, 3.2]; art = G.get('spiegelart', 'tuer'); n = 20; mz = S['side'][0] - .13 if art == 'tuer' else S['zf'] - .18; yb = float(s.belt(mz)); ch = 'chrom' if S.get('chrom') else 'lack'
        x0 = s.seite(mz, yb - .03) if art == 'tuer' else float(s.half(mz)) * .84; 
        if art == 'tuer': cx, cy = x0 + B + .03, yb + H + .03
        else: cy = s.oben(x0, mz) + .13; cx = x0 + .03
        def ring(k, dz, dx=0): return [(cx + (math.copysign(abs(math.cos(a))**(2 / E_), math.cos(a)) * B * k + dx), cy + math.copysign(abs(math.sin(a))**(2 / E_), math.sin(a)) * H * k, mz + dz + .12 * (-math.copysign(abs(math.cos(a))**(2 / E_), math.cos(a)) * B * k) * -0.9) for a in np.linspace(0, math.tau, n, False)]
        def haut(L, M): V = [p for r in L for p in r]; s.add(V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(L) - 1) for j in range(n)], M, 50, spiegel=True)
        haut([ring(k, t * T - T * .4, -(1 - k) * B * .25) for k, t in ((.95, -.02), (1, .02), (1, .3), (.95, .55), (.82, .77), (.6, .92), (.32, .985), (.001, 1))], ch); haut([ring(.001, -T * .4 + .006), ring(.9, -T * .4 + .006)], 'spiegel'); haut([ring(.9, -T * .4 + .006), ring(.95, -T * .4 - .0026)], 'schwarz')
        if art == 'tuer': s.rohr([(x0 - .03, yb + .004, mz + .03), (x0 + .03, yb + .018, mz + .025), (cx - B * .35, cy - H * .55, mz + .015)], [.03, .024, .02], 'schwarz' if ch == 'lack' else 'chrom', 8, spiegel=True); P = [(S['side'][0] + .035, yb + .02), (mz - .05, yb + .02), (mz - .06, yb + .10), (S['side'][0] - .0, yb + .05)]
        else: s.rohr([(x0, cy - .14, mz + .01), (x0 + .004, cy - H * .6, mz + .03)], .008, ch, 8, spiegel=True)
    def wischer(s):
        S = s.S; z0 = S['ws'][0]; g = 1 if s.links else -1
        for a, b, L in ((.42, .0, .0), (-.1, -.5, .0)):
            pz = lambda x, z: np.array([x * g, s.oben(x * g, z) + .014, z]); 
            try:
                D = [pz(lerp(a, b, t), z0 - .045 - .03 * math.sin(t * 3)) for t in np.linspace(0, 1, 7)]; s.rohr(D, .0055, 'gummi', 5); s.rohr([pz(a + .04, z0 + .015), pz(lerp(a, b, .25), z0 - .01) + [0, .01, 0], pz(lerp(a, b, .5), z0 - .07) + [0, .008, 0]], [.01, .007, .005], 'schwarz', 6)
            except Exception: pass
    def innenraum(s):
        S = s.S; zh, zv, bo, rk = s.cav; yd = float(s.top((S['ws'][1] + S['rwz'][0]) / 2 if S['rwz'][0] else 0)); g = 1 if s.links else -1; hb = min(1, (yd - bo) / 1.13); zs_ = S['ws'][1] - .5 * hb - s.G.get('sitzz', .12); w = min(.36, s.w0 * .42); yb = float(s.belt(.3)); M = s.G.get('sitzm', 'sitz'); xb = s.w0 * .82
        # Armaturenbrett, Lenkrad, Mitteltunnel
        zd = S['ws'][0] - .34; s.kasten(xb * 1.9, .2, .42, 0, yb - .09, zd + .02, 'innen', .05, seg=2); s.kasten(.36, .07, .2, g * w, yb + .015, zd - .03, 'innen', .025, seg=2); s.kasten(.3, .05, .01, g * w, yb + .01, zd - .135, 'schwarz', .004, rx=.3)
        T = np.linspace(0, math.tau, 24, False); R_ = .175; c = np.array([g * w, yb - .01, zd - .29]); n = np.array([0, math.cos(.45), math.sin(.45)]); s.rohr([c + [math.cos(t) * R_, math.sin(t) * R_ * n[1], math.sin(t) * R_ * n[2]] for t in T], .014, 'schwarz', 6, True)
        for t in (0, math.pi, -math.pi / 2): s.rohr([c, c + [math.cos(t) * R_, math.sin(t) * R_ * n[1], math.sin(t) * R_ * n[2]]], .011, 'alu', 5)
        s.dreh([(.045, -.01), (.045, .012), (.02, .02), (.0001, .02)], 'schwarz', c, '-z', 12); s.rohr([c, c + [0, -.06, .2]], .03, 'schwarz', 6)
        s.kasten(.2, .16, 1.0, 0, bo + .08, zd - .55, 'innen', .03); s.rohr([(0, bo + .14, zd - .42), (0, bo + .3, zd - .45)], .009, 'alu', 6); s.dreh([(.0001, -.025), (.02, -.015), (.024, 0), (.018, .016), (.0001, .022)], 'schwarz', (0, bo + .31, zd - .45), 'z', 10)
        R2 = [(zs_, 1)] + ([(zs_ - .82 * hb, .92)] if zh < zs_ - 1.0 and s.G.get('rueckbank', True) else [])
        for k, (z, f) in enumerate(R2):
            for x in ((w, -w) if k == 0 else (0,)):
                B_ = .48 if k == 0 else xb * 1.5; y0 = bo + (.2 if k == 0 else max(.2, rk - bo - .02)) * hb; y0 = bo + .2 * hb if k == 0 else max(bo + .2, min(rk + .02, yb - .18)); hh = min(.62 * hb, yd - y0 - .25, float(s.top(z - .5)) - y0 - .14)
                s.kasten(B_, .15, .5, x, y0, z + .02, M, .05, rx=.12, seg=3); s.kasten(B_, hh, .14, x, y0 + hh / 2 + .03, z - .28, M, .05, rx=-.3 if k == 0 else -.35, seg=3)
                if k == 0:
                    for q in (-1, 1): s.kasten(.07, hh * .7, .16, x + q * (B_ / 2 - .03), y0 + hh * .48, z - .25, M, .03, rx=-.3, seg=2); s.kasten(.07, .12, .42, x + q * (B_ / 2 - .03), y0 + .05, z + .02, M, .03, seg=2)
                for xx in ((x,) if k == 0 else (-w, w)):
                    zk = z - .28 - .15 * hh - .09
                    if y0 + hh + .195 > min(float(s.top(zk - .06)), float(s.top(zk + .05))) - .05: continue
                    s.kasten(.25, .15, .09, xx, y0 + hh + .11, z - .28 - .15 * hh - .09, M, .035, rx=-.2, seg=3)
        s.kasten(.2, .055, .015, 0, yd - .13, S['ws'][1] + .02, 'spiegel', .006)
    # ---- Lichter ----
    def auge(s, x, y, r, vorn=True, tief=.02, art='linse', ring='chrom', z=None, rx=0, paar=True):
        z = (s.vorn(x, y) if vorn else s.hinten(x, y)) - (tief if vorn else -tief) if z is None else z; ax = 'z' if vorn else '-z'
        if art == 'linse': s.dreh([(r * .55, -.05), (r * .9, -.012), (r, .0), (r * 1.0, .006), (r * .9, .006)], ring, (x, y, z), ax, 24, spiegel=paar); s.dreh([(r * .9, -.01), (r * .82, .001), (r * .6, .012), (r * .3, .019), (.0001, .021)], 'licht', (x, y, z), ax, 20, spiegel=paar, glatt=80)
        elif art == 'napf': s.dreh([(r, .004), (r * .96, -.002), (r * .8, -.022), (r * .5, -.04), (r * .2, -.046), (.0001, -.047)], ['chrom'] * 2 + ['spiegel'] * 3, (x, y, z), ax, 24, spiegel=paar, glatt=80); s.dreh([(r * .26, -.046), (r * .24, -.02), (r * .15, -.008), (.0001, -.005)], 'licht', (x, y, z), ax, 14, spiegel=paar)
        elif art == 'rund':  # alte runde Lampe mit gewölbter Streuscheibe und Chromring
            s.dreh([(r * 1.12, -.05), (r * 1.14, .0), (r * 1.1, .014), (r * 1.0, .016), (r * .97, .006)], ring, (x, y, z), ax, 28, rx=rx, spiegel=paar); s.dreh([(r * .98, .004), (r * .8, .016), (r * .55, .026), (r * .28, .032), (.0001, .034)], 'licht', (x, y, z), ax, 24, rx=rx, spiegel=paar, glatt=80)
        elif art == 'heckrund': s.dreh([(r * 1.14, -.03), (r * 1.14, .004), (r * 1.06, .008), (r, .002)], ring, (x, y, z), ax, 26, spiegel=paar); s.dreh([(r, .0), (r * .92, .008), (r * .62, .012)], 'heck', (x, y, z), ax, 24, spiegel=paar, glatt=80); s.dreh([(r * .62, .012), (r * .6, .004), (r * .44, .004), (r * .42, .012)], 'dunkelrot', (x, y, z), ax, 20, spiegel=paar); s.dreh([(r * .42, .012), (r * .25, .016), (.0001, .018)], 'heck', (x, y, z), ax, 16, spiegel=paar, glatt=80)
    def gitter(s, P, tief=.05, art='waben', n=6, M='schwarz', stab=.004, rand=None, vorn=True, paar=False, r=.03, kuehler=False, dm=.02):
        """Öffnung mit Gitter: Waben, Querstäbe oder Längsstäbe"""
        s.tasche(P, tief, 'schwarz', vorn, paar, r)
        for Q in ([P, spg(P)] if paar else [P]):
            E_ = eck(Q, r, 4) if r else np.array(Q, float); x0, y0, x1, y1 = *E_.min(0), *E_.max(0); C = None; fz = s.vorn if vorn else s.hinten; g = 1 if vorn else -1; inn = innen(E_, .002)
            def strecke(a, b, rr, MM):
                for p, q in klipp(a, b, inn):
                    k = max(2, int(abs(q[0] - p[0]) / .09) + 1); W = [(lerp(p[0], q[0], t), lerp(p[1], q[1], t)) for t in np.linspace(0, 1, k)]; L = [(x, y, fz(x, y) - g * dm) for x, y in W]; s.rohr(L, rr, MM, 4, deckel=False)
            if art == 'waben':
                d = (y1 - y0) / n; 
                for i in range(-int((x1 - x0) / d) - 2, int((x1 - x0) / d) + n + 3):
                    strecke((x0 + i * d, y0), (x0 + i * d + (y1 - y0), y1), stab, M); strecke((x0 + i * d, y1), (x0 + i * d + (y1 - y0), y0), stab, M)
            if 'quer' in art: [strecke((x0 - .01, y0 + (i + .5) * (y1 - y0) / n), (x1 + .01, y0 + (i + .5) * (y1 - y0) / n), stab, M) for i in range(n)]
            if 'laengs' in art: [strecke((x0 + (i + .5) * (x1 - x0) / n, y0 - .01), (x0 + (i + .5) * (x1 - x0) / n, y1 + .01), stab, M) for i in range(n)]
            if kuehler: s.stueck(prisma(innen(E_, .004), 'z', s.z1 - .7, s.z1 + .5, 'fuge'), tief - .006, 'kuehler')
            if rand: s.rohr([(x, y, fz(x, y) + g * .001) for x, y in dicht(E_, .05)], .006 if rand != 'chrom' else .009, rand, 6, True)
    def rahmenlampe(s, P, innenteile, vorn=True, tief=.06, r=.025, glas=None, M='schwarz', luft=.003):
        s.tasche(P, tief, M, vorn, True, r, glas or ('klar' if vorn else 'rotglas'), luft); [f() for f in innenteile]
    def leuchtfeld(s, P, M, vorn=False, d=.012, r=.008, paar=True):
        for Q in ([P, spg(P)] if paar else [P]): s.stueck(s.zkoerper(eck(Q, r, 3), 'fuge', vorn), d, M)
    def leiste(s, y, za, zb, M, r=.008, n=24, h=None, dx=.0):
        L = [(s.seite(z, y if np.isscalar(y) else y(z)) + dx, y if np.isscalar(y) else float(y(z)), z) for z in np.linspace(za, zb, n)]; s.rohr(L, r, M, 6, spiegel=True)
    def vornleiste(s, y, x, M, r=.01, d=0, vorn=True, n=17, prof=None):
        f = s.vorn if vorn else s.hinten; g = 1 if vorn else -1; s.rohr([(q, y, f(q, y) + g * d) for q in np.linspace(-x, x, n)], r, M, 8)
    def auspuff(s, x, y, r, paar=True, M='auspuff', oval=1, weit=0):
        for k, f in enumerate((1, 1.25, 1.55)):
            q = r * f; pp = paar or k == 2; z = s.z0 + s.G.get('auspz', .02) - weit
            for g in ((1, -1) if pp else (1,)): s.dreh([(q * .86, .2), (q * .86, -.02), (q * .9, -.03), (q * 1.0, -.03), (q * 1.0, .2)], ['russ', M, M, M], (g * x, y, z), 'z', 20, gruppe=f'ap{k}'); s.dreh([(q * .86, .12), (.0001, .12)][::-1], 'russ', (g * x, y, z), 'z', 12, gruppe=f'ap{k}')
            if k and s.G.get('topf', True):
                for g in ((1, -1) if pp else (1,)): s.dreh([(q * .9, .2), (q * 1.5, .22), (q * 1.5, .5), (q, .53)], 'alu', (g * x, y, z), 'z', 16, gruppe=f'ap{k}')
    # ---- Kits und Flügel ----
    def umriss(s, y, vorn, w, n=21):
        f = s.vorn if vorn else s.hinten; xs = np.sin(np.linspace(-math.pi / 2, math.pi / 2, n)) * w; return [(x, f(x, y)) for x in xs]
    def lippe(s, vorn, y, raus, dick, M, tief=.3, w=None, gruppe='teil', hoch=0):
        """Platte, die der Stoßstange folgt"""
        g = 1 if vorn else -1; yy = y + .07; z_ = s.z1 - .05 if vorn else s.z0 + .05; w = w or float(s.half(z_)) * .97; U = s.umriss(yy, vorn, w - .01); A = [(x * (1 + raus / w * .9), z + g * raus) for x, z in U]; zi = (s.z1 - tief) if vorn else (s.z0 + tief); wa = A[-1][0]; n = len(A); V, F = [], []
        I = [(x * .97, lerp(z, zi, 1)) for x, z in A]
        for k, (L, h) in enumerate(((A, 0), (A, dick), (I, dick + hoch), (I, 0))): V += [(x, y + h, z) for x, z in L]
        for k in range(4):
            for i in range(n - 1): F.append((k * n + i, k * n + i + 1, (k + 1) % 4 * n + i + 1, (k + 1) % 4 * n + i))
        F += [(0, n, 2 * n, 3 * n), (4 * n - 1, 3 * n - 1, 2 * n - 1, n - 1)]; o = obj('l', V, F, M); richten(o); s.teile.append((o, 30, gruppe))
    def anbau(s):
        S, G, k = s.S, s.G, s.kit; yv, yh = float(s.bot(s.z1 - .2)), float(s.bot(s.z0 + .2)); zm = (S['zf'] + S['zr']) / 2; l = S['zf'] - S['zr'] - 2 * S['arch'] - .05; xs_ = s.seite(zm, s.yu + .07)
        if G.get('serienlippe', True): s.lippe(True, yv - .018, .008, .03, 'schwarz', .3)
        if G.get('schwellerleiste', True): s.kasten(.05, .05, l, xs_ - .02, s.yu + .005, zm, 'schwarz', .015, spiegel=True, seg=2)
        if G.get('unterheck', True): s.lippe(False, yh - .03, -.01, .06, 'schwarz', .25, hoch=-.01)
        if not k: return
        if not G.get('serienlippe', True): s.lippe(True, yv - .03, -.03, .11, 'schwarz', .3)
        if not G.get('unterheck', True): s.lippe(False, yh - .04, -.03, .11, 'schwarz', .3)
        b = .02 if k > 1 else 0; s.lippe(True, yv - .045, .05 + b, .018, 'carbon', .42); w = float(s.half(s.z1 - .1))
        for g in (1, -1): x = g * (w - .02); s.rohr([(x * .55, yv + .05, s.vorn(x * .55, yv + .09) - .004), (x * .55, yv - .03, s.vorn(x * .55, yv + .09) + .04)], .005, 'alu', 6)
        bx = max(0, s.seite(zm, s.yu + .1) - .03)
        P = [(0, .1), (.05, .085), (.07 + b, .02), (.1 + b, .005), (.1 + b, -.014), (0, -.014)]; n = len(P); Z = [(zm + l / 2, .55), (zm + l / 2 - .12, 1), (zm - l / 2 + .15, 1), (zm - l / 2, 1.25)]; V = [(bx + px * f, s.yu - .03 + py * (1 if py < .03 else f), z) for z, f in Z for px, py in P]; F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(3) for j in range(n)] + [tuple(range(n)), tuple(range(4 * n - 1, 3 * n - 1, -1))]; Mx = [mi('carbon') if j in (3, 4, 5) else 0 for i in range(3) for j in range(n)] + [0, 0]
        for g in (1, -1): o = obj('s', [(x * g, y, z) for x, y, z in V], F, Mx); richten(o); s.teile.append((o, 30, 'teil'))
        # Diffusor mit Finnen
        wd = float(s.half(s.z0 + .1)) * .78; s.lippe(False, yh - .055, .02 + b, .016, 'carbon', .4, wd + .1)
        for q in np.linspace(-.62, .62, 6): x = q * wd; s.flosse([(s.z0 - .03, yh - .05), (s.z0 + .42, yh - .03), (s.z0 + .42, yh - .05), (s.z0 + .02, yh - .125), (s.z0 - .035, yh - .12)], x, .006, 'carbon')
        for g in ((1, -1) if G.get('serienlippe', True) else ()):  # kleine Flügelchen vorn, nicht an Klassikern mit Stoßstange
            for j in range(2 if k > 1 else 1): z = s.z1 - .22; y = yv + .17 + j * .09; x = s.seite(z, y); o = obj('c', [(g * (x - .02), y, z + .13), (g * (x + .012), y + .002, z + .13), (g * (x + .075), y + .05, z - .1), (g * (x - .02), y + .05, z - .1)] + [(g * (x - .02), y - .006, z + .13), (g * (x + .012), y - .004, z + .13), (g * (x + .075), y + .044, z - .1), (g * (x - .02), y + .044, z - .1)], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 'carbon'); richten(o); s.teile.append((o, 30, 'teil'))
    def flosse(s, P, x, d, M, gruppe='teil', r=0):
        o = prisma(eck(P, r, 4) if r else P, 'x', x - d / 2, x + d / 2, M); s.teile.append((o, 30, gruppe))
    def fluegel(s, sp, t, y, z, w, M, gruppe, dick=.13, bogen=0., n=12, umgek=True):
        """Tragfläche: Profil quer über das Auto gezogen"""
        q = np.linspace(0, 1, 9); d = 5 * dick * (.2969 * np.sqrt(q) - .126 * q - .3516 * q**2 + .2843 * q**3 - .1036 * q**4); cm = -.06 * np.sin(q * math.pi) * (1 if umgek else -1); P = [(-a * t + t / 2, (c + e) * t) for a, c, e in zip(q, cm, d)] + [(-a * t + t / 2, (c - e) * t) for a, c, e in list(zip(q, cm, d))[-2:0:-1]]; co, si_ = math.cos(w), math.sin(w); P = [(a * co + b * si_, b * co - a * si_) for a, b in P]; m = len(P); X = np.linspace(-sp / 2, sp / 2, n + 1); V = [(x, y + b + bogen * (1 - (2 * x / sp)**2), z + a) for x in X for a, b in P]
        F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(n) for j in range(m)] + [tuple(range(m)), tuple(range(n * m, n * m + m))[::-1]]; o = obj('f', V, F, M); richten(o); s.teile.append((o, 40, gruppe))
    def buerzel(s, hoch, tief, M, gruppe, w=None, z=.06, x1=None):
        """Lippe auf dem Kofferraum, folgt der Haut"""
        w = w or float(s.half(s.z0 + .15)) * .9; X = np.linspace(-w, w, 19); V = []; prof = ((tief, .0), (tief * .45, hoch * .35), (.0, hoch), (-.012, hoch * .97), (.01, -.0)); m = len(prof)
        for x in X:
            e = (1 - abs(x / w)**6); zb = s.z0 + z + float(s.biegen(np.array([[x, .9, s.z0 + .3]]))[0, 2] - (s.z0 + .3))
            for a, h in prof: V.append((x, s.oben(x, zb + max(a, .012)) - .004 + h * (.25 + .75 * e), zb + a))
        F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(len(X) - 1) for j in range(m)] + [tuple(range(m)), tuple(range((len(X) - 1) * m, len(X) * m))[::-1]]; o = obj('b', V, F, M); richten(o); s.teile.append((o, 40, gruppe))
    def spoiler(s):
        S, G = s.S, s.G; W = S['wing']; z0 = s.z0; dy = s.oben(.3, z0 + .25); dw = float(s.half(z0 + .3)); kast = not S['rwz'][1] or G.get('steil')
        if kast: dy = float(s.top(z0 + .15))
        st = lambda x, za, zb, y, g, M='lack', d=.03, n=.18: [s.flosse([(z0 + za + n, s.oben(q * x, min(z0 + za + n * .6, z0 + 1)) - .03), (z0 + za, s.oben(q * x, z0 + za + .05) - .03), (z0 + zb - n * .35, y), (z0 + zb + n * .45, y)], q * x, d, M, g, .01) for q in (1, -1)]
        pl = lambda x, y, z, L, H, g, M='lack': [s.flosse([(z + L / 2, y - H * .45), (z + L / 2 - .03, y + H * .35), (z - L / 2, y + H * .55), (z - L / 2, y - H * .4)], q * x, .016, M, g, .02) for q in (1, -1)]
        if W == 'sky': s.fluegel(1.6, .27, 1.34, z0 + .2, .12, 'lack', 'sp0', .12); s.fluegel(1.44, .13, 1.2, z0 + .27, .06, 'carbon', 'sp0', .12); st(.64, .2, .2, 1.33, 'sp0', d=.045, n=.22); pl(.8, 1.28, z0 + .2, .33, .17, 'sp0')
        if W == 'theke': s.fluegel(1.66, .3, 1.3, z0 + .18, .12, 'lack', 'sp0', .13, .03); st(.68, .2, .16, 1.3, 'sp0', d=.05, n=.24)
        if W == 'gross': s.fluegel(1.6, .28, 1.13, z0 + .18, .12, 'lack', 'sp0', .12); st(.5, .22, .18, 1.12, 'sp0', 'schwarz', .025); pl(.8, 1.1, z0 + .18, .32, .14, 'sp0', 'schwarz')
        if W == 'lippe': s.buerzel(.06, .2, 'lack', 'sp0')
        if W == 'dach': s.fluegel(1.1, .3, float(s.top(z0 + .3)) + .012, z0 + .16, .1, 'lack', 'sp0', .16, .012)
        if W == 'ente': s.buerzel(.075, .2, 'schwarz', 'sp0')
        if W == 'hako': s.buerzel(.035, .12, 'schwarz', 'sp0')
        if W == 'oni': s.buerzel(.07, .2, 'lack', 'sp0'); s.fluegel(1.7, .32, dy + .38, z0 + .1, .14, 'carbon', 'sp0', .11); st(.42, .22, .12, dy + .37, 'sp0', 'dunkelalu', .012); pl(.855, dy + .35, z0 + .1, .42, .23, 'sp0')
        if kast:
            yt = float(s.top(z0 + .25)); s.fluegel(dw * 1.35, .24, yt + .01, z0 + .1, .1, 'lack', 'sp2', .14, .01); s.fluegel(dw * 1.4, .34, yt + .05, z0 + .1, .12, 'lack', 'sp3', .13, .01); s.fluegel(1.5, .3, yt + .2, z0 + .12, .12, 'carbon', 'sp4', .11); s.fluegel(1.75, .38, yt + .34, z0 + .1, .14, 'lack', 'sp5', .11); s.fluegel(1.66, .2, yt + .2, z0 + .17, .1, 'carbon', 'sp5', .11)
            for a, h, q in (('sp3', .05, .4), ('sp4', .2, .42), ('sp5', .34, .45)): st(q, .22, .16, yt + h, a, 'schwarz', .02)
            pl(.75, yt + .18, z0 + .12, .34, .17, 'sp4'); pl(.875, yt + .28, z0 + .1, .46, .32, 'sp5'); return
        s.buerzel(.055, .18, 'lack', 'sp2'); s.fluegel(dw * 1.66, .24, dy + .14, z0 + .17, .1, 'lack', 'sp3', .13, .015); st(dw * .7, .2, .17, dy + .14, 'sp3', d=.045)
        s.fluegel(1.62, .3, dy + .34, z0 + .15, .13, 'carbon', 'sp4', .11); st(.46, .2, .15, dy + .335, 'sp4', 'dunkelalu', .012); pl(.815, dy + .31, z0 + .15, .38, .18, 'sp4')
        s.fluegel(1.92, .38, dy + .6, z0 + .08, .15, 'lack', 'sp5', .11); s.fluegel(1.86, .2, dy + .42, z0 + .17, .1, 'carbon', 'sp5', .11); st(.5, .22, .1, dy + .59, 'sp5', 'schwarz', .02, .2); pl(.965, dy + .5, z0 + .1, .5, .33, 'sp5')
def innen(P, d):
    """Vieleck nach innen versetzen"""
    P = np.array(P, float); a, b = np.roll(P, 1, 0), np.roll(P, -1, 0); u, v = P - a, b - P; u /= np.linalg.norm(u, axis=1)[:, None] + 1e-9; v /= np.linalg.norm(v, axis=1)[:, None] + 1e-9; ar = np.sum(P[:, 0] * b[:, 1] - b[:, 0] * P[:, 1]); n1, n2 = np.stack([-u[:, 1], u[:, 0]], 1), np.stack([-v[:, 1], v[:, 0]], 1); m = n1 + n2; l = np.linalg.norm(m, axis=1)[:, None] + 1e-9; m /= l; c = np.maximum(np.sum(m * n1, 1)[:, None], .45); return P + m * d / c * (1 if ar > 0 else -1)
def klipp(a, b, P):
    a, b = np.array(a, float), np.array(b, float); T = []; d = b - a; n = len(P)
    for i in range(n):
        p, q = P[i], P[(i + 1) % n]; e = q - p; det = d[0] * -e[1] + d[1] * e[0]
        if abs(det) < 1e-12: continue
        w = p - a; t = (w[0] * -e[1] + w[1] * e[0]) / det; u = (d[0] * w[1] - d[1] * w[0]) / det
        if 0 <= u < 1 and 0 <= t <= 1: T.append(t)
    T.sort(); return [(a + d * T[i], a + d * T[i + 1]) for i in range(0, len(T) - 1, 2) if T[i + 1] - T[i] > 1e-4]

def taschey(s, P, tief, M='schwarz', glas=None, r=.02, paar=True, y=.44, luft=.003, gd=.001):
    for g in ((1, -1) if paar else (1,)):
        E_ = dicht(eck([(x * g, z) for x, z in P], r, 4) if r else P, .06); s.schn(prisma(E_, 'y', y, 3, M), tief, M)
        if glas: s.stueck(prisma(innen(E_, luft), 'y', y, 3, 'fuge'), gd, glas)
def taschex(s, P, tief, M='schwarz', r=.02, glas=None, eine=False):
    E_ = eck(P, r, 4); s.schn(prisma(E_, 'x', .2 if eine else -3, 3, M), tief, M)
    if glas: s.stueck(prisma(innen(E_, .003), 'x', -3, 3, 'fuge'), .001, glas)
def stange(s, y, hoehe, raus, M, vorn=True, w=None, dick=.05, um=.25, n=23, gruppe='teil', basis=None, e=2.6):
    """Stoßstange: runder Querschnitt, folgt der Front und läuft um die Ecke"""
    w = w or float(s.half(s.z1 - .12 if vorn else s.z0 + .12)) + .005; f = s.vorn if vorn else s.hinten; g = 1 if vorn else -1; b = basis or y; L = [(x, f(x * .96, b) + g * raus) for x in np.sin(np.linspace(-1, 1, n) * 1.35) / math.sin(1.35) * (w - .02)]; ze = L[0][1]
    L = [(-w - .012, ze - g * um), (-w - .012, ze - g * um * .5), (-w - .004, ze - g * .05)] + L + [(w + .004, ze - g * .05), (w + .012, ze - g * um * .5), (w + .012, ze - g * um)]; L = np.array(L); T = np.gradient(L, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.stack([-T[:, 1], T[:, 0]], 1) * g; m = 12; V = []
    for (x, z), q in zip(L, N):
        for a in np.linspace(0, math.tau, m, False): c, d = math.copysign(abs(math.cos(a))**(2 / e), math.cos(a)), math.copysign(abs(math.sin(a))**(2 / e), math.sin(a)); V.append((x + q[0] * c * dick / 2, y + d * hoehe / 2, z + q[1] * c * dick / 2))
    k = len(L); F = [(i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j) for i in range(k - 1) for j in range(m)] + [tuple(range(m)), tuple(range((k - 1) * m, k * m))[::-1]]; o = obj('st', V, F, M); richten(o); s.teile.append((o, 50, gruppe))
def klappauge(s, x, z, b, h, t):
    """hochgeklappter Scheinwerfer"""
    y = s.oben(x, z + t / 2) - .03; P = eck([(z + t / 2, y), (z + t / 2 - .012, y + h), (z - t * .1, y + h + .012), (z - t / 2, y + .02)], [.01, .025, .06, .01], 4); o = prisma(P, 'x', -b / 2, b / 2, 'lack')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .9], offset=.018, segments=2, affect='EDGES', profile=.5); bm.to_mesh(o.data); bm.free(); C = s.kl(b - .05, h - .055, .1, 0, y + h / 2 + .014, z + t / 2 - .01, 'schwarz', .02); bool_(o, C)
    for g in (1, -1): q = obj('k', [(v.co.x + g * x, v.co.y, v.co.z) for v in o.data.vertices], [tuple(f.vertices) for f in o.data.polygons], [f.material_index for f in o.data.polygons]); s.teile.append((q, 30, 'teil'))
    weg(o); zz = z + t / 2 - .035; yy = y + h / 2 + .014
    for g in (1, -1): s.kasten(b - .07, h - .075, .02, g * x, yy, zz, 'spiegel', .012); s.kasten(b - .075, h - .08, .012, g * x, yy, zz + .012, 'licht', .005); s.kasten(b - .054, h - .059, .004, g * x, yy, zz + .03, 'klar', .0)
def kl(s, sx, sy, sz, x, y, z, M, f=.01):
    P = eck([(x - sx / 2, y - sy / 2), (x + sx / 2, y - sy / 2), (x + sx / 2, y + sy / 2), (x - sx / 2, y + sy / 2)], f, 3); return prisma(P, 'z', z - sz / 2, z + sz / 2, M)
def flossen(s, g):
    """Heckflossen mit Raketenleuchten"""
    w = lambda z: float(s.half(z)) - .03; Z = np.linspace(-1.15, s.z0 - .02, 14); H = [.26 * smooth(-1.15, s.z0, z) + .005 for z in Z]
    for q in (1, -1):
        V = []; n = 6
        for z, h in zip(Z, H):
            x = w(max(z, s.z0 + .1)); y = s.oben(x - .045, max(z, s.z0 + .07)) - .03
            for dx, dy in ((.05, 0), (.045, h * .6), (.05, h + .028), (.035, h + .036), (.0, h * .5), (-.10, -.004)): V.append((q * (x - .02 + dx), y + dy, z))
        F = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(Z) - 1) for j in range(n)] + [tuple(range(n)), tuple(range((len(Z) - 1) * n, len(Z) * n))[::-1]]; o = obj('fl', V, F, 'lack'); richten(o); s.teile.append((o, 40, g)); k = [V[i * n + 3] for i in range(1, len(Z))]; s.rohr(k, .008, 'chrom', 6, gruppe=g)
        x = w(s.z0 + .1) + .005; y0 = s.oben(x - .045, s.z0 + .07)
        for dy in (.06, .15): s.dreh([(.05, -.06), (.05, .0), (.042, .012), (.038, .004)], 'chrom', (q * x, y0 + dy, s.z0 - .015), '-z', 18, gruppe=g); s.dreh([(.038, .004), (.034, .04), (.02, .085), (.0001, .11)], 'heck', (q * x, y0 + dy, s.z0 - .015), '-z', 16, gruppe=g, glatt=80)
for f_ in (taschey, taschex, stange, klappauge, kl, flossen): setattr(Bau, f_.__name__, f_)
