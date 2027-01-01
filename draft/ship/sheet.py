# sheet.py OUT BG name… : pictures side by side on one colour
import sys; from PIL import Image
o, bg, *n = sys.argv[1:]; a = [Image.open(f"pics/{q}.png").convert("RGBA") for q in n]; W = Image.new("RGBA", (sum(i.width for i in a), max(i.height for i in a)), bg); x = 0
for i in a: W.alpha_composite(i, (x, 0)); x += i.width
W.convert("RGB").save(f"pics/{o}.png")
