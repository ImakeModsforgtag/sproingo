# Small modelling kit on top of Blender. Positions are written the way the game sees them:
# x = right, y = up, z = forward. Blender uses z for up, so B() swaps them.
import bpy, bmesh, math, random
import numpy as np
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

def B(p): return Vector((p[0], -p[2], p[1]))
def lin(h):
    if not isinstance(h, str): return np.array(h, float)
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def mix(a, b, t): t = min(1, max(0, t)); return lin(a) * (1 - t) + lin(b) * t
def smooth(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def n3(p, f=1.0, o=0): return noise.noise(Vector((p[0] * f + o, p[1] * f - o, p[2] * f + 2 * o)))

class Part:
    """A mesh in game space: verts (n,3), faces, colors, tint mask, glow, and whether it is smooth."""
    def __init__(s, v, f, color='#ffffff', tint=0., glow=0., flat=False):
        s.v = np.array(v, float).reshape(-1, 3); s.f = [tuple(x) for x in f]; s.flat = [flat] * len(s.f)
        s.c = np.tile(lin(color), (len(s.v), 1)); s.t = np.full(len(s.v), float(tint)); s.g = np.full(len(s.v), float(glow))
    def at(s, p=(0, 0, 0), scale=(1, 1, 1), rot=(0, 0, 0)):
        if not hasattr(scale, '__len__'): scale = (scale,) * 3
        m = np.array(Euler(rot, 'XYZ').to_matrix()) if len(rot) == 3 else None
        # three.js 'XYZ' order means X * Y * Z
        rx, ry, rz = [np.array(Matrix.Rotation(a, 3, ax)) for a, ax in zip(rot, 'XYZ')]
        s.v = (rx @ ry @ rz @ (s.v * np.array(scale)).T).T + np.array(p)
        if np.prod(scale) < 0: s.f = [x[::-1] for x in s.f]
        return s
    def paint(s, fn):
        nn = normals(s)
        for i, p in enumerate(s.v):
            r = fn(p, nn[i]); s.c[i] = lin(r[0]) if isinstance(r, tuple) else lin(r)
            if isinstance(r, tuple):
                s.t[i] = r[1]
                if len(r) > 2: s.g[i] = r[2]
        return s
    def warp(s, fn): s.v = np.array([fn(p) for p in s.v], float); return s
    def copy(s): import copy; return copy.deepcopy(s)

def normals(p):
    n = np.zeros_like(p.v)
    for f in p.f:
        a, b, c = p.v[f[0]], p.v[f[1]], p.v[f[2]]; k = np.cross(b - a, c - a)
        for i in f: n[i] += k
    return n / np.maximum(1e-9, np.linalg.norm(n, axis=1))[:, None]
def flat_list(x): return [q for p in x for q in (flat_list(p) if isinstance(p, (list, tuple)) else [p])]
def join(*parts):
    parts = flat_list(parts)
    r = Part([], []); r.v = np.concatenate([p.v for p in parts]); r.c = np.concatenate([p.c for p in parts]); r.t = np.concatenate([p.t for p in parts]); r.g = np.concatenate([p.g for p in parts]); r.f, r.flat, k = [], [], 0
    for p in parts: r.f += [tuple(i + k for i in f) for f in p.f]; r.flat += p.flat; k += len(p.v)
    return r

def from_bm(bm, **k):
    bm.verts.index_update(); p = Part([v.co[:] for v in bm.verts], [[v.index for v in f.verts] for f in bm.faces], **k); bm.free(); return p
DETAIL = [1.0]          # turned down for the light versions used in crowds
def ball(p=(0, 0, 0), s=1, r=(0, 0, 0), seg=16, **k):
    seg = max(6, int(seg * DETAIL[0]))
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, int(seg * .7)), radius=1); return from_bm(bm, **k).at((0, 0, 0), 1, (-math.pi / 2, 0, 0)).at(p, s, r)
def rock(p, s, r=(0, 0, 0), sub=2, rough=.22, seed=0, **k):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1); q = from_bm(bm, flat=True, **k); q.v *= (1 + rough * np.array([n3(v, 1.3, seed * 3.7) * 1.6 for v in q.v]))[:, None]; return q.at(p, s, r)
def box(p=(0, 0, 0), s=(1, 1, 1), r=(0, 0, 0), bevel=.03, seg=2, **k):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); 
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    b = min(bevel, min(s) * .45)
    if b > 0: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=b, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True)
    k.setdefault('flat', True); return from_bm(bm, **k).at(p, 1, r)
def lathe(prof, seg=20, p=(0, 0, 0), s=1, r=(0, 0, 0), **k):
    v, f = [], []
    for x, y in prof: v += [(x * math.sin(a), y, x * math.cos(a)) for a in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    for i in range(len(prof) - 1):
        for j in range(seg): a, b = i * seg + j, i * seg + (j + 1) % seg; f.append((a, b, b + seg, a + seg))
    q = Part(v, f, **k); return clean(q).at(p, s, r)
def clean(q, d=1e-5):
    bm = bmesh.new(); lay = bm.verts.layers.int.new('i'); vs = [bm.verts.new(v) for v in q.v]
    for i, v in enumerate(vs): v[lay] = i
    for f in q.f:
        try: bm.faces.new([vs[i] for i in f])
        except ValueError: pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=d); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=d); [bm.verts.remove(v) for v in [v for v in bm.verts if not v.link_faces]]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces); idx = [v[lay] for v in bm.verts]
    flat = q.flat[0] if q.flat else False; n = from_bm(bm, flat=flat); n.c, n.t, n.g = q.c[idx], q.t[idx], q.g[idx]; return n
def cyl(r0, r1, h, p=(0, 0, 0), r=(0, 0, 0), seg=16, round=.0, **k):
    e = min(round, h * .45, r0 * .9 if r0 else 9, r1 * .9 if r1 else 9)
    pr = [(0, -h / 2), (r0 - e, -h / 2), (r0, -h / 2 + e), (r1, h / 2 - e), (r1 - e, h / 2), (0, h / 2)] if e > 0 else [(0, -h / 2), (r0, -h / 2), (r1, h / 2), (0, h / 2)]
    return lathe(pr, seg, p, 1, r, **k)
def catmull(pts, n):
    P = [np.array(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; out = []; m = len(P) - 3
    for i in range(n + 1):
        t = i / n * m; k = min(int(t), m - 1); t -= k; a, b, c, d = P[k:k + 4]; out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def tube(pts, rad, n=24, seg=10, squash=1, **k):
    c = catmull(pts, n); v, f = [], []; up = None
    for i, p in enumerate(c):
        t = Vector(c[min(n, i + 1)] - c[max(0, i - 1)]).normalized(); up = up or (Vector((1, 0, 0)) if abs(t.x) < .8 else Vector((0, 1, 0))); a = (up - t * up.dot(t)).normalized(); up = a; b = t.cross(a); u = i / n
        r = rad(u) if callable(rad) else rad if not hasattr(rad, '__len__') else np.interp(u, np.linspace(0, 1, len(rad)), rad)
        for j in range(seg): q = 2 * math.pi * j / seg; v.append(p + np.array(a * math.cos(q) * r + b * math.sin(q) * r * squash))
    for i in range(n):
        for j in range(seg): A, C = i * seg + j, i * seg + (j + 1) % seg; f.append((A, C, C + seg, A + seg))
    f += [tuple(range(seg))[::-1], tuple(n * seg + j for j in range(seg))]; return clean(Part(v, f, **k))
def torus(R, r, p=(0, 0, 0), s=1, rot=(0, 0, 0), n=28, seg=8, **k):
    v = [((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)) for a in np.linspace(0, 6.283185, n, endpoint=False) for b in np.linspace(0, 6.283185, seg, endpoint=False)]
    f = [(i * seg + j, ((i + 1) % n) * seg + j, ((i + 1) % n) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(n) for j in range(seg)]; return Part(v, f, **k).at(p, s, rot)
def leaf(L=1, W=.4, bend=.3, p=(0, 0, 0), s=1, r=(0, 0, 0), n=7, thick=.02, **k):
    """A pointed leaf growing along +y and curling toward +z"""
    v, f = [], []
    for side in (1, -1):
        for i in range(n + 1):
            u = i / n; w = W * math.sin(math.pi * min(1, u * .92 + .08)) ** .8 * (1 if i < n else 0)
            for x in (-1, 0, 1): v.append((x * w / 2, L * u * (1 - bend * u * .3), bend * L * u * u + (0 if x else -.12 * w) + side * thick * (1 - u) * .5))
    m = (n + 1) * 3
    for i in range(n):
        for x in (0, 1): a = i * 3 + x; f += [(a, a + 1, a + 4, a + 3), (m + a + 3, m + a + 4, m + a + 1, m + a)]
    return Part(v, f, **k).at(p, s, r)

def to_obj(p, name):
    me = bpy.data.meshes.new(name); me.from_pydata([B(v) for v in p.v], [], [f for f in p.f]); me.validate(); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def blend(parts, voxel=.03, relax=6, tris=3000):
    """Melt several shapes into one smooth body, the way you would with a remesh and smooth brush"""
    o = to_obj(join(*parts), 'tmp'); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = voxel; m = o.modifiers.new('s', 'SMOOTH'); m.factor = .5; m.iterations = relax
    dg = bpy.context.evaluated_depsgraph_get(); k = sum(len(q.vertices) - 2 for q in o.evaluated_get(dg).data.polygons)
    if k > tris: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / k; bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    me = o.evaluated_get(dg).data; v = np.array([(q.co.x, q.co.z, -q.co.y) for q in me.vertices]); f = [tuple(q.vertices) for q in me.polygons]
    d = o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d); return Part(v, f)

def shade(p, reach=.6, power=.55, ground=None, rays=20):
    """Bake soft contact shadows into the colors"""
    tri = [(f[0], f[i], f[i + 1]) for f in p.f for i in range(1, len(f) - 1)]; vv = [Vector(v) for v in p.v]
    if ground is not None: k = len(vv); vv += [Vector((x, ground, z)) for x, z in ((-900, -900), (900, -900), (900, 900), (-900, 900))]; tri += [(k, k + 2, k + 1), (k, k + 3, k + 2)]
    tree = BVHTree.FromPolygons(vv, tri); nn = normals(p); rnd = random.Random(4); dirs = []
    while len(dirs) < rays:
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); dirs.append(d)
    for i, v in enumerate(p.v):
        n = Vector(nn[i]); hit = tot = 0
        if n.length < .5: continue
        o = Vector(v) + n * reach * .02
        for d in dirs:
            d = (d + n * 1.05); w = 1
            if d.length < .05: continue
            tot += w; h = tree.ray_cast(o, d.normalized(), reach)
            if h[0] is not None: hit += 1 - h[3] / reach * .7
        p.c[i] *= (1 - power * hit / max(1, tot)) * np.array([1, 1, 1])
    return p

def pick(p, faces):
    idx = sorted({i for f in faces for i in p.f[f]}); m = {a: b for b, a in enumerate(idx)}; q = Part(p.v[idx], [tuple(m[i] for i in p.f[f]) for f in faces]); q.flat = [p.flat[f] for f in faces]; q.c, q.t, q.g = p.c[idx], p.t[idx], p.g[idx]; return q
ALL = {}
def save(name, p, ao=.5, ground=None, power=.55, place=None):
    if ao: shade(p, ao, power, ground)
    o = to_obj(p, name); me = o.data
    for poly, fl in zip(me.polygons, p.flat): poly.use_smooth = not fl
    a = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([p.c, np.ones((len(p.v), 1))], 1).ravel())
    uv = me.uv_layers.new(name='Mask'); idx = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', idx); uv.data.foreach_set('uv', np.clip(np.stack([p.t[idx], 1 - p.g[idx]], 1), 0, 1).ravel())   # tint and glow
    me.color_attributes.active_color = a; me.materials.append(material()); ALL[name] = o; o['tris'] = sum(len(f) - 2 for f in p.f); return o
def material(tint=(.2, .89, .56)):
    m = bpy.data.materials.get('Painted')
    if m: return m
    m = bpy.data.materials.new('Painted'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .75
    c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Color'; u = t.nodes.new('ShaderNodeUVMap'); u.uv_map = 'Mask'; x = t.nodes.new('ShaderNodeSeparateXYZ'); k = t.nodes.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.blend_type = 'MULTIPLY'
    t.links.new(u.outputs[0], x.inputs[0]); t.links.new(x.outputs[0], k.inputs[0]); t.links.new(c.outputs[0], k.inputs[6]); k.inputs[7].default_value = (*tint, 1); t.links.new(k.outputs[2], b.inputs['Base Color']); return m
