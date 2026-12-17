#!/bin/bash
# يُستدعى بـ source من باقي السكربتات: يجهّز المسارات والأدوات.
#   YCM_HOME   مجلد بيانات المهارة (الأدوات، الهوية، المشاريع) — الافتراضي <المستندات>/youth-montage
#              ويندوز: لو المسار فيه حروف غير إنجليزية أو OneDrive ← C:/YouthMontage (أدوات الرسم تتعطّل بهالمسارات)
#   الأدوات: <YCM_HOME>/tools (ينزّلها setup.sh). لو مو موجودة وفيه أدوات مهارة video-edit على الجهاز، تُستخدم هي.
case "$OSTYPE" in msys*|cygwin*) export PATH="$HOME/bin:/mingw64/bin:/usr/bin:$PATH";; esac
case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) WIN=1; export PYTHONUTF8=1 PYTHONIOENCODING=utf-8 ;; *) WIN=0 ;; esac

H="$HOME"; [ "$WIN" = 1 ] && [ -n "$USERPROFILE" ] && H="$(cygpath -u "$USERPROFILE")"
if [ -z "$YCM_HOME" ]; then
  YCM_HOME="$H/Documents/youth-montage"
  if [ "$WIN" = 1 ] && [ ! -d "$YCM_HOME/tools" ]; then
    if printf '%s' "$YCM_HOME" | LC_ALL=C grep -q '[^ -~]' || printf '%s' "$YCM_HOME" | grep -qi 'onedrive' || [ -d /c/YouthMontage ]; then
      YCM_HOME=/c/YouthMontage
    fi
  fi
fi
[ -n "$VEB_HOME" ] || { VEB_HOME="$H/Documents/video-edit"; [ -d "$VEB_HOME/tools" ] || { [ -d /c/EditStudio/tools ] && VEB_HOME=/c/EditStudio; }; }
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SK="$SKILL_DIR/scripts"
T="$YCM_HOME/tools"

# الأدوات المحلية أول الـPATH: أدوات المهارة، وبعدها أدوات video-edit (لو موجودة)
for d in "$VEB_HOME"/tools/ffmpeg-*/bin "$VEB_HOME"/tools/node-*-win-x64 "$VEB_HOME"/tools/node-*/bin \
         "$T"/ffmpeg/bin "$T"/node-*-win-x64 "$T"/node-*/bin; do
  [ -d "$d" ] || continue
  [ "$WIN" = 1 ] && d="$(cygpath -u "$d")"   # مسار C:/… يخرب الـPATH (النقطتين فاصل)
  PATH="$d:$PATH"
done
export PATH
if   [ -x "$T/py/Scripts/python.exe" ];             then PY="$T/py/Scripts/python.exe"
elif [ -x "$T/py/bin/python" ];                     then PY="$T/py/bin/python"
elif [ -x "$VEB_HOME/tools/py/Scripts/python.exe" ]; then PY="$VEB_HOME/tools/py/Scripts/python.exe"
elif [ -x "$VEB_HOME/tools/py/bin/python" ];        then PY="$VEB_HOME/tools/py/bin/python"
else PY="$(command -v python3 || command -v python)"; fi
# محرّك الرسم: الخاص بالمهارة، وإلا المشترك حق video-edit
ENGINE="$T/engine"
[ -f "$ENGINE/node_modules/remotion/package.json" ] || { [ -f "$VEB_HOME/remotion-shared/node_modules/remotion/package.json" ] && ENGINE="$VEB_HOME/remotion-shared"; }
# نموذج التفريغ ينحفظ عند الأدوات (مو بمجلد المستخدم المخفي)
export HF_HOME="${HF_HOME:-$T/hf}"

if [ "$WIN" = 1 ]; then
  VEB_HOME="$(cygpath -m "$VEB_HOME")"; YCM_HOME="$(cygpath -m "$YCM_HOME")"; T="$(cygpath -m "$T")"
  SKILL_DIR="$(cygpath -m "$SKILL_DIR")"; SK="$(cygpath -m "$SK")"; ENGINE="$(cygpath -m "$ENGINE")"; HF_HOME="$(cygpath -m "$HF_HOME")"
fi
SHARED="$ENGINE"
export VEB_HOME YCM_HOME SKILL_DIR SK SHARED ENGINE PY WIN T HF_HOME

ycm_check_tools(){   # يطبع الناقص ويرجع 1 لو فيه ناقص
  local miss=0
  command -v ffmpeg  >/dev/null || { echo "❌ أداة قص الفيديو (ffmpeg) ناقصة"; miss=1; }
  command -v ffprobe >/dev/null || { echo "❌ ffprobe ناقصة"; miss=1; }
  command -v node    >/dev/null || { echo "❌ node ناقصة"; miss=1; }
  [ -n "$PY" ] && "$PY" -c "import numpy, PIL, cv2" 2>/dev/null || { echo "❌ بايثون المونتاج ناقص"; miss=1; }
  [ -f "$ENGINE/node_modules/remotion/package.json" ] || { echo "❌ محرّك الرسم غير منزّل"; miss=1; }
  return $miss
}
