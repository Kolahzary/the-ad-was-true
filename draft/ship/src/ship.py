# ship.py OUT W H : the old ship cut across, seen from her stern: deck with rail, two cabins on top of each other, the bilge. The evening, lamps are lit. Everything ours, no body in here.
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../../../games/one-more-soldier/figures"); from fig import *
from random import Random
out, W, H = sys.argv[-3], int(sys.argv[-2]), int(sys.argv[-1]); R = Random(4)
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.62, 0.8, 1); w.node_tree.nodes["Background"].inputs[1].default_value = 0.55
def paint(name, a, b, **k): return stuff(name, a, b, **k)
plank = [paint(f"pl{i}", tuple(c * q for c in (0.42, 0.26, 0.14)), tuple(c * q for c in (0.27, 0.155, 0.08)), scale=3 + i, rough=0.6, fine=40) for i, q in enumerate((0.8, 1.0, 1.15))]
wall = [paint(f"wa{i}", tuple(c * q for c in (0.36, 0.43, 0.36)), tuple(c * q for c in (0.25, 0.31, 0.26)), scale=2.5 + i, rough=0.7, fine=30) for i, q in enumerate((0.9, 1.0, 1.08))]
deck = [paint(f"de{i}", tuple(c * q for c in (0.5, 0.36, 0.22)), tuple(c * q for c in (0.36, 0.24, 0.14)), scale=3 + i, rough=0.7) for i, q in enumerate((0.9, 1.0, 1.1))]
rib = paint("rib", (0.2, 0.11, 0.055), (0.12, 0.065, 0.03), scale=5, rough=0.55); red = paint("red", (0.42, 0.08, 0.045), (0.26, 0.045, 0.025), scale=3, rough=0.5); blue = paint("blue", (0.05, 0.1, 0.15), (0.025, 0.055, 0.09), scale=3, rough=0.45); cream = paint("cream", (0.82, 0.74, 0.58), (0.62, 0.53, 0.38), scale=3)
brass = stuff("brass", (0.85, 0.55, 0.16), (0.6, 0.35, 0.08), rough=0.25, metal=1, bump=0.1); iron = stuff("iron", (0.12, 0.12, 0.13), rough=0.45, metal=0.8); linen = stuff("linen", (0.7, 0.66, 0.56), (0.55, 0.5, 0.4))
def box(at, size, m, rot=(0, 0, 0), bev=0.012): o = solid("box", at, size, rot=rot, bev=bev); o.data.materials.append(m); return o
def tube(at, size, m, rot=(0, 0, 0), **k): o = solid("tube", at, size, rot=rot, radius=1, vertices=k.pop("n", 32), **k); o.data.materials.append(m); return o
def ring(at, size, m, rot=(0, 0, 0), r=1, t=0.1): o = solid("ring", at, size, rot=rot, major_radius=r, minor_radius=t, major_segments=40); o.data.materials.append(m); return o
# measures in metres: the cut is at y = 0, the cabins go back to y = DEEP. Half the width of the hull at a height: a wide U
DEEP = 2.0; WIDE = 2.28; Z = [0.0, 2.0, 4.0]; BOT = -0.62
def half(z): return WIDE if z > 1.3 else WIDE - 0.1 * ((1.3 - z) / 1.3) ** 2 if z > 0 else (WIDE - 0.1) * max(0.0, 1 - (-z / 0.95) ** 2.2) ** 0.5
# hull: thick planks along the curve, cut open
pts = [(half(4.0 - 0.1 * i), 4.0 - 0.1 * i) for i in range(41)] + [((WIDE - 0.1) * math.cos(t) ** 0.75, -0.95 * math.sin(t) ** 1.1) for t in [rad(3.75 * i) for i in range(1, 25)]]
for (x0, a), (x1, b) in zip(pts, pts[1:]):
    n = math.hypot(x1 - x0, b - a); mid = (a + b) / 2
    for s in (-1, 1): nx, nz = (a - b) / n, (x1 - x0) / n; box((s * ((x0 + x1) / 2 + 0.07 * nx), DEEP / 2, mid + 0.07 * nz), (0.075, DEEP / 2, n / 2 + 0.012), blue if mid > 0.55 else red, rot=(0, s * math.degrees(math.atan2(x0 - x1, a - b)), 0), bev=0.006)
box((0, DEEP / 2, -1.08), (0.15, DEEP / 2, 0.1), rib)
box((0, DEEP + 0.03, -0.4), (1.9, 0.02, 0.4), rib)
# floors, cut edge in front is darker
for z in Z:
    n = 9
    for i in range(n): box((0, DEEP * (i + 0.5) / n, z - 0.05), (half(z) + (0.16 if z == 4 else 0), DEEP / n / 2 - 0.004, 0.045), R.choice(deck if z == 4 else plank))
    box((0, -0.03, z - 0.07), (half(z) + (0.2 if z == 4 else 0.02), 0.035, 0.075), rib)
    if z: [box((-1.7 + 0.85 * i, DEEP / 2, z - 0.19), (0.055, DEEP / 2, 0.07), rib) for i in range(5)]
# back walls: upright painted planks, a dark skirting
for z in Z[:2]:
    n = 22
    for i in range(n): x = -WIDE + 2 * WIDE * (i + 0.5) / n; box((x, DEEP + 0.04, z + 0.97), (WIDE / n - 0.004, 0.03, 0.97), R.choice(wall), bev=0.006)
    box((0, DEEP, z + 0.09), (WIDE, 0.03, 0.09), rib); box((0, DEEP, z + 1.0), (WIDE, 0.018, 0.022), rib)
    # ribs of the hull at the sides
    for s in (-1, 1):
        for y in (0.15, 1.0, 1.85): box((s * (half(z + 1) - 0.05), y, z + 0.95), (0.05, 0.05, 0.95), rib)
    # two bunks: frame and mattress are empty, whoever lies there comes as a picture of their own
    for x in (-1.47, 1.47):
        for q in (-1, 1): box((x + q * 0.66, 0.95, z + 0.26), (0.035, 0.9, 0.13), rib); [box((x + q * 0.66, y, z + 0.33), (0.045, 0.045, 0.33), rib) for y in (0.06, 1.86)]
        box((x, 1.9, z + 0.55), (0.69, 0.03, 0.36), rib, bev=0.03); box((x, 0.03, z + 0.24), (0.69, 0.03, 0.13), rib, bev=0.02); box((x, 0.95, z + 0.33), (0.62, 0.87, 0.06), linen, bev=0.05)
        o = solid("box", (x, 1.62, z + 0.5), (0.48, 0.2, 0.09), rot=(-20, 0, 0)); u = o.modifiers.new("s", "SUBSURF"); u.levels = u.render_levels = 3; o.data.materials.append(linen)
    # a lamp on the wall between, a shelf under it
    box((0, 1.0, z + 0.012), (0.62, 0.5, 0.008), stuff("rug", (0.4, 0.1, 0.07), (0.25, 0.06, 0.05), scale=12)); box((0, 1.0, z + 0.016), (0.5, 0.38, 0.008), stuff("rug2", (0.62, 0.45, 0.25), (0.45, 0.3, 0.15), scale=12))
    for x in (-0.78, 0.78): tube((x, 1.9, z + 1.5), (0.035, 0.035, 0.05), glow("lamp", (1, 0.66, 0.28), 14)); [tube((x, 1.9, z + 1.5 + q), (0.05, 0.05, 0.012), brass) for q in (-0.065, 0.065)]; l = link(bpy.data.objects.new("l", bpy.data.lights.new("l", "POINT"))); l.data.energy = 34; l.data.color = (1, 0.7, 0.4); l.data.shadow_soft_size = 0.12; l.location = (x, 1.45, z + 1.55)
# the bilge: coal, a barrel, a trunk
coal = stuff("coal", (0.03, 0.03, 0.033), (0.012, 0.012, 0.014), rough=0.3)
for i in range(130): x = R.uniform(-1.5, -0.2); solid("ball", (x, R.uniform(0.05, 1.2), -0.72 + R.uniform(0, 0.28) * (1 - abs(x + 0.85) / 0.8)), (0.06 + R.random() * 0.04,) * 3, segments=7, ring_count=5, smooth=False).data.materials.append(coal)
for x, m in ((0.5, plank[1]), (0.98, plank[0])): tube((x, 0.45, -0.47), (0.2, 0.2, 0.25), m, rot=(0, 0, 0)); [ring((x, 0.45, -0.47 + q), (1, 1, 1), iron, r=0.2, t=0.013) for q in (-0.16, 0.16)]
# on deck: rail, wheel, funnel's foot, lifebelt, coil of rope
for s in (-1, 1): [tube((s * 2.34, y, 4.3), (0.03, 0.03, 0.3), cream) for y in (0.05, 0.7, 1.35, 1.95)]; box((s * 2.34, 1.0, 4.62), (0.05, 1.0, 0.03), rib)
[tube((x, 1.97, 4.3), (0.03, 0.03, 0.3), cream) for x in (-1.8, -1.25, -0.7, 0.7, 1.25, 1.8)]; box((0, 1.97, 4.62), (2.34, 0.05, 0.03), rib); box((0, 1.97, 4.34), (2.34, 0.02, 0.018), rib)
tube((0, 1.5, 4.85), (0.4, 0.4, 0.85), red, n=48); tube((0, 1.5, 5.45), (0.41, 0.41, 0.13), cream, n=48); tube((0, 1.5, 5.72), (0.415, 0.415, 0.06), iron, n=48); tube((0, 1.5, 4.07), (0.5, 0.5, 0.07), iron, n=48)
ring((-1.55, 1.9, 4.38), (1, 1, 1), cream, rot=(90, 0, 0), r=0.17, t=0.05); ring((-1.55, 1.88, 4.38), (1, 1, 1), red, rot=(90, 0, 0), r=0.17, t=0.03); [ring((1.9, 1.5, 4.04 + 0.05 * i), (1, 1, 1), cream, r=0.17 - 0.012 * i, t=0.03) for i in range(4)]
# evening sun on the deck from the right, a cool edge from the left
l = link(bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))); l.data.energy = 2.6; l.data.color = (1, 0.74, 0.5); l.data.angle = 0.06; l.rotation_euler = M.Vector((0.8, -0.9, 0.9)).to_track_quat("Z", "Y").to_euler()
camera(20, 1, 1, mid=2.25); sc.camera.data.ortho_scale = max(H, W) / W * 4.95
render(f"{out}/ship.png", W, H, 48, 3)
