# Blasters, food, wearables, the garden map and the guinea pig hall
import json, os
from kit import *
from characters import star
MAP = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'map.json')))
grain = lambda a, b, ax=1, f=9: (lambda p, n: mix(a, b, .5 + .9 * n3((p[0] * (1.3 if ax == 0 else f), p[1] * (1.3 if ax == 1 else f), p[2] * (1.3 if ax == 2 else f)), 1)))
strawy = lambda p, n: mix('#d9a93f', '#ffe695', .5 + 1.1 * n3((p[0] * 3, p[1] * 16, p[2] * 3), 1.6) + .3 * n3(p, 14))
def flat(*xs): return [y for x in xs for y in (flat(*x) if isinstance(x, (list, tuple)) else [x])]
def rod(a, b, r0, r1=None, **k): return tube([a, b], [r0, r1 or r0], 2, k.pop('seg', 12), **k)

def guns():
    grip = lambda: [tube([(0, .06, .02), (0, -.04, 0), (0, -.13, -.05)], [.05, .042, .055], 8, 9, squash=1.2).paint(grain('#7a4a2c', '#b87a4a', 1, 14)), torus(.055, .013, (0, -.03, .08), 1, (0, math.pi / 2, 0), 16, 6, color='#ffd98a')]
    b = blend([ball((0, .14, .05), (.1, .1, .13)), ball((0, .14, .28), (.115, .12, .2)), ball((0, .14, .5), (.075, .08, .14))], .016, 5, 1100).paint(lambda p, n: mix('#5fa838', '#b9ec6a', n[1] * .5 + .5))
    save('gun0', join(flat(grip(), b, [ball((0, .235, .1 + i * .13), .066, seg=12).paint(lambda p, n: mix('#b8c93a', '#f3ff9c', n[1])) for i in range(3)], rod((0, .14, .56), (0, .14, .74), .042, .05, color='#ffd98a'), torus(.05, .016, (0, .14, .74), 1, (0, 0, 0), 16, 6, color='#ffb84d'), leaf(.2, .09, .5, (0, .2, -.06), 1, (-1.3, 0, 0), color='#3f8a35'))), .2)
    b = lathe([(0, -.05), (.12, -.04), (.17, .06), (.165, .3), (.14, .42), (.15, .5), (.21, .6), (.235, .66), (.2, .68), (.14, .62), (.12, .4), (0, .38)], 24, (0, .16, .02), 1, (math.pi / 2, 0, 0)).paint(lambda p, n: '#3a0f22' if math.hypot(p[0], p[1] - .16) < .16 and p[2] > .42 else mix('#d8365a', '#ff8496', n[1] * .5 + .5) if p[2] < .5 else '#ffd98a')
    save('gun1', join(flat(grip(), b, [torus(.168, .018, (0, .16, z), 1, (0, 0, 0), 24, 6, color='#ffd98a') for z in (.1, .3)], [ball((math.cos(a) * .15, .16 + math.sin(a) * .15, .2), .018, seg=6, color='#ffe9a8') for a in np.linspace(.3, 6.5, 7)], [leaf(.2, .12, .5, (0, .3, -.02), 1, (-.6, a, 0), color='#4fae4a') for a in (-.7, .7, 3.1)])), .2)
    b = lathe([(0, -.1), (.1, -.09), (.15, 0), (.13, .08), (.075, .14), (.075, .3), (.12, .44), (.24, .6), (.34, .7), (.355, .73), (.33, .73), (.21, .6), (.09, .44), (0, .4)], 26, (0, .15, .0), 1, (math.pi / 2, 0, 0)).paint(lambda p, n: mix('#59a9ea', '#9cd6ff', n[1] * .5 + .5) if p[2] < .11 else ('#5b87b8' if p[2] < .66 and n[2] > .3 else mix('#e9d3a4', '#fff8e4', n[1] * .5 + .5)))
    save('gun2', join(flat(grip(), b, [torus(.34, .022, (0, .15, .73), 1, (0, 0, 0), 30, 7, color='#ffb84d'), torus(.082, .02, (0, .15, .14), 1, (0, 0, 0), 18, 6, color='#ffb84d')], [ball((x, y, z), r, seg=12, color='#ffffff') for x, y, z, r in ((0, .3, 0, .07), (.07, .28, -.02, .05), (-.07, .28, .0, .055))])), .2)
    save('gun3', join(flat(grip(), tube([(0, .13, 0), (0, .13, .3), (0, .13, .43)], [.06, .05, .035], 10, 12).paint(lambda p, n: mix('#3b9be0', '#9fdcff', n[1] * .5 + .5)), torus(.14, .026, (0, .13, .56), 1, (0, 0, 0), 26, 8, color='#ffd98a'), torus(.105, .008, (0, .13, .56), 1, (0, 0, 0), 22, 5, color='#e6f7ff', glow=.5), lathe([(0, 0), (.09, 0), (.12, .06), (.115, .16), (.05, .22), (.05, .26), (0, .26)], 18, (0, .17, .08), color='#a8e4ff', glow=.25), cyl(.055, .055, .05, (0, .45, .08), round=.012, color='#ff7eb0'), [ball((x, y, z), r, seg=9, color='#f2fcff', glow=.6) for x, y, z, r in ((.07, .28, .17, .025), (-.06, .25, .17, .018), (.02, .33, .19, .02))])), .2)
    head = blend([ball((0, .33, .1), (.16, .14, .2)), ball((0, .33, .27), (.1, .085, .1))], .016, 4, 900).paint(lambda p, n: mix('#fff4e2', '#d07a34', smooth(.02, .08, n3(p, 6, 3))))
    save('gun4', join(flat(grip(), rod((0, .15, -.02), (0, .15, .56), .15, .16).paint(grain('#8a5632', '#c98d58', 2, 12)), [torus(r, .022, (0, .15, z), 1, (0, 0, 0), 24, 6, color='#ffb84d') for z, r in ((.03, .155), (.3, .16))], lathe([(0, .0), (.17, 0), (.21, .04), (.21, .13), (.16, .13), (.14, .03), (0, .03)], 24, (0, .15, .54), 1, (math.pi / 2, 0, 0), color='#c9d4e2'), [tube([(math.cos(a) * .12, .15 + math.sin(a) * .12, .6), (math.cos(a) * .17, .15 + math.sin(a) * .17, .74)], [.012, .005], 2, 4, color='#ffdf7a') for a in np.linspace(0, 6, 9)], head, [ball((s * .085, .37, .29), .024, seg=9, color='#1c1016') for s in (-1, 1)], [ball((s * .13, .43, .12), (.06, .05, .02), (.2, 0, -s * .6), seg=10, color='#5a3a2e') for s in (-1, 1)], ball((0, .35, .365), (.022, .016, .014), seg=8, color='#ff8f98'))), .2)
    save('seed', ball((0, 0, 0), (.09, .09, .13), seg=10, color='#e8ff8a', glow=.4), 0); save('berry', join(ball((0, 0, 0), .24, seg=16, color='#ff4f6c', glow=.2), leaf(.18, .14, .5, (0, .2, 0), 1, (1, 0, 0), color='#5dbb55'), leaf(.18, .14, .5, (0, .2, 0), 1, (1, 2.1, 0), color='#5dbb55'), leaf(.18, .14, .5, (0, .2, 0), 1, (1, 4.2, 0), color='#5dbb55')), 0)
    save('hayball', join([rock((0, 0, 0), .22, sub=2, rough=.12).paint(strawy)] + strands(26, .22, 5)), .1)
def strands(n, r, seed, L=.14):
    rnd = random.Random(seed); o = []
    for _ in range(n): d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); a = d * r * .9; t = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized(); o.append(tube([a, a + (d * .6 + t * .8) * L], [.012, .005], 2, 4, color=rnd.choice(['#ffe695', '#d9a93f', '#f6d06a'])))
    return o

def bale(x0, x1, y0, y1, z0, z1, seed=1, n=26):
    s = (x1 - x0, y1 - y0, z1 - z0); c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m = min(s); k = max(2, int(max(s) / .22)); k = min(k, 12)
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=k, use_grid_fill=True); q = from_bm(bm); q.v *= np.array(s)
    h = np.array(s) / 2; e = m * .1
    def rd(p): i = np.clip(p, -(h - e), h - e); d = p - i; l = np.linalg.norm(d); p = i + d / l * min(l, e) if l > e else p; return p * (1 + .03 * n3(p, 3.1 / m, seed) * np.array((1, 0 if abs(p[1]) > h[1] - e else 1, 1)))
    q.warp(rd); q.paint(strawy); o = [q]; ax = 0 if s[0] >= s[2] else 2; r = m * .022
    for t in (-.27, .27):
        w = h[2 - ax] * 1.005; H = h[1] * 1.005; pts = [(-w, -H), (-w, H), (w, H), (w, -H)]; 
        for i in range(3):
            a, b = pts[i], pts[i + 1]; f = (lambda u: (t * s[0], u[1], u[0])) if ax == 0 else (lambda u: (u[0], u[1], t * s[2])); o.append(rod(f(a), f(b), r, seg=6, color='#a8452e'))
    rnd = random.Random(seed)
    for _ in range(n):
        a = rnd.randrange(3); sg = rnd.choice((-1, 1)); p = [rnd.uniform(-.46, .46) * s[i] for i in range(3)]; p[a] = sg * h[a] * .98
        if a == 1 and sg > 0: continue
        d = [rnd.uniform(-.1, .1) * m for _ in range(3)]; d[a] = sg * m * .07; o.append(tube([p, np.array(p) + d], [m * .012, m * .004], 2, 4, color=rnd.choice(['#ffe695', '#d9a93f'])))
    return join(o).at(c)
def carrot_part(p=(0, 0, 0), s=1, r=(0, 0, 0), seed=0):
    c = lathe([(0, -.3), (.018, -.285), (.05, -.16), (.09, .0), (.125, .14), (.13, .2), (.1, .25), (.03, .265), (0, .26)], 18); c.v *= (1 + np.array([.05 * n3(v, 14, seed) for v in c.v]))[:, None]; c.paint(lambda q, n: mix('#ffa040', '#e8651a', smooth(.93, .99, .5 + .5 * math.sin(q[1] * 60 + math.atan2(q[0], q[2]) * 1.0))))
    return join([c] + [tube([(math.sin(a) * .02, .24, math.cos(a) * .02), (math.sin(a) * .05, .38, math.cos(a) * .05), (math.sin(a) * .13, .5, math.cos(a) * .13)], [.014, .008], 5, 5, color='#4fa648') for a in (0, 1.25, 2.5, 3.8, 5)] + [leaf(.13, .055, .4, (math.sin(a) * (.03 + k * .03), .3 + k * .05, math.cos(a) * (.03 + k * .03)), 1, (.9, a + j, 0), n=4, thick=.01, color='#7ccf5a' if k else '#5dbb55') for a in (0, 1.25, 2.5, 3.8, 5) for k, j in ((0, .9), (1, -.9), (2, 0))]).at(p, s, r)

def items():
    save('carrot', carrot_part(), .15); save('hay', bale(-.43, .43, -.28, .28, -.3, .3, 3, 30), .1)
    w = lambda *a, **k: box(*a, **k).paint(grain('#a8683c', '#d99a5b', 0, 11))
    ropes = [tube([(math.sin(a) * r * 1.12, y + .02 * math.sin(a * 3 + y * 9), math.cos(a) * r) for a in np.linspace(0, 2 * math.pi, 26)], .032, 50, 7).paint(lambda p, n: mix('#3f8a35', '#8ddb63', .5 + .5 * math.sin((math.atan2(p[0], p[2]) * 14) + n[1] * 3))) for y, r in ((-.24, .47), (-.08, .49), (.08, .47))]
    save('chair', join(flat([w((x, -.42, -.02), (.29, .09, .85), bevel=.03) for x in (-.3, 0, .3)], [w((x, .06, -.5), (.24, .92, .08), bevel=.03) for x in (-.29, 0, .29)], box((0, .54, -.5), (1.02, .16, .14), bevel=.05).paint(grain('#7a4a2c', '#a8683c', 0, 12)), [rod((x, -.4, z), (x * 1.08, -.66, z * 1.1), .055, .04, seg=10).paint(grain('#7a4a2c', '#a8683c', 1, 12)) for x in (-.38, .38) for z in (-.4, .34)], ropes, [torus(.085, .024, (s * .1, -.02, .53), (1.35, .8, 1), (.2, 0, s * .5), 16, 6, color='#6dc054') for s in (-1, 1)], ball((0, -.03, .54), (.045, .04, .035), seg=9, color='#4fa648'), [leaf(.2, .09, .4, (s * .3, .1, .42), 1, (.3, s * .6, -s * .9), color='#8ddb63') for s in (-1, 1)])), .3)
    q = lambda p, n: mix('#8b5a2f', '#d69a58', smooth(.04, .14, min(abs(math.sin(math.atan2(p[0], p[2]) * 5 + p[1] * 14)), abs(math.sin(math.atan2(p[0], p[2]) * 5 - p[1] * 14)))))
    vest = lathe([(.33, .16), (.4, .12), (.445, 0), (.45, -.14), (.42, -.27), (.36, -.33), (.33, -.32), (.38, -.2), (.4, -.05), (.35, .09), (.33, .16)], 52, (0, -.04, .0), (.98, 1, 1)).paint(q)
    dome = lathe([(.0, .22), (.1, .205), (.17, .14), (.205, .04), (.21, -.01), (.185, -.01), (.0, .1)], 30, (0, .575, 0), (.86, 1, 1.25)).paint(lambda p, n: mix('#8b5a2f', '#d69a58', smooth(.05, .2, abs(math.sin(math.atan2(p[0], p[2]) * 4)))))
    save('armor', join(flat(vest, dome, torus(.425, .035, (0, -.3, 0), (.98, 1, 1), (math.pi / 2, 0, 0), 36, 8, color='#ffd15c'), torus(.2, .022, (0, .575, 0), (.87, 1.25, 1), (math.pi / 2, 0, 0), 30, 7, color='#ffd15c'), box((0, -.3, .45), (.14, .11, .05), bevel=.02, color='#ffefb0'), [ball((s * .38, .05, 0), (.17, .11, .17), seg=18).paint(lambda p, n: mix('#b87a40', '#e2ab68', n[1])) for s in (-1, 1)], [torus(.16, .016, (s * .385, .0, 0), 1, (math.pi / 2, 0, 0), 22, 6, color='#ffd15c') for s in (-1, 1)], [ball((s * .16, .78, -.02), (.1, .09, .035), (0, s * .3, -s * .5), seg=14, color='#ffb3b8') for s in (-1, 1)], ball((0, -.09, .445), (.055, .045, .03), seg=12, color='#ff8f98'), [ball((x, -.02 + abs(x) * -.35, .44), .024, seg=8, color='#ff8f98') for x in (-.065, 0, .065)])), .25)

def cap_part(r, bouncy, seed=0):
    k = min(2, r * .6); hi, lo = ('#ff8a6e', '#d83a30') if bouncy else ('#4fc0c4', '#1f7f92'); n = 44 if r > 3 else 30
    prof = [(0, 0)] + [(r * u, 0) for u in (.18, .36, .54, .7, .82, .9)] + [(r * .955, -.02 * k), (r * .985, -.08 * k), (r, -.2 * k), (r * .992, -.33 * k), (r * .96, -.45 * k), (r * .91, -.5 * k), (r * .86, -.46 * k)]
    c = lathe(prof, n); c.paint(lambda p, q: (mix(lo, hi, smooth(-.5 * k, 0, p[1])) * (1 + .22 * n3(p, 2.2 / r * 3, seed)) * (1 - .12 * smooth(.3, .9, math.hypot(p[0], p[2]) / r)), 0, .12 if bouncy else 0)); o = [c]; rnd = random.Random(seed + 11)
    under = lathe([(r * .87, -.47 * k), (r * .6, -.42 * k), (r * .25, -.5 * k), (0, -.55 * k)], n, color='#e8bca0'); o.append(under)
    for i in range(int(18 + r * 5)): a = i / int(18 + r * 5) * 2 * math.pi; d = np.array((math.sin(a), 0, math.cos(a))); o.append(Part([d * r * .87 + (0, -.46 * k, 0), d * r * .28 + (0, -.5 * k, 0), d * r * .3 + (0, -.62 * k, 0), d * r * .8 + (0, -.56 * k, 0)], [(0, 1, 2, 3), (3, 2, 1, 0)], color='#c98f78', flat=True))
    for i in range(9): a = i * 2.4 + seed; d = r * (.2 + (i % 4) * .2); q = r * rnd.uniform(.06, .13); o.append(lathe([(0, .018), (q * .8, .016), (q, .0)], 14, (math.cos(a) * d, .004, math.sin(a) * d), (1, 1, rnd.uniform(.75, 1.1)), color='#fff3d8'))
    for i in range(int(4 + r)): a = rnd.uniform(0, 6.28); q = r * rnd.uniform(.05, .09); o.append(ball((math.sin(a) * r * .985, -.2 * k, math.cos(a) * r * .985), (q, q * .8, .03 + q * .2), (0, a, 0), seg=9, color='#fff3d8'))
    return join(o)
def stem_part(r, h, seed):
    n = 18; ys = np.linspace(0, h - .15, max(5, int(h * 1.6))); s = lathe([(r * (.97 + .03 * math.cos(y / h * 6)) if y > .3 else r * (1.12 - .4 * y), y) for y in ys], n); s.v[:, [0, 2]] *= (1 + .05 * np.array([math.sin(7 * math.atan2(v[0], v[2]) + n3(v, .7, seed) * 2) for v in s.v]))[:, None]
    s.paint(lambda p, q: mix('#d9b795', '#fff0da', .5 + .5 * math.sin(7 * math.atan2(p[0], p[2]) + n3(p, .7, seed) * 2) + .4 * n3(p, 2)) * (.75 + .25 * smooth(0, 1.2, p[1])))
    o = [s]
    if h > 3: y = h * .72; o.append(lathe([(r * .9, y + .3), (r * 1.15, y + .1), (r * 1.5, y - .12), (r * 1.42, y - .14), (r * .9, y + .12)], n, color='#f7dcc0').warp(lambda p: p + np.array((0, .07 * math.sin(6 * math.atan2(p[0], p[2])), 0))))
    return join(o)
def crystal_part(r, h, c, seed):
    hi, lo = [('#c8fbff', '#3aa6d8'), ('#ffd6f2', '#d85fae'), ('#e4d3ff', '#7d55d0')][c]; o = []
    def shard(r, h, p, rot, tip): return lathe([(0, 0), (r, 0), (r * .96, h - tip), (r * .5, h), (0, h)], 6, color=hi, flat=True).paint(lambda q, n: (mix(lo, hi, q[1] / h * .9 + .15 * n[0]), 0, .3)).at(p, 1, rot)
    o.append(shard(r, h, (0, 0, 0), (0, seed, 0), .22)); rnd = random.Random(seed)
    for i in range(5): a = i * 1.26 + rnd.uniform(-.3, .3); o.append(shard(r * rnd.uniform(.2, .33), h * rnd.uniform(.14, .28), (math.sin(a) * r * .9, -.05, math.cos(a) * r * .9), (math.cos(a) * .45, 0, -math.sin(a) * .45), .15))
    return join(o)
def explode(q):    # flat faces need their own corners so facet colors stay crisp
    v, f, c, t, g = [], [], [], [], []
    for x in q.f: k = len(v); f.append(tuple(range(k, k + len(x)))); m = np.mean([q.c[i] for i in x], 0); v += [q.v[i] for i in x]; c += [m] * len(x); t += [q.t[i] for i in x]; g += [q.g[i] for i in x]
    p = Part(v, f, flat=True); p.c, p.t, p.g = np.array(c), np.array(t), np.array(g); return p

def garden():
    o = []; rnd = random.Random(21); A = MAP['ARENA']
    for i, c in enumerate(MAP['cyls']):
        P = (c['x'], 0, c['z']); h = c['y1']
        if c['kind'] == 'stem': o.append(stem_part(c['r'], h, i).at(P))
        elif c['kind'] == 'crystal': o.append(crystal_part(c['r'], h, i % 3, i).at(P))
        else:
            q = lathe([(c['r'] * (1 + .05 * math.sin(y * 3)), y) for y in np.linspace(0, h - .12, 12)] + [(c['r'] * .93, h), (0, h)], 16, flat=True); q.v[:, [0, 2]] *= (1 + .07 * np.array([n3(v, 1.1, i) * (v[1] < h - .05) for v in q.v]))[:, None]; q.paint(lambda p, n: mix('#5d4a70', '#a78bb4', .45 + .3 * n[1] + .5 * n3((p[0], p[1] * 3.2, p[2]), .8, i))); o.append(explode(q).at(P))
            for k in range(6): a = k * 1.05; o.append(explode(rock((c['x'] + math.sin(a) * c['r'] * 1.02, .15, c['z'] + math.cos(a) * c['r'] * 1.02), rnd.uniform(.25, .5), seed=k + i, sub=1).paint(lambda p, n: mix('#5d4a70', '#a78bb4', n[1] * .5 + .4))))
    for i, c in enumerate(MAP['caps']):
        if not c['bouncy']: o.append(cap_part(c['r'], False, i).at((c['x'], c['y'], c['z'])))
    for i, b in enumerate(MAP['boxes']):
        x0, x1, y0, y1, z0, z1 = (b[k] for k in ('x0', 'x1', 'y0', 'y1', 'z0', 'z1')); s = (x1 - x0, y1 - y0, z1 - z0); c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        if b['kind'] == 'plank':
            n = int(s[0] / .62)
            for k in range(n): x = x0 + (k + .5) * s[0] / n; o.append(box((x, y1 - .07, c[2] + rnd.uniform(-.03, .03)), (s[0] / n - .05, .14, s[2]), (0, rnd.uniform(-.02, .02), 0), bevel=.03, seg=1).paint((lambda t: lambda p, n: mix('#a56a3c', '#e3a868', t + .7 * n3((p[0] * 9 + k, p[1] * 3, p[2]), 1)))(rnd.uniform(.25, .7))))
            for z in (-.6, .6): o.append(rod((x0, y1 - .25, c[2] + z), (x1, y1 - .25, c[2] + z), .11, seg=8).paint(grain('#6b4328', '#94603f', 0, 6)))
        elif b['kind'] == 'log' and s[1] < 1:                       # tunnel roof: a row of half-buried logs
            n = 9
            for k in range(n): x = x0 + (k + .5) * s[0] / n; o.append(rod((x, y0 + .3, z0 - .1), (x, y0 + .3, z1 + .1), s[0] / n * .56, seg=10).paint(lambda p, n: '#e0b07a' if abs(n[2]) > .8 else mix('#5f3d28', '#a06c46', .5 + .9 * n3((p[0] * 5, p[1] * 5, p[2] * .5), 1))))
            o.append(box((c[0], y1 - .06, c[2]), (s[0] - .3, .12, s[2]), bevel=.05).paint(lambda p, n: mix('#3f8a55', '#78c67e', .5 + n3(p, 1.4))))
        elif b['kind'] == 'log':
            for k in range(4): y = y0 + (k + .5) * s[1] / 4; o.append(rod((c[0], y, z0 - rnd.uniform(0, .12)), (c[0], y, z1 + rnd.uniform(0, .12)), s[1] / 8 * 1.04, seg=11).paint(lambda p, n: '#e0b07a' if abs(n[2]) > .8 else mix('#5f3d28', '#a06c46', .5 + .9 * n3((p[0] * 5, p[1] * 5, p[2] * .5), 1))))
        elif b['kind'] == 'block':                                    # carved stone courses
            rows = max(1, round(s[1] / .85)); H = s[1] / rows; ax = 0 if s[0] >= s[2] else 2; o.append(box(c, (s[0] - .12, s[1] - .06, s[2] - .12), bevel=0, color='#3f4a86'))
            nx, nz = max(1, round(s[0] / 1.5)), max(1, round(s[2] / 1.5))
            for r in range(rows):
                for X in range(nx):
                    for Z in range(nz):
                        if 0 < X < nx - 1 and 0 < Z < nz - 1 and r < rows - 1: continue
                        t = rnd.uniform(0, 1); w = (s[0] / nx - .04, H - .04, s[2] / nz - .04); q = (x0 + (X + .5) * s[0] / nx, y0 + (r + .5) * H + (.02 if r == rows - 1 else 0), z0 + (Z + .5) * s[2] / nz); o.append(box(q, w, bevel=.08, seg=1).paint((lambda t: lambda p, n: mix('#5663ae', '#94a3ea', t * .5 + .3 * n[1] + .3 * n3(p, 1.6)))(t)))
    # rocky rim
    for i in range(150):
        lvl = i % 2; a = i / 150 * 2 * math.pi; s = 2.6 + (i * 7 % 5) * .22; P = (math.cos(a) * (A + 2.2), MAP['RIM_TOP'] - 2 if lvl else 1.4, math.sin(a) * (A + 2.2)); q = rock((0, 0, 0), (s, s * 1.05, s), (i, i * 2, i * 3), 1, .2, i); q.v = np.array([v * 1. for v in q.v]); q = explode(q); t = rnd.uniform(-.12, .12); q.paint(lambda p, n: mix('#4e3b66', '#9b7bb4', .42 + .38 * n[1] + t)); o.append(q.at(P))
    # little things to look at, all too small to bump into
    def free(x, z, m=.6): return all(math.hypot(x - c['x'], z - c['z']) > c['r'] + m for c in MAP['cyls']) and all(not (b['x0'] - m < x < b['x1'] + m and b['z0'] - m < z < b['z1'] + m) for b in MAP['boxes'] if b['y0'] < 1) and not (abs(x - MAP['DOOR']['x']) < 3 and -2 < z - MAP['DOOR']['z'] < 8)
    def put(n, d0, d1, fn):
        k = 0
        while k < n:
            a, d = rnd.uniform(0, 6.283), math.sqrt(rnd.uniform(d0 * d0, d1 * d1)); x, z = math.cos(a) * d, math.sin(a) * d
            if free(x, z): o.extend(flat(fn(x, z))); k += 1
    put(46, 5, 45, lambda x, z: [leaf(rnd.uniform(.5, .95), .2, .75, (x, 0, z), 1, (.25, a + rnd.uniform(0, .4), 0), n=5, thick=.015).paint(lambda p, n: mix('#2f7f5a', '#8fe0a0', p[1] * 1.6)) for a in np.linspace(0, 6.28, 8)[:-1]])
    put(40, 5, 45, lambda x, z: [join(lathe([(.05, 0), (.04, .2), (.045, .26)], 8, color='#fbe6cc'), lathe([(0, .4), (.1, .37), (.17, .28), (.15, .24), (0, .26)], 12).paint((lambda c: lambda p, n: ('#fff3d8' if n3(p, 22) > .28 else c, 0, .25))(rnd.choice(['#ffb84d', '#ff7eb0', '#7cc7ff'])))).at((x + dx, 0, z + dz), s, (0, 0, dx * .6)) for dx, dz, s in ((0, 0, rnd.uniform(1, 1.7)), (.22, .12, .8), (-.16, .2, .6))])
    put(60, 4, 45, lambda x, z: (lambda c, h: [tube([(x, 0, z), (x + .04, h, z)], .014, 3, 5, color='#3f8a55'), [ball((x + .04 + math.sin(a) * .075, h, z + math.cos(a) * .075), (.055, .022, .055), seg=7, color=c) for a in np.linspace(0, 6.28, 6)[:-1]], ball((x + .04, h + .015, z), .038, seg=7, color='#ffd15c', glow=.3)])(rnd.choice(['#ffffff', '#ffc2e2', '#c9b5ff', '#ffe08a']), rnd.uniform(.25, .5)))
    put(46, 18, 24, lambda x, z: explode(rock((x, .05, z), (rnd.uniform(.1, .26), rnd.uniform(.08, .16), rnd.uniform(.1, .26)), sub=1, seed=int(x * 9)).paint(lambda p, n: mix('#a88f86', '#efd9c4', n[1] * .5 + .5))))
    g = shade(join(o), .5, .5, 0); parts = {}                       # eight slices, so the game can skip the ones behind you
    for i, f in enumerate(g.f): m = np.mean([g.v[k] for k in f], 0); parts.setdefault(int((math.atan2(m[2], m[0]) + math.pi) / (2 * math.pi) * 7.999), []).append(i)
    for k, faces in parts.items(): save(f'garden{k}', pick(g, faces), 0)
    save('bouncer', cap_part(1.9, True, 3), .3); save('tuft', join([leaf(rnd.uniform(.35, .62), .075, .45, (math.sin(a) * .05, 0, math.cos(a) * .05), 1, (rnd.uniform(.05, .3), a, 0), n=2, thick=.0).paint(lambda p, n: mix('#3c8f66', '#a4efb0', p[1] * 1.9)) for a in (0, 1.2, 2.3, 3.6, 4.9)]), 0)

def hall():
    H = MAP['HALL']; X = H['x']; o = []; hw = H['half']; sz = H['shop'][1]; wood = lambda ax=0: grain('#7a4a2c', '#b87a4a', ax, 7); pl = lambda ax=0: grain('#c4834a', '#f0b878', ax, 7)
    for i, b in enumerate(MAP['roomBoxes']):
        x0, x1, y0, y1, z0, z1 = b['x0'] - X, b['x1'] - X, b['y0'], b['y1'], b['z0'], b['z1']
        if b['kind'] == 'hay': o.append(bale(x0, x1, y0, y1, z0, z1, i + 2, 60))
        elif b['kind'] == 'shop':
            n = 12; w = (x1 - x0) / n; o += [box((x0 + (k + .5) * w, .62, z1 - .06), (w - .03, 1.24, .1), bevel=.025, seg=1).paint(pl(1)) for k in range(n)]; o += [box((0, .62, (z0 + z1) / 2 - .06), (x1 - x0 - .06, 1.24, z1 - z0 - .12), bevel=.03, color='#8a5632'), box((0, 1.32, (z0 + z1) / 2), (x1 - x0 + .15, .16, z1 - z0 + .15), bevel=.05).paint(wood()), box((0, .1, z1 + .0), (x1 - x0 + .05, .16, .1), bevel=.03).paint(wood())]
            o += [carrot_part((x, 1.52, z0 + .55), .8, (1.5, x, 0), int(x * 5)) for x in (-3.6, -3.3, -3.0)] + [ball((3.2 + dx, 1.52, z0 + .5 + dz), .14, seg=12, color=c) for dx, dz, c in ((0, 0, '#ff5f6d'), (.3, .1, '#ff5f6d'), (.14, .27, '#8ddb63'))] + [lathe([(0, 0), (.26, 0), (.4, .16), (.36, .17), (.24, .04), (0, .04)], 20, (3.3, 1.4, z0 + .55), color='#5fc9e8')]
        else: o += [box(((x0 + x1) / 2, .62, (z0 + z1) / 2), (x1 - x0, 1.24, z1 - z0), bevel=.08).paint(pl(1)), box(((x0 + x1) / 2, 1.27, (z0 + z1) / 2), (x1 - x0 + .1, .1, z1 - z0 + .12), bevel=.04).paint(wood(2)), box((-10 + .47, 1.95, -8), (.16, 1.28, 2.0), bevel=.06, color='#2a2140'), box((-10 + .4, 1.4, -8), (.2, .3, .3), bevel=.04, color='#2a2140'), [box((-10 + .3, 1.36, -8 + k * .18), (.14, .05, .13), bevel=.015, color='#e6dcf5') for k in range(-3, 4)], ball((-10 + .47, 2.68, -8.55), (.08, .13, .16), seg=12, color='#ff9fa6'), ball((-10 + .47, 2.68, -7.45), (.08, .13, .16), seg=12, color='#ff9fa6')]
    for i in range(5):
        z = -3 - i * 5; o.append(rod((-hw, H['high'] - .25, z), (hw, H['high'] - .25, z), .2, seg=9).paint(wood())); lx = 4 if i % 2 else -4
        o += [rod((lx, H['high'] - .3, z), (lx, H['high'] - .95, z), .03, seg=6, color='#4a3226'), lathe([(.06, .42), (.2, .38), (.42, .1), (.4, .08), (.05, .3)], 18, (lx, H['high'] - 1.36, z), color='#d9583a'), ball((lx, H['high'] - 1.3, z), .2, seg=14, color='#ffe08a', glow=1.2)]
    for k in range(9):                                              # striped awning with a scalloped edge
        x = -3.6 + k * .9; col = '#fff6e8' if k % 2 else '#ff8436'; pr = [(-1.0, 4.62), (-.4, 4.52), (.4, 4.3), (1.15, 3.98)]; v = []; f = []
        for zz, y in pr: v += [(x - .45, y, sz + .2 + zz), (x + .45, y, sz + .2 + zz)]
        k0 = len(v); v += [(x + .45 * math.cos(a), 3.98 - .3 * math.sin(a), sz + 1.36) for a in np.linspace(math.pi, 0, 9)]
        f = [(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1) for i in range(3)] + [tuple(range(k0, k0 + 9))]; q = Part(v, f + [t[::-1] for t in f], color=col, flat=True); o.append(q)
    o += [rod((s * 4.05, 0, sz + 1.1), (s * 4.05, 4.1, sz + 1.1), .1, seg=10).paint(wood(1)) for s in (-1, 1)] + [ball((s * 4.05, 4.15, sz + 1.1), .16, seg=12, color='#ffd15c') for s in (-1, 1)]
    # giant water bottle
    bx, bz = hw - 1.1, -9; o += [lathe([(0, 3.2), (.95, 3.25), (1, 3.4), (1, 4.6)], 26, (bx, 0, bz), color='#5fb8ff', glow=.18), lathe([(1, 4.6), (1, 6.5), (.92, 6.8), (.5, 7), (0, 7.02)], 26, (bx, 0, bz), color='#cdeeff', glow=.12), lathe([(0, 2.5), (.35, 2.5), (.5, 2.7), (1.05, 3.05), (1.06, 3.35), (.98, 3.36), (0, 3.3)], 26, (bx, 0, bz), color='#7cf2c4'), tube([(bx, 2.6, bz), (bx - .1, 1.9, bz), (bx - .5, 1.25, bz)], .11, 10, 10, color='#c9d4e2'), ball((bx - .53, 1.2, bz), .1, seg=10, color='#f4f9ff'), [torus(1.02, .05, (bx, y, bz), 1, (math.pi / 2, 0, 0), 26, 6, color='#c9d4e2') for y in (3.9, 6)], [ball((bx - .75, y, bz + z), r, seg=8, color='#ffffff', glow=.4) for y, z, r in ((3.7, .5, .06), (4.0, .3, .09), (4.3, .62, .05))]]
    # carrot patch, burrow and dinner bowls
    px, pz = 6.95, -17.8; o += [box((px, .05, pz), (5.8, .14, 3.6), bevel=.05, color='#5a3620')] + [tube([(px - 2.7, .12, pz + z), (px, .15, pz + z), (px + 2.7, .12, pz + z)], .24, 26, 8, squash=1).paint(lambda p, n: mix('#4e2e1a', '#83553a', .5 + n3(p, 5))) for z in (-.85, .8)] + [box((px, .16, pz + s * 1.85), (6.0, .3, .16), bevel=.05).paint(wood()) for s in (-1, 1)] + [box((px + s * 2.95, .16, pz), (.16, .3, 3.6), bevel=.05).paint(wood(2)) for s in (-1, 1)]
    o += [lathe([(0, 1.7), (.6, 1.6), (1.15, 1.2), (1.4, .6), (1.42, 0), (0, 0)], 34, (9.2, 0, -12.6), color='#ff9fc4').paint(lambda p, n: mix('#f27fb0', '#ffc4dc', p[1] / 1.7)), torus(.64, .11, (7.9, .5, -12.6), (1, 1, 1), (0, math.pi / 2, .12), 28, 8, color='#ff5f9c'), ball((7.93, .5, -12.6), (.1, .62, .62), seg=20, color='#4a1f3a'), star(.2, (8.02, 1.4, -12.6), '#ffd15c', .06).at((0, 0, 0))]
    for x, z, c in ((-3, -11, '#7cc7ff'), (3.4, -7.5, '#ffd15c')): o += [lathe([(0, 0), (.45, 0), (.62, .28), (.56, .3), (.42, .1), (0, .1)], 26, (x, 0, z), color=c), [rock((x + math.sin(k * 2.4) * .28 * (k % 3) / 2, .16 + (k % 2) * .05, z + math.cos(k * 2.4) * .28 * (k % 3) / 2), .09, sub=1, seed=k, color=['#8ddb63', '#c98d58', '#ff8a2b'][k % 3]) for k in range(12)]]
    save('hall', join(flat(o)), .7, 0, .5)
    D = MAP['DOOR']; h, w = D['high'], D['half']; a = []
    for s in (-1, 1): a += [box((s * (w + .175), h / 2 + .1, -.1), (.35, h + .2, .5), bevel=.07).paint(wood(1)), box((s * (w + .175), .16, -.1), (.46, .32, .62), bevel=.06, color='#8d7198'), ball((s * .95, h + .72, -.1), (.36, .32, .12), (0, 0, -s * .35), seg=18).paint(grain('#7a4a2c', '#b87a4a', 1, 7)), ball((s * .95, h + .71, .0), (.24, .21, .06), (0, 0, -s * .35), seg=16, color='#ff9fa6')]
    a += [box((0, h + .32, -.1), (w * 2 + .95, .36, .62), bevel=.09).paint(wood()), [box((-w + (k + .5) * w * 2 / 5, h / 2, -.28), (w * 2 / 5 - .02, h, .11), bevel=.02, seg=1).paint(pl(1)) for k in range(5)], [box((0, y, -.36), (w * 2, .2, .07), bevel=.02).paint(wood()) for y in (.6, 2.3)], carrot_part((0, h + .33, .23), .75, (0, 0, math.pi / 2 + .1))]
    for i in range(15): t = i / 14; a.append(leaf(.24, .15, .5, (w + .37 - .02 * i, .3 + t * 3.1, .16 + .02 * math.sin(i)), 1, (.6, i * 2.4, 0), n=4, color='#5dbb55').paint(lambda p, n: mix('#3a8a45', '#9be07a', n[1] * .5 + .5)))
    save('arch', join(flat(a)), .4, 0)
    save('door', join(flat([box(((k + .5) * w * 2 / 5, h / 2, 0), (w * 2 / 5 - .015, h - .03, .07), bevel=.02, seg=1).paint(pl(1)) for k in range(5)], [box((w, y, .03), (w * 2 - .1, .2, .07), bevel=.02).paint(wood()) for y in (.6, 2.3)], [torus(.13, .03, (w * 1.74, 1.4, .1), 1, (0, 0, 0), 20, 7, color='#ffd15c'), ball((w * 1.74, 1.55, .08), .06, seg=10, color='#ffd15c')], [ball((x, y, .075), .03, seg=6, color='#3a2a3a') for y in (.6, 2.3) for x in (.2, .7, 1.2, 1.8, 2.3)], [ball((w + math.sin(t) * .17, 1.95 + math.cos(t) * .17, .04), (.055, .065, .02), seg=9, color='#6b4128') for t in (-.75, 0, .75)], ball((w, 1.88, .04), (.12, .1, .02), seg=12, color='#6b4128'))), .2)
    save('eyepost', join(lathe([(0, 0), (.2, 0), (.2, .06), (.12, .12), (.075, .4), (.07, 1.15), (.12, 1.24), (0, 1.26)], 18, color='#9fb0c6'), torus(.09, .025, (0, .5, 0), 1, (math.pi / 2, 0, 0), 16, 6, color='#ffd15c')), .2, 0)
    save('eyeball', join(ball((0, 0, 0), .31, seg=26).paint(lambda p, n: mix('#ffffff', '#ff9aa5', smooth(.8, .3, p[2] / .31 + .2) * max(0, n3(p, 11)) * 2)), torus(.315, .055, (0, 0, .02), 1, (0, 0, 0), 30, 8, color='#8fa2ba'), ball((0, 0, -.12), (.33, .33, .26), seg=22, color='#6f829c'), [ball((math.cos(t) * .345, math.sin(t) * .345, .05), .025, seg=6, color='#ffd15c') for t in np.linspace(0, 6.28, 9)[:-1]]), .1)
    save('iris', ball((0, 0, 0), (.17, .17, .075), seg=26).paint(lambda p, n: (mix('#ffffff', '#8f9ab0', smooth(.06, .17, math.hypot(p[0], p[1])) * (.6 + .4 * math.sin(math.atan2(p[1], p[0]) * 18))), 1.)), 0); save('pupil', join(ball((0, 0, 0), (.05, .1, .04), seg=14, color='#160d26'), ball((-.05, .06, .02), .024, seg=8, color='#ffffff', glow=.8)), 0)
