import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *; import random; from mathutils import noise as N
# what lies on the ground, seen from straight above: a fire, the same one burnt down, and two ponds. Each is 1 m in radius on a picture 2.8 m wide
out, n, thr = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1]); light(4.4, 0.8); camera(90, 2.8, 2.8, mid=0)
sc.camera.location = (0, 0, 8); sc.camera.rotation_euler = (0, 0, 0)
rock = [stuff(f"rock{i}", a, tuple(k * 0.55 for k in a), scale=2.4, bump=0.6, fine=9) for i, a in enumerate([(0.5, 0.45, 0.37), (0.4, 0.35, 0.28), (0.56, 0.5, 0.4)])]
def lump(x, y, z, r, m, flat=0.75, R=random, sub=2):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=r, location=(x, y, z)); o = bpy.context.object
    for v in o.data.vertices: v.co *= 0.78 + 0.44 * R.random()
    o.scale.z = flat; rest(o); o.data.materials.append(m); return o
def flat(R, wide, m, z=0.0, rough=0.12, wave=1.3, steps=96):
    """a round patch with an uneven rim"""
    off = R.uniform(0, 90); rim = lambda a: wide * (1 + rough * (N.noise((cos(a) * wave + off, sin(a) * wave, 0)) * 1.6 + 0.35 * N.noise((cos(a) * 5 + off, sin(a) * 5, 3))))
    me = bpy.data.meshes.new("patch"); pts = [(0, 0, 0)] + [(cos(a) * rim(a) * k / 12, sin(a) * rim(a) * k / 12, 0) for k in range(1, 13) for a in [i / steps * 2 * pi for i in range(steps)]]
    fs = [(0, 1 + i, 1 + (i + 1) % steps) for i in range(steps)] + [(1 + (k - 1) * steps + i, 1 + k * steps + i, 1 + k * steps + (i + 1) % steps, 1 + (k - 1) * steps + (i + 1) % steps) for k in range(1, 12) for i in range(steps)]
    me.from_pydata(pts, [], fs); o = link(bpy.data.objects.new("patch", me)); o.location.z = z; rest(o); me.materials.append(m); return o, rim
def hot(name, c, much):
    m = stuff(name, (0.12, 0.05, 0.03), (0.03, 0.02, 0.02), scale=6, bump=0.6, fine=20); p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Emission Color"].default_value = (*c, 1); p.inputs["Emission Strength"].default_value = much; return m
def clean():
    for o in list(col.objects):
        if o.type == "MESH": bpy.data.objects.remove(o)
def fire(burns):
    R = random.Random(4); rr = R.uniform
    flat(R, 0.96, stuff("soot", (0.075, 0.055, 0.045), (0.03, 0.024, 0.02), scale=5, bump=0.8) if burns else stuff("ash", (0.4, 0.38, 0.35), (0.16, 0.15, 0.14), scale=5, bump=0.8), rough=0.08)
    k = 0
    while k < 2 * pi - 0.1: r = rr(0.1, 0.165); lump(cos(k) * 1.0, sin(k) * 1.0, 0.05, r, R.choice(rock), R=R); k += r * 1.75
    coal = [hot("c1", (1, 0.13, 0.005), 2.2), hot("c2", (1, 0.3, 0.015), 3.2), hot("c3", (0.7, 0.05, 0.0), 1.2)] if burns else [stuff("dead", (0.2, 0.19, 0.18), (0.05, 0.05, 0.05), scale=9)]
    for i in range(230 if burns else 90): a, d = rr(0, 6.28), 0.86 * R.random() ** 0.6; lump(cos(a) * d, sin(a) * d, 0.03 + (0.16 * (1 - d) if burns else 0), rr(0.025, 0.07), R.choice(coal), R=R, sub=1)
    log = stuff("log", (0.17, 0.09, 0.045), (0.035, 0.022, 0.016), scale=6, bump=0.9, fine=16) if burns else stuff("charred", (0.07, 0.06, 0.055), (0.02, 0.018, 0.017), scale=6, bump=0.9, fine=16)
    for i in range(8 if burns else 5): a = i / (8 if burns else 5) * 2 * pi + rr(-0.2, 0.2); d = 0.42; o = solid("tube", (cos(a) * d, sin(a) * d, 0.15), (0.085, 0.085, rr(0.3, 0.42)), rot=(0, 78, math.degrees(a)), radius=1); o.data.materials.append(log)
def pond(seed):
    R = random.Random(seed); rr = R.uniform
    _, mud = flat(R, 1.07, stuff("mud", (0.36, 0.26, 0.14), (0.25, 0.18, 0.1), scale=3, bump=0.5, fine=8), rough=0.1)
    w = stuff("water", (0.05, 0.31, 0.4), (0.02, 0.17, 0.27), scale=1.1, rough=0.1, bump=0.3, fine=3); o, rim = flat(random.Random(seed), 0.94, w, z=0.02, rough=0.1);
    for i in range(80): a = rr(0, 6.28); d = rim(a) * rr(0.98, 1.1); lump(cos(a) * d, sin(a) * d, 0.02, rr(0.02, 0.045) * (2 if R.random() < 0.12 else 1), R.choice(rock), R=R)
for i, f in enumerate([lambda: fire(True), lambda: fire(False), lambda: pond(3), lambda: pond(8)]): f(); render(f"{out}/ground-{i}.png", 512, 512, n, thr); clean()
