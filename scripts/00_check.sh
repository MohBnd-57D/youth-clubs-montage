#!/bin/bash
# 00_check.sh — يفحص الأدوات والهوية. خروج 0 = كل شي جاهز.
#   10 = أدوات ناقصة (جهّزها بـ setup.sh --install)   ·   20 = الهوية (الشعارات) ناقصة
source "$(dirname "$0")/_env.sh"
mkdir -p "$YCM_HOME/brand/logos" "$YCM_HOME/projects" "$YCM_HOME/music"
echo "مجلد البيانات: $YCM_HOME"
if ! ycm_check_tools; then
  echo "⛔ الأدوات ناقصة. نزّلها (بعد موافقة المستخدم): bash $SK/setup.sh --install"
  exit 10
fi
echo "✅ الأدوات جاهزة: $(ffmpeg -version | head -1 | cut -c1-40) · node $(node -v)"
B="$YCM_HOME/brand/brand.json"
if [ ! -f "$B" ]; then
  if [ -f "$SKILL_DIR/assets/brand/brand.json" ]; then   # هوية جاهزة مع المهارة (شعارات النادي)
    cp -r "$SKILL_DIR/assets/brand/." "$YCM_HOME/brand/"
    echo "📝 نسخت الهوية الجاهزة مع المهارة: $YCM_HOME/brand"
  else
    cp "$SKILL_DIR/assets/brand.sample.json" "$B"
    echo "📝 سويت ملف هوية مبدئي: $B"
  fi
fi
"$PY" - "$B" "$YCM_HOME/brand" <<'EOF'
import json,sys,os
b=json.load(open(sys.argv[1],encoding='utf-8')); root=sys.argv[2]; miss=[]
for k,v in b.get('logos',{}).items():
    f=os.path.join(root,v.get('file','')) if v.get('file') else ''
    ok=bool(f) and os.path.exists(f)
    print(('✅' if ok else '⬜'),k,'—',v.get('name',''),'' if ok else '(ناقص: '+(v.get('file') or 'بلا ملف')+')')
    if not ok and v.get('required'): miss.append(k)
sys.exit(20 if miss else 0)
EOF
