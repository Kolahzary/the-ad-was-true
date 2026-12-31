import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *
out, kind, frames = sys.argv[-3], sys.argv[-2], [int(x) for x in sys.argv[-1].split(",")]; rank = int(kind[1:] or 1) if kind[0] in "ad" else 1; kind = kind[0]; ours = kind in "ad"; card = "card" in out; light(3.6 if card else 5.0, 0.55 if card else 0.75)
brass = stuff("brass", (0.75, 0.45, 0.12), (0.45, 0.24, 0.06), rough=0.32, metal=0.85); dark = stuff("dark", (0.03, 0.03, 0.035), rough=0.5); wood = stuff("wood", (0.33, 0.17, 0.07), (0.2, 0.09, 0.035), rough=0.55); leather = stuff("leather", (0.2, 0.1, 0.045), rough=0.6); cream = stuff("cream", (0.72, 0.64, 0.48), (0.5, 0.42, 0.3))
f = Fig("s", stuff("skin", (0.4, 0.2, 0.115), (0.3, 0.14, 0.08), rough=0.5), fat=0.35, level=2 if card else 1)
def dome(m, size, at, cut=-0.03, neck=0.12):
    o = solid("ball", at, size, segments=40, ring_count=24); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut - neck * max(0, v.co.y / 0.14)], context="VERTS"); bm.to_mesh(o.data); bm.free(); t = o.modifiers.new("t", "SOLIDIFY"); t.thickness = 0.012; return f.on("head", o, m)
def cape(m, w0, w1, z0, z1, wave=0.03):
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=22, y_subdivisions=22, size=2); o = bpy.context.object
    for v in o.data.vertices: a, b = v.co.x, (1 - v.co.y) / 2; w = w0 + (w1 - w0) * b; v.co = (a * w, 0.13 + 0.2 * b + 0.08 * (1 - a * a) + wave * b * sin(a * 11 + b * 3) - 0.16 * a * a * (1 - b * 0.6), z0 + (z1 - z0) * b - 0.02 * a * a)
    rest(o); bpy.ops.object.shade_smooth(); q = o.modifiers.new("t", "SOLIDIFY"); q.thickness = 0.012; return f.on("chest", o, m)
if not ours:
    sp = kind if kind in "thq" else ""; k = {"t": 0, "h": 1, "q": 2}[sp] if sp else int(kind); blue = [((0.025, 0.09, 0.5), (0.012, 0.04, 0.26)), ((0.03, 0.12, 0.56), (0.014, 0.055, 0.3)), ((0.02, 0.07, 0.42), (0.01, 0.03, 0.2))][k]; blue = {"": blue, "t": blue, "h": ((0.05, 0.055, 0.075), (0.02, 0.022, 0.032)), "q": ((0.16, 0.42, 0.72), (0.08, 0.24, 0.46))}[sp]; paintb = stuff("helm", *blue, rough=0.28, metal=0.35, coat=0.6, scale=5, bump=0.08); cl = stuff("cloth", *blue, scale=7)
    f.wear(cl, lambda v: 0.8 < v.z < 1.44 and abs(v.x) < 0.36, out=0.022, fold=0.035, scale=0.1); f.wear(stuff("legs", (0.02, 0.035, 0.1)), lambda v: 0.1 < v.z < 0.98 and abs(v.x) < 0.3, out=0.014, fold=0.03); f.wear(dark, lambda v: v.z < 0.24, out=0.018, fold=0.004); f.wear(dark, lambda v: 0.6 < v.z < 0.9 and abs(v.x) > 0.34, out=0.008, fold=0.002)
    if sp == "q":
        # quick feet: no iron, hair and a white band that flies behind
        dome(stuff("hair", (0.09, 0.04, 0.02), scale=30, bump=0.6), (0.118, 0.142, 0.125), (0, 0.016, 1.625), cut=0.012, neck=0.3); band = stuff("band", (0.9, 0.88, 0.82)); f.on("head", solid("ring", (0, -0.005, 1.648), (0.95, 1.18, 1.9), major_radius=0.118, minor_radius=0.012), band)
        for sd in (-1, 1): f.on("head", solid("ball", (sd * 0.03, 0.27, 1.66), (0.018, 0.15, 0.032), rot=(14, 0, sd * 14)), band)
    else:
        dome(paintb, (0.152, 0.172, 0.158), (0, -0.035, 1.59)); f.on("head", solid("ring", (0, -0.035, 1.572), (1, 1.12, 0.8), major_radius=0.155, minor_radius=0.014), brass)
        f.on("head", solid("ring", (0, -0.035, 1.585), (1.0, 1.06, 1.0), rot=(0, 90, 0), major_radius=0.166, minor_radius=0.011), brass) if k != 2 else f.on("head", solid("ball", (0, -0.035, 1.76), (0.035, 0.035, 0.05)), brass)
        f.on("head", solid("box", (0, -0.165, 1.53), (0.075, 0.012, 0.06), bev=0.01), dark)
        for s, a in ((1, "L"), (-1, "R")): f.on("arm" + a, solid("ball", (s * 0.21, 0.015, 1.36), (0.095, 0.1, 0.075), rot=(0, s * 28, 0), segments=24, ring_count=14), paintb)
        f.on("chest", solid("ball", (0, -0.1, 1.24), (0.15, 0.07, 0.17), segments=24, ring_count=14), paintb); 
        if not sp: f.on("handR", join([solid("tube", (-0.405, -0.55, 0.79), (0.012, 0.012, 0.75), rot=(90, 0, 0), radius=1), solid("ball", (-0.405, -1.33, 0.79), (0.03, 0.11, 0.008))], "spear"), stuff("steel", (0.55, 0.57, 0.6), rough=0.3, metal=0.9))
    if sp == "t":
        # a big round shield, held up against arrows from ahead
        sh = stuff("shield", (0.86, 0.8, 0.66), (0.66, 0.58, 0.44), scale=5, bump=0.25); red = stuff("mark", (0.7, 0.05, 0.03), scale=8); T = M.Euler((rad(-34), 0, 0)).to_matrix(); c0 = M.Vector((0.02, -0.52, 1.28)); at = lambda x, y, z: tuple(c0 + T @ M.Vector((x, y, z)))
        f.on("chest", solid("ball", at(0, 0, 0), (0.46, 0.1, 0.46), rot=(-34, 0, 0), segments=40, ring_count=20), sh); f.on("chest", solid("ring", at(0, -0.01, 0), (1, 1, 1.4), rot=(56, 0, 0), major_radius=0.45, minor_radius=0.03), brass); f.on("chest", solid("ring", at(0, -0.075, 0), (1, 1, 0.7), rot=(56, 0, 0), major_radius=0.27, minor_radius=0.035), red); f.on("chest", solid("ball", at(0, -0.09, 0), (0.1, 0.06, 0.1), rot=(-34, 0, 0)), brass)
    if sp == "h":
        iron = stuff("iron", (0.2, 0.21, 0.24), (0.1, 0.1, 0.12), rough=0.35, metal=0.85); f.on("handR", solid("tube", (-0.405, -0.2, 0.79), (0.024, 0.024, 0.42), rot=(90, 0, 0), radius=1), wood); f.on("handR", solid("box", (-0.405, -0.6, 0.79), (0.15, 0.15, 0.27), bev=0.02), stuff("log", (0.5, 0.27, 0.1), (0.32, 0.15, 0.05), scale=5)); [f.on("handR", solid("box", (-0.405, -0.6, 0.79 + z), (0.165, 0.165, 0.035), bev=0.01), iron) for z in (-0.18, 0.18)]
else:
    oc = stuff("orange", (0.85, 0.25, 0.02), (0.55, 0.14, 0.012), scale=6); f.wear(cream, lambda v: 0.86 < v.z < 1.44 and abs(v.x) < 0.34, out=0.02, fold=0.035, scale=0.1); f.wear(stuff("legs", (0.16, 0.09, 0.045)), lambda v: 0.1 < v.z < 0.98 and abs(v.x) < 0.3, out=0.014, fold=0.03); f.wear(leather, lambda v: v.z < 0.36, out=0.02, fold=0.008); f.wear(leather, lambda v: 0.98 < v.z < 1.36 and abs(v.x) < 0.18, out=0.036, fold=0.008, soft=20); f.wear(leather, lambda v: 0.87 < v.z < 1.02 and abs(v.x) > 0.3, out=0.012, fold=0.003)
    dome(oc, (0.124, 0.15, 0.135), (0, 0.012, 1.622), cut=-0.004, neck=0.42); f.on("chest", solid("ring", (0, 0.0, 1.42), (1.1, 1.05, 1.5), major_radius=0.1, minor_radius=0.038), oc); gold = stuff("gold", (0.95, 0.6, 0.12), (0.7, 0.36, 0.05), rough=0.25, metal=0.85, scale=6, bump=0.12); steel = stuff("steelr", (0.6, 0.63, 0.67), (0.36, 0.38, 0.42), rough=0.24, metal=0.9, scale=6, bump=0.12); plate = [None, None, steel, gold][rank]; cape([oc, oc, stuff("crimson", (0.55, 0.02, 0.025), (0.3, 0.01, 0.012), scale=6), stuff("white", (0.88, 0.85, 0.78), (0.66, 0.62, 0.55), scale=6)][rank], 0.17 + 0.03 * (rank - 1), 0.3 + 0.07 * (rank - 1), 1.42, 0.55 - 0.12 * (rank - 1))
    if rank > 1:
        # the gear of a rank: a helmet with a comb, broad plates on the shoulders, for the third wings and a crown of points
        dome(plate, (0.138, 0.166, 0.15), (0, 0.008, 1.628), cut=-0.004, neck=0.36); f.on("head", solid("ring", (0, 0.004, 1.622), (1, 1.18, 1.2), major_radius=0.139, minor_radius=0.013), brass if rank == 2 else plate)
        for i in range(9): a = (i / 8 - 0.42) * pi * 0.95; f.on("head", solid("ball", (0, 0.01 - 0.19 * sin(a), 1.64 + 0.19 * cos(a)), (0.02, 0.05, 0.065 if rank == 2 else 0.05), rot=(math.degrees(a), 0, 0)), stuff(f"comb{i}", (0.62, 0.03, 0.02) if rank == 2 else (0.95, 0.9, 0.8), scale=30))
        for s, k in ((1, "L"), (-1, "R")):
            for j in range(rank): f.on("arm" + k, solid("ball", (s * (0.215 + 0.045 * j), 0.015, 1.395 - 0.06 * j), (0.115, 0.13, 0.06), rot=(0, s * 30, 0), segments=24, ring_count=14), plate)
            if rank == 3:
                for j in range(4): f.on("head", solid("ball", (s * (0.17 + 0.035 * j), 0.07 + 0.035 * j, 1.69 + 0.045 * j), (0.022, 0.11 - 0.012 * j, 0.035), rot=(38, 0, s * 24)), plate)

    f.on("belly", solid("ring", (0, 0.0, 1.01), (1.05, 0.9, 1.4), major_radius=0.155, minor_radius=0.018), brass)
    if kind == "a":
        # bow in the left hand: a curved stave and a string, in the figure's own space
        cu = bpy.data.curves.new("bow", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.016; sp = cu.splines.new("NURBS"); P = [(-0.0, 0.17, 0.66), (0, 0.03, 0.52), (0, -0.02, 0.2), (0, 0.0, 0.0), (0, -0.02, -0.2), (0, 0.03, -0.52), (0, 0.17, -0.66)]; sp.points.add(len(P) - 1); [setattr(sp.points[i], "co", (*p, 1)) for i, p in enumerate(P)]; sp.use_endpoint_u = True; bow = link(bpy.data.objects.new("bow", cu)); cu.materials.append(wood); bow.parent = f.a; bow.location = (0.1, -0.62, 1.33); bow.rotation_euler = (0, rad(28), 0)
        def rod(p, q, r, m): d = M.Vector(q) - M.Vector(p); o = solid("tube", (0, 0, 0), (r, r, d.length / 2), radius=1, vertices=8); o.location = (M.Vector(p) + d / 2); o.rotation_euler = d.to_track_quat("Z", "Y").to_euler(); o.data.materials.append(m); o.parent = f.a; return o
        R = M.Euler((0, rad(28), 0)).to_matrix(); c0 = M.Vector((0.1, -0.62, 1.33)); top, low, nock = c0 + R @ M.Vector((0, 0.16, 0.64)), c0 + R @ M.Vector((0, 0.16, -0.64)), M.Vector((-0.06, -0.12, 1.36)); [rod(p, nock, 0.004, cream) for p in (top, low)]; rod(nock, c0 + M.Vector((0.03, -0.22, 0)), 0.007, cream); reach(f, "L", tuple(c0 + M.Vector((0.0, 0.03, 0)))); reach(f, "R", tuple(nock + M.Vector((-0.02, 0.02, 0))))
        q = solid("tube", (-0.1, 0.24, 1.22), (0.055, 0.055, 0.24), rot=(0, 24, 0), radius=1); f.on("chest", q, leather); [f.on("chest", solid("ball", (-0.0 + i * 0.022, 0.24 + 0.02 * (i % 2), 1.47), (0.012, 0.022, 0.05)), cream) for i in range(-1, 3)]
    else:
        dr = [solid("tube", (0, -0.33, 1.02), (0.25, 0.25, 0.19), rot=(12, 0, 0), radius=1, vertices=40), solid("tube", (0, -0.37, 1.21), (0.243, 0.243, 0.012), rot=(12, 0, 0), radius=1, vertices=40)]; f.on("belly", dr[0], oc); f.on("belly", dr[1], cream); [f.on("belly", solid("ring", (0, -0.33 - 0.04 * s, 1.02 + 0.185 * s), (1, 1, 1.3), rot=(12, 0, 0), major_radius=0.255, minor_radius=0.017), brass) for s in (-1, 1)]
        for i in range(10): a = i / 10 * 2 * pi; f.on("belly", solid("box", (0.258 * cos(a), -0.33 + 0.258 * sin(a), 1.02 + 0.055 * sin(a)), (0.008, 0.008, 0.17), rot=(12, 30 if i % 2 else -30, math.degrees(a))), cream)
        for s, k in ((1, "L"), (-1, "R")): f.on("hand" + k, join([solid("tube", (s * 0.405, -0.26, 0.79), (0.012, 0.012, 0.2), rot=(90, 0, 0), radius=1), solid("ball", (s * 0.405, -0.47, 0.79), (0.034,) * 3)], "stick"), wood)
if card:
    # a portrait: chest and face, low light from the side
    bpy.data.objects["sun"].rotation_euler = M.Vector((0.8, -0.75, 0.75)).to_track_quat("Z", "Y").to_euler(); camera(6, 1.02, 0.85, mid=1.42)
    if kind == "a": f.pose(turn=34, legL=(-14, 0, 0), chest=(0, 0, -16), head=(2, 0, -14), armL=(-70, 10, 0), foreL=(-20, 0, 0), armR=(-60, 20, 0), foreR=(-80, 0, 0))
    else: f.pose(turn=-14, chest=(2, 0, 6), head=(-4, 4, 12), armL=(-28, -10, 0), foreL=(-104, 0, -22), armR=(-36, 14, 0), foreR=(-72, 0, 22))
    render(f"{out}-{kind}.png", 512, 616, 64, 4); raise SystemExit
camera(58, 1.95, 1.7, mid=0.9)
FALL = [dict(up=0.0, pitch=-8, chest=(-22, 0, 12), head=(-30, 10, 0), armL=(-70, -60, 0), armR=(-40, 70, 0), foreL=(-30, 0, 0), foreR=(-20, 0, 0), legL=(-20, -8, 0), shinL=(30, 0, 0), legR=(10, 8, 0), shinR=(25, 0, 0)),
  dict(up=-0.22, pitch=-18, roll=8, chest=(-12, 8, -14), head=(-20, -14, 0), armL=(-120, -40, 0), armR=(-60, 80, 0), foreL=(-30, 0, 0), foreR=(-40, 0, 0), legL=(-60, -8, 0), shinL=(92, 0, 0), legR=(-20, 12, 0), shinR=(80, 0, 0)),
  dict(up=0.12, back=0.0, pitch=-62, roll=-10, chest=(10, 0, 10), head=(20, 0, 0), armL=(-80, -50, 0), armR=(-100, 60, 0), foreL=(-20, 0, 0), foreR=(-30, 0, 0), legL=(-50, -10, 0), shinL=(50, 0, 0), legR=(-25, 14, 0), shinR=(60, 0, 0)),
  dict(up=0.13, back=0.0, pitch=-88, roll=16, chest=(4, 0, 10), head=(6, 25, 0), armL=(-10, -80, 0), armR=(-20, 70, 0), foreL=(-60, 0, 0), foreR=(-25, 0, 0), legL=(-22, -16, 0), shinL=(40, 0, 0), legR=(-6, 16, 0), shinR=(14, 0, 0))]
for i in frames:
    if i > 7: sc.camera.data.ortho_scale = 2.8; f.pose(turn=[20, -30, 50][k], **FALL[i - 8]); render(f"{out}/{kind}-{i}.png", 256, 288, 40, 4); continue
    p = i / 8
    if not ours and kind in "thq":
        q = run(p, lean=[8, 6, 24][k], arms="swing", wide=8, wild=0.2, seed=k * 1.3); u = q.pop("up"); a = p * 2 * pi
        if kind == "t": q["armL"] = (-58, 18, 0); q["foreL"] = (-70, 0, 0); q["armR"] = (-58, -18, 0); q["foreR"] = (-70, 0, 0)
        if kind == "h": q["armR"] = (-92 + 10 * sin(a), 26, 0); q["foreR"] = (-46, 0, 0); q["armL"] = (-30 + 10 * sin(a), -30, 0); q["foreL"] = (-60, 0, 0)
        if kind != "q": [q.__setitem__(n, tuple(c * 0.75 for c in q[n])) for n in ("legL", "legR", "shinL", "shinR")]
        f.pose(up=u, **q)
    elif not ours: q = run(p, lean=12, arms="swing", wide=8, wild=0.3, seed=k * 1.3); u = q.pop("up"); q["armR"] = (-20 + 10 * sin(p * 2 * pi), 14, 0); q["foreR"] = (-74, 0, 0); [q.__setitem__(n, tuple(c * 0.7 for c in q[n])) for n in ("legL", "legR", "shinL", "shinR")]; f.pose(up=u, **q)
    elif kind == "a": f.pose(turn=180, up=-0.03, legL=(-20, -12, 0), shinL=(18, 0, 0), legR=(18, 12, 0), shinR=(14, 0, 0), footR=(-12, 0, 0), chest=(4 - 3 * (i % 2), 0, -8), head=(-4, 0, 0), armL=(-75, 8, 0), foreL=(-14, 0, 0), armR=(-62, 24, 0), foreR=(-86, 0, 0))
    else: a = p * 2 * pi; f.pose(turn=180, legL=(-6, -10, 0), legR=(6, 10, 0), chest=(4, 0, 5 * sin(a)), head=(4 + 4 * sin(a * 2), 0, 0), armL=(-28, -10, 0), foreL=(-74 - 26 * sin(a), 0, -22), armR=(-28, 10, 0), foreR=(-74 + 26 * sin(a), 0, 22))
    render(f"{out}/{kind}{rank if ours and rank > 1 else ''}-{i}.png", 256, 288, 40, 4)
