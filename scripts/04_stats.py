#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""04_stats.py <work>

يطلّع الأرقام من تفريغ المعلّق (<work>/vo/a.json) ويكتب مسودة بطاقات الأرقام:
  <work>/stats.draft.json — [{atVo, dur, number, label, label2, said, check}]
    atVo   لحظة نطق الرقم (بالثواني من بداية ملف التعليق) — البطاقة تنكشف هنا بالضبط
    number الرقم بفاصلة الآلاف (2,750) و"+" قدّامه لو قال «أكثر من / قرابة»؟ لا: «+» بس لـ«أكثر من»
    label  الوصف بعد الرقم (سطر أول)، label2 سطر ثاني اختياري (لو الوصف طويل)
    said   الجملة كما انقالت (للمراجعة)
    check  true = الرقم جا كلمات مو أرقام أو الوصف غير واضح — لازم يراجعه المستخدم
⛔ المسودة تُعرض على المستخدم يصحّحها قبل التركيب — التفريغ يغلط بالأرقام أحياناً.
"""
import sys, os, json, re, subprocess
if os.name == 'nt' and not sys.flags.utf8_mode:
    os.environ['PYTHONUTF8'] = '1'; sys.exit(subprocess.call([sys.executable, '-X', 'utf8', *sys.argv]))

if len(sys.argv) < 2: print(__doc__); sys.exit(2)
W = os.path.abspath(sys.argv[1])
a = json.load(open(W + '/vo/a.json', encoding='utf-8'))
words = [w for s in a['segments'] for w in s.get('words', [])]
seg_end = set()
for s in a['segments']:
    if s.get('words'): seg_end.add(id(s['words'][-1]))

AR = str.maketrans('٠١٢٣٤٥٦٧٨٩٬٫', '0123456789,.')
UNITS = {'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'ثلاث': 3, 'ثلاثة': 3, 'أربع': 4, 'اربع': 4, 'أربعة': 4, 'خمس': 5, 'خمسة': 5,
         'ست': 6, 'ستة': 6, 'سبع': 7, 'سبعة': 7, 'ثمان': 8, 'ثمانية': 8, 'تسع': 9, 'تسعة': 9, 'عشر': 10, 'عشرة': 10,
         'عشرون': 20, 'عشرين': 20, 'ثلاثون': 30, 'ثلاثين': 30, 'أربعون': 40, 'أربعين': 40, 'خمسون': 50, 'خمسين': 50,
         'ستون': 60, 'ستين': 60, 'سبعون': 70, 'سبعين': 70, 'ثمانون': 80, 'ثمانين': 80, 'تسعون': 90, 'تسعين': 90,
         'مئة': 100, 'مائة': 100, 'مئتان': 200, 'مئتين': 200, 'مائتين': 200, 'ثلاثمئة': 300, 'أربعمئة': 400,
         'خمسمئة': 500, 'خمسمائة': 500, 'ستمئة': 600, 'ستمائة': 600, 'سبعمئة': 700, 'ثمانمئة': 800, 'تسعمئة': 900,
         'ألف': 1000, 'الف': 1000, 'ألفان': 2000, 'ألفين': 2000, 'آلاف': 1000}
STOP = {'و', 'في', 'من', 'كما', 'الى', 'إلى', 'مع', 'وقد', 'حيث', 'بما', 'بلغ', 'وبلغ', 'بمتوسط', 'نحو'}
MORE = ('أكثر', 'اكثر', 'يزيد', 'يتجاوز')

def clean(w): return w.strip().strip('،,.؟!:؛"\'()').translate(AR)
def fmt(n):
    try:
        v = float(n.replace(',', ''))
        return '{:,}'.format(int(v)) if v == int(v) else n
    except Exception: return n

out = []
i = 0
while i < len(words):
    raw = clean(words[i]['word'])
    core = raw[1:] if raw[:1] in ('و', 'ب') and re.match(r'^[وب]\d', raw) else raw
    num, check = None, False
    m = re.match(r'^\d[\d,\.]*$', core)
    if m: num = core
    elif core in UNITS and core not in ('واحد',):
        num, check = str(UNITS[core]), True
    if num is None: i += 1; continue
    # «2 750» مفصولة؟
    j = i + 1
    while j < len(words) and re.match(r'^\d{3}$', clean(words[j]['word'])): num += clean(words[j]['word']); j += 1
    prev = ' '.join(clean(w['word']) for w in words[max(0, i - 3):i])
    plus = any(k in prev for k in MORE)
    lab = []
    k = j
    while k < len(words) and len(lab) < 5:
        w = clean(words[k]['word'])
        if re.match(r'^[وب]?\d', w): break
        if lab and w in STOP: break
        lab.append(w)
        if id(words[k]) in seg_end: break
        k += 1
    label = ' '.join(lab)
    l1, l2 = label, ''
    if len(lab) >= 4: l1, l2 = ' '.join(lab[:2]), ' '.join(lab[2:])
    said = ' '.join(clean(w['word']) for w in words[max(0, i - 4):min(len(words), k + 2)])
    out.append(dict(atVo=round(words[i]['start'], 2), endVo=round(words[min(k, len(words) - 1)]['end'], 2),
                    number=('+' if plus else '') + fmt(num), label=l1, label2=l2, said=said,
                    check=check or not label))
    i = k
for n, s in enumerate(out):
    nxt = out[n + 1]['atVo'] if n + 1 < len(out) else s['endVo'] + 3
    s['dur'] = round(max(2.5, min(nxt - s['atVo'] - 0.2, s['endVo'] - s['atVo'] + 1.8)), 2)
json.dump(out, open(W + '/stats.draft.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('لقيت %d رقم:' % len(out))
for s in out:
    print(' %s %6.1fث  %-8s %s %s' % ('⚠️' if s['check'] else '  ', s['atVo'], s['number'], s['label'], ('/ ' + s['label2']) if s['label2'] else ''))
print('\n⛔ اعرضها على المستخدم يصحّحها (الأرقام والوصف) قبل ما تحطها بالـedl.')
