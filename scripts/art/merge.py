"""Adds reviewed pairings to the game. Usage: python3 -I merge.py <repo root> <artgen dir> key...
Each prompt names the gender painted, m or f. The second painting of a pairing has a key that ends in -m or -f."""
import json, shutil, sys
root, A, keys = sys.argv[1], sys.argv[2], sys.argv[3:]
P = {p['key']: p for p in json.load(open(A + '/prompts.json'))}
mp = root + '/src/game/config/art-manifest.json'
m = json.load(open(mp, encoding='utf8'))
added = 0
for k in keys:
    p = P[k]; meta = json.load(open(f'{A}/out/{k}.json'))
    tiers = []
    for i, t in enumerate(meta['tiles']):
        assert t['kb'] < 200
        shutil.copyfile(f"{A}/out/{k}-t{i + 1}.webp", f"{root}/src/game/art/cast/tiers/{k}-t{i + 1}.webp")
        tiers.append({'file': t['file'], 'w': t['w'], 'h': t['h'], 'kb': t['kb'], 'tier': f't{i + 1}', 'label': p['labels'][i], 'alt': p['alts'][i]})
    shutil.copyfile(f'{A}/out/{k}.jpg', f'{root}/docs/art/sheets/{k}.jpg')
    m['sheets'][k] = {'file': f'sheets/{k}.jpg', 'w': meta['w'], 'h': meta['h']}
    m['subjects'][k] = {'character': None, 'race': p['race'], 'class': p['class'], 'spec': None, 'gender': p['gender'], 'sheet': f'sheets/{k}.jpg', 'cuts': meta['cuts'], 'tiers': tiers}
    added += 1
json.dump(m, open(mp, 'w', encoding='utf8'), indent=1, ensure_ascii=False); open(mp, 'a').write('\n')
print('added', added, 'subjects now', len(m['subjects']))
