import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Brand, C, clamp, ease, Gfx, inOut, src} from './lib';

type GP = {g: Gfx; brand: Brand};
const SH = '0 3px 14px rgba(0,0,0,.45), 0 1px 3px rgba(0,0,0,.5)';

// «عطاء الفتيان» + خط تركوازي + «الفصل الأول 1448هـ»
const TitleCenter: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const out = interpolate(f, [g.dur - 0.5 * fps, g.dur], [1, 0], clamp);
  const a = interpolate(f, [0, 0.5 * fps], [0, 1], {...clamp, easing: ease});
  const line = interpolate(f, [0.35 * fps, 0.9 * fps], [0, 1], {...clamp, easing: ease});
  const b = interpolate(f, [0.6 * fps, 1.1 * fps], [0, 1], {...clamp, easing: ease});
  const teal = g.color || C(brand, 'teal', '#33B5B0');
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', direction: 'rtl', opacity: out, paddingBottom: height * 0.08}}>
      <div style={{fontFamily: brand.fonts.arDisplay, fontWeight: 700, fontSize: u * (g.size || 0.13), color: '#fff', lineHeight: 1.15,
        textShadow: SH, opacity: a, transform: `translateY(${(1 - a) * u * 0.03}px)`}}>{g.title}</div>
      {g.subtitle ? <>
        <div style={{height: Math.max(2, u * 0.004), width: u * 0.42 * line, background: teal, margin: `${u * 0.012}px 0`, borderRadius: 2}} />
        <div style={{fontFamily: brand.fonts.arDisplay, fontWeight: 600, fontSize: u * 0.045, color: teal, opacity: b,
          textShadow: '0 2px 8px rgba(0,0,0,.35)'}}>{g.subtitle}</div>
      </> : null}
    </AbsoluteFill>
  );
};

// صندوق كحلي بزوايا دائرية (أسلوب الحصاد الختامي)
const TitleBox: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const sp = spring({frame: f, fps, config: {damping: 14}});
  const boxOut = interpolate(f, [g.dur - 0.6 * fps, g.dur - 0.25 * fps], [1, 0], clamp);
  const txtOut = interpolate(f, [g.dur - 0.35 * fps, g.dur], [1, 0], clamp);
  const lines: string[] = g.lines || [g.text || ''];
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', direction: 'rtl'}}>
      <div style={{position: 'relative', transform: `scale(${0.86 + 0.14 * sp})`, opacity: Math.min(1, sp * 1.6), marginTop: g.y ? height * g.y : -height * 0.05}}>
        <div style={{position: 'absolute', inset: 0, background: g.color || C(brand, 'navy', '#13315C'), borderRadius: u * 0.016, opacity: 0.94 * boxOut,
          boxShadow: '0 8px 30px rgba(0,0,0,.25)'}} />
        <div style={{position: 'relative', padding: `${u * 0.018}px ${u * 0.05}px`, textAlign: 'center', opacity: txtOut}}>
          {lines.map((l, i) => <div key={i} style={{fontFamily: brand.fonts.ar, fontWeight: 800, fontSize: u * 0.062, color: '#fff', lineHeight: 1.25, whiteSpace: 'nowrap',
            letterSpacing: i === 0 ? 0 : u * 0.004}}>{l}</div>)}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// عنوان فقرة ضخم أبيض (القرآن الكريم) — غالباً مع effect: bw-to-color على اللقطة
const Section: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const a = inOut(f, g.dur, 0.5 * fps, 0.45 * fps);
  const sc = interpolate(f, [0, 0.6 * fps], [1.07, 1], {...clamp, easing: ease});
  const lines: string[] = g.lines || [g.text || ''];
  const side = g.side || 'right';
  return (
    <AbsoluteFill style={{direction: 'rtl', justifyContent: 'center', alignItems: side === 'center' ? 'center' : side === 'left' ? 'flex-end' : 'flex-start',
      padding: `0 ${width * 0.12}px`}}>
      <div style={{opacity: a, transform: `scale(${sc})`, textAlign: 'center'}}>
        {lines.map((l, i) => <div key={i} style={{fontFamily: brand.fonts.ar, fontWeight: 800, fontSize: u * (g.size || 0.13), color: '#fff', lineHeight: 1.1, whiteSpace: 'nowrap', textShadow: SH}}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};

// رقم + وصف تحت يمين (التقرير الختامي)
const Stat: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const rev = interpolate(f, [0, 0.55 * fps], [0, 100], {...clamp, easing: ease});
  const out = interpolate(f, [g.dur - 0.35 * fps, g.dur], [1, 0], clamp);
  const fs = u * (g.size || 0.058);
  const vert = height > width;
  return (
    <AbsoluteFill style={{direction: 'rtl', justifyContent: 'flex-end', alignItems: 'flex-start',
      padding: `0 ${width * 0.05}px ${height * (vert ? 0.1 : 0.085)}px`}}>
      <div style={{clipPath: `inset(-20% ${100 - rev}% -20% -5%)`, opacity: out, textAlign: 'right', fontFamily: brand.fonts.ar, color: '#fff', textShadow: SH}}>
        <div style={{fontWeight: 800, fontSize: fs, lineHeight: 1.2, whiteSpace: 'nowrap'}}>
          <span style={{direction: 'ltr', unicodeBidi: 'isolate', fontWeight: 800}}>{g.number}</span>{' '}{g.label}
        </div>
        {g.label2 ? <div style={{fontWeight: 700, fontSize: fs * 0.92, lineHeight: 1.2, whiteSpace: 'nowrap'}}>{g.label2}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// عنوان أسفل يمين (عنوان التقرير العمودي «تقرير يوم الكشتات»)
const TitleBottom: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const a = inOut(f, g.dur, 0.45 * fps, 0.4 * fps);
  const vert = height > width; const fs = (vert ? width * 0.078 : height * 0.075) * (g.size || 1);
  return (
    <AbsoluteFill style={{direction: 'rtl', justifyContent: 'flex-end', alignItems: 'flex-start', padding: `0 ${width * 0.05}px ${height * (vert ? 0.085 : 0.1)}px`}}>
      <div style={{fontFamily: brand.fonts.ar, fontWeight: 800, fontSize: fs, color: '#fff', textShadow: SH, opacity: a,
        transform: `translateY(${(1 - a) * fs * 0.4}px)`}}>{g.text}</div>
    </AbsoluteFill>
  );
};

// عنوان سينمائي لاتيني حرف حرف + طيور (MEDINA)
const Bird: React.FC<{x: number; y: number; s: number; ph: number}> = ({x, y, s, ph}) => {
  const f = useCurrentFrame(); const flap = 0.35 + 0.65 * Math.abs(Math.sin((f + ph) * 0.45));
  return <svg viewBox="-22 -12 44 24" style={{position: 'absolute', left: x, top: y, width: s, height: s * 0.55, overflow: 'visible'}}>
    <path d={`M -20 0 Q -10 ${-10 * flap} 0 0 Q 10 ${-10 * flap} 20 0`} fill="none" stroke="#1a1a1a" strokeWidth={3.2} strokeLinecap="round" />
  </svg>;
};
const CinemaTitle: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const text: string = g.text || '';
  const out = interpolate(f, [g.dur - 0.5 * fps, g.dur], [1, 0], clamp);
  const birds = g.birds ? Array.from({length: 7}, (_, i) => i) : [];
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: out}}>
      <div style={{display: 'flex', fontFamily: brand.fonts.latin, fontWeight: 600, fontSize: u * (g.size || 0.21), color: '#fff',
        letterSpacing: u * 0.025, textShadow: '0 4px 24px rgba(0,0,0,.35)', marginTop: -height * 0.1}}>
        {text.split('').map((ch, i) => {
          const a = interpolate(f, [i * 0.11 * fps, i * 0.11 * fps + 0.45 * fps], [0, 1], {...clamp, easing: ease});
          return <span key={i} style={{opacity: a, filter: `blur(${(1 - a) * 10}px)`, display: 'inline-block', transform: `translateY(${(1 - a) * u * 0.02}px)`}}>{ch}</span>;
        })}
      </div>
      {birds.map((i) => {
        const p = (f / (g.dur + 1.2 * fps)) * (0.8 + (i % 3) * 0.15);
        return <Bird key={i} x={-width * 0.15 + p * width * 1.3 + i * u * 0.05} y={height * (0.18 + 0.05 * Math.sin(i * 1.7)) + p * height * 0.05 * (i % 2 ? 1 : -1)}
          s={u * (0.03 + 0.012 * (i % 3))} ph={i * 4} />;
      })}
    </AbsoluteFill>
  );
};

// واجهة كاميرا تصوير REC
const Rec: React.FC<GP> = ({g}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const a = inOut(f, g.dur, 4, 4); const blink = Math.floor(f / (fps / 2)) % 2 === 0;
  const m = u * 0.07, L = u * 0.07, T = Math.max(2, u * 0.004);
  const corner = (s: React.CSSProperties) => <div style={{position: 'absolute', width: L, height: L, borderColor: 'rgba(255,255,255,.9)', borderStyle: 'solid', borderWidth: 0, ...s}} />;
  const txt: React.CSSProperties = {position: 'absolute', color: '#fff', fontFamily: 'Arial, sans-serif', fontSize: u * 0.032, letterSpacing: 1, textShadow: '0 1px 4px rgba(0,0,0,.5)'};
  return (
    <AbsoluteFill style={{opacity: a}}>
      {corner({left: m, top: m, borderLeftWidth: T, borderTopWidth: T})}
      {corner({right: m, top: m, borderRightWidth: T, borderTopWidth: T})}
      {corner({left: m, bottom: m, borderLeftWidth: T, borderBottomWidth: T})}
      {corner({right: m, bottom: m, borderRightWidth: T, borderBottomWidth: T})}
      <div style={{...txt, left: m * 1.5, top: m * 1.35, display: 'flex', alignItems: 'center', gap: u * 0.015}}>
        <span style={{border: `${T}px solid #fff`, padding: `0 ${u * 0.008}px`}}>REC</span>
        <span style={{width: u * 0.026, height: u * 0.026, borderRadius: '50%', background: '#E53935', opacity: blink ? 1 : 0.15}} />
      </div>
      <div style={{...txt, right: m * 1.5, top: m * 1.35, display: 'flex', gap: u * 0.012, alignItems: 'center'}}>
        <span style={{border: `${T}px solid #fff`, padding: `0 ${u * 0.006}px`, fontSize: u * 0.026}}>▮▮▮▯</span>
        <span style={{border: `${T}px solid #fff`, padding: `0 ${u * 0.006}px`}}>HD</span>
      </div>
      <div style={{...txt, left: m * 1.5, bottom: m * 1.35}}>30 fps</div>
      <div style={{...txt, right: m * 1.5, bottom: m * 1.35, fontSize: u * 0.028}}>{g.text || ''}</div>
    </AbsoluteFill>
  );
};

// أشرطة سينما سوداء
const Letterbox: React.FC<GP> = ({g}) => {
  const f = useCurrentFrame(); const {fps, height} = useVideoConfig();
  const a = inOut(f, g.dur, 0.4 * fps, 0.4 * fps); const bh = height * (g.size || 0.11) * a;
  return <AbsoluteFill>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: bh, background: '#000'}} />
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: bh, background: '#000'}} />
  </AbsoluteFill>;
};

// عنوان خط يد (رقعة) ينكتب من اليمين + خط رفيع بأطراف معيّنات ذهبية + سطر ثاني + سنة ذهبية بأرقام هندية — برومو الكشتات
const IND = (x: string) => x.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const TitleScript: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const gold = g.color || C(brand, 'amber', '#F5A623');
  const w = interpolate(f, [0.15 * fps, 1.0 * fps], [0, 100], {...clamp, easing: ease});        // كتابة من اليمين لليسار
  const line = interpolate(f, [0.5 * fps, 1.2 * fps], [0, 1], {...clamp, easing: ease});
  const b = interpolate(f, [0.8 * fps, 1.3 * fps], [0, 1], {...clamp, easing: ease});
  const out = interpolate(f, [g.dur - 0.6 * fps, g.dur], [0, 1], clamp);
  const LW = u * (g.lineWidth || 0.95);
  const dia = (s: number) => <div style={{width: s, height: s, background: gold, transform: 'rotate(45deg)'}} />;
  return <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', direction: 'rtl', paddingBottom: height * (g.lift ?? 0.18),
    opacity: 1 - out, filter: out > 0 ? `blur(${out * 10}px)` : undefined}}>
    <div style={{clipPath: `inset(0 0 0 ${100 - w}%)`, fontFamily: brand.fonts.script || 'Aref Ruqaa', fontWeight: 700, fontSize: u * (g.size || 0.17),
      color: '#fff', lineHeight: 1.25, textShadow: '0 4px 18px rgba(0,0,0,.35)', whiteSpace: 'nowrap'}}>{g.title}</div>
    <div style={{display: 'flex', alignItems: 'center', width: LW * line, marginTop: -u * 0.01, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.3))'}}>
      {dia(u * 0.012)}<div style={{flex: 1, height: Math.max(2, u * 0.0035), background: 'linear-gradient(90deg, #fff0, #fff 12%, #fff 88%, #fff0)', borderRadius: 9}} />{dia(u * 0.012)}
    </div>
    {g.subtitle && <div style={{opacity: b, marginTop: u * 0.03, fontFamily: brand.fonts.script || 'Aref Ruqaa', fontWeight: 700, fontSize: u * 0.06, color: '#fff',
      textShadow: '0 2px 10px rgba(0,0,0,.4)'}}>{g.subtitle}</div>}
    {g.year && <div style={{opacity: b, display: 'flex', alignItems: 'center', gap: u * 0.015, marginTop: u * 0.004}}>
      <div style={{width: u * 0.12, height: 2, background: `linear-gradient(90deg, #fff0, ${gold})`}} />
      <div style={{fontFamily: brand.fonts.script || 'Aref Ruqaa', fontWeight: 700, fontSize: u * 0.05, color: gold, textShadow: '0 2px 8px rgba(0,0,0,.35)'}}>{IND(String(g.year))}هـ</div>
      <div style={{width: u * 0.12, height: 2, background: `linear-gradient(270deg, #fff0, ${gold})`}} />
    </div>}
  </AbsoluteFill>;
};

// تعليق مضحك على كلمة قالها أحد (مو ترجمة كاملة): نص أبيض عريض بظل جنب راس المتكلم، يطلع بنطّة
// x,y = مكانه (0–1 من عرض/طول الكادر)، big = حرف/كلمة ضخمة تنط (زي «ز»)
const Quip: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const sp = spring({frame: f, fps, config: {damping: 9, stiffness: 180}});
  const out = interpolate(f, [g.dur - 0.2 * fps, g.dur], [1, 0], clamp);
  const fs = u * (g.size || (g.big ? 0.2 : 0.075));
  const tilt = g.tilt ?? (g.big ? -8 : 0);
  return <AbsoluteFill>
    <div style={{position: 'absolute', left: width * (g.x ?? 0.5), top: height * (g.y ?? 0.5), transform: `translate(-50%,-50%) scale(${0.4 + 0.6 * sp}) rotate(${tilt}deg)`,
      opacity: Math.min(1, sp * 2) * out, fontFamily: g.big ? (brand.fonts.arDisplay || 'El Messiri') : (brand.fonts.ar || 'Tajawal'), fontWeight: g.big ? 700 : 800,
      fontSize: fs, color: g.color || '#fff', whiteSpace: 'nowrap', direction: 'rtl',
      textShadow: '0 3px 0 rgba(0,0,0,.35), 0 0 18px rgba(0,0,0,.45)', WebkitTextStroke: g.stroke ? `${u * 0.003}px #000` : undefined}}>{g.text}</div>
  </AbsoluteFill>;
};

// الشعار يطلع شفاف ويكبر بنص اللقطة (قبل بطاقة الشعار البيضاء غالباً)
const LogoPop: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const L = brand.logos[g.logo || 'sponsor']; if (!L) return null;
  const a = interpolate(f, [0, g.dur], [0.15, 0.95], clamp);
  const sc = interpolate(f, [0, g.dur], [0.7, 1.05], {...clamp, easing: ease});
  return <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
    <Img src={src(L.src)} style={{height: u * (g.size || 0.26), opacity: a, transform: `scale(${sc})`, filter: 'drop-shadow(0 4px 14px rgba(0,0,0,.25))'}} />
  </AbsoluteFill>;
};

export const Graphic: React.FC<GP> = (p) => {
  switch (p.g.type) {
    case 'title-center': return <TitleCenter {...p} />;
    case 'title-box': return <TitleBox {...p} />;
    case 'section': return <Section {...p} />;
    case 'stat': return <Stat {...p} />;
    case 'title-bottom': return <TitleBottom {...p} />;
    case 'cinema-title': return <CinemaTitle {...p} />;
    case 'rec': return <Rec {...p} />;
    case 'letterbox': return <Letterbox {...p} />;
    case 'title-script': return <TitleScript {...p} />;
    case 'quip': return <Quip {...p} />;
    case 'logo-pop': return <LogoPop {...p} />;
    default: return null;
  }
};
