// "What we supply": seven tiles with the real products. Only FLCOS and Software have no photo: the first is the owner's own line drawing (Quad-VGA FLCD module), lit; the second shows a board of the core and the phone it talks to.
import { useEffect, useRef, type ReactNode } from 'react';
import board from '../assets/img/core/board-2.avif';
import boardW from '../assets/img/core/board-2.webp';
import * as parts from '../assets/img/parts';
import { LINES } from '../content/nav';
import { finePointer, motionOk, onFrame } from '../motion/core';
import { Handset } from './Handset';
import { Arrow } from './Icons';
import { LINE, LINE_HOT, Pic } from './Pics';

/** The half-open core, seen in heat right of a line. The line follows a mouse, or the scroll on a touch screen, and goes home. */
function Split() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!, tile = el.closest<HTMLElement>('.tile')!;
    const cut = (v: number | null) => { if (v === null) el.style.removeProperty('--cut'); else el.style.setProperty('--cut', `${(Math.min(0.96, Math.max(0.04, v)) * 100).toFixed(2)}%`); };
    if (!motionOk()) return;
    if (!finePointer()) return onFrame(() => { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) cut(0.2 + 0.62 * Math.min(1, Math.max(0, (r.top + r.height / 2) / innerHeight))); });
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); cut((e.clientX - r.left) / r.width); }, home = () => cut(null);
    tile.addEventListener('pointermove', move); tile.addEventListener('pointerleave', home);
    return () => { tile.removeEventListener('pointermove', move); tile.removeEventListener('pointerleave', home); };
  }, []);
  const sizes = '(min-width: 64rem) 56vw, 96vw';
  return <div ref={ref} className="split"><Pic of={LINE} sizes={sizes} alt="" loading="lazy" /><Pic of={LINE_HOT} className="split__hot" sizes={sizes} alt="" loading="lazy" /><i /></div>;
}

/** Traced from the owner's drawing (catalog, quad-vga-flcd-module). */
const Flcos = () => (
  <svg className="flcos" viewBox="20 20 960 800" aria-hidden="true">
    <defs>
      <linearGradient id="fl-glass" x1=".1" y1=".9" x2=".75" y2=".05"><stop stopColor="#123a8c" /><stop offset=".42" stopColor="#2f6fd6" /><stop offset=".72" stopColor="#7fb4ff" /><stop offset="1" stopColor="#2a62c4" /></linearGradient>
      <linearGradient id="fl-top" x1="0" y1=".1" x2="1" y2=".6"><stop stopColor="#6d7789" /><stop offset=".5" stopColor="#3c4453" /><stop offset="1" stopColor="#2a303c" /></linearGradient>
      <linearGradient id="fl-arc" x1="0" y1="1" x2=".9" y2="0"><stop stopColor="#20252f" /><stop offset=".7" stopColor="#465064" /><stop offset="1" stopColor="#7b8699" /></linearGradient>
      <linearGradient id="fl-side" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#1d222b" /><stop offset="1" stopColor="#0f1217" /></linearGradient>
      <linearGradient id="fl-front" x1="0" y1="0" x2="1" y2=".4"><stop stopColor="#39414f" /><stop offset="1" stopColor="#171b22" /></linearGradient>
      <linearGradient id="fl-pcb" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#1f7a56" /><stop offset="1" stopColor="#0e4632" /></linearGradient>
      <radialGradient id="fl-sh"><stop stopColor="#0a1830" stopOpacity=".42" /><stop offset="1" stopColor="#0a1830" stopOpacity="0" /></radialGradient>
    </defs>
    <ellipse cx="500" cy="700" rx="470" ry="120" fill="url(#fl-sh)" />
    <path fill="url(#fl-pcb)" d="M40 500l14-8 890 46 17 8v22L538 804 40 523z" /><path fill="#0b3626" d="M538 780v24L961 566v-23z" /><path fill="#2f9a6f" opacity=".55" d="M40 500l498 280v4L40 504z" />
    <path fill="url(#fl-front)" d="M54 428l470 264v77L54 503z" /><path fill="url(#fl-side)" d="M524 692l422-237v76L524 769z" />
    <path fill="#4a5466" d="M54 428l62-35 414 233 360-203 56 32-422 237z" /><path fill="none" stroke="#8d99ad" strokeWidth="2.500" d="M54 428l470 264 422-237" />
    <path fill="url(#fl-arc)" d="M116 393C180 270 250 160 340 93l413 232C650 385 580 505 530 626z" />
    <path fill="url(#fl-top)" d="M340 93l93-54 413 234-93 52z" /><path fill="url(#fl-side)" d="M530 626c50-121 120-241 223-301l93-52 44 24v126z" />
    <path fill="#0d1118" d="M163 403C225 285 300 178 394 106l335 189C630 350 560 470 497 591z" /><path fill="url(#fl-glass)" d="M171 403C232 290 306 186 394 115l325 184C624 354 556 470 496 587z" />
    <path fill="#fff" opacity=".2" d="M226 310C276 232 330 166 394 115l120 68C440 236 380 306 324 366z" /><path fill="none" stroke="#a7b3c7" strokeWidth="2.500" opacity=".8" d="M116 393C180 270 250 160 340 93l93-54 413 234" />
    <g fill="#05070b"><path d="M147 511l41 23v29l-41-22zM389 648l43 24v28l-43-23zM898 508l31-16v32l-31 17z" /><path d="M536 752l328-184v9L536 765z" /></g><g fill="#5d6a80"><path d="M152 531l36 20v10l-41-22zM394 668l38 21v10l-43-22z" /></g>
  </svg>
);

const photo = (p: typeof parts.mini640, sizes: string) => <Pic of={{ ...p }} className="cut" sizes={sizes} alt="" loading="lazy" />;
const SHOT = '/assets/catalog/';
const ART: Record<string, [ground: string, art: ReactNode]> = {
  'thermal-cores': ['night', <><Split key="s" /><span key="n" className="supply__note" aria-hidden="true">Illustrative palette</span></>],
  'thermal-scopes': ['set', photo(parts.mini640, '(min-width: 64rem) 34vw, 80vw')],
  'media-processors': ['set', photo(parts.erg1045, '(min-width: 64rem) 24vw, 40vw')],
  'oled-displays': ['set-dark', photo(parts.fhd120, '(min-width: 64rem) 27vw, 44vw')],
  'flcos-displays': ['set', <Flcos key="f" />],
  components: ['set', <>{([['ferroelectric-lcds/4.94efb268.289.webp', 289], ['leds-for-lighting/1.6265d138.292.webp', 292], ['crystal-units-crystal-oscillators/3.d9cfa27b.289.webp', 289], ['automotive-components/2.64be5cb2.291.webp', 291]] as const).map(([f, w]) => <img key={f} src={SHOT + f} width={w} height={w} alt="" loading="lazy" />)}</>],
  software: ['set-dark', <><picture key="b" className="supply__board"><source type="image/avif" srcSet={board} /><img src={boardW} width={406} height={594} alt="" loading="lazy" /></picture><Handset key="h" plain sizes="17rem" /></>],
};
export const Supply = () => (
  <ul className="supply">{LINES.map((l) => { const [ground, art] = ART[l.slug]; return (
    <li key={l.slug} data-reveal className={`supply__i supply__i--${l.slug}`}><a className={`tile ${ground}`} href={`/products/#${l.slug}`}><div className="tile__art">{art}</div><div className="tile__text"><h3>{l.name}<Arrow /></h3><p>{l.line}</p></div></a></li>
  ); })}</ul>
);
