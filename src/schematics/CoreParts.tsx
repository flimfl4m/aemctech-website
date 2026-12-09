// The thermal core as a drawing: six parts on one canvas (src/core/), opened and closed at any k, each of which can be lit. Until the canvas is needed, and where there is no JavaScript, a finished picture stands in its place.
import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import apart800 from '../assets/img/core/apart-800.avif';
import apart1600 from '../assets/img/core/apart-1600.avif';
import apart800w from '../assets/img/core/apart-800.webp';
import apart1600w from '../assets/img/core/apart-1600.webp';
import closed800 from '../assets/img/core/closed-800.avif';
import closed1200 from '../assets/img/core/closed-1200.avif';
import closed800w from '../assets/img/core/closed-800.webp';
import closed1200w from '../assets/img/core/closed-1200.webp';
import meta from '../core/layers.json';
import { anchor, apart, ghostly, lens, PARTS, project, sheetCamera, smoother, type Travel } from '../core/space';
import type { CoreView } from '../core/view';
import { motionOk } from '../motion/core';
import { gsap } from '../motion/gsap';

const W = 1000, H = 600;
const STILL = { apart: { ...meta.stills.apart, set: `${apart800} 800w, ${apart1600} 1600w`, webp: `${apart800w} 800w, ${apart1600w} 1600w`, src: apart800w }, closed: { ...meta.stills.closed, set: `${closed800} 800w, ${closed1200} 1200w`, webp: `${closed800w} 800w, ${closed1200w} 1200w`, src: closed800w } };
/** Where a finished picture stands on the 5:3 sheet, so that the canvas draws the same thing in the same place. */
function seat(name: keyof typeof STILL) { const s = STILL[name], [k, x, y] = lens(sheetCamera(name === 'apart' ? 1 : 0), W, H), q = k / s.ppm, pc = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`; return { left: pc(x - s.cx * q, W), top: pc(y - s.cy * q, H), width: pc(s.w * q, W) }; }
/** The lens stands clear of the frame in the open picture, so a core sold without a lens can fade it with a mask. */
const FADE = (() => { const m = STILL.apart.gap * 100, g = `linear-gradient(90deg, rgb(0 0 0 / ${ghostly(1)}) ${m.toFixed(2)}%, #000 ${(m + 0.1).toFixed(2)}%)`; return { maskImage: g, WebkitMaskImage: g }; })();

export type Point = [number, number];
/** The points the callouts touch, on a sheet of 1000 x 600, in the order of PARTS. */
export const corePoints = (k: number): Point[] => { const z = apart(k), c = sheetCamera(k); return PARTS.map((n) => anchor(n, z[n], c, W, H)); };
/** Balloons above the odd parts and below the even ones. */
const balloon = ([x, y]: Point, i: number): Point => (i % 2 ? [x + 16, Math.min(H - 24, y + 74)] : [x - 16, Math.max(24, y - 74)]);

export interface CoreHandle {
  /** 0 closed, 1 all apart. Draws at once, without a render. */ set(k: number): void;
  /** Lights one part (0 to 5, the order of PARTS) and dims the rest; null lights all. */ light(part: number | null): void;
  /** The callout points as fractions of the sheet's width and height. */ anchors(): Point[];
  /** Fetches the layers. Resolves when the canvas has taken over; never rejects. */ ready(): Promise<void>;
}
interface Props {
  k: number; /** sold without a lens: the lens is a shadow of itself */ ghost?: boolean;
  /** The lit part, 1 to 6, or 0. */ on?: number; setOn?: (n: number) => void;
  /** Numbered callouts: true for 1 to 6, or a text per part (null for none). */ balloons?: boolean | (string | number | null)[];
  /** Fetch the layers now; otherwise they come with the first change of k or of the light. */ warm?: boolean;
  /** The picture is on the first screen. */ eager?: boolean; sizes?: string; handle?: Ref<CoreHandle>; children?: ReactNode;
}

export function CoreParts({ k, ghost = false, on = 0, setOn, balloons = false, warm = false, eager = false, sizes = '(min-width: 64rem) 52vw, 92vw', handle, children }: Props) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), calls = useRef<(SVGGElement | null)[]>([]);
  const [k0] = useState(k), first = k0 < 0.5 ? 'closed' : 'apart', still = STILL[first];
  const [stage] = useState(() => {
    const s = { k: k0, lit: -1, light: Object.fromEntries(PARTS.map((n) => [n, 0])) as Travel, z: {} as Travel, show: {} as Travel, cam: sheetCamera(k0), view: null as CoreView | null, live: false, /** what is shown, less k: the way still to go after a late takeover */ lag: { v: 0 }, wait: null as Promise<void> | null };
    /** The k on screen: the picture's own until the canvas is there. */
    const shown = () => (s.live ? Math.min(1, Math.max(0, s.k + s.lag.v)) : k0);
    const paint = () => {
      const c = canvas.current; if (!c) return;
      const k = shown(), pts = corePoints(k), show = smoother((k - 0.72) / 0.28);
      calls.current.forEach((g, i) => { if (!g) return; const p = pts[i], b = balloon(p, i), [line, dot, bal] = g.children; g.style.setProperty('--show', `${show}`); line.setAttribute('d', `M${p[0]} ${p[1]}L${b[0]} ${b[1]}`); dot.setAttribute('transform', `translate(${p[0]} ${p[1]})`); bal.setAttribute('transform', `translate(${b[0]} ${b[1]})`); });
      if (!s.live || !c.clientWidth) return;
      // Closed, a part inside cannot be lit: the light comes up as the device opens.
      const up = smoother((k - 0.04) / 0.3); for (const n of PARTS) s.show[n] = s.light[n] * up;
      s.view!.draw({ z: apart(k, s.z), camera: sheetCamera(k, s.cam) }, { w: c.clientWidth, h: c.clientHeight, dpr: Math.min(2, devicePixelRatio), light: s.show, ghost: ghost ? ghostly(k) : 1 });
    };
    /** The canvas takes over unseen, in the picture's own pose. If k has moved on meanwhile, it glides there. */
    const load = () => s.wait ??= Promise.all([import('../core/view'), import('../core/urls')]).then(async ([{ createCoreView }, { base }]) => {
      const c = canvas.current; if (!c) return;
      const shut = new Image(); shut.onerror = () => { shut.onerror = null; shut.src = closed1200w; }; if (!ghost) shut.src = closed1200;
      const v = createCoreView(c, { base, still: ghost ? null : shut, change: paint });
      try { await v.ready; } catch { v.dispose(); return; }
      if (!canvas.current) return v.dispose();
      s.view = v; s.live = true; s.lag.v = motionOk() ? k0 - s.k : 0; paint(); root.current!.dataset.live = '';
      if (s.lag.v) gsap.to(s.lag, { v: 0, duration: 0.25 + 0.6 * Math.abs(s.lag.v), ease: 'power2.inOut', onUpdate: paint });
    }, () => { /* offline: the picture stays */ });
    const set = (v: number) => { if (v === s.k) return; s.k = v; load(); paint(); };
    const light = (i: number) => {
      if (i === s.lit) return; s.lit = i; load();
      const to = Object.fromEntries(PARTS.map((n, j) => [n, i < 0 ? 0 : i === j ? 1 : -1]));
      gsap.killTweensOf(s.light);
      if (motionOk() && s.live) gsap.to(s.light, { ...to, duration: 0.28, ease: 'power1.inOut', onUpdate: paint }); else { Object.assign(s.light, to); paint(); }
    };
    return { s, paint, load, set, light, shown };
  });
  useImperativeHandle(handle, () => ({ set: stage.set, light: (p) => stage.light(p ?? -1), anchors: () => corePoints(stage.shown()).map(([x, y]) => [x / W, y / H]), ready: stage.load }), [stage]);
  useLayoutEffect(() => { stage.set(k); }, [stage, k]);
  useLayoutEffect(() => { stage.light(on - 1); }, [stage, on]);
  useEffect(() => { if (warm) stage.load(); }, [stage, warm]);
  useEffect(() => {
    const ro = new ResizeObserver(stage.paint), { s } = stage; ro.observe(root.current!);
    return () => { ro.disconnect(); gsap.killTweensOf([s.light, s.lag]); s.view?.dispose(); s.view = null; s.live = false; s.wait = null; };
  }, [stage]);

  /** The part under the pointer: the nearest one whose outline is close. */
  const at = (e: { clientX: number; clientY: number }) => {
    const k = stage.shown(); if (k < 0.5) return 0;
    const r = root.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H, z = apart(k), [q, ox, oy] = lens(sheetCamera(k), W, H); let best = 1, hit = 0;
    for (const l of meta.layers) { const i = PARTS.indexOf(l.part as keyof Travel), [px, py] = project(0, 0, l.mid + z[PARTS[i]]), d = Math.hypot((x - ox - px * q) / ((l.w / l.ppm / 2) * q), (y - oy + py * q) / ((l.h / l.ppm / 2) * q)); if (d < best) { best = d; hit = i + 1; } }
    return hit;
  };
  const names = balloons === true ? PARTS.map((_, i) => i + 1) : balloons || [], pts = corePoints(k0), shown = smoother((k0 - 0.72) / 0.28);
  return (
    <div className="core-parts" ref={root} onPointerMove={setOn && ((e) => { if (e.pointerType === 'mouse') setOn(at(e)); })} onPointerLeave={setOn && ((e) => { if (e.pointerType === 'mouse') setOn(0); })}>
      <picture style={{ ...seat(first), ...(ghost && first === 'apart' ? FADE : null) }}><source type="image/avif" srcSet={still.set} sizes={sizes} /><source type="image/webp" srcSet={still.webp} sizes={sizes} /><img src={still.src} width={still.w} height={still.h} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" /></picture>
      <canvas ref={canvas} aria-hidden="true" />
      {names.length > 0 && <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">{names.map((t, i) => { if (t === null) return null; const p = pts[i], b = balloon(p, i); return <g key={i} ref={(g) => { calls.current[i] = g; }} className={`call${on === i + 1 ? ' is-on now' : ''}`} style={{ '--show': shown } as CSSProperties}><path className="lead" d={`M${p[0]} ${p[1]}L${b[0]} ${b[1]}`} /><circle className="dot" r="4" transform={`translate(${p[0]} ${p[1]})`} /><g transform={`translate(${b[0]} ${b[1]})`}><g className="bal"><circle r="20" /><text y="7" textAnchor="middle">{t}</text></g></g></g>; })}</svg>}
      {children}
    </div>
  );
}
