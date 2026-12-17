#!/bin/bash
# 03_vo.sh <work> <ملف التعليق الصوتي> [--model large-v3|medium]
#   يفرّغ صوت المعلّق بتوقيت كل كلمة (بالمفرّغ الخاص بالمهارة) ← <work>/vo/a.json
#   ويحسب فترات الكلام ← <work>/vo/speech.json (عشان النشيد ينخفض تحت الكلام)
#   وينسخ الصوت ← <work>/vo/vo.wav (48 كيلو ستيريو للإخراج)
source "$(dirname "$0")/_env.sh"
set -e
W="$1"; SRC="$2"; shift 2 || { echo "الاستعمال: 03_vo.sh <work> <ملف الصوت>"; exit 2; }
[ "$WIN" = 1 ] && W="$(cygpath -m "$W")" && SRC="$(cygpath -m "$SRC")"
mkdir -p "$W/vo"
ffmpeg -v error -y -i "$SRC" -vn -ac 2 -ar 48000 "$W/vo/vo.wav"
ffmpeg -v error -y -i "$SRC" -vn -ac 1 -ar 16000 "$W/vo/a.wav"
echo "⏳ أفرّغ التعليق…"
"$PY" "$SK/transcribe.py" "$W/vo" "$@"
"$PY" - "$W/vo" <<'EOF'
import json,sys,os
d=sys.argv[1]; a=json.load(open(d+'/a.json',encoding='utf-8'))
sp=[]
for s in a.get('segments',[]):
    ws=s.get('words') or []
    st=(ws[0]['start'] if ws else s['start']); en=(ws[-1]['end'] if ws else s['end'])
    if sp and st-sp[-1][1] < 0.6: sp[-1][1]=en
    else: sp.append([st,en])
sp=[[round(x,2),round(y,2)] for x,y in sp]
json.dump(sp,open(d+'/speech.json','w',encoding='utf-8'))
txt=' '.join(s['text'].strip() for s in a.get('segments',[]))
open(d+'/text.txt','w',encoding='utf-8').write(txt)
print('✅ التفريغ: %d جملة · كلام %.0f ثانية' % (len(a.get('segments',[])), sum(e-s for s,e in sp)))
EOF
