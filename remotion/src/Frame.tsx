import React from 'react';
import {AbsoluteFill, Img, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {Brand, C, clamp, Props, src, WHITE} from './lib';

const Logo: React.FC<{b: Brand; k: string; h: number; white: boolean}> = ({b, k, h, white}) => {
  const L = b.logos[k];
  if (!L) return <span style={{fontFamily: b.fonts.ar, fontWeight: 700, fontSize: h * 0.35, color: '#fff'}}>{k}</span>;
  return <Img src={src(L.src)} style={{height: h, width: 'auto', filter: white ? WHITE : undefined}} />;
};

// العلامة المائية: bottom-center (برومو) · top-corners (حفلات ورحلات) · bottom-left-row (التقرير الختامي)
export const Watermark: React.FC<{p: Props}> = ({p}) => {
  const f = useCurrentFrame(); const {fps, width, height} = useVideoConfig(); const u = Math.min(width, height);
  const wm = p.watermark; if (!wm || !wm.style || wm.style === 'none') return null;
  if (f < wm.from_ || f >= wm.to) return null;
  const op = (wm.opacity ?? (wm.style === 'bottom-left-row' ? 0.8 : 0.72)) *
    Math.min(interpolate(f, [wm.from_, wm.from_ + 0.5 * fps], [0, 1], clamp), interpolate(f, [wm.to - 0.3 * fps, wm.to], [1, 0], clamp));
  const white = (wm.color || 'white') === 'white';
  const ks = wm.logos || [];
  if (wm.style === 'top-corners') {
    const h = u * 0.075, m = u * 0.035;
    return <AbsoluteFill style={{opacity: op}}>
      {ks[0] && <div style={{position: 'absolute', left: m, top: m}}><Logo b={p.brand} k={ks[0]} h={h} white={white} /></div>}
      {ks[1] && <div style={{position: 'absolute', right: m, top: m}}><Logo b={p.brand} k={ks[1]} h={h} white={white} /></div>}
    </AbsoluteFill>;
  }
  if (wm.style === 'top-center-pill') {
    // كبسولة بيضاء فوق بالنص فيها الشعارات بألوانها (برومو الكشتات والحصاد 1448)
    const h = u * (wm.size ?? 0.05);
    return <AbsoluteFill style={{opacity: op / (wm.opacity ?? 0.72) * (wm.opacity ?? 0.95)}}>
      <div style={{position: 'absolute', top: u * (wm.top ?? 0.025), left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: u * 0.012,
        background: 'rgba(255,255,255,.94)', borderRadius: 999, padding: `${u * 0.008}px ${u * 0.028}px`, boxShadow: '0 2px 10px rgba(0,0,0,.18)', direction: 'rtl'}}>
        {ks.map((k, i) => <React.Fragment key={k}>
          {i > 0 && <div style={{width: Math.max(1, u * 0.0015), height: h * 0.7, background: 'rgba(0,0,0,.18)'}} />}
          <Logo b={p.brand} k={k} h={h} white={false} />
        </React.Fragment>)}
      </div>
    </AbsoluteFill>;
  }
  if (wm.style === 'top-right') {
    const h = u * 0.055, m = u * 0.03;
    return <AbsoluteFill style={{opacity: op}}><div style={{position: 'absolute', right: m, top: m, display: 'flex', gap: u * 0.015, alignItems: 'center'}}>
      {ks.map((k) => <Logo key={k} b={p.brand} k={k} h={h} white={white} />)}</div></AbsoluteFill>;
  }
  if (wm.style === 'bottom-left-row') {
    const h = u * 0.075, m = u * 0.035;
    return <AbsoluteFill style={{opacity: op}}><div style={{position: 'absolute', left: m, bottom: m, display: 'flex', gap: u * 0.03, alignItems: 'center', direction: 'rtl'}}>
      {ks.map((k) => <Logo key={k} b={p.brand} k={k} h={h} white={white} />)}</div></AbsoluteFill>;
  }
  // bottom-center: شعار | فاصل | شعار
  const h = u * 0.06;
  return <AbsoluteFill style={{opacity: op}}>
    <div style={{position: 'absolute', left: 0, right: 0, bottom: u * 0.035, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: u * 0.02, direction: 'rtl'}}>
      {ks.map((k, i) => <React.Fragment key={k}>
        {i > 0 && <div style={{width: Math.max(1, u * 0.002), height: h * 0.8, background: white ? '#fff' : 'rgba(0,0,0,.4)'}} />}
        <Logo b={p.brand} k={k} h={h} white={white} />
      </React.Fragment>)}
    </div>
  </AbsoluteFill>;
};

// إطار التقرير العمودي: بتلات ألوان فوق وتحت + شارات الشعارات + حسابات التواصل
const Petal: React.FC<{c: string; s: number}> = ({c, s}) =>
  <div style={{width: s * 1.15, height: s, background: c, borderRadius: `${s * 0.55}px ${s * 0.12}px ${s * 0.55}px ${s * 0.12}px`, flex: 'none'}} />;
const Ig: React.FC<{s: number}> = ({s}) => <svg viewBox="0 0 24 24" width={s} height={s}><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="#fff" strokeWidth="2.2" /><circle cx="12" cy="12" r="4" fill="none" stroke="#fff" strokeWidth="2.2" /><circle cx="17.3" cy="6.7" r="1.3" fill="#fff" /></svg>;
const Snap: React.FC<{s: number}> = ({s}) => <svg viewBox="0 0 24 24" width={s} height={s}><path d="M12 3c3 0 5 2.2 5 5.2v2.3l1.8.6c.6.2.5 1-.1 1.2l-1.9.7c.6 1.6 1.8 2.8 3.4 3.3.5.2.4.9-.1 1-1 .3-1.9.4-2.3.9-.3.4-.2 1-.8 1.1-.8.1-1.6-.3-2.6.1-.9.4-1.5 1.3-2.4 1.3s-1.5-.9-2.4-1.3c-1-.4-1.8 0-2.6-.1-.6-.1-.5-.7-.8-1.1-.4-.5-1.3-.6-2.3-.9-.5-.1-.6-.8-.1-1 1.6-.5 2.8-1.7 3.4-3.3l-1.9-.7c-.6-.2-.7-1-.1-1.2L7 10.5V8.2C7 5.2 9 3 12 3z" fill="#fff" /></svg>;

export const BrandBars: React.FC<{p: Props}> = ({p}) => {
  const {width, height} = useVideoConfig(); const b = p.brand;
  const s = width * 0.072, pad = width * 0.012;
  const cols = [C(b, 'amber', '#F5A04A'), C(b, 'teal', '#36B6B0'), C(b, 'deep', '#0F5C6E'), C(b, 'coral', '#EE7B4B'), C(b, 'amber', '#F5A04A'), C(b, 'teal', '#36B6B0')];
  const row = (n: number) => Array.from({length: n}, (_, i) => <Petal key={i} c={cols[i % cols.length]} s={s} />);
  const badge = (k: string) => <div style={{width: s * 1.7, height: s * 1.7, borderRadius: s * 0.4, background: C(b, 'deep', '#0F5C6E'), display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none'}}>
    <Logo b={b} k={k} h={s * 1.3} white /></div>;
  const n = Math.floor((width - s * 3.8 - pad * 6) / (s * 1.15 + pad));
  return <AbsoluteFill>
    <div style={{position: 'absolute', top: pad, left: pad, right: pad, display: 'flex', alignItems: 'flex-start', gap: pad, direction: 'ltr'}}>
      <div style={{display: 'flex', gap: pad, marginTop: s * 0.35, overflow: 'hidden', flex: 1}}>{row(n)}</div>
      {badge('multaqa')}{badge('sponsor')}
    </div>
    <div style={{position: 'absolute', bottom: pad * 1.5, left: pad, right: pad, display: 'flex', alignItems: 'center', gap: pad, direction: 'ltr'}}>
      <div style={{background: C(b, 'coral', '#EE7B4B'), borderRadius: s, padding: `${s * 0.12}px ${s * 0.3}px`, display: 'flex', alignItems: 'center', gap: s * 0.15,
        color: '#fff', fontFamily: 'Arial, sans-serif', fontWeight: 700, fontSize: s * 0.36, flex: 'none'}}>
        {b.social.instagram && <><Ig s={s * 0.45} /><span>@{b.social.instagram}</span></>}
        {b.social.snapchat && <><Snap s={s * 0.45} /><span>{b.social.snapchat}</span></>}
      </div>
      <div style={{display: 'flex', gap: pad, overflow: 'hidden', flex: 1}}>{row(10)}</div>
    </div>
  </AbsoluteFill>;
};
