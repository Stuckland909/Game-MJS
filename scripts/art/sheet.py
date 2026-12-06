"""A contact sheet of cut tiles for review. Usage: python3 -I sheet.py <outdir> <result.jpg> key..."""
import sys
from PIL import Image, ImageDraw
out, dest, keys = sys.argv[1], sys.argv[2], sys.argv[3:]
H = 250
rows = []
for k in keys:
    ts = [Image.open(f'{out}/{k}-t{i}.webp').convert('RGB') for i in (1, 2, 3)]
    ts = [t.resize((round(t.size[0] * H / t.size[1]), H)) for t in ts]
    row = Image.new('RGB', (sum(t.size[0] for t in ts) + 24, H + 16), (30, 30, 40))
    x = 4
    for t in ts:
        row.paste(t, (x, 14)); x += t.size[0] + 8
    ImageDraw.Draw(row).text((4, 1), k, fill=(255, 255, 255))
    rows.append(row)
cols = 2 if len(rows) > 3 else 1
per = -(-len(rows) // cols)
colw = max(r.size[0] for r in rows)
sheet = Image.new('RGB', (colw * cols + 8 * (cols - 1), per * (H + 20)), (10, 10, 14))
for i, r in enumerate(rows):
    sheet.paste(r, ((i // per) * (colw + 8), (i % per) * (H + 20)))
sheet.save(dest, 'JPEG', quality=72)
print(sheet.size)
