import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {Brand, C, clamp, ease, src, WHITE} from './lib';

type CardP = {brand: Brand; kind: string; style: string; logo: string; text: string; dur: number; logos?: string[]; photos?: string[]; bg?: string; foci?: number[][]; weights?: number[]};

const LogoImg: React.FC<{brand: Brand; k: string; h: number; white?: boolean; style?: React.CSSProperties}> = ({brand, k, h, white, style}) => {
  const L = brand.logos[k];
  if (!L) return <div style={{fontFamily: brand.fonts.ar, fontWeight: 800, fontSize: h * 0.28, color: white ? '#fff' : C(brand, 'deep', '#0F5C6E'), ...style}}>{k}</div>;
  return <Img src={src(L.src)} style={{height: h, width: 'auto', objectFit: 'contain', filter: white ? WHITE : undefined, ...style}} />;
};

// ── مقدمة شرائط الفرشاة الملوّنة (أسلوب برومو الأشبال) ──
const RIB = [
  {d: 'M -760 650 C -300 610, 90 380, 360 430 S 700 650, 620 520 S 400 330, 520 300 S 730 420, 640 520', w: 50, c: 'orange', delay: 0},
  {d: 'M -760 420 C -260 470, 120 620, 380 560 S 720 380, 600 420 S 360 560, 470 640 S 700 600, 660 470', w: 42, c: 'mint', delay: 5},
  {d: 'M -760 770 C -200 740, 200 700, 420 600 S 640 380, 520 400 S 380 520, 500 560 S 640 480, 600 420', w: 36, c: 'amber', delay: 10},
];
const IntroRibbons: React.FC<CardP> = ({brand, logo, dur}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const S = u * 1.25;
  const travel = Math.round(2.6 * fps), knot = Math.round(3.4 * fps);
  const gScale = interpolate(f, [travel, knot], [1, 0.5], {...clamp, easing: ease});
  const gRot = interpolate(f, [travel, knot], [0, 28], clamp);
  const gOp = interpolate(f, [travel + 8, knot + 4], [1, 0], clamp);
  const lp = spring({frame: f - Math.round(2.9 * fps), fps, config: {damping: 13, mass: 0.8}});
  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, #DDF5F8 0%, #F2FAF6 55%, #FFF6E8 100%)`}}>
      <div style={{position: 'absolute', left: '50%', top: '72%', width: u * 0.55, height: u * 0.06, transform: 'translate(-50%,-50%)',
        borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(0,0,0,.20), rgba(0,0,0,0))',
        opacity: interpolate(f, [0, travel], [0.35, 1], clamp)}} />
      <svg viewBox="0 0 1000 1000" style={{position: 'absolute', left: (width - S) / 2, top: (height - S) / 2 - u * 0.04, width: S, height: S, overflow: 'visible',
        transform: `scale(${gScale}) rotate(${gRot}deg)`, opacity: gOp}}>
        {RIB.map((r, i) => {
          const p = interpolate(f, [r.delay, travel + r.delay * 0.5], [0, 1], {...clamp, easing: ease});
          const L = 0.28 + 0.27 * p; const s = -L + (1 - L + L) * p;
          return <path key={i} d={r.d} pathLength={1} fill="none" stroke={C(brand, r.c, '#F47A3A')} strokeWidth={r.w} strokeLinecap="round"
            strokeDasharray={`${L} 3`} strokeDashoffset={-s} />;
        })}
        {RIB.map((r, i) => {   // أثر متقطّع رفيع خلف كل شريط
          const p = interpolate(f, [r.delay, travel], [0, 1], {...clamp, easing: ease});
          return <path key={'t' + i} d={r.d} pathLength={1} fill="none" stroke={C(brand, r.c, '#F47A3A')} strokeWidth={6} strokeLinecap="round"
            strokeDasharray="0.012 0.014" opacity={interpolate(p, [0, 0.3, 0.9, 1], [0, 0.55, 0.4, 0], clamp)}
            style={{clipPath: `inset(0 ${100 - p * 100}% 0 0)`}} />;
        })}
      </svg>
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        <div style={{transform: `scale(${0.4 + 0.6 * lp})`, opacity: Math.min(1, lp * 1.4), marginTop: -u * 0.06}}>
          <LogoImg brand={brand} k={logo} h={u * 0.38} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── مقدمة لمعة على أبيض (أسلوب برومو الفتيان) ──
const IntroGloss: React.FC<CardP> = ({brand, logo}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height);
  const sp = spring({frame: f - 4, fps, config: {damping: 15, mass: 1}});
  const L = brand.logos[logo];
  const shine = interpolate(f, [1.3 * fps, 2.3 * fps], [-120, 120], {...clamp, easing: ease});
  const h = u * 0.4;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #F7F7F7 60%, #E9E9E9 100%)', alignItems: 'center', justifyContent: 'center', perspective: 1400}}>
      <div style={{position: 'relative', transform: `rotateY(${(1 - sp) * 38}deg) scale(${0.82 + 0.18 * sp})`, opacity: Math.min(1, sp * 1.5), marginTop: -u * 0.05}}>
        <LogoImg brand={brand} k={logo} h={h} />
        {L && <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `url(${src(L.src)})`, WebkitMaskSize: 'contain', WebkitMaskRepeat: 'no-repeat', WebkitMaskPosition: 'center',
          background: `linear-gradient(105deg, rgba(255,255,255,0) ${40 + shine * 0.5}%, rgba(255,255,255,.95) ${50 + shine * 0.5}%, rgba(255,255,255,0) ${60 + shine * 0.5}%)`}} />}
        <div style={{position: 'absolute', top: '100%', left: 0, right: 0, transform: 'scaleY(-1)', opacity: 0.12,
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1), rgba(0,0,0,0) 45%)'}}>
          <LogoImg brand={brand} k={logo} h={h} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── مقدمة الملتقى الزرقاء (أسلوب حصاد الملتقى والكشتات) ──
const IntroBlue: React.FC<CardP> = ({brand, logo}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const t = f / fps;
  const blue = C(brand, 'blue', '#3A86F5');
  const reveal = interpolate(t, [1.9, 2.6], [0, 1], {...clamp, easing: ease});
  const lp = spring({frame: f - Math.round(2.35 * fps), fps, config: {damping: 14}});
  const arcs = [{r: 170, c: blue, d: 0}, {r: 205, c: C(brand, 'orange', '#F47A3A'), d: 0.15}, {r: 240, c: '#9B6BE0', d: 0.3}];
  const parts = Array.from({length: 16}, (_, i) => i);
  return (
    <AbsoluteFill style={{background: C(brand, 'lilac', '#ECEBFA')}}>
      <svg viewBox="-500 -500 1000 1000" style={{position: 'absolute', left: (width - u) / 2, top: (height - u) / 2, width: u, height: u, overflow: 'visible'}}>
        {arcs.map((a, i) => {
          const p = interpolate(t, [0.3 + a.d, 1.9], [0, 1], {...clamp, easing: ease});
          return <circle key={i} r={a.r * (1.4 - 0.4 * p)} fill="none" stroke={a.c} strokeWidth={9} strokeLinecap="round" pathLength={1}
            strokeDasharray={`${0.18 + 0.1 * p} 2`} strokeDashoffset={-p * 1.3}
            transform={`rotate(${-90 + i * 120 + p * 240})`} opacity={interpolate(t, [1.7, 2.1], [1, 0], clamp)} />;
        })}
      </svg>
      <AbsoluteFill style={{background: blue, clipPath: `circle(${reveal * 120}% at 50% 50%)`}} />
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', perspective: 1200}}>
        {parts.map((i) => {
          const ang = (i / parts.length) * Math.PI * 2 + i; const pp = interpolate(t, [2.4, 3.6], [0, 1], {...clamp, easing: ease});
          const dist = u * (0.08 + 0.32 * pp) * (0.7 + (i % 3) * 0.2);
          return <div key={i} style={{position: 'absolute', width: u * (0.008 + (i % 4) * 0.004), height: u * (0.008 + (i % 4) * 0.004), borderRadius: '50%',
            background: i % 3 === 0 ? C(brand, 'orange', '#F47A3A') : i % 3 === 1 ? '#FF7BD5' : '#FFFFFF',
            transform: `translate(${Math.cos(ang) * dist}px, ${Math.sin(ang) * dist}px)`, opacity: interpolate(pp, [0, 0.15, 1], [0, 1, 0], clamp)}} />;
        })}
        <div style={{transform: `rotateX(${(1 - lp) * 70}deg) scale(${0.5 + 0.5 * lp})`, opacity: Math.min(1, lp * 1.6)}}>
          <LogoImg brand={brand} k={logo} h={u * 0.34} white />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ── خاتمة الجمعية الراعية: نقش أبيض بارز ← يتلوّن ──
const OutroSponsor: React.FC<CardP> = ({brand, logo}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const t = f / fps;
  const k = logo || 'sponsor';
  const sc = interpolate(t, [0, 1.4, 2.6], [1.45, 1.06, 1], {...clamp, easing: ease});
  const emb = interpolate(t, [0, 0.5], [0, 1], clamp);
  const col = interpolate(t, [1.2, 2.3], [0, 1], {...clamp, easing: ease});
  return (
    <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #FBFBFB 0%, #ECECEC 55%, #D9D9D9 100%)', alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'relative', transform: `scale(${sc})`}}>
        <div style={{opacity: emb * (1 - col)}}>
          <LogoImg brand={brand} k={k} h={u * 0.42} white style={{filter: `${WHITE} drop-shadow(2px 4px 4px rgba(0,0,0,.28)) drop-shadow(-1px -1px 1px rgba(255,255,255,.9))`}} />
        </div>
        <div style={{position: 'absolute', inset: 0, opacity: col}}>
          <LogoImg brand={brand} k={k} h={u * 0.42} />
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── خاتمة مطمئنة ثم صف الشعارات (الأشبال | مطمئنة | الفتيان) — برومو الكشتات ──
const OutroLogosRow: React.FC<CardP> = (p) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const t = f / fps;
  const ks = p.logos && p.logos.length ? p.logos : ['ashbal', p.logo || 'sponsor', 'fityan'];
  const mid = Math.floor(ks.length / 2);
  const rowAt = Math.max(2.6, p.dur / fps - 2.6);           // متى يتحوّل لصف
  const r = interpolate(t, [rowAt, rowAt + 0.5], [0, 1], {...clamp, easing: ease});
  return <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #FBFBFB 0%, #ECECEC 55%, #D9D9D9 100%)'}}>
    <AbsoluteFill style={{opacity: 1 - r, transform: `scale(${1 - 0.3 * r})`}}><OutroSponsor {...p} logo={ks[mid]} /></AbsoluteFill>
    <AbsoluteFill style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: u * 0.12, opacity: r}}>
      {ks.map((k, i) => {
        const d = Math.abs(i - mid) * 0.12;
        const a = interpolate(t, [rowAt + d, rowAt + d + 0.45], [0, 1], {...clamp, easing: ease});
        return <div key={k} style={{opacity: a, transform: `translateX(${(1 - a) * (i - mid) * u * 0.08}px)`}}><LogoImg brand={p.brand} k={k} h={u * 0.24} /></div>;
      })}
    </AbsoluteFill>
  </AbsoluteFill>;
};

// ── خاتمة شعار يلفّ ثلاثي الأبعاد بعد وميض أبيض (أسلوب جمعية مالك) ──
const OutroSwing: React.FC<CardP> = ({brand, logo}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const t = f / fps;
  const k = logo || 'sponsor';
  const flash = interpolate(t, [0, 0.35], [1, 0], clamp);
  const p = interpolate(t, [0.1, 1.8], [0, 1], {...clamp, easing: ease});
  const ry = -62 * (1 - p), rx = 18 * (1 - p), sc = 1.6 - 0.6 * p;
  const depth = Math.round(14 * (1 - p));
  return <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #EFEFEF 60%, #DADADA 100%)', alignItems: 'center', justifyContent: 'center', perspective: u * 2.2}}>
    <div style={{position: 'relative', transform: `rotateY(${ry}deg) rotateX(${rx}deg) scale(${sc})`, transformStyle: 'preserve-3d'}}>
      {Array.from({length: depth}).map((_, i) => <div key={i} style={{position: 'absolute', inset: 0, transform: `translateZ(${-(i + 1) * 3}px)`, opacity: 0.9}}>
        <LogoImg brand={brand} k={k} h={u * 0.3} style={{filter: 'brightness(0.55) saturate(0.6)'}} /></div>)}
      <div style={{position: 'relative', filter: `drop-shadow(0 ${u * 0.02 * p}px ${u * 0.025}px rgba(0,0,0,${0.18 * p}))`}}><LogoImg brand={brand} k={k} h={u * 0.3} /></div>
    </div>
    <AbsoluteFill style={{background: '#fff', opacity: flash}} />
  </AbsoluteFill>;
};

// ── شعار وسط المقطع: يكبر شفاف فوق اللقطة ثم بطاقة بيضاء (بين الأقسام) ──
const LogoBump: React.FC<CardP> = ({brand, logo, dur}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const sc = interpolate(f, [0, dur], [1, 1.06], clamp);
  const a = interpolate(f, [0, 0.35 * fps], [0, 1], {...clamp, easing: ease});
  return <AbsoluteFill style={{background: '#FAFAF8', alignItems: 'center', justifyContent: 'center'}}>
    <div style={{opacity: a, transform: `scale(${sc})`}}><LogoImg brand={brand} k={logo || 'sponsor'} h={u * 0.26} /></div>
  </AbsoluteFill>;
};

// ── معرض صور التكريم: صورتين بإطار أبيض يدخلن من اليمين فوق خلفية مموّهة ──
const Gallery: React.FC<CardP> = ({photos, bg, dur}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const ph = photos || []; const n = Math.max(1, ph.length);
  const per = Math.max(fps * 1.2, Math.floor(dur / Math.ceil(n / 2)));   // كل زوج
  const W = width * 0.4, H = W * 0.62;
  return <AbsoluteFill style={{background: '#222', overflow: 'hidden'}}>
    {(bg || ph[0]) && <Img src={src((bg || ph[0])!)} style={{position: 'absolute', width: '110%', height: '110%', left: '-5%', top: '-5%', objectFit: 'cover', filter: 'blur(22px) brightness(.55)'}} />}
    {ph.map((s, i) => {
      const pair = Math.floor(i / 2), side = i % 2;          // 0 يمين ، 1 يسار
      const t0 = pair * per + side * 0.18 * fps;
      const lf = f - t0; if (lf < -2 || lf > per + 0.4 * fps) return null;
      const inA = interpolate(lf, [0, 0.5 * fps], [0, 1], {...clamp, easing: ease});
      const outA = interpolate(lf, [per - 0.35 * fps, per + 0.2 * fps], [0, 1], {...clamp, easing: ease});
      const x0 = side === 0 ? width * 0.52 : width * 0.08;
      const x = x0 + (1 - inA) * width * 0.6 - outA * width * 0.9;
      const rot = (side === 0 ? 2.2 : -1.8) * (1 - inA * 0.6) + (i % 3 === 2 ? 2 : 0);
      return <div key={i} style={{position: 'absolute', left: x, top: (height - H) / 2 + (side ? -height * 0.01 : height * 0.015), width: W, height: H,
        transform: `rotate(${rot}deg)`, background: '#fff', padding: width * 0.006, boxShadow: '0 16px 40px rgba(0,0,0,.5)'}}>
        <Img src={src(s)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      </div>;
    })}
  </AbsoluteFill>;
};


// ── أرقام عشوائية ثابتة ──
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ── مقدمة عصرية: خطوط ضوء ملوّنة تتجمّع ← وميض وموجة ← الشعار على قرص زجاجي + لمعة + جزيئات ──
const IntroNeo: React.FC<CardP> = ({brand, logo, dur}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const t = f / fps; const D = dur / fps;
  const L = brand.logos[logo];
  const cols = [C(brand, 'orange', '#F47A3A'), C(brand, 'teal', '#33B5B0'), '#8BD35A'];
  const hit = 1.15;
  const disc = spring({frame: f - Math.round(hit * fps), fps, config: {damping: 14, mass: 0.9}});
  const lg = spring({frame: f - Math.round((hit + 0.12) * fps), fps, config: {damping: 12, mass: 0.8}});
  const blur = interpolate(t, [hit, hit + 0.5], [14, 0], clamp);
  const shine = interpolate(t, [2.4, 3.4], [-140, 140], {...clamp, easing: ease});
  const flash = interpolate(t, [hit - 0.05, hit + 0.05, hit + 0.55], [0, 1, 0], clamp);
  const ring = interpolate(t, [hit, hit + 1.1], [0, 1], {...clamp, easing: ease});
  const outZ = interpolate(t, [D - 1.0, D], [1, 1.08], {...clamp, easing: ease});
  const R0 = u * 0.36;
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 46%, #12384A 0%, #0A2231 45%, #050F17 100%)', overflow: 'hidden'}}>
      {/* هالات ملوّنة تتحرك ببطء */}
      {cols.map((c, i) => {
        const a = t * 0.35 + i * 2.1;
        return <div key={'b' + i} style={{position: 'absolute', width: u * 0.9, height: u * 0.9, borderRadius: '50%', background: c, opacity: 0.22,
          filter: `blur(${u * 0.16}px)`, left: width / 2 - u * 0.45 + Math.cos(a) * width * 0.28, top: height / 2 - u * 0.45 + Math.sin(a * 1.3) * height * 0.22}} />;
      })}
      {/* شبكة منظور خفيفة */}
      <div style={{position: 'absolute', left: '-50%', right: '-50%', bottom: '-10%', height: '55%', transform: 'perspective(600px) rotateX(62deg)',
        backgroundImage: 'linear-gradient(rgba(255,255,255,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.07) 1px, transparent 1px)',
        backgroundSize: `${u * 0.08}px ${u * 0.08}px`, backgroundPosition: `0 ${(t * u * 0.05) % (u * 0.08)}px`,
        WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,.9), rgba(0,0,0,0))', opacity: interpolate(t, [0, 0.8], [0, 1], clamp)}} />
      {/* خطوط ضوء تتجمّع بالنص */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const c = cols[i % 3]; const side = i % 2 ? 1 : -1; const y = height / 2 + (i - 2.5) * u * 0.07;
        const p = interpolate(t, [0.05 + i * 0.07, hit], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
        const x = side < 0 ? -width * 0.6 + p * width * 1.1 : width * 1.1 - p * width * 1.1;
        const yy = y + (height / 2 - y) * p;
        return <div key={'s' + i} style={{position: 'absolute', left: x - width * 0.25, top: yy, width: width * 0.5, height: Math.max(3, u * 0.006),
          borderRadius: 4, background: `linear-gradient(${side < 0 ? 90 : 270}deg, rgba(255,255,255,0), ${c} 70%, #fff)`,
          boxShadow: `0 0 ${u * 0.02}px ${c}`, opacity: t < hit ? 1 : 0}} />;
      })}
      {/* موجة صدمة */}
      {t >= hit && [0, 1].map((k) => {
        const r = Math.max(0, ring - k * 0.18);
        return <div key={'r' + k} style={{position: 'absolute', left: width / 2, top: height / 2 - u * 0.03, width: u * 1.6 * r, height: u * 1.6 * r,
          transform: 'translate(-50%,-50%)', borderRadius: '50%', border: `${Math.max(1, u * 0.004 * (1 - r))}px solid rgba(255,255,255,${0.7 * (1 - r)})`}} />;
      })}
      {/* حلقة متقطّعة تدور */}
      <svg width={R0 * 2.5} height={R0 * 2.5} style={{position: 'absolute', left: width / 2 - R0 * 1.25, top: height / 2 - u * 0.03 - R0 * 1.25,
        transform: `rotate(${t * 22}deg) scale(${0.6 + 0.4 * disc})`, opacity: 0.55 * disc}}>
        <circle cx={R0 * 1.25} cy={R0 * 1.25} r={R0 * 1.12} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth={2} strokeDasharray="4 14" />
        <circle cx={R0 * 1.25} cy={R0 * 1.25} r={R0 * 1.2} fill="none" stroke={cols[1]} strokeWidth={3} strokeDasharray={`${R0 * 0.9} ${R0 * 6.6}`} strokeLinecap="round" />
        <circle cx={R0 * 1.25} cy={R0 * 1.25} r={R0 * 1.2} fill="none" stroke={cols[0]} strokeWidth={3} strokeDasharray={`${R0 * 0.5} ${R0 * 7}`} strokeDashoffset={-R0 * 3.7} strokeLinecap="round" />
      </svg>
      {/* جزيئات ضوء تطلع */}
      {Array.from({length: 34}).map((_, i) => {
        const sp0 = 0.25 + rnd(i) * 0.5; const yy = (rnd(i + 50) * height + height - (t * sp0 * height * 0.35)) % (height * 1.1);
        return <div key={'p' + i} style={{position: 'absolute', left: rnd(i + 9) * width, top: yy, width: 2 + rnd(i + 3) * 4, height: 2 + rnd(i + 3) * 4,
          borderRadius: '50%', background: '#fff', opacity: (0.15 + rnd(i + 7) * 0.5) * interpolate(t, [hit, hit + 0.6], [0, 1], clamp)}} />;
      })}
      {/* القرص الزجاجي + الشعار */}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `scale(${outZ})`}}>
        <div style={{position: 'relative', width: R0 * 2, height: R0 * 2, marginTop: -u * 0.06, borderRadius: '50%', transform: `scale(${disc})`,
          background: 'radial-gradient(circle at 50% 35%, #FFFFFF 0%, #F3F8F9 60%, #DCEBEE 100%)',
          boxShadow: `0 0 ${u * 0.09}px rgba(120,220,230,.45), 0 ${u * 0.03}px ${u * 0.08}px rgba(0,0,0,.5), inset 0 -${u * 0.02}px ${u * 0.05}px rgba(0,60,80,.12)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
          <div style={{position: 'relative', transform: `scale(${0.6 + 0.4 * lg})`, opacity: Math.min(1, lg * 1.6), filter: `blur(${blur}px)`}}>
            <LogoImg brand={brand} k={logo} h={R0 * 1.36} />
            {L && <div style={{position: 'absolute', inset: 0, WebkitMaskImage: `url(${src(L.src)})`, WebkitMaskSize: 'contain', WebkitMaskRepeat: 'no-repeat', WebkitMaskPosition: 'center',
              background: `linear-gradient(105deg, rgba(255,255,255,0) ${40 + shine * 0.5}%, rgba(255,255,255,.95) ${50 + shine * 0.5}%, rgba(255,255,255,0) ${60 + shine * 0.5}%)`}} />}
          </div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(circle at 50% 46%, rgba(255,255,255,1), rgba(255,255,255,.0) 60%)', opacity: flash}} />
    </AbsoluteFill>
  );
};

// ── التكريم: صورة كبيرة بإطار أبيض، تقريب على اللي بأيديهم، وميض كاميرا ولمعات ذهبية ──
const Spotlight: React.FC<CardP> = ({brand, photos, foci, weights, dur}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig();
  const u = Math.min(width, height); const ph = photos || []; const n = Math.max(1, ph.length);
  const wt = Array.from({length: n}, (_, i) => (weights && weights[i]) || 1); const wsum = wt.reduce((a, b) => a + b, 0);
  const st: number[] = []; let acc = 0; for (let i = 0; i < n; i++) { st.push(acc / wsum * dur); acc += wt[i]; }
  const pl = (i: number) => wt[i] / wsum * dur;
  let k = 0; while (k < n - 1 && f >= st[k + 1]) k++;
  const lf = f - st[k]; const per = pl(k);
  const W = width * 0.74, H = W * 9 / 16;
  const gold = '#F5C542';
  const slot = (i: number, lf0: number) => {
    if (i < 0 || i >= n) return null;
    const per = pl(i);
    const fc = (foci && foci[i]) || [0.5, 0.55, 1.6];
    const inA = interpolate(lf0, [0, 0.1 * fps], [0, 1], {...clamp, easing: ease});
    const outA = interpolate(lf0, [per - 0.06 * fps, per + 0.06 * fps], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});
    if (lf0 < 0 || lf0 > per + 0.06 * fps) return null;
    const zi = interpolate(lf0, [0, per], [1.0, fc[2]], {...clamp, easing: Easing.out(Easing.quad)});
    const rot = (i % 2 ? 0.5 : -0.5);
    const sc = (1.03 - 0.03 * inA);
    return <div key={'ph' + i} style={{position: 'absolute', left: (width - W) / 2, top: (height - H) / 2, width: W, height: H,
      transform: `rotate(${rot}deg) scale(${sc}) translateX(0px)`, opacity: inA * (1 - outA),
      background: '#fff', padding: u * 0.012, borderRadius: u * 0.008, boxShadow: `0 ${u * 0.03}px ${u * 0.07}px rgba(0,0,0,.6)`}}>
      <div style={{width: '100%', height: '100%', overflow: 'hidden', borderRadius: u * 0.004}}>
        <Img src={src(ph[i])} style={{width: '100%', height: '100%', objectFit: 'cover', transformOrigin: `${fc[0] * 100}% ${fc[1] * 100}%`, transform: `scale(${zi})`}} />
      </div>
    </div>;
  };
  const camFlash = interpolate(lf, [0, 0.03 * fps, 0.12 * fps], [0, 0.18, 0], clamp);
  return <AbsoluteFill style={{background: '#111', overflow: 'hidden'}}>
    {ph[k] && <Img src={src(ph[k])} style={{position: 'absolute', width: '115%', height: '115%', left: '-7.5%', top: '-7.5%', objectFit: 'cover',
      filter: 'blur(28px) brightness(.42) saturate(1.2)', transform: `scale(${1 + lf / per * 0.05})`}} />}
    {/* أشعة ضوء */}
    <div style={{position: 'absolute', inset: '-30%', background: `conic-gradient(from ${f * 0.6}deg at 50% 50%, rgba(255,215,120,0) 0deg, rgba(255,215,120,.10) 18deg, rgba(255,215,120,0) 40deg, rgba(255,215,120,0) 90deg, rgba(255,215,120,.08) 110deg, rgba(255,215,120,0) 140deg, rgba(255,215,120,0) 200deg, rgba(255,215,120,.10) 220deg, rgba(255,215,120,0) 250deg)`}} />
    {k > 0 && slot(k - 1, f - st[k - 1])}
    {slot(k, lf)}
    {/* عنوان صغير */}
    <div style={{position: 'absolute', top: (height + H) / 2 + u * 0.03, left: 0, right: 0, display: 'flex', justifyContent: 'center',
      opacity: interpolate(f, [0.2 * fps, 0.6 * fps, dur - 0.4 * fps, dur], [0, 1, 1, 0], clamp)}}>
      <div style={{fontFamily: brand.fonts.ar, fontWeight: 800, fontSize: u * 0.034, color: '#fff', direction: 'rtl', letterSpacing: u * 0.002,
        padding: `${u * 0.008}px ${u * 0.03}px`, borderRadius: 999, background: 'rgba(255,255,255,.12)', border: '1px solid rgba(255,255,255,.35)',
        backdropFilter: 'blur(8px)'}}>تكريم المتميّزين</div>
    </div>
    <AbsoluteFill style={{background: '#fff', opacity: camFlash}} />
  </AbsoluteFill>;
};

const Plain: React.FC<{color: string}> = ({color}) => <AbsoluteFill style={{background: color}} />;

export const Card: React.FC<CardP> = (p) => {
  if (p.kind === 'black') return <Plain color="#000" />;
  if (p.kind === 'white') return <Plain color="#fff" />;
  if (p.kind === 'logo') return <LogoBump {...p} />;
  if (p.kind === 'gallery') return p.style === 'spotlight' ? <Spotlight {...p} /> : <Gallery {...p} />;
  if (p.kind === 'outro') return p.style === 'logos-row' ? <OutroLogosRow {...p} /> : p.style === 'swing' ? <OutroSwing {...p} /> : <OutroSponsor {...p} />;
  const st = p.style || (p.brand.logos[p.logo] && p.brand.logos[p.logo].intro) || 'gloss';
  if (st === 'ribbons') return <IntroRibbons {...p} />;
  if (st === 'blue') return <IntroBlue {...p} />;
  if (st === 'neo') return <IntroNeo {...p} />;
  if (st === 'sponsor') return <OutroSponsor {...p} />;
  return <IntroGloss {...p} />;
};
