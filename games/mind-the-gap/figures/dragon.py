import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *; from mathutils import noise as N
out, rank = sys.argv[-2], int(sys.argv[-1]); light(5.0, 0.7); bpy.data.objects["sun"].rotation_euler = M.Vector((0.85, -0.7, 0.8)).to_track_quat("Z", "Y").to_euler()
# built facing -Y: a neck in an S, a long head, all from balls that a fine grid melts together
B = []
def ball(p, s, rot=(0, 0, 0)): B.append(solid("ball", p, s, rot=rot, segments=28, ring_count=18))
def sp(t):  # middle line of the neck
    P = [M.Vector(p) for p in ((0, 2.3, 0.5), (0, 1.75, 0.75), (0, 1.15, 0.95), (0, 0.55, 1.3), (0, -0.05, 1.42))]; q = t * (len(P) - 1); i = min(int(q), len(P) - 2); u = q - i; g = lambda j: P[max(0, min(len(P) - 1, j))]; a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return 0.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)
for i in range(46): t = i / 45; r = 0.36 * sin(pi * min(1, t * 1.25 + 0.12)) ** 1.2 + 0.2 + 0.02 * sin(t * 9); ball(sp(t), (r * 0.92, r, r))
ball((0, -0.12, 1.5), (0.25, 0.32, 0.24)); ball((0, -0.42, 1.44), (0.19, 0.34, 0.15), (10, 0, 0)); ball((0, -0.72, 1.38), (0.15, 0.24, 0.115), (8, 0, 0)); ball((0, -0.9, 1.4), (0.12, 0.09, 0.09))
ball((0, -0.28, 1.27), (0.16, 0.3, 0.08), (22, 0, 0)); ball((0, -0.56, 1.15), (0.115, 0.27, 0.06), (24, 0, 0)); ball((0, -0.75, 1.07), (0.08, 0.1, 0.05), (24, 0, 0))
for s in (-1, 1):
    ball((s * 0.15, -0.3, 1.62), (0.07, 0.2, 0.05), (14, s * 18, s * 10)); ball((s * 0.21, -0.1, 1.4), (0.1, 0.18, 0.13)); ball((s * 0.07, -0.88, 1.46), (0.05, 0.06, 0.045)); ball((s * 0.13, -0.6, 1.4), (0.05, 0.2, 0.05))
for i in range(34): t = i / 33; ball((0.55 * sin(t * 2.6), 2.2 + 1.5 * t, 0.5 - 0.35 * t), ((0.3 * (1 - t) + 0.05),) * 3)
for s in (-1, 1):
    ball((s * 0.42, 1.95, 0.45), (0.24, 0.4, 0.34)); ball((s * 0.55, 1.75, 0.18), (0.13, 0.3, 0.12)); ball((s * 0.4, 1.05, 0.7), (0.17, 0.24, 0.28)); ball((s * 0.46, 0.86, 0.38), (0.1, 0.13, 0.32)); ball((s * 0.46, 0.72, 0.1), (0.13, 0.24, 0.08))
o = join(B, "dragon"); o.data.materials.clear(); m = o.modifiers.new("r", "REMESH"); m.mode = "VOXEL"; m.voxel_size = 0.017; m = o.modifiers.new("s", "SMOOTH"); m.factor = 0.6; m.iterations = 7; bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target="MESH"); o = bpy.context.object
rest(o); mt = stuff("scale", *[((0.05, 0.32, 0.14), (0.02, 0.15, 0.07)), ((0.07, 0.16, 0.42), (0.03, 0.06, 0.2)), ((0.85, 0.5, 0.1), (0.5, 0.24, 0.03))][rank - 1], scale=2.2, rough=0.34, coat=0.35, bump=0.2); t = mt.node_tree; NN, L = t.nodes, t.links; p = NN["Principled BSDF"]; at = [q for q in NN if q.type == "ATTRIBUTE"][0]
vo = NN.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 21; mp = NN.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 0.8, 0.8); L.new(at.outputs["Vector"], mp.inputs[0]); L.new(mp.outputs[0], vo.inputs["Vector"]); bu = NN.new("ShaderNodeBump"); bu.invert = True; bu.inputs["Strength"].default_value = 0.85; bu.inputs["Distance"].default_value = 0.03; L.new(vo.outputs["Distance"], bu.inputs["Height"]); L.new(bu.outputs["Normal"], p.inputs["Normal"])
# belly side in gold plates, dark in the grooves between the scales
vc = o.data.color_attributes.new("belly", "FLOAT_COLOR", "POINT"); o.data.update()
for i, v in enumerate(o.data.vertices):
    n = v.normal; k = max(0, min(1, (-n.y * 0.9 - n.z * 0.35 - 0.38) * 3.2)) if v.co.z < 1.13 else max(0, min(1, (-n.z - 0.45) * 2.5)) * 0.8; vc.data[i].color = (k * (0.72 + 0.28 * (sin(v.co.z * 58) > -0.55)), max(0, -n.z), 0, 1)
old = p.inputs["Base Color"].links[0].from_socket; a2 = NN.new("ShaderNodeVertexColor"); a2.layer_name = "belly"; se = NN.new("ShaderNodeSeparateColor"); L.new(a2.outputs["Color"], se.inputs[0]); mx = NN.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(se.outputs[0], mx.inputs["Factor"]); L.new(old, mx.inputs[6]); mx.inputs[7].default_value = (0.78, 0.5, 0.16, 1); rp = NN.new("ShaderNodeValToRGB"); rp.color_ramp.elements[0].color = (1.25, 1.25, 1.25, 1); rp.color_ramp.elements[1].color = (0.35, 0.35, 0.35, 1); rp.color_ramp.elements[1].position = 0.75; L.new(vo.outputs["Distance"], rp.inputs[0]); mu = NN.new("ShaderNodeMix"); mu.data_type = "RGBA"; mu.blend_type = "MULTIPLY"; mu.inputs["Factor"].default_value = 0.8; L.new(mx.outputs[2], mu.inputs[6]); L.new(rp.outputs[0], mu.inputs[7]); L.new(mu.outputs[2], p.inputs["Base Color"]); o.data.materials.append(mt); bpy.ops.object.shade_smooth(); parts = [o]
horn = stuff("horn", (0.72, 0.62, 0.45), (0.3, 0.22, 0.14), scale=5, rough=0.4, bump=0.6, fine=26); teeth = stuff("teeth", (0.88, 0.84, 0.7), rough=0.3); red = stuff("mouth", (0.42, 0.05, 0.04), rough=0.35)
def spike(P, r0, m, r1=0.004):
    cu = bpy.data.curves.new("h", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 1; cu.bevel_resolution = 5; q = cu.splines.new("NURBS"); q.points.add(len(P) - 1); q.use_endpoint_u = True; q.order_u = 4; q.resolution_u = 10
    for i, c in enumerate(P): q.points[i].co = (*c, 1); q.points[i].radius = r0 + (r1 - r0) * i / (len(P) - 1)
    h = link(bpy.data.objects.new("h", cu)); cu.materials.append(m); parts.append(h); return h
for s in (-1, 1):
    spike([(s * 0.13, -0.02, 1.62), (s * 0.24, 0.16, 1.82), (s * 0.36, 0.44, 1.88), (s * 0.44, 0.66, 1.76), (s * 0.45, 0.8, 1.98), (s * 0.42, 0.82, 2.16)], 0.078, horn); spike([(s * 0.24, 0.0, 1.42), (s * 0.38, 0.14, 1.44), (s * 0.48, 0.32, 1.5), (s * 0.5, 0.42, 1.62)], 0.045, horn); spike([(s * 0.22, -0.02, 1.3), (s * 0.33, 0.1, 1.24), (s * 0.4, 0.24, 1.24), (s * 0.42, 0.3, 1.3)], 0.034, horn)
    for i in range(9): y = -0.86 + i * 0.065; x = s * (0.075 + 0.085 * (1 - (1 - i / 9) ** 2)); h = 0.085 if i in (1, 2) else 0.05; z = 1.33 - 0.004 * i; spike([(x, y, z + 0.02), (x * 1.02, y - 0.005, z - h * 0.4), (x, y - 0.012, z - h)], 0.016, teeth, 0.001)
    for i in range(7): y = -0.76 + i * 0.07; x = s * (0.055 + 0.06 * (1 - (1 - i / 7) ** 2)); z = 1.11 + i * 0.03; h = 0.075 if i == 1 else 0.042; spike([(x, y, z - 0.02), (x, y - 0.006, z + h * 0.5), (x * 0.98, y - 0.01, z + h)], 0.013, teeth, 0.001)
    e = solid("ball", (s * 0.176, -0.36, 1.535), (0.04, 0.052, 0.04)); e.data.materials.append(glow("eye", (1, 0.62, 0.04), 5)); parts.append(e); e = solid("ball", (s * 0.208, -0.372, 1.538), (0.011, 0.012, 0.036)); e.data.materials.append(stuff("pupil", (0.005, 0.005, 0.005))); parts.append(e)
for i in range(17): t = 0.2 + i / 17 * 0.8; c = sp(t); d = (sp(min(1, t + 0.01)) - sp(t - 0.01)).normalized(); up = M.Vector((0, d.z, -d.y)); r = 0.36 * sin(pi * min(1, t * 1.25 + 0.12)) ** 1.2 + 0.2; h = 0.26 - 0.1 * t; spike([c + up * (r * 0.9), c + up * (r + h * 0.5) - d * 0.03, c + up * (r + h) - d * 0.13], 0.06 - 0.02 * t, horn)
to = solid("ball", (0, -0.5, 1.2), (0.065, 0.26, 0.022), rot=(20, 0, 0)); to.data.materials.append(red); parts.append(to)
web = stuff("web", *[((0.78, 0.3, 0.05), (0.5, 0.13, 0.02)), ((0.66, 0.04, 0.05), (0.38, 0.015, 0.02)), ((0.9, 0.86, 0.76), (0.66, 0.6, 0.5))][rank - 1], scale=3, rough=0.6, bump=0.4); bone = stuff("bone", *[((0.04, 0.26, 0.11), (0.02, 0.13, 0.06)), ((0.06, 0.13, 0.35), (0.03, 0.06, 0.18)), ((0.8, 0.45, 0.08), (0.5, 0.24, 0.03))][rank - 1], scale=6, rough=0.4)
for s in (-1, 1):
    root = M.Vector((s * 0.34, 1.25, 1.15)); wrist = M.Vector((s * 1.25, 0.75, 1.75)); tips = [M.Vector(p) for p in ((s * 2.55, 0.5, 1.45), (s * 2.5, 1.45, 1.05), (s * 1.95, 2.15, 0.8), (s * 1.15, 2.35, 0.75))]; end = M.Vector((s * 0.32, 2.05, 0.85))
    spike([root, root.lerp(wrist, 0.5) + M.Vector((0, 0, 0.1)), wrist], 0.1, bone, 0.06)
    for q in tips: spike([wrist, wrist.lerp(q, 0.33) + M.Vector((0, 0, 0.27)), wrist.lerp(q, 0.7) + M.Vector((0, 0, 0.2)), q + M.Vector((0, 0, 0.03))], 0.05, bone, 0.014)
    edge = tips + [end]; bm = bmesh.new(); nn = 14
    for a, b in zip(edge, edge[1:]):
        rows = []
        for i in range(nn + 1):
            u = i / nn; rim = a.lerp(b, u); mid = (a + b) / 2; rim = rim.lerp(wrist, 0.2 * sin(pi * u)); hub = wrist if b is not end else wrist.lerp(root, u); rows.append([bm.verts.new(hub.lerp(rim, k / nn) + M.Vector((0, 0, 0.12 * sin(pi * k / nn) - 0.1 * sin(pi * u) * k / nn))) for k in range(nn + 1)])
        for i in range(nn):
            for k in range(nn): bm.faces.new((rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1]))
    me = bpy.data.meshes.new("web"); bm.to_mesh(me); bm.free(); w = link(bpy.data.objects.new("web", me)); rest(w); me.materials.append(web); [setattr(p, "use_smooth", True) for p in me.polygons]; parts.append(w)
em = link(bpy.data.objects.new("em", None)); [setattr(q, "parent", em) for q in parts]; bpy.data.objects["sun"].rotation_euler = M.Vector((0.75, -0.45, 1.05)).to_track_quat("Z", "Y").to_euler(); o.parent = em; em.rotation_euler = (0, 0, pi); [setattr(q, "hide_render", False) for q in parts]; em.location = (0, 1.5, 0); camera(58, 5.4, 5.4, mid=0.8); render(f"{out}/dragon{rank}.png", 640, 640, 64, 5)
