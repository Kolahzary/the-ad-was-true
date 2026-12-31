# Packs what was rendered into out/ into the sheets of the game and writes src/cuts.ts. Run it where out/ is.
from PIL import Image
import json, os
G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', ''); cuts = {}
def sheet(names, cols, w, h, out, q=88):
    W = Image.new('RGBA', (cols * w, -(-len(names) // cols) * h)); cuts[out] = []
    for i, n in enumerate(names):
        p = Image.open(f'out/{n}.png').convert('RGBA').convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA'); W.paste(p, (i % cols * w, i // cols * h)); b = p.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox() or (0, 0, w, h); cuts[out].append([round(v, 3) for v in (max(0, b[0] - 1) / w, 1 - min(h, b[3] + 1) / h, min(w, b[2] + 1) / w, 1 - max(0, b[1] - 1) / h)])
    W.save(G + f'pictures/{out}.webp', quality=q, method=6, exact=False); print(out, W.size, os.path.getsize(G + f'pictures/{out}.webp') // 1024, 'KB')
sheet([f'z/z{k}-{i}' for k in range(4) for i in range(8)] + [f'z/z{k}-{i}' for k in range(4) for i in range(8, 12)], 8, 128, 144, 'horde')
sheet([f'aim/{k}-{i}' for k in 'sabtme' for i in range(10)], 10, 192, 216, 'squad', 86); sheet([f's/{k}-{i}' for k in 'abtme' for i in range(8)], 8, 176, 231, 'hero', 86)
sheet([f'b/big-{i}' for i in range(8)], 4, 320, 320, 'big'); sheet([f'b/boss-{i}' for i in range(11)], 4, 384, 384, 'boss'); sheet([f'b/drum-{i}' for i in range(8)], 4, 224, 258, 'drum'); sheet(['gun/loose'], 1, 256, 256, 'gun')
Image.open('out/sand.png').convert('RGB').save(G + 'pictures/sand.webp', quality=82)
open(G + 'src/cuts.ts', 'w').write('// What part of its field every figure fills: left, bottom, right, top. Made together with the pictures.\nexport const CUTS = ' + json.dumps(cuts) + ';\n')
