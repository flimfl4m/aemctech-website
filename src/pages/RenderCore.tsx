// Development only: /render-core/ plays src/core/film.ts with a slider, to judge the shots by eye. ?p=0.4 opens at a moment, ?play=14 plays it in 14 seconds, ?zones=1 shows where the page puts its words.
import { useEffect, useRef, useState } from 'react';
import closed from '../assets/img/core/closed-1800.avif';
import { state, TALL_MASK } from '../core/film';
import { base } from '../core/urls';
import { createCoreView, type CoreView } from '../core/view';

export const head = () => ({ title: 'Render core', description: '', path: '/render-core/', noindex: true });
const q = () => new URLSearchParams(location.search);
export default function RenderCore() {
  const canvas = useRef<HTMLCanvasElement>(null), img = useRef<HTMLImageElement>(null), view = useRef<CoreView>(null);
  const [p, setP] = useState(0), [size, setSize] = useState({ w: 0, h: 0 }), [tick, redraw] = useState(0);
  useEffect(() => {
    Object.assign(document.documentElement.style, { overflow: 'hidden', scrollbarGutter: 'auto' });
    const fit = () => setSize({ w: document.documentElement.clientWidth, h: innerWidth < 1024 ? Math.round(innerHeight * 0.58) : innerHeight });
    const v = (view.current = createCoreView(canvas.current!, { base, still: img.current, change: () => redraw((n) => n + 1) }));
    fit(); addEventListener('resize', fit); setP(+(q().get('p') ?? 0)); v.warm(true, true);
    v.ready.then(() => { redraw((n) => n + 1); document.documentElement.dataset.core = 'ready'; const s = +(q().get('play') ?? 0) * 1000, t0 = performance.now(), go = () => { const t = Math.min(1, (performance.now() - t0) / s); setP(t); if (t < 1 && view.current === v) requestAnimationFrame(go); }; if (s) go(); });
    (window as any).film = setP;
    return () => { removeEventListener('resize', fit); v.dispose(); view.current = null; };
  }, []);
  const wide = size.w >= 1024, s = size.w ? state(p, size.w / size.h, wide) : null;
  useEffect(() => { if (s) view.current?.draw(s, { ...size, dpr: Math.min(2, devicePixelRatio), light: s.light, heat: !s.names ? null : { x: s.finder.x * size.w, y: s.finder.y * size.h, w: s.finder.w * size.w, h: s.finder.h * size.h } }); }, [p, size, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const zone = (st: object) => <div style={{ position: 'absolute', outline: '1px dashed #f8a80088', ...st }} />;
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 99, background: `radial-gradient(58% 66% at ${wide ? '66% 46%' : '50% 30%'}, #23407F 0, #122453 34%, #0A1633 62%, #060D20 100%)`, color: '#fff' }}>
      <canvas ref={canvas} style={{ position: 'absolute', left: 0, top: 0, width: size.w, height: size.h, maskImage: wide ? undefined : TALL_MASK }} /><img ref={img} src={closed} alt="" hidden />
      {s?.names && <div style={{ position: 'absolute', outline: '1px solid #ffffff99', left: s.finder.x * size.w, top: s.finder.y * size.h, width: s.finder.w * size.w, height: s.finder.h * size.h }} />}
      {typeof location !== 'undefined' && q().get('zones') && wide && <>{zone({ left: 0, top: 0, width: '38%', height: '45%' })}{zone({ right: 0, bottom: 0, width: '30%', height: '25%' })}</>}
      <output style={{ position: 'absolute', left: 8, bottom: 34, font: '13px monospace' }}>{s && `${p.toFixed(3)} shot ${s.shot} chapter ${s.chapter} ${s.caption ?? ''}`}</output>
      <input type="range" min={0} max={1000} value={Math.round(p * 1000)} aria-label="Film" onChange={(e) => setP(+e.target.value / 1000)} style={{ position: 'absolute', left: 8, right: 8, bottom: 6, width: 'calc(100% - 16px)' }} />
    </div>
  );
}
