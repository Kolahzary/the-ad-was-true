# thing.py OUT : what breaks in the cabins. fan-0 hangs on its wire, fan-1 tied with rope, fan-2 a big new one; each without blades, blades-1 blades-2 on their own; port-0 open and cracked, port-1 chewing gum, port-2 a new one
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../../../games/one-more-soldier/figures"); from fig import *
out = sys.argv[-1]
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.6, 0.6, 0.7, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
def lamp(at, e, c, size): l = link(bpy.data.objects.new("l", bpy.data.lights.new("l", "AREA"))); l.data.energy = e; l.data.color = c; l.data.size = size; l.location = at; l.rotation_euler = M.Vector(at).to_track_quat("Z", "Y").to_euler()
lamp((1.2, -1.2, 1.3), 42, (1, 0.8, 0.55), 0.6); lamp((-1.3, -1.5, 0.6), 14, (0.6, 0.72, 1), 1)
brass = stuff("brass", (0.95, 0.62, 0.18), (0.75, 0.45, 0.1), rough=0.22, metal=0.9, bump=0.05); iron = stuff("iron", (0.2, 0.19, 0.18), (0.24, 0.1, 0.05), scale=6, rough=0.6, metal=0.5); rust = stuff("rust", (0.34, 0.15, 0.07), (0.16, 0.08, 0.05), scale=7, rough=0.8); rope = stuff("rope", (0.72, 0.55, 0.3), (0.5, 0.36, 0.17), scale=40, bump=1)
gum = stuff("gum", (0.95, 0.35, 0.5), (0.85, 0.25, 0.4), scale=6, rough=0.35, bump=0.1); sea = stuff("sea", (0.06, 0.2, 0.3), (0.02, 0.09, 0.16), scale=5, rough=0.1); night = stuff("night", (0.1, 0.17, 0.32), (0.06, 0.1, 0.22), scale=2, rough=0.08); red = stuff("red", (0.6, 0.08, 0.04), (0.45, 0.05, 0.03), rough=0.4); blade1 = stuff("blade", (0.45, 0.42, 0.38), (0.33, 0.2, 0.12), scale=5, rough=0.5, metal=0.4)
sets = {}
def add(k, o, m): o.data.materials.append(m); sets.setdefault(k, []).append(o); return o
def ring(k, at, R, t, m, rot=(90, 0, 0), sq=(1, 1, 1)): return add(k, solid("ring", at, sq, rot=rot, major_radius=R, minor_radius=t, major_segments=48), m)
def tube(k, at, size, m, rot=(0, 0, 0)): return add(k, solid("tube", at, size, rot=rot, radius=1, vertices=40, bev=0.004), m)
def cage(k, R, n, m, rim):
    ring(k, (0, -0.1, 0), R, rim, m); ring(k, (0, -0.1, 0), R * 0.62, 0.005, m)
    for i in range(n): a = 2 * pi * i / n; tube(k, (cos(a) * R / 2, -0.11, sin(a) * R / 2), (0.0045, 0.0045, R / 2), m, rot=(0, 90 - math.degrees(a), 0))
    tube(k, (0, -0.12, 0), (0.055, 0.055, 0.018), m, rot=(90, 0, 0)); tube(k, (0, 0.03, 0), (0.085, 0.085, 0.09), m, rot=(90, 0, 0))
def blades(k, n, R, m):
    for i in range(n): a = 2 * pi * i / n; o = solid("ball", (cos(a) * R * 0.55, -0.05, sin(a) * R * 0.55), (R * 0.45, 0.012, R * 0.24), rot=(24, -math.degrees(a), 0), segments=20, ring_count=12); add(k, o, m)
    tube(k, (0, -0.06, 0), (0.05, 0.05, 0.03), m, rot=(90, 0, 0))
cage("fan-0", 0.27, 10, rust, 0.014); cage("fan-1", 0.27, 10, rust, 0.014); cage("fan-2", 0.32, 16, brass, 0.02); blades("blades-1", 3, 0.24, blade1); blades("blades-2", 4, 0.29, red)
add("fan-1", solid("box", (0, 0.1, 0.0), (0.02, 0.02, 0.36)), iron)
for a in (-38, 38): ring("fan-1", (0.15 * (1 if a > 0 else -1), -0.08, 0.2), 0.055, 0.016, rope, rot=(0, a, 0)); tube("fan-1", (0.17 * (1 if a > 0 else -1), -0.06, 0.33), (0.012, 0.012, 0.13), rope, rot=(0, a * 0.4, 0))
add("fan-2", solid("box", (0, 0.08, -0.34), (0.05, 0.05, 0.05), bev=0.01), brass); add("fan-2", solid("box", (0, 0.08, -0.39), (0.17, 0.08, 0.018), bev=0.01), brass)
for i in range(8): a = i / 7; tube("fan-0", (-0.03 * sin(a * 6), 0, 0.28 + 0.2 * a), (0.007, 0.007, 0.03), iron, rot=(0, 14 * cos(a * 6), 0))
for i, (x, z, r) in enumerate(((0.1, -0.05, 24), (-0.07, 0.1, 150), (-0.04, -0.14, 262))): add("fan-0", solid("ball", (x, -0.05, z), (0.11, 0.012, 0.055), rot=(34, r, 0), segments=18, ring_count=10), blade1)
def port(k, m, water):
    ring(k, (0, 0, 0), 0.25, 0.045, m); tube(k, (0, 0.05, 0), (0.24, 0.24, 0.012), water, rot=(90, 0, 0)); [add(k, solid("ball", (cos(a) * 0.25, -0.045, sin(a) * 0.25), (0.017,) * 3, segments=10, ring_count=6), iron if m is rust else brass) for a in [2 * pi * i / 8 for i in range(8)]]
port("port-0", rust, sea); port("port-1", rust, night); port("port-2", brass, night)
# cracked glass: a star of white lines, and a hole
cr = stuff("crack", (0.85, 0.92, 0.95), rough=0.3); [tube("port-0", (0.05 + cos(a) * l / 2, 0.03, 0.04 + sin(a) * l / 2), (0.005, 0.005, l / 2), cr, rot=(0, 90 - math.degrees(a), 0)) for a, l in ((0.3, 0.15), (1.4, 0.16), (2.5, 0.22), (3.6, 0.24), (4.6, 0.22), (5.5, 0.18))]; add("port-0", solid("ball", (0.05, 0.03, 0.04), (0.06, 0.012, 0.05), segments=7, ring_count=5, smooth=False), stuff("hole", (0.01, 0.02, 0.03)))
[add("port-1", solid("ball", (x, -0.0, z), (a, 0.035, b), rot=(0, r, 0), segments=24, ring_count=14), gum) for x, z, a, b, r in ((0.05, 0.04, 0.1, 0.07, 20), (-0.03, 0.0, 0.08, 0.055, -30), (0.1, -0.03, 0.06, 0.07, 10), (0.02, 0.1, 0.05, 0.05, 0))]
ring("port-2", (0, -0.03, 0), 0.215, 0.014, brass); tube("port-2", (0.27, -0.04, 0), (0.02, 0.02, 0.05), brass, rot=(0, 90, 0))
camera(20, 1, 1, mid=0.0); sc.camera.location = (0, -8 * cos(rad(20)), 8 * sin(rad(20))); sc.camera.data.ortho_scale = 1.0
for k in sets:
    for q in sets: [setattr(o, "hide_render", q != k) for o in sets[q]]
    if k == "fan-0":
        for o in sets[k]:
            if o.location.z < 0.27: o.location = M.Matrix.Rotation(rad(24), 4, "Y") @ o.location + M.Vector((0.03, 0, -0.06)); o.rotation_euler.rotate_axis("Y", 0); o.rotation_euler = (M.Matrix.Rotation(rad(24), 3, "Y") @ o.rotation_euler.to_matrix()).to_euler()
    render(f"{out}/{k}.png", 200, 200, 40, 3)
