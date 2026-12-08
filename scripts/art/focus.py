"""Finds the head of each painted figure and writes head points for thumbs.py.
Usage: python3 -I scripts/art/focus.py <repo root> <out.json> [--all]
A tile that already holds a head point keeps it unless --all is given. The result is a guess from the
figure's outline: look at the faces it gives before it ships, and correct by hand in the out file."""
import json, sys
import numpy as np
from PIL import Image

root, out = sys.argv[1], sys.argv[2]
every = '--all' in sys.argv
m = json.load(open(root + '/src/game/config/art-manifest.json', encoding='utf8'))
cast = root + '/src/game/art/cast'


def head(path, race):
    im = Image.open(path).convert('RGB')
    w0, h0 = im.size
    s = 256 / h0
    im = im.resize((max(8, round(w0 * s)), 256), Image.LANCZOS)
    a = np.asarray(im).astype(np.int16)
    h, w, _ = a.shape
    # Parchment is light and warm. Ink is anything far from the tile's own paper colour.
    edge = np.concatenate([a[:6].reshape(-1, 3), a[:, :3].reshape(-1, 3), a[:, -3:].reshape(-1, 3)])
    paper = np.median(edge, axis=0)
    ink = (np.abs(a - paper).sum(axis=2) > 90)
    rows = ink.sum(axis=1)
    live = np.where(rows > max(2, 0.03 * w))[0]
    if len(live) == 0:
        return None
    top, bottom = int(live[0]), int(live[-1])
    tall = bottom - top
    # The body's middle: where the ink sits across the torso and hips.
    band = ink[top + int(0.35 * tall): top + int(0.7 * tall)]
    cols = band.sum(axis=0).astype(float)
    xs = np.arange(w)
    cx = float((cols * xs).sum() / max(1.0, cols.sum()))
    # The head's crown: the first row with ink over the body, so a staff held out to one side is passed by.
    half = max(4, int(0.14 * w))
    lo, hi = max(0, int(cx) - half), min(w, int(cx) + half)
    crown = top
    for y in range(top, bottom):
        if ink[y, lo:hi].sum() >= max(3, 0.2 * (hi - lo)):
            crown = y
            break
    share = 0.105 if race == 'dwarf' else 0.07
    deep = max(4, int(share * 2 * (bottom - crown)))
    block = ink[crown: crown + deep, lo:hi].sum(axis=0).astype(float)
    hx = float((block * np.arange(lo, hi)).sum() / max(1.0, block.sum()))
    hy = crown + share * (bottom - crown)
    return [round(hx / w, 3), round(hy / h, 3)]


found = {}
for key, sub in m['subjects'].items():
    for t in sub['tiers']:
        if 'focus' in t and not every:
            continue
        p = head(f"{cast}/{t['file']}", sub['race'])
        if p:
            found[t['file'].split('/')[-1][:-5]] = p
json.dump({'focus': found}, open(out, 'w'), indent=1)
print('head points', len(found))
