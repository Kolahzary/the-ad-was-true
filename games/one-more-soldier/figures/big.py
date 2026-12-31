import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fig import *
out, frames = sys.argv[-2], [int(x) for x in sys.argv[-1].split(",")]; light(5.2, 0.7)
f = Fig("b", stuff("skin", (0.36, 0.3, 0.25), (0.15, 0.115, 0.1), scale=8, rough=0.55, bump=0.6, fine=35), fat=1.7, level=2)
f.wear(stuff("leg", (0.17, 0.065, 0.03), (0.07, 0.028, 0.015), holes=0.22), lambda v: 0.22 < v.z < 1.0 and abs(v.x) < 0.3, out=0.03, fold=0.05, scale=0.12); f.wear(stuff("boot", (0.09, 0.06, 0.04)), lambda v: v.z < 0.16, out=0.02)
iron = stuff("iron", (0.35, 0.35, 0.34), (0.22, 0.12, 0.06), rough=0.45, metal=0.8, scale=7); strap = stuff("strap", (0.1, 0.055, 0.03), rough=0.6); mint = stuff("mint", (0.03, 0.5, 0.33), (0.02, 0.34, 0.22), rough=0.3, metal=0.5, coat=0.4); steel = stuff("steel", (0.55, 0.6, 0.6), (0.3, 0.33, 0.34), rough=0.25, metal=0.9)
for s, k in ((1, "L"), (-1, "R")):
    o = solid("ball", (s * 0.235, 0.015, 1.37), (0.125, 0.13, 0.1), rot=(0, s * 28, 0), segments=32, ring_count=16); f.on("arm" + k, o, iron)
    for a in range(5): f.on("arm" + k, solid("ball", (s * (0.235 + 0.1 * cos(a * 1.05 - 2.1) * 0.75), 0.015 + 0.11 * sin(a * 1.05 - 2.1), 1.43 - 0.03 * (a % 2)), (0.014,) * 3), steel)
    f.on("head", solid("ball", (s * 0.031, -0.118, 1.572), (0.0135,) * 3), glow("eye", (1, 0.55, 0.05), 9))
f.on("belly", solid("ring", (0, 0.0, 1.0), (1.05, 0.95, 1.6), major_radius=0.17, minor_radius=0.024), strap)
P = []; M_ = []
for o, m in [(solid("box", (-0.2, 0, 0), (0.17, 0.085, 0.1), bev=0.03), mint), (solid("tube", (-0.02, 0, 0), (0.105, 0.105, 0.05), rot=(0, 90, 0), radius=1), mint), (solid("tube", (0.46, 0, 0), (0.095, 0.095, 0.03), rot=(0, 90, 0), radius=1), mint), (solid("tube", (-0.22, 0.02, -0.13), (0.1, 0.1, 0.075), rot=(90, 0, 0), radius=1), strap), (solid("box", (-0.2, 0, 0.125), (0.09, 0.018, 0.02), bev=0.01), steel)] + [(solid("tube", (0.27, 0.058 * cos(a * pi / 3), 0.058 * sin(a * pi / 3)), (0.02, 0.02, 0.3), rot=(0, 90, 0), radius=1), steel) for a in range(6)]: o.data.materials.append(m); P.append(o)
g = join(P, "gun"); g.parent = f.a; g.scale = (1.15,) * 3; g.location = (0.02, -0.4, 1.06); g.rotation_euler = (rad(-14), rad(-7), rad(6))
reach(f, "R", (-0.27, -0.33, 1.02)); reach(f, "L", (0.3, -0.36, 1.0)); 
if "gun" in out:
    for o in bpy.data.objects: o.hide_render = o.type == "MESH" and o != g
    camera(35, 1.3, 1.3, mid=1.05); f.pose(); render(f"{out}/loose.png", 256, 256, 40, 4); raise SystemExit
camera(30, 2.0, 2.0, mid=0.9)
for i in frames:
    a = i / 8 * 2 * pi; f.pose(up=-0.03 + 0.02 * cos(2 * a), side=0.03 * sin(a), hips=(10, 4 * sin(a), 5 * sin(a)), belly=(8, 0, 0), chest=(12, -4 * sin(a), -6 * sin(a)), neck=(-6, 0, 0), head=(-18, 5 * sin(a), 4), legL=(-14 - 24 * sin(a), -9, 0), shinL=(22 + 24 * max(0, cos(a)), 0, 0), legR=(-14 + 24 * sin(a), 9, 0), shinR=(22 + 24 * max(0, -cos(a)), 0, 0), armL=(-30, -24, 0), foreL=(-60, 0, 0), armR=(-30, 24, 0), foreR=(-60, 0, 0))
    render(f"{out}/big-{i}.png", 512, 512, 48, 4)
