#!/bin/bash
# 06_render.sh <work> <mode> [arg]
#   still <ثانية> [ثانية…]  → لقطات ثابتة للفحص ← build/stills/s_<ث>.png  (أسرع طريقة تشوف رسمة)
#   preview              → نسخة مراجعة نص الدقة ← out/preview.mp4 (سريعة)
#   final                → النسخة النهائية + معايرة الصوت ← out/<الاسم>.mp4
#   mobile               → نسخة صغيرة للجوال 1280 بكسل ← out/<الاسم>_mobile.mp4 (بعد final)
#   overlay              → طبقة الرسومات لحالها بخلفية شفافة (ProRes 4444) ← out/overlay.mov — لبريمير/دافنشي
#   studio               → يفتح معاينة حية بالمتصفح (تايم-لاين + خصائص) للتعديل بنفسك
# قبله: 05_build.py <work> (يجهّز build/props.json واللقطات).
source "$(dirname "$0")/_env.sh"
set -e
W="$1"; MODE="${2:-preview}"; shift 2 || true
[ -d "$W" ] || { echo "⛔ مجلد الشغل مو موجود: $W"; exit 2; }
W="$(cd "$W" && pwd)"; [ "$WIN" = 1 ] && W="$(cygpath -m "$W")"
B="$W/build"; R="$B/remotion"; PUB="$B/public"; OUT="$W/out"
[ -f "$B/props.json" ] || { echo "⛔ شغّل 05_build.py أول"; exit 2; }
[ -f "$SHARED/node_modules/remotion/package.json" ] || { echo "⛔ محرّك الرسم مو منزّل — شغّل: bash $SK/setup.sh --install"; exit 13; }
mkdir -p "$R" "$OUT"

# 1) نسخ القالب + ربط المحرّك المشترك
cp -r "$SKILL_DIR/remotion/." "$R/"
cp "$B/props.json" "$R/src/props.json"
if [ ! -f "$R/node_modules/remotion/package.json" ]; then
  if [ "$WIN" = 1 ]; then
    node -e 'const fs=require("fs");const[t,l]=process.argv.slice(1);try{const s=fs.lstatSync(l);s.isSymbolicLink()?fs.unlinkSync(l):fs.rmSync(l,{recursive:true,force:true})}catch(e){}fs.symlinkSync(t,l,"junction")' \
      "$(cygpath -w "$SHARED/node_modules")" "$(cygpath -w "$R/node_modules")" || { echo "❌ ما قدرت أربط محرّك الرسم (القرص لازم NTFS محلي)"; exit 14; }
  else
    ln -sfn "$SHARED/node_modules" "$R/node_modules"
  fi
fi
RCLI="$(node -p 'const d=process.argv[1],b=require(d+"/package.json").bin;require("path").join(d,typeof b==="string"?b:b.remotion)' "$R/node_modules/@remotion/cli")"
LB="$SK/_loopback.cjs"
RUN=(node); [ -f "$LB" ] && RUN+=(--require "$LB"); RUN+=("$RCLI")
PUBARG="$PUB"; PROPS="$B/props.json"
[ "$WIN" = 1 ] && PUBARG="$(cygpath -w "$PUB")" && PROPS="$(cygpath -w "$B/props.json")"
NAME="$("$PY" -c "import json,sys,re;n=json.load(open(sys.argv[1],encoding='utf-8')).get('name') or 'montage';print(re.sub(r'[:?*\"<>|/\\\\]','-',n).strip(' .'))" "$B/props.json")"
FPS="$("$PY" -c "import json,sys;print(json.load(open(sys.argv[1],encoding='utf-8'))['fps'])" "$B/props.json")"
CONC="${YCM_CONCURRENCY:-50%}"
cd "$R"
case "$MODE" in
  still)
    mkdir -p "$B/stills"
    # تجميع مرة وحدة ثم كل اللقطات من نفس الحزمة (أسرع بكثير من تجميع لكل لقطة)
    "${RUN[@]}" bundle src/index.ts --out-dir="$B/bundle" --public-dir="$PUBARG" --log=error >/dev/null
    for s in "$@"; do
      fr=$("$PY" -c "print(int(round(float('$s')*$FPS)))")
      "${RUN[@]}" still "$B/bundle" Montage "$B/stills/s_$s.png" --frame="$fr" --props="$PROPS" --log=error
      echo "🖼  $B/stills/s_$s.png"
    done
    "$PY" - "$B/stills" "$@" <<'EOF'
import sys,os
from PIL import Image, ImageDraw
d=sys.argv[1]; ts=sys.argv[2:]
ims=[]
for t in ts:
    p=os.path.join(d,'s_%s.png'%t)
    if os.path.exists(p):
        im=Image.open(p).convert('RGB'); w=640 if im.width>=im.height else 300; im=im.resize((w,int(im.height*w/im.width)))
        ImageDraw.Draw(im).rectangle([0,0,70,24],fill=(0,0,0)); ImageDraw.Draw(im).text((4,4),t,fill=(255,230,0)); ims.append(im)
if ims:
    cols=3 if ims[0].width==640 else 6; import math; rows=math.ceil(len(ims)/cols)
    sh=Image.new('RGB',(cols*ims[0].width,rows*max(i.height for i in ims)))
    for i,im in enumerate(ims): sh.paste(im,((i%cols)*im.width,(i//cols)*im.height))
    sh.save(os.path.join(d,'_stills.jpg'),quality=85); print('🧩 '+os.path.join(d,'_stills.jpg').replace('\\','/'))
EOF
    ;;
  preview)
    "${RUN[@]}" render src/index.ts Montage "$OUT/preview.mp4" --props="$PROPS" --public-dir="$PUBARG" --codec=h264 --crf=20 --scale=0.5 \
      --concurrency="$CONC" --log=error
    echo "✅ نسخة المراجعة: $OUT/preview.mp4" ;;
  final)
    "${RUN[@]}" render src/index.ts Montage "$B/raw.mp4" --props="$PROPS" --public-dir="$PUBARG" --codec=h264 --crf=17 \
      --concurrency="$CONC" --color-space=bt709 --audio-bitrate=320k --log=error ${YCM_RENDER_EXTRA:-}
    ffmpeg -v error -y -i "$B/raw.mp4" -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 256k -movflags +faststart "$OUT/$NAME.mp4"
    D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$NAME.mp4")
    echo "✅ النسخة النهائية: $OUT/$NAME.mp4 ($(printf '%.0f' "$D") ثانية)" ;;
  chunks)
    # إخراج على أجزاء (للدقة العالية): كل جزء ينحفظ لحاله ويكمل من حيث وقف، والصوت مرة وحدة، ثم دمج
    CH="${YCM_CHUNK:-600}"; mkdir -p "$B/chunks"
    "${RUN[@]}" bundle src/index.ts --out-dir="$B/bundle" --public-dir="$PUBARG" --log=error >/dev/null
    TOT="$("$PY" -c "import json,sys;print(json.load(open(sys.argv[1],encoding='utf-8'))['durationInFrames'])" "$B/props.json")"
    N=$(( (TOT + CH - 1) / CH )); k=0
    while [ $k -lt $N ]; do
      a=$(( k * CH )); b=$(( a + CH - 1 )); [ $b -ge $TOT ] && b=$(( TOT - 1 ))
      f="$B/chunks/c_$(printf '%03d' $k).mp4"
      if [ ! -s "$f" ]; then
        t0=$(date +%s)
        "${RUN[@]}" render "$B/bundle" Montage "$f.part.mp4" --props="$PROPS" --frames="$a-$b" --muted --codec=h264 --crf=${YCM_CRF:-17} --jpeg-quality=${YCM_JPEGQ:-80} \
          --concurrency="$CONC" --color-space=bt709 --log=error ${YCM_RENDER_EXTRA:-} && mv -f "$f.part.mp4" "$f" || { echo "⛔ فشل الجزء $k"; exit 5; }
        echo "🧱 جزء $((k+1))/$N خلص ($(( $(date +%s) - t0 ))ث)"
      else echo "🧱 جزء $((k+1))/$N موجود"; fi
      k=$(( k + 1 ))
    done
    # الصوت يتعاد كل مرة: ملف قديم بيبقى بعد تعديل النشيد أو المدة فيقطع النشيد
    rm -f "$B/audio.wav"; "${RUN[@]}" render "$B/bundle" Montage "$B/audio.wav" --props="$PROPS" --codec=wav --log=error
    ( cd "$B/chunks" && ls c_*.mp4 | grep -v part | sed "s/.*/file '&'/" > list.txt )
    ffmpeg -v error -y -f concat -safe 0 -i "$B/chunks/list.txt" -i "$B/audio.wav" -map 0:v -map 1:a -c:v copy \
      -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart "$OUT/$NAME.mp4"
    D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$NAME.mp4")
    echo "✅ النسخة النهائية: $OUT/$NAME.mp4 ($(printf '%.0f' "$D") ثانية)" ;;
  mobile)
    # نسخة الجوال: 1280 بكسل، 30 إطار، ترميز على مرحلتين ~1350k (تقريباً 25 ميقا) — تنرسل بالواتساب
    SRC="$OUT/$NAME.mp4"; [ -s "$SRC" ] || { echo "⛔ شغّل النسخة النهائية أول: bash 06_render.sh <مجلد> final"; exit 2; }
    MP="$OUT/${NAME}_mobile.mp4"; PL="$B/mobile_pass"
    ffmpeg -v error -y -i "$SRC" -vf "scale=1280:-2:flags=lanczos,fps=30" -c:v libx264 -preset slow -b:v 1350k \
      -pass 1 -passlogfile "$PL" -an -f mp4 /dev/null
    ffmpeg -v error -y -i "$SRC" -vf "scale=1280:-2:flags=lanczos,fps=30" -c:v libx264 -preset slow -b:v 1350k \
      -pass 2 -passlogfile "$PL" -c:a aac -b:a 128k -movflags +faststart "$MP"
    rm -f "$PL"*
    echo "📱 نسخة الجوال: $MP" ;;
  overlay)
    "$PY" -c "import json,sys;p=json.load(open(sys.argv[1],encoding='utf-8'));p['overlayOnly']=True;json.dump(p,open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)" "$B/props.json" "$B/props.overlay.json"
    PO="$B/props.overlay.json"; [ "$WIN" = 1 ] && PO="$(cygpath -w "$PO")"
    "${RUN[@]}" render src/index.ts Montage "$OUT/overlay.mov" --props="$PO" --public-dir="$PUBARG" --codec=prores --prores-profile=4444 \
      --pixel-format=yuva444p10le --image-format=png --muted --concurrency="$CONC" --log=error
    echo "✅ طبقة الرسومات الشفافة: $OUT/overlay.mov" ;;
  studio)
    echo "🌐 المعاينة الحية تفتح بالمتصفح (سكّر النافذة أو Ctrl+C للإيقاف)"
    "${RUN[@]}" studio src/index.ts --public-dir="$PUBARG" --props="$PROPS" "$@" ;;
  *) echo "وضع غير معروف: $MODE"; exit 2 ;;
esac
