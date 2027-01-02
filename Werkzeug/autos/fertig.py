# Auto zusammensetzen, Normalen, Streifen trennen, als Zahlenfelder ausgeben
from formen import *
def karosserie(id, kit=0):
    G = dict(EINST.get(id, {})); s = Bau(id, kit, **G); s.scheiben(); FORM[id](s); s.radhaeuser(); s.breitbau(); s.fugen(); s.griffe(); s.spiegelbau(); s.wischer(); s.innenraum(); s.anbau()
    if kit == 0: s.spoiler()
    s.teile.insert(0, (s.K, 40, 'teil')); s.K['haut'] = 1; s.zweifarbig(); return s
def zweifarbig(s):
    """Streifen oder untere Farbe sauber abtrennen"""
    for o, _, _ in s.teile:
        if not o.get('haut') and not (s.S.get('panda') or s.S.get('twoTone')): continue
        bm = bmesh.new(); bm.from_mesh(o.data); L = mi('lack'); al = [f for f in bm.faces if f.material_index == L]
        if not al: bm.free(); continue
        def schneide(co, no, fs): bmesh.ops.bisect_plane(bm, geom=list({*fs, *[e for f in fs for e in f.edges], *[v for f in fs for v in f.verts]}), plane_co=co, plane_no=no, dist=1e-5); return [f for f in bm.faces if f.material_index == L]
        y = s.S.get('panda') or 0; tw = s.S.get('twoTone')
        if y or tw:
            y = y or s.G.get('teiler', 1.08); al = schneide((0, y, 0), (0, 1, 0), al)
            for f in al:
                if f.calc_center_median().y < y and y and not tw: f.material_index = mi('zweit')
                elif tw and f.calc_center_median().y > y: f.material_index = mi('lack2')
        elif o is s.K:
            for x in (-.25, -.045, .045, .25): al = schneide((x, 0, 0), (1, 0, 0), al)
            for f in al:
                c = f.calc_center_median()
                if .045 < abs(c.x) < .25: f.material_index = mi('zweit')
        bm.to_mesh(o.data); bm.free()
Bau.zweifarbig = zweifarbig
def dreiecke(s, o, winkel):
    """Ecken je Dreieck: Ort, Normale, Stoff. Außenhaut bekommt die weichen Normalen der feinen Grundform"""
    me = o.data; me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool)); me.set_sharp_from_angle(angle=math.radians(winkel)); me.calc_loop_triangles(); n = len(me.loop_triangles)
    if not n: return None
    lt = np.empty(n * 3, int); me.loop_triangles.foreach_get('loops', lt); vt = np.empty(n * 3, int); me.loop_triangles.foreach_get('vertices', vt); mt = np.empty(n, int); me.loop_triangles.foreach_get('material_index', mt); co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); cn = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', cn); cn = cn.reshape(-1, 3)
    P, N = co[vt], cn[lt].copy(); fn = np.cross(P[1::3] - P[::3], P[2::3] - P[::3]); ar = np.linalg.norm(fn, axis=1); gut = ar > 1e-10; fn /= ar[:, None] + 1e-20
    if o.get('haut'):
        Hn, Hd = np.zeros_like(co), np.full(len(co), 9.)
        for i, p in enumerate(co):
            h = s.bvh.find_nearest(Vector(p), .03)
            if h[0] is not None: Hn[i] = s.normal(np.array(h[0]), h[2]); Hd[i] = h[3]
        glas = np.isin(mt, [mi(k) for k in ('glas', 'klar', 'rotglas', 'glanz', 'heck', 'blinker', 'chrom', 'rot', 'kuehler', 'weiss', 'lack', 'zweit', 'lack2', 'zweit')]); nah = glas.repeat(3) & (Hd[vt] < np.where(np.isin(mt, [mi('lack'), mi('zweit'), mi('lack2')]), .006, .03).repeat(3)) & (np.sum(Hn[vt] * fn.repeat(3, 0), 1) > .6); N[nah] = Hn[vt][nah]
    k = gut.repeat(3); return P[k].reshape(-1, 3, 3), N[k].reshape(-1, 3, 3), mt[gut]
def alles(s):
    G = {}
    for o, w, g in s.teile:
        d = dreiecke(s, o, w)
        if d: G.setdefault(g, []).append(d)
    return {g: tuple(np.concatenate([d[i] for d in L]) for i in range(3)) for g, L in G.items()}
def zeigen(s, felge=None, gruppen=None):
    """Vorschau-Netz mit den fertigen Normalen"""
    gruppen = gruppen or ('teil', 'sp0', 'ap0'); A = alles(s); L = [A[g] for g in gruppen if g in A]; P, N, M = (np.concatenate([d[i] for d in L]) for i in range(3)); o = obj('schau', P.reshape(-1, 3), np.arange(len(P) * 3).reshape(-1, 3), M); o.data.polygons.foreach_set('use_smooth', np.ones(len(M), bool)); o.data.normals_split_custom_set(N.reshape(-1, 3)); z = {k: int(sum((M == mi(k)))) for k in NAMEN}; print(s.id, 'Dreiecke', len(M), {k: v for k, v in z.items() if v}); return o
