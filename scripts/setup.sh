#!/bin/bash
# setup.sh — يجهّز كل أدوات المهارة بمجلد خاص فيها، بدون صلاحيات مدير وبدون ما يلمس بقية الجهاز.
#   bash setup.sh            → يفحص ويطبع الجاهز والناقص وحجمه (ما ينزّل شي) — خروج 0 = كل شي جاهز، 10 = فيه ناقص
#   bash setup.sh --install  → ينزّل الناقص (بعد موافقة المستخدم)
#
# كل شي ينزل في:  <YCM_HOME>/tools   (الافتراضي <المستندات>/youth-montage/tools)
#   python/   بايثون 3.12 خاص بالمهارة — ويندوز: النسخة الرسمية الموقّعة (حزمة nuget من python.org)، عشان حماية ويندوز ما تحجبه
#   uv/       ماك ولينكس: أداة تنزيل بايثون (من astral.sh)
#   py/       بيئة بايثون: numpy · pillow · opencv · faster-whisper (التفريغ)
#   node-*/   Node.js محمول
#   ffmpeg/   ffmpeg و ffprobe
#   engine/   محرّك الرسم Remotion + متصفح الرسم الخاص فيه
# نموذج التفريغ (~1.6 قيقا) ينزل أول مرة تفرّغ فيها تعليق صوتي، مو هنا.
#
# ويندوز: يشتغل من Git Bash (يجي مع Git for Windows). ماك ولينكس: الطرفية العادية.
source "$(dirname "$0")/_env.sh"
INSTALL=0; [ "$1" = "--install" ] && INSTALL=1
T="$YCM_HOME/tools"; mkdir -p "$T"
NODE_V="24.22.1"
PYWIN_V="3.12.10"
FF_V="9.1"
PYPKGS=("numpy==1.26.4" "pillow==11.3.0" "opencv-python-headless==4.11.0.86" "faster-whisper==1.2.1" "ctranslate2==4.8.4" "av==14.2.0")
REMOTION_V="4.0.541"

case "$(uname -s)" in
  Darwin) OS=mac ;; MINGW*|MSYS*|CYGWIN*) OS=win ;; *) OS=linux ;;
esac
ARCH="$(uname -m)"
addpath(){ local d="$1"; [ "$OS" = win ] && d="$(cygpath -u "$d")"; export PATH="$d:$PATH"; hash -r; }
say(){ printf '%s\n' "$1"; }
dl(){ curl -fL --retry 3 --connect-timeout 20 --speed-limit 20000 --speed-time 60 --ssl-revoke-best-effort -o "$2" "$1" 2>/dev/null || curl -fL --retry 3 -o "$2" "$1"; }
unzip_to(){   # unzip_to <zip> <dir>
  mkdir -p "$2"
  if [ "$OS" = win ]; then
    powershell.exe -NoProfile -NonInteractive -Command "Expand-Archive -Force -LiteralPath '$(cygpath -w "$1")' -DestinationPath '$(cygpath -w "$2")'" >/dev/null
  else unzip -oq "$1" -d "$2"; fi
}

# ── الفحص ──
MISS=(); OK=()
UV="$T/uv/uv"
if [ -x "$PY" ] && "$PY" -c "import numpy, PIL, cv2, faster_whisper" 2>/dev/null; then OK+=("بايثون ومكتباته"); else MISS+=("python"); fi
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && OK+=("ffmpeg") || MISS+=("ffmpeg")
command -v node >/dev/null && OK+=("node") || MISS+=("node")
[ -f "$ENGINE/node_modules/remotion/package.json" ] && OK+=("محرّك الرسم") || MISS+=("engine")

say "مجلد الأدوات: $T"
say "الجاهز: ${OK[*]:-لا شيء}"
if [ ${#MISS[@]} -eq 0 ]; then say "✅ كل الأدوات جاهزة."; exit 0; fi
say "الناقص: ${MISS[*]}"
say "الحجم التقريبي للتنزيل: ~1 قيقا (مرة وحدة)، ونموذج التفريغ ~1.6 قيقا أول ما تفرّغ تعليق صوتي."
[ $INSTALL -eq 1 ] || { say "للتنزيل: bash $0 --install"; exit 10; }

set -e
TMP="$T/_dl"; mkdir -p "$TMP"

# ── uv (ماك ولينكس) ──
if [ "$OS" != win ] && [ ! -x "$UV" ]; then
  say "⏬ uv…"
  case "$OS-$ARCH" in
    mac-arm64)      f=uv-aarch64-apple-darwin.tar.gz ;;
    mac-*)          f=uv-x86_64-apple-darwin.tar.gz ;;
    linux-aarch64)  f=uv-aarch64-unknown-linux-gnu.tar.gz ;;
    *)              f=uv-x86_64-unknown-linux-gnu.tar.gz ;;
  esac
  dl "https://github.com/astral-sh/uv/releases/latest/download/$f" "$TMP/$f"
  rm -rf "$T/uv"; mkdir -p "$T/uv"
  tar -xzf "$TMP/$f" -C "$T/uv" --strip-components=1
  [ -x "$UV" ] || { say "⛔ uv ما نزل"; exit 21; }
fi

# ── بايثون + المكتبات ──
if ! { [ -x "$PY" ] && "$PY" -c "import numpy, PIL, cv2, faster_whisper" 2>/dev/null; }; then
  say "⏬ بايثون 3.12 ومكتباته (~400 ميقا)…"
  if [ "$OS" = win ]; then
    # بايثون الرسمي (موقّع) بدون مثبّت ولا صلاحيات، و venv عادي: ملفاته موقّعة، فـ«التحكم الذكي بالتطبيقات» ما يحجبها
    dl "https://api.nuget.org/v3-flatcontainer/python/$PYWIN_V/python.$PYWIN_V.nupkg" "$TMP/py.zip"
    rm -rf "$T/python"; unzip_to "$TMP/py.zip" "$TMP/py"; mv "$TMP/py/tools" "$T/python"
    rm -rf "$T/py"; "$T/python/python.exe" -m venv "$(cygpath -w "$T/py")"
    VP="$T/py/Scripts/python.exe"
    "$VP" -m pip install --quiet --no-cache-dir --retries 8 --timeout 60 --disable-pip-version-check --only-binary=:all: "${PYPKGS[@]}"
  else
    export UV_PYTHON_INSTALL_DIR="$T/python" UV_CACHE_DIR="$T/_uvcache" UV_PYTHON_INSTALL_BIN=0 UV_NO_MODIFY_PATH=1
    "$UV" python install 3.12
    "$UV" venv --python 3.12 --allow-existing "$T/py"
    "$UV" pip install --python "$T/py/bin/python" "${PYPKGS[@]}"
    rm -rf "$T/_uvcache"
  fi
fi

# ── ffmpeg ──
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  say "⏬ ffmpeg (~150 ميقا)…"
  rm -rf "$T/ffmpeg"; mkdir -p "$T/ffmpeg/bin"
  if [ "$OS" = win ]; then
    dl "https://github.com/GyanD/codexffmpeg/releases/download/$FF_V/ffmpeg-$FF_V-essentials_build.zip" "$TMP/ff.zip" ||
      dl "https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip" "$TMP/ff.zip"
    unzip_to "$TMP/ff.zip" "$TMP/ff"
    cp "$TMP"/ff/*/bin/ffmpeg.exe "$TMP"/ff/*/bin/ffprobe.exe "$T/ffmpeg/bin/"
  elif [ "$OS" = mac ]; then
    if command -v brew >/dev/null; then brew install ffmpeg
    else
      for b in ffmpeg ffprobe; do dl "https://evermeet.cx/ffmpeg/getrelease/$b/zip" "$TMP/$b.zip"; unzip -oq "$TMP/$b.zip" -d "$T/ffmpeg/bin"; done
      chmod +x "$T/ffmpeg/bin/"*; xattr -dr com.apple.quarantine "$T/ffmpeg/bin" 2>/dev/null || true
    fi
  else
    f=ffmpeg-release-amd64-static.tar.xz; [ "$ARCH" = aarch64 ] && f=ffmpeg-release-arm64-static.tar.xz
    dl "https://johnvansickle.com/ffmpeg/releases/$f" "$TMP/ff.tar.xz"
    mkdir -p "$TMP/ff"; tar -xJf "$TMP/ff.tar.xz" -C "$TMP/ff" --strip-components=1
    cp "$TMP/ff/ffmpeg" "$TMP/ff/ffprobe" "$T/ffmpeg/bin/"
  fi
  addpath "$T/ffmpeg/bin"
fi

# ── Node.js ──
if ! command -v node >/dev/null; then
  say "⏬ Node.js $NODE_V (~35 ميقا)…"
  case "$OS-$ARCH" in
    win-*)         n="node-v$NODE_V-win-x64"; f="$n.zip" ;;
    mac-arm64)     n="node-v$NODE_V-darwin-arm64"; f="$n.tar.gz" ;;
    mac-*)         n="node-v$NODE_V-darwin-x64"; f="$n.tar.gz" ;;
    linux-aarch64) n="node-v$NODE_V-linux-arm64"; f="$n.tar.gz" ;;
    *)             n="node-v$NODE_V-linux-x64"; f="$n.tar.gz" ;;
  esac
  dl "https://nodejs.org/dist/v$NODE_V/$f" "$TMP/$f"
  if [ "$OS" = win ]; then unzip_to "$TMP/$f" "$T"; addpath "$T/$n"
  else tar -xzf "$TMP/$f" -C "$T"; addpath "$T/$n/bin"; fi
fi

# ── محرّك الرسم ──
if [ ! -f "$ENGINE/node_modules/remotion/package.json" ]; then
  say "⏬ محرّك الرسم (~400 ميقا)…"
  mkdir -p "$ENGINE"
  cat > "$ENGINE/package.json" <<EOF
{"name": "ycm-engine", "private": true, "version": "1.0.0",
 "dependencies": {"@remotion/cli": "$REMOTION_V", "remotion": "$REMOTION_V", "react": "18.3.1", "react-dom": "18.3.1"}}
EOF
  NPMCLI="$(node -p 'require("path").join(require("path").dirname(process.execPath),process.platform==="win32"?"":"../lib","node_modules/npm/bin/npm-cli.js")')"
  (cd "$ENGINE" && node "$NPMCLI" install --no-audit --no-fund --no-update-notifier --loglevel=error)
  RCLI="$(node -p 'const d=process.argv[1],b=require(d+"/package.json").bin;require("path").join(d,typeof b==="string"?b:b.remotion)' "$ENGINE/node_modules/@remotion/cli")"
  say "⏬ متصفح الرسم (~100 ميقا)…"
  (cd "$ENGINE" && node "$RCLI" browser ensure >/dev/null)
fi

rm -rf "$TMP"
set +e
say "—"
exec bash "$0"     # فحص من جديد
