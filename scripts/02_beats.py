#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""02_beats.py <work> <ملف النشيد> [--bpm 96]

يحلّل النشيد/الشارة عشان القطع يكون على الإيقاع (مثل برومو الأشبال: قطع كل ٤ ضربات تقريباً).
يكتب <work>/beats.json:
  bpm            سرعة الإيقاع (لو التقدير غلط مرّر --bpm)
  beats          أزمنة الضربات بالثواني
  bars           بداية كل مازورة (كل ٤ ضربات) — أفضل أماكن القطع
  energy         قوة الصوت لكل مازورة 0–1 (عالية = مقطع حماسي/لازمة، قطع أسرع)
  sections       [[بداية, نهاية, "هادي"|"حماسي"], ...]
  silences       [[بداية, نهاية], ...] سكتات داخل النشيد (أماكن جيدة لعنوان أو انتقال)
  duration       مدة الملف
"""
import sys, os, json, subprocess
if os.name == 'nt' and not sys.flags.utf8_mode:
    os.environ['PYTHONUTF8'] = '1'; sys.exit(subprocess.call([sys.executable, '-X', 'utf8', *sys.argv]))
import numpy as np

a = sys.argv[1:]
if len(a) < 2: print(__doc__); sys.exit(2)
W, SRC = os.path.abspath(a[0]), a[1]
FORCE = float(a[a.index('--bpm') + 1]) if '--bpm' in a else None
SR = 22050
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', SRC, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                     capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.float32).copy()
if x.size < SR: sys.exit('⛔ الملف الصوتي قصير أو ما انقرأ')
dur = x.size / SR

# طيف ← تدفق طيفي (onset strength)
N, HOP = 2048, 512
win = np.hanning(N).astype(np.float32)
nfr = 1 + (x.size - N) // HOP
idx = np.arange(N)[None, :] + HOP * np.arange(nfr)[:, None]
S = np.abs(np.fft.rfft(x[idx] * win, axis=1)).astype(np.float32)
S = np.log1p(10 * S)
flux = np.maximum(0, np.diff(S, axis=0)).sum(axis=1)
flux = np.concatenate([[0], flux])
flux -= np.convolve(flux, np.ones(16) / 16, mode='same')      # نشيل الاتجاه العام
flux = np.maximum(flux, 0)
fps = SR / HOP
rms = np.sqrt((x[idx] ** 2).mean(axis=1))

# السرعة: ارتباط ذاتي بين 70 و180 ضربة/دقيقة (مع تفضيل 90–130)
def tempo(env):
    env = env - env.mean()
    ac = np.correlate(env, env, mode='full')[env.size - 1:]
    best, bb = 0, 0
    for bpm in np.arange(70, 180.5, 0.5):
        lag = 60 * fps / bpm
        l0 = int(lag)
        v = ac[l0] * (1 - (lag - l0)) + ac[l0 + 1] * (lag - l0) if l0 + 1 < ac.size else 0
        w = np.exp(-0.5 * (np.log2(bpm / 110) / 0.9) ** 2)
        if v * w > best: best, bb = v * w, bpm
    return bb
bpm = FORCE or tempo(flux)
period = 60 * fps / bpm

# تتبّع الضربات: برمجة ديناميكية (Ellis 2007)
lam = 100.0
score = flux.copy(); back = np.full(flux.size, -1)
lo, hi = int(round(period * 0.5)), int(round(period * 2))
for t in range(flux.size):
    if t - lo < 0: continue
    prev = np.arange(max(0, t - hi), t - lo + 1)
    if prev.size == 0: continue
    pen = -lam * (np.log((t - prev) / period)) ** 2
    cand = score[prev] + pen
    k = np.argmax(cand)
    score[t] = flux[t] + cand[k]; back[t] = prev[k]
t = int(np.argmax(score[-int(period * 2):]) + flux.size - int(period * 2))
beats = []
while t >= 0:
    beats.append(t); t = back[t]
beats = np.array(beats[::-1]) / fps
beats = beats[beats > 0.05]

# أول ضربة بالمازورة: الطور اللي مجموع قوته أعلى
bi = (beats * fps).astype(int).clip(0, flux.size - 1)
strength = flux[bi]
phase = int(np.argmax([strength[p::4].mean() if strength[p::4].size else 0 for p in range(4)]))
bars = beats[phase::4]

# طاقة كل مازورة
en = []
for i, b in enumerate(bars):
    e = bars[i + 1] if i + 1 < len(bars) else dur
    s0, s1 = int(b * fps), max(int(b * fps) + 1, int(e * fps))
    en.append(float(rms[s0:s1].mean()) if s1 <= rms.size else float(rms[s0:].mean() if s0 < rms.size else 0))
en = np.array(en)
if en.size and en.max() > 0: en = (en - en.min()) / (en.max() - en.min() + 1e-9)
sm = np.convolve(en, np.ones(3) / 3, mode='same') if en.size >= 3 else en
thr = float(np.median(sm)) if sm.size else 0
sections = []
for i, b in enumerate(bars):
    lab = 'حماسي' if sm[i] > thr else 'هادي'
    e = float(bars[i + 1]) if i + 1 < len(bars) else dur
    if sections and sections[-1][2] == lab: sections[-1][1] = round(e, 2)
    else: sections.append([round(float(b), 2), round(e, 2), lab])

# سكتات
fr_db = 20 * np.log10(rms + 1e-9)
q = fr_db < (np.percentile(fr_db, 95) - 35)
sil = []; st = None
for i, v in enumerate(q):
    if v and st is None: st = i
    if (not v or i == q.size - 1) and st is not None:
        if (i - st) / fps >= 0.35: sil.append([round(st / fps, 2), round(i / fps, 2)])
        st = None

out = dict(file=os.path.abspath(SRC).replace('\\', '/'), duration=round(dur, 3), bpm=round(float(bpm), 1),
           beat=round(60 / bpm, 4), beats=[round(float(b), 3) for b in beats], bars=[round(float(b), 3) for b in bars],
           energy=[round(float(e), 2) for e in en], sections=sections, silences=sil)
json.dump(out, open(W + '/beats.json', 'w', encoding='utf-8'), ensure_ascii=False)
print('الإيقاع: %.1f ضربة/دقيقة — الضربة %.2fث، المازورة %.2fث' % (bpm, 60 / bpm, 240 / bpm))
print('المدة %.1fث · %d ضربة · %d مازورة' % (dur, len(beats), len(bars)))
print('الأقسام:', ' | '.join('%s %.0f–%.0f' % (s[2], s[0], s[1]) for s in sections[:14]))
if sil: print('سكتات:', ', '.join('%.1f–%.1f' % tuple(s) for s in sil[:10]))
