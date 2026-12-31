import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")); from fig import *; import random; from mathutils import noise as N
out, what, W, H, n, thr = sys.argv[-6], sys.argv[-5], *[int(x) for x in sys.argv[-4:]]; R = random.Random(5); rr = R.uniform
light(4.6, 0.6); bpy.data.objects["sun"].rotation_euler = M.Vector((0.7, -0.3, 1.0)).to_track_quat("Z", "Y").to_euler()
# the page has the same camera: elevation 60, 50 m away from (0, -1.3, 0)
E = rad(60); c = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); sc.camera = c; c.location = (0, -1.3 - 50 * cos(E), 50 * sin(E)); c.rotation_euler = (pi / 2 - E, 0, 0); c.data.sensor_fit = "VERTICAL"; c.data.angle = rad(38); c.data.clip_end = 300
edge = lambda y: 2.55 + 0.045 * y + 9.6 * (max(0, y) / 25) ** 1.75
def mat_brick():
    m = stuff("stone", (0.5, 0.45, 0.36), (0.33, 0.3, 0.25), scale=1.3, bump=0.5, fine=9); t = m.node_tree; Nn, L = t.nodes, t.links; p = Nn["Principled BSDF"]; at = [q for q in Nn if q.type == "ATTRIBUTE"][0]; b = Nn.new("ShaderNodeTexBrick"); b.inputs["Scale"].default_value = 1.0; b.inputs["Brick Width"].default_value = 0.95; b.inputs["Row Height"].default_value = 0.42; b.inputs["Mortar Size"].default_value = 0.022
    b.inputs["Color1"].default_value = (1, 1, 1, 1); b.inputs["Color2"].default_value = (0.72, 0.7, 0.68, 1); b.inputs["Mortar"].default_value = (0.22, 0.2, 0.17, 1); L.new(at.outputs["Vector"], b.inputs["Vector"]); old = p.inputs["Base Color"].links[0].from_socket; mx = Nn.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs["Factor"].default_value = 1; L.new(old, mx.inputs[6]); L.new(b.outputs["Color"], mx.inputs[7]); L.new(mx.outputs[2], p.inputs["Base Color"]); return m
hold = []; FORD = what == 'ford'; what = 'land' if FORD else what; bank = lambda x, s: (4.5 if s < 0 else 7.0) + 0.22 * N.noise((x * 0.35, s * 5, 0)) + 0.1 * N.noise((x * 1.3, s * 9, 3)); wet = lambda x, y: min(y - bank(x, -1), bank(x, 1) - y) if FORD else -9
# ---- fence: sharpened stakes, no two alike, tied to two beams
wood = [stuff(f"wood{i}", a, tuple(k * 0.45 for k in a), scale=5, bump=0.7, fine=22) for i, a in enumerate([(0.3, 0.17, 0.085), (0.36, 0.21, 0.11), (0.24, 0.135, 0.07)])]; tip = stuff("tip", (0.62, 0.43, 0.24), (0.45, 0.29, 0.15)); base = []; tips = []
for m in wood:
    bpy.ops.mesh.primitive_cylinder_add(vertices=9, radius=0.14, depth=1.7, location=(0, 0, 0.85)); o = bpy.context.object; rest(o); o.data.materials.append(m); base.append(o.data); bpy.data.objects.remove(o)
bpy.ops.mesh.primitive_cone_add(vertices=9, radius1=0.14, radius2=0.012, depth=0.3, location=(0, 0, 1.85)); o = bpy.context.object; rest(o); o.data.materials.append(tip); td = o.data; bpy.data.objects.remove(o)
for s in (1, -1):
    y = -0.35; last = None
    while y < 34:
        x = edge(y); d = (edge(y + 0.05) - x) / 0.05; k = 0.262 / math.hypot(1, d); h = rr(1.08, 1.34); a = (rr(-0.05, 0.05), rr(-0.06, 0.06), rr(0, 6)); w = rr(0.9, 1.1); dt = R.choice(base)
        for me in (dt, td): o = link(bpy.data.objects.new("st", me)); o.location = (s * x, y, 0); o.rotation_euler = a; o.scale = (w, w, h); hold.append(o)
        y += k
    for z in (0.65, 1.6):
        cu = bpy.data.curves.new("beam", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = 0.06; sp = cu.splines.new("POLY"); pts = [(s * (edge(q * 0.8) + 0.15), q * 0.8, z) for q in range(0, 44)]; sp.points.add(len(pts) - 1); [setattr(sp.points[i], "co", (*p, 1)) for i, p in enumerate(pts)]; o = link(bpy.data.objects.new("beam", cu)); cu.materials.append(wood[2]); hold.append(o)
# ---- ground: trodden light earth, grass at both sides
grass_at = lambda y, s: 5.15 + 0.8 * N.noise((y * 0.16, s * 7, 0)) + 0.5 * N.noise((y * 0.5, s * 3, 4)) + max(0, y - 5) * 0.5
gx, gy = 260, 330; bpy.ops.mesh.primitive_grid_add(x_subdivisions=gx, y_subdivisions=gy, size=1); g = bpy.context.object; g.scale = (60, 76, 1); bpy.ops.object.transform_apply(scale=True); g.location = (0, 6, 0)
vc = g.data.color_attributes.new("green", "FLOAT_COLOR", "POINT")
for i, v in enumerate(g.data.vertices):
    x, y = v.co.x, v.co.y + 6; k = abs(x) - grass_at(y, 1 if x > 0 else -1); q = max(0, min(1, k / 1.3 + 0.35 + 0.5 * N.noise((x * 0.9, y * 0.9, 2)))); j = wet(x, y); q = q * max(0, min(1, -j / 0.5 - 0.3)) if FORD else q; vc.data[i].color = (q, max(0, min(1, 1 + j / 0.45)), q, 1); v.co.z = -0.42 * max(0, min(1, (j + 0.12) / 0.5)) + 0.05 * N.noise((x * 0.5, y * 0.5, 0)) + 0.012 * N.noise((x * 2.7, y * 2.7, 1)) + (0.35 * max(0, k - 0.5) ** 0.8 * max(0, min(1, -j / 2.2)) if k > 0.5 else 0)
rest(g); gm = stuff("earth", (0.68, 0.53, 0.29), (0.52, 0.39, 0.2), scale=0.55, rough=1, bump=0.5, fine=5); t = gm.node_tree; p = t.nodes["Principled BSDF"]; old = p.inputs["Base Color"].links[0].from_socket; at = t.nodes.new("ShaderNodeVertexColor"); at.layer_name = "green"; mx = t.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; t.links.new(at.outputs["Color"], mx.inputs["Factor"]); t.links.new(old, mx.inputs[6]); mx.inputs[7].default_value = (0.27, 0.38, 0.03, 1); t.links.new(mx.outputs[2], p.inputs["Base Color"]); sp = t.nodes.new("ShaderNodeSeparateColor"); t.links.new(at.outputs["Color"], sp.inputs[0]); t.links.new(sp.outputs[0], mx.inputs["Factor"]); damp = t.nodes.new("ShaderNodeMix"); damp.data_type = "RGBA"; damp.blend_type = "MULTIPLY"; t.links.new(sp.outputs[1], damp.inputs["Factor"]) if FORD else setattr(damp.inputs["Factor"], "default_value", 0); t.links.new(mx.outputs[2], damp.inputs[6]); damp.inputs[7].default_value = (0.42, 0.38, 0.34, 1); t.links.new(damp.outputs[2], p.inputs["Base Color"]); g.data.materials.append(gm); bpy.ops.object.shade_smooth()
for o in hold if what == "land" else []: o.hide_render = True
if what == "land":
    def hair(o, count, long, mat, width=0.02, group=None, clump=0.0, seed=1):
        o.data.materials.append(mat); bpy.context.view_layer.objects.active = o; m = o.modifiers.new("h", "PARTICLE_SYSTEM"); q = m.particle_system; q.seed = seed; e = q.settings; e.type = "HAIR"; e.count = count; e.hair_length = long; e.hair_step = 2; e.render_step = 2; e.display_step = 2; e.material = len(o.data.materials); e.root_radius = width / 0.01; e.tip_radius = 0.2; e.radius_scale = 0.01; e.brownian_factor = 0.06 * long / 0.3; e.length_random = 0.6; e.use_advanced_hair = True; e.normal_factor = 0.01
        if group: q.vertex_group_density = group; q.vertex_group_length = group
    vg = g.vertex_groups.new(name="gr"); [vg.add([i], max(0, vc.data[i].color[0] - 0.12) / 0.88, "REPLACE") for i in range(len(g.data.vertices)) if vc.data[i].color[0] > 0.12]
    hair(g, 190000, 0.42, stuff("blade", (0.42, 0.58, 0.04), (0.2, 0.38, 0.02), scale=0.8, bump=0), 0.05, "gr")
    leaf = [stuff(f"leaf{i}", a, tuple(k * 0.5 for k in a), scale=2, bump=0) for i, a in enumerate([(0.1, 0.25, 0.04), (0.15, 0.3, 0.05), (0.07, 0.19, 0.045)])]; bark = stuff("in", (0.02, 0.045, 0.012))
    bush = []
    for i, m in enumerate(leaf):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=1); o = bpy.context.object
        for v in o.data.vertices: v.co *= 0.82 + 0.42 * N.noise(v.co * 1.7 + M.Vector((i * 9, 0, 0)))
        rest(o); o.data.materials.append(bark); hair(o, 5200, 0.2, m, 0.085, seed=i + 2); o.location = (0, -60 - i * 5, 0); bush.append(o)
    for i in range(210):
        s = R.choice((-1, 1)); y = rr(-16, 34); k = grass_at(y, s) + rr(1.2, 6)
        if FORD and 3.7 < y < 7.8: continue
        q = rr(0.6, 1.25) * (1 + 0.05 * (k - 9)); b = R.choice(bush); o = link(b.copy()); o.location = (s * k, y, q * 0.35); o.scale = (q, q, q * 0.85); o.rotation_euler = (0, 0, rr(0, 6))
    rock = stuff("rock", (0.42, 0.35, 0.25), (0.25, 0.2, 0.14), scale=2, bump=0.7, fine=8)
    for i in range(34):
        s = R.choice((-1, 1)); y = rr(-9, 26); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rr(0.08, 0.34), location=(s * (grass_at(y, s) + rr(-0.6, 0.5)), y, 0.03)); o = bpy.context.object; [setattr(v, "co", v.co * (0.75 + 0.5 * R.random())) for v in o.data.vertices]; o.scale.z = 0.7; rest(o); o.data.materials.append(rock)
    if FORD:
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=200, y_subdivisions=40, size=1, location=(0, 5.75, -0.14)); w = bpy.context.object; w.scale = (60, 3.6, 1); bpy.ops.object.transform_apply(scale=True)
        rest(w); wm = stuff("water", (0.05, 0.3, 0.36), (0.02, 0.16, 0.24), scale=0.7, rough=0.08, bump=0.35, fine=2.2); w.data.materials.append(wm); wm.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.72
        pebble = [stuff(f"pebble{i}", a, tuple(k * 0.6 for k in a), scale=3, bump=0.4) for i, a in enumerate([(0.45, 0.42, 0.37), (0.36, 0.32, 0.27), (0.52, 0.46, 0.36)])]
        for i in range(420):
            s = R.choice((-1, 1)); x = rr(-15, 15); y = bank(x, s) + s * (abs(R.gauss(0, 0.2)) - 0.12); q = rr(0.05, 0.13) * (2.2 if R.random() < 0.07 else 1); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=q, location=(x, y, -0.05 if wet(x, y) > 0 else 0.02)); o = bpy.context.object; o.scale = (rr(0.8, 1.3), rr(0.7, 1.1), 0.6); o.rotation_euler.z = rr(0, 6); bpy.ops.object.shade_smooth(); rest(o); o.data.materials.append(R.choice(pebble))
    # ---- the castle wall below, with two round towers
    st = mat_brick(); top = stuff("flag", (0.47, 0.42, 0.33), (0.35, 0.31, 0.25), scale=1.1, bump=0.8, fine=4); YW = -9.9
    def box(x, y, z, a, b, h, m=st, rot=0): o = solid("box", (x, y, z), (a / 2, b / 2, h / 2), rot=(0, 0, rot), smooth=False, bev=0.05); [setattr(v, "vector", (v.vector[0] + x, v.vector[2] + z, v.vector[1])) for v in []]; o.data.materials.append(m); return o
    def brickmap(o, f):
        a = o.data.attributes["rest"].data; [setattr(a[i], "vector", f(o.matrix_world @ v.co)) for i, v in enumerate(o.data.vertices)]
    bpy.context.view_layer.update()
    for x in range(-15, 16): o = box(x * 1.0, YW, 0.9, 1.0, 0.8, 1.8); bpy.context.view_layer.update(); brickmap(o, lambda p: (p.x, p.z + p.y, 0))
    box(0, YW - 2.4, 0.75, 32, 4.4, 1.5, top)
    for x in range(-11, 12):
        if abs(abs(x * 1.35) - 4.6) > 2.4: o = box(x * 1.35, YW + 0.12, 2.1, 0.75, 0.55, 0.75); bpy.context.view_layer.update(); brickmap(o, lambda p: (p.x, p.z + p.y, 0))
    for s in (-1, 1):
        cx, cy, ra = s * 4.6, YW - 1.1, 2.35; o = solid("tube", (cx, cy, 1.35), (ra, ra, 1.35), smooth=False, radius=1, vertices=48); o.data.materials.append(st); bpy.context.view_layer.update(); brickmap(o, lambda p, a=cx, b=cy: (math.atan2(p.y - b, p.x - a) * 2.35, p.z, 0)); o = solid("tube", (cx, cy, 2.7), (ra - 0.3, ra - 0.3, 0.06), radius=1, vertices=48, smooth=False); o.data.materials.append(top)
        for i in range(14): a = i / 14 * 2 * pi; o = box(cx + cos(a) * (ra - 0.12), cy + sin(a) * (ra - 0.12), 3.1, 0.42, 0.68, 0.85, rot=math.degrees(a)); bpy.context.view_layer.update(); brickmap(o, lambda p, q=a: (p.x * 1.0 + q, p.z + p.y * 0.4, 0))
    # ---- banners: ours, a white sun on orange
    cloth = stuff("cloth", (0.82, 0.26, 0.02), (0.62, 0.17, 0.015), scale=3, bump=0.2); white = stuff("white", (0.85, 0.8, 0.68)); 
    for s in (-1, 1):
        x, y = s * 6.2, -0.6; o = solid("tube", (x, y, 1.5), (0.06, 0.06, 1.5), radius=1); o.data.materials.append(wood[2]); o = solid("tube", (x, y, 2.85), (0.045, 0.045, 0.62), rot=(0, 90, 0), radius=1); o.data.materials.append(wood[1]); o = solid("ball", (x, y, 3.08), (0.1,) * 3); o.data.materials.append(tip)
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=14, y_subdivisions=24, size=1, location=(x, y - 0.12, 2.0)); o = bpy.context.object
        for v in o.data.vertices: a, b = v.co.x, v.co.y; low = max(0, -b - 0.28) * (1 - abs(a) * 2) * 1.1; v.co = (a * 1.05, -0.35 * (0.5 - b) + 0.05 * sin(a * 9 + b * 4), b * 1.6 - low)
        rest(o); o.data.materials.append(cloth); bpy.ops.object.shade_smooth(); 
        o = solid("tube", (x, y - 0.33, 2.02), (0.2, 0.2, 0.02), rot=(78, 0, 0), radius=1); o.data.materials.append(white)
        for i in range(8): a = i / 8 * 2 * pi; o = solid("box", (x + cos(a) * 0.31, y - 0.33 + sin(a) * 0.31 * 0.22, 2.02 + sin(a) * 0.31), (0.055, 0.02, 0.022), rot=(0, -math.degrees(a), 0)); o.data.materials.append(white)
    render(f"{out}/{'ford' if FORD else 'land'}.png", W, H, n, thr)
else:
    g.is_holdout = False; g.visible_camera = False; render(f"{out}/fence.png", W, H, n, thr)
