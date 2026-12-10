"""Fits a painted scene to the game's picture size.
Usage: python3 -I scene.py <painted.png> <out.webp>
Writes a WebP of 1200 by 800, cropped to 3:2 from the centre if needed, at most about 200 KB.
Used for the place paintings (place-<id>.webp) and the mount paintings (mount-<id>.webp). Needs Pillow."""
import os, sys
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
w, h = im.size; want = 3 / 2
if abs(w / h - want) > 0.01:
    if w / h > want: nw = round(h * want); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
    else: nh = round(w / want); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
im = im.resize((1200, 800), Image.LANCZOS)
for q in (82, 78, 74, 70):
    im.save(out, quality=q, method=6)
    if os.path.getsize(out) <= 200 * 1024: break
print(out, im.size, os.path.getsize(out) // 1024, 'KB', 'quality', q)
