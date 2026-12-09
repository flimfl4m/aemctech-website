// The drawings for Markets, the home page's markets and Software. Abstract views only: no invented names, places or readings.
// live: draws itself once as it comes in (or when live becomes true), then runs its signal while it is on screen. Without it: a finished, still drawing.
import { useId, useRef, type CSSProperties, type ReactNode } from 'react';
import { mini640 } from '../assets/img/parts';
import { Cable, Module } from './Flcos';
import { camera, type Pt } from './iso';
import { useLive } from './pose';
import { monocular } from './Scope';
import { software } from './Small';
import { Tag } from './things';

export interface ArtProps { live?: boolean; className?: string }
export const useIds = () => `d${useId().replace(/\W/g, '')}`;
function Art({ live, className = '', label, children }: ArtProps & { label?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), at = useLive(ref, live);
  return <div ref={ref} className={`art ${className}`} data-live={at} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{children}</div>;
}

// ---------------------------------------------------------------- automotive and marine: a car and a boat, seen through, each with its bus. The same two as on the home page.
interface Node { /** where it stands on the bus */ x: number; /** how far above (-) or below the bus */ up: number; /** its name is above the drawing; below it without this */ top?: boolean; name: string }
const CAR = 'M66 204C60 164 70 134 100 123L206 106C262 54 332 20 420 20C502 20 556 54 606 102L716 122C764 132 786 160 786 198C786 216 778 226 762 227L705 228A65 65 0 0 0 575 228L270 228A65 65 0 0 0 140 228L92 228C76 227 69 220 66 204Z';
const Wheel = ({ x, id }: { x: number; id: string }) => <g><circle cx={x} cy="230" r="54" fill="#050a1c" stroke={`url(#${id}r)`} /><circle cx={x} cy="230" r="35" fill={`url(#${id}h)`} stroke="#9dbbff" strokeOpacity="0.5" />{[0, 72, 144, 216, 288].map((a) => <path key={a} d={`M${x} 223V199`} transform={`rotate(${a} ${x} 230)`} stroke="#c9d8ff" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" />)}<circle cx={x} cy="230" r="6" fill="#dbe6ff" /></g>;
/** A craft 900 by h, with its names in a row above and a row below: real text that finds room at every width. */
const Craft = ({ title, nodes, id, h, up = 0, y, to, children, front }: { title: string; nodes: Node[]; id: string; h: number; /** room above the drawing */ up?: number; /** the height of the bus */ y: number; to: [number, number]; children: ReactNode; front?: ReactNode }) => {
  const names = (top: boolean) => nodes.filter((n) => !!n.top === top).map((n) => <span key={n.x} style={{ left: `${n.x / 9}%` }}>{n.name}</span>);
  return (
    <div className="craft">
      <p className="craft__t">{title}</p>
      {nodes.some((n) => n.top) && <p className="craft__n">{names(true)}</p>}
      <svg viewBox={`0 ${-up} 900 ${h + up}`}>
        <defs>
          <linearGradient id={`${id}r`} x1="0" y1="0" x2="0.5" y2="1"><stop stopColor="#fff" /><stop offset="0.45" stopColor="#9dbbff" stopOpacity="0.75" /><stop offset="1" stopColor="#5f83e6" stopOpacity="0.4" /></linearGradient><linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fb0ff" stopOpacity="0.46" /><stop offset="0.4" stopColor="#3f66cf" stopOpacity="0.3" /><stop offset="1" stopColor="#152c6c" stopOpacity="0.55" /></linearGradient><linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e3ecff" stopOpacity="0.5" /><stop offset="0.5" stopColor="#7ea2fa" stopOpacity="0.18" /><stop offset="1" stopColor="#7ea2fa" stopOpacity="0.05" /></linearGradient>
          <radialGradient id={`${id}h`}><stop stopColor="#2b4690" /><stop offset="1" stopColor="#0d1a42" /></radialGradient><radialGradient id={`${id}f`}><stop stopColor="#4f7df0" stopOpacity="0.55" /><stop offset="1" stopColor="#4f7df0" stopOpacity="0" /></radialGradient><linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4f7df0" stopOpacity="0.5" /><stop offset="1" stopColor="#4f7df0" stopOpacity="0" /></linearGradient><linearGradient id={`${id}l`}><stop stopColor="#dbe6ff" stopOpacity="0.5" /><stop offset="0.5" stopColor="#dbe6ff" stopOpacity="0.14" /><stop offset="1" stopColor="#dbe6ff" stopOpacity="0" /></linearGradient>
        </defs>
        <g className="hull" style={{ fill: `url(#${id}b)`, stroke: `url(#${id}r)` }}>{children}</g>
        <path className="bus" pathLength={1} d={`M${to[0]} ${y}H${to[1]}`} /><path className="run run--bus" pathLength={1} d={`M${to[0]} ${y}H${to[1]}`} />
        {nodes.map((n, i) => <g key={n.x} className="node" style={{ '--i': i } as CSSProperties}><path className="drop" d={`M${n.x} ${y + n.up}V${n.top ? -up : h}`} /><path className="node__w" d={`M${n.x} ${y}V${y + n.up}`} /><circle className="node__h" cx={n.x} cy={y + n.up} r="22" /><circle className="node__c" cx={n.x} cy={y + n.up} r="9" /></g>)}
        {front}
      </svg>
      <p className="craft__n">{names(false)}</p>
    </div>
  );
};
const SEA = 'M-20 248C20 236 60 236 120 248S280 260 340 248S440 236 500 248S600 260 660 248S760 236 820 248S900 260 960 248';
export function BusArt(p: ArtProps) {
  const id = useIds(), a = `${id}a`, m = `${id}m`;
  return (
    <Art {...p} className={`art--bus ${p.className ?? ''}`} label="Illustration: a car with a bus that joins its engine control unit, sensors, navigation and entertainment, and a boat whose temperature, speed and navigation are joined over NMEA.">
      <Craft id={a} h={296} y={174} title="Automotive" to={[100, 752]} nodes={[{ x: 272, up: -44, top: true, name: 'Entertainment' }, { x: 440, up: 26, name: 'Navigation' }, { x: 680, up: -26, top: true, name: 'Engine control unit' }, { x: 736, up: 22, name: 'Sensors' }]}>
        <ellipse cx="426" cy="284" rx="430" ry="24" fill={`url(#${a}f)`} stroke="none" /><path d="M779 176L900 128V262L772 196Z" fill={`url(#${a}l)`} stroke="none" />
        <path d={CAR} /><path fill={`url(#${a}p)`} stroke="none" d="M236 104C284 64 340 41 404 38V104ZM420 38C492 39 534 64 576 104H420Z" /><path className="seam" d="M104 134C260 112 560 112 752 144" /><path className="seam" d="M412 32V222" /><path d="M742 150C764 156 776 168 779 182L746 174Z" fill="#fff" stroke="none" opacity="0.9" /><Wheel x={205} id={a} /><Wheel x={640} id={a} />
      </Craft>
      <Craft id={m} h={300} up={26} y={200} title="Marine, over NMEA" to={[196, 750]} nodes={[{ x: 250, up: 24, name: 'Temperature' }, { x: 560, up: 24, name: 'Speed' }, { x: 449, up: -126, top: true, name: 'Navigation' }]} front={<><defs><linearGradient id={`${m}e`}><stop stopColor="#fff" stopOpacity="0" /><stop offset="0.16" stopColor="#fff" /><stop offset="0.84" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient><mask id={`${m}k`} maskUnits="userSpaceOnUse" x="0" y="220" width="900" height="90"><path fill={`url(#${m}e)`} d="M0 220H900V310H0Z" /></mask></defs><g mask={`url(#${m}k)`}><path fill={`url(#${m}s)`} d={`${SEA}V300H-20Z`} /><path className="wave" d={SEA} /></g></>}>
        <path d="M428 53L438 16H458L466 53Z" /><ellipse cx="449" cy="12" rx="30" ry="9" /><path d="M330 97L356 56L500 53L546 92Z" /><path d="M232 157L286 98L574 92C626 100 676 120 720 138Z" /><path d="M118 162L868 132C838 192 786 238 726 262L176 262C142 240 122 202 118 162Z" />
        <path fill={`url(#${m}p)`} stroke="none" d="M372 65L492 63L520 85L360 87ZM300 107L400 104V144L264 147ZM412 104L508 102V140L412 143ZM520 102L572 101C608 107 640 118 668 130L520 139Z" /><path className="seam" d="M122 176L858 146" />
      </Craft>
    </Art>
  );
}

// ---------------------------------------------------------------- medical imaging: x-rays, a detector panel, the picture of a hand
/** A bone from a to b: wide at both ends, slim between. */
const bone = ([a, b]: Pt, [c, d]: Pt, w: number) => { const l = Math.hypot(c - a, d - b), u = (c - a) / l, v = (d - b) / l, at = (t: number, s: number) => `${(a + u * l * t - v * w * s).toFixed(1)} ${(b + v * l * t + u * w * s).toFixed(1)}`; return `M${at(0.02, 0.36)}C${at(0.14, 0.62)} ${at(0.22, 0.28)} ${at(0.5, 0.27)}S${at(0.86, 0.56)} ${at(0.98, 0.34)}Q${at(1.05, 0)} ${at(0.98, -0.34)}C${at(0.86, -0.56)} ${at(0.78, -0.27)} ${at(0.5, -0.27)}S${at(0.14, -0.62)} ${at(0.02, -0.36)}Q${at(-0.05, 0)} ${at(0.02, 0.36)}Z`; };
const RAYS: Pt[][] = [[[150, 408], [99, 353], [93, 342], [60, 296], [54, 286], [35, 252]], [[170, 384], [139, 276], [135, 262], [116, 190], [114, 180], [104, 135], [102, 126], [96, 96]], [[195, 379], [190, 263], [189, 248], [186, 168], [186, 157], [185, 106], [185, 97], [184, 63]], [[221, 382], [241, 273], [245, 258], [263, 184], [265, 174], [276, 126], [278, 117], [285, 86]], [[244, 392], [285, 297], [291, 284], [318, 226], [322, 217], [337, 184], [340, 175], [351, 150]]];
const BONES = RAYS.flatMap((r, f) => r.flatMap((p, i) => (i % 2 ? [] : [bone(p, r[i + 1], [27, 22, 18, 14][i / 2] * (f === 0 ? 1.1 : f === 4 ? 0.86 : 1))]))).concat(bone([178, 462], [166, 580], 46), bone([234, 464], [246, 580], 32)).join('');
const WRIST = [[163, 418, 15, 12], [186, 404, 13, 11], [209, 404, 13, 13], [233, 412, 13, 12], [170, 442, 17, 12], [200, 438, 15, 13], [227, 438, 13, 12]];
export function XrayArt(p: ArtProps) {
  const id = useIds(), u = (n: string) => `url(#${id}${n})`;
  return (
    <Art {...p} className={`art--xray ${p.className ?? ''}`} label="Illustration: x-rays travel to a detector panel, which produces an image plane with the picture of a hand.">
      <svg viewBox="0 -46 900 686">
        <defs>
          <linearGradient id={`${id}ray`} x1="0" y1="0" x2="1" y2="0.3"><stop style={{ stopColor: 'var(--ray)' }} stopOpacity="0.62" /><stop offset="0.5" style={{ stopColor: 'var(--ray)' }} stopOpacity="0.3" /><stop offset="1" style={{ stopColor: 'var(--ray)' }} stopOpacity="0.1" /></linearGradient>
          <linearGradient id={`${id}metal`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#eef3ff" /><stop offset="0.22" stopColor="#8494bd" /><stop offset="0.55" stopColor="#333f64" /><stop offset="0.86" stopColor="#18203c" /><stop offset="1" stopColor="#6d83c4" /></linearGradient><linearGradient id={`${id}tube`}><stop stopColor="#7f95d6" /><stop offset="0.14" stopColor="#dfe8ff" /><stop offset="0.34" stopColor="#8494bd" /><stop offset="0.66" stopColor="#2d3960" /><stop offset="0.92" stopColor="#141b36" /><stop offset="1" stopColor="#5a70b4" /></linearGradient><linearGradient id={`${id}case`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#dfe8ff" /><stop offset="0.1" stopColor="#7b8cbb" /><stop offset="0.4" stopColor="#1c2547" /><stop offset="1" stopColor="#4c62a4" /></linearGradient>
          <radialGradient id={`${id}film`} cx="0.5" cy="0.46" r="0.75"><stop stopColor="#17306e" /><stop offset="1" stopColor="#060b1e" /></radialGradient><linearGradient id={`${id}bone`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#a9c1f8" /></linearGradient><linearGradient id={`${id}scan`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8fb0ff" stopOpacity="0" /><stop offset="1" stopColor="#bcd0ff" stopOpacity="0.5" /></linearGradient><clipPath id={`${id}k`}><rect x="22" y="22" width="396" height="516" rx="10" /></clipPath><radialGradient id={`${id}sh`}><stop offset="0.2" stopColor="#0a1830" stopOpacity="0.42" /><stop offset="1" stopColor="#0a1830" stopOpacity="0" /></radialGradient>
        </defs>
        <ellipse cx="640" cy="604" rx="280" ry="28" fill={u('sh')} />
        <g transform="translate(14 96) rotate(14)"><path className="cord" d="M92-66C92-120 44-128 20-196S-32-320-60-420L-260-1100M108-66C108-112 78-128 56-200S4-330-20-428L-220-1108" /><path d="M140 2H214V102H140Z" fill={u('metal')} /><path className="groove" d="M150 2V102M164 2V102" /><circle cx="189" cy="52" r="13" fill="#0c1533" stroke="#9dbbff" strokeOpacity="0.5" strokeWidth="2" /><path d="M189 43V52" stroke="#dbe6ff" strokeWidth="2.500" strokeLinecap="round" /><path d="M214 8h20v88h-20z" fill={u('metal')} /><rect x="40" y="-74" width="106" height="252" rx="38" fill={u('tube')} /><path className="groove" d="M40-24H146M40-14H146M40 118H146M40 128H146" /></g>
        <path fill={u('ray')} d="M240 170L424 92L424 612L220 246Z" /><g>{[0, 1, 2, 3, 4].map((i) => <path key={i} className="flow" d={`M${236 - i * 3.6} ${178 + i * 15}L424 ${140 + i * 106}`} />)}</g>
        <g transform="translate(424 60) skewY(-5)"><rect width="440" height="560" rx="28" fill={u('case')} /><rect x="6" y="6" width="428" height="548" rx="23" fill="#050917" />
          <g clipPath={u('k')}><rect x="22" y="22" width="396" height="516" fill={u('film')} />
            <g transform="translate(26 -6)"><g className="skin">{RAYS.map((r, i) => <path key={i} strokeWidth={[46, 45, 46, 44, 38][i]} d={`M${r.join('L')}`} />)}<path strokeWidth="30" fill="#7ea2fa" d="M150 410L140 290L190 275L240 285L284 310L250 420L246 560H166Z" /></g><g fill={u('bone')}><path d={BONES} />{WRIST.map(([x, y, a, b]) => <ellipse key={x} cx={x} cy={y} rx={a} ry={b} opacity="0.86" />)}</g></g>
            <rect className="cover" x="22" y="22" width="396" height="516" fill={u('film')} /><g className="scan"><path fill={u('scan')} d="M22-118H418V22H22Z" /><path d="M22 22H418" stroke="#fff" strokeWidth="2.500" /></g>
          </g><path fill="#dbe6ff" opacity="0.06" d="M22 22H230L90 538H22Z" />
        </g>
        <path className="drop" d="M372 560H424M650 -14V36" /><path className="drop drop--in" d="M424 560H431M650 40V92" /><circle className="drop__d" cx="431" cy="560" r="5" /><circle className="drop__d" cx="650" cy="92" r="5" />
      </svg>
      <Tag x={72.2} y={3} className="tag-l--up">Image plane</Tag><Tag x={40.4} y={88.3} className="tag-l--end">Detector panel</Tag>
    </Art>
  );
}

// ---------------------------------------------------------------- outdoor: a thermal scope linked to a phone with a map
const MEN = [[48, 128], [156, 104], [150, 284]], DO = ['Save images', 'Stream video', 'Remote control'];
/** What the app can do: a picture, a film, a pair of sliders; 24 by 24. */
const ICONS = ['M3.500 5h17v14h-17zM4 17l5.500-6.500 4 4.500 2.500-2.500L20 17', 'M7 4.500l12 7.500-12 7.500z', 'M3 8h7M16 8h5M3 16h3M12 16h9M13 5.200a2.800 2.800 0 1 1 0 5.600a2.800 2.800 0 1 1 0-5.600M9 13.200a2.800 2.800 0 1 1 0 5.600a2.800 2.800 0 1 1 0-5.600'];
/** photo: the owner's own picture of the 640-Mini. Without it the scope is drawn. */
export function FieldArt({ photo = false, ...p }: ArtProps & { photo?: boolean }) {
  const id = useIds();
  return (
    <Art {...p} className={`art--field${photo ? ' has-photo' : ''} ${p.className ?? ''}`} label="Illustration: a thermal scope linked to a phone that shows a map with several dots. The phone can save images, stream video and control the camera remotely.">
      {photo && <picture className="field__pic"><source type="image/avif" srcSet={mini640.avif} sizes="(min-width: 64rem) 36vw, 60vw" /><img className="cut" src={mini640.src} srcSet={mini640.webp} sizes="(min-width: 64rem) 36vw, 60vw" width={mini640.width} height={mini640.height} alt="" loading="lazy" /></picture>}
      <svg viewBox="0 0 1000 640">
        <defs><linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f4f7fd" /><stop offset="0.3" stopColor="#8b99b8" /><stop offset="0.62" stopColor="#3a4561" /><stop offset="1" stopColor="#aebbd4" /></linearGradient><radialGradient id={`${id}g`} cx="0.5" cy="0.42" r="0.8"><stop stopColor="#25488f" /><stop offset="1" stopColor="#0b1638" /></radialGradient><radialGradient id={`${id}sh`}><stop offset="0.2" stopColor="#0a1830" stopOpacity="0.45" /><stop offset="1" stopColor="#0a1830" stopOpacity="0" /></radialGradient><clipPath id={`${id}s`}><rect width="200" height="420" rx="25" /></clipPath></defs>
        {!photo && <g transform="translate(-118 34) scale(.82)"><monocular.View k={0} step="" volt={false} id={id} on={0} q={{}} /></g>}
        <g className="arcs">{[0, 1, 2].map((i) => <path key={i} className="arc" style={{ '--i': i } as CSSProperties} d={`M${606 + i * 22} ${300 - i * 26}q${15 + i * 10} ${26 + i * 26} 0 ${52 + i * 52}`} />)}</g>
        <ellipse cx="836" cy="622" rx="180" ry="18" fill={`url(#${id}sh)`} /><rect x="983" y="150" width="6" height="86" rx="3" fill="#5b6785" /><rect x="687" y="8" width="298" height="612" rx="50" fill={`url(#${id}m)`} /><rect x="691" y="12" width="290" height="604" rx="46" fill="#04070f" />
        <g transform="translate(702 23) scale(1.34 1.386)"><g clipPath={`url(#${id}s)`}>
          <path fill={`url(#${id}g)`} d="M0 0h200v420H0z" /><path className="hills" d="M-10 96C30 60 70 70 92 104S150 150 210 118M-10 124C30 92 62 98 84 128S150 182 210 148M-10 152C24 128 54 128 76 154S150 214 210 180M-10 182C20 164 46 160 68 182S140 246 210 214M128 18c32-6 62 12 56 36s-52 24-70 8-12-40 14-44zM134 30c20-4 40 8 36 22s-32 14-44 4-8-24 8-26zM36 236c30-12 66 4 66 36s-40 46-68 34-30-58 2-70zM42 252c18-8 42 2 42 22s-26 28-42 20-18-34 0-42zM-10 336C50 356 90 330 130 300S190 262 210 262M-10 360C60 380 110 350 144 322S196 288 210 288" />
          <path className="path-l" d="M100 206L48 128M100 206L156 104M100 206L150 284M48 128L156 104L150 284" />
          {MEN.map(([x, y], i) => <g key={x} className="blip" style={{ '--i': i } as CSSProperties}><circle className="blip__h" cx={x} cy={y} r="13" /><circle className="blip__c" cx={x} cy={y} r="6" /></g>)}<circle className="me__h" cx="100" cy="206" r="20" /><circle className="me" cx="100" cy="206" r="8.500" />
          <path fill="#dbe6ff" opacity="0.05" d="M0 0h120L30 420H0z" />
        </g><g className="keys">{ICONS.map((d, i) => <g key={d} transform={`translate(${14 + i * 60} 352)`}><rect width="52" height="50" rx="14" /><path transform="translate(12 11) scale(1.170)" d={d} /></g>)}</g></g>
      </svg>
      <ul className="field__do">{DO.map((t, i) => <li key={t}><svg viewBox="0 0 24 24"><path d={ICONS[i]} /></svg>{t}</li>)}</ul>
    </Art>
  );
}

/** Software: from the chip to the phone to the cloud. */
export const SoftwareArt = (p: ArtProps) => { const id = useIds(); return <Art {...p} className={`art--soft ${p.className ?? ''}`}><svg viewBox={`0 0 ${software.w} ${software.h}`}><software.View k={1} step="" volt={false} id={id} on={0} q={{}} /></svg></Art>; };
/** The FL1401 module by itself, for the head of the FLCOS page. */
const big = camera(36, 396, 424);
export const ModuleArt = () => { const id = useIds(); return <div className="art art--module" role="img" aria-label="Drawing of the FL1401 display module with its flat cable"><svg viewBox="0 0 800 800"><defs><radialGradient id={`${id}sh`}><stop offset="0" stopColor="#0a1830" stopOpacity="0.5" /><stop offset="1" stopColor="#0a1830" stopOpacity="0" /></radialGradient></defs><ellipse cx="420" cy="560" rx="400" ry="120" fill={`url(#${id}sh)`} /><Module c={big} id={id} /><Cable c={big} id={id} /></svg></div>; };
