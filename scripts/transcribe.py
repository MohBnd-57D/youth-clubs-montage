# -*- coding: utf-8 -*-
"""transcribe.py <مجلد> [--model large-v3-turbo|large-v3|medium] [--lang ar]

يفرّغ <مجلد>/a.wav (16 كيلو مونو) بتوقيت كل كلمة ← <مجلد>/a.json
  {"language": "ar", "segments": [{"start", "end", "text", "words": [{"start", "end", "word"}]}]}
النموذج ينزل أول مرة (~1.6 قيقا) لمجلد HF_HOME (يضبطه _env.sh عند أدوات المهارة).
كرت NVIDIA يُستخدم لو موجود ويشتغل، وإلا المعالج.
"""
import sys, os, json, time, subprocess
if os.name == 'nt' and not sys.flags.utf8_mode:
    os.environ['PYTHONUTF8'] = '1'; sys.exit(subprocess.call([sys.executable, '-X', 'utf8', *sys.argv]))

a = sys.argv[1:]
if not a: print(__doc__); sys.exit(2)
D = os.path.abspath(a[0])
MODEL = a[a.index('--model') + 1] if '--model' in a else 'large-v3-turbo'
LANG = a[a.index('--lang') + 1] if '--lang' in a else 'ar'
wav = os.path.join(D, 'a.wav')
if not os.path.exists(wav): print('⛔ ما لقيت %s' % wav); sys.exit(2)

from faster_whisper import WhisperModel

def load():
    try:
        import ctranslate2
        if ctranslate2.get_cuda_device_count() > 0:
            m = WhisperModel(MODEL, device='cuda', compute_type='float16')
            list(m.transcribe(wav, language=LANG, beam_size=1, max_new_tokens=1)[0])[:0]
            return m, 'كرت الشاشة'
    except Exception:
        pass
    return WhisperModel(MODEL, device='cpu', compute_type='int8', cpu_threads=max(1, (os.cpu_count() or 4) - 1)), 'المعالج'

t0 = time.time()
print('⏳ أحمّل نموذج التفريغ (%s)… أول مرة ينزل ~1.6 قيقا' % MODEL, flush=True)
model, dev = load()
print('⏳ أفرّغ على %s…' % dev, flush=True)
segs, info = model.transcribe(wav, language=LANG, word_timestamps=True, vad_filter=True,
                              vad_parameters=dict(min_silence_duration_ms=400), beam_size=5,
                              condition_on_previous_text=False)
# جمل يهلوسها النموذج على الموسيقى أو السكوت (مو كلام حقيقي)
JUNK = ('ترجمة نانسي', 'نانسي قنقر', 'اشتركوا في القناة', 'شكرا للمشاهدة', 'شكراً للمشاهدة', 'المترجم للقناة', 'subscribe')
out = []
for s in segs:
    if any(j in s.text for j in JUNK) or (s.no_speech_prob > 0.6 and s.avg_logprob < -1.0): continue
    out.append(dict(start=round(s.start, 3), end=round(s.end, 3), text=s.text.strip(),
                    words=[dict(start=round(w.start, 3), end=round(w.end, 3), word=w.word.strip()) for w in (s.words or [])]))
json.dump(dict(language=LANG, model=MODEL, segments=out), open(os.path.join(D, 'a.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
nw = sum(len(s['words']) for s in out)
print('✅ a.json — %d جملة · %d كلمة · %.0f ثانية' % (len(out), nw, time.time() - t0))
