// The studio pictures of the core that the home page uses, and one way to place any of them.
import type { CSSProperties } from 'react';
import a1600 from '../assets/img/core/apart-1600.avif';
import a800 from '../assets/img/core/apart-800.avif';
import aw from '../assets/img/core/apart-1600.webp';
import c480 from '../assets/img/core/closed-480.avif';
import c800 from '../assets/img/core/closed-800.avif';
import c1200 from '../assets/img/core/closed-1200.avif';
import c1800 from '../assets/img/core/closed-1800.avif';
import cw from '../assets/img/core/closed-1200.webp';
import h480 from '../assets/img/core/closed-heat-480.avif';
import h800 from '../assets/img/core/closed-heat-800.avif';
import h1200 from '../assets/img/core/closed-heat-1200.avif';
import h1800 from '../assets/img/core/closed-heat-1800.avif';
import hw from '../assets/img/core/closed-heat-1200.webp';
import l800 from '../assets/img/core/line-800.avif';
import l1200 from '../assets/img/core/line-1200.avif';
import l1800 from '../assets/img/core/line-1800.avif';
import lw from '../assets/img/core/line-1200.webp';
import g800 from '../assets/img/core/line-heat-800.avif';
import g1200 from '../assets/img/core/line-heat-1200.avif';
import g1800 from '../assets/img/core/line-heat-1800.avif';
import gw from '../assets/img/core/line-heat-1200.webp';
import meta from '../core/layers.json';

export interface Picture { avif: string; src: string; webp?: string; width: number; height: number }
const size = ({ w, h }: { w: number; h: number }) => ({ width: w, height: h });
export const CLOSED: Picture = { avif: `${c480} 480w, ${c800} 800w, ${c1200} 1200w, ${c1800} 1800w`, src: cw, ...size(meta.stills.closed) };
export const HOT: Picture = { avif: `${h480} 480w, ${h800} 800w, ${h1200} 1200w, ${h1800} 1800w`, src: hw, ...size(meta.stills.closed) };
export const APART: Picture = { avif: `${a800} 800w, ${a1600} 1600w`, src: aw, ...size(meta.stills.apart) };
export const LINE: Picture = { avif: `${l800} 800w, ${l1200} 1200w, ${l1800} 1800w`, src: lw, ...size(meta.stills.line) };
export const LINE_HOT: Picture = { avif: `${g800} 800w, ${g1200} 1200w, ${g1800} 1800w`, src: gw, ...size(meta.stills.line) };

export const Pic = ({ of: p, sizes, alt, className, style, loading, fetchPriority }: { of: Picture; sizes: string; alt: string; className?: string; style?: CSSProperties; loading?: 'lazy'; fetchPriority?: 'high' }) => (
  <picture className={className} style={style}><source type="image/avif" srcSet={p.avif} sizes={sizes} /><img src={p.src} srcSet={p.webp} sizes={p.webp && sizes} width={p.width} height={p.height} alt={alt} loading={loading} fetchPriority={fetchPriority} /></picture>
);
