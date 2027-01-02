# Räder: Reifen mit Flanke und Profil, Felgenbett, Speichen, Bremsscheibe. Kennzahl 0 fest, 1 Felge, 2 Lippe
from kern import *
RAD = [None, dict(n=5, o=[0], b=.24), dict(n=5, o=[-.13, .13], b=.085), dict(n=14, o=[0], b=.06), dict(n=3, o=[0], b=.46), dict(n=7, o=[-.1, .1], b=.05)]
class Netz:
    def __init__(s): s.P, s.N, s.C, s.U, s.U2 = [], [], [], [], []
    def gitter(s, X, kenn, farbe, rau, me, hell=1, zu=True, hart=False):
        """X[i][j] Punkte, j läuft rundum"""
        X = np.array(X, float); n, m = X.shape[:2]; J = m if zu else m - 1; A = np.empty((n - 1, J, 3)); 
        a, b, c, d = X[:-1, :J], X[1:, :J], np.roll(X, -1, 1)[1:, :J], np.roll(X, -1, 1)[:-1, :J]; fn = np.cross(c - a, b - d); fn /= np.linalg.norm(fn, axis=2)[..., None] + 1e-20
        if hart: na = nb = nc = nd = fn
        else:
            vn = np.zeros_like(X); vn[:-1, :J] += fn; vn[1:, :J] += fn; r = np.roll(np.pad(fn, ((0, 0), (0, m - J), (0, 0))), 1, 1); vn[:-1] += r; vn[1:] += r; vn /= np.linalg.norm(vn, axis=2)[..., None] + 1e-20; na, nb, nc, nd = vn[:-1, :J], vn[1:, :J], np.roll(vn, -1, 1)[1:, :J], np.roll(vn, -1, 1)[:-1, :J]
        for T, Q in (((a, c, b), (na, nc, nb)), ((a, d, c), (na, nd, nc))):
            P = np.stack(T, 2).reshape(-1, 3, 3); N = np.stack(Q, 2).reshape(-1, 3, 3); g = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) > 1e-10; P, N = P[g], N[g]; k = len(P) * 3; s.P.append(P.reshape(-1, 3)); s.N.append(N.reshape(-1, 3)); s.C.append(np.tile(farbe, (k, 1))); s.U.append(np.tile((kenn, hell), (k, 1))); s.U2.append(np.tile((rau, me), (k, 1)))
    def ring(s, prof, g, kenn, farbe, rau, me, seg=40, hell=1, hart=False, w0=0, kanten=False):
        """Drehkörper um x. prof (Radius, x), g = Seite. kanten: jeder Abschnitt für sich geglättet"""
        t = np.linspace(0, math.tau, seg, False) * g + w0; f = lambda p: [[(g * x, r * math.cos(a), r * math.sin(a)) for a in t] for r, x in p]
        for p in ([prof[i:i + 2] for i in range(len(prof) - 1)] if kanten else [prof]): s.gitter(f(p), kenn, farbe, rau, me, hell, hart=hart)
    def raus(s): return [np.concatenate(v).astype(np.float32) for v in (s.P, s.N, s.C, s.U, s.U2)]
def rad(id, felge=0, seg=40):
    S = SPECS[id]; r, w = S['rw'], S['tw']; F0 = S.get('felge') or (dict(n=6, o=[0], b=.2) if S.get('clad') else dict(n=5, o=[-.13, .13], b=.085)); FG = RAD[felge] or F0; M = Netz(); G = (.016, .016, .017); ws = S.get('weisswand'); q = .665 if ws or S.get('clad') else .745; R = r * q; h = r - R; alt = id in ('kabuto',) and not felge; grob = S.get('clad')
    # Reifen
    for g in (1, -1):
        fl = [(R - .004, w * .40), (R + .004, w * .455), (R + h * .18, w * .485), (R + h * .42, w * .5), (R + h * .66, w * .492), (R + h * .84, w * .462), (r - h * .05, w * .415), (r - .001, w * .37)]; M.ring(fl, g, 0, G, .62, 0, seg)
        M.ring([(R + h * .30, w * .4945), (R + h * .32, w * .503), (R + h * .36, w * .505), (R + h * .38, w * .498)], g, 0, (.02, .02, .021), .55, 0, seg)
        if ws: M.ring([(R + h * .2, w * .488), (R + h * .22, w * .497), (R + h * .42, w * .507), (R + h * .6, w * .501), (R + h * .62, w * .492)], g, 0, (.62, .6, .53), .5, 0, seg)
    nut = [(-.37, 0), (-.22, 0), (-.215, 1), (-.17, 1), (-.165, 0), (-.03, 0), (-.022, 1), (.022, 1), (.03, 0), (.165, 0), (.17, 1), (.215, 1), (.22, 0), (.37, 0)]; M.ring([(r - t * .008, x * w) for x, t in nut[::-1]], 1, 0, (.014, .014, .014), .8, 0, seg, kanten=True)
    if grob:  # Stollen
        for i in range(22):
            a0 = i / 22 * math.tau
            for g in (1, -1):
                A = [(r + .002, .26 * w), (r + .006, .40 * w), (r - .03, .485 * w), (r - .05, .49 * w)]; X = [[(g * x, q_ * math.cos(a0 + g * d), q_ * math.sin(a0 + g * d)) for d in (-.085, -.07, .07, .085)] for q_, x in A]; X = [[(p[0], *(np.array(p[1:]) * (1 if 0 < j < 3 else .972))) for j, p in enumerate(z)] for z in X]; M.gitter(X, 0, G, .75, 0, zu=False, hart=True)
    c0 = (1, 1, 1); Rs = R * .93
    for g in (1, -1):
        M.ring([(R + .004, w * .452), (R + .007, w * .476), (R, w * .484), (R - .007, w * .478), (R * .965, w * .445), (R * .945, w * .40), (Rs, w * .31), (Rs, w * .10), (Rs * .985, w * .02)], g, 2, c0, .2, .9, seg)
        M.ring([(R * .93, .0), (.03, .0)], g, 0, (.01, .01, .011), .9, 0, seg // 2)
        b = R * .78  # Bremsscheibe
        M.ring([(b, w * .08), (b, w * .115), (b * .62, w * .115)], g, 0, (.30, .30, .31), .34, .9, seg, kanten=True); M.ring([(b * .62, w * .115), (b * .56, w * .16), (b * .2, w * .16)], g, 0, (.05, .05, .053), .6, .5, seg // 2)
        xn, xr = w * (.34 if not S.get('breit') else .24), w * .43; n = FG['n']; B = FG['b']
        if alt:  # Stahlrad mit Schlitzen und Chromkappe
            M.ring([(Rs, w * .36), (Rs * .9, w * .33), (Rs * .78, w * .37), (Rs * .6, w * .41), (Rs * .45, w * .40)], g, 1, c0, .35, .1, seg); M.ring([(Rs * .5, w * .405), (Rs * .49, w * .44), (Rs * .4, w * .475), (Rs * .2, w * .495), (.0001, w * .5)], g, 0, (.72, .74, .77), .1, 1, seg // 2)
            for i in range(10): a = i / 10 * math.tau; M.ring([(.016, 0), (.0001, .0005)], 1, 0, (.01, .01, .01), .9, 0, 10) if False else M.gitter([[(g * w * (.3475 + .003), y_ * math.cos(a) - z_ * math.sin(a), y_ * math.sin(a) + z_ * math.cos(a)) for y_, z_ in [(Rs * .84 + .009 * k * math.sin(t), .026 * k * math.cos(t)) for t in np.linspace(0, math.tau, 10, False)[::g]]] for k in (1, .001)], 0, (.008, .008, .008), .9, 0)
            continue
        ra = np.array([.13, .22, .36, .52, .70, .86, 1.0]) * Rs; breite = lambda t: B * r * (1.05 - .35 * math.sin(min(1, t) * math.pi)) * (1.0 if B < .2 else lerp(.62, 1.15, t)) * (1.15 if t < .2 or t > .9 else 1)
        for i in range(n):
            for o in FG['o']:
                a = (i / n * math.tau + o) * g; X = []
                for q_ in ra:
                    t = (q_ - ra[0]) / (ra[-1] - ra[0]); wi = breite(t) / 2; wi = min(wi, q_ * math.pi / n * .98 if len(FG['o']) == 1 else wi); x = lerp(xn, xr, t**1.6) - .0 ; ti = w * .10; a2 = a * (1 if len(FG['o']) == 1 else lerp(.0, 1, .45 + .55 * t)) if False else a; co, si_ = math.cos(a2), math.sin(a2)
                    X.append([(g * (x + dx), q_ * co - dz * si_, q_ * si_ + dz * co) for dx, dz in ((-ti, wi), (-.012, wi), (0, wi * .72), (0, -wi * .72), (-.012, -wi), (-ti, -wi))[::g]])
                for j in range(5): M.gitter([[z[j], z[j + 1]] for z in X], 1, c0, .28, .75, 1 if j in (2,) else .9 if j in (1, 3) else .55, zu=False)
        M.ring([(Rs * .25, xn - w * .1), (Rs * .25, xn + .002), (Rs * .22, xn + .009), (Rs * .15, xn + .010)], g, 1, c0, .3, .7, 20, .9); M.ring([(Rs * .155, xn + .006), (Rs * .15, xn + .019), (Rs * .12, xn + .024), (.0001, xn + .025)], g, 2 if not S.get('chrom') else 2, c0, .2, .8, 16)
        for i in range(5): a = i / 5 * math.tau + .3; cy, cz = Rs * .195 * math.cos(a), Rs * .195 * math.sin(a); M.gitter([[(g * (xn + x), cy + k * math.cos(t), cz + k * math.sin(t)) for t in np.linspace(0, math.tau, 6, False)[::g]] for k, x in ((.0095, .004), (.0095, .018), (.0001, .02))], 0, (.35, .35, .36), .3, .9, hart=True)
    return M.raus()
def rad_schau(s, felge=0):
    P, N, C, U, U2 = rad(s.id, felge); S = s.S; f0 = (S.get('felge') or {}).get('c') or ((.09, .095, .1) if S.get('clad') else (.5, .52, .55)); li = (S.get('felge') or {}).get('lippe') or f0; L = []
    mm = {}; Mi = []
    for c, u, v in zip(C[::3], U[::3], U2[::3]):
        col = tuple(c) if u[0] < .5 else tuple(np.array(f0 if u[0] < 1.5 else li) * u[1]); k = tuple(np.round([*col, *v], 3)); Mi.append(mm.setdefault(k, len(mm)))
    me = bpy.data.meshes.new('rad'); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist())
    for k in mm: m = bpy.data.materials.new('r'); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*map(float, k[:3]), 1); b.inputs['Roughness'].default_value = float(k[3]); b.inputs['Metallic'].default_value = float(k[4]); me.materials.append(m)
    me.polygons.foreach_set('material_index', Mi); me.polygons.foreach_set('use_smooth', np.ones(len(Mi), bool)); me.normals_split_custom_set(N.tolist()); print('Rad', len(Mi), 'Dreiecke')
    for g in (1, -1):
        for x, z in ((s.radx[0], S['zf']), (s.radx[1], S['zr'])): o = bpy.data.objects.new('rad', me); o.location = (g * x, S['rw'], z); o.rotation_euler = (0, 0, g * S.get('sturz', 0)); bpy.context.scene.collection.objects.link(o); L.append(o)
    bpy.context.view_layer.update(); return L
