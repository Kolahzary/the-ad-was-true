# everything rendered in out/ into the pictures of the game: python3 atlas.py
from PIL import Image, ImageEnhance as X
import os
P = '../pictures/'; W0, H0 = 144, 162
def live(a, sat, con):
    al = a.getchannel("A") if a.mode == "RGBA" else None; b = X.Contrast(X.Color(a.convert("RGB")).enhance(sat)).enhance(con)
    if al: b.putalpha(al)
    return b
def warm(a): r, g, b, al = a.split(); return Image.merge("RGBA", (r.point(lambda v: min(255, v * 1.02)), g.point(lambda v: v * 0.95), b.point(lambda v: v * 0.84), al))
small = lambda q, w, h: q.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
at = {f'e/{k}-{i}': (i, k) for k in range(3) for i in range(12)} | {f'e/s-{i}': (i, 3) for i in range(6)} | {n: (6 + i, 3) for i, n in enumerate(['e/a-0', 'e/a-1', 'e/d-0', 'e/d-2'])} | {n: (i, 4) for i, n in enumerate(['e/a2-0', 'e/a2-1', 'e/a3-0', 'e/a3-1', 'e/d2-0', 'e/d2-2', 'e/d3-0', 'e/d3-2'])} | {f'e/{k}-{i}': (i, 5 + r) for r, k in enumerate('thq') for i in range(12)}
S = Image.new('RGBA', (12 * W0, 10 * H0))
for n, (c, r) in at.items(): S.paste(small(Image.open(f'out/{n}.png').convert('RGBA'), W0, H0), (c * W0, r * H0))
b = (0, 3 * H0, 6 * W0, 4 * H0); S.paste(live(S.crop(b), 1.12, 1.06), b[:2])
for i in range(3): c = Image.new('RGBA', (313, 352)); c.paste(Image.open(f'out/e/rock-{i}.png').convert('RGBA'), (-3, 0)); S.paste(warm(live(small(c, 2 * W0, 2 * H0), 1.25, 1.12)), (i * 2 * W0, 8 * H0))
S.save(P + 'men.webp', quality=88, method=6)
D = Image.new('RGBA', (3 * 448, 448))
for i in range(3): D.paste(small(Image.open(f'out/e/dragon{i + 1}.png').convert('RGBA'), 448, 448), (i * 448, 0))
live(D, 1.25, 1.06).save(P + 'dragon.webp', quality=88, method=6)
def lying(i):
    """what lies on the ground: a soft shadow round the fires, and the ponds are deeper in the middle"""
    a = live(small(Image.open(f'out/e/ground-{i}.png').convert('RGBA'), 384, 384), 1.38, 1.1); far = Image.radial_gradient('L').resize((384, 384))
    if i > 1: a = Image.composite(a, Image.merge('RGBA', (*X.Brightness(a.convert('RGB')).enhance(0.6).split(), a.getchannel('A'))), far.point(lambda v: max(0, min(255, int((v - 25) * 2.6)))))
    under = Image.new('RGBA', a.size, (52, 34, 18, 0)); under.putalpha(far.point(lambda v: max(0, min(110, int((172 - v) * 2.2))))); under.alpha_composite(a); return under
G = Image.new('RGBA', (4 * 384, 384))
for i in range(4): G.paste(lying(i), (i * 384, 0))
G.save(P + 'ground.webp', quality=86, method=6)
for n in ('land', 'ford'): live(Image.open(f'out/{n}.png').convert('RGB'), 1.38, 1.1).save(f'{P}{n}.webp', quality=82, method=6)
for a, b in (('a', 'archer'), ('d', 'drummer'), ('dragon', 'dragon'), ('wood', 'wood')): live(small(Image.open(f'out/card-{a}.png').convert('RGBA'), 400, 481), 1.3, 1.06).save(f'{P}card-{b}.webp', quality=88, method=6)
for f in sorted(os.listdir(P)): print(f, Image.open(P + f).size, os.path.getsize(P + f) // 1024, 'KB')
