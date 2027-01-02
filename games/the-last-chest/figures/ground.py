# ground.py OUT PLACE W H SAMPLES THREADS : the land as one picture, seen by the camera of the game. bridge: summer, a brook that crosses the road under a stone bridge. snail: autumn. fork: snow
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")]; from fig import *; import random, numpy as np; from mathutils import noise as N; import road
out, PLACE, W, H, n, thr = sys.argv[-6], sys.argv[-5], *[int(x) for x in sys.argv[-4:]]; curve, CHEST = road.curve, road.CHEST[PLACE]; BROOK = road.BROOK.get(PLACE)
LOOK = dict(
    bridge=dict(grass=((0.2, 0.3, 0.085), (0.1, 0.19, 0.05)), earth=((0.2, 0.125, 0.07), (0.42, 0.285, 0.165)), rut=(0.47, 0.34, 0.205), paved=(0.3, 0.27, 0.235), tuft=[(0.27, 0.4, 0.1), (0.2, 0.34, 0.08), (0.36, 0.43, 0.13)], petal=[(0.95, 0.9, 0.8), (0.95, 0.6, 0.12), (0.8, 0.25, 0.3)], leaf=[(0.13, 0.27, 0.07), (0.19, 0.31, 0.08), (0.1, 0.23, 0.09)], square=(-0.3, 1.6, 3.3, 2.9)),
    snail=dict(grass=((0.36, 0.29, 0.085), (0.2, 0.19, 0.055)), earth=((0.2, 0.115, 0.065), (0.43, 0.275, 0.16)), rut=(0.48, 0.33, 0.2), paved=(0.3, 0.26, 0.22), tuft=[(0.47, 0.36, 0.1), (0.35, 0.31, 0.09), (0.55, 0.38, 0.12)], petal=[(0.85, 0.35, 0.06), (0.75, 0.16, 0.05), (0.9, 0.6, 0.1)], leaf=[(0.62, 0.22, 0.04), (0.7, 0.4, 0.06), (0.5, 0.1, 0.045)], square=(0.0, -0.9, 2.5, 1.9)),
    fork=dict(grass=((0.74, 0.79, 0.88), (0.58, 0.65, 0.78)), earth=((0.25, 0.2, 0.18), (0.5, 0.44, 0.41)), rut=(0.62, 0.59, 0.6), paved=(0.42, 0.42, 0.45), tuft=[(0.42, 0.4, 0.3), (0.33, 0.34, 0.28), (0.5, 0.45, 0.33)], petal=[], leaf=[(0.07, 0.17, 0.11), (0.09, 0.2, 0.12), (0.06, 0.14, 0.1)], square=(0.0, 1.5, 2.9, 2.5)),
)[PLACE]; WHITE = PLACE == "fork"; R = random.Random(11); rr = R.uniform
light(4.2, 0.6); bpy.data.objects["sun"].rotation_euler = M.Vector((-0.7, -0.35, 1.0)).to_track_quat("Z", "Y").to_euler()
E = rad(54); c = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); WAYS = [curve(w) for w in road.WAYS[PLACE]]; C = np.array([q for w in WAYS for q in w]); B = np.array(curve(BROOK, 40)) if BROOK else np.array([[999.0, 999.0, 0.0]]); DEEP = 0.5; UP = 1.7
def far(x, y, P=C): return float(np.min(np.hypot(x - P[:, 0], y - P[:, 1]) - P[:, 2]))
def square(x, y): a, b, rx, ry = LOOK["square"]; return math.hypot((x - CHEST[0] - a) / rx, (y - CHEST[1] - b) / ry) - 1
sc.camera = c; c.location = (0, UP - 50 * cos(E), 50 * sin(E)); c.rotation_euler = (pi / 2 - E, 0, 0); c.data.sensor_fit = "VERTICAL"; c.data.angle = rad(46); c.data.clip_end = 400
gx, gy = 760, 1100; bpy.ops.mesh.primitive_grid_add(x_subdivisions=gx, y_subdivisions=gy, size=1); g = bpy.context.object; g.scale = (50, 86, 1); bpy.ops.object.transform_apply(scale=True)
co = np.empty(len(g.data.vertices) * 3); g.data.vertices.foreach_get("co", co); co = co.reshape(-1, 3); co[:, 1] += 14
def dist(P):
    D = np.full(len(co), 1e9)
    for a, b, w in P: D = np.minimum(D, np.hypot(co[:, 0] - a, co[:, 1] - b) - w)
    return D
D, S = dist(np.array([q for w in road.WAYS[PLACE] for q in curve(w, 36)])), dist(B); col4 = np.ones((len(co), 4)); step = lambda q: (lambda u: u * u * (3 - 2 * u))(max(0.0, min(1.0, q)))
for i, (x, y, _) in enumerate(co):
    w1 = 0.16 * N.noise((x * 0.6, y * 0.6, 0)) + 0.08 * N.noise((x * 2.1, y * 2.1, 3)); d = D[i] + w1; up = step(d / 0.5); wet = S[i] + 0.7 * w1; low = 1 - step((wet + 0.12) / 0.5); sq = 1 - step((square(x, y) + 0.05 * N.noise((x * 2, y * 2, 4))) / 0.05 + 0.5)
    z = DEEP * up + 0.12 * N.noise((x * 0.3, y * 0.3, 5)) * up * (1 - sq) + 0.018 * N.noise((x * 1.7, y * 1.7, 1)) + 0.05 * max(0, 1 - abs(d - 0.45) / 0.3); z = z * (1 - low) - 0.62 * low; co[i, 2] = z
    rut = max(0, 1 - abs(abs(d + 1.25) - 0.0) / 0.32) * 0.6 + max(0, min(1, (-d - 0.5) * 0.9 + 0.9 * N.noise((x * 0.8, y * 0.8, 2)))) * 0.6
    col4[i, :3] = (1 - up, sq, min(1, rut)); col4[i, 3] = low
g.data.vertices.foreach_set("co", co.ravel()); g.data.update()
for name, k in (("way", 0), ("sq", 1), ("rut", 2), ("wet", 3)): a = g.data.attributes.new(name, "FLOAT", "POINT"); a.data.foreach_set("value", col4[:, k].astype("f"))
at0 = g.data.attributes.new("rest", "FLOAT_VECTOR", "POINT"); at0.data.foreach_set("vector", co.ravel())
m = stuff("earth", *LOOK["grass"], scale=0.5, rough=1, bump=0.7, fine=9); t = m.node_tree; NN, L = t.nodes, t.links; p = NN["Principled BSDF"]; o = p.inputs["Base Color"].links[0].from_socket
def mix(attr, a, b, k=1.0):
    at = NN.new("ShaderNodeAttribute"); at.attribute_name = attr; q = NN.new("ShaderNodeMath"); q.operation = "MULTIPLY"; q.inputs[1].default_value = k; L.new(at.outputs["Fac"], q.inputs[0]); x = NN.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(q.outputs[0], x.inputs["Factor"]); L.new(a, x.inputs[6])
    if isinstance(b, tuple): x.inputs[7].default_value = (*b, 1)
    else: L.new(b, x.inputs[7])
    return x.outputs[2]

earth = NN.new("ShaderNodeTexNoise"); earth.inputs["Scale"].default_value = 1.6; earth.inputs["Detail"].default_value = 9; earth.inputs["Roughness"].default_value = 0.68; ra = NN.new("ShaderNodeValToRGB"); ra.color_ramp.elements[0].position = 0.38; ra.color_ramp.elements[1].position = 0.64; ra.color_ramp.elements[0].color = (*LOOK["earth"][0], 1); ra.color_ramp.elements[1].color = (*LOOK["earth"][1], 1); L.new(NN["Attribute"].outputs["Vector"], earth.inputs["Vector"]); L.new(earth.outputs["Fac"], ra.inputs["Fac"])
o = mix("way", o, ra.outputs["Color"]); o = mix("rut", o, LOOK["rut"], 0.5); o = mix("sq", o, LOOK["paved"]); o = mix("wet", o, (0.16, 0.13, 0.08)); L.new(o, p.inputs["Base Color"]); g.data.materials.append(m); bpy.ops.object.shade_smooth()
# the water: a flat sheet a little below the banks
wa = bpy.data.materials.new("water"); wa.use_nodes = True; p = wa.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (0.03, 0.2, 0.28, 1); p.inputs["Roughness"].default_value = 0.12; no = wa.node_tree.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 3.2; no.inputs["Detail"].default_value = 4; no.inputs["Distortion"].default_value = 1.5; bu = wa.node_tree.nodes.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = 0.5; ge = wa.node_tree.nodes.new("ShaderNodeTexCoord"); wa.node_tree.links.new(ge.outputs["Object"], no.inputs["Vector"]); wa.node_tree.links.new(no.outputs["Fac"], bu.inputs["Height"]); wa.node_tree.links.new(bu.outputs["Normal"], p.inputs["Normal"])
v, f = [], []
for i in range(len(B) if BROOK else 0): a, b = B[max(0, i - 1)], B[min(len(B) - 1, i + 1)]; dx, dy = b[0] - a[0], b[1] - a[1]; q = math.hypot(dx, dy); w = B[i][2] + 0.35; v += [(B[i][0] - dy / q * w, B[i][1] + dx / q * w, -0.2), (B[i][0] + dy / q * w, B[i][1] - dx / q * w, -0.2)]; f += [(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2)] if i else []
if BROOK: me = bpy.data.meshes.new("w"); me.from_pydata(v, [], f); o = link(bpy.data.objects.new("w", me)); me.materials.append(wa)
rock = stuff("rock", (0.44, 0.42, 0.4), (0.27, 0.255, 0.25), scale=1.4, bump=0.6, fine=10); pave = [stuff(f"pave{i}", a, tuple(k * 0.72 for k in a), scale=2.2, bump=0.5, fine=14) for i, a in enumerate([(0.46, 0.42, 0.37), (0.4, 0.37, 0.34), (0.5, 0.45, 0.38)])]; wood = stuff("wood", (0.3, 0.17, 0.09), (0.17, 0.09, 0.05), scale=5, bump=0.7, fine=22)
def slab(x, y, z, rx, ry, rz, mat=rock, turn=None, worn=0.05, tilt=0.05):
    """a hewn stone: a box with its corners pushed about, its top a little smaller"""
    bm = bmesh.new()
    for a in (-1, 1):
        for b in (-1, 1):
            for h in (-1, 1): k = 1 if h < 0 else rr(0.8, 0.95); bm.verts.new((a * rx * k * rr(0.88, 1.05), b * ry * k * rr(0.88, 1.05), h * rz * rr(0.9, 1.04)))
            if R.random() < 0.5: bm.verts.new((a * rx * rr(0.7, 0.85), b * ry * rr(0.98, 1.08), rz * rr(0.2, 0.7)))
    h = bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"); me = bpy.data.meshes.new("slab"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("slab", me)); o.location = (x, y, z); o.rotation_euler = (rr(-tilt, tilt), rr(-tilt, tilt), rr(-0.3, 0.3) if turn is None else turn); b = o.modifiers.new("b", "BEVEL"); b.width = worn; b.segments = 2; b.limit_method = "ANGLE"; rest(o); q = (rr(0, 50), rr(0, 50), rr(0, 50))
    for v in o.data.attributes["rest"].data: v.vector = [v.vector[k] + q[k] for k in range(3)]
    o.data.materials.append(mat); return o
# the bridge: flagstones across the brook where the road goes over it, a low wall on both sides, a dark arch below
near = [i for i in range(len(C)) if abs(C[i][0] - 0.1) < 1.75 and C[i][1] < 0] if BROOK else []
for i in range(near[0], near[-1] + 1) if near else ():
    a, b = C[i - 1], C[i + 1]; dx, dy = b[0] - a[0], b[1] - a[1]; q = math.hypot(dx, dy); dx, dy = dx / q, dy / q; t = math.atan2(dy, dx); seg = math.hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1])
    if i % 2: continue
    k = 7; bend = (math.atan2(C[i + 2][1] - C[i][1], C[i + 2][0] - C[i][0]) - math.atan2(C[i][1] - C[i - 2][1], C[i][0] - C[i - 2][0])) / seg / 2
    wide = lambda u: seg * 2 * (1 - bend * u * C[i][2])
    for j in range(k): u = (j + 0.5) / k * 2 - 1; w = C[i][2] + 0.02; slab(C[i][0] - dy * u * w, C[i][1] + dx * u * w, -0.05, wide(u) * 0.505, w / k * 1.0, 0.1, R.choice(pave), turn=t + rr(-0.02, 0.02), worn=0.025, tilt=0.012)
    for s in (-1, 1): w = C[i][2] + 0.2; long = wide(s * 1.1); top = 0.42 if s < 0 else 0.62; slab(C[i][0] - dy * s * w, C[i][1] + dx * s * w, top / 2 - 0.3, long * 0.53, 0.2, top / 2 + 0.32, rock, turn=t, worn=0.05, tilt=0.02); slab(C[i][0] - dy * s * w, C[i][1] + dx * s * w, top + 0.05, long * 0.56, 0.27, 0.075, pave[2], turn=t, worn=0.03, tilt=0.015)
# paving on the square, in rings; stones along the road; stones and reeds at the brook
for r in range(1, 14):
    k = max(5, round(r * 5.2)); 
    for i in range(k):
        a = i / k * 2 * pi + r * 0.37; x, y = CHEST[0] + LOOK["square"][0] + cos(a) * r * 0.31, CHEST[1] + LOOK["square"][1] + sin(a) * r * 0.31
        if square(x, y) < 0.0 and far(x, y) > -0.35: slab(x, y, DEEP - 0.015, 0.15, 0.16, 0.055, R.choice(pave), turn=a + pi / 2, worn=0.03, tilt=0.03)
last = []
for i in range(0, 5200):
    x, y = rr(-9.5, 9.5), rr(-10, 26); d = far(x, y)
    if not 0.1 < d < 0.34 or far(x, y, B) < 0.6 or square(x, y) < 0.05 or any(math.hypot(x - a, y - b) < q for a, b, q in last): continue
    s = rr(0.12, 0.24); last.append((x, y, 0.42 if y < 12 else 0.7)); slab(x, y, 0.4, s * 1.3, s, s * 0.9)
for i in range(3000):
    x, y = rr(-4, 5), rr(-11, 24); d = far(x, y, B)
    if not -0.12 < d < 0.24 or far(x, y) < 0.5 or any(math.hypot(x - a, y - b) < q for a, b, q in last): continue
    s = rr(0.1, 0.22); last.append((x, y, 0.55)); slab(x, y, 0.08 if d < 0.05 else 0.3, s * 1.2, s, s * 0.8)
# grass: a few tufts, set many times
green = [stuff(f"g{i}", a, tuple(k * 0.55 for k in a), scale=4, bump=0) for i, a in enumerate(LOOK["tuft"])]; petal = [stuff(f"p{i}", a, a, bump=0) for i, a in enumerate(LOOK["petal"])]; tufts = []
for k in range(8):
    cu = bpy.data.curves.new("g", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.014; cu.bevel_resolution = 1; cu.materials.append(green[k % 3])
    for j in range(15): a, h = rr(0, 6.3), rr(0.16, 0.36); s = cu.splines.new("POLY"); s.points.add(2); [setattr(s.points[q], "co", (cos(a) * (0.04 + w * h), sin(a) * (0.04 + w * h), z * h, 1)) for q, (w, z) in enumerate(((0, 0), (0.2, 0.7), (0.55, 1)))]; [setattr(s.points[q], "radius", r) for q, r in enumerate((1, 0.7, 0.1))]
    tufts.append(cu)
def free(x, y, r=0.35): return far(x, y) > r and far(x, y, B) > 0.35 and square(x, y) > 0.03
for i in range(12000):
    x, y = rr(-16, 16), rr(-18, 46)
    if N.noise((x * 0.5, y * 0.5, 7)) + rr(-0.35, 0.35) < (0.3 if WHITE else 0.02) or not free(x, y): continue
    o = link(bpy.data.objects.new("t", R.choice(tufts))); s = rr(0.7, 1.35); o.location = (x, y, DEEP - 0.02); o.scale = (s, s, s); o.rotation_euler = (0, 0, rr(0, 6.3))
for i in range(0 if WHITE else 260 if PLACE == "bridge" else 1500):
    x, y = rr(-10, 10), rr(-11, 24)
    if N.noise((x * 0.4, y * 0.4, 17)) < 0.05 or not free(x, y): continue
    o = solid("ball", (x, y, DEEP + rr(0.16, 0.26)), (0.05, 0.05, 0.035), segments=7, ring_count=5); o.data.materials.append(R.choice(petal))
for i in range(900):
    x, y = rr(-9, 9), rr(-8, 40)
    if far(x, y) < -0.1 and far(x, y, B) > 0.4: s = rr(0.03, 0.085); slab(x, y, 0.02, s * 1.2, s, s * 0.7, rock, worn=0.01)
# trees and bushes at the rim, a fence along the far bank of the brook
leaf = [stuff(f"l{i}", a, tuple(k * 0.45 for k in a), scale=5, rough=0.9, bump=1.0, fine=16) for i, a in enumerate(LOOK["leaf"])]
def crown(x, y, z, r, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=(0, 0, 0)); o = bpy.context.object
    if o.name not in col.objects: link(o)
    s = rr(0, 99)
    for v in o.data.vertices: q = v.co.normalized(); k = 1 + 0.32 * N.noise(q * 1.7 + M.Vector((s, 0, 0))) + 0.22 * abs(N.noise(q * 5 + M.Vector((0, s, 0)))) + 0.12 * N.noise(q * 13 + M.Vector((0, 0, s))); v.co = q * k
    o.scale = (r, r, r * 0.85); o.location = (x, y, z); o.data.materials.append(mat); rest(o); bpy.ops.object.shade_smooth()
def tree(x, y, s):
    o = solid("tube", (x, y, DEEP + s * 0.7), (0.16 * s, 0.16 * s, 0.8 * s), radius=1, vertices=14); o.data.materials.append(wood); q = R.choice(leaf)
    for i in range(5): a = i * 1.26 + rr(0, 1); crown(x + cos(a) * 0.62 * s, y + sin(a) * 0.55 * s, DEEP + s * rr(1.5, 1.9), s * rr(0.6, 0.78), q)
    crown(x, y, DEEP + s * 2.35, s * 0.8, q)
def fir(x, y, s):
    """a fir with snow on its branches"""
    o = solid("tube", (x, y, DEEP + s * 0.3), (0.13 * s, 0.13 * s, 0.4 * s), radius=1, vertices=14); o.data.materials.append(wood); q = R.choice(leaf); snow = bpy.data.materials.get("snow") or stuff("snow", (0.9, 0.93, 1.0), (0.78, 0.84, 0.95), scale=3, bump=0.3)
    for j in range(5):
        e = j / 5; r = s * 0.95 * (1 - e * 0.82); z = DEEP + s * (0.55 + 0.5 * j)
        for m, k, up in ((q, 1.0, 0.0), (snow, 0.86, 0.075 * s)):
            bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=r * k, radius2=r * 0.12, depth=s * 0.72, location=(0, 0, 0)); o = bpy.context.object
            if o.name not in col.objects: link(o)
            t = rr(0, 9)
            for v in o.data.vertices: a = math.atan2(v.co.y, v.co.x); w = 1 + 0.13 * sin(a * 9 + t) + 0.07 * sin(a * 5 + t * 3); v.co.x *= w; v.co.y *= w; v.co.z -= 0.1 * s * (w - 1)
            o.location = (x, y, z + up); o.data.materials.append(m); rest(o); bpy.ops.object.shade_smooth()
MORE = {"bridge": (), "snail": ((-1.9, 21, 1.1), (1.5, 24, 1.3), (5.2, 22, 1.2), (-2.2, 26, 1.2), (8.6, 9, 1.2), (8.8, 4, 1.1), (8.3, -4, 1.2), (-8.8, 2, 1.2), (-8.6, 8, 1.2), (-7.6, -6, 1.2), (4.8, -9.5, 1.2), (-4.6, -9.6, 1.2), (0.3, -9.4, 1.0), (7.4, 16, 1.2)), "fork": ((0.1, 20.3, 0.9), (-5.4, 23.5, 1.2), (5.6, 24, 1.2), (-8.0, 2, 1.1), (8.0, 4, 1.1), (-7.9, 9, 1.1), (8.1, 11, 1.2), (-8.0, 17, 1.2), (0.0, -7.2, 1.0), (-6.2, -7.8, 1.2), (6.3, -7.6, 1.2), (-3.2, -9.2, 1.1), (3.4, -9.4, 1.2), (7.6, -3.6, 1.1), (-7.5, -4.2, 1.1))}[PLACE]
for x, y, s in ((-9.5, 31, 1.5), (-10.5, 25, 1.4), (3.6, 30, 1.5), (7, 33, 1.5), (0.1, 34, 1.3), (-8.5, 38, 1.5), (11.5, 14, 1.4), (12, 21, 1.4), (-6, -16, 1.3), (6.5, -15, 1.3), (-9.3, -6.6, 1.25), (-7.2, -9.0, 1.05), (7.9, -6.4, 1.2), (9.3, -3.0, 1.1), (8.0, 1.4, 0.95), (5.8, -9.6, 1.0), (-11, -1.6, 1.2), (-10.8, 5.5, 1.1), (-11.2, 12, 1.3), (-11.5, 19, 1.4), (2.9, 25.5, 1.2), (10.8, 5.6, 1.2), (2.6, -13, 1.1), (-3.5, -13.4, 1.2), *MORE):
    if PLACE == "bridge" or free(x, y, 0.95): (fir if WHITE else tree)(x, y, s)
for i in range(0 if WHITE else 26):
    x, y = rr(-10, 10), rr(-11, 24)
    if free(x, y, 1.3) and (abs(x) > 7 or y > 12 or y < -8): crown(x, y, DEEP + 0.12, rr(0.28, 0.5), R.choice(leaf))
for y in np.arange(9.6, 24, 1.15) if BROOK else ():
    b = B[np.argmin(np.abs(B[:, 1] - y))]; x = b[0] - 1.15; solid("box", (x, y, DEEP + 0.32), (0.05, 0.05, 0.38), bev=0.015).data.materials.append(wood)
    for z in (0.28, 0.52): solid("box", (x, y + 0.57, DEEP + z), (0.025, 0.6, 0.045), rot=(rr(-2, 2), 0, rr(-3, 3)), bev=0.01).data.materials.append(wood)
render(f"{out}/{PLACE}.png", W, H, n, thr)
