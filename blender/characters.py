# The gecko, the guinea pigs, Grumblewheek, the veggie creatures and the plushie
from kit import *

def spots(p, count, r0, r1, seed, ok=lambda v: True):
    rnd = random.Random(seed); out = []
    for _ in range(4000):
        v = p.v[rnd.randrange(len(p.v))]; r = rnd.uniform(r0, r1)
        if ok(v) and all(np.linalg.norm(v - q) > (r + k) * 1.15 for q, k in out): out.append((v, r))
        if len(out) >= count: break
    return out
def spotted(p, base, ring, S):
    k = 1.0
    for q, r in S:
        d = np.linalg.norm(p - q) / r
        if d < 1.25: return mix(ring, base, smooth(.72, 1.2, d))
    return lin(base)

def gecko():
    build_gecko(''); DETAIL[0] = .6; build_gecko('_lite'); DETAIL[0] = 1.
def build_gecko(tag):
    lite = bool(tag)
    s2 = (-1, 1)
    body = [ball((0, -.14, 0), (.36, .42, .34)), ball((0, .14, .03), (.27, .22, .25)), ball((0, .36, .13), (.49, .28, .43)), ball((0, .3, .32), (.36, .2, .27)), ball((0, -.3, -.12), (.31, .24, .3)), ball((0, -.3, -.3), (.19, .17, .2))]
    for s in s2: body += [ball((s * .3, .56, .2), (.175, .17, .17)), ball((s * .25, -.36, .03), (.19, .2, .23)), ball((s * .29, -.52, .12), (.13, .065, .18)), ball((s * .3, .02, .02), (.13, .13, .13)), ball((s * .3, .3, .25), (.2, .14, .2))]
    b = blend(body, .026, 7, 1900 if lite else 5200); S = spots(b, 40, .045, .095, 3, lambda v: v[2] < .3 or v[1] > .42)
    def col(p, n):
        belly = smooth(.10, .24, p[2] - abs(p[0]) * .45 + (.02 - p[1]) * .1) * smooth(.24, .1, p[1]) * smooth(-.56, -.42, p[1])
        chin = smooth(.3, .2, p[1]) * smooth(.16, .32, p[2]); e = max(belly, chin); c = spotted(p, '#f3f6f3', '#5f7f8a', S) if e < .6 else lin('#f3f6f3'); c = c * (.93 + .1 * n3(p, 26)) * (1 + .12 * smooth(-.4, .6, p[1]))
        return (c * (1 - e) + lin('#fff0cf') * e, 1 - e)
    b.paint(col); out = [b]
    for s in s2:
        def eye(p, n, s=s):
            d = Vector(p) - Vector((s * .315, .59, .24)); f = Vector((s * .5, .1, .86)).normalized(); r = Vector((f.z, 0, -f.x)); a, h = d.dot(r) / .15, d.y / .15
            if d.dot(f) < 0: return '#ff9d24'
            k = (a / .2) ** 2 + (h / .82) ** 2; hi = (a * s + .3) ** 2 + (h - .42) ** 2
            return '#ffffff' if hi < .035 else '#160d26' if k < 1 else mix('#ffd34d', '#f08a1c', math.hypot(a, h) + n3(p, 40) * .2)
        out += [ball((s * .315, .59, .24), .152, seg=26).paint(eye)]
        # a smooth half-closed lid, tipped forward over the eye
        lid = lathe([(.176 * math.sin(t), .176 * math.cos(t)) for t in np.linspace(0, 1.32, 5 if lite else 9)] + [(.158 * math.sin(1.32), .158 * math.cos(1.32))], 12 if lite else 22).paint(lambda p, n: (mix('#b9c4cb', '#ffffff', p[1] * 9 - .2), 1.)); out.append(lid.at((s * .312, .59, .23), 1, (.1, 0, -s * .2)))
        out.append(ball((s * .075, .43, .562), (.02, .016, .012), seg=8, color='#33244f'))
        for k in (-1, 0, 1): out += [tube([(s * .29 + k * .05, -.54, .2), (s * .3 + k * .1, -.545, .3 - abs(k) * .03)], [.045, .038], 4, 7, color='#eef3ee', tint=1), ball((s * .3 + k * .115, -.55, .335 - abs(k) * .05), (.07, .042, .07), seg=11).paint(lambda p, n: mix('#ff9d8a', '#ffc9b8', (p[1] + .59) * 14))]
        out.append(ball((s * .33, .32, .43), (.06, .035, .03), (0, s * .7, 0), seg=10, color='#ff9fae'))
    # wide smile laid on the face
    tree = BVHTree.FromPolygons([Vector(v) for v in b.v], b.f); line = []
    for i in range(-8, 9):
        t = i / 8; a = t * .92; o = Vector((0, .33, .1)); d = Vector((math.sin(a), -.16 + .2 * t * t, math.cos(a))).normalized(); h = tree.ray_cast(o + d * 2, -d); line.append(h[0] + d * .003)
    out.append(tube(line, lambda u: .006 + .011 * math.sin(math.pi * u) ** .5, 12 if lite else 26, 4 if lite else 6, color='#2a1a40'))
    # floppy crest down the back, set on the surface
    for i in range(9):
        a = .25 + i * .30; y0 = .42 - i * .075; d = Vector((0, math.cos(a), -math.sin(a))).normalized(); o = Vector((0, max(-.2, y0), .02)); h = tree.ray_cast(o + d * 2, -d)
        if h[0] is None: continue
        z = (.1 + .1 * math.sin((i + 1.2) / 10 * math.pi)); f = lathe([(0, -.05), (.07, -.02), (.055, z * .55), (.02, z * .95), (0, z)], 8, color='#ff6f91').paint(lambda p, n, z=z: mix('#e0466f', '#ffb0c0', p[1] / z)); f.at((0, 0, 0), (.38, 1, 1)); f.at(h[0], 1, (math.atan2(d.z, d.y) - .35, 0, 0)); out.append(f)
    save('gecko_body' + tag, join(out), .35)
    # striped tail with a curl
    P = [(0, -.31, -.28), (0, -.42, -.58), (0, -.26, -.96), (0, .12, -1.04), (0, .32, -.82), (0, .2, -.62), (0, .05, -.7)]; cc = catmull(P, 90); t = tube(P, lambda u: .185 * (1 - u) ** .8 + .055, 28 if lite else 52, 8 if lite else 12)
    def band(p, n): u = min(range(91), key=lambda i: np.linalg.norm(cc[i] - p)) / 90; w = smooth(.35, .65, .5 + .5 * math.sin(u * 46 + n[1] * .6)); return (mix('#f6f8f6', '#66688a', w), 1.)
    save('gecko_tail' + tag, t.paint(band), .3); save('gecko_tip' + tag, ball((0, .04, -.7), (.095, .1, .1), seg=16, tint=1), 0)
    for s in s2:
        a = tube([(0, 0, 0), (s * .1, .06, .33), (s * .11, .04, .68), (0, 0, 1)], lambda u: .125 - .04 * u + .018 * math.sin(u * math.pi), 20 if lite else 34, 7 if lite else 11)
        save('gecko_arm' + ('L' if s < 0 else 'R') + tag, a.paint(lambda p, n: (mix('#f6f8f6', '#66688a', smooth(.35, .65, .5 + .5 * math.sin(p[2] * 25))), 1.)), 0)
    palm = blend([ball((0, 0, 0), (.13, .095, .13)), ball((0, 0, .06), (.12, .07, .1))] + [tube([(0, 0, 0), (math.sin(k) * .16, -.01, math.cos(k) * .16)], [.06, .045], 4, 8) for k in (-1.1, -.37, .37, 1.1)], .018, 4, 220 if lite else 900); palm.paint(lambda p, n: (mix('#dfe6e2', '#ffffff', p[1] * 6 + .5), 1.))
    save('gecko_hand' + tag, join(palm, [ball((math.sin(k) * .2, -.012, math.cos(k) * .2), (.074, .05, .074), seg=12).paint(lambda p, n: mix('#ff9d8a', '#ffc9b8', p[1] * 9 + .5)) for k in (-1.1, -.37, .37, 1.1)]), .15)

COATS = [['#fff4e2', '#d07a34', '#46302a'], ['#f3ca92', '#fff6e8', '#b06a34'], ['#6a4a3e', '#fff6e8', '#e39a52'], ['#e2dde6', '#756e7c', '#fff6e8'], ['#a48cc4', '#6d568f', '#efe4fa']]
def pig(v, big=False, light=False):
    DETAIL[0] = .62 if light else 1.
    A, C, D = COATS[v]; body = [ball((0, .43, -.16), (.4, .37, .5)), ball((0, .42, -.42), (.35, .33, .27)), ball((0, .46, .15), (.34, .33, .33)), ball((0, .5, .42), (.29, .27, .3)), ball((0, .42, .62), (.18, .14, .18))]
    for s in (-1, 1): body += [ball((s * .17, .41, .55), (.15, .13, .15)), ball((s * .24, .2, -.38), (.14, .15, .2)), ball((s * .22, .2, .2), (.1, .14, .12))]
    # fluffy tufts
    rnd = random.Random(v + 2)
    for i in range(46 if big else 26):
        a = rnd.uniform(-1.9, 1.9); z = rnd.uniform(-.62, .25); y = .44 + math.cos(a) * .36; x = math.sin(a) * .39 * (1 - .45 * max(0, (-z - .3)) ** 1.5); L = rnd.uniform(.1, .16) * (1.5 if big else 1)
        body.append(cyl(.075, .012, L, (x, y, z), (0, 0, 0), 7).at((0, 0, 0)))
        q = body[-1]; q.v -= np.array((x, y, z)); d = Vector((x * 1.3, (y - .43), -.55)).normalized(); R = np.array(Vector((0, 1, 0)).rotation_difference(d).to_matrix()); q.v = (R @ q.v.T).T + np.array((x, y, z)) * np.array((.96, .98, 1))
    b = blend(body, .025 if big else .03, 3, 5200 if big else 1100 if light else 2600); o = v * 5.3
    def fur(p, n):
        a = n3(p, 1.7, o) + .25 * n3(p, 6, o); c = mix(A, C, smooth(.02, .1, a)); k = n3(p, 1.9, o + 9) + .2 * n3(p, 7, o); c = c * (1 - (q := smooth(.12, .2, k))) + lin(D) * q
        blaze = smooth(.075, .045, abs(p[0]) + .02 * n3(p, 14)) * smooth(.42, .55, p[2]) * (p[1] > .45); c = c * (1 - blaze) + lin('#fff8ec') * blaze
        m = smooth(.2, .14, np.linalg.norm((p - np.array((0, .4, .7))) * np.array((.85, 1.1, 1)))); c = c * (1 - m) + lin('#fff8ec') * m; u = smooth(.2, .08, p[1]); c = c * (1 - u * .35) + lin('#fff8ec') * u * .35
        return c * (.9 + .16 * n3((p[0] * 3, p[1] * 3, p[2]), 12))
    b.paint(fur); tr = BVHTree.FromPolygons([Vector(x) for x in b.v], b.f); out = [b]
    for s in (-1, 1):
        ear = ball((0, .06, 0), (.13, .12, .035), seg=16); ear.v[:, 2] += .5 * ear.v[:, 0] ** 2 * 4 - .02; ear.v[:, 1] -= .25 * np.maximum(0, ear.v[:, 0] * s) ; ear.paint(lambda p, n: mix('#ff9fa6', D, smooth(.0, .5, abs(p[0]) * 5 + (.4 if n[2] < 0 else 0)))); out.append(ear.at((s * .25, .68, .3), 1, (.25, s * .5, -s * .75)))
        c = Vector((s * .225, .56, .6)); out.append(ball(c, .062, seg=16, color='#1c1016')); out.append(ball(c + Vector((s * .02, .026, .047)), .019, seg=8, color='#ffffff', glow=.6)); out.append(ball(c + Vector((s * .012, -.02, .054)), .009, seg=6, color='#c9b7c9'))
        for z in (.24, -.4):
            out.append(ball((s * .22, .045, z), (.075, .045, .11), seg=12, color='#ffb3b0'))
            for k in (-1, 0, 1): out.append(ball((s * .22 + k * .04, .035, z + .1), (.026, .024, .04), seg=7, color='#ff9d9d'))
        for k in range(0 if light else 3): out.append(tube([(s * .1, .42 - k * .02, .73), (s * .24, .44 - k * .045, .74), (s * .37, .45 - k * .075, .69)], [.0045, .002], 5, 4, color='#fffaf2'))
    out += [ball((0, .475, .795), (.048, .034, .03), seg=12, color='#ff8f98'), tube([(0, .45, .805), (0, .4, .8)], .006, 3, 5, color='#7a4a4a'), tube([(-.06, .375, .775), (-.03, .36, .795), (0, .395, .803), (.03, .36, .795), (.06, .375, .775)], .007, 6 if light else 12, 4 if light else 5, color='#7a4a4a'), box((-.014, .345, .787), (.024, .05, .014), bevel=.006, color='#fffdf4'), box((.014, .345, .787), (.024, .05, .014), bevel=.006, color='#fffdf4')]
    DETAIL[0] = 1.; return join(out)

def pigs():
    for v in range(4): save(f'pig{v}', pig(v), .3, 0); save(f'piglet{v}', pig(v, light=True), .3, 0)
    b = [pig(4, True)]; rnd = random.Random(8)
    for i in range(64):     # wild mane
        a = rnd.uniform(-2.0, 2.0); z = rnd.uniform(-.25, .38); L = rnd.uniform(.2, .34); base = np.array((math.sin(a) * .31, .5 + math.cos(a) * .29, z)); d = Vector((math.sin(a) * 1.1, math.cos(a), -.9 + rnd.uniform(-.3, .3))).normalized(); tipp = base + np.array(d) * L + np.array((0, -.05, -.04))
        c0, c1 = ('#4a3a66', '#6d568f') if i % 3 else ('#cbb8e6', '#f3eaff'); b.append(tube([base, base + np.array(d) * L * .55, tipp], lambda u: .052 * (1 - u) + .004, 5, 6).paint(lambda p, n, base=base, L=L, c0=c0, c1=c1: mix(c0, c1, np.linalg.norm(p - base) / L)))
    for s in (-1, 1): b.append(tube([(s * .07, .635, .7), (s * .17, .7, .69), (s * .3, .76, .6)], [.028, .04, .014], 8, 8, color='#1c1230'))
    nap = lathe([(0, 0), (.02, .03), (.12, .16), (.2, .3), (.17, .34), (0, .35)], 22, color='#ff5563').at((0, 0, 0), (1, 1, .38)); nap.at((0, .02, .6), 1, (-.12, 0, 0)); b += [nap, ball((0, .35, .62), (.17, .035, .07), seg=14, color='#e23b4c')] + [ball((x, y, .6 + z), (.022, .022, .012), seg=8, color='#ffffff') for x, y, z in ((0, .14, .03), (-.05, .21, .045), (.05, .21, .045), (-.1, .285, .05), (0, .285, .06), (.1, .285, .05))]
    b.append(lathe([(0, .0), (.17, .0), (.21, .03), (.19, .12), (.13, .17), (.0, .17)], 26, (0, .77, .33), 1, (.16, 0, .16), color='#5fc9e8').paint(lambda p, n: '#e9fbff' if .815 < p[1] - .16 * p[0] + .1 * (p[2] - .33) < .84 else '#4bb7dd'))
    save('boss', join(b), .3, 0)
    save('cap', join(lathe([(0, 0), (.185, 0), (.19, .05), (.25, .1), (.24, .145), (.12, .17), (0, .165)], 24, (0, .76, .36), 1, (.06, 0, 0), color='#3a5bd0'), lathe([(.185, 0), (.198, .01), (.198, .045), (.185, .05)], 24, (0, .765, .36), 1, (.06, 0, 0), color='#1c1c3a'), ball((0, .765, .5), (.17, .018, .13), (.25, 0, 0), color='#15152c'), star(.062, (0, .845, .612), '#ffd15c', .025)), .2)
    save('tophat', join(lathe([(0, 0), (.32, 0), (.34, .02), (.32, .04), (.2, .045), (.19, .2), (.215, .3), (.2, .32), (0, .32)], 26, color='#2a1f3a'), lathe([(.196, .05), (.212, .055), (.206, .11), (.19, .115)], 26, color='#ff8a2b'), leaf(.16, .07, .4, (.2, .08, .03), 1, (0, 1.2, -.3), color='#5dbb55')), .2)
def star(r, p, c, d=.02):
    v = [(math.sin(i * math.pi / 5) * (r if i % 2 == 0 else r * .45), math.cos(i * math.pi / 5) * (r if i % 2 == 0 else r * .45), 0) for i in range(10)] + [(0, 0, d), (0, 0, -d)]; f = []
    for i in range(10): j = (i + 1) % 10; f += [(10, j, i), (11, i, j)]
    return Part(v, f, color=c, glow=.35, flat=True).at(p)

def veggies():
    def top(y, n, L, W, c0='#3f9a45', c1='#8ddb63', out=.5, seed=1):
        r = random.Random(seed); o = []
        for i in range(n): a = i * 2.4 + r.uniform(-.2, .2); l = L * r.uniform(.8, 1.15); o.append(leaf(l, W, .5, (math.sin(a) * .05, y, math.cos(a) * .05), 1, (0, a, 0), color=c0).paint(lambda p, q, l=l: mix(c0, c1, (p[1] - y) / l + .1 * math.sin(p[1] * 60))))
        return o + [ball((0, y, 0), (.1, .05, .1), seg=10, color=c0)]
    def face(y, z, mood):
        o = []
        for s in (-1, 1):
            c = Vector((s * .155, y, z)); o.append(ball(c, (.1, .115, .07), (0, s * .3, 0), seg=16, color='#ffffff')); o.append(ball(c + Vector((-s * .012, -.005, .052)), (.052, .064, .03), (0, s * .2, 0), seg=12, color='#241436')); o.append(ball(c + Vector((.012, .03, .078)), .016, seg=6, color='#ffffff', glow=.6))
            if mood == 1: o.append(tube([c + Vector((-s * .1, .065, .07)), c + Vector((0, .115, .075)), c + Vector((s * .1, .17, .03))], [.022, .034, .012], 6, 7, color='#2a1024'))
        if mood == 0: o.append(ball((0, y - .16, z + .035), (.045, .035, .03), seg=12, color='#5a1f38'))
        if mood == 1:
            o.append(tube([(-.13, y - .2, z + .0), (0, y - .15, z + .04), (.13, y - .2, z + .0)], .022, 12, 6, color='#2a1024'))
            for s in (-1, 1): o.append(lathe([(0, 0), (.022, 0), (0, .06)], 6, (s * .07, y - .17, z + .04), color='#fffbe8'))
        if mood == 2: o.append(ball((0, y - .17, z + .02), (.09, .06, .04), seg=14, color='#7a2412')); o.append(ball((0, y - .19, z + .045), (.05, .025, .025), seg=8, color='#ff7b6b'))
        return o
    P0 = [(0, -.52), (.1, -.47), (.3, -.34), (.44, -.12), (.47, .06), (.42, .24), (.28, .37), (.1, .42), (0, .42)]
    def lump(q, a=.02, f=4, o=0, ribs=0): q.v *= (1 + np.array([a * n3(v, f, o) * 2 + (ribs * abs(math.sin(4 * math.atan2(v[0], v[2]))) if ribs else 0) for v in q.v]))[:, None]; return q
    fine = lambda P: [tuple(x[:2]) for x in catmull([(a, b, 0) for a, b in P], 26)]
    t = lump(lathe(fine(P0), 28)).paint(lambda p, n: mix('#fff6e6', mix('#e27cc0', '#b8439a', (p[1] - .1) * 2.4), smooth(-.12, .14, p[1] + .05 * n3(p, 7))) * (1 - .12 * (abs(math.sin(p[1] * 38)) > .97))); save('ent0', join(t, face(.08, .425, 0), top(.4, 6, .46, .17), [tube([(0, -.47, 0), (.03, -.56, .02), (-.02, -.6, .06)], [.05, .008], 6, 6, color='#f3dfc4')]), .3)
    P1 = [(0, -.52), (.13, -.5), (.27, -.38), (.36, -.2), (.44, 0), (.47, .2), (.42, .35), (.24, .42), (0, .42)]
    g = lump(lathe(fine(P1), 28), .03, 5, 2).paint(lambda p, n: mix('#e8763a', '#9c3b22', smooth(.35, .75, .5 + .5 * math.sin(p[1] * 30 + n3(p, 5) * 2)) * .75)); save('ent1', join(g, face(.12, .41, 1), top(.4, 7, .38, .12, '#4a7a34', '#a9c24a', seed=3), [tube([(s * .4, -.05, .0), (s * .55, -.1, .06), (s * .62, -.22, .12)], [.06, .012], 8, 7, color='#c25a2e') for s in (-1, 1)]), .3)
    P2 = [(0, -.5), (.22, -.48), (.42, -.36), (.5, -.14), (.42, .06), (.29, .18), (.28, .28), (.31, .38), (.24, .48), (.1, .52), (0, .52)]
    g = lump(lathe(fine(P2), 32), .012, 5, 4, -.07).paint(lambda p, n: mix('#ffb23d', mix('#fff0a0', '#ffdd4a', .4), smooth(.3, .6, .5 + .5 * math.sin(8 * math.atan2(p[0], p[2])))) * (1 - .2 * smooth(-.2, -.5, p[1]))); save('ent2', join(g, face(.33, .235, 2), [tube([(0, .5, 0), (.02, .62, 0), (.1, .7, .02)], [.04, .026, .034], 8, 8, color='#6e9a3c'), ball((.11, .72, .02), .06, seg=10, color='#ff7a3a', glow=1), leaf(.26, .16, .6, (0, .5, -.05), 1, (-.8, 2.6, 0), color='#5fae44')]), .3)
    b = lump(lathe(fine(P0), 36), .035, 4, 7).paint(lambda p, n: mix('#5a1a4e', mix('#a52c70', '#d0488c', p[1]), smooth(-.4, .1, p[1])) * (1 - .3 * smooth(.6, .9, .5 + .5 * math.sin(p[1] * 34 + n3(p, 4) * 2)))); save('ent3', join(b, face(.1, .43, 1), top(.4, 9, .5, .17, '#7a1f4a', '#5fbf5a', seed=5), [tube([(-.07, .41, .12), (0, .49, .16), (.07, .41, .12)], .02, 6, 6, color='#ffd15c'), [lathe([(0, 0), (.05, 0), (.012, .12), (0, .12)], 7, (math.sin(a) * .2, .39, math.cos(a) * .2), 1, (0, 0, 0), color='#ffd15c', glow=.25) for a in np.linspace(0, 6.28, 7)[:-1]], torus(.2, .032, (0, .39, 0), 1, (math.pi / 2, 0, 0), color='#f2b632')]), .3)
    def bb(p, s): return lump(ball(p, s, seg=18), .02, 6, p[0] * 9).paint(lambda q, n: (mix('#c2203f', '#ff6a80', (n[1] + .6) * .7), 0., .22))
    save('ent4', join(bb((-.25, -.3, .02), .3), bb((.25, -.3, .06), .3), bb((0, -.3, -.32), .3), bb((0, .08, -.06), .31), top(.34, 4, .34, .26, seed=2), [ball((x, y, z), .028, seg=6, color='#ffe08a', glow=.5) for x, y, z in ((-.3, -.18, .3), (.3, -.2, .34), (.06, .2, .24), (-.12, .02, .23))]), .3)
    save('foot', ball((0, 0, 0), (.14, .09, .2), seg=14).paint(lambda p, n: mix('#a86b48', '#e0a87e', p[1] * 7 + .5)), 0)

def plush():
    fab = lambda c0: lambda p, n: lin(c0) * (.93 + .14 * n3(p, 60)); o = []
    b = blend([ball((0, .36, .02), (.27, .19, .2)), ball((0, .13, 0), (.165, .19, .145)), ball((0, .03, -.14), (.09, .1, .15)), ball((0, .05, -.28), (.045, .08, .15))] + [ball((s * .16, .16, .06), (.05, .05, .1), (.3, s * .6, 0)) for s in (-1, 1)] + [ball((s * .1, -.02, .1), (.065, .055, .11)) for s in (-1, 1)], .016, 5, 3000)
    b.paint(lambda p, n: mix(lin('#ffbcd2') * (.93 + .14 * n3(p, 60)), '#fff0e4', smooth(.12, .06, abs(p[0])) * smooth(.07, .12, p[2]) * smooth(.26, .2, p[1]))); o.append(b)
    for s in (-1, 1):
        for y, t, L in ((.5, .75, .17), (.39, .2, .19), (.29, -.35, .16)):
            a = np.array((s * .22, y, -.02)); d = np.array((s * math.cos(t), math.sin(t), -.25)); o.append(tube([a, a + d * L * .6, a + d * L + np.array((0, .03, 0))], [.034, .02], 8, 8).paint(fab('#ffbcd2')))
            for k in range(7): q = a + d * L * (.3 + k * .12); o += [leaf(.085, .03, .3, q, 1, (0, 0, -s * (1.57 - t) + j * 1.1), n=4, thick=.012, color='#e8508c').paint(fab('#ea5a94')) for j in (-1, 1)]
        o += [ball((s * .135, .385, .2), (.034, .038, .02), (0, s * .5, 0), seg=14, color='#2e1428'), ball((s * .127, .4, .22), .01, seg=6, color='#ffffff', glow=.6), ball((s * .19, .325, .17), (.036, .022, .012), (0, s * .75, 0), seg=10, color='#ff86ab')]
    fin = leaf(.34, .17, .1, (0, .08, -.12), 1, (-1.25, 0, 0), n=8, thick=.03, color='#ea5a94').at((0, 0, 0)); fin.v = np.stack([(fin.v[:, 1] - .1) * 0 + fin.v[:, 0] * .15, fin.v[:, 1] + fin.v[:, 0] * .8, fin.v[:, 2]], 1); o.append(clean(fin).paint(fab('#ea5a94')))
    o += [tube([(-.07, .33, .212), (-.035, .308, .224), (0, .322, .226), (.035, .308, .224), (.07, .33, .212)], .0065, 16, 5, color='#5a2546'), [tube([(-.022, .05 + i * .042, .15), (.022, .06 + i * .042, .15)], .0055, 3, 5, color='#5a2546') for i in range(4)], ball((.11, .49, .09), (.065, .03, .055), (.5, 0, -.45), seg=12, color='#8fd9d2').paint(fab('#8fd9d2')), [tube([(.11 + math.cos(a) * .05, .5 - math.cos(a) * .02, .095 + math.sin(a) * .045), (.11 + math.cos(a) * .08, .48 - math.cos(a) * .035, .095 + math.sin(a) * .07)], .005, 2, 5, color='#5a2546') for a in np.linspace(0, 6.28, 9)[:-1]]]
    save('plush', join([x for y in o for x in (y if isinstance(y, list) else [y])]), .15)
