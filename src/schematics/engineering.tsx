// The two drawings of the Engineering page that act out the point being read: a connected device, and an app on a phone. `now` is the point, from 1; 0 is the finished drawing at rest.
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useIds } from './art';
import { camera, path, type Pt } from './iso';
import { Grad } from './kit';
import { useLive } from './pose';
import { Block, OnFront, OnTop, ring, round, route, Shade, ShadeDef, StandingCloud, StandingPhone, Upright } from './solid';
import { Link, Tag } from './things';

export interface PointProps { now?: number }
function Frame({ now = 0, name, live = false, children }: PointProps & { name: string; live?: boolean; children: ReactNode }) { const ref = useRef<HTMLDivElement>(null), at = useLive(ref, live); return <div ref={ref} className={`art art--${name}`} data-now={now} data-live={at} aria-hidden="true">{children}</div>; }

/** The room of the connected device: an open housing with its board at the left, a phone at the right, the cloud above them. */
const c = camera(43, 152, 774), W = 1000, H = 800, TOP = 1, LID = 2.05, CLOUD_Z = 9.3;
const pin = (x: number, y: number, z: number) => { const [u, v] = c(x, y, z); return { x: (u / W) * 100, y: (v / H) * 100 }; }, put = (x: number, y: number, z: number) => `translate(${c(x, y, z).map((v) => v.toFixed(1)).join(' ')})`;
const UP = route(c, [[9.45, 5.75, 1.2], [9.45, 5.75, CLOUD_Z + 0.75]]), OVER = route(c, [[14.3, 4, 11.8], [17, 4, 11.8], [17, -3.7, 11.8], [17, -3.7, 9.9]], 30), ALONG = route(c, [[11, 1.6, 0], [12.9, 1.6, 0], [12.9, -3.2, 0], [14.6, -3.2, 0]], 20);
const RADIO = round(8.6, 4.8, 10.2, 6.5, 0.14), CPU = round(5.1, 3.5, 7.9, 6.2, 0.16), CELL = round(0.95, 0.95, 4.5, 2.5, 0.5), RAM1 = round(5.2, 1.1, 6.8, 2.4, 0.1), RAM2 = round(7.2, 1.1, 8.8, 2.4, 0.1);
/** A part of the board: where it stands, how high it is, how far it rises when the hardware is spoken of. */
const Hw = ({ plan, h, up, fill, dark, light, children, name = '' }: { plan: Pt[]; h: number; up: number; fill: string; dark: string; light: string; children?: ReactNode; name?: string }) => <g className={`hw ${name}`} style={{ '--up': up } as CSSProperties}><Block c={c} plan={plan} z0={TOP} z1={TOP + h} fill={fill} dark={dark} light={light}>{children}</Block></g>;

export function ConnectedArt({ now = 0 }: PointProps) {
  const id = useIds(), on = (...n: number[]) => (n.includes(now) ? ' is-on' : '');
  return (
    <Frame now={now} name="connected" live>
      <svg viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <ShadeDef id={id} /><Grad id={`${id}pcb`} x2={1} y2={1} stops={[[0, '#2f9d70'], [0.55, '#15704b'], [1, '#0d5237']]} /><Grad id={`${id}case`} x2={1} y2={1} stops={[[0, '#ffffff'], [1, '#d3dded']]} /><Grad id={`${id}can`} x2={1} y2={1} stops={[[0, '#f6f9ff'], [0.5, '#b9c5dc'], [1, '#e6ecf7']]} /><Grad id={`${id}ic`} x2={1} y2={1} stops={[[0, '#39445f'], [1, '#141a28']]} /><Grad id={`${id}beam`} stops={[[0, '#2b5fe0', 0.42], [1, '#2b5fe0', 0.08]]} />
          <radialGradient id={`${id}eye`} cx="0.36" cy="0.32" r="0.8"><stop offset="0" stopColor="#b7cdff" /><stop offset="0.28" stopColor="#4d7bea" /><stop offset="0.62" stopColor="#1c2f72" /><stop offset="1" stopColor="#060a18" /></radialGradient>
        </defs>
        <Shade c={c} id={id} x0={-1.8} x1={13} y0={-1.9} y1={9.2} /><Shade c={c} id={id} x0={12.8} x1={21.2} y0={-5.4} y1={-1.6} o={0.9} />
        <Link className={`way${on(3)}`} d={ALONG} i={2} back />
        <Block c={c} plan={round(0, 0, 11, 7.6, 0.95)} z0={0} z1={TOP} fill={`url(#${id}case)`} dark="#8d9dbd" light="#f4f7fd" />
        <path d={path(round(0.42, 0.42, 10.58, 7.18, 0.62).map(([x, y]) => c(x, y, TOP)))} fill="#0b3d29" /><path d={path(round(0.56, 0.42, 10.58, 7.04, 0.6).map(([x, y]) => c(x, y, TOP)))} fill={`url(#${id}pcb)`} />
        <OnTop c={c} x0={0} x1={11} y0={0} y1={7.6} z={TOP} w={1100} h={760}><path className="trace" d="M430 200h80M430 230h80M430 260h50v30M790 180h40v-28h40M790 300h100v-30M560 420v100M600 420v100M640 420v44h60v56M430 600h60v-60h30M860 540h60M860 570h60M790 340h60v180" />{[[96, 88], [1004, 88], [96, 672], [1004, 672]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="30" fill="#d8b25a" /><circle cx={x} cy={y} r="15" fill="#0b3d29" /></g>)}</OnTop>
        <path className="hw__at" d={[ring(2.75, 4.95, 1.6), RADIO, CPU, CELL, RAM1, RAM2].map((q) => path(q.map(([x, y]) => c(x, y, TOP)))).join('')} />
        {/* The line to the cloud starts under the radio and ends behind the cloud. */}
        <g className={`rise${on(3, 6)}`}><Link className="way" d={UP} /></g>
        <g className="cloud"><StandingCloud c={c} id={id} x0={4.2} y={4} z={CLOUD_Z} w={10.6}><g className="bars">{[13, 22, 17, 29, 24].map((h, i) => <rect key={i} style={{ '--i': i } as CSSProperties} x={26 + i * 10} y={48 - h} width="6.600" height={h} rx="1.600" />)}</g></StandingCloud></g>
        <Hw plan={RADIO} h={0.55} up={40} fill={`url(#${id}can)`} dark="#6d7b99" light="#e8edf8"><OnTop c={c} x0={8.6} x1={10.2} y0={4.8} y1={6.5} z={TOP + 0.55} w={100} h={100}><path className="wifi" d="M20 52a42 42 0 0 1 60 0M34 66a23 23 0 0 1 32 0" /><circle cx="50" cy="80" r="6" fill="#0a1830" /></OnTop></Hw>
        <Hw name="hw--cpu" plan={CPU} h={0.42} up={96} fill={`url(#${id}ic)`} dark="#05070d" light="#59647f"><OnTop c={c} x0={5.1} x1={7.9} y0={3.5} y1={6.2} z={TOP + 0.42} w={100} h={100}><rect className="die" x="26" y="26" width="48" height="48" rx="5" /><circle cx="12" cy="88" r="4" fill="#8794b3" /></OnTop></Hw>
        <Hw plan={CELL} h={0.85} up={44} fill={`url(#${id}can)`} dark="#6d7b99" light="#f1f5fc"><OnTop c={c} x0={0.95} x1={4.5} y0={0.95} y1={2.5} z={TOP + 0.85} w={230} h={100}><path className="wifi" d="M34 50h28M48 36v28M168 50h28" /></OnTop></Hw>
        <Hw plan={RAM1} h={0.34} up={58} fill={`url(#${id}ic)`} dark="#05070d" light="#59647f" /><Hw plan={RAM2} h={0.34} up={66} fill={`url(#${id}ic)`} dark="#05070d" light="#59647f" />
        <g className={`lid${on(8)}`}><Block c={c} plan={round(0, 0, 11, 7.6, 0.95)} z0={TOP} z1={LID} fill={`url(#${id}case)`} dark="#8d9dbd" light="#f4f7fd" /><OnTop c={c} x0={0} x1={11} y0={0} y1={7.6} z={LID} w={1100} h={760}><path className="slots" d="M620 560h330M620 600h330M620 640h330" /></OnTop></g>
        <g className="hw" style={{ '--up': 84 } as CSSProperties}><Block c={c} plan={ring(2.75, 4.95, 1.62)} z0={TOP} z1={LID + 0.2} fill="#1c2335" dark="#0a0e18" light="#4a5570" /><Block c={c} plan={ring(2.75, 4.95, 1.36)} z0={LID + 0.2} z1={LID + 0.75} fill="#0d121e" dark="#0a0e18" light="#4a5570"><OnTop c={c} x0={1.39} x1={4.11} y0={3.59} y1={6.31} z={LID + 0.75} w={100} h={100}><circle cx="50" cy="50" r="38" fill={`url(#${id}eye)`} /><ellipse cx="38" cy="34" rx="13" ry="7" fill="#fff" opacity="0.5" transform="rotate(-30 38 34)" /></OnTop></Block></g>
        <g className={`code${on(2)}`}><path fill={`url(#${id}beam)`} d={path([c(3.6, 4.6, 4.3), c(10.4, 4.6, 4.3), c(7.9, 4.6, 1.5), c(5.1, 4.6, 1.5)])} /><Upright c={c} front={round(3.6, 4.2, 10.4, 8.4, 0.32)} y={4.6} deep={0.3} fill="#0a1431" dark="#33415f" light="#b9c8ea" /><OnFront c={c} x0={3.6} x1={10.4} z0={4.2} z1={8.4} y={4.6} w={340} h={210}><path pathLength={1} d="M34 46h92M62 84h120M62 122h74M34 160h40" /><path className="two" pathLength={1} d="M146 46h110M202 84h86M156 122h104" /><rect className="caret" x="94" y="148" width="14" height="26" /></OnFront></g>
        <g className={`rise${on(3, 6)}`}><Link className="way" d={OVER} i={1} /></g>
        <g className="phone"><StandingPhone c={c} id={id} x0={14.7} y={-4}><g className="ui"><circle cx="100" cy="126" r="56" /><path d="M100 88v38l26 18" /><rect x="30" y="222" width="140" height="12" rx="6" /><rect className="lvl" x="30" y="222" width="140" height="12" rx="6" /><circle className="knob" cx="62" cy="228" r="17" /><rect className="tog" x="30" y="272" width="72" height="38" rx="19" /><circle className="dot" cx="49" cy="291" r="14" /><rect className="go-b" x="30" y="340" width="140" height="48" rx="15" /></g></StandingPhone></g>
        <g className={`ports${on(6)}`}><circle cx={c(8.67, 4, CLOUD_Z)[0]} cy={c(8.67, 4, CLOUD_Z)[1]} r="13" /><circle cx={c(14.3, 4, 11.8)[0]} cy={c(14.3, 4, 11.8)[1]} r="13" /></g>
        <g transform={put(9.45, 5.75, 4.45)}><g className={`lock${now > 0 && now < 4 ? ' is-off' : ''}${on(4)}`}><circle r="40" /><path className="lock__s" d="M-11 -3v-10a11 11 0 0 1 22 0v10" /><rect x="-18" y="-3" width="36" height="26" rx="5" /></g></g>
        <g transform={put(10.2, 0.2, LID + 0.6)}><g className={`check${on(8)}`}><circle r="46" /><path d="M-19 1l13 14 27-30" /></g></g>
      </svg>
      {/* On a smaller drawing the names keep clear of the bodies (drawings.css): MQTT where the lock stands, HTTP on the floor below the turn to the phone. */}
      <div className={`names${on(3)}`}><Tag {...pin(9.45, 5.75, 7.05)} small={pin(9.45, 5.75, 4.45)}>MQTT</Tag><Tag {...pin(17, 0.2, 11.8)}>CoAP</Tag><Tag {...pin(12.9, -0.9, 0)} small={pin(11.1, -4.2, 0)} className="tag-l--http">HTTP</Tag></div>
    </Frame>
  );
}

const Row = ({ y, i }: { y: number; i: number }) => <g className="row" style={{ '--i': i } as CSSProperties}><rect className="card" x="370" y={y} width="260" height="76" rx="18" /><circle className={`ic ic--${i}`} cx="412" cy={y + 38} r="21" /><rect className="ln ln--a" x="448" y={y + 22} width={[120, 96, 132][i]} height="12" rx="6" /><rect className="ln" x="448" y={y + 44} width={[150, 138, 104][i]} height="9" rx="4.500" /></g>;
export function MobileArt({ now = 0 }: PointProps) {
  const id = useIds();
  return (
    <Frame now={now} name="mobile">
      <svg viewBox="0 0 1000 800">
        <defs><linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8fb2ff" /><stop offset="0.55" stopColor="#2b5fe0" /><stop offset="1" stopColor="#14307a" /></linearGradient><linearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a2c86" /><stop offset="0.5" stopColor="#db4a5b" /><stop offset="1" stopColor="#f8a800" /></linearGradient><linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f4f7fd" /><stop offset="0.3" stopColor="#8b99b8" /><stop offset="0.62" stopColor="#4a5673" /><stop offset="1" stopColor="#c6d1e6" /></linearGradient><radialGradient id={`${id}s`}><stop offset="0.2" stopColor="#0a1830" stopOpacity="0.5" /><stop offset="1" stopColor="#0a1830" stopOpacity="0" /></radialGradient><marker id={`${id}a`} viewBox="-12 -12 24 24" markerWidth="60" markerHeight="60" markerUnits="userSpaceOnUse" orient="auto"><path d="M-9-9L0 0L-9 9" fill="none" stroke="#0a1830" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></marker><clipPath id={`${id}c`}><rect x="348" y="38" width="304" height="724" rx="44" /></clipPath></defs>
        {/* 3: the same layout on a tablet */}
        <g className="at at--3"><ellipse cx="500" cy="716" rx="470" ry="26" fill={`url(#${id}s)`} /><rect x="26" y="146" width="948" height="568" rx="48" fill={`url(#${id}m)`} /><rect className="bezel" x="30" y="150" width="940" height="560" rx="44" /><rect className="paper-s" x="54" y="174" width="892" height="512" rx="24" /><rect x="82" y="204" width="236" height="250" rx="20" fill={`url(#${id}p)`} /><rect x="682" y="204" width="236" height="250" rx="20" fill={`url(#${id}p)`} /><g className="soft"><rect x="82" y="478" width="236" height="76" rx="18" /><rect x="82" y="572" width="236" height="76" rx="18" /><rect x="682" y="478" width="236" height="76" rx="18" /><rect x="682" y="572" width="236" height="76" rx="18" /></g></g>
        {/* 7: a second phone with the other platform's ways */}
        <g className="phone-b at at--7"><ellipse cx="725" cy="764" rx="210" ry="24" fill={`url(#${id}s)`} /><rect x="556" y="36" width="338" height="728" rx="38" fill={`url(#${id}m)`} /><rect className="bezel" x="560" y="40" width="330" height="720" rx="34" /><rect className="paper-s" x="574" y="54" width="302" height="692" rx="22" /><circle className="notch-d" cx="725" cy="78" r="9" /><rect x="594" y="112" width="262" height="196" rx="8" fill={`url(#${id}p)`} /><g className="soft">{[330, 422, 514].map((y) => <rect key={y} x="594" y={y} width="262" height="76" rx="8" />)}</g>{[330, 422, 514].map((y, i) => <g key={y}><rect className={`ic ic--${i}`} x="612" y={y + 17} width="42" height="42" rx="8" /><rect className="ln ln--a" x="672" y={y + 22} width={[120, 96, 132][i]} height="12" rx="6" /><rect className="ln" x="672" y={y + 44} width={[150, 138, 104][i]} height="9" rx="4.500" /></g>)}<rect x="772" y="604" width="74" height="74" rx="20" fill="#2b5fe0" /><path d="M809 624v34M792 641h34" stroke="#fff" strokeWidth="4" strokeLinecap="round" /><path d="M640 704l-16 12 16 12zM714 708h20v18h-20z" className="sys" /><circle className="sys" cx="800" cy="716" r="10" /></g>
        <g className="phone-a">
          <ellipse cx="500" cy="776" rx="215" ry="22" fill={`url(#${id}s)`} /><rect x="664" y="196" width="6" height="92" rx="3" fill="#5b6785" /><rect x="330" y="20" width="340" height="756" rx="60" fill={`url(#${id}m)`} /><rect className="bezel" x="334" y="24" width="332" height="748" rx="56" /><rect className="scr" x="348" y="38" width="304" height="724" rx="44" />
          <g clipPath={`url(#${id}c)`}><g className="roll">
            <rect className="pic" x="370" y="104" width="260" height="196" rx="22" fill={`url(#${id}p)`} /><rect className="pic pic--new" x="348" y="30" width="304" height="300" fill={`url(#${id}n)`} /><path className="hill" d="M370 274l66-72 46 46 40-34 108 70v-6a22 22 0 0 1-22 22H392a22 22 0 0 1-22-22z" /><circle className="sun" cx="574" cy="158" r="20" /><path className="cross" d="M372 106l256 192M628 106L372 298" />
            <Row y={322} i={0} /><Row y={414} i={1} /><Row y={506} i={2} />
          </g>
          <g className="foot-b"><rect className="scr" x="348" y="598" width="304" height="170" /><rect className="cta" x="370" y="612" width="260" height="62" rx="18" /><rect className="cta__t" x="450" y="637" width="100" height="12" rx="6" /><g className="tabs"><circle cx="412" cy="714" r="11" /><circle cx="470" cy="714" r="11" /><circle cx="530" cy="714" r="11" /><circle cx="588" cy="714" r="11" /></g></g></g>
          <path className="home-i" d="M452 748h96" /><rect className="isle" x="452" y="54" width="96" height="26" rx="13" />
        </g>
        {/* 1: colors and type; 2: the way through; 5: a finger; 6: focus; 8: smooth; 9: rounds of feedback */}
        <g className="at at--1 swatch">{['#0a1830', '#2b5fe0', '#8fb2ff', '#f8a800'].map((f, i) => <circle key={f} style={{ '--i': i } as CSSProperties} cx={i % 2 ? 222 : 130} cy={232 + i * 112} r="62" fill={f} />)}</g>
        <g className="at at--2 route"><path pathLength={1} d="M500 360C760 360 770 452 560 452S300 640 500 642" /><circle cx="500" cy="360" r="17" /><circle cx="560" cy="452" r="17" /><circle className="end" cx="500" cy="642" r="26" /><path className="tick" d="M488 642l9 10 17-20" /></g>
        <g className="at at--5 finger"><circle className="wave" cx="500" cy="643" r="60" /><circle cx="500" cy="643" r="34" /></g>
        <g className="at at--6 reader"><rect x="356" y="308" width="288" height="104" rx="24" /><path d="M700 344h18l24-20v72l-24-20h-18zM762 340a30 30 0 0 1 0 40M782 322a56 56 0 0 1 0 76" /></g>
        <g className="at at--8 gauge"><path className="gauge__b" d="M744 470a90 90 0 1 1 156 0" /><path className="gauge__v" pathLength={1} d="M744 470a90 90 0 1 1 156 0" /><path className="gauge__n" d="M822 425l48-50" /><circle cx="822" cy="425" r="11" /></g>
        <g className="at at--9 loop"><path markerEnd={`url(#${id}a)`} d="M246 540A290 290 0 0 1 246 260" /><path markerEnd={`url(#${id}a)`} d="M754 260A290 290 0 0 1 754 540" /><g className="pins">{[[614, 130], [392, 452], [628, 640]].map(([x, y], i) => <path key={i} style={{ '--i': i } as CSSProperties} d={`M${x} ${y}m-26-26a26 26 0 0 1 52 0a26 26 0 0 1-26 26h-26z`} />)}</g></g>
      </svg>
      <div className="names at--names"><Tag x={26.5} y={93}>iOS</Tag><Tag x={70.25} y={93}>Android</Tag></div><span className="aa">Aa</span>
    </Frame>
  );
}
