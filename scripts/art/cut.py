"""Cuts one progression sheet into three tier tiles. Usage: python3 -I cut.py <sheet image> <key> <outdir>"""
import json, sys, io
from PIL import Image, ImageFilter
src, key, out = sys.argv[1], sys.argv[2], sys.argv[3]
im = Image.open(src).convert('RGB')
W, H = im.size
small = im.resize((W // 2, H // 2), Image.BILINEAR)
w, h = small.size
px = small.load()
# The parchment: the median colour of the four corners.
corner = []
for (x0, y0) in [(0, 0), (w - 30, 0), (0, h - 30), (w - 30, h - 30)]:
    for x in range(x0, x0 + 30, 3):
        for y in range(y0, y0 + 30, 3): corner.append(px[x, y])
bg = tuple(sorted(c[i] for c in corner)[len(corner) // 2] for i in range(3))
y0, y1 = int(h * 0.06), int(h * 0.84)
ink = []
for x in range(w):
    n = 0
    for y in range(y0, y1, 2):
        p = px[x, y]
        if max(abs(p[0] - bg[0]), abs(p[1] - bg[1]), abs(p[2] - bg[2])) > 46: n += 1
    ink.append(n / ((y1 - y0) / 2))
k = 6
sm = [sum(ink[max(0, i - k): i + k + 1]) / len(ink[max(0, i - k): i + k + 1]) for i in range(w)]
def gap(a, b):
    lo = min(sm[a:b]); thr = lo + 0.012
    best = (0, a, a)
    i = a
    while i < b:
        if sm[i] <= thr:
            j = i
            while j < b and sm[j] <= thr: j += 1
            if j - i > best[0]: best = (j - i, i, j)
            i = j
        else: i += 1
    return (best[1] + best[2]) // 2, lo
c1, q1 = gap(int(w * 0.20), int(w * 0.46))
c2, q2 = gap(int(w * 0.54), int(w * 0.80))
cuts = [c1 * 2, c2 * 2]
edges = [0, cuts[0], cuts[1], W]
tiles = []
for i in range(3):
    t = im.crop((edges[i], 0, edges[i + 1], H))
    th = int(sys.argv[4]) if len(sys.argv) > 4 else 512
    t = t.resize((max(16, round(t.size[0] * th / H)), th), Image.LANCZOS)
    q = 70
    while True:
        b = io.BytesIO(); t.save(b, 'WEBP', quality=q, method=6)
        if len(b.getvalue()) < 48000 or q <= 46: break
        q -= 6
    name = f'{key}-t{i + 1}.webp'
    open(f'{out}/{name}', 'wb').write(b.getvalue())
    tiles.append({'file': f'tiers/{name}', 'w': t.size[0], 'h': t.size[1], 'kb': max(1, round(len(b.getvalue()) / 1024))})
sheet = im.resize((1024, round(H * 1024 / W)), Image.LANCZOS)
sheet.save(f'{out}/{key}.jpg', 'JPEG', quality=80)
json.dump({'key': key, 'w': sheet.size[0], 'h': sheet.size[1], 'cuts': [round(c * 1024 / W) for c in cuts], 'tiles': tiles, 'gapInk': [round(q1, 3), round(q2, 3)], 'src': [W, H]}, open(f'{out}/{key}.json', 'w'))
print(key, 'cuts', cuts, 'gap ink', round(q1, 3), round(q2, 3), 'kb', [t['kb'] for t in tiles], 'widths', [t['w'] for t in tiles])
