// The phone the core talks to, and the cloud behind it. Drawn here, with the device on its screen in the illustrative palette. Abstract controls only: no numbers, no readings.
import type { ReactNode } from 'react';
import h480 from '../assets/img/core/closed-heat-480.avif';
import { HOME } from '../content/home';
import { HOT, Pic } from './Pics';

export const Phone = ({ children }: { children: ReactNode }) => <div className="handset__body"><div className="handset__screen">{children}</div></div>;

/** `plain`: without the names beside it. The four features stand at 62, 164, 290 and 365 of 431 (home.css puts the names there). */
export const Handset = ({ plain, sizes }: { plain?: boolean; sizes: string }) => (
  <div className="handset">
    <Phone>
      <div className="handset__win"><Pic of={HOT} sizes={sizes} alt="" loading={plain ? 'lazy' : undefined} /></div>
      <svg viewBox="0 0 200 431" aria-hidden="true">
        <path className="ui-d" d="M28 60v-8M42 60v-5M56 60v-5M70 60v-12M85 60v-5M115 60v-5M130 60v-12M144 60v-5M158 60v-5M172 60v-8" /><path className="ui" d="M100 62V44" /><path className="ui-f" d="M100 68l5 7H95z" />
        <path className="ui" d="M14 116v-16h16M170 100h16v16M186 213v16h-16M30 229H14v-16" />
        <circle className="ui" cx="100" cy="164.500" r="11" /><path className="ui" d="M100 145v13M100 171v13M80.500 164.500h13M106.500 164.500h13" />
        <g transform="translate(100 290)"><path className="ui-d" d="M-56 0H56" strokeDasharray="8 5" strokeWidth="3.500" /><path className="ui-n" d="M-56 0H-20" strokeDasharray="8 5" strokeWidth="3.500" /></g>
        <g transform="translate(0 365)"><circle className="ui" cx="100" r="22" /><circle className="ui-f" cx="100" r="17" /><path className="ui" d="M33 0h18M42-9V9" /><rect x="148" y="-9" width="20" height="18" rx="4" fill="url(#hs-heat)" /></g>
        <defs><linearGradient id="hs-heat"><stop stopColor="#7b2fa0" /><stop offset=".5" stopColor="#db4a5b" /><stop offset="1" stopColor="#f8a800" /></linearGradient></defs>
      </svg>
    </Phone>
    <span className="handset__note" aria-hidden="true">Illustrative palette</span>
    {!plain && <ul className="opts">{HOME.inside.options.map((o) => <li key={o}>{o}</li>)}</ul>}
  </div>
);

/** A picture of the device as the phone sends it, w wide, in the viewfinder's shape. Its href comes when the film runs (components/Film.tsx). */
const Shot = ({ w, dim }: { w: number; dim?: number }) => { const h = w * 0.75, c = w * 0.14, x = w / 2, y = h / 2; return (
  <g opacity={dim}><rect x={-x} y={-y} width={w} height={h} fill="url(#cl-room)" /><image className="cloud__pic" data-href={h480} x={-x * 0.86} y={-x * 0.695} width={w * 0.86} height={w * 0.695} />
    <path className="cloud__frame" strokeWidth={Math.max(1.6, w * 0.016)} d={`M${-x} ${c - y}V${-y}H${c - x}M${x - c} ${-y}H${x}V${c - y}M${x} ${y - c}V${y}H${x - c}M${c - x} ${y}H${-x}V${y - c}`} /></g>
); };
/** Four balls of glass melted into one, lit from above, on a flat floor. */
const BALLS = [[112, 172, 62], [176, 112, 74], [272, 104, 88], [362, 166, 68]], SHAPE = 'M112 234A62 62 0 0 1 102 110.800A74 74 0 0 1 206.900 44.800A88 88 0 0 1 359.800 98A68 68 0 1 1 362 234Z';
/** It stands behind the phone, whose edge is at x 74: pictures leave there and rise into the cloud. Its pictures carry their own caption, under the stack. */
export const Cloud = () => (
  <div className="cloud" aria-hidden="true"><svg viewBox="0 0 450 400">
    <defs>
      <linearGradient id="cl-glass" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#a9c4ff" stopOpacity=".62" /><stop offset=".42" stopColor="#4a74dd" stopOpacity=".5" /><stop offset="1" stopColor="#152a68" stopOpacity=".78" /></linearGradient>
      <radialGradient id="cl-ball" cx=".4" cy=".2" r=".72"><stop stopColor="#fff" stopOpacity=".5" /><stop offset=".45" stopColor="#c6d8ff" stopOpacity=".16" /><stop offset="1" stopColor="#c6d8ff" stopOpacity="0" /></radialGradient>
      <linearGradient id="cl-rim" x1=".1" y1="0" x2=".35" y2="1"><stop stopColor="#fff" /><stop offset=".45" stopColor="#c3d5ff" stopOpacity=".7" /><stop offset="1" stopColor="#9dbbff" stopOpacity=".25" /></linearGradient>
      <radialGradient id="cl-room" cx=".5" cy=".5" r=".75"><stop stopColor="#34208a" /><stop offset="1" stopColor="#0c1140" /></radialGradient>
      <radialGradient id="cl-glow"><stop stopColor="#4f7df0" stopOpacity=".62" /><stop offset="1" stopColor="#4f7df0" stopOpacity="0" /></radialGradient>
      <linearGradient id="cl-way" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#9dbbff" stopOpacity="0" /><stop offset=".3" stopColor="#9dbbff" stopOpacity=".75" /></linearGradient>
      <filter id="cl-soft" x="-.2" y="-.2" width="1.400" height="1.400"><feGaussianBlur stdDeviation="9" /></filter>
      <clipPath id="cl-clip"><path d={SHAPE} /></clipPath>
    </defs>
    <ellipse cx="240" cy="150" rx="250" ry="190" fill="url(#cl-glow)" />
    <path className="cloud__way" d="M40 350H176Q236 350 236 290V236" />
    {[0, 1].map((i) => <g key={i} className="sent"><Shot w={52} /></g>)}
    <g clipPath="url(#cl-clip)"><path d={SHAPE} fill="url(#cl-glass)" />{BALLS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="url(#cl-ball)" />)}<path d={SHAPE} fill="none" stroke="#e6eeff" strokeOpacity=".5" strokeWidth="12" filter="url(#cl-soft)" /></g>
    <path className="cloud__shape" d={SHAPE} />
    <g transform="translate(272 128)"><Shot w={124} dim={0.3} /></g><g transform="translate(254 141)"><Shot w={124} dim={0.55} /></g><g transform="translate(236 154)"><Shot w={124} /></g>
  </svg><span className="cloud__note">Illustrative palette</span></div>
);
