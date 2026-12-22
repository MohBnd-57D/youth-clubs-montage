import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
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


// ── عنوان عصري: كلمات تطلع من قناع واحدة ورا الثانية + شريط بألوان الشعار + كبسولة زجاجية للسطر الثاني ──
const AR_DIG = (x: string) => x.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
const TitleNeo: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const words = String(g.title || '').split(' ');
  const outT = g.dur - 0.55 * fps;
  const vig = interpolate(f, [0, 0.5 * fps, g.dur - 0.4 * fps, g.dur], [0, 1, 1, 0], clamp);
  const bar = interpolate(f, [0.45 * fps, 1.1 * fps], [0, 1], {...clamp, easing: ease}) * interpolate(f, [outT, outT + 0.35 * fps], [1, 0], {...clamp, easing: ease});
  const pill = interpolate(f, [0.8 * fps, 1.3 * fps], [0, 1], {...clamp, easing: ease}) * interpolate(f, [outT - 0.1 * fps, outT + 0.3 * fps], [1, 0], clamp);
  const cols = [C(brand, 'orange', '#F47A3A'), '#F5A623', '#8BD35A', C(brand, 'teal', '#33B5B0')];
  const fs = u * (g.size || 0.135);
  const glow = 0.5 + 0.5 * Math.sin(f / fps * 2.4);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', direction: 'rtl'}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,10,20,.55) 0%, rgba(0,10,20,.25) 45%, rgba(0,0,0,0) 75%)', opacity: vig}} />
      <div style={{display: 'flex', gap: fs * 0.28, alignItems: 'flex-end', marginTop: -height * 0.05}}>
        {words.map((w, i) => {
          const a = spring({frame: f - Math.round((0.08 + i * 0.13) * fps), fps, config: {damping: 16, mass: 0.7}});
          const o = interpolate(f, [outT + i * 0.05 * fps, outT + (0.3 + i * 0.05) * fps], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
          return <div key={i} style={{overflow: 'hidden', paddingBottom: fs * 0.12, paddingTop: fs * 0.05}}>
            <div style={{fontFamily: brand.fonts.ar, fontWeight: 800, fontSize: fs, lineHeight: 1.05, color: '#fff',
              transform: `translateY(${(1 - a) * 110 + o * -110}%)`, letterSpacing: -fs * 0.01,
              textShadow: `0 ${u * 0.006}px ${u * 0.03}px rgba(0,0,0,.55), 0 0 ${u * 0.04 * glow}px rgba(140,230,235,.35)`}}>{w}</div>
          </div>;
        })}
      </div>
      <div style={{display: 'flex', height: Math.max(4, u * 0.009), width: u * 0.62 * bar, borderRadius: 99, overflow: 'hidden', marginTop: u * 0.004,
        boxShadow: `0 0 ${u * 0.02}px rgba(255,200,120,.6)`}}>
        {cols.map((c, i) => <div key={i} style={{flex: 1, background: c}} />)}
      </div>
      {g.subtitle ? <div style={{marginTop: u * 0.03, opacity: pill, transform: `translateY(${(1 - pill) * u * 0.03}px) scale(${0.92 + 0.08 * pill})`,
        fontFamily: brand.fonts.ar, fontWeight: 700, fontSize: u * 0.046, color: '#fff', letterSpacing: u * 0.004,
        padding: `${u * 0.012}px ${u * 0.045}px`, borderRadius: 999, background: 'rgba(255,255,255,.14)', border: '1.5px solid rgba(255,255,255,.45)',
        backdropFilter: 'blur(10px)', boxShadow: '0 8px 30px rgba(0,0,0,.35)'}}>{AR_DIG(String(g.subtitle))}</div> : null}
    </AbsoluteFill>
  );
};


// ── مقدمة: الشعار نافذة تطلع منها اللقطات ← يتلوّن ← الكاميرا تدخل من داخله ──
const LogoWindow: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const t = f / fps; const D = g.dur / fps;
  const L = brand.logos[g.logo || 'fityan']; if (!L) return null;
  const AR = g.aspect || 0.93;                    // عرض/ارتفاع الشعار
  const Z0 = D - 1.55, Z1 = D - 0.35;             // الدخول من داخل الشعار
  const grow = interpolate(t, [0, 0.7], [0.72, 1], {...clamp, easing: ease});
  const drift = interpolate(t, [0.7, Z0], [1, 1.07], clamp);
  const zt = interpolate(t, [Z0, Z1], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
  const sc = grow * drift * (1 + zt * 38);
  const h0 = u * 0.66; const hh = h0 * sc; const ww = hh * AR;
  const fx = g.fx ?? 0.22, fy = g.fy ?? 0.5;     // نقطة الدخول داخل الشعار (جسم الشكل البرتقالي)
  const Px = width / 2 + (fx - 0.5) * h0 * AR, Py = height / 2 - u * 0.02 + (fy - 0.5) * h0;
  const left = Px - fx * ww, top = Py - fy * hh;
  const col = interpolate(t, [D * 0.42, D * 0.55], [0, 1], {...clamp, easing: ease}) * interpolate(t, [Z0, Z0 + 0.25], [1, 0], clamp);
  const layer = interpolate(t, [Z1 - 0.15, Z1 + 0.2], [1, 0], clamp);
  const shine = interpolate(t, [D * 0.58, D * 0.72], [-140, 140], {...clamp, easing: ease});
  const mask = `url(${src(L.src)}) ${left}px ${top}px / ${ww}px ${hh}px no-repeat, linear-gradient(#000, #000)`;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #F4F7F8 60%, #E4ECEE 100%)', opacity: layer,
        WebkitMask: mask, WebkitMaskComposite: 'xor', maskComposite: 'exclude', mask} as React.CSSProperties} />
      <div style={{position: 'absolute', left, top, width: ww, height: hh, opacity: col}}>
        <Img src={src(L.src)} style={{width: '100%', height: '100%'}} />
        <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `url(${src(L.src)})`, WebkitMaskSize: '100% 100%',
          background: `linear-gradient(105deg, rgba(255,255,255,0) ${40 + shine * 0.5}%, rgba(255,255,255,.9) ${50 + shine * 0.5}%, rgba(255,255,255,0) ${60 + shine * 0.5}%)`}} />
      </div>
    </AbsoluteFill>
  );
};

// ── عنوان يطلع حرف حرف من اليمين، مع مؤشر ضوء، والسطر الثاني بعده ──
const TitleType: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const T = String(g.title || ''); const Sb = AR_DIG(String(g.subtitle || ''));
  const n1 = T.replace(/ /g, '').length, n2 = Sb.replace(/ /g, '').length;
  const cps = g.cps || 11;                                   // حرف بالثانية
  const d1 = n1 / cps, d2 = n2 / (cps * 1.4);
  const p1 = Math.min(1, Math.floor(interpolate(f, [0.15 * fps, (0.15 + d1) * fps], [0, n1], clamp)) / n1);
  const p2 = n2 ? Math.min(1, Math.floor(interpolate(f, [(0.35 + d1) * fps, (0.35 + d1 + d2) * fps], [0, n2], clamp)) / n2) : 0;
  const out = interpolate(f, [g.dur - 0.5 * fps, g.dur], [1, 0], clamp);
  const ob = interpolate(f, [g.dur - 0.5 * fps, g.dur], [0, 10], clamp);
  const caret = (p: number, on: boolean) => on && p < 1 ? <div style={{position: 'absolute', top: '8%', bottom: '8%', right: `${p * 100}%`, width: Math.max(3, u * 0.005),
    background: '#fff', boxShadow: `0 0 ${u * 0.02}px #fff, 0 0 ${u * 0.04}px ${C(brand, 'amber', '#F5A623')}`}} /> : null;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', direction: 'rtl', opacity: out, filter: `blur(${ob}px)`}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,.42) 0%, rgba(0,0,0,.18) 40%, rgba(0,0,0,0) 70%)',
        opacity: interpolate(f, [0, 0.4 * fps], [0, 1], clamp)}} />
      <div style={{position: 'relative', marginTop: -height * 0.04}}>
        <div style={{fontFamily: g.font || brand.fonts.arDisplay, fontWeight: g.weight || 700, fontSize: u * (g.size || 0.125), color: g.color || '#fff', lineHeight: 1.35,
          fontFeatureSettings: g.features || 'normal',
          textShadow: `0 ${u * 0.005}px ${u * 0.025}px rgba(0,0,0,.6)`, clipPath: `inset(-20% 0 -20% ${(1 - p1) * 100}%)`, whiteSpace: 'nowrap'}}>{T}</div>
        {caret(p1, f > 0.1 * fps)}
      </div>
      {Sb ? <div style={{position: 'relative', marginTop: u * 0.01}}>
        <div style={{fontFamily: g.font || brand.fonts.arDisplay, fontWeight: g.weight2 || 600, fontSize: u * (g.size2 || 0.052), color: g.color2 || C(brand, 'amber', '#F5A623'),
          fontFeatureSettings: g.features || 'normal',
          textShadow: '0 2px 12px rgba(0,0,0,.6)', clipPath: `inset(-20% 0 -20% ${(1 - p2) * 100}%)`, whiteSpace: 'nowrap'}}>{Sb}</div>
        {caret(p2, p1 >= 1)}
      </div> : null}
    </AbsoluteFill>
  );
};


// ── شريط سفلي زينة (صورة بخلفية شفافة) ثابت تحت ──
const BottomBar: React.FC<GP> = ({g, brand}) => {
  const f = useCurrentFrame(); const {fps, width} = useVideoConfig();
  const L = brand.logos[g.logo || 'bar']; if (!L) return null;
  const a = interpolate(f, [0, 0.5 * fps, g.dur - 0.4 * fps, g.dur], [0, 1, 1, 0], clamp) * (g.opacity ?? 1);
  return <AbsoluteFill style={{justifyContent: 'flex-end'}}>
    <Img src={src(L.src)} style={{width: width, height: width * (g.ratio || 0.1455), opacity: a, display: 'block'}} />
  </AbsoluteFill>;
};

export const Graphic: React.FC<GP> = (p) => {
  switch (p.g.type) {
    case 'title-center': return <TitleCenter {...p} />;
    case 'title-neo': return <TitleNeo {...p} />;
    case 'logo-window': return <LogoWindow {...p} />;
    case 'title-type': return <TitleType {...p} />;
    case 'bottom-bar': return <BottomBar {...p} />;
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
