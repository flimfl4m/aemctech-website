// Two drawings without numbers, for tiles: components, and software from the chip to the phone to the cloud.
import { camera, turn } from './iso';
import { Block, OnTop, round, route, Shade, ShadeDef, StandingCloud, StandingPhone } from './solid';
import { Link } from './things';
import { Grad, type Drawing } from './kit';

const chip = camera(44, 112, 418), phone = camera(44, 424, 474), cloud = camera(44, 694, 338), PACK = round(0.5, 0.5, 4.7, 4.7, 0.14);
export const software: Drawing = {
  w: 1000, h: 520, marks: () => [],
  View: ({ id }) => (
    <>
      <defs><ShadeDef id={id} /><Grad id={`${id}pic`} x2={1} y2={1} stops={[[0, '#8fb2ff'], [0.6, '#2b5fe0'], [1, '#14307a']]} /><Grad id={`${id}ic`} x2={1} y2={1} stops={[[0, '#3f4b69'], [1, '#131928']]} /><Grad id={`${id}sub`} x2={1} y2={1} stops={[[0, '#2f9d70'], [1, '#0f5f3f']]} /><radialGradient id={`${id}glow`}><stop offset="0" stopColor="#5d8eff" stopOpacity="0.85" /><stop offset="1" stopColor="#5d8eff" stopOpacity="0" /></radialGradient></defs>
      <Shade c={chip} id={id} x0={-0.9} x1={6.4} y0={-1} y1={6} /><Shade c={phone} id={id} x0={-1.4} x1={6.4} y0={-1.3} y1={2.2} o={0.9} />
      <Link d={route(chip, [[5.1, 1.2, 0], [6.5, 1.2, 0], [6.5, -3.6, 0], [7.4, -3.6, 0]], 18)} />
      <Block c={chip} plan={round(0, 0, 5.2, 5.2, 0.26)} z0={0} z1={0.24} fill={`url(#${id}sub)`} dark="#0a3b28" light="#49b98a" /><OnTop c={chip} x0={0} x1={5.2} y0={0} y1={5.2} z={0.24} w={104} h={104}><path stroke="#e2bd66" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 6.450" d="M6 5H98M6 99H98M5 6V98M99 6V98" /></OnTop>
      <Block c={chip} plan={PACK} z0={0.24} z1={0.78} fill={`url(#${id}ic)`} dark="#05070d" light="#5d6986" /><OnTop c={chip} x0={0.5} x1={4.7} y0={0.5} y1={4.7} z={0.78} w={100} h={100}><circle cx="50" cy="50" r="46" fill={`url(#${id}glow)`} /><rect className="core" x="32" y="32" width="36" height="36" rx="5" /><circle cx="10" cy="90" r="3.500" fill="#8794b3" /></OnTop>
      <Link d={route(phone, [[4.8, 0.3, 3.9], [6.7, 0.3, 3.9]])} i={1} />
      <StandingPhone c={phone} id={id} x0={0} y={0}>
        <rect x="18" y="44" width="164" height="148" rx="16" fill={`url(#${id}pic)`} /><path fill="#fff" opacity="0.32" d="M18 166l46-46 32 30 26-20 60 42v4a16 16 0 0 1-16 16H34a16 16 0 0 1-16-16z" /><path className="aim" d="M44 88V70h20M136 70h20v18M156 148v18h-20M64 166H44v-18" />
        <g className="ui-l"><rect x="18" y="214" width="110" height="11" rx="5.500" /><rect x="18" y="236" width="164" height="7" rx="3.500" opacity="0.5" /><rect x="18" y="252" width="138" height="7" rx="3.500" opacity="0.5" /></g><g className="bars">{[24, 42, 32, 56, 48].map((h, i) => <rect key={i} x={20 + i * 34} y={342 - h} width="24" height={h} rx="5" />)}</g><rect className="hot" x="18" y="360" width="164" height="40" rx="13" />
      </StandingPhone>
      <StandingCloud c={cloud} id={id} x0={0} y={0} z={0} w={7.1}><path className="brk" d="M38 18L28 28l10 10M62 18l10 10-10 10M54 14L46 42" /></StandingCloud>
    </>
  ),
};
export const components: Drawing = {
  w: 1000, h: 520, marks: () => [],
  View({ k, id }) {
    const y = (i: number, d: number) => `translate(0 ${(d * (1 - turn(k, i, 3))).toFixed(1)})`;
    return (
      <>
        <defs><Grad id={`${id}l`} stops={[[0, '#cfe0ff', 0.9], [1, '#6f9af0', 0.55]]} /><Grad id={`${id}m`} x2={1} stops={[[0, '#8f9cb8'], [0.35, '#eef3fc'], [1, '#7d8aa8']]} /></defs>
        <g transform={y(0, 40)}><rect className="f" x="90" y="150" width="210" height="170" rx="12" /><rect x="112" y="172" width="166" height="106" rx="5" fill={`url(#${id}l)`} /><path className="t" d={Array.from({ length: 9 }, (_, i) => `M${123 + i * 18} 320v58`).join('')} /></g>
        <g transform={y(1, 40)}><path className="t" d="M468 352v92M532 352v108" /><path className="f" d="M410 300v-64a90 90 0 0 1 180 0v64z" /><path fill={`url(#${id}l)`} opacity="0.7" d="M434 292v-54a66 66 0 0 1 66-66v120z" /><path className="t" d="M468 300v-44h22M532 300v-30l-26-22" /><rect className="f" x="392" y="300" width="216" height="52" rx="10" /></g>
        <g transform={y(2, 40)}><path className="t" d="M756 318v118M844 318v118" /><rect className="f" x="692" y="178" width="216" height="140" rx="66" /><rect x="712" y="196" width="176" height="104" rx="50" fill={`url(#${id}m)`} opacity="0.75" /></g>
      </>
    );
  },
};
