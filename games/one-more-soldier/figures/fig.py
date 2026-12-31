# Our figures: bones, clothes, poses and light on a CC0 body. Front of a figure is -Y, up is Z, metres.
import bpy, bmesh, math, os, sys, mathutils as M
from math import sin, cos, pi, radians as rad
BODY = "GEO-body_male_realistic"
src = bpy.data.objects[BODY]; src.location = (0, 0, 0)
sc = bpy.data.scenes.new("s"); bpy.context.window.scene = sc; col = sc.collection
def link(o): col.objects.link(o); return o
# ---- light: one warm sun from the right, above and a bit from the viewer's side, and a weak cool sky
def light(sun=4.2, sky=0.55):
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes["Background"]; b.inputs[0].default_value = (0.62, 0.74, 1, 1); b.inputs[1].default_value = sky
    l = link(bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))); l.data.energy = sun; l.data.color = (1, 0.86, 0.68); l.data.angle = 0.05
    l.rotation_euler = M.Vector((0.75, -0.45, 1.05)).to_track_quat("Z", "Y").to_euler()
def camera(elev, high, wide, mid=0.85, look=0.0):
    c = link(bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))); sc.camera = c; c.data.type = "ORTHO"; e = rad(elev)
    c.location = (look, -8 * cos(e), mid + 8 * sin(e)); c.rotation_euler = (pi / 2 - e, 0, 0); c.data.ortho_scale = max(high, wide); return c
def render(path, w, h, n=40, threads=5):
    r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = n; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; r.film_transparent = True; r.threads_mode = "FIXED"; r.threads = threads
    r.resolution_x, r.resolution_y = w, h; r.image_settings.color_mode = "RGBA"; r.use_persistent_data = True; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; r.filepath = path; bpy.ops.render.render(write_still=True)
# ---- stuffs
def stuff(name, a, b=None, scale=9.0, rough=0.85, metal=0.0, bump=0.35, holes=0.0, coat=0.0, split=None, fine=60):
    """two colours in noise; holes = share that is torn away; split = (height, colour above) in the standing figure"""
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; p = N["Principled BSDF"]
    at = N.new("ShaderNodeAttribute"); at.attribute_name = "rest"
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 6; L.new(at.outputs["Vector"], n.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = 0.36; r.color_ramp.elements[1].position = 0.66; r.color_ramp.elements[0].color = (*(b or [c * 0.45 for c in a]), 1); r.color_ramp.elements[1].color = (*a, 1); L.new(n.outputs["Fac"], r.inputs["Fac"]); out = r.outputs["Color"]
    if split:
        s = N.new("ShaderNodeSeparateXYZ"); L.new(at.outputs["Vector"], s.inputs[0]); ad = N.new("ShaderNodeMath"); ad.operation = "ADD"; L.new(s.outputs[2], ad.inputs[0]); k = N.new("ShaderNodeMath"); k.operation = "MULTIPLY"; k.inputs[1].default_value = 0.5; L.new(s.outputs[1], k.inputs[0]); L.new(k.outputs[0], ad.inputs[1])
        g = N.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = split[0]; L.new(ad.outputs[0], g.inputs[0]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; L.new(g.outputs[0], mx.inputs["Factor"]); L.new(out, mx.inputs[6]); mx.inputs[7].default_value = (*split[1], 1); out = mx.outputs[2]
    L.new(out, p.inputs["Base Color"]); p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal; p.inputs["Coat Weight"].default_value = coat
    f = N.new("ShaderNodeTexNoise"); f.inputs["Scale"].default_value = fine; f.inputs["Detail"].default_value = 3; L.new(at.outputs["Vector"], f.inputs["Vector"]); bu = N.new("ShaderNodeBump"); bu.inputs["Strength"].default_value = bump; bu.inputs["Distance"].default_value = 0.01; L.new(f.outputs["Fac"], bu.inputs["Height"]); L.new(bu.outputs["Normal"], p.inputs["Normal"])
    if holes:
        h = N.new("ShaderNodeTexNoise"); h.inputs["Scale"].default_value = 6.5; h.inputs["Detail"].default_value = 4; h.inputs["Distortion"].default_value = 1.2; L.new(at.outputs["Vector"], h.inputs["Vector"]); g = N.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = 0.28 + holes * 0.4; L.new(h.outputs["Fac"], g.inputs[0]); L.new(g.outputs[0], p.inputs["Alpha"])
    return m
def rest(o):
    a = o.data.attributes.get("rest") or o.data.attributes.new("rest", "FLOAT_VECTOR", "POINT")
    for i, v in enumerate(o.data.vertices): a.data[i].vector = v.co
# ---- bones
J = dict(hip=(0, 0.02, 0.93), waist=(0, 0.02, 1.05), chest=(0, 0.03, 1.2), neck=(0, 0.02, 1.41), head=(0, -0.02, 1.5), top=(0, -0.04, 1.68),
  sh=(0.17, 0.02, 1.35), el=(0.285, 0.015, 1.09), wr=(0.375, -0.075, 0.86), fi=(0.43, -0.11, 0.74), th=(0.095, 0.0, 0.88), kn=(0.145, 0.02, 0.48), an=(0.175, 0.065, 0.08), to=(0.21, -0.1, 0.02))
def rig(name):
    a = link(bpy.data.objects.new(name, bpy.data.armatures.new(name))); bpy.context.view_layer.objects.active = a; bpy.ops.object.mode_set(mode="EDIT"); E = a.data.edit_bones
    def b(n, p, q, up=None, s=1): e = E.new(n); e.head = (p[0] * s, p[1], p[2]); e.tail = (q[0] * s, q[1], q[2]); e.parent = E[up] if up else None
    b("hips", J["hip"], J["waist"]); b("belly", J["waist"], J["chest"], "hips"); b("chest", J["chest"], J["neck"], "belly"); b("neck", J["neck"], J["head"], "chest"); b("head", J["head"], J["top"], "neck")
    for s, k in ((1, "L"), (-1, "R")):
        b("arm" + k, J["sh"], J["el"], "chest", s); b("fore" + k, J["el"], J["wr"], "arm" + k, s); b("hand" + k, J["wr"], J["fi"], "fore" + k, s); b("leg" + k, J["th"], J["kn"], "hips", s); b("shin" + k, J["kn"], J["an"], "leg" + k, s); b("foot" + k, J["an"], J["to"], "shin" + k, s)
    bpy.ops.object.mode_set(mode="OBJECT"); return a
class Fig:
    def __init__(s, name, skin, fat=0.0, level=1):
        s.name = name; s.a = rig(name); o = link(src.copy()); o.data = src.data.copy(); o.name = name + "-body"; s.body = o
        for m in list(o.modifiers):
            if m.type != "MULTIRES": o.modifiers.remove(m)
            else: m.levels = m.render_levels = level
        o.data.materials.clear(); o.data.materials.append(skin); rest(o)
        for x in bpy.context.selected_objects: x.select_set(False)
        o.select_set(True); s.a.select_set(True); bpy.context.view_layer.objects.active = s.a; bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        if not o.vertex_groups or not any(v.groups for v in o.data.vertices): raise SystemExit("no weights")
        s.fat = fat; s.parts = [o]
        if fat: s.muscle(o)
    def muscle(s, o):
        """broader chest, arms and shoulders"""
        for v in o.data.vertices:
            x, y, z = v.co; k = s.fat * max(0, min(1, (z - 0.95) / 0.25)) * (1 if z < 1.38 else max(0, 1 - (z - 1.38) / 0.06)); arm = abs(x) > 0.19 and z > 0.84
            v.co += v.normal * (k * (0.05 if arm else 0.035)) if z > 0.95 or arm else v.normal * s.fat * 0.012
    def wear(s, mat, keep, out=0.016, fold=0.02, scale=0.14, sub=1, soft=6):
        """clothes: the part of the body that keep(co) names, moved outwards, with folds"""
        o = link(s.body.copy()); o.data = s.body.data.copy(); s.parts.append(o)
        for m in list(o.modifiers):
            if m.type != "ARMATURE": o.modifiers.remove(m)
        rs = o.data.attributes["rest"].data; bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm, geom=[f for f in bm.faces if not all(keep(M.Vector(rs[v.index].vector)) for v in f.verts)], context="FACES"); bm.to_mesh(o.data); bm.free()
        o.data.materials.clear(); o.data.materials.append(mat); arm = o.modifiers["Armature"] if "Armature" in o.modifiers else [m for m in o.modifiers if m.type == "ARMATURE"][0]
        u = o.modifiers.new("sub", "SUBSURF"); u.levels = u.render_levels = sub + 1
        sm = o.modifiers.new("smooth", "CORRECTIVE_SMOOTH") if False else o.modifiers.new("smooth", "SMOOTH"); sm.factor = 0.5; sm.iterations = soft
        d = o.modifiers.new("out", "DISPLACE"); d.strength = out; d.mid_level = 0
        t = bpy.data.textures.new("fold", "CLOUDS"); t.noise_scale = scale; t.noise_depth = 2; f = o.modifiers.new("fold", "DISPLACE"); f.texture = t; f.strength = fold; f.mid_level = 0.35; f.texture_coords = "LOCAL"
        k = o.modifiers.new("thick", "SOLIDIFY"); k.thickness = 0.006; k.offset = 1; return o
    def on(s, bone, o, mat=None):
        """a thing that hangs on a bone, given in the standing figure's place"""
        if mat: o.data.materials.append(mat)
        w = o.matrix_world.copy(); o.parent = s.a; o.parent_type = "BONE"; o.parent_bone = bone; bpy.context.view_layer.update(); pb = s.a.data.bones[bone]; o.matrix_parent_inverse = (s.a.matrix_world @ pb.matrix_local @ M.Matrix.Translation((0, pb.length, 0))).inverted(); o.matrix_basis = w; s.parts.append(o); return o
    def pose(s, turn=0, up=0, side=0, pitch=0, roll=0, back=0, **k):
        """turns in degrees around the figure's own axes: x forward and back, y sideways, z around"""
        for b in s.a.pose.bones:
            r = k.get(b.name, (0, 0, 0)); R = (M.Euler([rad(q) for q in r], "XYZ")).to_matrix(); q = b.bone.matrix_local.to_3x3(); b.matrix_basis = (q.inverted() @ R @ q).to_4x4()
        s.a.location = (side, back, up); s.a.rotation_euler = (rad(pitch), rad(roll), rad(turn)); bpy.context.view_layer.update()
def reach(f, k, at):
    """the hand k goes to the place at (in the figure's own space)"""
    e = link(bpy.data.objects.new("t" + k, None)); e.parent = f.a; e.location = at; c = f.a.pose.bones["fore" + k].constraints.new("IK"); c.target = e; c.chain_count = 2; return e
def join(objs, name):
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target="MESH"); bpy.ops.object.join(); o = bpy.context.object; o.name = name; return o
def glow(name, c, s):
    m = bpy.data.materials.new(name); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Emission Color"].default_value = (*c, 1); p.inputs["Emission Strength"].default_value = s; p.inputs["Base Color"].default_value = (*c, 1); return m
def solid(kind, at, size, rot=(0, 0, 0), smooth=True, bev=0.0, **k):
    f = dict(ball=bpy.ops.mesh.primitive_uv_sphere_add, box=bpy.ops.mesh.primitive_cube_add, tube=bpy.ops.mesh.primitive_cylinder_add, ring=bpy.ops.mesh.primitive_torus_add)[kind]; f(location=at, rotation=[rad(r) for r in rot], **k); o = bpy.context.object
    if o.name not in col.objects: link(o)
    o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 2
    if smooth: bpy.ops.object.shade_smooth()
    rest(o); return o
# ---- moving
def run(p, lean=16, arms="reach", wide=6, wild=0.0, seed=0.0):
    """one moment of running, p from 0 to 1"""
    a = p * 2 * pi; q = {}
    for k, s, o in (("L", 1, 0), ("R", -1, pi)):
        w = sin(a + o); q["leg" + k] = (-14 - 40 * w, s * -wide * 0.4, 0); q["shin" + k] = (12 + 62 * max(0, cos(a + o + 0.35)) ** 1.2, 0, 0); q["foot" + k] = (18 * max(0, -w) - 8, 0, 0)
        e = sin(seed * 7 + s) * wild
        if arms == "reach": q["arm" + k] = (-58 - 24 * sin(a + o + 1 + seed) - 22 * e, s * (-16 + 14 * e), s * 8); q["fore" + k] = (-34 + 20 * sin(a + o) - 18 * e, 0, s * -10); q["hand" + k] = (28 + 20 * e, 0, 0)
        elif arms == "swing": q["arm" + k] = (6 + 44 * w, s * 8, 0); q["fore" + k] = (-58 - 12 * w, 0, 0)
    q["hips"] = (lean * 0.45, 3 * sin(a), 7 * sin(a)); q["belly"] = (lean * 0.35, 0, -5 * sin(a)); q["chest"] = (lean * 0.5, -3 * sin(a), -9 * sin(a)); q["neck"] = (-lean * 0.35, 0, 0); q["head"] = (-lean * 0.4 + 8 * sin(a * 2), 9 * sin(a + seed * 5) * (0.4 + wild), 10 * wild * sin(seed * 9)); q["up"] = 0.035 * cos(2 * a) - 0.03; return q
