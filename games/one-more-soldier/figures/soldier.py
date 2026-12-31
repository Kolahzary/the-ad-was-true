import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fig import *
out, kind, frames = sys.argv[-3], sys.argv[-2], [int(x) for x in sys.argv[-1].split(",")]; hero = kind != "s"
light(5.2, 0.75); cloth = ((0.09, 0.2, 0.06), (0.05, 0.12, 0.035)) if not hero else ((0.75, 0.22, 0.03), (0.5, 0.12, 0.02)) if kind == "a" else ((0.24, 0.08, 0.42), (0.14, 0.04, 0.27)); tan = stuff("tan", (0.3, 0.19, 0.09)); dark = stuff("dark", (0.035, 0.033, 0.03), rough=0.5); cream = stuff("cream", (0.2, 0.3, 0.1), (0.12, 0.2, 0.06), rough=0.45, bump=0.1); orange = stuff("orange", (0.85, 0.22, 0.02), rough=0.7)
f = Fig("s", stuff("skin", (0.55, 0.33, 0.22), (0.45, 0.25, 0.16), rough=0.5), fat=0.55 if hero else 0.3)
f.wear(stuff("coat", *cloth), lambda v: 0.9 < v.z < 1.45 and abs(v.x) < (0.24 if hero else 0.37), out=0.02, fold=0.04, scale=0.1)
f.wear(stuff("legs", *(cloth if not hero else ((0.06, 0.06, 0.07), None) if kind == "a" else ((0.2, 0.05, 0.42), (0.11, 0.025, 0.25)))), lambda v: 0.1 < v.z < 0.99 and abs(v.x) < 0.3, out=0.016, fold=0.036, scale=0.11)
f.wear(stuff("vest", (0.13, 0.12, 0.06) if not hero else (0.05, 0.05, 0.055) if kind == "a" else (0.03, 0.04, 0.09), rough=0.7), lambda v: 1.0 < v.z < 1.38 and abs(v.x) < 0.17, out=0.036, fold=0.012)
f.wear(stuff("boot", (0.13, 0.07, 0.035), rough=0.5), lambda v: v.z < 0.2, out=0.018, fold=0.006); f.wear(dark, lambda v: 0.6 < v.z < 0.89 and abs(v.x) > 0.34, out=0.005, fold=0.003)
def cup(m, size=(0.118, 0.142, 0.118), at=(0, -0.03, 1.595)):
    o = solid("ball", at, size, segments=32, ring_count=20); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.022 - 0.12 * max(0, v.co.y)], context="VERTS"); bm.to_mesh(o.data); bm.free(); t = o.modifiers.new("t", "SOLIDIFY"); t.thickness = 0.012; return f.on("head", o, m)
if not hero:
    cup(cream); f.on("head", solid("ring", (0, -0.03, 1.597), (1, 1.2, 1), major_radius=0.122, minor_radius=0.0095), orange)
    f.on("chest", solid("box", (0, 0.2, 1.23), (0.13, 0.075, 0.16), bev=0.03), tan); f.on("chest", solid("tube", (0, 0.21, 1.43), (0.05, 0.05, 0.15), rot=(0, 90, 0), radius=1), stuff("roll", (0.24, 0.23, 0.1)))
elif kind == "a": cup(dark); f.on("head", solid("box", (0, -0.02, 1.71), (0.012, 0.13, 0.02), bev=0.008), stuff("yellow", (0.9, 0.6, 0.03)))
else: cup(stuff("hair", (0.85, 0.58, 0.1), (0.5, 0.3, 0.04), scale=30, bump=1), size=(0.106, 0.13, 0.12))
f.on("chest", solid("ring", (0, 0.0, 1.43), (1, 1, 1.3), major_radius=0.082, minor_radius=0.028), orange if kind != "b" else stuff("yellow", (0.85, 0.6, 0.05)))
S = -0.11; g = join([solid("box", (S, -0.3, 1.31), (0.022, 0.2, 0.035), bev=0.006), solid("tube", (S, -0.68, 1.325), (0.013, 0.013, 0.2), rot=(90, 0, 0), radius=1), solid("box", (S, -0.02, 1.29), (0.018, 0.09, 0.045), bev=0.01), solid("box", (S, -0.33, 1.23), (0.015, 0.03, 0.07), rot=(12, 0, 0)), solid("tube", (S, -0.27, 1.375), (0.02, 0.02, 0.07), rot=(90, 0, 0), radius=1), solid("tube", (S, -0.84, 1.325), (0.021, 0.021, 0.045), rot=(90, 0, 0), radius=1)], "gun"); g.data.materials.append(stuff("steel", (0.05, 0.052, 0.058), rough=0.35, metal=0.6)); g.parent = f.a
if kind == "s" or "aim" in out: reach(f, "R", (S, -0.17, 1.2)); reach(f, "L", (S + 0.03, -0.47, 1.27))
else: g.hide_render = True
camera(50, 2.1, 1.7, mid=1.0) if g.hide_render is False else camera(33, 2.1, 1.6, mid=0.92)
for i in frames:
    if not g.hide_render:
        q = run(i / 8, lean=15, arms="", wide=14); u = q.pop("up"); [q.__setitem__(n + k, (r, 0, 0)) for k in "LR" for n, r in (("arm", -45), ("fore", -70))]; q["chest"] = (6, 0, 14); q["hips"] = (6, 0, -8); q["belly"] = (4, 0, 0); q["head"] = (-8, 0, -8); 
        if i > 7: b = i - 8; q = dict(legL=(-24, -9, 0), shinL=(26, 0, 0), legR=(20, 11, 0), shinR=(16, 0, 0), footR=(-14, 0, 0), hips=(6, 0, -10), belly=(4 - 2 * b, 0, 0), chest=(8 - 5 * b, 0, 14 + 2 * b), head=(-8, 0, -6), armL=(-45, 0, 0), armR=(-45, 0, 0), foreL=(-70, 0, 0), foreR=(-70, 0, 0)); u = -0.035; g.location.y = 0.05 * b
        f.pose(turn=180, up=u, **q)
    else: a = i / 8 * 2 * pi; f.pose(turn=14, up=0.06, legL=(-28 - 14 * sin(a), -10, 0), shinL=(38 + 14 * sin(a), 0, 0), legR=(2 + 14 * sin(a), 12, 0), shinR=(30, 0, 0), footL=(35, 0, 0), footR=(40, 0, 0), armR=(-92, -18, 0), foreR=(-75 + 12 * sin(a), 0, 20), armL=(-30, 42, 0), foreL=(-52, 0, -20), chest=(-6, 0, 10), head=(-8, 0, 0))
    render(f"{out}/{kind}-{i}.png", 256, 288 if not g.hide_render else 336, 48, 4)
