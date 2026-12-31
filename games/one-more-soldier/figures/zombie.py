import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fig import *
out, k, frames = sys.argv[-3], int(sys.argv[-2]), [int(x) for x in sys.argv[-1].split(",")]
skins = [((0.4, 0.4, 0.24), (0.17, 0.17, 0.1)), ((0.45, 0.39, 0.28), (0.2, 0.15, 0.11)), ((0.33, 0.37, 0.22), (0.13, 0.16, 0.1)), ((0.42, 0.36, 0.22), (0.2, 0.13, 0.09))]
tops = [((0.2, 0.08, 0.23), (0.06, 0.025, 0.075)), ((0.25, 0.07, 0.24), (0.08, 0.022, 0.08)), ((0.24, 0.1, 0.3), (0.075, 0.03, 0.1)), ((0.2, 0.05, 0.13), (0.07, 0.02, 0.045))]
legs = [(0.09, 0.08, 0.1), (0.11, 0.08, 0.08), (0.08, 0.07, 0.1), (0.1, 0.085, 0.09)]; hair = [(0.03, 0.02, 0.015), (0.16, 0.14, 0.11), None, (0.07, 0.035, 0.015)]
light(5.2, 0.7); f = Fig("z", stuff("skin", *skins[k], scale=11, rough=0.6, split=(1.565, hair[k]) if hair[k] else None)); zz = [1.0, 0.94, 0.98, 1.02][k]
f.wear(stuff("top", *tops[k], holes=[0.34, 0.3, 0.42, 0.26][k]), lambda v: 0.9 < v.z < 1.43 and not (abs(v.x) > [0.27, 0.36, 0.22, 0.3][k]), out=0.02, fold=0.035, scale=0.1)
f.wear(stuff("leg", legs[k], holes=0.2), lambda v: [0.12, 0.3, 0.1, 0.2][k] < v.z < 0.98 and abs(v.x) < 0.3 , out=0.012, fold=0.034, scale=0.12)
if k in (0, 3): f.wear(stuff("shoe", (0.07, 0.05, 0.04)), lambda v: v.z < 0.13, out=0.014, fold=0.005)
camera(34, 1.86, 1.6, mid=0.86)
FALL = [dict(up=0.0, pitch=-8, chest=(-22, 0, 12), head=(-30, 10, 0), armL=(-70, -60, 0), armR=(-40, 70, 0), foreL=(-30, 0, 0), foreR=(-20, 0, 0), legL=(-20, -8, 0), shinL=(30, 0, 0), legR=(10, 8, 0), shinR=(25, 0, 0)),
  dict(up=-0.22, pitch=-18, roll=8, chest=(-12, 8, -14), head=(-20, -14, 0), armL=(-120, -40, 0), armR=(-60, 80, 0), foreL=(-30, 0, 0), foreR=(-40, 0, 0), legL=(-60, -8, 0), shinL=(92, 0, 0), legR=(-20, 12, 0), shinR=(80, 0, 0)),
  dict(up=0.12, back=-0.55, pitch=-62, roll=-10, chest=(10, 0, 10), head=(20, 0, 0), armL=(-80, -50, 0), armR=(-100, 60, 0), foreL=(-20, 0, 0), foreR=(-30, 0, 0), legL=(-50, -10, 0), shinL=(50, 0, 0), legR=(-25, 14, 0), shinR=(60, 0, 0)),
  dict(up=0.13, back=-0.75, pitch=-88, roll=16, chest=(4, 0, 10), head=(6, 25, 0), armL=(-10, -80, 0), armR=(-20, 70, 0), foreL=(-60, 0, 0), foreR=(-25, 0, 0), legL=(-22, -16, 0), shinL=(40, 0, 0), legR=(-6, 16, 0), shinR=(14, 0, 0))]
for i in frames:
    if i > 7: f.pose(turn=[20, -30, 50, -12][k], **FALL[i - 8]); render(f"{out}/z{k}-{i}.png", 256, 288, 40, 4); continue
    q = run(i / 8 + k * 0.03, lean=[20, 30, 14, 25][k], wild=[0.5, 1, 0.8, 0.3][k], seed=k * 1.7 + 0.4); u = q.pop("up"); f.pose(up=u, **q); render(f"{out}/z{k}-{i}.png", 256, 288, 40, 4)
