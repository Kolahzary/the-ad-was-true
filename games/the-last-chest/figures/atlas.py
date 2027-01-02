# atlas.py OUT [NAME...] : packs all pictures, or only the named ones: what the other scripts have drawn (OUT/e, OUT/bridge.png, OUT/snail.png, OUT/fork.png) into ../pictures. Needs Pillow
from PIL import Image, ImageEnhance as X; import os, sys
OUT = sys.argv[1]; ONLY = sys.argv[2:]; P = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../pictures/")
def live(a, s, c): al = a.getchannel("A"); b = X.Contrast(X.Color(a.convert("RGB")).enhance(s)).enhance(c); b.putalpha(al); return b
def sheet(names, cols, w, h, out, s=1.15, c=1.06, q=86):
    if ONLY and out not in ONLY: return
    W = Image.new("RGBA", (cols * w, -(-len(names) // cols) * h))
    for i, n in enumerate(names): W.paste(Image.open(f"{OUT}/e/{n}.png").convert("RGBA").convert("RGBa").resize((w, h), Image.LANCZOS).convert("RGBA"), (i % cols * w, i // cols * h))
    live(W, s, c).save(f"{P}{out}.webp", quality=q, method=6); print(out, W.size, os.path.getsize(f"{P}{out}.webp") // 1024, "KB")
D = range(8); HOUSES = ("home", "bakery", "tower", "barn")
# the crowd: three with a sack, a runner, one with gold; the same three without it; one with a shield
sheet([f"t{k}-{d}-{i}" for k in range(9) for i in (0, 2, 4, 6) for d in D], 8, 136, 153, "horde", 1.1, 1.1, 82)
sheet([f"l-{d}-{i}" for i in (0, 2, 4, 6) for d in D] + [f"{k}-{d}-{i}" for k in "anmoced" for i in (0, 1) for d in D], 8, 172, 193, "folk")
sheet([f"cat{d}-{s}-l" for s in range(3) for d in D], 8, 200, 200, "cat"); sheet([f"chest{i}-l" for i in range(5)], 5, 300, 300, "chest"); sheet(["place-l", "wall-l"], 2, 340, 340, "wall")
sheet([w + e for e in ("", "-l", "-w", "-w-l") for w in HOUSES], 4, 400, 400, "house"); sheet(["sack-l", "ball-l", "post-l", "well-l"], 4, 180, 180, "bits"); sheet(["net-l", "ladder-l"], 2, 380, 380, "flat")
for k in ("bridge", "snail", "fork"):
    if ONLY and k not in ONLY: continue
    a = live(Image.open(f"{OUT}/{k}.png").convert("RGBA"), 1.12 if k != "fork" else 1.05, 1.08).convert("RGB"); a.save(f"{P}{k}.webp", quality=78, method=6); print(k, a.size, os.path.getsize(f"{P}{k}.webp") // 1024, "KB")
