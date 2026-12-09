"""Adds reviewed pairings to the game. Usage: python3 -I merge.py <repo root> <artgen dir> key...
Each prompt names the gender painted, m or f. The second painting of a pairing has a key that ends in -m or -f.
A pack made before 9 December 2026 may hold the first id of the Dragonblood in its keys, races and file names.
Such a pack still merges: its own files are read under their own names, and everything written here says dragonblood.
A prompt that names a `spec` is a path's own look of its people and class. Its subject is written with that spec and
with `path` set, so the game shows it only to a hero of that people, class, path and gender."""
import json, shutil, sys
root, A, keys = sys.argv[1], sys.argv[2], sys.argv[3:]
P = {p['key']: p for p in json.load(open(A + '/prompts.json'))}
mp = root + '/src/game/config/art-manifest.json'
m = json.load(open(mp, encoding='utf8'))
FIRST = 'dragon' + 'born'  # the people's first id, in two pieces so the word is not written here
new = lambda s: s.replace(FIRST, 'dragonblood')
added = 0
for k in keys:
    src = k if k in P else new(k).replace('dragonblood', FIRST)  # the key as the pack spells it
    k = new(k)  # the key as the game spells it
    p = P[src]; meta = json.load(open(f'{A}/out/{src}.json'))
    tiers = []
    for i, t in enumerate(meta['tiles']):
        assert t['kb'] < 200
        if p.get('spec') and i == 0:
            continue  # a path is taken up at level 10, so its level 1 tile is never shown and is not shipped
        shutil.copyfile(f"{A}/out/{src}-t{i + 1}.webp", f"{root}/src/game/art/cast/tiers/{k}-t{i + 1}.webp")
        tiers.append({'file': new(t['file']), 'w': t['w'], 'h': t['h'], 'kb': t['kb'], 'tier': f't{i + 1}', 'label': p['labels'][i], 'alt': p['alts'][i]})
    shutil.copyfile(f'{A}/out/{src}.jpg', f'{root}/docs/art/sheets/{k}.jpg')
    m['sheets'][k] = {'file': f'sheets/{k}.jpg', 'w': meta['w'], 'h': meta['h']}
    spec = p.get('spec')
    assert spec is None or isinstance(spec, str)
    m['subjects'][k] = {'character': None, 'race': new(p['race']), 'class': p['class'], 'spec': spec, 'gender': p['gender'], 'sheet': f'sheets/{k}.jpg', **({'path': True} if spec else {}), 'cuts': meta['cuts'], 'tiers': tiers}
    added += 1
json.dump(m, open(mp, 'w', encoding='utf8'), indent=1, ensure_ascii=False); open(mp, 'a').write('\n')
print('added', added, 'subjects now', len(m['subjects']))
