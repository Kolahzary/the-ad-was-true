# thief.py OUT KIND DIRS FRAMES : those who come at night. 0 1 2 with a sack over the shoulder, 3 a runner without one, 4 one who has been at the chest and carries gold, 5 6 7 the same as 0 1 2 without it, 8 one with a shield. d 0 comes towards us, then every 45 degrees
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")]; from fig import *
out, k, dirs, frames = sys.argv[-4], int(sys.argv[-3]), *[[int(x) for x in q.split(",")] for q in sys.argv[-2:]]; who = {4: 1, 5: 0, 6: 1, 7: 2, 8: 2}.get(k, k); bare = k == 3 or 5 <= k <= 7; light(5.2, 0.75)
skin = [((0.62, 0.4, 0.28), (0.5, 0.3, 0.2)), ((0.36, 0.2, 0.12), (0.28, 0.15, 0.09)), ((0.72, 0.5, 0.37), (0.6, 0.4, 0.29)), ((0.5, 0.3, 0.19), (0.4, 0.23, 0.14))][who]
coat = [((0.085, 0.06, 0.1), (0.045, 0.032, 0.058)), ((0.05, 0.075, 0.075), (0.026, 0.042, 0.044)), ((0.12, 0.062, 0.05), (0.066, 0.034, 0.03)), ((0.26, 0.035, 0.05), (0.16, 0.02, 0.032))][who]
cap = [(0.03, 0.028, 0.036), (0.16, 0.09, 0.05), (0.045, 0.06, 0.05), (0.03, 0.026, 0.034)][who]
f = Fig("t", stuff("skin", *skin, rough=0.55), fat=[0.5, 0.15, 0.8, 0][who])
def striped(name, a, b, wide=0.075):
    """a shirt with rings of two colours"""
    m = stuff(name, a, a, bump=0.2); t = m.node_tree; N, L = t.nodes, t.links; at = N.new("ShaderNodeAttribute"); at.attribute_name = "rest"; s = N.new("ShaderNodeSeparateXYZ"); L.new(at.outputs["Vector"], s.inputs[0]); q = N.new("ShaderNodeMath"); q.operation = "FRACT"; d = N.new("ShaderNodeMath"); d.operation = "DIVIDE"; d.inputs[1].default_value = wide; L.new(s.outputs[2], d.inputs[0]); L.new(d.outputs[0], q.inputs[0]); g = N.new("ShaderNodeMath"); g.operation = "GREATER_THAN"; g.inputs[1].default_value = 0.5; L.new(q.outputs[0], g.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; x.inputs[6].default_value = (*a, 1); x.inputs[7].default_value = (*b, 1); L.new(g.outputs[0], x.inputs["Factor"]); L.new(x.outputs[2], N["Principled BSDF"].inputs["Base Color"]); return m
dark = stuff("dark", (0.022, 0.02, 0.026), rough=0.6)
f.wear(striped("shirt", (0.8, 0.76, 0.68), (0.03, 0.028, 0.035)), lambda v: 0.9 < v.z < 1.44 and abs(v.x) < 0.42, out=0.016, fold=0.012, scale=0.12)
# the coat stands open in front; the runner has only a waistcoat
f.wear(stuff("coat", *coat), lambda v: (0.8 if who != 3 else 0.98) < v.z < 1.45 and abs(v.x) < (0.35 if who != 3 else 0.17) and not (v.y < -0.02 and abs(v.x) < 0.075), out=0.034, fold=0.04, scale=0.12)
f.wear(stuff("legs", tuple(q * 0.8 for q in coat[1]) if who != 3 else (0.05, 0.045, 0.06)), lambda v: 0.12 < v.z < 0.97 and abs(v.x) < 0.3, out=0.016, fold=0.035, scale=0.11); f.wear(stuff("boot", (0.05, 0.033, 0.022)), lambda v: v.z < [0.26, 0.16, 0.3, 0.14][who], out=0.024, fold=0.01)
# a mask over the eyes, tied behind, and something on the head
f.on("head", solid("ring", (0, -0.018, 1.595), (1.0, 1.22, 2.1), rot=(4, 0, 0), major_radius=0.088, minor_radius=0.0165, major_segments=36), dark); f.on("head", solid("box", (0, -0.112, 1.597), (0.06, 0.02, 0.03), bev=0.014), dark)
for s in (-1, 1): f.on("head", solid("ball", (s * 0.03, -0.131, 1.6), (0.0145, 0.006, 0.0105)), glow("eye", (1, 0.95, 0.85), 1.6)); f.on("head", solid("box", (s * 0.02, 0.13, 1.56), (0.012, 0.012, 0.055), rot=(24, s * 18, 0), bev=0.005), dark)
hat = stuff("hat", cap, tuple(q * 0.6 for q in cap), scale=12)
if who in (0, 3): f.on("head", solid("ball", (0, 0.012, 1.665), (0.104, 0.118, 0.085), segments=30, ring_count=16), hat); f.on("head", solid("ring", (0, 0.006, 1.645), (1, 1.14, 1.5), major_radius=0.1, minor_radius=0.014, major_segments=36), hat)
elif who == 1: f.on("head", solid("tube", (0, 0.0, 1.668), (0.175, 0.185, 0.009), rot=(-6, 0, 0), radius=1, vertices=36, bev=0.004), hat); f.on("head", solid("tube", (0, 0.012, 1.725), (0.092, 0.104, 0.062), radius=1, vertices=30, bev=0.024), hat)
else: f.on("head", solid("ball", (0, 0.015, 1.68), (0.118, 0.13, 0.05), rot=(-8, 0, 0), segments=30, ring_count=16), hat); f.on("head", solid("tube", (0, -0.11, 1.662), (0.075, 0.05, 0.008), rot=(14, 0, 0), radius=1, vertices=26), hat)
if who == 3: f.on("neck", solid("ring", (0, 0.0, 1.445), (1, 1, 1.5), major_radius=0.07, minor_radius=0.028), stuff("scarf", (0.72, 0.5, 0.1), (0.5, 0.32, 0.05))); f.on("chest", solid("box", (0.05, 0.17, 1.4), (0.028, 0.1, 0.012), rot=(-28, 0, 14), bev=0.006), stuff("scarf2", (0.72, 0.5, 0.1), (0.5, 0.32, 0.05)))
# the sack: tied at the neck, full and lumpy, over the right shoulder. 5 6 7: the same three without it
if not bare:
    from mathutils import noise as NO
    linen = stuff("linen", *([((0.52, 0.34, 0.16), (0.27, 0.165, 0.075)), ((0.42, 0.29, 0.155), (0.22, 0.145, 0.075)), ((0.6, 0.42, 0.22), (0.33, 0.21, 0.1))][who] if k != 4 else ((0.95, 0.47, 0.02), (0.8, 0.31, 0.01))), scale=9, bump=1.0, fine=48, rough=0.95 if k != 4 else 0.4)
    if k == 4: linen.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (1, 0.42, 0.02, 1); linen.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0.35
    o = solid("ball", (0, 0, 0), (1, 1, 1), segments=40, ring_count=26); S = [0.21, 0.19, 0.225][who]
    for v in o.data.vertices: z = v.co.z; w = 1.05 - 0.1 * z if z < 0.35 else max(0.13, 1.015 - (z - 0.35) * 1.42); w += 0.05 * NO.noise(v.co * 2.4 + M.Vector((k, 0, 0))) + 0.025 * sin(math.atan2(v.co.y, v.co.x) * 9) * max(0, z); v.co = (v.co.x * w * S, v.co.y * w * S, z * S * (1.12 if z < 0 else 1.35))
    rest(o); o.location = (-0.12, 0.26, 1.13); o.rotation_euler = (rad(-24), rad(-12), 0); bpy.context.view_layer.update(); f.on("chest", o, linen)
    neck = solid("ring", (-0.15, 0.185, 1.455), (1, 1, 1.4), rot=(-24, -12, 0), major_radius=0.036, minor_radius=0.012); f.on("chest", neck, stuff("cord", (0.3, 0.16, 0.07))); f.on("chest", solid("ball", (-0.17, 0.12, 1.51), (0.055, 0.07, 0.045)), linen); reach(f, "R", (-0.17, 0.0, 1.49))
    if k == 4:
        for i in range(9): a = i * 2.4; q = solid("tube", (-0.17 + cos(a) * 0.045, 0.13 + sin(a) * 0.045, 1.55 + 0.008 * i), (0.036, 0.036, 0.008), rot=(a * 40, 30, 0), radius=1, vertices=18); f.on("chest", q, glow("gold", (1, 0.62, 0.08), 0.9))
if k == 8:
    # a barn door of a shield: boards, two iron bands, a boss. Held before him with the left arm
    plank = stuff("plank", (0.55, 0.31, 0.13), (0.33, 0.17, 0.07), scale=6, bump=0.8, fine=30); iron = stuff("iron", (0.5, 0.52, 0.56), (0.3, 0.31, 0.35), rough=0.35, metal=0.7); SH = bpy.data.objects.new("shield", None); link(SH); parts = []
    for j in range(5): w = 0.088; x = (j - 2) * 0.178; h = [0.44, 0.52, 0.55, 0.52, 0.44][j]; parts.append((solid("box", (x, 0.02 * abs(j - 2), 0), (w * 0.96, 0.024, h), bev=0.012), plank))
    for z in (-0.28, 0.28): parts.append((solid("box", (0, -0.02, z), (0.45, 0.02, 0.035), bev=0.01), iron))
    parts.append((solid("ball", (0, -0.03, 0), (0.12, 0.085, 0.12)), iron)); [parts.append((solid("ball", (x, -0.045, z), (0.022, 0.02, 0.022), segments=10, ring_count=6), iron)) for x in (-0.36, -0.18, 0.18, 0.36) for z in (-0.28, 0.28)]
    for o, m in parts: o.data.materials.clear(); o.data.materials.append(m); o.parent = SH
    SH.parent = f.a; SH.location = (0.1, -0.5, 1.02); SH.rotation_euler = (rad(-7), 0, rad(-6)); reach(f, "L", (0.12, -0.4, 1.05))
camera(52, 2.15, 1.9, mid=0.82)
for d in dirs:
    for i in frames:
        q = run(i / 8 + k * 0.03, lean=[13, 10, 14, 25, 17, 24, 22, 24, 9][k], arms="swing", wild=0.2, seed=k * 1.7 + 0.4, wide=[8, 5, 11, 4, 5, 8, 5, 11, 9][k]); u = q.pop("up")
        if not bare: q.pop("armR"); q.pop("foreR")
        if k == 8: q.pop("armL"); q.pop("foreL")
        q["head"] = (q["head"][0] - 12, *q["head"][1:]); f.pose(up=u, turn=d * 45, **q); [setattr(f.a.pose.bones[b], "scale", (w,) * 3) for b, w in (("head", 1.42), ("handL", 1.25), ("handR", 1.25))]; bpy.context.view_layer.update(); render(f"{out}/t{k}-{d}-{i}.png", 224, 252, 28, 3)
