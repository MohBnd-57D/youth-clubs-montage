#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""01_ingest.py <work> <مجلد أو ملف> [<مجلد أو ملف> ...] [--step 1.5]

يجرد التصوير الخام ويجهّزه للاختيار:
  • <work>/clips.json  — لكل ملف: id · المسار · فيديو/صورة · المدة · الأبعاد بعد التدوير · fps · صوت؟ · وقت التصوير
                          · shots: حدود اللقطات داخل الملف (لو التسجيل طويل وفيه أكثر من مشهد)
                          · samples: [ثانية, حدّة, حركة] كل --step ثانية (حدّة عالية = صورة واضحة، حركة عالية = اهتزاز أو أكشن)
  • <work>/sheets/<id>.jpg — لوحة إطارات مرقّمة بالثواني لكل ملف (اقرأها بأداة Read لتختار اللحظات)
  • <work>/sheets/_index.jpg — لوحة فهرس: إطار واحد من كل ملف مع رقمه
الترتيب: حسب وقت التصوير (من بيانات الملف، وإلا تاريخ التعديل) — السرد بالمونتاج زمني.
"""
import sys, os, json, subprocess, math, hashlib, datetime
if os.name == 'nt' and not sys.flags.utf8_mode:
    os.environ['PYTHONUTF8'] = '1'; sys.exit(subprocess.call([sys.executable, '-X', 'utf8', *sys.argv]))

VID = {'.mp4', '.mov', '.m4v', '.mkv', '.avi', '.mts', '.m2ts', '.3gp', '.webm'}
IMG = {'.jpg', '.jpeg', '.png', '.webp', '.bmp'}

def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', **kw)

def probe(p):
    r = run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', p])
    if r.returncode: return None
    return json.loads(r.stdout)

def when(info, p):
    tags = (info.get('format', {}) or {}).get('tags', {}) or {}
    for k in ('com.apple.quicktime.creationdate', 'creation_time', 'date'):
        v = tags.get(k)
        if v:
            try: return datetime.datetime.fromisoformat(v.replace('Z', '+00:00')).timestamp()
            except Exception: pass
    return os.path.getmtime(p)

def main():
    a = sys.argv[1:]
    if len(a) < 2: print(__doc__); sys.exit(2)
    step = 1.5
    if '--step' in a:
        i = a.index('--step'); step = float(a[i + 1]); del a[i:i + 2]
    W = os.path.abspath(a[0]); os.makedirs(W + '/sheets', exist_ok=True)
    files = []
    for src in a[1:]:
        if os.path.isdir(src):
            for root, _, fs in os.walk(src):
                for f in sorted(fs):
                    if os.path.splitext(f)[1].lower() in VID | IMG and not f.startswith('.'):
                        files.append(os.path.join(root, f))
        elif os.path.isfile(src): files.append(src)
    if not files: sys.exit('⛔ ما لقيت فيديوهات ولا صور بالمسار')

    try:
        import cv2, numpy as np
    except Exception:
        cv2 = None
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception:
        Image = None

    clips = []
    for p in files:
        p = os.path.abspath(p).replace('\\', '/')
        ext = os.path.splitext(p)[1].lower()
        info = probe(p)
        if not info: print('⚠️ ما انقرأ:', os.path.basename(p)); continue
        vs = [s for s in info['streams'] if s.get('codec_type') == 'video']
        if not vs: continue
        v = vs[0]
        w, h = int(v.get('width', 0)), int(v.get('height', 0))
        rot = 0
        for sd in v.get('side_data_list', []) or []:
            if 'rotation' in sd: rot = int(float(sd['rotation']))
        if 'rotate' in (v.get('tags') or {}): rot = int(v['tags']['rotate'])
        if abs(rot) % 180 == 90: w, h = h, w
        kind = 'image' if ext in IMG else 'video'
        dur = 0.0 if kind == 'image' else float(info['format'].get('duration') or v.get('duration') or 0)
        fr = v.get('avg_frame_rate', '0/1').split('/')
        fps = round(float(fr[0]) / float(fr[1]), 3) if len(fr) == 2 and float(fr[1] or 0) else 0
        clips.append(dict(path=p, name=os.path.basename(p), kind=kind, dur=round(dur, 3), w=w, h=h,
                          orient='v' if h > w else 'h', fps=fps,
                          audio=any(s.get('codec_type') == 'audio' for s in info['streams']),
                          when=when(info, p)))
    clips.sort(key=lambda c: (c['when'], c['name']))
    for i, c in enumerate(clips, 1):
        c['id'] = 'c%03d' % i
        c['when_text'] = datetime.datetime.fromtimestamp(c['when']).strftime('%Y-%m-%d %H:%M')

    font = None
    if Image:
        for f in ('arial.ttf', 'DejaVuSans.ttf', '/System/Library/Fonts/Helvetica.ttc'):
            try: font = ImageFont.truetype(f, 20); break
            except Exception: pass
        font = font or ImageFont.load_default()

    def process(c):
        tile = None
        tag = c['id']
        if c['kind'] == 'image':
            times = [0.0]
        else:
            n = max(1, min(40, int(c['dur'] / step) + 1))
            st = c['dur'] / n
            times = [round(min(c['dur'] - 0.05, st * k + st / 2), 2) for k in range(n)]
        frames = []
        tmp = W + '/sheets/_tmp_%s' % tag
        os.makedirs(tmp, exist_ok=True)
        # إطار لكل زمن (seek سريع)
        for k, t in enumerate(times):
            out = '%s/%03d.jpg' % (tmp, k)
            cmd = ['ffmpeg', '-v', 'error', '-y']
            if c['kind'] == 'video': cmd += ['-ss', str(t)]
            cmd += ['-i', c['path'], '-frames:v', '1', '-vf', 'scale=320:-2', '-q:v', '4', out]
            run(cmd)
            if os.path.exists(out): frames.append((t, out))
        # حدّة وحركة
        samples = []; prev = None
        if cv2 is not None:
            for t, f in frames:
                im = cv2.imread(f, cv2.IMREAD_GRAYSCALE)
                if im is None: continue
                sharp = float(cv2.Laplacian(im, cv2.CV_64F).var())
                small = cv2.resize(im, (64, 36)).astype('float32')
                mot = float(abs(small - prev).mean()) if prev is not None else 0.0
                prev = small
                samples.append([t, round(sharp, 1), round(mot, 1)])
        c['samples'] = samples
        # حدود المشاهد داخل الملف الطويل
        shots = [[0.0, c['dur']]]
        if c['kind'] == 'video' and c['dur'] > 20:
            r = run(['ffmpeg', '-v', 'info', '-i', c['path'], '-an', '-vf', 'scale=160:-2,scdet=threshold=12', '-f', 'null', '-'])
            cuts = []
            for line in r.stderr.splitlines():
                if 'lavfi.scd.time' in line:
                    try: cuts.append(float(line.split('lavfi.scd.time:')[1].strip().split()[0]))
                    except Exception: pass
            if cuts:
                b = [0.0] + [x for x in cuts if 0.5 < x < c['dur'] - 0.5] + [c['dur']]
                shots = [[round(b[i], 2), round(b[i + 1], 2)] for i in range(len(b) - 1) if b[i + 1] - b[i] > 0.4]
        c['shots'] = shots
        # اللوحة
        if Image and frames:
            cols = 5 if c['orient'] == 'h' else 8
            tw = 320 if c['orient'] == 'h' else 200
            ims = []
            for t, f in frames:
                im = Image.open(f).convert('RGB'); im = im.resize((tw, int(im.height * tw / im.width)))
                d = ImageDraw.Draw(im); lab = '%s %.1fs' % (tag, t) if c['kind'] == 'video' else tag
                d.rectangle([0, 0, 12 * len(lab) + 8, 26], fill=(0, 0, 0)); d.text((4, 2), lab, fill=(255, 230, 0), font=font)
                ims.append(im)
            th = max(i.height for i in ims); rows = math.ceil(len(ims) / cols)
            sheet = Image.new('RGB', (cols * tw, rows * th), (0, 0, 0))
            for k, im in enumerate(ims): sheet.paste(im, ((k % cols) * tw, (k // cols) * th))
            sheet.save(W + '/sheets/%s.jpg' % tag, quality=82)
            tile = ims[len(ims) // 2]
        for _, f in frames:
            try: os.remove(f)
            except Exception: pass
        try: os.rmdir(tmp)
        except Exception: pass
        print('✓ %s  %-40s %s %5.1fث %dx%d %s' % (tag, c['name'][:40], 'صورة' if c['kind'] == 'image' else 'فيديو',
              c['dur'], c['w'], c['h'], '(%d مشاهد)' % len(c['shots']) if len(c['shots']) > 1 else ''), flush=True)
        return tile

    from concurrent.futures import ThreadPoolExecutor
    with ThreadPoolExecutor(max_workers=max(2, min(8, (os.cpu_count() or 4) // 2))) as ex:
        index_tiles = [t for t in ex.map(process, clips) if t is not None]

    if Image and index_tiles:
        cols = 6; tw = 260
        ims = [i.resize((tw, int(i.height * tw / i.width))) for i in index_tiles]
        th = max(i.height for i in ims); rows = math.ceil(len(ims) / cols)
        sheet = Image.new('RGB', (cols * tw, rows * th), (0, 0, 0))
        for k, im in enumerate(ims): sheet.paste(im, ((k % cols) * tw, (k // cols) * th))
        sheet.save(W + '/sheets/_index.jpg', quality=80)

    json.dump(clips, open(W + '/clips.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    tot = sum(c['dur'] for c in clips)
    nv = sum(1 for c in clips if c['orient'] == 'v')
    print('\nالمجموع: %d ملف (%d عمودي، %d أفقي) — %.1f دقيقة تصوير' % (len(clips), nv, len(clips) - nv, tot / 60))
    print('اللوحات:', W + '/sheets/')

main()
