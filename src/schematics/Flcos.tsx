// FLCOS as its text describes it: light comes in, crosses the liquid crystal, meets the mirrors on the silicon and goes back. The rays turn exactly on the mirrors wherever the layers stand. Beside it the FL1401 module, drawn after the owner's own drawings of it (17.6 x 14.9 x 9.7 mm).
import { camera, lay, outline, path, turn, wall, type Cam, type Pt } from './iso';
import { Grad, Part, type Drawing, type ViewProps } from './kit';
import type { Rows } from './labels';

const A = 7.4, B = 4.6, NX = 8, NY = 5, CX = (2 * A) / NX, CY = (2 * B) / NY, SLAB = 1.5, REACH = 11.5, LEAN = 0.64;
const cam = camera(31, 318, 388), small = camera(13.6, 800, 502);
/** Three bands of light, side by side: each meets one mirror of the middle row. Neighbors, so the light that comes and the light that goes part again below the crystal. */
const LANES = [2, 3, 4];
const heights = (k: number) => ({ crystal: 0.12 + 2.6 * turn(k, 0, 2), silicon: -0.1 - 2.5 * turn(k, 1, 2) });
const x0 = (i: number) => -A + i * CX, y0 = (j: number) => -B + j * CY;

/** The module alone; also the picture at the top of the technology note. `out`: the flat cable, 0 in its connector, 1 drawn out. */
export function Module({ c, id }: { c: Cam; id: string }) {
  const t0 = 0.5, arc = (t: number): Pt => { const a = t0 + (Math.PI / 2 - t0) * t; return [1.9 - 7.4 * Math.cos(a), 2.6 + (5.4 * (Math.sin(a) - Math.sin(t0))) / (1 - Math.sin(t0))]; }, N = 14, hump = Array.from({ length: N + 1 }, (_, i) => arc(i / N));
  const box = (a: number, b0: number, b1: number, lo: number, hi: number) => [path([c(-a, b0, lo), c(a, b0, lo), c(a, b0, hi), c(-a, b0, hi)]), path([c(-a, b0, lo), c(-a, b1, lo), c(-a, b1, hi), c(-a, b0, hi)]), path([c(-a, b0, hi), c(a, b0, hi), c(a, b1, hi), c(-a, b1, hi)])];
  const band = (a0: number, a1: number, from: number, to: number) => { const p = Array.from({ length: N + 1 }, (_, i) => arc(from + ((to - from) * i) / N)); return path([...p.map(([y, z]) => c(a0, y, z)), ...p.reverse().map(([y, z]) => c(a1, y, z))]); };
  const [pf, pl, pt] = box(8.8, -7.45, 7.45, -1.5, -0.9), [bf, bl, bt] = box(8.3, -7.1, 7.2, -0.9, 2.6);
  return (
    <>
      <defs>
        <Grad id={`${id}m1`} stops={[[0, '#3f4860'], [0.5, '#262c3d'], [1, '#171b27']]} /><Grad id={`${id}m2`} x2={1} stops={[[0, '#343c52'], [1, '#202636']]} /><Grad id={`${id}m3`} stops={[[0, '#5c6783'], [1, '#39425a']]} />
        <Grad id={`${id}mw`} x2={0.7} y2={1} stops={[[0, '#9cc6ff'], [0.35, '#4b8ef0'], [1, '#1d4fae']]} /><Grad id={`${id}mp`} x2={1} stops={[[0, '#1f8a5c'], [1, '#0f5a3b']]} /><Grad id={`${id}mf`} x2={1} y2={1} stops={[[0, '#e2a04a'], [0.6, '#b06d20'], [1, '#8c5216']]} />
      </defs>
      <path className="edge" fill={`url(#${id}mp)`} d={pf} /><path className="edge" fill="#156b48" d={pl} /><path className="edge" fill="#1c8357" d={pt} />
      <path className="edge" fill={`url(#${id}m1)`} d={bf} /><path className="edge" fill={`url(#${id}m2)`} d={bl} /><path className="edge" fill={`url(#${id}m3)`} d={bt} />
      <path fill="#0b0e16" d={[-5.4, 4.2].map((x) => path([c(x, -7.1, 0.7), c(x + 1.5, -7.1, 0.7), c(x + 1.5, -7.1, 1.7), c(x, -7.1, 1.7)])).join('')} />
      <path className="edge" fill={`url(#${id}m2)`} d={path([...hump.map(([y, z]) => c(-7.3, y, z)), c(-7.3, 5.2, 8), c(-7.3, 7.2, 6.2), c(-7.3, 7.2, 2.6)])} />
      <path className="edge" fill={`url(#${id}m3)`} d={path([c(-7.3, 1.9, 8), c(7.3, 1.9, 8), c(7.3, 5.2, 8), c(-7.3, 5.2, 8)])} /><path className="edge" fill={`url(#${id}m1)`} d={band(-7.3, 7.3, 0, 1)} />
      <path className="edge" fill={`url(#${id}mw)`} d={band(-5.6, 5.6, 0.1, 0.86)} /><path fill="#fff" opacity="0.2" d={band(-4.4, -2.2, 0.1, 0.86)} />
    </>
  );
}
/** The flat cable in front of the module; `out`: 0 in its connector, 1 drawn out. Its color comes from Module. */
export function Cable({ c, id, out = 0 }: { c: Cam; id: string; out?: number }) {
  const y = -7.6 - out * 4.5; return <><path className="edge" fill={`url(#${id}mf)`} d={path([c(-6, y, -1.7), c(6, y, -1.7), c(6, y - 9, -1.7), c(-6, y - 9, -1.7)])} /><path className="thin" stroke="#ffe3a8" d={Array.from({ length: 23 }, (_, i) => path([c(-5.7 + i * 0.518, y, -1.7), c(-5.7 + i * 0.518, y - 1.7, -1.7)], false)).join('')} /></>;
}
const WINDOW: [Pt, Pt] = [small(-5.6, -3.6, 4.4), small(-5.6, 0.4, 7.9)];

function View({ k, rows, step, volt, id, on, q }: ViewProps) {
  const o = k * q.open, z = heights(o), top = z.silicon + 0.06;
  const plate = (lo: number, hi: number) => { const p = outline(A + 0.3, B + 0.3, 0.45), t = p.map(([x, y]) => cam(x, y, hi)), b = p.map(([x, y]) => cam(x, y, lo)); return { top: path(t), wall: path(wall(t, b)) }; };
  const si = plate(z.silicon - 1.3, z.silicon), lc = plate(z.crystal, z.crystal + SLAB);
  // Down from the left, folded on the mirror, up to the right: i is the column, w the way (-1 in, 1 out), h the height above the mirrors, dx a part of the cell.
  const at = (i: number, w: number, h: number, dx = 0) => cam(x0(i) + CX * (0.5 + dx) + w * LEAN * h, 0, top + h), ray = (i: number, w: number) => path([at(i, 0, 0, -0.36), at(i, 0, 0, 0.36), at(i, w, REACH, 0.36), at(i, w, REACH, -0.36)]);
  const way = (i: number, w: number) => path([at(i, w, 6.4 - w * 0.5 + w * LEAN * 0.3, -0.2), at(i, w, 6.4), at(i, w, 6.4 - w * 0.5 - w * LEAN * 0.3, 0.2)], false);
  const fade = at(3, 0, REACH); // lines of one height run along x, so the light fades at right angles to that
  const up = cam(-A - 0.3, 0, z.crystal + SLAB / 2), low = cam(-A - 0.3, 0, z.silicon - 0.65), wx = up[0] - 62, half = (up[1] + low[1]) / 2, right = [cam(A + 0.3, B + 0.3, z.silicon), cam(A + 0.3, -B - 0.3, z.silicon)] as Pt[];
  return (
    <g className={volt || step === 'voltage' ? 'is-volt' : undefined}>
      <defs>
        <Grad id={`${id}si`} x2={1} stops={[[0, '#6b7b9f'], [0.5, '#39455f'], [1, '#566485']]} /><Grad id={`${id}mi`} x2={1} y2={1} stops={[[0, '#f4f8ff'], [0.5, '#a9bbdc'], [1, '#dfe9fb']]} /><Grad id={`${id}lt`} x2={1} stops={[[0, '#b9d4ff', 0.3], [1, '#7fa8f2', 0.14]]} /><Grad id={`${id}lw`} x2={1} stops={[[0, '#cfe2ff', 0.4], [1, '#6d97e8', 0.2]]} /><Grad id={`${id}cone`} x2={1} y2={0} stops={[[0, '#9dbbff', 0.06], [1, '#9dbbff', 0.3]]} />
        <linearGradient id={`${id}fa`} gradientUnits="userSpaceOnUse" x1={fade[0]} y1={fade[1]} x2={fade[0] + 0.251 * 170} y2={fade[1] + 0.968 * 170}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient><mask id={`${id}mk`} maskUnits="userSpaceOnUse" x="-200" y="-100" width="1400" height="900"><rect x="-200" y="-100" width="1400" height="900" fill={`url(#${id}fa)`} /></mask>
        <radialGradient id={`${id}ft`}><stop offset="0" stopColor="#fff" /><stop offset="0.35" stopColor="#a5ecff" stopOpacity="0.7" /><stop offset="1" stopColor="#a5ecff" stopOpacity="0" /></radialGradient><pattern id={`${id}fi`} width="0.2" height="0.2" patternUnits="userSpaceOnUse"><rect width="0.2" height="0.2" fill="#1f2a44" /><rect x="0.02" y="0.02" width="0.16" height="0.16" fill="#dbe7fb" /></pattern>
      </defs>
      <path fill={`url(#${id}cone)`} d={path([right[0], WINDOW[1], WINDOW[0], right[1]])} /><path className="thin join" d={path([right[0], WINDOW[1]], false) + path([right[1], WINDOW[0]], false)} />
      <Part n={3} on={on}>
        <path className="edge" fill={`url(#${id}si)`} d={si.wall} /><path className="edge" fill="#2b3650" d={si.top} />
        <g transform={lay(cam(-A, B, z.silicon), cam(A, B, z.silicon), cam(-A, -B, z.silicon), NX, NY)}><g className="mir">{Array.from({ length: NX * NY }, (_, i) => <rect key={i} x={(i % NX) + 0.07} y={(i / NX | 0) + 0.07} width="0.86" height="0.86" rx="0.06" fill={`url(#${id}mi)`} />)}</g><rect className="mir--fine" width={NX} height={NY} fill={`url(#${id}fi)`} /><g className="sizes">{[[3, 1.9], [5.4, 3.4], [NX, NY]].map(([w, h], i) => <rect key={w} style={{ transitionDelay: `${i * 180}ms` }} x={(NX - w) / 2} y={(NY - h) / 2} width={w} height={h} rx="0.12" />)}</g></g>
      </Part>
      {LANES.map((i) => { const [x, y] = at(i, 0, 0); return <ellipse key={i} className="foot" cx={x} cy={y} rx="36" ry="22" fill={`url(#${id}ft)`} />; })}
      <Part n={2} on={on}>
        {Array.from({ length: NX * NY }, (_, n) => { const i = n % NX, j = NY - 1 - (n / NX | 0), lo = cam(x0(i) + CX / 2, y0(j) + CY / 2, z.crystal + 0.2), hi = cam(x0(i) + CX / 2, y0(j) + CY / 2, z.crystal + SLAB - 0.2); return <path key={n} className={`rod${i === LANES[1] ? ' few' : ''}`} style={{ '--i': i } as React.CSSProperties} d={path([lo, hi], false)} />; })}
        <path className="edge" fill={`url(#${id}lw)`} d={lc.wall} /><path className="edge" fill={`url(#${id}lt)`} d={lc.top} />
        <path className="thin" stroke="#dbe8ff" opacity="0.5" d={Array.from({ length: NX - 1 }, (_, i) => path([cam(x0(i + 1), -B - 0.3, z.crystal), cam(x0(i + 1), -B - 0.3, z.crystal + SLAB), cam(x0(i + 1), B + 0.3, z.crystal + SLAB)], false)).join('') + Array.from({ length: NY - 1 }, (_, j) => path([cam(-A - 0.3, y0(j + 1), z.crystal), cam(-A - 0.3, y0(j + 1), z.crystal + SLAB), cam(A + 0.3, y0(j + 1), z.crystal + SLAB)], false)).join('')} />
      </Part>
      <Part n={1} on={on}><g mask={`url(#${id}mk)`} className="rays">{LANES.map((i, n) => <g key={i} className={`lane lane--${n}`}><path className="ray in" d={ray(i, -1)} /><path className="ray out" d={ray(i, 1)} /><path className="way in" d={way(i, -1)} /><path className="way out" d={way(i, 1)} /></g>)}</g></Part>
      <Part n={4} on={on}><path className="wire" d={`M${up[0]} ${up[1]}H${wx}V${half - 24}M${low[0]} ${low[1]}H${wx}V${half + 24}`} /><circle className="cellv" cx={wx} cy={half} r="24" /><path className="wire" d={`M${wx - 10} ${half}h20M${wx} ${half - 10}v20`} /></Part>
      <Part n={5} on={on}><Module c={small} id={id} />{moduleWidth(rows) && <path className="dimline" d={(() => { const a = small(-8.8, 7.45, 11.5), b = small(8.8, 7.45, 11.5), m = small(-8.8, 7.45, 9.6), n = small(8.8, 7.45, 9.6); return `M${a}L${b}M${a[0]} ${a[1] - 6}L${m}M${b[0]} ${b[1] - 6}L${n}`; })()} />}</Part>
      <Part n={6} on={on}><Cable c={small} id={id} out={rows ? o : 0} /></Part>
    </g>
  );
}
/** The first figure of the product's size; nothing while the figures are not known yet. */
export const moduleWidth = (rows?: Rows) => /^([\d.]+) × /.exec(rows?.dimensions ?? '')?.[1];
export const MODULE_SIZE: Pt = [small(0, 7.45, 11.5)[0] - 18, small(0, 7.45, 11.5)[1] - 24];
export const flcos: Drawing = {
  w: 1000, h: 700, View, pose: (step) => ({ open: step === 'compact' ? 0 : 1 }),
  marks(k, rows, q) {
    const z = heights(k * q.open), up = cam(-A - 0.3, 0, z.crystal + SLAB / 2), low = cam(-A - 0.3, 0, z.silicon - 0.65), top = z.silicon + 0.06, r = cam(x0(LANES[2]) + CX * 0.86 + LEAN * 7.4, 0, top + 7.4), c = cam(A + 0.3, -B * 0.55, z.crystal + SLAB / 2), s = cam(A * 0.1, -B - 0.3, z.silicon - 0.7);
    // Voltage points at the lower wire, clear of the electrode: when the layers close, the electrode covers the wire's corner.
    return [
      { n: 1, to: r, b: [r[0] + 62, r[1] - 14], f: [r[0] + 74, r[1] - 20] }, { n: 2, to: c, b: [c[0] + 60, c[1] - 8], f: [c[0] + 128, c[1] - 82] }, { n: 3, to: s, b: [s[0] + 8, s[1] + 62] }, { n: 4, to: [up[0] - 28, low[1]], b: [up[0] - 56, low[1] + 34] },
      ...(rows ? [{ n: 5, to: small(7.3, 4, 8), b: [small(7.3, 4, 8)[0] + 56, small(7.3, 4, 8)[1] - 70] } as const, { n: 6, to: small(0, -13 - k * 4.5, -1.7), b: [small(0, -13, 0)[0] - 92, small(0, -13 - k * 4.5, 0)[1] + 14] } as const] : []),
    ] as ReturnType<Drawing['marks']>;
  },
};
