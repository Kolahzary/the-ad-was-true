import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../../../games/one-more-soldier/figures"); from fig import *
f = Fig("f", stuff("skin", (0.6, 0.4, 0.3))); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); o = []
for x in (0, 0.02, 0.03, 0.04, 0.05):
    r = []
    for k in range(20):
        z = 1.48 + k * 0.01; hit, p, *_ = sc.ray_cast(dg, M.Vector((x, -1, z)), M.Vector((0, 1, 0))); r.append(f"{z:.2f}:{-p.y:.3f}" if hit else "-")
    o.append(f"x{x} " + " ".join(r))
open(HERE + "/../out/face.txt", "w").write("\n".join(o) + "\n" + str([(q.name, tuple(round(c, 3) for c in q.location), tuple(round(c, 3) for c in q.dimensions)) for q in bpy.data.objects if "eye" in q.name.lower()][:12]))
