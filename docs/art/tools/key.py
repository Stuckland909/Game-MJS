#!/usr/bin/env python3
"""Lifts the figures of an enemy sheet off its flat blue background.
Usage: python3 -I key.py <sheet.png> <key> unitA unitB [unitC ...] [--out <folder>]
The sheet shows the figures side by side on flat blue, in the order of the unit names.
Writes into <folder>/out (default: beside this file):
  foe-<unit>.webp   720 px tall, clear background: the form of the figures in src/game/art
  <unit>.webp       the same figure on parchment, 512 px tall
  <key>.json        boxes, cuts, and for each gap between figures its width and its ink (0.0 means clear blue)
and into <folder>/qa: <key>-check.jpg, each figure on dark green, on pale stone, and its tile. Look at it.
A good sheet prints ink 0.0 for every gap and False for every edge flag.
Needs numpy and Pillow. scipy is used when present."""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))

def matte(im):
    """Alpha from how blue a pixel is against the sheet's own background, then the blue taken out of the edges."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    h, w, _ = a.shape
    c = np.concatenate([a[:40, :40].reshape(-1, 3), a[:40, -40:].reshape(-1, 3), a[-40:, :40].reshape(-1, 3), a[-40:, -40:].reshape(-1, 3)])
    bg = np.median(c, axis=0)
    bgdom = bg[2] - max(bg[0], bg[1])
    assert bgdom > 35, f'the background is not blue enough to key: {bg}'
    dom = a[..., 2] - np.maximum(a[..., 0], a[..., 1])
    # A shadow on the blue is a darker blue. Scale the test by brightness so it is taken out too.
    lum = a.max(axis=2) / max(bg.max(), 1)
    rel = dom / np.maximum(bgdom * np.clip(lum, 0.35, 1.2), 1)
    lo, hi = 0.22, 0.62
    alpha = 1 - np.clip((rel - lo) / (hi - lo), 0, 1)
    # Take the blue spill out, and un-mix the edge colour from the background.
    out = a.copy()
    cap = np.maximum(a[..., 0], a[..., 1]) + 6
    out[..., 2] = np.minimum(a[..., 2], cap)
    edge = (alpha > 0.02) & (alpha < 0.98)
    for ch in range(3):
        un = (a[..., ch] - (1 - alpha) * bg[ch]) / np.maximum(alpha, 0.05)
        out[..., ch] = np.where(edge, np.clip(un, 0, 255), out[..., ch])
    out[..., 2] = np.where(edge, np.minimum(out[..., 2], np.maximum(out[..., 0], out[..., 1]) + 6), out[..., 2])
    # Blue that belongs to the figure (a painted shield, a gem, a cold highlight) sits away from the flat
    # background. A dark blue more than a few pixels from true background stays whole, in its own colour.
    dist = np.sqrt(((a - bg[None, None, :]) ** 2).sum(axis=2))
    near = dist < 38
    for _ in range(4):  # grow by four pixels, up, down, left and right
        p = np.pad(near, 1)
        near = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    # Only a dark blue is kept this way. A glow or smoke over the background is a lighter mix and is keyed as usual.
    keep = ~near & (lum < 0.62)
    alpha[keep] = 1
    out[keep] = a[keep]
    rgba = np.dstack([out, alpha * 255]).clip(0, 255).astype(np.uint8)
    res = Image.fromarray(rgba, 'RGBA')
    # Drop specks: keep only alpha that survives a small opening.
    al = res.getchannel('A')
    solid = al.point(lambda v: 255 if v > 128 else 0).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(7))
    al = Image.fromarray(np.minimum(np.asarray(al), np.asarray(solid)))
    res.putalpha(al)
    return res, [float(x) for x in bg]

def split(rgba, n=3):
    """Three figures by the empty columns between them. Returns the boxes and how empty each gap is."""
    al = np.asarray(rgba.getchannel('A')).astype(np.float32) / 255
    col = (al > 0.5).sum(axis=0)
    w = len(col)
    k = 5
    sm = np.convolve(col, np.ones(2 * k + 1) / (2 * k + 1), mode='same')
    cuts, gaps = [], []
    for i in range(1, n):
        a, b = int(w * (i / n - 0.14)), int(w * (i / n + 0.14))
        seg = sm[a:b]; lo = seg.min()
        idx = np.where(seg <= lo + 0.5)[0]
        # the middle of the widest run of the emptiest columns
        runs = np.split(idx, np.where(np.diff(idx) > 1)[0] + 1)
        run = max(runs, key=len)
        cuts.append(a + int(run[len(run) // 2])); gaps.append({'width': int(len(run)), 'ink': round(float(lo) / al.shape[0], 4)})
    xs = [0] + cuts + [w]
    boxes = []
    for i in range(n):
        part = al[:, xs[i]:xs[i + 1]] > 0.5
        ys, xx = np.where(part)
        boxes.append((xs[i] + int(xx.min()), int(ys.min()), xs[i] + int(xx.max()) + 1, int(ys.max()) + 1))
    return boxes, cuts, gaps

def drop_strays(fig, left, right):
    """A piece of a neighbour that strayed across the cut: a small part that touches the cut side of the crop. It is cleared."""
    try:
        from scipy import ndimage
    except ImportError:
        print('scipy is missing: strays at a cut are not cleared. Check the figures by eye.')
        return fig
    al = np.asarray(fig.getchannel('A')).copy()
    lab, n = ndimage.label(al > 128)
    if n < 2: return fig
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)); big = sizes.max()
    for j in range(1, n + 1):
        if sizes[j - 1] > 0.05 * big: continue
        ys, xs = np.where(lab == j)
        if (left and xs.min() <= 8) or (right and xs.max() >= al.shape[1] - 9):
            # clear the part and its soft edge
            m = ndimage.binary_dilation(lab == j, iterations=4)
            al[m] = 0
    out = fig.copy(); out.putalpha(Image.fromarray(al))
    bb = out.getchannel('A').point(lambda v: 255 if v > 128 else 0).getbbox()
    return out.crop((max(0, bb[0] - 6), max(0, bb[1] - 6), min(out.width, bb[2] + 6), min(out.height, bb[3] + 6)))

def parchment(w, h, seed):
    rng = np.random.default_rng(seed)
    base = np.array([226, 204, 168], np.float32)
    lowf = Image.fromarray((rng.random((h // 24 + 2, w // 24 + 2)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    lowf = (np.asarray(lowf).astype(np.float32) - 127) / 127
    grain = rng.normal(0, 1.6, (h, w))
    yy, xx = np.mgrid[0:h, 0:w]
    vig = 1 - 0.06 * (((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    img = (base[None, None, :] * vig[..., None]) + (lowf * 5 + grain)[..., None]
    return Image.fromarray(img.clip(0, 255).astype(np.uint8), 'RGB')

def tile(fig, seed):
    """The figure on parchment at 512 px tall, with a soft shadow at its feet, as a cast tile is."""
    H = 512; fh = int(H * 0.86)
    f = fig.resize((max(1, round(fig.width * fh / fig.height)), fh), Image.LANCZOS)
    W = f.width + 56
    bg = parchment(W, H, seed).convert('RGBA')
    sh = Image.new('L', (W, H), 0)
    from PIL import ImageDraw
    d = ImageDraw.Draw(sh); cx = W // 2; gy = int(H * 0.06) + fh - 6
    d.ellipse([cx - f.width * 0.42, gy - 12, cx + f.width * 0.42, gy + 16], fill=95)
    sh = sh.filter(ImageFilter.GaussianBlur(10))
    shadow = Image.new('RGBA', (W, H), (60, 42, 24, 0)); shadow.putalpha(sh)
    bg = Image.alpha_composite(bg, shadow)
    bg.alpha_composite(f, ((W - f.width) // 2, int(H * 0.06)))
    return bg.convert('RGB')

def main():
    global HERE
    args = sys.argv[1:]
    if '--out' in args:
        i = args.index('--out'); HERE = args[i + 1]; del args[i:i + 2]
    src, key, units = args[0], args[1], args[2:]
    im = Image.open(src)
    rgba, bg = matte(im)
    boxes, cuts, gaps = split(rgba, len(units))
    meta = {'key': key, 'src': list(im.size), 'bg': bg, 'cuts': cuts, 'gaps': gaps, 'units': {}}
    os.makedirs(f'{HERE}/out', exist_ok=True); os.makedirs(f'{HERE}/qa', exist_ok=True)
    figs = []
    for i, (u, b) in enumerate(zip(units, boxes)):
        m = 6
        b2 = (max(0, b[0] - m), max(0, b[1] - m), min(im.width, b[2] + m), min(im.height, b[3] + m))
        fig = rgba.crop(b2)
        # A stray is only possible where the figure's box runs up to the cut itself.
        fig = drop_strays(fig, left=(i > 0 and b[0] - cuts[i - 1] <= 1), right=(i < len(units) - 1 and cuts[i] - b[2] <= 1))
        foe = fig.resize((max(1, round(fig.width * 720 / fig.height)), 720), Image.LANCZOS)
        foe.save(f'{HERE}/out/foe-{u}.webp', quality=90, method=6)
        t = tile(fig, 100 + i + sum(map(ord, key)))
        t.save(f'{HERE}/out/{u}.webp', quality=84, method=6)
        meta['units'][u] = {'foe': {'file': f'foe-{u}.webp', 'w': foe.width, 'h': 720, 'kb': os.path.getsize(f'{HERE}/out/foe-{u}.webp') // 1024},
                            'tile': {'file': f'{u}.webp', 'w': t.width, 'h': 512, 'kb': os.path.getsize(f'{HERE}/out/{u}.webp') // 1024},
                            'box': list(b2), 'touchesEdge': bool(b[0] <= 1 or b[2] >= im.width - 1 or b[1] <= 1 or b[3] >= im.height - 1)}
        figs.append((foe, t))
    json.dump(meta, open(f'{HERE}/out/{key}.json', 'w'), indent=1)
    # check sheet: each figure on dark green and on pale stone, then its parchment tile
    Hc = 720; W = sum(f.width * 2 + t.width * Hc // 512 + 60 for f, t in figs) + 20
    o = Image.new('RGB', (W, Hc + 20), '#202020'); x = 10
    for f, t in figs:
        for col in ('#2f4a33', '#cfc8b8'):
            p = Image.new('RGBA', (f.width + 16, Hc), col); p.alpha_composite(f, (8, 0)); o.paste(p.convert('RGB'), (x, 10)); x += f.width + 20
        tt = t.resize((t.width * Hc // 512, Hc)); o.paste(tt, (x, 10)); x += tt.width + 20
    o.save(f'{HERE}/qa/{key}-check.jpg', quality=85)
    print(key, 'cuts', cuts, 'gaps', gaps, {u: (v['foe']['w'], v['foe']['kb'], v['touchesEdge']) for u, v in meta['units'].items()})

if __name__ == '__main__':
    main()
