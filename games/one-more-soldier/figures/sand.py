import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fig import *; import numpy as np
out = sys.argv[-1]; W, H, nx, ny = 44, 66, 440, 660; light(4.6, 0.5); bpy.data.objects["sun"].rotation_euler = M.Vector((0.95, -0.35, 0.62)).to_track_quat("Z", "Y").to_euler()
bpy.ops.mesh.primitive_grid_add(x_subdivisions=nx, y_subdivisions=ny, size=1); o = bpy.context.object; o.scale = (W, H, 1); bpy.ops.object.transform_apply(scale=True)
from mathutils import noise as N
for v in o.data.vertices:
    x, y = v.co.x, v.co.y; big = N.noise((x * 0.09, y * 0.07, 3)) + 0.5 * N.noise((x * 0.2, y * 0.16, 9)); w = N.noise((x * 0.16, y * 0.13, 5)) * 2.4; r = 1 - abs(sin(x * 0.42 + y * 0.2 + w)) ; rip = sin((x * 0.8 + y * 0.35 + 1.4 * N.noise((x * 0.3, y * 0.3, 1))) * 6.5)
    v.co.z = 1.25 * big + 0.3 * r ** 1.5 * max(0, 0.4 + 1.2 * N.noise((x * 0.07, y * 0.06, 21))) + 0.012 * rip * max(0, 0.3 + big)
rest(o); o.data.materials.append(stuff("sand", (0.66, 0.36, 0.15), (0.54, 0.27, 0.1), scale=0.5, rough=1, bump=0.12, fine=14)); bpy.ops.object.shade_smooth()
c = camera(90, H, W, mid=0); c.location = (0, 0, 20); render(f"{out}/sand.png", 1024, 1536, 24, 3)
