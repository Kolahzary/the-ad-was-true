import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fig import *
out, frames = sys.argv[-2], [int(x) for x in sys.argv[-1].split(",")]; k = 1
skins = [((0.4, 0.4, 0.24), (0.17, 0.17, 0.1)), ((0.45, 0.39, 0.28), (0.2, 0.15, 0.11)), ((0.33, 0.37, 0.22), (0.13, 0.16, 0.1)), ((0.42, 0.36, 0.22), (0.2, 0.13, 0.09))]
tops = [((0.2, 0.08, 0.23), (0.06, 0.025, 0.075)), ((0.25, 0.07, 0.24), (0.08, 0.022, 0.08)), ((0.24, 0.1, 0.3), (0.075, 0.03, 0.1)), ((0.2, 0.05, 0.13), (0.07, 0.02, 0.045))]
legs = [(0.09, 0.08, 0.1), (0.11, 0.08, 0.08), (0.08, 0.07, 0.1), (0.1, 0.085, 0.09)]; hair = [(0.03, 0.02, 0.015), (0.16, 0.14, 0.11), None, (0.07, 0.035, 0.015)]
light(5.2, 0.7); tops[1] = ((0.5, 0.06, 0.05), (0.24, 0.025, 0.02)); f = Fig("z", stuff("skin", *skins[k], scale=11, rough=0.6, split=(1.565, hair[k]) if hair[k] else None)); zz = [1.0, 0.94, 0.98, 1.02][k]
f.wear(stuff("top", *tops[k], holes=[0.34, 0.3, 0.42, 0.26][k]), lambda v: 0.9 < v.z < 1.43 and not (abs(v.x) > [0.27, 0.36, 0.22, 0.3][k]), out=0.02, fold=0.035, scale=0.1)
f.wear(stuff("leg", legs[k], holes=0.2), lambda v: [0.12, 0.3, 0.1, 0.2][k] < v.z < 0.98 and abs(v.x) < 0.3 , out=0.012, fold=0.034, scale=0.12)
if k in (0, 3): f.wear(stuff("shoe", (0.07, 0.05, 0.04)), lambda v: v.z < 0.13, out=0.014, fold=0.005)

red = stuff("drumred", (0.62, 0.05, 0.03), (0.4, 0.025, 0.018), scale=5, rough=0.4); brass = stuff("brass", (0.8, 0.5, 0.12), rough=0.3, metal=0.85); hide = stuff("hide", (0.82, 0.76, 0.62), (0.66, 0.58, 0.44)); wood = stuff("wood", (0.4, 0.22, 0.09))
D = [solid("tube", (0, -0.42, 1.0), (0.34, 0.34, 0.24), rot=(16, 0, 0), radius=1, vertices=48), solid("tube", (0, -0.49, 1.235), (0.33, 0.33, 0.012), rot=(16, 0, 0), radius=1, vertices=48)]; f.on("belly", D[0], red); f.on("belly", D[1], hide)
for s in (-1, 1): f.on("belly", solid("ring", (0, -0.42 - 0.068 * s, 1.0 + 0.23 * s), (1, 1, 1.3), rot=(16, 0, 0), major_radius=0.345, minor_radius=0.022), brass)
for i in range(12): a = i / 12 * 2 * pi; f.on("belly", solid("box", (0.348 * cos(a), -0.42 + 0.348 * sin(a), 1.0 + 0.1 * sin(a)), (0.009, 0.009, 0.22), rot=(16, 28 if i % 2 else -28, math.degrees(a))), hide)
f.on("chest", solid("ring", (0, -0.02, 1.33), (1.25, 1.15, 1), rot=(38, 0, 0), major_radius=0.17, minor_radius=0.022), brass)
for s, n in ((1, "L"), (-1, "R")): f.on("hand" + n, join([solid("tube", (s * 0.405, -0.27, 0.79), (0.015, 0.015, 0.22), rot=(90, 0, 0), radius=1), solid("ball", (s * 0.405, -0.5, 0.79), (0.055,) * 3)], "stick"), wood)
# a tall hat, so that he is seen among the others
f.on("head", solid("tube", (0, 0.0, 1.8), (0.115, 0.13, 0.15), radius=1, vertices=40), red); f.on("head", solid("ring", (0, 0.0, 1.67), (1, 1.12, 1.4), major_radius=0.122, minor_radius=0.015), brass); f.on("head", solid("ball", (0, -0.1, 2.0), (0.045, 0.045, 0.1)), stuff("plume", (0.95, 0.75, 0.1), rough=0.9)); f.on("head", solid("tube", (0, -0.15, 1.665), (0.09, 0.07, 0.008), radius=1), stuff("peak", (0.03, 0.03, 0.03), rough=0.3))
camera(34, 2.3, 2.0, mid=0.98)
for i in frames:
    a = i / 8 * 2 * pi; q = run(i / 8, lean=2, arms="none", wide=10, wild=0.1); u = q.pop("up"); [q.__setitem__(n, tuple(c * 0.6 for c in q[n])) for n in ("legL", "legR", "shinL", "shinR")]
    q.update(armL=(-34 - 34 * max(0, sin(a)), -10, 0), foreL=(-70 - 34 * max(0, sin(a)), 0, -24), armR=(-34 - 34 * max(0, -sin(a)), 10, 0), foreR=(-70 - 34 * max(0, -sin(a)), 0, 24), chest=(-2, 0, 6 * sin(a)), head=(-6, 8 * sin(a), 0)); f.pose(up=u, **q); render(f"{out}/drum-{i}.png", 320, 368, 44, 4)
