// What React adds to the HTML that PHP wrote: each island is a portal into its marked slot.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Arrow, Close, Play } from './Icons';
import { motionOk, pauseScroll, SLIDE } from '../motion/core';
import type { ProductData } from '../lib/types';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;
export const Slot = ({ name, html, className }: { name: string; html: string; className?: string }) => <div data-slot={name} className={className} dangerouslySetInnerHTML={{ __html: html }} suppressHydrationWarning />;

/** Every [data-island] under `root`, emptied and ready to be filled. */
export function useIslands(root: RefObject<HTMLElement | null>, key: unknown) {
  const [found, setFound] = useState<HTMLElement[]>([]);
  useIso(() => { const els = [...root.current!.querySelectorAll<HTMLElement>('[data-island]')]; els.forEach((e) => e.replaceChildren()); setFound(els); }, [root, key]);
  return (name: string, make: (el: HTMLElement) => ReactNode) => found.filter((e) => e.dataset.island === name && e.isConnected).map((e, i) => createPortal(make(e), e, `${name}${i}`));
}

export function VideoFacade({ url, title }: { url: string; title: string }) {
  const [on, setOn] = useState(false);
  const yt = /(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([\w-]{11})/.exec(url)?.[1], vm = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url)?.[1];
  const file = url.startsWith('/files/');
  if (!yt && !vm && !file) return null;
  if (on) return file ? <video className="vid" src={url} controls autoPlay playsInline><track kind="captions" /></video> : <iframe className="vid" title={`Video: ${title}`} src={yt ? `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0` : `https://player.vimeo.com/video/${vm}?autoplay=1&dnt=1`} allow="autoplay; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" />;
  return <button type="button" className="vid vid--off" onClick={() => setOn(true)}>{file && <img src={url.replace(/\.mp4$/, '.jpg')} alt="" loading="lazy" onError={(e) => e.currentTarget.remove()} />}<span><i><Play /></i>Play video<small>{file ? title : `Loads from ${yt ? 'YouTube' : 'Vimeo'} when you press play`}</small></span></button>;
}

type Img = ProductData['images'][number];
const SIZES = '(min-width: 64rem) 70vw, 92vw';
/** As Render::kind() in PHP. */
const kindOf = (i: Img) => (i.plate === 'none' ? 'cut' : i.plate !== '#ffffff' && /^#[0-9a-f]{6}$/.test(i.plate) ? 'photo' : 'white');
const fetched = (i: Img) => { const m = new Image(); m.sizes = SIZES; m.srcset = i.srcset; m.src = i.src; return m.decode().catch(() => {}); };
/** Ready to be shown: the large file, or the small one it stands on until the large one is there. */
const ready = (i: Img) => { const m = new Image(); m.src = i.thumb; return Promise.race([fetched(i), m.decode().catch(() => fetched(i))]); };

/** The product's pictures, large. It grows out of the picture that was pressed and goes back to it. The next picture fades in over the last one, once it is there. */
export function Lightbox({ images, root, dark }: { images: Img[]; root: RefObject<HTMLElement | null>; dark: boolean }) {
  const [at, setAt] = useState<{ n: number; was: number } | null>(null);
  const [want, setWant] = useState(0);
  const dlg = useRef<HTMLDialogElement>(null), plate = useRef<HTMLDivElement>(null), bg = useRef<HTMLDivElement>(null), goal = useRef(0), drag = useRef<{ x: number; y: number } | null>(null), out = useRef(false);
  const open = at !== null;
  useEffect(() => {
    const g = root.current!.querySelector('.pub-stage');
    const click = (e: Event) => {
      const a = (e.target as Element).closest<HTMLElement>('a[data-n]'), m = e as MouseEvent;
      if (!a || m.ctrlKey || m.metaKey || m.shiftKey) return;
      e.preventDefault();
      const n = goal.current = +a.dataset.n!;
      setWant(n);
      ready(images[n]).then(() => setAt({ n, was: -1 }));
    };
    g?.addEventListener('click', click);
    return () => g?.removeEventListener('click', click);
  }, [root, images]);
  /** The small picture this one belongs to; the main one if its thumbnail is folded away. */
  const home = () => { const q = (n: number) => root.current?.querySelector<HTMLElement>(`.pub-stage a[data-n="${n}"]`), t = q(goal.current); return t?.getClientRects().length ? t : q(0); };
  const path = (): Keyframe => {
    const a = home()?.getBoundingClientRect(), b = plate.current!.getBoundingClientRect();
    if (!a || a.bottom < 0 || a.top > innerHeight) return { transform: 'scale(.96)', opacity: 0 };
    return { transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${Math.min(a.width / b.width, a.height / b.height, 0.96)})`, opacity: 0 };
  };
  useLayoutEffect(() => {
    if (!open) return;
    out.current = false;
    dlg.current!.showModal();
    pauseScroll(true);
    if (motionOk()) {
      bg.current!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240 });
      plate.current!.animate([path(), { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: SLIDE });
    }
    return () => pauseScroll(false);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (at) for (const d of [1, images.length - 1]) fetched(images[(at.n + d) % images.length]); }, [at, images]);
  if (!at) return null;
  const go = (d: number) => { if (out.current) return; const n = goal.current = (goal.current + d + images.length) % images.length; setWant(n); ready(images[n]).then(() => { if (goal.current === n) setAt((v) => (v && v.n !== n ? { n, was: v.n } : v)); }); };
  const gone = () => { const h = home(); setAt(null); h?.focus({ preventScroll: true }); };
  const shut = () => {
    if (out.current) return;
    out.current = true;
    if (!motionOk()) { dlg.current!.close(); return; }
    const opt = { duration: 260, easing: SLIDE, fill: 'forwards' } as const;
    dlg.current!.dataset.out = '';
    bg.current!.animate([{ opacity: 1 }, { opacity: 0 }], { ...opt, easing: 'ease-out' });
    plate.current!.animate([{ transform: 'none', opacity: 1 }, { opacity: 1, offset: 0.5 }, path()], opt).finished.then(() => dlg.current?.close(), () => {});
  };
  const many = images.length > 1, im = images[want];
  const slide = (n: number, top: boolean) => { const i = images[n], k = kindOf(i); return <div key={n} className={`box__s ${k === 'photo' ? 'box__s--photo' : k === 'cut' && dark ? 'set-dark' : 'set'}${top && at.was >= 0 ? ' is-new' : ''}`}><img src={i.src} srcSet={i.srcset} sizes={SIZES} width={i.width} height={i.height} alt={top ? i.alt : ''} data-kind={k} style={{ '--w': `${i.width}px`, '--ar': i.width / i.height, backgroundImage: `url("${i.thumb}")` } as CSSProperties} onLoad={(e) => { e.currentTarget.style.backgroundImage = 'none'; }} draggable={false} decoding="sync" /></div>; };
  const hand = {
    onPointerDown: (e: PointerEvent) => { if (e.pointerType !== 'mouse' && e.isPrimary) drag.current = { x: e.clientX, y: e.clientY }; },
    onPointerMove: (e: PointerEvent) => { const d = drag.current; if (d && e.isPrimary) plate.current!.style.translate = `${(e.clientX - d.x) * 0.3}px ${Math.max(0, e.clientY - d.y) * 0.3}px`; },
    onPointerUp: (e: PointerEvent) => { const d = drag.current; if (!d || !e.isPrimary) return; hand.onPointerCancel(); const x = e.clientX - d.x, y = e.clientY - d.y; if (many && Math.abs(x) > 44 && Math.abs(x) > Math.abs(y)) go(x < 0 ? 1 : -1); else if (y > 90 && y > Math.abs(x)) shut(); },
    onPointerCancel: () => { drag.current = null; const p = plate.current!, t = p.style.translate; p.style.translate = ''; if (t) p.animate([{ translate: t }, { translate: '0 0' }], { duration: 300, easing: SLIDE }); },
  };
  return (
    // Pressing anything that is not a button or the picture closes it. The same by keyboard: Escape, or the Close button.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <dialog ref={dlg} className="box" aria-label="Product pictures" onCancel={(e) => { e.preventDefault(); shut(); }} onClose={gone} onClick={(e) => { if (!(e.target as Element).closest('button, .box__plate')) shut(); }} onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
      <div ref={bg} className="box__bg" />
      <button type="button" className="box__b box__b--x" aria-label="Close" onClick={shut}><Close /></button>
      <div ref={plate} className="box__plate" {...hand}>{at.was >= 0 && slide(at.was, false)}{slide(at.n, true)}</div>
      <p className="box__say" aria-live="polite">{im.alt}{many && <span>{want + 1} / {images.length}</span>}</p>
      {many && <><button type="button" className="box__b box__b--l" aria-label="Previous picture" onClick={() => go(-1)}><Arrow /></button><button type="button" className="box__b box__b--r" aria-label="Next picture" onClick={() => go(1)}><Arrow /></button></>}
    </dialog>
  );
}
