import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *; import random; from mathutils import noise as N
# six single stakes, seen as the game sees them: they stand, so one picture does for every direction of the wall
out = sys.argv[-1]; R = random.Random(8); rr = R.uniform; light(5.0, 0.75); camera(58, 1.95, 1.7, mid=0.9)
wood = [stuff(f"wood{i}", a, tuple(k * 0.42 for k in a), scale=6, bump=0.8, fine=26) for i, a in enumerate([(0.42, 0.21, 0.085), (0.48, 0.25, 0.105), (0.34, 0.165, 0.07)])]; tip = stuff("tip", (0.7, 0.5, 0.29), (0.5, 0.33, 0.17), bump=0.4)
for i in range(6):
    all = []
    for h, r0, r1, z, m in ((1.55, 0.15, 0.142, 0.775, wood[i % 3]), (0.32, 0.142, 0.012, 1.71, tip)):
        bpy.ops.mesh.primitive_cone_add(vertices=11, radius1=r0, radius2=r1, depth=h, location=(0, 0, z)); o = bpy.context.object; bpy.ops.object.transform_apply(location=True)
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True); bm.to_mesh(o.data); bm.free()
        for v in o.data.vertices: q = 1 + 0.16 * N.noise((v.co.x * 9 + i * 7, v.co.y * 9, v.co.z * 1.3)); v.co.x *= q; v.co.y *= q
        rest(o); o.data.materials.append(m); all.append(o)
    # the rope that holds them together
    bpy.ops.mesh.primitive_torus_add(major_radius=0.155, minor_radius=0.022, location=(0, 0, 1.12 + rr(-0.04, 0.04))); o = bpy.context.object; o.scale.z = 1.6; rest(o); o.data.materials.append(stuff(f"rope{i}", (0.42, 0.27, 0.13), (0.26, 0.15, 0.07), scale=40)); all.append(o)
    e = bpy.data.objects.new("e", None); link(e); e.rotation_euler = (rr(-0.05, 0.05), rr(-0.06, 0.06), rr(0, 6)); [setattr(o, "parent", e) for o in all]
    render(f"{out}/s-{i}.png", 256, 288, 48, 4); [setattr(o, "hide_render", True) for o in all]
