import {continueRender, delayRender, interpolate, Easing, staticFile} from 'remotion';

export type Tr = {type: 'cut' | 'dissolve' | 'flash' | 'dip' | 'leak' | 'burn' | 'glitch'; dur: number};
export type Item = {
  n: number; kind: 'clip' | 'card'; from_: number; dur: number; tr: Tr;
  zoom: 'in' | 'out' | 'none'; focus: number; effect: 'none' | 'bw' | 'bw-to-color' | 'photo'; vol: number;
  src?: string; card?: {kind: string; style: string; logo: string; text: string; logos?: string[]; photos?: string[]; bg?: string; foci?: number[][]; weights?: number[]};
};
export type Logo = {src: string; name: string; intro: string};
export type Brand = {
  palette: Record<string, string>;
  fonts: {ar?: string; arDisplay?: string; latin?: string; script?: string; local?: boolean};
  social: {instagram?: string; snapchat?: string};
  logos: Record<string, Logo>;
  fontFiles?: Record<string, {src: string; weight: string}[]>;   // خطوط من ملفات (المضمّنة + ملفات المستخدم)
};
export type Gfx = {type: string; from_: number; dur: number; [k: string]: any};
export type Props = {
  fps: number; w: number; h: number; durationInFrames: number; type: string; name: string;
  brand: Brand; items: Item[]; graphics: Gfx[];
  watermark: {style: string; logos?: string[]; color?: string; opacity?: number; size?: number; top?: number; from_: number; to: number};
  frame: string | null;
  audio: {
    music?: {src: string; from_: number; to: number; offset: number; volume: number; duck: number; fadeIn: number; fadeOut: number; loop: boolean}[];
    moments?: number[][];   // [من, إلى, مستوى النشيد] لحظات الصوت الطبيعي (ضحك/حوار)
    vo?: {src: string; from_: number; volume: number};
    speech?: number[][];
    sfx?: {src: string; from_: number; volume: number}[];
  };
  fadeOutEnd: number; overlayOnly: boolean;
};

export const C = (b: Brand, k: string, d: string) => (b.palette && b.palette[k]) || d;
export const ease = Easing.bezier(0.22, 1, 0.36, 1);
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
/** دخول/خروج: 0→1 خلال inF، و1→0 بآخر outF */
export const inOut = (f: number, dur: number, inF: number, outF: number) =>
  Math.min(interpolate(f, [0, Math.max(1, inF)], [0, 1], {...clamp, easing: ease}),
           interpolate(f, [dur - Math.max(1, outF), dur], [1, 0], clamp));
export const src = (p: string) => staticFile(p);
export const WHITE = 'brightness(0) invert(1)';

// تحميل الخطوط مرة وحدة (Google Fonts أو خطوط مثبّتة)
let fontsHandle: number | null = null;
export const loadFonts = (b: Brand) => {
  if (typeof document === 'undefined' || fontsHandle !== null) return;
  const own = b.fontFiles || {};
  const fams = [b.fonts.ar || 'Tajawal', b.fonts.arDisplay || 'El Messiri', b.fonts.latin || 'Cinzel', b.fonts.script || 'Aref Ruqaa'].filter((f) => !own[f]);
  fontsHandle = delayRender('fonts', {timeoutInMilliseconds: 60000});
  let released = false;
  const faces = Object.entries(own).flatMap(([fam, list]) => list.map((x) => ({fam, ...x})));
  let pending = faces.length + 1;   // ملفات الخطوط + Google
  const done0 = () => { if (!released && fontsHandle !== null) { released = true; continueRender(fontsHandle); } };
  const done = () => { pending -= 1; if (pending <= 0) done0(); };
  for (const x of faces) {
    new FontFace(x.fam, `url(${staticFile(x.src)})`, {weight: x.weight}).load().then((ff) => { document.fonts.add(ff); })
      .catch(() => console.error('FONT_FILE_FAILED ' + x.fam)).then(done);
  }
  if (fams.length === 0) { done(); return; }
  if (!b.fonts.local) {
    // كل خط بأوزانه المتوفرة فعلاً (وزن غير موجود يخرّب طلب Google كامل)
    const W: Record<string, string> = {'Tajawal': '400;500;700;800', 'El Messiri': '400;500;600;700', 'Cinzel': '400;600;700', 'Aref Ruqaa': '400;700',
      'Cairo': '400;600;700;800', 'Reem Kufi': '400;600;700', 'Amiri': '400;700', 'Lalezar': '400', 'Marhey': '400;600;700'};
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?' + fams.map((f) =>
      'family=' + encodeURIComponent(f).replace(/%20/g, '+') + ':wght@' + (W[f] || '400;700')).join('&') + '&display=block';
    document.head.appendChild(link);
    link.onerror = () => { console.error('FONT_LOAD_FAILED (offline?)'); done(); };
    link.onload = () => {
      Promise.all(fams.flatMap((f) => [400, 700].map((w) => document.fonts.load(`${w} 40px "${f}"`, 'سلام ABC 123'))))
        .catch(() => null).then(() => document.fonts.ready).then(done);
    };
  } else {
    Promise.all(fams.map((f) => document.fonts.load(`700 40px "${f}"`, 'سلام'))).catch(() => null).then(done);
  }
  setTimeout(() => { if (!released) { console.error('FONT_TIMEOUT'); done0(); } }, 25000);
};
