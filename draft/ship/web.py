import os; from PIL import Image
os.makedirs("out/web", exist_ok=True)
for n in os.listdir("pics"):
    k = n[:-4]
    if not (k == "ship" or k[:3] in ("fan", "por", "bla") or (len(k) == 3 and k[1] == "-")): continue
    a = Image.open("pics/" + n).convert("RGBA"); w = dict(ship=a.width).get(k, 200 if len(k) > 3 else 210 if k[2] in "45" else 290); a = a.resize((w, round(a.height * w / a.width)), Image.LANCZOS) if w < a.width else a; a.save(f"out/web/{k}.webp", quality=84, method=6)
