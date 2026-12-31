import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *; import random, bmesh
# three heaps of rock, each about 1 m in radius, seen as the game sees them
out = sys.argv[-1]; light(5.0, 0.75); camera(58, 3.3, 3.0, mid=0.55)
rock = stuff("rock", (0.46, 0.42, 0.36), (0.27, 0.24, 0.2), scale=1.3, bump=0.55, fine=9); moss = stuff("moss", (0.24, 0.32, 0.06), (0.12, 0.18, 0.03), scale=9, bump=0.8)
for n in range(3):
    R = random.Random(11 + n * 7); rr = R.uniform; made = []
    def block(x, y, z, r, flat, m=rock):
        bm = bmesh.new()
        for i in range(16): u, h = rr(0, 6.283), rr(-1, 1); k = (1 - h * h) ** 0.5; a = max(abs(k * cos(u)), abs(k * sin(u)), abs(h)); q = (0.6 + 0.4 / a) * rr(0.88, 1.0); bm.verts.new((k * cos(u) * q, k * sin(u) * q, h * q))
        bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"); me = bpy.data.meshes.new("b"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("b", me)); o.scale = (r * rr(0.95, 1.2), r * rr(0.85, 1.05), r * flat); o.location = (x, y, z); o.rotation_euler = (rr(-0.2, 0.2), rr(-0.2, 0.2), rr(0, 6)); b = o.modifiers.new("b", "BEVEL"); b.width = 0.05; b.segments = 2; b.limit_method = "ANGLE"; o.data.materials.append(m); made.append(o)
    block(0.05, 0.1, 0.45, 0.72, 0.95); block(-0.5, -0.3, 0.25, 0.42, 0.8); block(0.55, -0.35, 0.2, 0.38, 0.8); block(rr(-0.2, 0.2), -0.62, 0.12, 0.27, 0.8); block(-0.55, 0.35, 0.3, 0.42, 0.9); block(0.6, 0.35, 0.25, 0.36, 0.9)
    for i in range(7): a = rr(0, 6.28); block(cos(a) * rr(0.8, 1.0), sin(a) * rr(0.75, 0.95), 0.03, rr(0.06, 0.13), 0.7)
    render(f"{out}/rock-{n}.png", 320, 352, 48, 4)
    for o in made: bpy.data.objects.remove(o)
