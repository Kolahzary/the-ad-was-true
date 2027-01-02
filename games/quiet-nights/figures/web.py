# web.py : makes the small pictures of the page out of the big ones in out/
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
CREW = dict(s="gregor", g="nila", f="henrik", m="amara", c="alfons", b="jonte")
for n in sorted(os.listdir(HERE + "/out")):
    k = n[:-4]
    who = k.split("-")
    name = f"{CREW[who[0]]}-{who[1]}" if who[0] in CREW else k
    a = Image.open(f"{HERE}/out/{n}").convert("RGBA")
    w = a.width if k == "ship" else 200 if who[0] not in CREW else 210 if who[1] in "45" else 290
    if w < a.width:
        a = a.resize((w, round(a.height * w / a.width)), Image.LANCZOS)
    a.save(f"{HERE}/../pictures/{name}.webp", quality=84, method=6)
