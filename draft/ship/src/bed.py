# bed.py OUT KIND STATES : somebody of ours in a bunk, seen from its foot. s stoker, c cook, g girl, b boy, f fisher, m mate. 0 sleeps, 1 too hot, 2 wet and cold, 3 can't sleep for the noise
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../../../games/one-more-soldier/figures"); import fig; from fig import *
out, kind, states = sys.argv[-3], sys.argv[-2], [int(x) for x in sys.argv[-1].split(",")]
lady = kind in "gm"
if lady: fig.src = bpy.data.objects["GEO-body_female_realistic"]; fig.src.location = (0, 0, 0)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.6, 0.85, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.5
def lamp(at, e, c, size): l = link(bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))); l.data.energy = e; l.data.color = c; l.data.size = size; l.location = at; l.rotation_euler = (M.Vector(at) - M.Vector((0, 1.1, 0.7))).to_track_quat("Z", "Y").to_euler()
lamp((1.3, -0.6, 2.6), 95, (1, 0.8, 0.55), 0.5); lamp((-1.6, -1.2, 1.6), 22, (0.55, 0.7, 1), 1.2)
SKIN = dict(s=((0.6, 0.36, 0.25), (0.46, 0.25, 0.17)), c=((0.74, 0.48, 0.38), (0.62, 0.36, 0.28)), g=((0.42, 0.24, 0.15), (0.33, 0.18, 0.11)), b=((0.76, 0.53, 0.42), (0.64, 0.41, 0.31)), f=((0.62, 0.38, 0.27), (0.48, 0.27, 0.18)), m=((0.2, 0.11, 0.07), (0.14, 0.075, 0.05)))
SHIRT = dict(s=((0.55, 0.53, 0.48), (0.3, 0.28, 0.25)), c=((0.85, 0.83, 0.78), (0.62, 0.6, 0.55)), g=((0.75, 0.2, 0.12), (0.5, 0.11, 0.07)), b=((0.25, 0.45, 0.7), (0.14, 0.27, 0.46)), f=((0.8, 0.55, 0.06), (0.58, 0.36, 0.03)), m=((0.1, 0.16, 0.34), (0.05, 0.09, 0.2)))
WOOL = dict(s=((0.34, 0.08, 0.05), (0.2, 0.04, 0.03)), c=((0.25, 0.33, 0.2), (0.15, 0.2, 0.12)), g=((0.12, 0.33, 0.36), (0.06, 0.19, 0.22)), b=((0.55, 0.4, 0.16), (0.37, 0.25, 0.09)), f=((0.2, 0.26, 0.42), (0.11, 0.15, 0.27)), m=((0.45, 0.14, 0.24), (0.28, 0.07, 0.13)))
f = Fig("f", stuff("skin", *SKIN[kind], rough=0.5), fat=dict(s=0.9, c=1.5, g=0, b=0, f=0.5, m=0.3)[kind])
f.wear(stuff("shirt", *SHIRT[kind]), lambda v: 0.85 < v.z < (1.42 if kind != "s" else 1.36) and abs(v.x) < (0.19 if kind == "s" else 0.3 if kind in "cm" else 0.36), out=0.016, fold=0.04, scale=0.1)
f.wear(stuff("legs", (0.3, 0.28, 0.25)), lambda v: 0.1 < v.z < 0.97 and abs(v.x) < 0.3, out=0.016, fold=0.03, scale=0.11)
def hair(c, b, size, at=(0, 0.0, 1.615), cut=-0.02, mat=None):
    o = solid("ball", at, size, segments=32, ring_count=20); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < cut - 0.55 * max(0, v.co.y) and v.co.y < 0.06 or v.co.y < -0.06 and v.co.z < 0.045], context="VERTS"); bm.to_mesh(o.data); bm.free(); t = o.modifiers.new("t", "SOLIDIFY"); t.thickness = 0.012
    return f.on("head", o, mat or stuff("hair", c, b, scale=24, bump=1, fine=90))
def ball(at, size, mat): f.on("head", solid("ball", at, size, segments=20, ring_count=12), mat)
if kind == "s": soot = stuff("soot", (0.06, 0.055, 0.05)); hair((0.05, 0.035, 0.025), (0.02, 0.015, 0.01), (0.1, 0.124, 0.1)); [f.on("head", solid("ball", (x, -0.15, 1.523), (0.03, 0.012, 0.011), rot=(0, 20 if x > 0 else -20, 0), segments=20, ring_count=12), stuff("beard", (0.05, 0.035, 0.025), scale=30)) for x in (-0.024, 0.024)]
if kind == "c": cap = stuff("cap", (0.9, 0.88, 0.82), (0.7, 0.68, 0.62)); hair(None, None, (0.114, 0.136, 0.1), cut=0.0, mat=cap); ball((0.0, 0.05, 1.73), (0.13, 0.12, 0.06), cap); gray = stuff("m", (0.5, 0.4, 0.3), (0.35, 0.26, 0.18), scale=30); [f.on("head", solid("ball", (x, -0.148, 1.524), (0.034, 0.014, 0.014), rot=(0, 18 if x > 0 else -18, 0), segments=20, ring_count=12), gray) for x in (-0.026, 0.026)]
if kind == "g": h = stuff("hair", (0.05, 0.025, 0.015), (0.02, 0.01, 0.007), scale=24, bump=1); hair(None, None, (0.1, 0.119, 0.104), at=(0, 0.004, 1.582), cut=-0.03, mat=h); [ball((s * 0.098, 0.02, 1.53), (0.036, 0.036, 0.04), h) for s in (-1, 1)]; [ball((s * 0.112, 0.0, 1.47), (0.03, 0.03, 0.045), h) for s in (-1, 1)]; [ball((x, -0.088 + abs(x) * 0.5, 1.632 - abs(x) * 0.25), (0.034, 0.026, 0.024), h) for x in (-0.06, -0.022, 0.022, 0.06)]
if kind == "b": hair((0.62, 0.34, 0.1), (0.42, 0.2, 0.05), (0.108, 0.132, 0.108)); [ball((x, -0.1, 1.69 + 0.01 * i), (0.035, 0.04, 0.022), stuff("lock", (0.62, 0.34, 0.1), (0.42, 0.2, 0.05), scale=24)) for i, x in enumerate((-0.04, 0.0, 0.045))]
if kind == "f": h = stuff("hair", (0.75, 0.74, 0.7), (0.5, 0.48, 0.45), scale=24, bump=1); hair(None, None, (0.102, 0.126, 0.1), cut=0.01, mat=h); ball((0, -0.09, 1.49), (0.075, 0.05, 0.06), h); [ball((s * 0.07, -0.06, 1.53), (0.03, 0.05, 0.05), h) for s in (-1, 1)]
if kind == "m": hair((0.02, 0.015, 0.012), (0.01, 0.008, 0.006), (0.099, 0.118, 0.104), at=(0, 0.004, 1.582), cut=-0.03); ball((0, 0.06, 1.69), (0.06, 0.06, 0.06), stuff("bun", (0.02, 0.015, 0.012), scale=24, bump=1)); f.on("head", solid("ring", (0, -0.005, 1.61), (1, 1.2, 2.2), major_radius=0.1, minor_radius=0.011, major_segments=36), stuff("band", (0.85, 0.5, 0.08), (0.7, 0.36, 0.04)))
EYE = (0.033, -0.122, 1.574) if not lady else (0.033, -0.12, 1.534)
white = stuff("white", (0.9, 0.88, 0.84), rough=0.25, bump=0); iris = stuff("iris", dict(s=(0.05, 0.16, 0.3), b=(0.08, 0.28, 0.12), f=(0.05, 0.2, 0.35)).get(kind, (0.12, 0.05, 0.02)), rough=0.2, bump=0); black = stuff("black", (0.01, 0.008, 0.008), rough=0.3, bump=0)
lid = stuff("lid", *[[c * 0.9 for c in q] for q in SKIN[kind]], rough=0.5); brow = stuff("brow", dict(b=(0.45, 0.22, 0.06), f=(0.7, 0.68, 0.64), c=(0.35, 0.26, 0.18)).get(kind, (0.02, 0.012, 0.01)), scale=30); dark = stuff("mouth", (0.16, 0.02, 0.02), rough=0.5, bump=0)
open_, shut, BROW = [], [], []
for q in (-1, 1):
    x, y, z = EYE[0] * q, EYE[1], EYE[2]
    def put(l, o, m): f.on("head", o, m); l.append(o)
    put(open_, solid("ball", (x, y, z), (0.0165,) * 3, segments=20, ring_count=12), white); put(open_, solid("ball", (x - 0.001 * q, y - 0.0105, z - 0.001), (0.0085, 0.0072, 0.0085), segments=16, ring_count=10), iris); put(open_, solid("ball", (x - 0.001 * q, y - 0.0145, z - 0.001), (0.0045, 0.0042, 0.0045), segments=12, ring_count=8), black)
    put(shut, solid("ball", (x, y, z), (0.018, 0.0172, 0.016), segments=20, ring_count=12), lid); c = solid("ring", (x, y - 0.006, z - 0.003), (1, 1, 0.8), rot=(62, 0, 0), major_radius=0.0155, minor_radius=0.0026, major_segments=24); put(shut, c, black)
    e = solid("ball", (x * 1.08, y - 0.02, z + 0.034), (0.022, 0.008, 0.0062), segments=14, ring_count=8); put(BROW, e, brow)
mouths = [solid("ball", (0, EYE[1] - 0.024, EYE[2] - 0.066), (0.02, 0.012, 0.013), segments=16, ring_count=10), solid("ball", (0, EYE[1] - 0.024, EYE[2] - 0.066), (0.014, 0.01, 0.005), segments=16, ring_count=10)]; [f.on("head", m, dark) for m in mouths]
def face(s):
    for o in open_: o.hide_render = s == 0
    for o in shut: o.hide_render = s != 0
    for o, q in zip(BROW, (-1, 1)): o.rotation_euler = (0, 0, 0); o.delta_rotation_euler = (0, rad(q * (4, 20, 24, -20)[s]), 0)
    mouths[0].hide_render = not (s in (1, 2) or s == 0 and kind == "c"); mouths[1].hide_render = s != 3
    ramp = [n for n in f.body.data.materials[0].node_tree.nodes if n.type == "VALTORGB"][0].color_ramp; t = {1: (1.22, 0.8, 0.74), 2: (0.84, 0.95, 1.12)}.get(s, (1, 1, 1))
    for i, c in enumerate((SKIN[kind][1], SKIN[kind][0])): ramp.elements[i].color = (*[min(1, a * b) for a, b in zip(c, t)], 1)
linen = stuff("linen", (0.82, 0.78, 0.68), (0.66, 0.61, 0.5), scale=5); wool = stuff("wool", *WOOL[kind], scale=14, bump=0.6, fine=130)
bed = [solid("box", (0, 0.95, 0.4), (0.43, 0.93, 0.07), bev=0.05)]; bed[0].data.materials.append(linen)
def pillow(at, size, rot):
    o = solid("box", at, size, rot=rot); s = o.modifiers.new("s", "SUBSURF"); s.levels = s.render_levels = 3; t = bpy.data.textures.new("p", "CLOUDS"); t.noise_scale = 0.16; d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = 0.03; o.data.materials.append(linen); return o
bed.append(pillow((0, 1.68, 0.66), (0.44, 0.13, 0.27), (-32, 0, 0)))
def blanket(top, side=0.0, low=0.0):
    """falls onto whoever lies there, from the foot up to y = top"""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); nx, ny = 44, 60; W = 0.47; Z = []; body = [p for p in f.parts if p.visible_get()]
    for j in range(ny + 1):
        y = 0.0 + (top - 0.0) * j / ny; row = []
        for i in range(nx + 1):
            x = -W + 2 * W * i / nx + side; hit, p, *_ = sc.ray_cast(dg, M.Vector((x, y, 2.2)), M.Vector((0, 0, -1))); z = max(0.48, p.z + 0.02) if hit else 0.3
            if abs(x - side) > 0.43: z = 0.3 + low
            row.append(z)
        Z.append(row)
    top0 = [r[:] for r in Z]
    for n_ in range(9):
        if n_ in (3, 5, 7): Z = [[max(a, b + 0.004) for a, b in zip(r, q)] for r, q in zip(Z, top0)]
        Z = [[sum(Z[min(ny, max(0, j + a))][min(nx, max(0, i + b))] for a, b in ((0, 0), (0, 1), (0, -1), (1, 0), (-1, 0))) / 5 for i in range(nx + 1)] for j in range(ny + 1)]
    me = bpy.data.meshes.new("bl"); v = [(-W + 2 * W * i / nx + side, top * j / ny, max(Z[j][i], max(top0[max(0, min(ny, j + a))][max(0, min(nx, i + b))] for a in (-1, 0, 1) for b in (-1, 0, 1)) + 0.006) + 0.02) for j in range(ny + 1) for i in range(nx + 1)]; q = nx + 1; me.from_pydata(v, [], [(j * q + i, j * q + i + 1, (j + 1) * q + i + 1, (j + 1) * q + i) for j in range(ny) for i in range(nx)])
    o = link(bpy.data.objects.new("bl", me)); [setattr(p, "use_smooth", True) for p in me.polygons]; rest(o); o.data.materials.append(wool); t = bpy.data.textures.new("fo", "CLOUDS"); t.noise_scale = 0.2; d = o.modifiers.new("d", "DISPLACE"); d.texture = t; d.strength = 0.03; d.mid_level = 0.2; d.texture_coords = "LOCAL"; k = o.modifiers.new("k", "SOLIDIFY"); k.thickness = 0.018; return o
big = dict(s=1.5, c=1.52, g=1.72, b=1.74, f=1.5, m=1.55)[kind]; tall = dict(g=0.84, b=0.86, m=0.96).get(kind, 1)
camera(20, 1.5, 1.24, mid=0.96); sc.camera.data.ortho_scale = 1.66
if max(states) > 3:
    # the morning on deck: 4 carries a box, 5 learns from a book
    f.wear(stuff("boot", (0.1, 0.055, 0.03), rough=0.5), lambda v: v.z < 0.24, out=0.02, fold=0.006); f.wear(stuff("trousers", (0.1, 0.13, 0.19), (0.055, 0.075, 0.12)), lambda v: 0.16 < v.z < 0.99 and abs(v.x) < 0.3, out=0.026, fold=0.036, scale=0.11); [setattr(b, "hide_render", True) for b in bed]
    crate = [solid("box", (0, -0.36, 1.06), (0.21, 0.15, 0.14), bev=0.01)] + [solid("box", (0, -0.515, 1.06 + z), (0.215, 0.01, 0.022), bev=0.004) for z in (-0.11, 0.11)]; [o.data.materials.append(stuff("crate", (0.5, 0.32, 0.15), (0.34, 0.2, 0.08), scale=5)) for o in crate]
    book = [solid("box", (q * 0.085, -0.33, 1.2), (0.085, 0.11, 0.01), rot=(38, q * -12, 0), bev=0.004) for q in (-1, 1)]; [o.data.materials.append(stuff("paper", (0.9, 0.87, 0.76), (0.8, 0.76, 0.64), scale=20)) for o in book]; back = solid("box", (0, -0.322, 1.19), (0.18, 0.118, 0.006), rot=(38, 0, 0), bev=0.004); back.data.materials.append(stuff("cover", (0.55, 0.08, 0.05))); book.append(back)
    for o in crate + book: f.on("chest", o)
    for s in states:
        face(3 if s == 4 else 1); [setattr(o, "hide_render", s != 4) for o in crate]; [setattr(o, "hide_render", s != 5) for o in book]; mouths[0].hide_render = mouths[1].hide_render = True; [setattr(o, "delta_rotation_euler", (0, 0, 0)) for o in BROW]
        for i, c in enumerate((SKIN[kind][1], SKIN[kind][0])): [n for n in f.body.data.materials[0].node_tree.nodes if n.type == "VALTORGB"][0].color_ramp.elements[i].color = (*c, 1)
        P = dict(armL=(-38, -4, 0), armR=(-38, 4, 0), foreL=(-46, 0, -28), foreR=(-46, 0, 28), legL=(-6, -5, 0), legR=(4, 5, 0)) if s == 4 else dict(armL=(-26, -4, 0), armR=(-26, 4, 0), foreL=(-82, 0, -38), foreR=(-82, 0, 38), head=(14, 0, 0), legL=(-3, -4, 0), legR=(3, 4, 0))
        f.a.scale = (tall,) * 3; f.pose(turn=-16 if s == 4 else 14, up=0, **P); [setattr(f.a.pose.bones[b], "scale", (q,) * 3) for b, q in (("head", big * 0.92), ("handL", 1.15), ("handR", 1.15))]; bpy.context.view_layer.update(); sc.camera.data.ortho_scale = 2.1; sc.camera.location.z += 0.0; render(f"{out}/{kind}-{s}.png", 300, 440, 40, 3)
    raise SystemExit(0)
for s in states:
    P = dict(hips=(0, 0, 0), belly=(16, 0, 0), chest=(20, 0, 0), neck=(10, 0, 0), legL=(-10, -5, 0), legR=(-4, 6, 0), shinL=(14, 0, 0), shinR=(6, 0, 0))
    if s == 0: P.update(head=(8, 12, 6), armL=(-8, 4, 0), foreL=(-10, 0, 0), armR=(-8, -4, 0), foreR=(-10, 0, 0))
    if s == 1: P.update(head=(-6, -12, -10), armL=(10, -30, 0), foreL=(-30, -4, 0), armR=(-150, -30, 0), foreR=(-95, 0, 50), legL=(-50, -20, 0), shinL=(80, 0, 0))
    if s == 2: P.update(belly=(20, 0, 0), chest=(25, 0, 0), head=(0, 0, 0), armL=(-62, 10, 0), foreL=(-100, 0, -50), armR=(-62, -10, 0), foreR=(-100, 0, 50), legL=(-60, -3, 0), shinL=(95, 0, 0), legR=(-60, 3, 0), shinR=(95, 0, 0))
    if s == 3: P.update(head=(4, 0, 0), armL=(-130, -38, 0), foreL=(-118, 0, 30), armR=(-130, 38, 0), foreR=(-118, 0, -30))
    face(s); f.a.scale = (tall,) * 3; f.pose(pitch=-90, up=0.58, back=0.12 + (1 - tall) * 1.5, **P); [setattr(f.a.pose.bones[b], "scale", (q,) * 3) for b, q in (("head", big), ("handL", 1.15), ("handR", 1.15))]; bpy.context.view_layer.update()
    bl = blanket(dict([(0, 1.17), (1, 0.55), (2, 1.06), (3, 1.12)])[s] + (0.05 if tall < 1 else 0), side=0.06 if s == 1 else 0)
    render(f"{out}/{kind}-{s}.png", 400, 480, 40, 3); bpy.data.objects.remove(bl)
