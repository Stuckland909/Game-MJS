"""Fetches paintings that wait in Figma and cuts each into three tiles.

Usage: python3 -I fetch_pending.py <repo root> <this folder> [key ...]
With no keys it takes every painting in pending.json. It skips a file already in src/.
"""
import json, os, subprocess, sys
root, here, want = sys.argv[1], sys.argv[2], sys.argv[3:]
pend = {k: v for k, v in json.load(open(os.path.join(here, 'pending.json'))).items() if isinstance(v, dict)}
os.makedirs(os.path.join(here, 'src'), exist_ok=True)
os.makedirs(os.path.join(here, 'out'), exist_ok=True)
ok, bad = [], []
for key, rec in pend.items():
    if want and key not in want:
        continue
    png = os.path.join(here, 'src', key + '.png')
    if not os.path.exists(png):
        got = subprocess.run(['curl', '-f', '-sS', '-L', '-m', '90', '-o', png, rec['url']])
        if got.returncode:
            bad.append(key)
            continue
    cut = subprocess.run([sys.executable, '-I', os.path.join(root, 'scripts', 'art', 'cut.py'), png, key, os.path.join(here, 'out')])
    (ok if cut.returncode == 0 else bad).append(key)
print('cut:', ' '.join(ok))
print('failed:', ' '.join(bad))
