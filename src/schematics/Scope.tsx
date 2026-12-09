// The thermal monocular from the side, after the owner's photos of the 640-Mini: lens tube, body, eyepiece, and the battery tube on top. Open, the housing turns to glass and the parts stand on the optical axis.
import { turn } from './iso';
import { Grad, Part, type Drawing, type ViewProps } from './kit';

const Y = 372, OUT = { lens: -158, detector: -116, display: 112, eye: 156, power: -92 };
const at = (k: number) => ({ lens: OUT.lens * turn(k, 0, 5), eye: OUT.eye * turn(k, 0, 5), detector: OUT.detector * turn(k, 2, 5), display: OUT.display * turn(k, 2, 5), power: OUT.power * turn(k, 1, 5), glass: turn(k, 3, 5) });
const bars = (x: number, n: number, gap: number, y0: number, y1: number) => Array.from({ length: n }, (_, i) => `M${x + i * gap} ${y0}V${y1}`).join('');
const BODY = 'M358 292l14-12h226l16 14v34l12 8v72l-12 8v32l-18 18H386l-28-30z';

function View({ k, id, on }: ViewProps) {
  const p = at(k), x = (v: number) => `translate(${v.toFixed(1)} 0)`, tube = `url(#${id}t)`, open = p.glass;
  return (
    <>
      <defs>
        <Grad id={`${id}t`} stops={[[0, '#262d3e'], [0.16, '#7f8ba8'], [0.34, '#3a4359'], [0.8, '#141925'], [1, '#34405c']]} /><Grad id={`${id}r`} stops={[[0, '#1d2332'], [0.2, '#566079'], [0.42, '#2a3143'], [0.85, '#10141e'], [1, '#2b354c']]} /><Grad id={`${id}b`} stops={[[0, '#59647f'], [0.1, '#394259'], [0.62, '#232a3a'], [1, '#141823']]} />
        <Grad id={`${id}g`} x2={1} stops={[[0, '#ffb487'], [0.4, '#c14f8a'], [1, '#2c1f57']]} /><Grad id={`${id}c`} stops={[[0, '#d8a24a'], [0.22, '#ffe0a0'], [0.5, '#c98a2c'], [1, '#7d4f12']]} /><Grad id={`${id}n`} stops={[[0, '#77839c'], [0.22, '#e3eaf7'], [0.5, '#8b97b1'], [1, '#48526a']]} /><Grad id={`${id}p`} x2={1} stops={[[0, '#1f8a5c'], [1, '#0f5a3b']]} /><Grad id={`${id}d`} x2={0} stops={[[0, '#8fe6ff'], [0.5, '#4b8ef0'], [1, '#1d4fae']]} />
        <radialGradient id={`${id}w`}><stop offset="0" stopColor="#00d0f8" stopOpacity="0.5" /><stop offset="1" stopColor="#00d0f8" stopOpacity="0" /></radialGradient>
      </defs>
      <path className="axis" d={`M20 ${Y}H980`} style={{ opacity: open }} />
      <g transform={x(p.detector)}><Part n={2} on={on}><rect className="edge" x="380" y={Y - 56} width="10" height="112" rx="2" fill={`url(#${id}p)`} /><rect className="edge" x="364" y={Y - 40} width="16" height="80" rx="2" fill={`url(#${id}c)`} /><rect className="edge" x="358" y={Y - 27} width="7" height="54" fill={`url(#${id}g)`} /><path className="thin" stroke="#ffdf9f" d={`M390 ${Y - 44}h7M390 ${Y - 30}h7M390 ${Y - 16}h7M390 ${Y + 16}h7M390 ${Y + 30}h7M390 ${Y + 44}h7`} /></Part></g>
      <Part n={6} on={on}><rect className="edge" x="414" y={Y - 58} width="132" height="116" rx="7" fill={`url(#${id}p)`} /><g className="edge"><rect x="428" y={Y - 44} width="50" height="50" rx="3" fill="#161b29" /><rect x="488" y={Y - 44} width="30" height="30" rx="3" fill="#161b29" /></g><path className="thin" stroke="#ffdf9f" d={`M430 ${Y + 22}h46M430 ${Y + 34}h46M430 ${Y + 46}h30`} /><circle cx="506" cy={Y + 26} r="46" fill={`url(#${id}w)`} /><path className="sig" d={`M496 ${Y + 40}a14 14 0 0 1 0-28M486 ${Y + 50}a28 28 0 0 1 0-48M512 ${Y + 12}a14 14 0 0 1 0 28M522 ${Y + 2}a28 28 0 0 1 0 48`} /><circle className="sig-dot" cx="504" cy={Y + 26} r="5" /></Part>
      <g transform={x(p.display)}><Part n={3} on={on}><rect className="edge" x="566" y={Y - 50} width="10" height="100" rx="2" fill={`url(#${id}p)`} /><rect className="edge" x="576" y={Y - 38} width="12" height="76" rx="2" fill="#1b2131" /><rect x="588" y={Y - 32} width="6" height="64" fill={`url(#${id}d)`} /><ellipse cx="598" cy={Y} rx="26" ry="48" fill={`url(#${id}w)`} /></Part></g>
      <g transform={`translate(0 ${p.power.toFixed(1)})`}><Part n={5} on={on}>
        <path className="edge" fill={tube} d="M296 186h288q10 0 10 10v76q0 10-10 10H296z" /><path className="edge" fill={`url(#${id}r)`} d="M240 190q0-8 8-8h44q6 0 6 6v92q0 6-6 6h-44q-8 0-8-8zM240 214h-14q-8 8-8 20t8 20h14z" /><path className="thin" stroke="#8d9ab8" opacity="0.7" d={bars(250, 5, 10, 188, 280)} />
        <g style={{ opacity: open }}>{[306, 446].map((c) => <g key={c}><rect className="edge" x={c} y="196" width="124" height="76" rx="6" fill={`url(#${id}n)`} /><path fill={`url(#${id}c)`} d={`M${c} 202q0-6 6-6h26v76h-26q-6 0-6-6z`} /><rect className="edge" x={c + 124} y="222" width="7" height="24" rx="2" fill="#dfe6f4" /></g>)}</g>
      </Part></g>
      <Part n={7} on={on}>
        <path fill={`url(#${id}b)`} d={BODY} style={{ opacity: 1 - 0.86 * open }} /><path className="edge" fill="none" d={BODY} />
        <g className="thin" stroke="#8d9ab8" style={{ opacity: 0.75 - 0.45 * open }}><path fill="none" d="M386 318h198l10 12v84l-10 12H406l-20-22zM414 440h150M414 450h150" /></g>
        <path className="edge" fill={`url(#${id}b)`} d="M420 280v-8h130v8z" style={{ opacity: 1 - open }} />
      </Part>
      <g transform={x(p.lens)}><Part n={1} on={on}><path className="edge" fill={tube} d={`M246 ${Y - 66}h112v132H246z`} /><path className="thin" stroke="#8d9ab8" opacity="0.65" d={`M262 ${Y - 66}v132M272 ${Y - 66}v132M338 ${Y - 66}v132`} /><path className="edge" fill={`url(#${id}g)`} d={`M219 ${Y - 52}q-20 52 0 104z`} /><path className="edge" fill={`url(#${id}r)`} d={`M219 ${Y - 74}h27v148h-27z`} /><path fill="#0a0d14" d={`M219 ${Y - 60}h9v14h-9zM219 ${Y + 46}h9v14h-9zM219 ${Y - 8}h9v16h-9z`} /></Part></g>
      <g transform={x(p.eye)}><Part n={4} on={on}><path className="edge" fill={`url(#${id}r)`} d={`M690 ${Y - 48}q46-18 102-54q26-8 30 18q10 92-12 178q-6 20-28 10q-52-34-92-46z`} /><path className="thin" stroke="#8d9ab8" opacity="0.55" fill="none" d={`M722 ${Y - 60}q12 60 0 126M760 ${Y - 80}q16 76 0 166M800 ${Y - 100}q18 100-6 206`} /><path className="edge" fill={tube} d={`M618 ${Y - 46}h36v-10h38v112h-38v-10h-36z`} /><path className="thin" stroke="#8d9ab8" opacity="0.7" d={bars(660, 4, 8, Y - 54, Y + 54)} /></Part></g>
    </>
  );
}
export const monocular: Drawing = {
  w: 1000, h: 600, View,
  marks(k) {
    const p = at(k);
    return [{ n: 1, to: [300 + p.lens, Y - 66], b: [300 + p.lens, Y - 150] }, { n: 2, to: [384 + p.detector, Y + 56], b: [384 + p.detector, Y + 138] }, { n: 3, to: [572 + p.display, Y + 50], b: [572 + p.display, Y + 138] }, { n: 4, to: [710 + p.eye, Y - 58], b: [710 + p.eye, Y - 150] }, { n: 5, to: [420, 186 + p.power], b: [420, 110 + p.power + 20] }, { n: 6, to: [480, Y + 58], b: [480, Y + 190] }, { n: 7, to: [606, 300], b: [660, 236] }];
  },
};
