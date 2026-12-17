# مونتاج النوادي الشبابية — مهارة لـ Claude

مهارة (Skill) لـ Claude تركّب مقاطع النوادي والبرامج الشبابية من التصوير الخام لين الفيديو النهائي. الأسلوب مأخوذ من دراسة مقاطع قناة «ملتقى الأشبال» ونادي عطاء الشبابي.

ترسل لها التصوير والنشيد، وتجاوب على كم سؤال بسيط، وتطلع لك فيديو جاهز على جهازك. وتقدر تعدّل عليه بعدين: تقول لـ Claude وش تبي، أو تعدّل بنفسك.

## وش تسوي

| النوع | وصفه |
|---|---|
| برومو قصير | على النشيد، بمقدمة شعار متحركة، والقطع على الإيقاع |
| برومو ناعم سينمائي | عنوان بخط اليد، وذوبان بين اللقطات، وتلوين فيلمي |
| برومو يوميات طويل | لحظات مضحكة بصوتها الطبيعي، وتعليقات على الشاشة، وتشويش تلفزيون قديم |
| برومو حفل / حصاد | فقرات الحفل بالترتيب، وعناوين الفقرات، ومعرض صور التكريم |
| تقرير ختامي | تعليق صوتي، والأرقام تطلع بنفس لحظة ما ينطقها المعلّق |
| تقرير رحلة سينمائي | واجهة كاميرا، وعنوان المكان حرف حرف، وتلوين سينمائي |
| تقرير عمودي 9:16 | بإطار الهوية وحسابات التواصل |

ومعها مقدمات الشعارات، والعلامة المائية، وخاتمة الجهة الراعية، وتدعم أكثر من جهة بهويتها.

## اللي تحتاجه

- **Claude Code**: من تطبيق Claude على الكمبيوتر (تبويب Code)، أو من الطرفية.
- **ويندوز 10/11**: مع [Git for Windows](https://git-scm.com/download/win) (فيه Git Bash اللي تشتغل منه السكربتات). **ماك ولينكس**: مدعومين بالسكربتات، بس ما انجربوا للحين.
- **مساحة ~3 قيقا**: للأدوات ونموذج التفريغ.
- **نت** أول مرة بس، عشان تنزل الأدوات.

ما تحتاج تثبّت شي ثاني بيدك. أول مرة تطلب مونتاج، Claude يستأذنك وينزّل كل الأدوات بمجلد خاص فيها:
- بايثون ومكتباته
- ffmpeg
- Node.js
- محرّك الرسم Remotion

الخطوط العربية مضمّنة مع المهارة.

## التثبيت

**ويندوز (PowerShell):**
```powershell
git clone https://github.com/<الحساب>/youth-clubs-montage "$env:USERPROFILE\.claude\skills\youth-clubs-montage"
```

**ماك / لينكس:**
```bash
git clone https://github.com/<الحساب>/youth-clubs-montage ~/.claude/skills/youth-clubs-montage
```

بعدها افتح Claude Code وقل: **«سوّ لي برومو للنادي»** أو **«مونتاج النوادي»**.

**التحديث:** `git pull` داخل نفس المجلد.

## وين تنحفظ الأشياء

كل شي على جهازك، وما يطلع شي للنت. المجلد: `المستندات/youth-montage`، وبويندوز لو المسار فيه حروف عربية أو OneDrive يصير `C:\YouthMontage`.

| المجلد | وش فيه |
|---|---|
| `tools/` | الأدوات (تنزل مرة وحدة) |
| `brand/` | الهوية: الشعارات، والألوان، والخطوط الخاصة، ومكان الأناشيد |
| `projects/<اسم المقطع>/` | كل مونتاج بمجلد: خطة المونتاج `edl.json`، والنسخة المبدئية، والنهائية |

## هيكل المهارة

```
SKILL.md                 تعليمات Claude (الخطوات والأسئلة)
references/
  analysis.md            دراسة المقاطع المرجعية بالثواني
  styles.md              وصفة كل نوع
  edl.md                 صيغة ملف خطة المونتاج
  onboarding.md          التجهيز لأول مرة
scripts/
  setup.sh               تنزيل الأدوات
  00_check.sh            فحص الأدوات والهوية
  01_ingest.py           جرد التصوير ولوحات الإطارات
  02_beats.py            إيقاع النشيد
  03_vo.sh + transcribe.py   تفريغ التعليق الصوتي
  04_stats.py            الأرقام من التعليق
  05_build.py            تجهيز اللقطات من الخطة
  06_render.sh           الإخراج (صور ثابتة / مبدئية / نهائية / طبقة شفافة / معاينة حية)
  07_sheet.py            لوحة إطارات للمراجعة
remotion/                قالب الرسومات والانتقالات
assets/
  fonts/                 خطوط عربية مفتوحة المصدر (OFL)
  brand.sample.json      مثال هوية
```

## الرخص

- الخطوط في `assets/fonts` تحت رخصة SIL Open Font License، والنصوص معها: Tajawal، وEl Messiri، وCinzel، وAref Ruqaa.
- الأدوات اللي تنزل وقت التجهيز لها رخصها الخاصة: ffmpeg، وNode.js، وRemotion، وfaster-whisper.
  - **Remotion** مجاني للأفراد والجهات الصغيرة (3 أشخاص أو أقل) والجهات غير الربحية. غير كذا يحتاج رخصة شركة، شوف [remotion.dev/license](https://remotion.dev/license).

---

## English

**Youth Clubs Montage** is a Claude Code skill. It edits raw footage of youth clubs and programs into finished videos in an established house style: nasheed promos, voice-over reports with animated stat cards, cinematic trip reports and vertical branded reports. Logo intros, watermarks and sponsor outros are built in code.

- **Install:** clone into `~/.claude/skills/youth-clubs-montage`, then ask Claude for a montage.
- **First run:** Claude asks before it downloads the tools (Python with numpy/opencv/faster-whisper, ffmpeg, Node.js, Remotion) into a private folder, `~/Documents/youth-montage/tools`. No admin rights are needed.
- **Platforms:** Windows needs Git Bash. macOS and Linux are supported by the scripts but not yet tested.
- **Fonts:** bundled under the OFL. Remotion has its own license (free for individuals, small teams and non-profits).
