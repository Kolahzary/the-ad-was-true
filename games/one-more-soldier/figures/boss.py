import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fig import *
out, frames = sys.argv[-2], [int(x) for x in sys.argv[-1].split(",")]; light(5.2, 0.7)
f = Fig("b", stuff("skin", (0.33, 0.33, 0.24), (0.14, 0.14, 0.1), scale=8, rough=0.55, bump=0.6, fine=35), fat=1.9, level=2)
f.wear(stuff("leg", (0.06, 0.075, 0.11), (0.025, 0.03, 0.05), holes=0.22), lambda v: 0.22 < v.z < 1.0 and abs(v.x) < 0.3, out=0.03, fold=0.05, scale=0.12); f.wear(stuff("boot", (0.09, 0.06, 0.04)), lambda v: v.z < 0.16, out=0.02)
iron = stuff("iron", (0.35, 0.35, 0.34), (0.22, 0.12, 0.06), rough=0.45, metal=0.8, scale=7); strap = stuff("strap", (0.1, 0.055, 0.03), rough=0.6); mint = stuff("mint", (0.03, 0.5, 0.33), (0.02, 0.34, 0.22), rough=0.3, metal=0.5, coat=0.4); steel = stuff("steel", (0.55, 0.6, 0.6), (0.3, 0.33, 0.34), rough=0.25, metal=0.9)
for s, k in ((1, "L"), (-1, "R")):
    o = solid("ball", (s * 0.235, 0.015, 1.37), (0.125, 0.13, 0.1), rot=(0, s * 28, 0), segments=32, ring_count=16); f.on("arm" + k, o, iron)
    for a in range(5): f.on("arm" + k, solid("ball", (s * (0.235 + 0.1 * cos(a * 1.05 - 2.1) * 0.75), 0.015 + 0.11 * sin(a * 1.05 - 2.1), 1.43 - 0.03 * (a % 2)), (0.014,) * 3), steel)
    f.on("head", solid("ball", (s * 0.031, -0.118, 1.572), (0.0135,) * 3), glow("eye", (1, 0.55, 0.05), 9))
f.on("belly", solid("ring", (0, 0.0, 1.0), (1.05, 0.95, 1.6), major_radius=0.17, minor_radius=0.024), strap)

orange = stuff("hivis", (0.95, 0.24, 0.01), (0.6, 0.13, 0.01), rough=0.6, holes=0.16); pale = stuff("pale", (0.85, 0.82, 0.7), (0.6, 0.57, 0.48), rough=0.35); red = stuff("red", (0.62, 0.02, 0.015), (0.4, 0.015, 0.01), rough=0.4)
f.wear(orange, lambda v: 0.98 < v.z < 1.42 and abs(v.x) < 0.2, out=0.045, fold=0.022, scale=0.16, soft=45); 
for z, w in ((1.08, 1.0), (1.2, 1.12)): f.on("belly" if z < 1.15 else "chest", solid("ring", (0, -0.01, z), (w * 1.08, w * 0.98, 1.5), major_radius=0.215, minor_radius=0.016), pale)
bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.135, radius2=0.03, depth=0.42, location=(0, -0.03, 1.86)); c = bpy.context.object; bpy.ops.object.shade_smooth(); rest(c); f.on("head", c, stuff("cone", (0.95, 0.2, 0.01), (0.7, 0.13, 0.01), rough=0.45)); f.on("head", solid("tube", (0, -0.03, 1.86), (0.092, 0.092, 0.05), radius=1), pale); f.on("head", solid("box", (0, -0.03, 1.655), (0.17, 0.17, 0.014), bev=0.02), c.data.materials[0])
for i in range(7): f.on("hips", solid("box", (-0.3 + i * 0.1, -0.235, 0.93), (0.05, 0.018, 0.075), bev=0.004), red if i % 2 else pale)
for s in (-1, 1): f.on("hips", solid("tube", (s * 0.3, -0.15, 0.96), (0.012, 0.012, 0.1), rot=(70, 0, 0), radius=1), steel)
hx, hy, hz = -0.405, -0.1, 0.79; L = 1.35
sg = [(solid("tube", (hx, hy - L / 2 + 0.25, hz), (0.02, 0.02, L / 2), rot=(90, 0, 0), radius=1), steel), (solid("tube", (hx, hy - L + 0.1, hz - 0.03), (0.3, 0.3, 0.012), rot=(0, 0, 22.5), radius=1, vertices=8, smooth=False), pale), (solid("tube", (hx, hy - L + 0.1, hz - 0.034), (0.27, 0.27, 0.013), rot=(0, 0, 22.5), radius=1, vertices=8, smooth=False), red)]
for o, m in sg: f.on("handR", o, m)
f.on("handL", solid("ball", (0.43, -0.12, 0.66), (0.15,) * 3, segments=32, ring_count=20), iron)
camera(32, 2.4, 2.4, mid=1.12)
for i in frames:
    if i < 8:
        a = i / 8 * 2 * pi; f.pose(up=-0.03 + 0.025 * cos(2 * a), side=0.035 * sin(a), hips=(8, 5 * sin(a), 6 * sin(a)), belly=(7, 0, 0), chest=(10, -5 * sin(a), -8 * sin(a)), neck=(-4, 0, 0), head=(-14, 6 * sin(a), 5), legL=(-14 - 25 * sin(a), -10, 0), shinL=(22 + 26 * max(0, cos(a)), 0, 0), legR=(-14 + 25 * sin(a), 10, 0), shinR=(22 + 26 * max(0, -cos(a)), 0, 0), armR=(-6 + 6 * sin(a), 34, 0), foreR=(-84 + 5 * sin(a), 0, 0), handR=(-14, 0, 34), armL=(-8 - 16 * sin(a), -18, 0), foreL=(-30, 0, 0))
    else:
        b = i - 8; f.pose(up=[0.03, 0, -0.12][b], hips=([-4, 8, 22][b], 0, [-12, 0, 14][b]), belly=([-8, 8, 20][b], 0, 0), chest=([-14, 8, 24][b], 0, [-20, 0, 18][b]), head=(-12, 0, 0), legL=([-16, -30, -52][b], -10, 0), shinL=([20, 32, 62][b], 0, 0), legR=(14, 10, 0), shinR=(22, 0, 0), armR=([-160, -110, -62][b], 14, 0), foreR=([-40, -24, -8][b], 0, 0), handR=([0, 30, 52][b], 0, 0), armL=(-20, -34, 0), foreL=(-46, 0, 0))
    render(f"{out}/boss-{i}.png", 448, 448, 40, 4)
