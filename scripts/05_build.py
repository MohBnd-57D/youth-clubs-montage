#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""05_build.py <work> [--check]

يقرأ خطة المونتاج <work>/edl.json (الصيغة: references/edl.md) و:
  1) يفحصها (لقطة مكررة، حدود خارج الملف، طول لقطة غريب، مدة الفيديو مقابل النشيد، تداخل الرسومات)
  2) يجهّز كل لقطة بـffmpeg: قص · سرعة · تعبئة الكادر (قص على نقطة التركيز أو خلفية مموّهة) · تلوين
     ← <work>/build/public/segs/<بصمة>.mp4  (مخزّنة: اللقطة اللي ما تغيّرت ما تنعاد)
  3) ينسخ الشعارات والصوت ← build/public/brand, build/public/audio
  4) يكتب <work>/build/props.json (كل شي بالفريمات) لمحرّك الرسم
  5) يطبع جدول التايم-لاين (متى تبدأ كل لقطة) — استخدمه تضبط أوقات الرسومات
--check: الفحص والجدول بس، بلا تجهيز لقطات.
خروج 3 = أخطاء بالخطة (مكتوبة بالسطور ⛔).
"""
import sys, os, json, subprocess, hashlib, shutil, math
if os.name == 'nt' and not sys.flags.utf8_mode:
    os.environ['PYTHONUTF8'] = '1'; sys.exit(subprocess.call([sys.executable, '-X', 'utf8', *sys.argv]))

GRADES = {
    'none': '',
    'clean': 'eq=contrast=1.03:saturation=1.08',
    'vibrant': 'eq=contrast=1.06:saturation=1.28:gamma=0.98,colorbalance=rm=0.03:bm=-0.03:rh=0.02:bh=-0.02',
    'warm': 'eq=contrast=1.04:saturation=1.12,colorbalance=rm=0.04:gm=0.01:bm=-0.04:rh=0.03:bh=-0.03',
    'cinematic': "colorbalance=rs=-0.07:gs=0.0:bs=0.10:rm=0.05:gm=0.0:bm=-0.05:rh=0.08:gh=0.02:bh=-0.08,"
                 "eq=contrast=1.15:saturation=1.12:gamma=0.96,curves=master='0/0.02 0.25/0.19 0.75/0.80 1/0.97'",
    'night': 'eq=contrast=1.08:saturation=1.18:gamma=1.06,colorbalance=bs=0.04:rh=0.03',
    # برومو الكشتات: دافي ناعم، سواد مرفوع شوي (فيلمي)، إطار معتم خفيف
    'film': "colorbalance=rs=0.02:bs=-0.02:rm=0.04:bm=-0.04:rh=0.05:gh=0.01:bh=-0.05,eq=contrast=0.97:saturation=1.08,"
            "curves=master='0/0.05 0.3/0.30 0.7/0.74 1/0.96',vignette=angle=PI/5",
    # تصوير جوال كما هو (برومو يوم الحصاد) — تصحيح بسيط بس
    'natural': 'eq=contrast=1.02:saturation=1.04',
    # حفلات الفنادق (جمعية مالك): دافي ذهبي مع إضاءات ناعمة
    'golden': "colorbalance=rm=0.05:gm=0.01:bm=-0.05:rh=0.06:gh=0.02:bh=-0.06,eq=contrast=1.04:saturation=1.1:gamma=1.02",
}
OVERLAP = {'dissolve', 'leak', 'burn'}
TRANS = {'cut', 'dissolve', 'flash', 'dip', 'leak', 'burn', 'glitch'}

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace')

def atempo(s):
    out = []
    while s > 2.0: out.append('atempo=2.0'); s /= 2.0
    while s < 0.5: out.append('atempo=0.5'); s /= 0.5
    out.append('atempo=%.5f' % s); return ','.join(out)

def main():
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit(2)
    W = os.path.abspath(a[0]).replace('\\', '/'); CHECK = '--check' in a
    E = json.load(open(W + '/edl.json', encoding='utf-8'))
    clips = {c['id']: c for c in json.load(open(W + '/clips.json', encoding='utf-8'))} if os.path.exists(W + '/clips.json') else {}
    YCM = os.environ.get('YCM_HOME') or os.path.join(os.path.expanduser('~'), 'Documents', 'youth-montage')
    # عدة هويات: "brand": "malik" ← brand/malik.json (الشعارات نسبةً لمجلد brand/)، وإلا brand.json
    kit = E.get('brand'); bp = os.path.join(YCM, 'brand', '%s.json' % kit) if kit else ''
    if kit and not os.path.exists(bp): print('⛔ ملف الهوية مو موجود: %s' % bp); sys.exit(3)
    brand = json.load(open(bp or os.path.join(YCM, 'brand', 'brand.json'), encoding='utf-8'))
    F = E.get('format', {}); FW, FH, FPS = int(F.get('w', 1920)), int(F.get('h', 1080)), int(F.get('fps', 30))
    orient = 'v' if FH > FW else 'h'
    errs, warns = [], []
    fr = lambda s: int(round(s * FPS))

    # ── التايم-لاين ──
    items, t, used = [], 0.0, {}
    # snap: نهاية كل لقطة تنسحب لأقرب ضربة/مازورة (±0.4ث) — "nosnap": true يستثني عنصر
    grid, snapped = [], 0
    SN = E.get('snap')
    if SN in ('beats', 'bars'):
        bj0 = os.path.join(W, 'beats.json'); m0 = (E.get('audio') or {}).get('music') or {}
        if isinstance(m0, list): m0 = m0[0] if m0 else {}
        if not os.path.exists(bj0): errs.append('snap يحتاج beats.json — شغّل 02_beats.py')
        else:
            bb = json.load(open(bj0, encoding='utf-8'))
            sh = float(m0.get('start', 0)) - float(m0.get('offset', 0))
            grid = sorted(b + sh for b in bb.get(SN, []) if b + sh > 0)
    elif SN: errs.append('snap لازم beats أو bars')
    for n, it in enumerate(E['timeline']):
        tr = it.get('tr') or {'type': 'cut'}
        if isinstance(tr, str): tr = {'type': tr}
        tt = tr.get('type', 'cut')
        if tt not in TRANS: errs.append('#%d انتقال غير معروف: %s' % (n, tt)); tt = 'cut'
        td = float(tr.get('dur', {'dissolve': 0.5, 'leak': 0.6, 'burn': 0.8, 'flash': 0.35, 'dip': 0.6, 'glitch': 0.6}.get(tt, 0)))
        if n == 0 and tt in OVERLAP: tt, td = 'cut', 0
        if 'clip' in it or 'still' in it:
            cid = it.get('clip') or it.get('still'); c = clips.get(cid)
            if not c: errs.append('#%d لقطة غير موجودة بـclips.json: %s' % (n, cid)); continue
            if c['kind'] == 'image' or 'still' in it:
                dur = float(it.get('dur', 3)); i0 = i1 = 0; sp = 1
            else:
                i0, i1 = float(it.get('in', 0)), float(it.get('out', c['dur']))
                sp = float(it.get('speed', 1))
                if i1 > c['dur'] + 0.05: errs.append('#%d %s: النهاية %.2f بعد آخر الملف %.2f' % (n, cid, i1, c['dur'])); i1 = c['dur']
                if i1 - i0 <= 0.1: errs.append('#%d %s: in/out غلط' % (n, cid)); continue
                dur = (i1 - i0) / sp + float(it.get('freeze', 0))
                for (u0, u1, un) in used.get(cid, []):
                    if min(i1, u1) - max(i0, u0) > 0.3:
                        errs.append('#%d نفس لحظات اللقطة #%d (%s %.1f–%.1f) — ممنوع تكرار المشهد' % (n, un, cid, max(i0, u0), min(i1, u1)))
                used.setdefault(cid, []).append((i0, i1, n))
            kind = 'clip'
        elif 'card' in it:
            dur = float(it.get('dur', 3)); kind = 'card'; c = None; i0 = i1 = 0; sp = 1
        else:
            errs.append('#%d عنصر غير مفهوم' % n); continue
        ov = td if tt in OVERLAP else 0.0
        start = max(0.0, t - ov)
        if grid and not it.get('nosnap') and kind == 'clip':
            end = start + dur
            gp = min(grid, key=lambda b: abs(b - end))
            if abs(gp - end) <= 0.4 and gp - start >= 0.6:
                nd = gp - start
                if c['kind'] == 'image' or 'still' in it: dur = nd; snapped += 1
                elif not it.get('freeze') and i0 + nd * sp <= c['dur'] + 0.01:
                    i1 = i0 + nd * sp; dur = nd; snapped += 1
                    used[cid][-1] = (i0, i1, n)
        items.append(dict(n=n, it=it, kind=kind, clip=c, i0=i0, i1=i1, sp=sp, start=start, dur=dur, tr=tt, td=td))
        t = start + dur
        if kind == 'clip' and not it.get('long') and E.get('type') in ('promo', 'event') and (dur < 0.7 or dur > 7):
            warns.append('#%d لقطة %.1fث (البرومو عادة 1.5–5ث)' % (n, dur))
    total = t
    if grid: print('snap=%s: انسحبت %d لقطة على الإيقاع' % (SN, snapped))

    # ── الرسومات ──
    vo = (E.get('audio') or {}).get('vo')
    def resolve_at(g):
        if 'at' in g: return float(g['at'])
        if 'atVo' in g:
            if not vo: errs.append('رسمة atVo بدون تعليق صوتي'); return 0.0
            return float(vo.get('start', 0)) + float(g['atVo'])
        if 'on' in g:
            k = int(g['on']); m = [x for x in items if x['n'] == k]
            if not m: errs.append('رسمة on=%d: العنصر مو موجود' % k); return 0.0
            return m[0]['start'] + float(g.get('offset', 0))
        errs.append('رسمة بلا وقت (at/atVo/on): %s' % g.get('type')); return 0.0
    gfx = []
    for g in E.get('graphics', []):
        s = resolve_at(g); d = float(g.get('dur', 3))
        if s + d > total + 0.05: warns.append('رسمة %s تطلع بعد نهاية الفيديو (%.1f>%.1f)' % (g.get('type'), s + d, total))
        gfx.append(dict(g, start=s, end=s + d))
    REG = {'stat': 'br', 'title-bottom': 'br', 'title-center': 'c', 'title-box': 'c', 'section': 'c', 'cinema-title': 'c', 'rec': 'full',
           'title-script': 'c', 'logo-pop': 'c'}
    for i in range(len(gfx)):
        for j in range(i + 1, len(gfx)):
            A, B = gfx[i], gfx[j]
            if REG.get(A['type']) and REG.get(A['type']) == REG.get(B['type']) and min(A['end'], B['end']) - max(A['start'], B['start']) > 0.1:
                errs.append('رسمتين بنفس المكان بنفس الوقت: %s (%.1f) و %s (%.1f)' % (A['type'], A['start'], B['type'], B['start']))

    # ── الصوت ──
    au = E.get('audio') or {}
    # النشيد: واحد {..} أو قائمة [{..},{..}] (أكثر من نشيد ورا بعض، كل واحد start/end)
    musl = au.get('music') or []
    if isinstance(musl, dict): musl = [musl]
    mus = musl[0] if musl else None
    for mi, m_ in enumerate(musl):
        mf = os.path.join(W, m_['file']) if not os.path.isabs(m_['file']) else m_['file']
        if not os.path.exists(mf): errs.append('ملف النشيد مو موجود: %s' % m_['file']); continue
        md = float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mf]).stdout.strip() or 0)
        avail = md - float(m_.get('offset', 0)) + float(m_.get('start', 0))
        endm = float(m_['end']) if m_.get('end') is not None else None
        if endm is not None and endm > avail + 0.05 and not m_.get('loop'):
            warns.append('النشيد %d يخلص عند %.1fث قبل end=%.1f' % (mi + 1, avail, endm))
        if mi == len(musl) - 1 and endm is None and E.get('type') in ('promo', 'event') and abs(avail - total) > 2.0 and not m_.get('loop'):
            warns.append('مدة الفيديو %.1fث والنشيد يخلص عند %.1fث — خلّ الخاتمة على آخر النشيد' % (total, avail))

    # ── الجدول ──
    print('التايم-لاين (%dx%d %dfps) — المدة %.2fث' % (FW, FH, FPS, total))
    for x in items:
        it = x['it']; lab = it.get('clip') or it.get('still') or ('بطاقة ' + it.get('card', '') + ':' + it.get('style', ''))
        extra = ('  %s %.2f–%.2f' % ('×%.2g' % x['sp'] if x['sp'] != 1 else '', x['i0'], x['i1'])) if x['kind'] == 'clip' and x['clip'] and x['clip']['kind'] == 'video' else ''
        print(' #%-3d %7.2f → %7.2f  (%4.1fث) %-6s %s%s' % (x['n'], x['start'], x['start'] + x['dur'], x['dur'],
              '' if x['tr'] == 'cut' else x['tr'], lab, extra))
    if gfx:
        print('الرسومات:')
        for g in sorted(gfx, key=lambda g: g['start']):
            print('   %7.2f → %7.2f  %s %s' % (g['start'], g['end'], g['type'],
                  g.get('number', '') + ' ' + (g.get('title') or g.get('text') or g.get('label') or ' '.join(g.get('lines', [])))))
    bj = os.path.join(W, 'beats.json')
    if os.path.exists(bj) and E.get('type') in ('promo', 'event'):
        beats = json.load(open(bj, encoding='utf-8'))['beats']; off = float((mus or {}).get('offset', 0)) - float((mus or {}).get('start', 0))
        ds = []
        for x in items[1:]:
            if x['tr'] == 'cut' or x['tr'] == 'flash':
                c = x['start'] + off; ds.append(min(abs(c - b) for b in beats) if beats else 0)
        if ds:
            on = sum(1 for d in ds if d <= 0.07)
            print('القطع على الإيقاع: %d من %d قطعة على ضربة (±70ms)' % (on, len(ds)))
    for w_ in warns: print('⚠️ ', w_)
    for e in errs: print('⛔', e)
    if errs: sys.exit(3)
    if CHECK: return

    # ── تجهيز اللقطات ──
    B = W + '/build'; P = B + '/public'
    for d in ('segs', 'brand', 'audio'): os.makedirs(P + '/' + d, exist_ok=True)
    out_items = []; moments = []
    nat_def = float(au.get('natural', 0))
    for x in items:
        it = x['it']
        o = dict(n=x['n'], kind=x['kind'], from_=fr(x['start']), dur=max(1, fr(x['start'] + x['dur']) - fr(x['start'])),
                 tr=dict(type=x['tr'], dur=fr(x['td'])), zoom=it.get('zoom', 'none'), focus=float(it.get('focus', 0.5)),
                 effect=it.get('effect', 'none'), vol=float(it.get('vol', nat_def)))
        if it.get('moment'):   # لحظة طبيعية: النشيد ينزل لـ moment (رقم) أو 0.08
            lv = float(it['moment']) if not isinstance(it['moment'], bool) else 0.08
            moments.append([o['from_'], o['from_'] + o['dur'], lv])
            if o['vol'] <= 0: o['vol'] = 1.0
        if x['kind'] == 'card':
            o['card'] = dict(kind=it['card'], style=it.get('style', ''), logo=it.get('logo', ''), text=it.get('text', ''),
                             logos=it.get('logos', []))
            if it['card'] == 'gallery':
                os.makedirs(P + '/gallery', exist_ok=True); phs = []
                for ph in it.get('photos', []):
                    pid, pt = (ph, None) if isinstance(ph, str) else (ph.get('clip'), ph.get('t'))
                    pc = clips.get(pid)
                    if not pc: print('⚠️  صورة المعرض %s مو موجودة' % pid); continue
                    hh = hashlib.md5(json.dumps([pc['path'], pt]).encode()).hexdigest()[:10]; dst = P + '/gallery/%s.jpg' % hh
                    if not os.path.exists(dst):
                        cmd = ['ffmpeg', '-v', 'error', '-y'] + (['-ss', '%.3f' % float(pt or pc.get('dur', 0) / 2)] if pc['kind'] == 'video' else []) \
                              + ['-i', pc['path'], '-frames:v', '1', '-vf', 'scale=1600:-2', '-q:v', '3', dst]
                        run(cmd)
                    if os.path.exists(dst): phs.append('gallery/%s.jpg' % hh)
                o['card']['photos'] = phs
                if phs: o['card']['bg'] = phs[0]
        else:
            c = x['clip']; grade = it.get('grade', E.get('grade', 'none'))
            if grade not in GRADES: print('⚠️  تلوين غير معروف %s — بلا تلوين' % grade); grade = 'none'
            fit = it.get('fit') or ('crop' if c['orient'] == orient else 'blur')
            frz = float(it.get('freeze', 0))
            key = json.dumps([c['path'], os.path.getmtime(c['path']), x['i0'], x['i1'], x['sp'], grade, fit, o['focus'], FW, FH, FPS,
                              o['vol'] > 0, x['dur'], c['kind'], frz], ensure_ascii=False)
            h = hashlib.md5(key.encode('utf-8')).hexdigest()[:12]
            seg = P + '/segs/%s.mp4' % h
            o['src'] = 'segs/%s.mp4' % h
            if not os.path.exists(seg):
                fx = (o['focus'])
                if fit == 'crop':
                    v = ('scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d:(iw-%d)*%.3f:(ih-%d)/2'
                         % (FW, FH, FW, FH, FW, fx, FH))
                    vf = ['[0:v]%s%s' % ('setpts=PTS/%.5f,' % x['sp'] if x['sp'] != 1 else '', v)]
                else:  # خلفية مموّهة لما الاتجاه يختلف (عمودي داخل أفقي)
                    vf = ['[0:v]%ssplit[a][b]' % ('setpts=PTS/%.5f,' % x['sp'] if x['sp'] != 1 else ''),
                          '[a]scale=%d:%d:force_original_aspect_ratio=increase,crop=%d:%d,boxblur=28:2,eq=brightness=-0.08[bg]' % (FW // 4, FH // 4, FW // 4, FH // 4),
                          '[bg]scale=%d:%d[bg2]' % (FW, FH),
                          '[b]scale=%d:%d:force_original_aspect_ratio=decrease[fg]' % (FW, FH),
                          '[bg2][fg]overlay=(W-w)/2:(H-h)/2']
                last = vf[-1] + ',fps=%d' % FPS + (',tpad=stop_mode=clone:stop_duration=%.3f' % frz if frz > 0 else '') \
                       + (',' + GRADES[grade] if GRADES[grade] else '') + ',format=yuv420p[v]'
                vf[-1] = last
                cmd = ['ffmpeg', '-v', 'error', '-y']
                if c['kind'] == 'image': cmd += ['-loop', '1', '-t', '%.3f' % x['dur'], '-i', c['path']]
                else: cmd += ['-ss', '%.3f' % x['i0'], '-t', '%.3f' % (x['i1'] - x['i0']), '-i', c['path']]
                fc = ';'.join(vf)
                use_a = o['vol'] > 0 and c['kind'] == 'video' and c.get('audio')
                if use_a:
                    fc += ';[0:a]%saresample=48000%s[a]' % ((atempo(x['sp']) + ',') if x['sp'] != 1 else '', ',apad' if frz > 0 else '')
                cmd += ['-filter_complex', fc, '-map', '[v]'] + (['-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ac', '2'] if use_a else ['-an'])
                cmd += ['-t', '%.3f' % x['dur'], '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-g', str(FPS),
                        '-movflags', '+faststart', seg]
                r = run(cmd)
                if r.returncode or not os.path.exists(seg):
                    print('⛔ فشل تجهيز #%d %s:\n%s' % (x['n'], c['name'], r.stderr[-800:])); sys.exit(4)
                print('✓ جهّزت #%d %s %.1fث' % (x['n'], c['name'], x['dur']), flush=True)
            if not (o['vol'] > 0 and c['kind'] == 'video' and c.get('audio')): o['vol'] = 0
        out_items.append(o)

    # الشعارات
    logos = {}
    for k, v in brand.get('logos', {}).items():
        f = os.path.join(YCM, 'brand', v.get('file', ''))
        if v.get('file') and os.path.exists(f):
            ext = os.path.splitext(f)[1].lower(); dst = P + '/brand/%s%s' % (k, ext)
            if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(f): shutil.copy2(f, dst)
            logos[k] = dict(src='brand/%s%s' % (k, ext), name=v.get('name', ''), intro=v.get('intro', ''))
    # الخطوط: المضمّنة بالمهارة (assets/fonts، رخصة OFL) + ملفات المستخدم (fontFiles) ← build/public/brand/fonts
    # كل شي محلي، فالإخراج ما يحتاج نت. خط باسم غير معروف وبدون ملف ينطلب من Google (يحتاج نت).
    BUNDLED = {'Tajawal': [('Tajawal-Regular.ttf', '400'), ('Tajawal-Medium.ttf', '500'), ('Tajawal-Bold.ttf', '700'), ('Tajawal-ExtraBold.ttf', '800')],
               'El Messiri': [('ElMessiri-VF.ttf', '400 700')], 'Cinzel': [('Cinzel-VF.ttf', '400 900')],
               'Aref Ruqaa': [('ArefRuqaa-Regular.ttf', '400'), ('ArefRuqaa-Bold.ttf', '700')]}
    SKD = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ffiles = {}
    os.makedirs(P + '/brand/fonts', exist_ok=True)
    def put_font(fsrc):
        dst = P + '/brand/fonts/' + os.path.basename(fsrc)
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(fsrc): shutil.copy2(fsrc, dst)
        return 'brand/fonts/' + os.path.basename(fsrc)
    for fam, files in BUNDLED.items():
        if all(os.path.exists(os.path.join(SKD, 'assets', 'fonts', f)) for f, _ in files):
            ffiles[fam] = [dict(src=put_font(os.path.join(SKD, 'assets', 'fonts', f)), weight=w) for f, w in files]
    for fam, rel in (brand.get('fontFiles') or {}).items():
        rels = rel if isinstance(rel, list) else [rel]
        lst = []
        for r_ in rels:
            fr_, w_ = (r_, '100 900') if isinstance(r_, str) else (r_.get('file'), str(r_.get('weight', '100 900')))
            fsrc = os.path.join(YCM, 'brand', fr_)
            if not os.path.exists(fsrc): print('⚠️  ملف الخط مو موجود: %s' % fsrc); continue
            lst.append(dict(src=put_font(fsrc), weight=w_))
        if lst: ffiles[fam] = lst
    need = set()
    for x in out_items:
        if x['kind'] == 'card' and x['card']['logo']: need.add(x['card']['logo'])
        if x['kind'] == 'card': need.update(x['card'].get('logos', []))
    for g in gfx:
        if g.get('type') == 'logo-pop': need.add(g.get('logo', 'sponsor'))
    wm = E.get('watermark') or {'style': 'none'}
    for k in wm.get('logos', []): need.add(k)
    if E.get('frame') == 'brand-bars': need.update(['multaqa', 'sponsor'])
    miss = [k for k in need if k not in logos]
    if miss: print('⚠️  شعارات ناقصة (بتطلع مكانها بالاسم مكتوب): %s' % ', '.join(miss))

    # الصوت
    def audio_file(f, tag):
        src = os.path.join(W, f) if not os.path.isabs(f) else f
        ext = os.path.splitext(src)[1].lower() or '.wav'
        dst = P + '/audio/%s%s' % (tag, ext)
        if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src): shutil.copy2(src, dst)
        return 'audio/%s%s' % (tag, ext)
    A = {}
    A['music'] = [dict(src=audio_file(m_['file'], 'music%d' % mi), from_=fr(float(m_.get('start', 0))),
                       to=fr(float(m_['end'])) if m_.get('end') is not None else 0, offset=fr(float(m_.get('offset', 0))),
                       volume=float(m_.get('volume', 1.0)), duck=float(m_.get('duck', 0.22)),
                       fadeIn=fr(float(m_.get('fadeIn', 0))), fadeOut=fr(float(m_.get('fadeOut', 2.0))), loop=bool(m_.get('loop')))
                  for mi, m_ in enumerate(musl)]
    A['moments'] = moments
    if vo:
        A['vo'] = dict(src=audio_file(vo['file'], 'vo'), from_=fr(float(vo.get('start', 0))), volume=float(vo.get('volume', 1.0)))
        sj = W + '/vo/speech.json'
        sp = json.load(open(sj, encoding='utf-8')) if os.path.exists(sj) else []
        A['speech'] = [[fr(float(vo.get('start', 0)) + s), fr(float(vo.get('start', 0)) + e)] for s, e in sp]
    A['sfx'] = [dict(src=audio_file(s['file'], 'sfx%d' % i), from_=fr(float(s.get('at', 0))), volume=float(s.get('volume', 1)))
                for i, s in enumerate(au.get('sfx', []))]

    G = []
    for g in gfx:
        d = {k: v for k, v in g.items() if k not in ('start', 'end', 'at', 'atVo', 'on', 'offset', 'dur')}
        d['from_'] = fr(g['start']); d['dur'] = max(1, fr(g['end']) - fr(g['start'])); G.append(d)
    wmo = dict(wm)
    wmo['from_'] = fr(float(wm.get('from', 0))) if 'from' in wm else (out_items[1]['from_'] if len(out_items) > 1 and out_items[0]['kind'] == 'card' else 0)
    last_card = out_items[-1] if out_items and out_items[-1]['kind'] == 'card' else None
    wmo['to'] = fr(float(wm['to'])) if wm.get('to') is not None else (last_card['from_'] if last_card else fr(total))

    props = dict(fps=FPS, w=FW, h=FH, durationInFrames=fr(total), type=E.get('type', 'promo'), name=E.get('name', ''),
                 brand=dict(palette=brand.get('palette', {}), fonts=brand.get('fonts', {}), social=brand.get('social', {}), logos=logos, fontFiles=ffiles),
                 items=out_items, graphics=G, watermark=wmo, frame=E.get('frame'), audio=A,
                 fadeOutEnd=fr(float((E.get('end') or {}).get('fadeOut', 0.5))), overlayOnly=False)
    json.dump(props, open(B + '/props.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('✅ جاهز للإخراج: %s/props.json — %d لقطة، %.1f ثانية' % (B, len(out_items), total))

main()
