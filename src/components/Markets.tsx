// Markets on the home page: three names, and one large drawing for the one in focus. Without JavaScript and on phones: three tiles, one under the other.
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import * as parts from '../assets/img/parts';
import { HOME } from '../content/home';
import { finePointer } from '../motion/core';
import { Phone } from './Handset';
import { Arrow } from './Icons';
import { Pic } from './Pics';

type P = [x: number, y: number];
const T = ({ x, y, a = 'middle', children }: { x: number; y: number; a?: 'start' | 'middle' | 'end'; children: string }) => <text x={x} y={y} textAnchor={a}>{children}</text>;

/** A boat and a car, seen through: one line runs through each, and everything on board hangs on it. */
const CAR = 'M66 522C60 482 70 452 100 441L206 424C262 372 332 338 420 338C502 338 556 372 606 420L716 440C764 450 786 478 786 516C786 534 778 544 762 545L705 546A65 65 0 0 0 575 546L270 546A65 65 0 0 0 140 546L92 546C76 545 69 538 66 522Z';
const HULL = 'M118 176L868 146C838 206 786 252 726 276L176 276C142 254 122 216 118 176Z', CABIN = 'M232 171L286 112L574 106C626 114 676 134 720 152Z', BRIDGE = 'M330 111L356 70L500 67L546 106Z';
const Node = ({ at: [x, y], up }: { at: P; up: number }) => <><path className="mk-wire" d={`M${x} ${y}V${y + up}`} /><circle className="mk-node" cx={x} cy={y + up} r="9" /><circle className="mk-dot" cx={x} cy={y + up} r="3.500" /></>;
const Wheel = ({ x }: { x: number }) => <g><circle cx={x} cy="548" r="54" fill="#050a1c" stroke="url(#mk-rim)" strokeWidth="2" /><circle cx={x} cy="548" r="35" fill="url(#mk-hub)" stroke="#9dbbff" strokeOpacity=".5" strokeWidth="1.500" />{[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M${x} 541V517`} transform={`rotate(${a} ${x} 548)`} stroke="#c9d8ff" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />)}<circle cx={x} cy="548" r="6" fill="#dbe6ff" /></g>;
const Vehicles = () => (
  <svg className="mk-svg" viewBox="0 0 936 640">
    <defs>
      <linearGradient id="mk-rim" x1="0" y1="0" x2=".5" y2="1"><stop stopColor="#fff" /><stop offset=".45" stopColor="#9dbbff" stopOpacity=".75" /><stop offset="1" stopColor="#5f83e6" stopOpacity=".35" /></linearGradient>
      <linearGradient id="mk-body" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fb0ff" stopOpacity=".42" /><stop offset=".4" stopColor="#3f66cf" stopOpacity=".26" /><stop offset="1" stopColor="#152c6c" stopOpacity=".5" /></linearGradient>
      <linearGradient id="mk-pane" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e3ecff" stopOpacity=".5" /><stop offset=".5" stopColor="#7ea2fa" stopOpacity=".18" /><stop offset="1" stopColor="#7ea2fa" stopOpacity=".05" /></linearGradient>
      <radialGradient id="mk-hub"><stop stopColor="#2b4690" /><stop offset="1" stopColor="#0d1a42" /></radialGradient>
      <linearGradient id="mk-sea" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4f7df0" stopOpacity=".5" /><stop offset="1" stopColor="#4f7df0" stopOpacity="0" /></linearGradient>
      <clipPath id="mk-c1"><path d="M196 200H760V230H196Z" /></clipPath><clipPath id="mk-c2"><path d="M100 480H716V504H100Z" /></clipPath>
      <linearGradient id="mk-side"><stop stopOpacity="0" stopColor="#fff" /><stop offset=".16" stopColor="#fff" /><stop offset=".84" stopColor="#fff" /><stop offset="1" stopOpacity="0" stopColor="#fff" /></linearGradient><mask id="mk-wide" maskUnits="userSpaceOnUse" x="0" y="240" width="936" height="90"><path fill="url(#mk-side)" d="M0 240H936V330H0Z" /></mask>
      <radialGradient id="mk-floor"><stop stopColor="#4f7df0" stopOpacity=".5" /><stop offset="1" stopColor="#4f7df0" stopOpacity="0" /></radialGradient>
    </defs>
    <path d="M428 67L438 30H458L466 67Z" className="mk-body" /><ellipse cx="449" cy="26" rx="30" ry="9" className="mk-body" /><path d={BRIDGE} className="mk-body" /><path d={CABIN} className="mk-body" /><path d={HULL} className="mk-body" />
    <path fill="url(#mk-pane)" d="M372 79L492 77L520 99L360 101ZM300 121L400 118V158L264 161ZM412 118L508 116V154L412 157ZM520 116L572 115C608 121 640 132 668 144L520 153Z" />
    <path className="mk-hi" d="M122 190L858 160" />
    <path className="mk-wire mk-wire--main" d="M196 214H760" /><g clipPath="url(#mk-c1)"><path className="mk-run" d="M0 214H900" /></g>
    <Node at={[236, 214]} up={26} /><Node at={[392, 214]} up={26} /><Node at={[540, 214]} up={-76} /><Node at={[449, 214]} up={-128} /><Node at={[700, 214]} up={26} />
    <g mask="url(#mk-wide)"><path fill="url(#mk-sea)" d="M-20 262C20 250 60 250 120 262S280 274 340 262S440 250 500 262S600 274 660 262S760 250 820 262S900 274 960 262V322H-20Z" /><path className="mk-wave" d="M-20 262C20 250 60 250 120 262S280 274 340 262S440 250 500 262S600 274 660 262S760 250 820 262S900 274 960 262" /></g>
    <ellipse cx="426" cy="602" rx="430" ry="26" fill="url(#mk-floor)" />
    <path d={CAR} className="mk-body" /><path fill="url(#mk-pane)" d="M236 422C284 382 340 359 404 356V422ZM420 356C492 357 534 382 576 422H420Z" /><path className="mk-hi" d="M104 452C260 430 560 430 752 462" /><path d="M412 350V540" className="mk-seam" /><path d="M742 468C764 474 776 486 779 500L746 492Z" fill="#fff" opacity=".85" />
    <Wheel x={205} /><Wheel x={640} />
    <path className="mk-wire mk-wire--main" d="M100 492H716" /><g clipPath="url(#mk-c2)"><path className="mk-run" d="M0 492H900" /></g>
    <Node at={[118, 492]} up={24} /><Node at={[330, 492]} up={24} /><Node at={[548, 492]} up={-50} /><Node at={[480, 492]} up={24} /><Node at={[690, 492]} up={-26} />
    <g className="mk-names"><T x={830} y={221} a="start">NMEA</T><path d="M760 214H822" /><T x={600} y={93} a="start">Navigation</T><path d="M459 86H592" /><T x={88} y={231} a="end">Sensors</T><path d="M226 240H150L126 224H96" /><T x={808} y={460} a="start">Engine</T><T x={808} y={484} a="start">control units</T><path d="M700 466H800" /><T x={582} y={332} a="start">Entertainment</T><path d="M548 432V325H574" /></g>
  </svg>
);

/** A bone from a to b: wide at both ends, slim between. */
const bone = ([a, b]: P, [c, d]: P, w: number) => {
  const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, at = (t: number, s: number) => `${(a + u * l * t - v * w * s).toFixed(1)} ${(b + v * l * t + u * w * s).toFixed(1)}`;
  return `M${at(0.02, 0.36)}C${at(0.14, 0.62)} ${at(0.22, 0.28)} ${at(0.5, 0.27)}S${at(0.86, 0.56)} ${at(0.98, 0.34)}Q${at(1.05, 0)} ${at(0.98, -0.34)}C${at(0.86, -0.56)} ${at(0.78, -0.27)} ${at(0.5, -0.27)}S${at(0.14, -0.62)} ${at(0.02, -0.36)}Q${at(-0.05, 0)} ${at(0.02, 0.36)}Z`;
};
const RAYS: P[][] = [[[150, 408], [99, 353], [93, 342], [60, 296], [54, 286], [35, 252]], [[170, 384], [139, 276], [135, 262], [116, 190], [114, 180], [104, 135], [102, 126], [96, 96]], [[195, 379], [190, 263], [189, 248], [186, 168], [186, 157], [185, 106], [185, 97], [184, 63]], [[221, 382], [241, 273], [245, 258], [263, 184], [265, 174], [276, 126], [278, 117], [285, 86]], [[244, 392], [285, 297], [291, 284], [318, 226], [322, 217], [337, 184], [340, 175], [351, 150]]];
const BONES = RAYS.flatMap((r, f) => r.flatMap((p, i) => (i % 2 ? [] : [bone(p, r[i + 1], [27, 22, 18, 14][i / 2] * (f === 0 ? 1.1 : f === 4 ? 0.86 : 1))]))).concat(bone([178, 462], [166, 580], 46), bone([234, 464], [246, 580], 32));
const WRIST = [[163, 418, 15, 12], [186, 404, 13, 11], [209, 404, 13, 13], [233, 412, 13, 12], [170, 442, 17, 12], [200, 438, 15, 13], [227, 438, 13, 12]] as const;
const Xray = () => (
  <svg className="mk-svg" viewBox="0 0 900 640">
    <defs>
      <linearGradient id="mk-ray" x1="0" y1="0" x2="1" y2=".3"><stop stopColor="#dbe6ff" stopOpacity=".62" /><stop offset=".5" stopColor="#7ea2fa" stopOpacity=".2" /><stop offset="1" stopColor="#7ea2fa" stopOpacity=".04" /></linearGradient>
      <linearGradient id="mk-metal" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#eef3ff" /><stop offset=".22" stopColor="#8494bd" /><stop offset=".55" stopColor="#333f64" /><stop offset=".86" stopColor="#18203c" /><stop offset="1" stopColor="#6d83c4" /></linearGradient>
      <linearGradient id="mk-tube"><stop stopColor="#7f95d6" /><stop offset=".14" stopColor="#dfe8ff" /><stop offset=".34" stopColor="#8494bd" /><stop offset=".66" stopColor="#2d3960" /><stop offset=".92" stopColor="#141b36" /><stop offset="1" stopColor="#5a70b4" /></linearGradient>
      <linearGradient id="mk-case" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#c8d6ff" /><stop offset=".08" stopColor="#50639d" /><stop offset=".4" stopColor="#141d3d" /><stop offset="1" stopColor="#3a4f90" /></linearGradient>
      <radialGradient id="mk-film" cx=".5" cy=".46" r=".75"><stop stopColor="#17306e" /><stop offset="1" stopColor="#060b1e" /></radialGradient>
      <linearGradient id="mk-bone" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#a9c1f8" /></linearGradient>
      <linearGradient id="mk-scan" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fb0ff" stopOpacity="0" /><stop offset="1" stopColor="#bcd0ff" stopOpacity=".42" /></linearGradient>
      <clipPath id="mk-clip"><rect x="22" y="22" width="396" height="516" rx="10" /></clipPath>
    </defs>
    <g transform="translate(14 96) rotate(14)"><path d="M92-66C92-120 40-128 24-176M108-66C108-112 70-128 62-184" fill="none" stroke="#2c3b6e" strokeWidth="11" strokeLinecap="round" /><path d="M140 2H214V102H140Z" fill="url(#mk-metal)" /><path d="M150 2V102M164 2V102" stroke="#060b1e" strokeOpacity=".45" strokeWidth="2.500" /><circle cx="189" cy="52" r="13" fill="#0c1533" stroke="#9dbbff" strokeOpacity=".5" strokeWidth="2" /><path d="M189 43V52" stroke="#dbe6ff" strokeWidth="2.500" strokeLinecap="round" /><path d="M214 8h20v88h-20z" fill="url(#mk-metal)" /><rect x="40" y="-74" width="106" height="252" rx="38" fill="url(#mk-tube)" /><path d="M40-24H146M40-14H146M40 118H146M40 128H146" stroke="#060b1e" strokeOpacity=".45" strokeWidth="2.500" /><path d="M234 12v80" stroke="#fff" strokeWidth="3" /></g>
    <path className="mk-beam" fill="url(#mk-ray)" d="M240 170L424 92L424 612L220 246Z" /><g className="mk-rays">{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${236 - i * 3.6} ${178 + i * 15}L424 ${140 + i * 106}`} />)}</g>
    <g transform="translate(424 60) skewY(-5)"><rect x="10" y="12" width="440" height="560" rx="30" fill="#02040d" opacity=".6" /><rect width="440" height="560" rx="28" fill="url(#mk-case)" /><rect x="6" y="6" width="428" height="548" rx="23" fill="#050917" />
      <g clipPath="url(#mk-clip)"><rect x="22" y="22" width="396" height="516" fill="url(#mk-film)" />
        <g transform="translate(26 -6)"><g className="mk-flesh">{RAYS.map((r, i) => <path key={i} strokeWidth={[46, 45, 46, 44, 38][i]} d={`M${r.join('L')}`} />)}<path strokeWidth="30" fill="#7ea2fa" d="M150 410L140 290L190 275L240 285L284 310L250 420L246 560H166Z" /></g><g fill="url(#mk-bone)">{BONES.map((d) => <path key={d} d={d} />)}{WRIST.map(([x, y, a, b]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={a} ry={b} opacity=".86" />)}</g></g>
        <g className="mk-scan"><path fill="url(#mk-scan)" d="M22-158H418V22H22Z" /><path d="M22 22H418" stroke="#fff" strokeWidth="2.500" /></g>
      </g>
      <path fill="#dbe6ff" opacity=".06" d="M22 22H230L90 538H22Z" />
    </g>
  </svg>
);

/** The scope, and the app that shows who else is out there. */
const Field = () => (
  <div className="mk-field">
    <Pic of={parts.mini640} className="mk-scope" sizes="(min-width: 64rem) 36vw, 62vw" alt="" loading="lazy" />
    <svg className="mk-link" viewBox="0 0 160 160"><circle cx="30" cy="130" r="5" /><path d="M30 92A38 38 0 0 1 68 130M30 58A72 72 0 0 1 102 130M30 24A106 106 0 0 1 136 130" /></svg>
    <div className="handset"><Phone><svg viewBox="0 0 200 420" preserveAspectRatio="xMidYMid slice">
      <defs><radialGradient id="mk-map" cx=".5" cy=".42" r=".8"><stop stopColor="#25488f" /><stop offset="1" stopColor="#0b1638" /></radialGradient></defs><path fill="url(#mk-map)" d="M0 0h200v420H0z" />
      <g className="mk-hills"><path d="M-10 96C30 60 70 70 92 104S150 150 210 118M-10 124C30 92 62 98 84 128S150 182 210 148M-10 152C24 128 54 128 76 154S150 214 210 180M-10 182C20 164 46 160 68 182S140 246 210 214" /><path d="M128 18c32-6 62 12 56 36s-52 24-70 8-12-40 14-44zM134 30c20-4 40 8 36 22s-32 14-44 4-8-24 8-26z" /><path d="M36 236c30-12 66 4 66 36s-40 46-68 34-30-58 2-70zM42 252c18-8 42 2 42 22s-26 28-42 20-18-34 0-42z" /><path d="M-10 336C50 356 90 330 130 300S190 262 210 262M-10 360C60 380 110 350 144 322S196 288 210 288" /></g>
      <path className="mk-path" d="M100 206L48 128M100 206L156 104M100 206L150 284M48 128L156 104L150 284" />
      <g className="mk-men">{([[48, 128], [156, 104], [150, 284]] as P[]).map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="11" /><circle cx={x} cy={y} r="5" /></g>)}</g><circle className="mk-me" cx="100" cy="206" r="26" /><circle cx="100" cy="206" r="9" fill="#fff" /><circle cx="100" cy="206" r="5.500" fill="#2a5fe0" />
      <g className="ui" transform="translate(0 372)"><rect x="32" y="-12" width="28" height="24" rx="4" /><path d="M35 8l8-10 6 7 4-4 5 7M91-11l20 11-20 11zM142 0h24M154-12v24" /></g>
    </svg></Phone></div>
  </div>
);
const ART = [Vehicles, Xray, Field];

export function Markets() {
  const [now, setNow] = useState(0), ref = useRef<HTMLUListElement>(null);
  // The drawings only move while they can be seen.
  useEffect(() => { const el = ref.current!, io = new IntersectionObserver(([e]) => { if (e.isIntersecting) el.dataset.seen = ''; else delete el.dataset.seen; }); io.observe(el); return () => io.disconnect(); }, []);
  // A finger first chooses, then follows the link.
  const tap = (i: number) => (e: MouseEvent) => { if (i !== now && !finePointer() && matchMedia('(min-width: 64rem)').matches) { e.preventDefault(); setNow(i); } };
  return (
    <ul ref={ref} className="mk">{HOME.markets.items.map((m, i) => { const Art = ART[i]; return (
      <li key={m.id} className="mk__i" data-now={i === now || undefined}>
        <h3><a href={`/markets/#${m.id}`} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setNow(i); }} onFocus={(e) => { if (e.target.matches(':focus-visible')) setNow(i); }} onClick={tap(i)}>{m.name}<Arrow /></a></h3>
        <p>{m.text}</p>
        <div className="mk__art" aria-hidden="true"><Art /></div>
      </li>
    ); })}</ul>
  );
}
