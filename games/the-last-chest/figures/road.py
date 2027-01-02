# road.py : where the roads and the brooks run (x to the right, y away from us, metres; half their width), for the land and for the page.
# A road may have several ways side by side: they part and meet again. python3 road.py writes ../src/roads.ts
import os
CHEST = {"bridge": (4.5, 7.9), "snail": (0.0, 2.2), "fork": (0.0, 7.4)}
WAYS = {
    "bridge": [[(-5.2, 46, 3.5), (-5.1, 28, 3.4), (-5.0, 16, 3.15), (-4.95, 8.5, 2.8), (-4.9, 3.0, 2.6), (-4.5, -0.6, 2.4), (-3.0, -3.3, 2.25), (0.1, -4.5, 2.05), (2.9, -3.4, 1.95), (4.35, -0.6, 1.75), (4.75, 2.8, 1.6), (4.6, 6.0, 1.5)]],
    # down on the left, along the bottom, up on the right, and round again into the middle
    "snail": [[(-5.6, 46, 2.3), (-5.5, 28, 2.2), (-5.3, 16, 2.0), (-5.2, 8.5, 1.85), (-5.15, 3.0, 1.8), (-4.9, -1.4, 1.75), (-3.2, -4.3, 1.75), (0.0, -5.3, 1.7), (3.2, -4.3, 1.7), (4.9, -1.4, 1.65), (5.15, 3.0, 1.6), (5.1, 7.6, 1.55), (4.2, 10.9, 1.5), (2.2, 12.1, 1.45), (0.5, 10.6, 1.4), (0.05, 7.6, 1.35), (0.0, 4.1, 1.3)]],
    # one road that parts above the village; both halves come up from below, side by side, to the chest
    "fork": [
        [(-1.55, 46, 1.55), (-1.55, 30, 1.55), (-1.7, 25, 1.5), (-3.3, 20.5, 1.5), (-4.95, 16, 1.5), (-5.15, 9, 1.5), (-5.15, 2.0, 1.45), (-4.9, -1.8, 1.4), (-3.6, -4.1, 1.3), (-1.9, -4.0, 1.15), (-1.0, -2.0, 1.0), (-0.9, 1.5, 0.92), (-0.85, 5.5, 0.85)],
        [(1.55, 46, 1.55), (1.55, 30, 1.55), (1.7, 25, 1.5), (3.3, 20.5, 1.5), (4.95, 16, 1.5), (5.15, 9, 1.5), (5.15, 2.0, 1.45), (4.9, -1.8, 1.4), (3.6, -4.1, 1.3), (1.9, -4.0, 1.15), (1.0, -2.0, 1.0), (0.9, 1.5, 0.92), (0.85, 5.5, 0.85)],
    ],
}
# over the strip between the left arm and the middle one, when they have brought a ladder
SHORT = {"snail": [(-4.3, 46, 0.3), (-4.2, 28, 0.3), (-3.95, 16, 0.3), (-3.85, 9.5, 0.3), (-3.7, 7.4, 0.3), (-2.6, 6.6, 0.3), (-1.3, 6.3, 0.3), (-0.75, 5.4, 0.3), (-0.55, 4.1, 0.3)]}
BROOK = {"bridge": [(1.6, 46, 0.8), (1.2, 30, 0.75), (-0.5, 20, 0.65), (-0.9, 13, 0.6), (0.15, 8, 0.52), (0.35, 4, 0.48), (0.3, 0.5, 0.48), (0.1, -4.5, 0.55), (0.5, -8, 0.6), (-0.2, -13, 0.7), (0.2, -22, 0.8)]}
def curve(P, n=12):
    out = []
    for i in range(len(P) - 1):
        a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        for k in range(n): u = k / n; out.append(tuple(0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3) for j in range(3)))
    return out + [P[-1]]
if __name__ == "__main__":
    f = lambda q: "[" + ", ".join(f"[{x:.2f}, {-y:.2f}, {w:.2f}]" for x, y, w in curve(q, 9)) + "]"
    t = "// The middle of every road and brook: x, z (towards the viewer), half the width. Made by figures/road.py.\nexport type Line = [number, number, number][];\n"
    t += "export const LINES: Record<\"bridge\" | \"snail\" | \"fork\", { ways: Line[]; brook: Line; short?: Line }> = {\n"
    for k in WAYS: t += f"  {k}: {{ ways: [{', '.join(f(w) for w in WAYS[k])}], brook: {f(BROOK[k]) if k in BROOK else '[]'}" + (f", short: {f(SHORT[k])}" if k in SHORT else "") + " },\n"
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../src/roads.ts"), "w").write(t + "};\n")
