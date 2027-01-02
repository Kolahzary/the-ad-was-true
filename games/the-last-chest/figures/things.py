# things.py OUT WHAT LIT W H SAMPLES THREADS : the chest, walls, the catapult, the village. Lit 0: dark, nobody at home. SNOW=1: whatever looks up is white, and the names end with -w
import sys, os; sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)), os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../one-more-soldier/figures")]; from fig import *; import random
out, what, LIT, W, H, n, thr = sys.argv[-7], sys.argv[-6], *[int(x) for x in sys.argv[-5:]]; R = random.Random(len(what) * 7 + ord(what[-1])); rr = R.uniform; light(4.6, 0.75)
S = {}
def s(name):
    if name not in S:
        a = dict(plank=((0.36, 0.19, 0.095), (0.2, 0.1, 0.05), 5, 0.7), beam=((0.2, 0.105, 0.055), (0.11, 0.055, 0.03), 6, 0.6), rust=((0.52, 0.17, 0.07), (0.3, 0.085, 0.04), 2.6, 0.6), stone=((0.55, 0.55, 0.54), (0.36, 0.36, 0.37), 2.4, 0.8), pale=((0.72, 0.7, 0.66), (0.52, 0.5, 0.48), 2.2, 0.6), tile=((0.55, 0.17, 0.075), (0.36, 0.095, 0.045), 3, 0.5), sky=((0.62, 0.22, 0.1), (0.42, 0.13, 0.06), 5, 0.2), dark=((0.03, 0.03, 0.035), None, 5, 0.1), straw=((0.66, 0.47, 0.17), (0.42, 0.27, 0.08), 14, 1), crop=((0.8, 0.6, 0.13), (0.5, 0.36, 0.05), 12, 0.6), soil=((0.2, 0.11, 0.06), (0.11, 0.06, 0.03), 5, 1), slate=((0.23, 0.24, 0.25), (0.13, 0.135, 0.145), 4, 0.6), plaster=((0.8, 0.71, 0.55), (0.66, 0.56, 0.41), 2.2, 0.5), rock=((0.5, 0.47, 0.43), (0.3, 0.28, 0.265), 2.4, 0.9), red=((0.6, 0.085, 0.03), (0.4, 0.05, 0.02), 6, 0.3), linen=((0.66, 0.5, 0.29), (0.48, 0.35, 0.19), 7, 0.5), rope=((0.5, 0.36, 0.17), (0.32, 0.21, 0.09), 20, 0.8), cloth=((0.8, 0.74, 0.6), (0.6, 0.53, 0.4), 4, 0.3), green=((0.2, 0.36, 0.08), (0.1, 0.2, 0.04), 9, 0.6))
        if name == "gold": S[name] = stuff("gold", (1.0, 0.62, 0.09), (0.86, 0.42, 0.04), rough=0.3, metal=0.55, scale=6, bump=0.15)
        elif name == "face": S[name] = stuff("face", (1.0, 0.7, 0.1), (0.95, 0.55, 0.05), rough=0.35, metal=0.35, scale=6, bump=0.1)
        elif name == "edge": S[name] = stuff("edge", (0.8, 0.36, 0.03), (0.62, 0.25, 0.02), rough=0.35, metal=0.45, scale=6, bump=0.1)
        elif name == "iron": S[name] = stuff("iron", (0.4, 0.42, 0.45), (0.24, 0.25, 0.28), rough=0.4, metal=0.6, scale=5)
        elif name == "lit": S[name] = glow("lit", (1, 0.62, 0.2), 3.2) if LIT else stuff("lit", (0.03, 0.035, 0.05), bump=0, rough=0.2)
        elif name == "cool": S[name] = glow("cool", (1, 0.6, 0.18), 8)
        else: c = a[name]; S[name] = stuff(name, c[0], c[1], scale=c[2], bump=c[3], fine=22)
    return S[name]
ROOT = link(bpy.data.objects.new("root", None))
def put(o, m): o.data.materials.append(s(m)); o.parent = ROOT; return o
def box(x, y, z, a, b, c, m, rot=(0, 0, 0), bev=0.03): return put(solid("box", (x, y, z), (a, b, c), rot=rot, bev=bev), m)
def tube(x, y, z, r, h, m, rot=(0, 0, 0), v=20): return put(solid("tube", (x, y, z), (r, r, h), rot=rot, radius=1, vertices=v), m)
def mesh(v, f, m, thick=0.0):
    me = bpy.data.meshes.new("m"); me.from_pydata([tuple(q) for q in v], [], f); o = link(bpy.data.objects.new("m", me)); rest(o)
    if thick: k = o.modifiers.new("t", "SOLIDIFY"); k.thickness = thick; k.offset = 1
    return put(o, m)
def planks(x, y, z, a, b, h, m="plank", beam="beam"):
    """walls of boards that stand upright, posts at the corners"""
    for sx, sy, L in ((0, -1, a), (0, 1, a), (-1, 0, b), (1, 0, b)):
        k = max(3, round(L * 2 / 0.3)); w = L / k
        for i in range(k): u = -L + w * (2 * i + 1); d = rr(-0.012, 0.012); box(x + (u if sy else sx * (a + d)), y + (u if sx else sy * (b + d)), z + h / 2, w * 0.94 if sy else 0.05, w * 0.94 if sx else 0.05, h / 2 + rr(-0.02, 0.01), m, bev=0.012)
    for sx in (-1, 1):
        for sy in (-1, 1): box(x + sx * a, y + sy * b, z + h / 2, 0.09, 0.09, h / 2 + 0.03, beam)
def stones(x, y, z, a, b, h, m="pale", rows=4):
    box(x, y, z + h / 2, a - 0.06, b - 0.06, h / 2, "stone")
    for r in range(rows):
        q = h / rows; c = z + q * (r + 0.5)
        for sx, sy, L in ((0, -1, a), (0, 1, a), (-1, 0, b), (1, 0, b)):
            k = max(2, round(L * 2 / 0.55)); w = L * 2 / k
            for i in range(-1, k):
                l0 = max(-L, -L + w * (i + (r % 2) * 0.5)); l1 = min(L, -L + w * (i + 1 + (r % 2) * 0.5))
                if l1 - l0 > 0.08: u = (l0 + l1) / 2; g = (l1 - l0) / 2 * 0.95; box(x + (u if sy else sx * a), y + (u if sx else sy * b), c, g if sy else 0.06, g if sx else 0.06, q / 2 * 0.93, m, bev=0.025)
def gable(x, y, z, a, b, h, m, over=0.22, ribs=0.24, wall=None):
    """a roof whose ridge runs along x, laid with ribs or rows of tiles"""
    A, B = a + over, b + over; drop = h * over / b; L = math.hypot(B, h + drop); t = math.degrees(math.atan2(h + drop, B))
    if wall: [mesh([(x + sx * a, y - b, z), (x + sx * a, y + b, z), (x + sx * a, y, z + h)], [(0, 1, 2)], wall, 0.06) for sx in (-1, 1)]
    for sy in (-1, 1):
        k = round(2 * A / ribs)
        if m == "rust":
            box(x, y + sy * B / 2, z + (h - drop) / 2 + 0.03, A, L / 2, 0.03, m, rot=(-sy * t, 0, 0), bev=0.01)
            for i in range(k + 1): box(x - A + i * 2 * A / k, y + sy * B / 2, z + (h - drop) / 2 + 0.06, 0.035, L / 2, 0.035, m, rot=(-sy * t, 0, 0), bev=0.02)
        else:
            rows = round(L / 0.27)
            for r in range(rows):
                e = (r + 0.5) / rows
                for i in range(k): o = box(x - A + (i + 0.5) * 2 * A / k, y + sy * B * (1 - e), z - drop + (h + drop) * e + 0.05, A / k * 0.95, L / rows * 0.62, 0.03, m, rot=(-sy * t + 5 * sy, 0, rr(-1, 1)), bev=0.015)
    box(x, y, z + h + 0.07, A + 0.02, 0.1, 0.06, "beam" if m == "rust" else "sky")
def hat(x, y, z, a, h, m):
    """a roof with four sides"""
    for r in range(6):
        e = r / 6; w = a * (1 - e)
        for sx, sy in ((0, -1), (0, 1), (-1, 0), (1, 0)): t = math.degrees(math.atan2(h, a)); box(x + sx * (w - a / 12), y + sy * (w - a / 12), z + h * (e + 1 / 12), w if sy else math.hypot(a, h) / 11, w if sx else math.hypot(a, h) / 11, 0.03, m, rot=(-sy * t, sx * t, 0), bev=0.012)
def window(x, y, z, w, h, side, lit="lit", frame="beam"):
    a = (w + 0.05, 0.06) if side == "y" else (0.06, w + 0.05); b = (w, 0.075) if side == "y" else (0.075, w); box(x, y, z, a[0], a[1], h + 0.05, frame, bev=0.015); box(x, y, z, b[0], b[1], h, lit, bev=0.0); box(x, y, z, *((0.02, 0.09) if side == "y" else (0.09, 0.02)), h, frame, bev=0)
def flag(x, y, z, h, m="sky", w=1.3, t=0.42):
    tube(x, y, z + h / 2, 0.035, h / 2, "beam"); put(solid("ball", (x, y, z + h), (0.07,) * 3), "gold"); v, f = [], []
    for i in range(13):
        for j in range(5): e = i / 12; v.append((x - e * w, y + 0.12 * sin(e * 7) * e, z + h - 0.12 - j / 4 * t * (1 - 0.72 * e) - 0.1 * e))
    for i in range(12):
        for j in range(4): a = i * 5 + j; f.append((a, a + 1, a + 6, a + 5))
    mesh(v, f, m, 0.015)
def barrel(x, y, z=0, r=0.24): tube(x, y, z + r * 1.2, r, r * 1.2, "plank", v=24); [put(solid("ring", (x, y, z + q), (1, 1, 1.5), major_radius=r, minor_radius=0.02), "dark") for q in (r * 0.6, r * 1.8)]

def stone(x, y, z, a, b, c, m="rock", turn=0.0, t=4):
    o = solid("ball", (0, 0, 0), (1, 1, 1), segments=14, ring_count=9)
    for v in o.data.vertices: q = max(abs(v.co.x), abs(v.co.y), abs(v.co.z)); k = (0.35 + 0.65 / q * 0.8) * rr(0.93, 1.04); v.co = (v.co.x * a * k, v.co.y * b * k, v.co.z * c * k)
    rest(o); q = (rr(0, 50), rr(0, 50), rr(0, 50))
    for v in o.data.attributes["rest"].data: v.vector = [v.vector[k] + q[k] for k in range(3)]
    o.location = (x, y, z); o.rotation_euler = (rad(rr(-t, t)), rad(rr(-t, t)), turn); return put(o, m)
def coin(x, y, z, r=0.1, tilt=30): q = (rr(-tilt, tilt), rr(-tilt, tilt), 0); tube(x, y, z, r, r * 0.2, "edge", rot=q, v=20); o = tube(x, y, z, r * 0.78, r * 0.26, "face", rot=q, v=20); return o
def post(x, y, z=0.0, h=1.3):
    """a lantern on a post"""
    tube(x, y, z + h / 2, 0.045, h / 2, "beam"); box(x + 0.1, y, z + h, 0.16, 0.03, 0.03, "beam"); tube(x + 0.2, y, z + h - 0.2, 0.075, 0.1, "cool", v=12); tube(x + 0.2, y, z + h - 0.075, 0.1, 0.025, "iron", v=12); tube(x + 0.2, y, z + h - 0.32, 0.09, 0.02, "iron", v=12)
view = None
if what.startswith("chest"):
    # chest4 full to the brim, chest0 empty
    k = int(what[5:]); w, d, h = 1.0, 0.62, 0.62
    for sx, sy, L in ((0, -1, w), (0, 1, w), (-1, 0, d), (1, 0, d)): [box((-L + (2 * i + 1) * L / 4) if sy else sx * w, (-L + (2 * i + 1) * L / 4) if sx else sy * d, h / 2 + 0.06, L / 4 * 0.97 if sy else 0.05, L / 4 * 0.97 if sx else 0.05, h / 2, "plank", bev=0.02) for i in range(4)]
    box(0, 0, 0.08, w, d, 0.05, "beam"); [box(x, y, h / 2 + 0.07, 0.09, 0.09, h / 2 + 0.03, "iron") for x in (-w, w) for y in (-d, d)]; [box(0, sy * (d + 0.03), z, w + 0.05, 0.03, 0.045, "iron") for sy in (-1, 1) for z in (0.16, h)]; [box(sx * (w + 0.03), 0, z, 0.03, d + 0.05, 0.045, "iron") for sx in (-1, 1) for z in (0.16, h)]; box(0, -d - 0.07, h - 0.02, 0.13, 0.04, 0.15, "gold")
    # the lid stands open behind
    for i in range(6): a = i / 5 * pi; box(0, d + 0.12 + 0.3 * sin(a) * 0.9, h + 0.5 - cos(a) * 0.42, w + 0.02, 0.05, 0.165, "plank", rot=(-math.degrees(a) if i in (0, 5) else 90 * (1 - i / 2.5), 0, 0), bev=0.02)
    for x in (-w * 0.92, 0, w * 0.92): [box(x, d + 0.13 + 0.3 * sin(i / 5 * pi) * 0.9 - (0.0), h + 0.5 - cos(i / 5 * pi) * 0.42, 0.06, 0.055, 0.16, "iron", rot=(math.degrees(i / 5 * pi), 0, 0), bev=0.01) for i in range(6)]
    if k:
        top = [0, 0.14, 0.32, 0.5, 0.62][k]; hill = [0, 0.05, 0.09, 0.12, 0.3][k]; box(0, 0, top / 2 + 0.05, w - 0.05, d - 0.05, top / 2, "face", bev=0.0)
        for i in range([0, 90, 130, 150, 210][k]): x, y = rr(-w + 0.12, w - 0.12), rr(-d + 0.1, d - 0.1); e = max(0, 1 - (x / w) ** 2 * 1.1 - (y / d) ** 2 * 1.1); coin(x, y, top + 0.06 + hill * e + rr(-0.02, 0.04), rr(0.085, 0.115))
        if k == 4: [coin(rr(-1.5, 1.5), -d - rr(0.2, 0.55), 0.03, 0.1, 8) for _ in range(16)]; put(solid("ball", (0.35, 0.0, 1.06), (0.1, 0.1, 0.15)), "gold"); tube(0.35, 0, 1.24, 0.13, 0.05, "gold"); [put(solid("ball", (a, b, 0.98), (0.07,) * 3, segments=6, ring_count=4, smooth=False), "red") for a, b in ((-0.4, -0.15), (0.05, 0.2), (-0.1, -0.3))]
    view = (3.0, 0.62); ROOT.rotation_euler = (0, 0, rad(-8))
elif what in ("wall", "place"):
    # a half ring of field stones breast high, open at the back; the empty place is only the lowest row and a post
    for r in range(4 if what == "wall" else 1):
        k = 15 - r
        for i in range(k): a = pi * 1.05 + (i + 0.5 * (r % 2)) / (k - 1) * pi * 0.9; stone(cos(a) * 1.16, sin(a) * 0.98, 0.1 + r * 0.185, 0.165 * rr(0.9, 1.15), 0.15, 0.125, turn=a + pi / 2)
    if what == "wall": [stone(cos(a) * 1.18, sin(a) * 1.0, 0.82, 0.2, 0.18, 0.05, "pale", a + pi / 2, 2) for a in [pi * 1.05 + i / 11 * pi * 0.9 for i in range(12)]]
    post(-1.22, 0.32); [stone(rr(-1.3, 1.3), rr(-1.25, 0.6), 0.03, 0.07, 0.06, 0.05) for _ in range(9)]; view = (3.4, 0.55)
elif what.startswith("cat"):
    # catD-S : the catapult, looking D (every 45 degrees), S 0 drawn, 1 has just thrown, 2 half way back
    d, st = int(what[3]), int(what[5])
    for e in (-1, 1): box(e * 0.42, 0, 0.3, 0.07, 0.95, 0.09, "beam"); [box(e * 0.42, y, 0.62, 0.055, 0.055, 0.42, "beam", rot=(q, 0, 0)) for y, q in ((-0.42, -24), (0.05, 24))]; [(tube(e * 0.56, y, 0.25, 0.25, 0.045, "plank", rot=(0, 90, 0), v=24), tube(e * 0.6, y, 0.25, 0.07, 0.03, "iron", rot=(0, 90, 0), v=12)) for y in (-0.68, 0.68)]
    [box(0, y, 0.3, 0.42, 0.06, 0.07, "beam") for y in (-0.88, 0.88, 0.1)]; box(0, -0.24, 0.98, 0.5, 0.08, 0.08, "beam"); tube(0, -0.1, 0.42, 0.075, 0.48, "rope", rot=(0, 90, 0)); tube(0, 0.72, 0.42, 0.06, 0.5, "beam", rot=(0, 90, 0)); [box(0.56, 0.72, 0.42, 0.02, 0.03, 0.2, "plank", rot=(q, 0, 0)) for q in (0, 60, 120)]
    a = rad([14, 84, 44][st]); L = 1.22; o = box(0, -0.1 + cos(a) * L / 2, 0.42 + sin(a) * L / 2, 0.055, L / 2, 0.05, "plank", rot=(math.degrees(a), 0, 0)); bx, bz = -0.1 + cos(a) * L, 0.42 + sin(a) * L; q = put(solid("ball", (0, bx, bz + 0.05), (0.21, 0.21, 0.1)), "rope")
    if st == 0: stone(0, bx, bz + 0.17, 0.17, 0.17, 0.16)
    view = (2.9, 0.55); ROOT.rotation_euler = (0, 0, rad(d * 45))
elif what == "sack":
    from mathutils import noise as NO; o = solid("ball", (0, 0, 0), (1, 1, 1), segments=40, ring_count=26)
    for v in o.data.vertices: z = v.co.z; w = 1.05 - 0.1 * z if z < 0.35 else max(0.13, 1.015 - (z - 0.35) * 1.42); w += 0.05 * NO.noise(v.co * 2.4) + 0.025 * sin(math.atan2(v.co.y, v.co.x) * 9) * max(0, z); v.co = (v.co.x * w * 0.26, v.co.y * w * 0.26, z * 0.26 * (1.12 if z < 0 else 1.35))
    rest(o); o.location = (0, 0, 0.3); put(o, "linen"); tube(0, 0, 0.55, 0.05, 0.015, "rope"); put(solid("ball", (0, 0, 0.62), (0.07, 0.07, 0.05)), "linen"); view = (0.95, 0.33)
elif what == "ball": stone(0, 0, 0.3, 0.26, 0.25, 0.24); view = (0.8, 0.3)
elif what == "home":
    # a small house: plaster between beams on a foot of stones
    stones(0, 0, 0, 1.3, 0.95, 0.42, m="rock", rows=2); box(0, 0, 0.95, 1.24, 0.89, 0.56, "plaster"); [box(x, sy * 0.9, 0.95, 0.06, 0.04, 0.56, "beam") for x in (-1.2, -0.42, 0.42, 1.2) for sy in (-1, 1)]; [box(0, sy * 0.9, z, 1.26, 0.045, 0.05, "beam") for z in (0.44, 1.5) for sy in (-1, 1)]; [box(sx * 1.25, y, 0.95, 0.04, 0.06, 0.56, "beam") for sx in (-1, 1) for y in (-0.85, 0, 0.85)]
    gable(0, 0, 1.5, 1.3, 0.95, 0.95, "tile", over=0.24, wall="plaster"); box(0.85, 0.35, 2.4, 0.2, 0.2, 0.5, "rock"); box(0.85, 0.35, 2.92, 0.25, 0.25, 0.05, "pale"); box(0, -0.94, 0.68, 0.28, 0.05, 0.62, "beam"); box(0, -0.97, 0.66, 0.22, 0.05, 0.56, "red"); window(-0.8, -0.93, 0.98, 0.2, 0.2, "y"); window(0.8, -0.93, 0.98, 0.2, 0.2, "y"); window(1.29, -0.42, 0.98, 0.18, 0.2, "x"); box(0, -1.2, 0.06, 0.42, 0.28, 0.07, "pale"); barrel(-1.15, -1.25, r=0.19); view = (5.2, 1.15); ROOT.rotation_euler = (0, 0, rad(-26))
elif what == "bakery":
    stones(0, 0, 0, 1.55, 1.05, 1.15, m="rock", rows=4); gable(0, 0, 1.15, 1.55, 1.05, 1.0, "slate", over=0.24, wall="plaster"); stones(-1.0, 0.75, 0, 0.42, 0.42, 3.1, m="rock", rows=9); box(-1.0, 0.75, 3.15, 0.5, 0.5, 0.07, "pale")
    window(-0.55, -1.09, 0.72, 0.55, 0.25, "y"); box(-0.55, -1.32, 0.38, 0.72, 0.24, 0.04, "plank"); [put(solid("ball", (-1.0 + i * 0.23, -1.34, 0.48), (0.1, 0.14, 0.07)), "crop") for i in range(5)]; box(-0.55, -1.42, 1.32, 0.85, 0.42, 0.03, "red", rot=(24, 0, 0)); [box(-0.55 + i * 0.34, -1.425, 1.335, 0.085, 0.425, 0.032, "cloth", rot=(24, 0, 0)) for i in (-2, -1, 0, 1, 2)]; box(0.85, -1.08, 0.55, 0.3, 0.05, 0.55, "beam"); box(0.85, -1.11, 0.53, 0.24, 0.05, 0.5, "plank"); window(1.59, 0, 0.72, 0.24, 0.24, "x")
    [stone(1.5 + rr(-0.1, 0.4), -1.3 + rr(-0.2, 0.2), 0.12 + 0.18 * j, 0.24, 0.17, 0.12, "linen") for j in (0, 1) for _ in (0, 1)]; view = (5.6, 1.25); ROOT.rotation_euler = (0, 0, rad(24))
elif what == "tower":
    # the bell tower: four legs of stone, the bell hangs free, a pointed roof
    stones(0, 0, 0, 0.72, 0.72, 2.5, m="rock", rows=8); box(0, 0, 2.55, 0.86, 0.86, 0.07, "pale"); [box(x * 0.62, y * 0.62, 3.25, 0.09, 0.09, 0.66, "rock") for x in (-1, 1) for y in (-1, 1)]; box(0, 0, 3.84, 0.7, 0.06, 0.06, "beam"); put(solid("ball", (0, 0, 3.22), (0.27, 0.27, 0.3)), "gold"); tube(0, 0, 3.03, 0.33, 0.05, "gold"); put(solid("ball", (0, 0, 2.92), (0.08,) * 3), "iron"); hat(0, 0, 3.9, 0.84, 1.0, "tile"); put(solid("ball", (0, 0, 4.95), (0.09,) * 3), "gold"); box(0, -0.74, 0.5, 0.24, 0.05, 0.5, "beam"); window(0, -0.75, 1.55, 0.14, 0.28, "y"); window(0.75, 0, 1.55, 0.14, 0.28, "x"); view = (6.4, 2.35); ROOT.rotation_euler = (0, 0, rad(-24))
elif what == "barn":
    planks(0, 0, 0, 1.5, 1.05, 1.15); gable(0, 0, 1.15, 1.5, 1.05, 1.0, "straw", over=0.3, wall="plank"); box(-0.3, -1.1, 0.5, 0.5, 0.05, 0.5, "beam"); [box(-0.3 + s * 0.24, -1.13, 0.5, 0.22, 0.04, 0.46, "plank") for s in (-1, 1)]; window(0.95, -1.09, 0.7, 0.2, 0.18, "y"); window(1.55, 0.1, 0.7, 0.2, 0.18, "x"); [tube(1.2 + 0.62 * i, -1.5 + 0.1 * i, 0.26, 0.27, 0.3, "straw", rot=(90, 0, 20 + i * 30), v=20) for i in (0, 1)]; tube(1.5, -1.45, 0.72, 0.26, 0.3, "straw", rot=(90, 0, 30), v=20); view = (5.2, 1.0); ROOT.rotation_euler = (0, 0, rad(-20))
elif what == "well":
    [stone(cos(a) * 0.5, sin(a) * 0.5, 0.12 + 0.2 * r, 0.17, 0.13, 0.12, turn=a + pi / 2) for r in range(3) for a in [(i + r * 0.5) / 11 * 2 * pi for i in range(11)]]; tube(0, 0, 0.4, 0.4, 0.02, "dark"); [box(s_ * 0.56, 0, 0.8, 0.05, 0.05, 0.75, "beam") for s_ in (-1, 1)]; gable(0, 0, 1.5, 0.62, 0.42, 0.36, "tile", over=0.1); tube(0, 0, 1.25, 0.05, 0.55, "beam", rot=(0, 90, 0)); tube(0.15, 0, 0.95, 0.09, 0.09, "plank"); tube(0.15, 0, 1.12, 0.01, 0.12, "rope"); view = (2.9, 0.9)
elif what == "post": post(0, 0, h=1.7); view = (2.3, 0.85)
elif what == "net":
    # as it lies on them: a round net of cord, humps where the heads are, weights along the rim
    def lie(x, y): d = math.hypot(x, y); return max(0.0, (1.15 + 0.22 * sin(x * 4.1 + 1) * sin(y * 4.7)) * (1 - max(0, d - 0.62) / 0.42) if d > 0.62 else 1.15 + 0.22 * sin(x * 4.1 + 1) * sin(y * 4.7)) * 0.42
    def cord(pts, r, m="rope"):
        cu = bpy.data.curves.new("c", "CURVE"); cu.dimensions = "3D"; cu.bevel_depth = r; cu.bevel_resolution = 1; q = cu.splines.new("POLY"); q.points.add(len(pts) - 1); [setattr(q.points[i], "co", (*p, 1)) for i, p in enumerate(pts)]; put(link(bpy.data.objects.new("c", cu)), m)
    for k in range(-7, 8):
        u = k / 7.5; L = math.sqrt(1 - u * u)
        for flip in (0, 1):
            pts = []
            for i in range(41): t = -L + 2 * L * i / 40; x, y = ((u + t) * 0.7071, (t - u) * 0.7071) if flip else ((u - t) * 0.7071, (t + u) * 0.7071); pts.append((x, y, lie(x, y)))
            cord(pts, 0.011, "pale")
    cord([(cos(a) * 1.0, sin(a) * 1.0, lie(cos(a), sin(a)) + 0.01) for a in [i / 60 * 2 * pi for i in range(61)]], 0.02, "pale"); [put(solid("ball", (cos(i / 18 * 2 * pi) * 1.01, sin(i / 18 * 2 * pi) * 1.01, 0.04), (0.045,) * 3, segments=10, ring_count=6), "iron") for i in range(18)]; view = (2.3, 0.25)
elif what == "ladder":
    # lies over the strip, from one bank to the other; boards on the rungs, as a small bridge
    for s_ in (-1, 1): box(0, s_ * 0.36, 0.1, 1.75, 0.055, 0.07, "plank")
    for i in range(13): box(-1.62 + i * 0.27, 0, 0.13 + rr(-0.01, 0.01), 0.055, 0.42, 0.03, "beam", rot=(0, 0, rr(-3, 3)))
    for i in range(5): box(-1.35 + i * 0.68, rr(-0.03, 0.03), 0.19, 0.33, 0.22, 0.025, "straw", rot=(0, rr(-2, 2), rr(-3, 3)))
    view = (3.9, 0.1); ROOT.rotation_euler = (0, rad(3), rad(-12))
SNOW = os.environ.get("SNOW")
if SNOW:
    for m in S.values():
        t = m.node_tree; N, L = t.nodes, t.links; p = N["Principled BSDF"]; i = p.inputs["Base Color"]; was = i.links[0].from_socket if i.links else None; ge = N.new("ShaderNodeNewGeometry"); se = N.new("ShaderNodeSeparateXYZ"); L.new(ge.outputs["True Normal"], se.inputs[0]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = 0.5; r.inputs[2].default_value = 0.68; L.new(se.outputs[2], r.inputs[0]); x = N.new("ShaderNodeMix"); x.data_type = "RGBA"; L.new(r.outputs[0], x.inputs["Factor"])
        if was: L.new(was, x.inputs[6])
        else: x.inputs[6].default_value = i.default_value
        x.inputs[7].default_value = (0.86, 0.9, 0.97, 1); L.new(x.outputs[2], i)
camera(54, view[0], view[0], mid=view[1]); render(f"{out}/{what}{'-w' if SNOW else ''}{'-l' if LIT else ''}.png", W, H, n, thr)
