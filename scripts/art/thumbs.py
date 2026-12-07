"""Adds head points and small copies to the art manifest.
Usage: python3 -I scripts/art/thumbs.py <repo root> [portrait-focus.json]
A tile taller than 512 px gets a copy 256 px tall in cast/thumbs, for frames that draw the figure small.
Head points come from the focus file, keyed "<subject>-t1". A tile with none keeps what the manifest holds."""
import io, json, os, sys
from PIL import Image
root = sys.argv[1]
mp = root + '/src/game/config/art-manifest.json'
m = json.load(open(mp, encoding='utf8'))
focus = json.load(open(sys.argv[2]))['focus'] if len(sys.argv) > 2 else {}
cast = root + '/src/game/art/cast'
os.makedirs(cast + '/thumbs', exist_ok=True)
made = 0; total = 0
for key, s in m['subjects'].items():
    for t in s['tiers']:
        name = os.path.basename(t['file'])[:-5]
        if name in focus: t['focus'] = focus[name]
        if t['h'] > 512:
            im = Image.open(f"{cast}/{t['file']}").convert('RGB')
            w = max(16, round(im.size[0] * 256 / im.size[1]))
            im = im.resize((w, 256), Image.LANCZOS)
            b = io.BytesIO(); im.save(b, 'WEBP', quality=72, method=6)
            open(f"{cast}/thumbs/{name}.webp", 'wb').write(b.getvalue())
            t['thumb'] = {'file': f'thumbs/{name}.webp', 'w': w, 'h': 256, 'kb': max(1, round(len(b.getvalue()) / 1024))}
            made += 1; total += len(b.getvalue())
json.dump(m, open(mp, 'w', encoding='utf8'), indent=1, ensure_ascii=False); open(mp, 'a').write('\n')
print('thumbs', made, 'bytes', total, 'focus points', sum(1 for s in m['subjects'].values() for t in s['tiers'] if 'focus' in t))
