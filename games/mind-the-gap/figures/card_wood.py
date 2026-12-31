import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *; import random
# the card for new wood: a bundle of sharpened stakes, tied twice
out = sys.argv[-1]; R = random.Random(4); rr = R.uniform; light(3.6, 0.55); bpy.data.objects["sun"].rotation_euler = M.Vector((0.8, -0.75, 0.75)).to_track_quat("Z", "Y").to_euler()
wood = [stuff(f"wood{i}", a, tuple(k * 0.42 for k in a), scale=6, bump=0.8, fine=26) for i, a in enumerate([(0.42, 0.21, 0.085), (0.48, 0.25, 0.105), (0.34, 0.165, 0.07)])]; tip = stuff("tip", (0.75, 0.54, 0.31), (0.55, 0.36, 0.18), bump=0.4); rope = stuff("rope", (0.72, 0.6, 0.38), (0.5, 0.38, 0.2), scale=30, bump=1)
for i, (x, y) in enumerate([(0, -0.17), (-0.17, -0.1), (0.17, -0.09), (-0.3, 0.05), (0.3, 0.06), (-0.1, 0.1), (0.12, 0.12)]):
    a = (rr(-3, 3), x * 34 + rr(-2, 2), 0); h = rr(0.62, 0.72); T = M.Euler([rad(q) for q in a]).to_matrix(); c = M.Vector((x, y, 1.2)); up = lambda k: tuple(c + T @ M.Vector((0, 0, k)))
    o = solid("tube", up(0), (0.092, 0.092, h), rot=a, radius=1, vertices=20); o.data.materials.append(wood[i % 3])
    bpy.ops.mesh.primitive_cone_add(vertices=20, radius1=0.092, radius2=0.008, depth=0.26, location=up(h + 0.13), rotation=[rad(q) for q in a]); o = bpy.context.object; rest(o); o.data.materials.append(tip)
for z in (0.98, 1.38):
    for k in range(3): o = solid("ring", (0, -0.005, z + k * 0.045), (0.35 + (z - 0.98) * 0.12, 0.275, 0.3), major_radius=1, minor_radius=0.075); o.data.materials.append(rope)
camera(8, 1.9, 1.58, mid=1.16); render(out, 512, 616, 64, 4)
