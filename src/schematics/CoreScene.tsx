// The thermal core on a large stage: the parts stand apart, and for every point that is read the camera moves to a part, lights it, or puts the device together.
// Until the canvas is needed, and where there is no JavaScript, the finished picture of all six parts stands in its place; the canvas takes over in exactly that pose.
import { useEffect, useRef, useState } from 'react';
import apart1600 from '../assets/img/core/apart-1600.avif';
import apart1600w from '../assets/img/core/apart-1600.webp';
import apart800 from '../assets/img/core/apart-800.avif';
import apart800w from '../assets/img/core/apart-800.webp';
import closed1200 from '../assets/img/core/closed-1200.avif';
import closed1200w from '../assets/img/core/closed-1200.webp';
import { heroCamera } from '../core/film';
import meta from '../core/layers.json';
import { MID, OPEN, PARTS, project, type Camera, type PartName, type Travel } from '../core/space';
import type { CoreView, Rect } from '../core/view';
import { motionOk } from '../motion/core';
import { gsap } from '../motion/gsap';

/** One composed picture: which parts are out (a number: all of them by that much), which point of the axis is in the middle, how many millimeters the stage shows (high, and at least that wide), the lit part, the viewfinder. */
export interface Shot { out: number | Partial<Travel>; at?: number; mm?: number; wide?: number; /** where that point stands, -1 to 1 */ x?: number; y?: number; lit?: PartName; finder?: boolean }
const STILL = meta.stills.apart;
/** Every number of a shot, so that one move can go from any to any. */
type Pose = Record<`z-${PartName}` | `l-${PartName}`, number> & { /** its logarithm: a move in feels as even as a move out */ mm: number; at: number; sx: number; sy: number; finder: number };

export function CoreScene({ shots, now, className = '', eager = false }: { /** shots[0] is the rest before the first point; give it as `null` to keep the picture's own pose */ shots: (Shot | null)[]; now: number; className?: string; eager?: boolean }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), finder = useRef<HTMLDivElement>(null);
  const [stage] = useState(() => {
    const s = { view: null as CoreView | null, wait: null as Promise<void> | null, pose: null as Pose | null, now: 0, /** the stills differ by shot list, so it is read at every change */ shots: [] as (Shot | null)[] };
    const z = {} as Travel, light = {} as Travel, cam: Camera = { mm: 1, at: 0, sx: 0, sy: 0 };
    /** The camera in which the picture in the page was taken, where it stands now. */
    const rest = (): Camera => { const c = root.current!.getBoundingClientRect(), b = root.current!.querySelector('img')!.getBoundingClientRect(); return heroCamera({ x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }, c.width, c.height, STILL, devicePixelRatio); };
    const poseOf = (n: number): Pose => {
      const q = s.shots[n] ?? null, c = root.current!, r = q ? null : rest(), p = {} as Pose, out = (part: PartName) => (!q ? OPEN[part] : typeof q.out === 'number' ? OPEN[part] * q.out : q.out[part] ?? 0);
      // On a wide, low stage the neighbors of a lit part move further away, until they are outside again.
      const mm = r ? r.mm : Math.max(q!.mm ?? 38, ((q!.wide ?? 30) * c.clientHeight) / c.clientWidth), far = q?.lit ? Math.max(1, (mm * c.clientWidth) / c.clientHeight / ((q.wide ?? 30) * 1.1)) : 1, home = q?.lit ? out(q.lit) : 0;
      for (const part of PARTS) { p[`z-${part}`] = home + (out(part) - home) * far; p[`l-${part}`] = q?.lit ? (q.lit === part ? 1 : -1) : 0; }
      return Object.assign(p, { mm: Math.log(mm), at: r ? MID : q!.at ?? MID, sx: r ? r.sx : q!.x ?? 0, sy: r ? r.sy : q!.y ?? 0, finder: q?.finder ? 1 : 0 });
    };
    const paint = () => {
      const c = canvas.current, p = s.pose; if (!c || !s.view || !p || !c.clientWidth) return;
      const w = c.clientWidth, h = c.clientHeight, mm = Math.exp(p.mm); let heat: Rect | null = null;
      for (const n of PARTS) { z[n] = p[`z-${n}`]; light[n] = p[`l-${n}`]; }
      cam.mm = mm; cam.at = p.at; cam.sx = p.sx; cam.sy = p.sy;
      // The viewfinder rests over the rear half of the closed device, 4:3 like the detector. It opens where it rests, out of a slightly smaller frame, in the second half of the move (so the device is nearly together), and never travels over the words beside the stage.
      const f = finder.current!, a = Math.min(1, Math.max(0, p.finder * 2 - 1)); f.hidden = a <= 0.001;
      if (!f.hidden) { const k = h / mm, o = project(0, 0, p.at), ox = ((p.sx + 1) / 2) * w - o[0] * k, oy = ((1 - p.sy) / 2) * h + o[1] * k, fw = 21 * k * (0.9 + 0.1 * a), cx = ox - 1.6 * k + 10.5 * k, cy = oy - 9.2 * k + 7.875 * k; heat = { x: cx - fw / 2, y: cy - (fw * 0.75) / 2, w: fw, h: fw * 0.75 }; f.style.transform = `translate(${heat.x}px, ${heat.y}px)`; f.style.width = `${heat.w}px`; f.style.height = `${heat.h}px`; f.style.opacity = `${a}`; }
      s.view.draw({ z, camera: cam }, { w, h, dpr: Math.min(2, devicePixelRatio), light, heat, warm: a });
    };
    const go = () => { if (!s.view || !s.pose) return; const to = poseOf(s.now), moving = gsap.isTweening(s.pose); gsap.killTweensOf(s.pose); /* A new point in the middle of a move: go on from here without stopping first. */ if (motionOk()) gsap.to(s.pose, { ...to, duration: moving ? 0.9 : 1, ease: moving ? 'power2.out' : 'power2.inOut', onUpdate: paint }); else { Object.assign(s.pose, to); paint(); } };
    const load = () => s.wait ??= Promise.all([import('../core/view'), import('../core/urls')]).then(async ([{ createCoreView }, { base }]) => {
      if (!canvas.current) return;
      const shut = new Image(); shut.onerror = () => { shut.onerror = null; shut.src = closed1200w; }; shut.src = closed1200;
      const v = createCoreView(canvas.current, { base, still: shut, change: paint });
      try { await v.ready; } catch { v.dispose(); return; }
      if (!canvas.current) return v.dispose();
      s.view = v; s.pose = { ...poseOf(-1) }; paint(); root.current!.dataset.live = ''; v.warm(s.shots.some((x) => x?.finder), false); go();
    }, () => { /* offline: the picture stays */ });
    /** The stage has a new size: the same shot, at once. */
    const fit = () => { if (!s.view || !s.pose) return; gsap.killTweensOf(s.pose); Object.assign(s.pose, poseOf(s.now)); paint(); };
    return { s, load, go, fit };
  });
  useEffect(() => { stage.s.shots = shots; stage.s.now = now; if (now || stage.s.view) { stage.load(); stage.go(); } }, [stage, shots, now]);
  useEffect(() => {
    const { s } = stage, el = root.current!; let size = '';
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); stage.load(); } }, { rootMargin: '60% 0px' });
    const ro = new ResizeObserver(() => { const n = `${el.clientWidth} ${el.clientHeight}`; if (size && n !== size) stage.fit(); size = n; });
    if (motionOk()) io.observe(el); ro.observe(el);
    return () => { io.disconnect(); ro.disconnect(); if (s.pose) gsap.killTweensOf(s.pose); s.view?.dispose(); s.view = s.pose = s.wait = null; };
  }, [stage]);
  return (
    <div ref={root} className={`scene ${className}`} aria-hidden="true">
      <picture><source type="image/avif" srcSet={`${apart800} 800w, ${apart1600} 1600w`} sizes="(min-width: 64rem) 56vw, 94vw" /><source type="image/webp" srcSet={`${apart800w} 800w, ${apart1600w} 1600w`} sizes="(min-width: 64rem) 56vw, 94vw" /><img src={apart800w} width={STILL.w} height={STILL.h} alt="" loading={eager ? 'eager' : 'lazy'} decoding="async" /></picture>
      <canvas ref={canvas} /><div ref={finder} className="scene__heat" hidden><span>Illustrative palette</span></div>
    </div>
  );
}
