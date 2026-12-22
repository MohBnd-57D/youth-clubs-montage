import React from 'react';
import {AbsoluteFill, Audio, interpolate, OffthreadVideo, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {Card} from './Cards';
import {BrandBars, Watermark} from './Frame';
import {Graphic} from './Gfx';
import {clamp, ease, Item, loadFonts, Props, src} from './lib';

const OVER = new Set(['dissolve', 'leak', 'burn', 'zoom', 'whip', 'blur', 'spin']);
const MOVE = new Set(['zoom', 'whip', 'blur', 'spin']);
const easeIn = (t: number) => t * t * t; const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
// حركة الانتقالات العصرية: k=0..1 داخل مدة الانتقال، side: in (اللقطة الداخلة) أو out (الطالعة)
const moveStyle = (type: string, k: number, side: 'in' | 'out', dir: number, W: number): React.CSSProperties => {
  if (type === 'zoom') {
    if (side === 'out') { const e = easeIn(k); return {transform: `scale(${1 + 0.9 * e})`, filter: `blur(${16 * e}px) brightness(${1 + 0.35 * e})`}; }
    const e = easeOut(k); return {transform: `scale(${1.6 - 0.6 * e})`, filter: `blur(${16 * (1 - e)}px) brightness(${1.35 - 0.35 * e})`,
      opacity: interpolate(k, [0, 0.35], [0, 1], clamp)};
  }
  if (type === 'whip') {
    const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; const b = 26 * Math.sin(Math.PI * k);
    return side === 'out' ? {transform: `translateX(${-dir * W * e}px)`, filter: `blur(${b}px)`}
                          : {transform: `translateX(${dir * W * (1 - e)}px)`, filter: `blur(${b}px)`};
  }
  if (type === 'spin') {
    if (side === 'out') { const e = easeIn(k); return {transform: `rotate(${dir * 28 * e}deg) scale(${1 + 0.5 * e})`, filter: `blur(${14 * e}px)`}; }
    const e = easeOut(k); return {transform: `rotate(${-dir * 28 * (1 - e)}deg) scale(${1.5 - 0.5 * e})`, filter: `blur(${14 * (1 - e)}px)`,
      opacity: interpolate(k, [0, 0.3], [0, 1], clamp)};
  }
  // blur: ذوبان بتشويش البؤرة مع توهج
  if (side === 'out') return {filter: `blur(${24 * k}px) brightness(${1 + 0.4 * k})`};
  return {filter: `blur(${24 * (1 - k)}px) brightness(${1.4 - 0.4 * k})`, opacity: interpolate(k, [0, 0.6], [0, 1], clamp)};
};
// وميض ضوئي خفيف بنص الانتقال (يعطي الانتقال «ضربة»)
const Pop: React.FC<{d: number; strong: number}> = ({d, strong}) => {
  const f = useCurrentFrame(); const a = interpolate(f, [0, d * 0.5, d], [0, strong, 0], clamp);
  return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: a,
    background: 'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(255,250,235,1) 0%, rgba(255,220,170,.6) 45%, rgba(255,200,150,0) 80%)'}} />;
};

// وهج ضوئي برتقالي (light leak)
const Leak: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame();
  const a = interpolate(f, [0, d * 0.5, d], [0, 1, 0], clamp); const x = interpolate(f, [0, d], [-20, 60], clamp);
  return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: a,
    background: `radial-gradient(ellipse 60% 80% at ${x}% 45%, rgba(255,190,90,1) 0%, rgba(255,120,40,.85) 35%, rgba(255,60,20,0) 75%),
                 radial-gradient(ellipse 40% 50% at ${x + 35}% 70%, rgba(255,235,180,.9) 0%, rgba(255,235,180,0) 70%)`}} />;
};
// احتراق فيلم (film burn)
const Burn: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame(); const p = interpolate(f, [0, d], [0, 1], clamp);
  const a = interpolate(p, [0, 0.45, 1], [0, 1, 0], clamp);
  const blob = (x: number, y: number, r: number, c: string) => `radial-gradient(circle at ${x}% ${y}%, ${c} 0%, rgba(0,0,0,0) ${r}%)`;
  return <AbsoluteFill style={{mixBlendMode: 'screen', opacity: a, background: [
    blob(15 + 50 * p, 30, 45 * (0.5 + p), 'rgba(255,140,30,1)'), blob(80 - 40 * p, 70, 40 * (0.4 + p), 'rgba(255,60,0,.95)'),
    blob(50, 50 - 20 * p, 30 * (0.3 + p), 'rgba(255,245,210,1)')].join(',')}} />;
};
// تشويش تلفزيون قديم (ألوان الاختبار متموّجة + خطوط مسح + توقيت) — انتقال كوميدي «تحويل قناة»
const BARS = ['#fff', '#f5e400', '#00d9e6', '#00d400', '#f200f2', '#f20000', '#0000f0'];
const Glitch: React.FC<{d: number}> = ({d}) => {
  const f = useCurrentFrame(); const {width, height} = useVideoConfig();
  const rows = 24; const rh = height / rows;
  const a = interpolate(f, [0, 1, d - 1, d], [0, 1, 1, 0], clamp);
  const rnd = (k: number) => { const x = Math.sin(k * 127.1 + f * 311.7) * 43758.5453; return x - Math.floor(x); };
  return <AbsoluteFill style={{opacity: a, overflow: 'hidden', background: '#111'}}>
    {Array.from({length: rows}).map((_, r) => {
      const sh = Math.sin(r * 0.55 + f * 0.9) * width * 0.035 + (rnd(r) > 0.82 ? (rnd(r + 50) - 0.5) * width * 0.25 : 0);
      const low = r > rows * 0.72;
      return <div key={r} style={{position: 'absolute', top: r * rh, height: rh + 1, left: sh - width * 0.1, width: width * 1.2, display: 'flex',
        filter: low ? `saturate(${0.6 + rnd(r + 9)}) brightness(${0.5 + rnd(r + 3) * 0.6})` : undefined}}>
        {(low ? [...BARS].reverse() : BARS).map((c, i) => <div key={i} style={{flex: 1, background: c}} />)}
      </div>;
    })}
    <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 2px, rgba(255,255,255,0) 2px 5px)', mixBlendMode: 'multiply'}} />
    {Array.from({length: 5}).map((_, i) => <div key={'n' + i} style={{position: 'absolute', left: 0, right: 0, top: rnd(i + 100) * height, height: 2 + rnd(i + 7) * 10,
      background: `rgba(255,255,255,${0.3 + rnd(i + 20) * 0.5})`}} />)}
    <div style={{position: 'absolute', right: width * 0.08, bottom: height * 0.07, fontFamily: 'monospace', fontSize: height * 0.035, color: '#fff',
      textShadow: '2px 0 #f0f, -2px 0 #0ff', letterSpacing: 2}}>{`00:0${Math.floor(rnd(1) * 9)}:${(10 + Math.floor(rnd(2) * 49))}:${(10 + f % 50)}`}</div>
  </AbsoluteFill>;
};
const Flash: React.FC<{d: number; color: string}> = ({d, color}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: color, opacity: interpolate(f, [0, d / 2, d], [0, 1, 0], clamp)}} />;
};

const Shot: React.FC<{it: Item; p: Props; last: boolean; next?: Item}> = ({it, p, last, next}) => {
  const f = useCurrentFrame(); const {fps, width} = useVideoConfig();
  const d = it.tr.dur;
  const opIn = OVER.has(it.tr.type) && !MOVE.has(it.tr.type) && d > 0 ? interpolate(f, [0, d], [0, 1], {...clamp, easing: ease}) : 1;
  let mv: React.CSSProperties = {};
  if (MOVE.has(it.tr.type) && d > 0 && f < d) mv = moveStyle(it.tr.type, f / d, 'in', it.n % 2 ? 1 : -1, width);
  const nd = next && MOVE.has(next.tr.type) ? next.tr.dur : 0;
  if (nd > 0 && f >= it.dur - nd) mv = moveStyle(next!.tr.type, (f - (it.dur - nd)) / nd, 'out', next!.n % 2 ? 1 : -1, width);
  const z = it.zoom === 'in' ? interpolate(f, [0, it.dur], [1, 1.08], clamp) : it.zoom === 'out' ? interpolate(f, [0, it.dur], [1.08, 1], clamp) : 1;
  let gray = 0;
  if (it.effect === 'bw') gray = 1;
  if (it.effect === 'bw-to-color') gray = interpolate(f, [it.dur * 0.6, it.dur * 0.6 + 1.0 * fps], [1, 0], clamp);
  const vol = (fr: number) => it.vol * Math.min(interpolate(fr, [0, 6], [0, 1], clamp), interpolate(fr, [it.dur - 6, it.dur], [1, 0], clamp));
  const filt = gray > 0 ? `grayscale(${gray}) contrast(${1 + 0.1 * gray})` : undefined;
  if (it.kind === 'clip' && it.effect === 'photo') {
    // اللقطة تنكمش لصورة بإطار أبيض مايلة فوق نسخة مموّهة (لحظة «لقطة تذكارية»)
    const k = interpolate(f, [0, 0.45 * fps], [0, 1], {...clamp, easing: ease});
    const sc = 1 - 0.13 * k; const rot = -1.6 * k;
    return <AbsoluteFill style={{opacity: opIn, background: '#000'}}>
      <AbsoluteFill style={{filter: `blur(${18 * k}px) brightness(${1 - 0.35 * k})`, transform: 'scale(1.08)'}}>
        <OffthreadVideo src={src(it.src!)} muted style={{width: '100%', height: '100%'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{transform: `scale(${sc}) rotate(${rot}deg)`, boxShadow: k > 0 ? `0 18px 50px rgba(0,0,0,${0.55 * k})` : undefined,
        outline: `${Math.round(14 * k)}px solid #fff`, outlineOffset: -Math.round(14 * k), filter: filt}}>
        <OffthreadVideo src={src(it.src!)} muted={!(it.vol > 0)} volume={it.vol > 0 ? vol : 0} style={{width: '100%', height: '100%'}} />
      </AbsoluteFill>
    </AbsoluteFill>;
  }
  return (
    <AbsoluteFill style={{opacity: opIn * (mv.opacity === undefined ? 1 : Number(mv.opacity)), transform: mv.transform, filter: mv.filter, overflow: 'hidden'}}>
      {it.kind === 'card' && it.card
        ? <Card brand={p.brand} kind={it.card.kind} style={it.card.style} logo={it.card.logo} text={it.card.text} dur={it.dur}
            logos={it.card.logos} photos={it.card.photos} bg={it.card.bg} foci={it.card.foci} weights={it.card.weights} />
        : <AbsoluteFill style={{transform: `scale(${z})`, transformOrigin: `${it.focus * 100}% 50%`, filter: filt}}>
            <OffthreadVideo src={src(it.src!)} muted={!(it.vol > 0)} volume={it.vol > 0 ? vol : 0} style={{width: '100%', height: '100%'}} />
          </AbsoluteFill>}
    </AbsoluteFill>
  );
};

export const Montage: React.FC<Props> = (p) => {
  loadFonts(p.brand);
  const f = useCurrentFrame(); const {fps, durationInFrames} = useVideoConfig();
  const A = p.audio || {};
  const speech = A.speech || [];
  const moments = A.moments || [];
  const musics = A.music || [];
  const musicVol = (mi: number) => (fr: number) => {   // fr = فريم داخل تسلسل النشيد
    const m = musics[mi]; const g = fr + m.from_;
    let duck = 1;
    for (const [s, e] of speech) {
      const k = Math.min(interpolate(g, [s - 8, s], [0, 1], clamp), interpolate(g, [e, e + 12], [1, 0], clamp));
      duck = Math.min(duck, 1 - k * (1 - m.duck));
    }
    for (const [s, e, lv] of moments) {   // لحظة طبيعية: النشيد يكاد يختفي والكلام/الضحك يطلع
      const k = Math.min(interpolate(g, [s - 10, s], [0, 1], clamp), interpolate(g, [e, e + 15], [1, 0], clamp));
      duck = Math.min(duck, 1 - k * (1 - lv));
    }
    const fi = m.fadeIn > 0 ? interpolate(fr, [0, m.fadeIn], [0, 1], clamp) : 1;
    const end = (m.to || durationInFrames) - m.from_;
    const fo = m.fadeOut > 0 ? interpolate(fr, [end - m.fadeOut, end], [1, 0], clamp) : 1;
    return m.volume * duck * fi * fo;
  };
  const endFade = p.fadeOutEnd > 0 ? interpolate(f, [durationInFrames - p.fadeOutEnd, durationInFrames], [0, 1], clamp) : 0;
  return (
    <AbsoluteFill style={{background: p.overlayOnly ? 'transparent' : '#000'}}>
      {p.items.map((it, i) => {
        if (p.overlayOnly && it.kind !== 'card') return null;
        const next = p.items[i + 1];
        const extra = next && OVER.has(next.tr.type) ? 0 : 0;
        return <Sequence key={i} from={it.from_} durationInFrames={it.dur + extra} name={`#${it.n} ${it.kind === 'card' ? it.card?.kind : it.src}`}>
          <Shot it={it} p={p} last={i === p.items.length - 1} next={next} />
        </Sequence>;
      })}
      {p.items.map((it, i) => {
        const d = it.tr.dur; if (!d) return null;
        if (MOVE.has(it.tr.type)) return <Sequence key={'t' + i} from={it.from_} durationInFrames={d}><Pop d={d} strong={it.tr.type === 'whip' ? 0.25 : 0.45} /></Sequence>;
        if (it.tr.type === 'leak') return <Sequence key={'t' + i} from={it.from_} durationInFrames={d}><Leak d={d} /></Sequence>;
        if (it.tr.type === 'burn') return <Sequence key={'t' + i} from={it.from_} durationInFrames={d}><Burn d={d} /></Sequence>;
        if (it.tr.type === 'glitch') return <Sequence key={'t' + i} from={Math.max(0, it.from_ - Math.floor(d / 2))} durationInFrames={d}><Glitch d={d} /></Sequence>;
        if (it.tr.type === 'flash' || it.tr.type === 'dip')
          return <Sequence key={'t' + i} from={Math.max(0, it.from_ - Math.floor(d / 2))} durationInFrames={d}><Flash d={d} color={it.tr.type === 'flash' ? '#fff' : '#000'} /></Sequence>;
        return null;
      })}
      <Watermark p={p} />
      {p.frame === 'brand-bars' && <BrandBars p={p} />}
      {p.graphics.map((g, i) => <Sequence key={'g' + i} from={g.from_} durationInFrames={g.dur} name={g.type}><Graphic g={g} brand={p.brand} /></Sequence>)}
      {!p.overlayOnly && endFade > 0 && <AbsoluteFill style={{background: '#000', opacity: endFade}} />}
      {!p.overlayOnly && musics.map((m, i) => <Sequence key={'m' + i} from={m.from_} durationInFrames={m.to ? Math.max(1, m.to - m.from_) : undefined} name={`النشيد ${i + 1}`}>
        <Audio src={src(m.src)} startFrom={m.offset} loop={m.loop} volume={musicVol(i)} /></Sequence>)}
      {!p.overlayOnly && A.vo && <Sequence from={A.vo.from_} name="التعليق"><Audio src={src(A.vo.src)} volume={A.vo.volume} /></Sequence>}
      {!p.overlayOnly && (A.sfx || []).map((s, i) => <Sequence key={'s' + i} from={s.from_}><Audio src={src(s.src)} volume={s.volume} /></Sequence>)}
    </AbsoluteFill>
  );
};
