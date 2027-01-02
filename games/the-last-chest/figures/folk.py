# folk.py OUT KIND DIRS FRAMES : ours. l the watchman runs, a he aims (0) and shoots (1); n m o neighbours with a crossbow, 0 aims 1 shoots; c the one at the catapult, 0 waits 1 pulls; e a fisher with a net, 0 holds 1 has thrown; d the drummer, 0 left 1 right
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")]; from fig import *
out, kind, dirs, frames = sys.argv[-4], sys.argv[-3], *[[int(x) for x in q.split(",")] for q in sys.argv[-2:]]; light(5.2, 0.8); hero = kind in "la"
P = dict(l=((0.6, 0.085, 0.03), (0.38, 0.045, 0.018)), n=((0.72, 0.33, 0.05), (0.5, 0.2, 0.03)), m=((0.62, 0.5, 0.33), (0.44, 0.34, 0.21)), o=((0.5, 0.12, 0.09), (0.33, 0.07, 0.05)), c=((0.6, 0.42, 0.1), (0.4, 0.26, 0.05)), e=((0.1, 0.3, 0.42), (0.055, 0.18, 0.27)), d=((0.66, 0.1, 0.12), (0.44, 0.05, 0.07))); P["a"] = P["l"]
leather = stuff("leather", (0.24, 0.115, 0.045), (0.14, 0.065, 0.027), rough=0.6); cream = stuff("cream", (0.84, 0.74, 0.55), (0.64, 0.54, 0.37)); wood = stuff("wood", (0.36, 0.17, 0.065), (0.22, 0.1, 0.04), scale=8, rough=0.5); steel = stuff("steel", (0.5, 0.5, 0.52), (0.3, 0.3, 0.33), rough=0.35, metal=0.8); straw = stuff("straw", (0.78, 0.56, 0.2), (0.56, 0.36, 0.1), scale=16, bump=0.8)
f = Fig("f", stuff("skin", *dict(m=((0.36, 0.2, 0.12), (0.27, 0.14, 0.08)), d=((0.42, 0.24, 0.15), (0.32, 0.17, 0.1))).get(kind, ((0.68, 0.44, 0.31), (0.54, 0.32, 0.22))), rough=0.5), fat=dict(o=0.7, c=0.8, d=0.9).get(kind, 0.3))
f.wear(stuff("coat", *P[kind]), lambda v: (0.66 if hero else 0.82) < v.z < 1.45 and abs(v.x) < 0.36, out=0.03, fold=0.045, scale=0.11); f.wear(stuff("legs", (0.13, 0.085, 0.055), (0.075, 0.05, 0.034)), lambda v: 0.1 < v.z < 0.97 and abs(v.x) < 0.3, out=0.014, fold=0.03, scale=0.11); f.wear(leather, lambda v: v.z < 0.3, out=0.026, fold=0.012)
f.on("belly", solid("ring", (0, 0.0, 1.0), (1.05, 0.88, 1.6), major_radius=0.17, minor_radius=0.02), leather); f.on("neck", solid("ring", (0, 0.0, 1.45), (1, 1, 1.4), major_radius=0.072, minor_radius=0.032), cream if kind != "m" else stuff("sc", (0.75, 0.2, 0.05), (0.5, 0.12, 0.03)))
def brim(mat, wide=0.2, high=0.075, y=0.0): f.on("head", solid("tube", (0, y, 1.668), (wide, wide * 1.05, 0.009), rot=(-9, 0, 0), radius=1, vertices=40, bev=0.004), mat); f.on("head", solid("tube", (0, y + 0.012, 1.735), (0.094, 0.106, high), radius=1, vertices=30, bev=0.03), mat)
if hero: h = stuff("felt", (0.2, 0.1, 0.045), (0.12, 0.06, 0.028)); brim(h, 0.205, 0.08); f.on("head", solid("ring", (0, 0.006, 1.69), (1, 1.12, 1.6), major_radius=0.096, minor_radius=0.011, major_segments=36), stuff("band", (0.95, 0.6, 0.08), (0.8, 0.42, 0.04))); f.on("head", solid("ball", (0, -0.1, 1.535), (0.05, 0.045, 0.045)), stuff("beard", (0.3, 0.27, 0.24), (0.2, 0.17, 0.15)))
elif kind == "n": brim(straw, 0.215, 0.06)
elif kind == "m": f.on("head", solid("ball", (0, 0.015, 1.655), (0.112, 0.128, 0.1), segments=30, ring_count=16), stuff("kerchief", (0.8, 0.3, 0.06), (0.6, 0.18, 0.03))); f.on("head", solid("ball", (0, 0.13, 1.57), (0.04, 0.03, 0.055)), stuff("k2", (0.8, 0.3, 0.06), (0.6, 0.18, 0.03)))
elif kind == "o": f.on("head", solid("ball", (0, 0.02, 1.64), (0.103, 0.118, 0.098), segments=30, ring_count=16), stuff("hair", (0.32, 0.12, 0.035), (0.2, 0.065, 0.02), scale=20)); f.on("head", solid("ball", (0, 0.125, 1.69), (0.055, 0.05, 0.055)), stuff("bun", (0.32, 0.12, 0.035), (0.2, 0.065, 0.02), scale=20)); f.wear(cream, lambda v: 0.6 < v.z < 1.3 and v.y < 0.0 and abs(v.x) < 0.13, out=0.05, fold=0.02)
elif kind == "e":
    # a knitted cap, a yellow apron, the net: a bundle of cord in both hands
    knit = stuff("knit", (0.82, 0.62, 0.12), (0.62, 0.42, 0.06), scale=22, bump=1); f.on("head", solid("ball", (0, 0.012, 1.665), (0.108, 0.122, 0.09), segments=30, ring_count=16), knit); f.on("head", solid("ring", (0, 0.006, 1.64), (1, 1.14, 1.6), major_radius=0.103, minor_radius=0.017, major_segments=36), knit); f.wear(stuff("oil", (0.85, 0.6, 0.1), (0.66, 0.42, 0.05), bump=0.1), lambda v: 0.55 < v.z < 1.3 and v.y < 0.0 and abs(v.x) < 0.14, out=0.05, fold=0.02)
elif kind == "d":
    # a tall red hat and a big drum before the belly
    red = stuff("drumred", (0.7, 0.07, 0.04), (0.48, 0.035, 0.025), scale=5, rough=0.4); brass = stuff("brass", (0.85, 0.55, 0.13), rough=0.3, metal=0.8); hide = stuff("hide", (0.9, 0.82, 0.66), (0.74, 0.64, 0.48)); D = [solid("tube", (0, -0.43, 1.0), (0.36, 0.36, 0.25), rot=(16, 0, 0), radius=1, vertices=48), solid("tube", (0, -0.5, 1.245), (0.35, 0.35, 0.012), rot=(16, 0, 0), radius=1, vertices=48)]; f.on("belly", D[0], red); f.on("belly", D[1], hide)
    for s in (-1, 1): f.on("belly", solid("ring", (0, -0.43 - 0.071 * s, 1.0 + 0.24 * s), (1, 1, 1.3), rot=(16, 0, 0), major_radius=0.365, minor_radius=0.024), brass)
    for s, n in ((1, "L"), (-1, "R")): f.on("hand" + n, join([solid("tube", (s * 0.405, -0.27, 0.79), (0.016, 0.016, 0.22), rot=(90, 0, 0), radius=1), solid("ball", (s * 0.405, -0.5, 0.79), (0.065,) * 3)], "stick"), wood)
    f.on("head", solid("tube", (0, 0.0, 1.8), (0.115, 0.13, 0.15), radius=1, vertices=40), red); f.on("head", solid("ring", (0, 0.0, 1.67), (1, 1.12, 1.4), major_radius=0.122, minor_radius=0.016), brass); f.on("head", solid("tube", (0, -0.14, 1.665), (0.1, 0.075, 0.008), radius=1), leather)
else: f.on("head", solid("ball", (0, 0.005, 1.68), (0.115, 0.125, 0.07), segments=30, ring_count=16), cream); f.wear(leather, lambda v: 0.6 < v.z < 1.3 and v.y < 0.0 and abs(v.x) < 0.13, out=0.05, fold=0.02)
if hero:
    # a lantern at his belt
    x = 0.25; f.on("hips", solid("tube", (x, -0.03, 0.86), (0.045, 0.045, 0.065), radius=1, vertices=16), glow("lamp", (1, 0.62, 0.18), 7)); [f.on("hips", solid("tube", (x, -0.03, z), (0.055, 0.055, 0.012), radius=1, vertices=16), steel) for z in (0.79, 0.93)]; f.on("hips", solid("ring", (x, -0.03, 0.97), (1, 1, 1), rot=(90, 0, 0), major_radius=0.03, minor_radius=0.006), steel)
    f.on("chest", solid("tube", (-0.1, 0.17, 1.2), (0.05, 0.05, 0.19), rot=(0, -16, 0), radius=1), leather); [f.on("chest", solid("tube", (-0.15 + 0.022 * j, 0.17, 1.42), (0.008, 0.008, 0.07), rot=(0, -16, 0), radius=1), cream) for j in (-1, 0, 1)]
S = -0.1
def bow(shot):
    """a crossbow: stock, stirrup, a bow bent back when it is drawn"""
    g = bpy.data.objects.new("bow", None); link(g); big = 1.16 if hero else 1.0; parts = [(solid("box", (0, -0.3 * big, 0), (0.026, 0.42 * big, 0.034), bev=0.012), wood), (solid("box", (0, 0.13, -0.03), (0.03, 0.1, 0.06), rot=(-8, 0, 0), bev=0.02), wood), (solid("ring", (0, -0.76 * big, 0), (1, 1, 1), major_radius=0.05, minor_radius=0.01), steel)]
    b = 0.17 if not shot else 0.09
    def rod(pts, r, m):
        cu = bpy.data.curves.new("rod", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; s = cu.splines.new("NURBS"); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 3; [setattr(s.points[i], "co", (*q, 1)) for i, q in enumerate(pts)]; o = link(bpy.data.objects.new("rod", cu)); parts.append((o, m))
    w = 0.42 * big; y = -0.66 * big; rod([(-w, y + b, 0.02), (-w * 0.6, y + b * 0.25, 0.02), (0, y - 0.02, 0.02), (w * 0.6, y + b * 0.25, 0.02), (w, y + b, 0.02)], 0.021, steel); sy = y + b if shot else y + 0.36 * big
    rod([(-w, y + b, 0.02), (-w * 0.5, (y + b + sy) / 2, 0.025), (0, sy, 0.04)], 0.006, cream); rod([(w, y + b, 0.02), (w * 0.5, (y + b + sy) / 2, 0.025), (0, sy, 0.04)], 0.006, cream)
    if not shot: rod([(0, sy, 0.045), (0, y * 0.9, 0.045), (0, y - 0.12, 0.045)], 0.012, glow("bolt", (1, 0.7, 0.2), 3))
    for o, m in parts: o.data.materials.clear(); o.data.materials.append(m); o.parent = g
    return g
if kind == "e":
    cord = stuff("net", (0.8, 0.66, 0.42), (0.56, 0.42, 0.24), scale=20, bump=1); NET = []
    for j in range(7): o = solid("ring", (0.0 + 0.03 * sin(j * 2), -0.36 + 0.03 * cos(j * 3), 1.0 - 0.02 * j), (1, 0.55, 1), rot=(20 + 14 * sin(j * 4), 90 + 16 * sin(j * 5), 0), major_radius=0.19 + 0.02 * (j % 3), minor_radius=0.02); o.data.materials.append(cord); o.parent = f.a; NET.append(o)
    for j in range(5): o = solid("ball", (-0.16 + 0.08 * j, -0.4, 0.78 + 0.02 * (j % 2)), (0.035,) * 3, segments=10, ring_count=6); o.data.materials.append(stuff("lead", (0.3, 0.3, 0.33), rough=0.4)); o.parent = f.a; NET.append(o)
if kind in "lanmo":
    G = [bow(False), bow(True)]
    for g in G: g.parent = f.a
    if kind == "l": g = G[0]; [setattr(q, "location", (S - 0.02, -0.02, 1.1)) for q in G]; [setattr(q, "rotation_euler", (rad(30), 0, rad(26))) for q in G]; reach(f, "R", (S - 0.03, -0.14, 1.01)); reach(f, "L", (S + 0.2, -0.36, 0.93))
    else: [setattr(q, "location", (S, -0.02, 1.41)) for q in G]; reach(f, "R", (S, -0.13, 1.31)); reach(f, "L", (S + 0.03, -0.4, 1.36))
camera(52, 2.4, 2.1, mid=0.9)
for d in dirs:
    for i in frames:
        if kind == "e":
            for o in NET: o.hide_render = i == 1
        if kind in "lanmo":
            for j, g in enumerate(G):
                for o in g.children: o.hide_render = j != (i if kind != "l" else 0)
        if kind == "l": q = run(i / 8, lean=9, arms="swing", wide=7, wild=0.2); u = q.pop("up"); [q.pop(n, None) for n in ("armL", "armR", "foreL", "foreR")]; f.pose(turn=d * 45, up=u, **q)
        elif kind == "e": f.pose(turn=d * 45, up=-0.02 - 0.03 * i, pitch=0, hips=(4 + 14 * i, 0, 0), chest=(2 + 12 * i, 0, 0), head=(-6 - 10 * i, 0, 0), legL=(-24, -9, 0), shinL=(22, 0, 0), legR=(16, 9, 0), shinR=(12, 0, 0), armL=(-42 - 52 * i, -2, 0), armR=(-42 - 52 * i, 2, 0), foreL=(-48 + 40 * i, 0, -14), foreR=(-48 + 40 * i, 0, 14))
        elif kind == "d": a = (-1, 1)[i]; f.pose(turn=d * 45, up=-0.01, legL=(-10, -9, 0), shinL=(10, 0, 0), legR=(6, 9, 0), shinR=(6, 0, 0), chest=(-2, 0, 7 * a), head=(-6, 8 * a, 0), armL=(-34 - 34 * (a > 0), -10, 0), foreL=(-70 - 34 * (a > 0), 0, -24), armR=(-34 - 34 * (a < 0), 10, 0), foreR=(-70 - 34 * (a < 0), 0, 24))
        elif kind == "c": f.pose(turn=d * 45, up=-0.03 - 0.05 * i, pitch=0, hips=(8 + 24 * i, 0, 0), chest=(6 + 12 * i, 0, 0), head=(-10 - 12 * i, 0, 0), legL=(-20, -8, 0), shinL=(24, 0, 0), legR=(8, 8, 0), shinR=(14, 0, 0), armL=(-52 + 26 * i, -6, 0), armR=(-52 + 26 * i, 6, 0), foreL=(-24, 0, 0), foreR=(-24, 0, 0))
        else: f.pose(turn=d * 45, up=-0.02 - 0.02 * i, back=0.07 * i, pitch=-4 * i, legL=(-24, -9, 0), shinL=(20, 0, 0), legR=(20, 9, 0), shinR=(12, 0, 0), footR=(-10, 0, 0), chest=(6 - 10 * i, 0, -6), head=(-6 - 4 * i, 0, 6))
        [setattr(f.a.pose.bones[b], "scale", (w,) * 3) for b, w in (("head", 1.38), ("handL", 1.2), ("handR", 1.2))]; bpy.context.view_layer.update(); render(f"{out}/{kind}-{d}-{i}.png", 256, 288, 32, 3)
