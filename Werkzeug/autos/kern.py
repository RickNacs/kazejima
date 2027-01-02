# Baukasten für realistische Autos (läuft in Blender). Achsen wie im Spiel: x quer, y hoch, z nach vorn, Meter
import bpy, bmesh, math, json, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
HIER = 'D:/KazejimaUnreal/Werkzeug/autos/'
SPECS = json.load(open(HIER + 'specs.json', encoding='utf-8'))
# Stoffe: Farbe (linear), Rauheit, Metall
ST = {
 'lack': ((.02, .12, .55), .3, .3), 'zweit': ((.02, .12, .55), .3, .3),
 'schwarz': ((.006, .006, .007), .55, 0), 'fuge': ((.002, .002, .002), .9, 0), 'gummi': ((.012, .012, .013), .7, 0), 'plast': ((.022, .023, .025), .5, 0),
 'glanz': ((.006, .006, .008), .12, 0), 'chrom': ((.75, .77, .8), .12, 1), 'alu': ((.5, .51, .53), .3, 1), 'dunkelalu': ((.12, .122, .13), .35, 1),
 'boden': ((.006, .006, .007), .9, 0), 'innen': ((.018, .018, .02), .85, 0), 'sitz': ((.03, .031, .035), .8, 0), 'naht': ((.35, .02, .015), .7, 0), 'leder': ((.06, .03, .016), .6, 0), 'creme': ((.5, .42, .3), .65, 0),
 'blinker': ((.9, .26, .02), .2, 0), 'rot': ((.35, .008, .006), .15, 0), 'dunkelrot': ((.09, .004, .004), .15, 0), 'weiss': ((.75, .75, .72), .3, 0), 'auspuff': ((.45, .44, .42), .25, 1), 'russ': ((.01, .009, .008), .9, 0), 'kuehler': ((.16, .165, .17), .45, .8), 'carbon': ((.012, .012, .014), .22, 0), 'gold': ((.6, .4, .08), .25, 1),
 'licht': ((1, .97, .9), .1, 0), 'heck': ((.8, .02, .015), .15, 0), 'lack2': ((.6, .62, .62), .3, .2), 'spiegel': ((.5, .53, .56), .04, 1), 'glas': ((.01, .012, .014), .03, 0), 'klar': ((.5, .55, .6), .02, 0), 'rotglas': ((.5, .01, .008), .03, 0)}
NAMEN = list(ST)
def mats():
    for n in NAMEN:
        if n not in bpy.data.materials:
            m = bpy.data.materials.new(n); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); c, r, me = ST[n]
            b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me
            if n in ('lack', 'zweit'): b.inputs['Coat Weight'].default_value = 1; b.inputs['Coat Roughness'].default_value = .03
            if n in ('licht', 'heck'): b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = 2.5 if n == 'licht' else .8
            if n in ('glas', 'klar', 'rotglas'): b.inputs['Alpha'].default_value = {'glas': .62, 'klar': .12, 'rotglas': .55}[n]; m.surface_render_method = 'BLENDED'
mi = NAMEN.index
lerp = lambda a, b, t: a + (b - a) * t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def kurve(P, sig=.05):
    """weiche Linie durch die Stützpunkte: dicht abtasten, dann glätten"""
    P = np.array(P, float); x = np.arange(P[0, 0] - .6, P[-1, 0] + .6, .005); n = len(P); d = np.diff(P[:, 1]) / np.diff(P[:, 0]); m = np.empty(n); m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1): m[i] = 0 if d[i - 1] * d[i] <= 0 else 2 * d[i - 1] * d[i] / (d[i - 1] + d[i])
    i = np.clip(np.searchsorted(P[:, 0], x) - 1, 0, n - 2); h = np.diff(P[:, 0])[i]; t = (x - P[i, 0]) / h; y = (2 * t**3 - 3 * t**2 + 1) * P[i, 1] + (t**3 - 2 * t**2 + t) * h * m[i] + (-2 * t**3 + 3 * t**2) * P[i + 1, 1] + (t**3 - t**2) * h * m[i + 1]
    y = np.where(x < P[0, 0], P[0, 1] + (x - P[0, 0]) * d[0] * .5, np.where(x > P[-1, 0], P[-1, 1] + (x - P[-1, 0]) * d[-1] * .5, y))
    if sig: k = np.arange(-4 * sig, 4 * sig + .004, .005); g = np.exp(-(k / sig)**2 / 2); g /= g.sum(); y = np.convolve(np.pad(y, len(g) // 2, mode='edge'), g, 'same')[len(g) // 2:-(len(g) // 2)]
    return lambda v: np.interp(v, x, y)
def rund(P, R, nk, ns):
    """Linienzug mit gerundeten Ecken, feste Punktzahl. R: Radius je innerer Ecke, nk Punkte je Ecke, ns je Strecke"""
    P = np.array(P, float); out = []; a = P[0]
    for i in range(1, len(P) - 1):
        u, v = P[i - 1] - P[i], P[i + 1] - P[i]; lu, lv = np.linalg.norm(u) + 1e-9, np.linalg.norm(v) + 1e-9; A, B = P[i] + u / lu * min(R[i - 1], lu * .47), P[i] + v / lv * min(R[i - 1], lv * .47)
        for k in range(ns[i - 1]): out.append(lerp(a, A, k / ns[i - 1]))
        for k in range(nk): t = k / nk; out.append((1 - t)**2 * A + 2 * t * (1 - t) * P[i] + t * t * B)
        a = B
    for k in range(ns[-1] + 1): out.append(lerp(a, P[-1], k / ns[-1]))
    return np.array(out)
def eck(P, r=.02, n=5, zu=True):
    """Vieleck mit gerundeten Ecken. r: ein Wert oder je Ecke"""
    P = [np.array(p, float) for p in P]; out = []; N = len(P)
    for i, p in enumerate(P):
        if not zu and i in (0, N - 1): out.append(p); continue
        q = r[i] if hasattr(r, '__len__') else r; u, v = P[i - 1] - p, P[(i + 1) % N] - p; lu, lv = np.linalg.norm(u), np.linalg.norm(v); A, B = p + u / lu * min(q, lu * .48), p + v / lv * min(q, lv * .48)
        if q < 1e-4: out.append(p); continue
        for k in range(n + 1): t = k / n; out.append((1 - t)**2 * A + 2 * t * (1 - t) * p + t * t * B)
    return np.array(out)
def dicht(P, d=.03, zu=True):
    P = np.array(P, float); out = []; n = len(P)
    for i in range(n if zu else n - 1):
        a, b = P[i], P[(i + 1) % n]; k = max(1, int(math.ceil(np.linalg.norm(b - a) / d))); out += [lerp(a, b, j / k) for j in range(k)]
    if not zu: out.append(P[-1])
    return np.array(out)
def weich(P, sig=.03, d=.012):
    """geschlossenes Vieleck rundum weich machen"""
    P = dicht(P, d); L = np.linalg.norm(np.roll(P, -1, 0) - P, axis=1).mean(); k = np.arange(-int(3 * sig / L) - 1, int(3 * sig / L) + 2); g = np.exp(-(k * L / sig)**2 / 2); g /= g.sum(); return sum(w * np.roll(P, -j, 0) for w, j in zip(g, k))
def obj(name, V, F, M=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); [me.materials.append(bpy.data.materials[n]) for n in NAMEN]
    if M is not None: me.polygons.foreach_set('material_index', np.full(len(me.polygons), mi(M)) if isinstance(M, str) else np.array(M)); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def weg(o):
    me = o.data; bpy.data.objects.remove(o)
    if not me.users: bpy.data.meshes.remove(me)
def bool_(a, b, art='DIFFERENCE', loe='MANIFOLD', behalten=False):
    if a.data.polygons and b.data.polygons:
        n0 = len(a.data.polygons)
        for l in dict.fromkeys((loe, 'EXACT')):
            m = a.modifiers.new('b', 'BOOLEAN'); m.operation = art; m.solver = l; m.object = b; m.material_mode = 'INDEX'; dg = bpy.context.evaluated_depsgraph_get(); ne = bpy.data.meshes.new_from_object(a.evaluated_get(dg)); a.modifiers.clear()
            if len(ne.polygons) and (art != 'DIFFERENCE' or len(ne.polygons) > n0 * .3): break
            print('   Loeser', l, 'ohne Ergebnis', a.name, b.name)
        alt = a.data; a.data = ne; bpy.data.meshes.remove(alt)
    if not behalten: weg(b)
    return a
def prisma(P, achse, a, b, M, form=None):
    """Vieleck P ausziehen. achse 'z': P=(x,y); 'x': P=(z,y); 'y': P=(x,z). form verbiegt die Punkte"""
    P = np.array(P); n = len(P); ar = .5 * np.sum(P[:, 0] * np.roll(P[:, 1], -1) - np.roll(P[:, 0], -1) * P[:, 1]); mk = {'z': lambda p, t: (p[0], p[1], t), 'x': lambda p, t: (t, p[1], p[0]), 'y': lambda p, t: (p[0], t, p[1])}[achse]
    V = [mk(p, a) for p in P] + [mk(p, b) for p in P]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    if (ar > 0) == (achse == 'z') : F = [f[::-1] for f in F]
    if b < a: F = [f[::-1] for f in F]
    if form: V = form(np.array(V))
    o = obj('prisma', V, F, M); richten(o); return o
def richten(o):
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free()
def band(P, g, achse, a, b, M='fuge', zu=False, form=None):
    """schmaler Vorhang entlang eines Linienzugs, Breite g: schneidet Fugen"""
    P = np.array(P); n = len(P); T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if zu else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; N = np.stack([-T[:, 1], T[:, 0]], 1) * g / 2; L, R = P + N, P - N
    mk = {'z': lambda p, t: (p[0], p[1], t), 'x': lambda p, t: (t, p[1], p[0]), 'y': lambda p, t: (p[0], t, p[1])}[achse]; V = [mk(p, t) for t in (a, b) for S in (L, R) for p in S]; F = []
    for i in range(n if zu else n - 1):
        j = (i + 1) % n; F += [(i, j, n + j, n + i), (2 * n + i, 3 * n + i, 3 * n + j, 2 * n + j), (i, 2 * n + i, 2 * n + j, j), (n + i, n + j, 3 * n + j, 3 * n + i)]
    if not zu: F += [(0, n, 3 * n, 2 * n), (n - 1, 3 * n - 1, 4 * n - 1, 2 * n - 1)]
    if form: V = form(np.array(V))
    o = obj('band', V, F, M); richten(o); return o

class Auto:
    """Außenhaut aus Querschnitten, dazu alles, was angebaut wird"""
    def __init__(s, id, kit=0, **G):
        s.id, s.kit, S = id, kit, SPECS[id]; s.S = S; s.G = G; s.teile = []; s.z0, s.z1 = S['topL'][0][0], S['topL'][-1][0]
        sg = G.get('glatt', .035); s.top, s.belt, s.half, s.bot, s.rw = kurve(S['topL'], sg), kurve(S['belt'], .09), kurve(S['half'], .1), kurve(S['bot'], .05), kurve(S['roofW'], .08)
        fl = S.get('flare'); br = S.get('breit'); s.fw = (fl[0] + (.06 if kit > 1 else 0)) if fl else (.115 if kit > 1 else .085) if br else (.095 if kit > 1 else .03); s.fb = fl[1] if fl else .25 if br else .22 if kit > 1 else .13
        s.HOOD = S.get('hood') or [[.95, .34], [.87, .62], [.74, .82], [.56, .93]]; B = G.get('bogen', {}); s.av, s.ah, s.ws, s.hs = B.get('v', .13), B.get('h', .09), B.get('ws', .07), B.get('hs', .05)
        Z = [s.z0, s.z0 + .5, S['zr'], (S['rwz'][1] or s.z0 + .6), (S['rwz'][0] or s.z0 + .9), (S['side'][0] + S['side'][1]) / 2, S['ws'][1], S['ws'][0], S['zf'], s.z1 - .3, s.z1]; Y = [-s.ah, -s.ah * .9, -s.hs, -s.hs, -s.hs * .5, 0, s.ws * .6, s.ws, (s.ws + s.av) / 2, s.av * .95, s.av]
        q = sorted({round(z, 3): y for z, y in zip(Z, Y)}.items()); q = [p for i, p in enumerate(q) if not i or p[0] - q[i - 1][0] > .02]; s.a = kurve(q, .12); s.nv, s.nh = G.get('nase', [[0, .03], [.35, 0], [.7, .02], [1, .07]]), G.get('heck', [[0, .03], [.4, 0], [.75, .01], [1, .03]])
        s.ref = s.haut(0); s.ref_bm(); s.rad()
    def breite(s, z): w = s.half(z); return w + s.fw * sum(np.exp(-(z - a)**2 / s.fb) for a in (s.S['zf'], s.S['zr']))
    def schnitt(s, z, d=0):
        S, G = s.S, s.G; w = s.breite(z) - d; y0, yb, yt = s.bot(z) + d * .5, s.belt(z), s.top(z) - d; yb = max(min(yb - d * .3, yt - .004), y0 + .06); hk = max(S['rw'] + S['arch'] + .05 - 1.3 * (z - a)**2 for a in (S['zf'], S['zr'])) - d; yb = yb if hk < yb - .06 else hk if hk > yb + .06 else yb + (hk - yb + .06)**2 / .24; c = float(smooth(.07, .26, yt - yb)); wr = min(s.rw(z) - d, w - .1); H = s.HOOD
        ho = [(w * H[i][0], lerp(yb, yt, H[i][1])) for i in range(4)]; ca = [(w - .07, yb + .02), (lerp(w - .07, wr, .8) + .012, lerp(yb, yt, .74)), (wr + .012, lerp(yb, yt, .93)), (wr * .8, yt - .012)]
        m = [(lerp(a[0], b[0], c), lerp(a[1], b[1], c)) for a, b in zip(ho, ca)]; u = G.get('falz', .016)
        P = [(0, y0), (w - .11, y0), (w - .045, y0 + .012), (w - .03, lerp(y0, yb, .2)), (w - u, lerp(y0, yb, .36)), (w, lerp(y0, yb, G.get('hoch', .72))), (w - .02, yb), *m, (0, yt)]
        rr = [.03, .02, .03, G.get('rf', .05), .12, lerp(G.get('schulter', .03), .03, c), lerp(.09, .012, c), lerp(.12, .25, c), lerp(.14, .07, c), lerp(.2, .2, c)]
        return rund(P, rr, 3, [2, 1, 1, 1, 2, 2, 1, 2, 2, 2, 5])
    def zs(s, grob=False):
        S = s.S; z = list(np.linspace(s.z0, s.z1, G_N(s) // (2 if grob else 1)));
        for a in (S['zf'], S['zr']): z += list(a + np.linspace(-S['arch'] - .1, S['arch'] + .1, 12 if grob else 40))
        for a in (S['ws'][0], S['rwz'][1], S['rwz'][0]):
            if a: z += list(a + np.linspace(-.1, .1, 5 if grob else 12))
        z = sorted(z); out = [z[0]]
        for v in z[1:]:
            if v - out[-1] > (.03 if grob else .014): out.append(v)
        out[-1] = s.z1; return np.array(out)
    def haut(s, d, MT=None, grob=False):
        R = s.G.get('kante', .055); nr = 5 if grob else 7; z = s.zs(grob); z = z[(z > s.z0 + R + .01) & (z < s.z1 - R - .01)]; th = np.linspace(0, math.pi / 2, nr); ends = [(s.z1 - R + R * math.sin(t) - d, R * (1 - math.cos(t))) for t in th]; enda = [(s.z0 + R - R * math.sin(t) + d, R * (1 - math.cos(t))) for t in th[::-1]]
        st = enda + [(v, 0) for v in z] + ends; X = []
        for v, ins in st:
            q = s.schnitt(v, d)
            if ins: w = q[:, 0].max(); yc = (q[:, 1].min() + q[:, 1].max()) / 2; hh = (q[:, 1].max() - q[:, 1].min()) / 2; q = np.stack([q[:, 0] * (1 - ins / w), yc + (q[:, 1] - yc) * (1 - ins / hh)], 1)
            X.append(q)
        X = np.array(X); n, m = X.shape[:2]; V, ix = [], {}
        for i in range(n):
            for j in range(m):
                ix[i, j, 1] = len(V); V.append((X[i, j, 0], X[i, j, 1], st[i][0]))
                if 0 < j < m - 1: ix[i, j, -1] = len(V); V.append((-X[i, j, 0], X[i, j, 1], st[i][0]))
                else: ix[i, j, -1] = ix[i, j, 1]
        F, M = [], []
        for i in range(n - 1):
            for j in range(m - 1):
                mt = mi('boden') if j < 4 else 0
                for g in (1, -1):
                    f = [ix[i, j, g], ix[i, j + 1, g], ix[i + 1, j + 1, g], ix[i + 1, j, g]]; f = f if g > 0 else f[::-1]; F.append(f); M.append(mt)
        K = 8 if grob else 16
        for i, g in ((0, -1), (n - 1, 1)):
            row = []
            for j in range(m):
                if j in (0, m - 1): row.append([ix[i, j, 1]] * (K + 1)); continue
                r = [ix[i, j, -1]]
                for k in range(1, K): t = k / K * 2 - 1; r.append(len(V)); V.append((X[i, j, 0] * t, X[i, j, 1], st[i][0]))
                r.append(ix[i, j, 1]); row.append(r)
            for j in range(m - 1):
                for k in range(K):
                    f = [row[j][k], row[j][k + 1], row[j + 1][k + 1], row[j + 1][k]]; f = list(dict.fromkeys(f)); F.append(f if g > 0 else f[::-1]); M.append(0)
        return obj('haut', s.biegen(np.array(V)), F, MT or M)
    def biegen(s, V):
        V = np.array(V, float); x, y, z = V.T; w = np.maximum(s.half(np.clip(z, s.z0, s.z1)), .3); k = np.clip(1 - (x / w)**2, 0, 1) - .45; dz = s.a(z) * k
        for prof, rand, g in ((s.nv, s.z1, 1), (s.nh, s.z0, -1)):
            yb0, yb1 = float(s.bot(rand)), float(s.top(rand - g * .05)); t = np.clip((y - yb0) / (yb1 - yb0), -.5, 1.3); q = np.array(prof); p = np.interp(t, q[:, 0], q[:, 1]); tt = np.linspace(-.1, .1, 5); p = sum(np.interp(t + e, q[:, 0], q[:, 1]) for e in tt) / 5
            dz = dz - g * p * smooth(.55, 0, (rand - z) * g)
        return np.stack([x, y, z + dz], 1)
    def ref_bm(s):
        me = s.ref.data; n = len(me.vertices); v = np.empty(n * 3); me.vertices.foreach_get('co', v); s.rv = v.reshape(-1, 3); no = np.empty(n * 3); me.vertices.foreach_get('normal', no); s.rn = no.reshape(-1, 3); me.calc_loop_triangles(); t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', t); s.rt = t.reshape(-1, 3); s.bvh = BVHTree.FromPolygons(s.rv.tolist(), s.rt.tolist())
    def strahl(s, o, d): h = s.bvh.ray_cast(Vector(o), Vector(d)); return h[0]
    def vorn(s, x, y): p = s.strahl((x, y, s.z1 + 2), (0, 0, -1)); return p.z if p else s.z1
    def hinten(s, x, y): p = s.strahl((x, y, s.z0 - 2), (0, 0, 1)); return p.z if p else s.z0
    def seite(s, z, y): p = s.strahl((3, y, z), (-1, 0, 0)); return p.x if p else float(s.half(z))
    def oben(s, x, z): p = s.strahl((x, 4, z), (0, -1, 0)); return p.y if p else float(s.top(z))
    def nrm(s, p): h = s.bvh.find_nearest(Vector(p)); return s.normal(np.array(h[0]), h[2])
    def normal(s, p, i):
        a, b, c = s.rt[i]; A, B, C = s.rv[a], s.rv[b], s.rv[c]; u, v, w = B - A, C - A, p - A; d00, d01, d11, d20, d21 = u @ u, u @ v, v @ v, w @ u, w @ v; q = d00 * d11 - d01 * d01 or 1e-12; y, x = (d11 * d20 - d01 * d21) / q, (d00 * d21 - d01 * d20) / q; n = (1 - x - y) * s.rn[a] + y * s.rn[b] + x * s.rn[c]; return n / (np.linalg.norm(n) + 1e-9)
    def rad(s):
        S = s.S; f = lambda z: s.breite(z) - .012; wx = lambda z: min(S['tr'] / 2 + (.06 if s.kit > 1 else 0), f(z) - S['tw'] * .53 - .012); s.radx = [float(wx(S['zf'])) - .012, float(wx(S['zr']))]; s.xi = min(s.radx) - S['tw'] / 2 - .075
    # ---- Teile anbauen ----
    def add(s, V, F, M, glatt=35, form=False, spiegel=False, gruppe='teil'):
        V = np.array(V, float)
        for g in ((1, -1) if spiegel else (1,)):
            W = V * [g, 1, 1]; W = s.biegen(W) if form else W; o = obj('t', W, F if g > 0 else [f[::-1] for f in F], M); s.teile.append((o, glatt, gruppe))
    def kasten(s, sx, sy, sz, x, y, z, M, fase=.006, rx=0, ry=0, rz=0, form=False, spiegel=False, gruppe='teil', seg=1, nx=1):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); [setattr(v, 'co', Vector((v.co.x * sx, v.co.y * sy, v.co.z * sz))) for v in bm.verts]
        f = min(fase, sx * .45, sy * .45, sz * .45)
        if nx > 1: bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.x - e.verts[1].co.x) > sx * .9], cuts=nx - 1)
        if f > 0: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .5], offset=f, segments=seg, affect='EDGES', profile=.5)
        V, F = drehe(bm, rx, ry, rz); s.add(V + [x, y, z], F, M, form=form, spiegel=spiegel, gruppe=gruppe)
    def rohr(s, P, r, M, n=8, zu=False, form=False, spiegel=False, gruppe='teil', deckel=True):
        P = np.array(P, float); N = len(P); r = np.full(N, r) if np.isscalar(r) else np.array(r); T = (np.roll(P, -1, 0) - np.roll(P, 1, 0)) if zu else np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-12; up = np.array([0, 1, 0.]) if abs(T[0][1]) < .9 else np.array([1., 0, 0]); V, F = [], []
        for i in range(N): u = up - T[i] * (up @ T[i]); u /= np.linalg.norm(u) + 1e-12; w = np.cross(T[i], u); up = u; V += [P[i] + (u * math.cos(k / n * math.tau) + w * math.sin(k / n * math.tau)) * r[i] for k in range(n)]
        for i in range(N if zu else N - 1):
            for k in range(n): a, b = i * n, (i + 1) % N * n; F.append((a + k, a + (k + 1) % n, b + (k + 1) % n, b + k))
        if not zu and deckel: F += [tuple(range(n))[::-1], tuple(range((N - 1) * n, N * n))]
        s.add(V, F, M, 60, form, spiegel, gruppe)
    def dreh(s, prof, M, ort=(0, 0, 0), achse='z', seg=32, form=False, spiegel=False, gruppe='teil', rx=0, ry=0, glatt=35):
        """Drehkörper: prof = [(Radius, Höhe)] entlang der Achse. Nach außen zeigend bei steigender Höhe"""
        V, F = [], []; n = len(prof)
        for r, h in prof:
            for k in range(seg): a = k / seg * math.tau; V.append((r * math.cos(a), r * math.sin(a), h))
        for i in range(n - 1):
            for k in range(seg): j = (k + 1) % seg; F.append((i * seg + k, i * seg + j, (i + 1) * seg + j, (i + 1) * seg + k))
        V = np.array(V)
        if achse == 'x': V = V[:, [2, 0, 1]]
        elif achse == '-z': V = V * [-1, 1, -1]
        elif achse == 'y': V = V[:, [1, 2, 0]]
        V = dreh_v(V, rx, ry, 0) + ort; Mx = M if isinstance(M, str) else [mi(M[i]) for i in range(n - 1) for _ in range(seg)]; s.add(V, F, Mx, glatt, form, spiegel, gruppe)
    def flaeche(s, P, M, gruppe='teil', spiegel=False, form=False): s.add(P, [tuple(range(len(P)))], M, form=form, spiegel=spiegel, gruppe=gruppe)
def G_N(s): return int((s.z1 - s.z0) / .045)
def dreh_v(V, rx, ry, rz):
    for w, (i, j) in ((rx, (1, 2)), (ry, (2, 0)), (rz, (0, 1))):
        if w: c, q = math.cos(w), math.sin(w); V = V.copy(); a, b = V[:, i].copy(), V[:, j].copy(); V[:, i], V[:, j] = a * c - b * q, a * q + b * c
    return V
def drehe(bm, rx, ry, rz):
    bm.verts.index_update(); V = np.array([v.co[:] for v in bm.verts]); F = [tuple(v.index for v in f.verts) for f in bm.faces]; bm.free(); return dreh_v(V, rx, ry, rz), F
