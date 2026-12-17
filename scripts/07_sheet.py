#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""07_sheet.py <فيديو> [--every 2] [--from 0] [--to نهاية] [--cols 5]

لوحة إطارات مرقّمة بالثواني من فيديو (المونتاج الناتج أو أي مقطع) ← <نفس المجلد>/<الاسم>_sheet[_N].jpg
اقرأ اللوحات بأداة Read وراجع: اللقطات، الرسومات، الانتقالات، العلامة المائية، ما فيه لقطة سودا أو مكررة.
"""
import sys, os, subprocess, math
if os.name == 'nt' and not sys.flags.utf8_mode:
    os.environ['PYTHONUTF8'] = '1'; sys.exit(subprocess.call([sys.executable, '-X', 'utf8', *sys.argv]))
from PIL import Image, ImageDraw, ImageFont

a = sys.argv[1:]
if not a: print(__doc__); sys.exit(2)
V = a[0]
opt = lambda k, d: float(a[a.index(k) + 1]) if k in a else d
every, t0 = opt('--every', 2.0), opt('--from', 0.0)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', V], capture_output=True, text=True).stdout.strip())
t1 = opt('--to', dur); cols = int(opt('--cols', 5))
times = []; t = t0
while t < t1 - 0.05: times.append(round(t, 2)); t += every
try: font = ImageFont.truetype('arial.ttf', 22)
except Exception: font = ImageFont.load_default()
tiles = []
base = os.path.splitext(V)[0]
for t in times:
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', V, '-frames:v', '1', '-vf', 'scale=384:-2', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True)
    if not r.stdout: continue
    import io
    im = Image.open(io.BytesIO(r.stdout)).convert('RGB')
    d = ImageDraw.Draw(im); lab = '%.1f' % t
    d.rectangle([0, 0, 14 * len(lab) + 10, 28], fill=(0, 0, 0)); d.text((5, 2), lab, fill=(255, 230, 0), font=font)
    tiles.append(im)
per = cols * 4
outs = []
for k in range(0, len(tiles), per):
    chunk = tiles[k:k + per]; tw, th = chunk[0].width, max(i.height for i in chunk)
    rows = math.ceil(len(chunk) / cols)
    sh = Image.new('RGB', (cols * tw, rows * th), (0, 0, 0))
    for i, im in enumerate(chunk): sh.paste(im, ((i % cols) * tw, (i // cols) * th))
    p = '%s_sheet%s.jpg' % (base, '' if k == 0 else '_%d' % (k // per + 1)); sh.save(p, quality=82); outs.append(p)
for p in outs: print(p.replace('\\', '/'))
