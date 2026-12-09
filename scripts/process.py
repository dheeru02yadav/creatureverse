# assets-src/*.png -> public/assets/**/*.webp. char: white bg removed + trimmed. row: white bg removed, then
# sliced into N subjects by empty column gaps. bg: resized. Finally writes public/assets/manifest.json.
import sys, os, glob, json, subprocess
from PIL import Image, ImageFilter
import numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC, OUT = os.path.join(ROOT, 'assets-src'), os.path.join(ROOT, 'public', 'assets')
force = '--force' in sys.argv
meta = json.loads(subprocess.check_output(['node', '-e',
  "import('./scripts/assets.mjs').then(m=>console.log(JSON.stringify(m.ASSETS.map(a=>({id:a.id,kind:a.kind,names:a.names||null})))))"], cwd=ROOT))
kinds = {a['id']: a for a in meta}

def cutout(im):
    a = np.asarray(im).astype(int)
    white = (a.min(axis=2) > 228) & ((a.max(axis=2) - a.min(axis=2)) < 24)
    bgm = np.zeros_like(white)
    bgm[0, :] = white[0, :]; bgm[-1, :] = white[-1, :]; bgm[:, 0] = white[:, 0]; bgm[:, -1] = white[:, -1]
    for _ in range(6000):
        g = bgm.copy()
        g[1:, :] |= bgm[:-1, :]; g[:-1, :] |= bgm[1:, :]; g[:, 1:] |= bgm[:, :-1]; g[:, :-1] |= bgm[:, 1:]
        g &= white
        if (g == bgm).all(): break
        bgm = g
    alpha = Image.fromarray(np.where(bgm, 0, 255).astype('uint8'), 'L').filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1))
    rgba = im.convert('RGBA'); rgba.putalpha(alpha)
    return rgba

def save_char(rgba, out, size=640):
    al = rgba.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    bbox = al.getbbox()
    if bbox: rgba = rgba.crop(bbox)
    rgba.thumbnail((size, size), Image.LANCZOS)
    s = max(rgba.size); pad = int(s * 0.04)
    canvas = Image.new('RGBA', (s + 2 * pad, s + 2 * pad), (0, 0, 0, 0))
    canvas.paste(rgba, ((canvas.width - rgba.width) // 2, canvas.height - rgba.height - pad), rgba)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    canvas.save(out, 'WEBP', quality=86)

def slices(rgba, n):
    al = np.asarray(rgba.getchannel('A')) > 40
    col = al.sum(axis=0) > 2
    runs, x = [], 0
    W = len(col)
    while x < W:
        if col[x]:
            s = x
            while x < W and col[x]: x += 1
            runs.append([s, x])
        else: x += 1
    # merge runs separated by small gaps until we have n
    runs = [r for r in runs if r[1] - r[0] > 6]
    while len(runs) > n:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = int(np.argmin(gaps)); runs[i] = [runs[i][0], runs[i + 1][1]]; del runs[i + 1]
    if len(runs) < n:  # fallback: equal split
        runs = [[int(W * i / n), int(W * (i + 1) / n)] for i in range(n)]
    return [rgba.crop((s, 0, e, rgba.height)) for s, e in runs]

for src in sorted(glob.glob(os.path.join(SRC, '**', '*.png'), recursive=True)):
    rel = os.path.relpath(src, SRC)[:-4]
    a = kinds.get(rel)
    if not a: continue
    folder = os.path.dirname(rel)
    if a['kind'] == 'row':
        targets = [os.path.join(OUT, folder, nm + '.webp') for nm in a['names']]
    else:
        targets = [os.path.join(OUT, rel + '.webp')]
    if not force and all(os.path.exists(t) and os.path.getmtime(t) >= os.path.getmtime(src) for t in targets): continue
    im = Image.open(src).convert('RGB')
    if a['kind'] == 'bg':
        im.thumbnail((1920, 1920), Image.LANCZOS); os.makedirs(os.path.dirname(targets[0]), exist_ok=True)
        im.save(targets[0], 'WEBP', quality=80); print('bg', rel); continue
    rgba = cutout(im)
    if a['kind'] == 'row':
        for part, t in zip(slices(rgba, len(a['names'])), targets): save_char(part, t)
        print('row', rel, len(targets))
    else:
        save_char(rgba, targets[0], 900 if rel.startswith('logo') else 640); print('char', rel)

files = sorted(os.path.relpath(p, os.path.join(ROOT, 'public')).replace(os.sep, '/')
               for p in glob.glob(os.path.join(OUT, '**', '*.webp'), recursive=True))
json.dump({'files': ['/' + f for f in files]}, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print('manifest', len(files))
