// An oLED display as a stack of layers, and its pixels close up. The picture on it is the one on the owner's photo of the FHD120, at 48 x 27; the close-up shows the pixels under the small frame, in the arrangement and size of the product's own table.
import picture from '../assets/img/parts/picture-48.webp';
import { camera, lay, outline, path, turn, wall, type Pt } from './iso';
import { Glow, Grad, Part, type Drawing, type Mark, type ViewProps } from './kit';
import type { Rows } from './labels';

const W = 1000, H = 700, LENS = { x: 832, y: 262, r: 160 }, STRIPS = 12, cam = camera(27.5, 354, 388);
/** How each point of the note leaves the stack: gap between the layers, the backlight still there, the bend. The light on the layers follows from data-step in drawings.css. */
const STATES: Record<string, { gap: number; back: number; bend: number }> = { '': { gap: 1, back: 1, bend: 0 }, pixels: { gap: 1, back: 1, bend: 0 }, backlight: { gap: 0.22, back: 0, bend: 0 }, bend: { gap: 0.6, back: 0, bend: 1 }, fast: { gap: 0.6, back: 0, bend: 0 }, energy: { gap: 1, back: 0, bend: 0 }, gamut: { gap: 0.8, back: 0, bend: 0 }, age: { gap: 0.8, back: 0, bend: 0 } };

export const arrangement = (v = '') => (/^RGBW/.test(v) ? 'rgbw' : /hexagon/.test(v) ? 'hexagon' : /square/.test(v) ? 'square' : 'bar');
/** The display's own shape: 48 columns of the picture at 16:9, fewer at 4:3 or 5:4. */
function shape(rows?: Rows) { const m = /(\d{3,4}) × (\d{3,4})/.exec(rows?.resolution ?? ''), q = m ? +m[1] / +m[2] : 16 / 9, cols = Math.max(24, Math.min(48, Math.round((27 * q) / STRIPS) * STRIPS)), b = Math.sqrt(44 / (cols / 27)); return { cols, b, a: (b * cols) / 27 }; }
/** Height of every layer at k, with the note's gap. */
const heights = (k: number, gap: number) => ({ glass: 0.5 + 5.6 * gap * turn(k, 0, 4), pixels: 1.5 * gap * turn(k, 1, 4), back: -0.5 - 1.9 * gap * turn(k, 2, 4), drive: -0.45 - 5 * gap * turn(k, 3, 4) });

const BEND = 0.105;
/** Where a point of a layer lies when the display is bent around an axis across it. */
const curve = (a: number, b: number) => (x: number, y: number, h: number): Pt => (b > 1e-4 ? cam(Math.sin(b * x) / b, y, h + (1 - Math.cos(b * x) - 0.45 * (1 - Math.cos(b * a))) / b) : cam(x, y, h));
/** The flex connector hangs from the drive layer's left edge, wherever that edge is. */
const TAIL = [[0, 0], [0.85, 0.15], [1.65, 0.8], [2.05, 1.7], [2.7, 2.5], [3.7, 2.8]];
const tail = (P: (x: number, y: number, h: number) => Pt, a: number, y: number, h: number): Pt[] => { const o = P(-a - 0.45, y, h), c = cam(0, y, 0); return TAIL.map(([x, d]) => { const p = cam(-x, y, -d); return [o[0] + p[0] - c[0], o[1] + p[1] - c[1]]; }); };

// The pixels under the frame: columns 38 to 42, rows 12 to 16 of the picture.
const PATCH = 'b87146f02280c635530071020043bbf7476bff428da27448005f5c0038f9ff2e75fa4a7a5b7f38106eda0037cefb1775c83137098e1e206ceb3465cef635977372000a7d000053b92d64cb'.match(/../g)!.map((h) => parseInt(h, 16) / 255);
const LIT: Record<string, number[]> = { pixels: [2, 8, 10, 17, 21], energy: [7, 12, 17], fast: [1, 6, 11, 16, 21] };
/** Red, green, blue and white of pixel i for a state of the note. */
function light(i: number, step: string, white: boolean): number[] {
  let c = PATCH.slice(i * 3, i * 3 + 3);
  if (LIT[step]) { const n = LIT[step].indexOf(i); c = n < 0 ? [0, 0, 0] : step === 'pixels' ? [[0.2, 0.7, 1], [1, 1, 1], [1, 0.35, 0.3], [0.3, 1, 0.5], [0.4, 0.5, 1]][n] : [0.85, 0.95, 1]; }
  if (step === 'gamut') { const h = ((i % 5) / 5 + (i / 5 | 0) * 0.07) * 6, f = (o: number) => Math.min(1, Math.max(0, Math.abs(((h + o) % 6) - 3) - 1)); c = [f(0), f(4), f(2)]; }
  if (step === 'age') c = i % 5 < 3 ? [0.42, 0.42, 0.36] : [0.95, 0.97, 1];
  const w = white ? Math.min(...c) * 0.9 : 0;
  return [...c.map((v) => Math.pow(v - w * 0.7, 0.8)), w].map((v) => +(v || 0).toFixed(2));
}
const RGB = ['r', 'g', 'b', 'w'], HEX = Array.from({ length: 6 }, (_, i) => `${Math.sin((i * Math.PI) / 3)} ${Math.cos((i * Math.PI) / 3)}`).join('L');
/** Where the sub-pixels of one pixel lie, as fractions of it: x, y, width, height. */
const SUB: Record<string, number[][]> = { bar: [[0.06, 0.08, 0.24, 0.84], [0.38, 0.08, 0.24, 0.84], [0.7, 0.08, 0.24, 0.84]], square: [[0.05, 0.36, 0.26, 0.28], [0.37, 0.36, 0.26, 0.28], [0.69, 0.36, 0.26, 0.28]], rgbw: [[0.07, 0.07, 0.4, 0.4], [0.53, 0.07, 0.4, 0.4], [0.07, 0.53, 0.4, 0.4], [0.53, 0.53, 0.4, 0.4]], hexagon: [[0.02, 0.05, 0.46, 0.46], [0.5, 0.05, 0.46, 0.46], [0.26, 0.48, 0.46, 0.46]] };

function Lens({ kind, step, id }: { kind: string; step: string; id: string }) {
  const s = 78, x0 = LENS.x - s * 2.5, y0 = LENS.y - s * 2.5;
  return (
    <>
      <clipPath id={`${id}c`}><circle cx={LENS.x} cy={LENS.y} r={LENS.r - 7} /></clipPath>
      <circle className="lens__bk" cx={LENS.x} cy={LENS.y} r={LENS.r} />
      <g clipPath={`url(#${id}c)`} className="lens__px">
        {Array.from({ length: 25 }, (_, i) => { const px = x0 + (i % 5) * s, py = y0 + (i / 5 | 0) * s, on = light(i, step, kind === 'rgbw'); return SUB[kind].map(([x, y, w, h], j) => { const X = px + x * s, Y = py + y * s, w1 = w * s, h1 = h * s; return (
          <g key={`${i}-${j}`} style={{ opacity: on[j], transitionDelay: `${(i % 5) * 40 + (i / 5 | 0) * 25}ms` }}><ellipse cx={X + w1 / 2} cy={Y + h1 / 2} rx={w1 * 1.05} ry={h1 * 0.95} fill={`url(#${id}${RGB[j]})`} />{kind === 'hexagon' ? <path className={`sub ${RGB[j]}`} d={`M${HEX}z`} transform={`translate(${X + w1 / 2} ${Y + h1 / 2}) scale(${w1 / 2})`} /> : <rect className={`sub ${RGB[j]}`} x={X} y={Y} width={w1} height={h1} rx={Math.min(w1, h1) * 0.3} />}</g>
        ); }); })}
      </g>
      <circle className="lens__rim" cx={LENS.x} cy={LENS.y} r={LENS.r - 3.5} /><path className="lens__hi" d={`M${LENS.x - LENS.r * 0.86} ${LENS.y - LENS.r * 0.36}A${LENS.r * 0.93} ${LENS.r * 0.93} 0 0 1 ${LENS.x - LENS.r * 0.1} ${LENS.y - LENS.r * 0.925}`} />
    </>
  );
}

/** Single pixels, each with its own light: column, row, color. */
const STARS: [number, number, string][] = [[6, 5, 'w'], [12, 18, 'b'], [17, 9, 'w'], [23, 21, 'r'], [25, 5, 'g'], [31, 14, 'w'], [36, 22, 'b'], [39, 13, 'w'], [42, 6, 'r'], [9, 13, 'g'], [20, 14, 'b'], [45, 18, 'w']];
/** For "only the pixels that are emitting light": a small play sign. */
const FEW = [[29, 10], [29, 12], [29, 14], [29, 16], [31, 11], [31, 13], [31, 15], [33, 12], [33, 14], [35, 13]];

function View({ k, rows, step, id, on, q }: ViewProps) {
  const { cols, a, b } = shape(rows), z = heights(k, q.gap), u0 = 48 - cols, cell = (2 * a) / cols, bend = q.bend * BEND;
  const P = curve(a, bend);
  const plate = (h: number, t: number, grow: number) => { const o = outline(a + grow, b + grow, 0.7), top = o.map(([x, y]) => P(x, y, h + t)), low = o.map(([x, y]) => P(x, y, h)); return { top: path(top), wall: path(wall(top, low)) }; };
  /** A line across the plate that follows its bend. */
  const row = (y: number, h: number, x0 = -a, x1 = a) => path(Array.from({ length: bend ? 13 : 2 }, (_, i, l = bend ? 12 : 1) => P(x0 + ((x1 - x0) * i) / l, y, h)), false);
  const glass = plate(z.glass, 0.3, 0.45), pix = plate(z.pixels, 0.26, 0.45), back = plate(z.back, 0.55, 0.45), drive = plate(z.drive, 0.3, 0.45);
  const hp = z.pixels + 0.27, hd = z.drive + 0.31, at = (u: number, v: number, h = hp): Pt => P(-a + (u - u0) * cell, b - v * cell, h), flat = lay(at(u0, 0), at(48, 0), at(u0, 27), cols, 27);
  const frame = [at(38, 12), at(43, 12), at(43, 17), at(38, 17)], c = frame.reduce(([x, y], p) => [x + p[0] / 4, y + p[1] / 4], [0, 0]);
  // The two lines from the small frame touch the round picture, wherever the layer stands.
  const dx = LENS.x - c[0], dy = LENS.y - c[1], far = Math.hypot(dx, dy), t0 = Math.atan2(dy, dx), w = Math.acos((LENS.r - 4) / far), touch = (s: number): Pt => [LENS.x - Math.cos(t0 + s * w) * (LENS.r - 4), LENS.y - Math.sin(t0 + s * w) * (LENS.r - 4)];
  const gone = 1 - q.back, slid = `translate(${(-190 * Math.min(1, gone * 1.2)).toFixed(1)} ${(70 * Math.min(1, gone * 1.2)).toFixed(1)})`, ghost = turn(k, 2, 4) * Math.max(0, 1 - gone * 1.6);
  const f0 = tail(P, a, -b * 0.42, hd - 0.1), f1 = tail(P, a, b * 0.5, hd - 0.1);
  return (
    <>
      <defs>
        <Grad id={`${id}gl`} x2={1} stops={[[0, '#cfe2ff', 0.34], [0.45, '#9dbdf5', 0.12], [1, '#dbe9ff', 0.3]]} /><Grad id={`${id}ge`} x2={1} stops={[[0, '#eaf3ff', 0.85], [1, '#8fb2f0', 0.55]]} />
        <Grad id={`${id}px`} x2={1} stops={[[0, '#3b4766'], [0.4, '#161d33'], [1, '#2c3650']]} /><Grad id={`${id}dr`} x2={1} y2={1} stops={[[0, '#223a6e'], [0.6, '#152650'], [1, '#1d3568']]} /><Grad id={`${id}de`} x2={1} stops={[[0, '#5673b4'], [1, '#20376b']]} />
        <Grad id={`${id}fl`} x2={1} stops={[[0, '#e2a04a'], [0.55, '#a8661d'], [0.8, '#d18c38'], [1, '#8c5216']]} /><Grad id={`${id}hue`} x2={1} y2={0} stops={[[0, '#ff2a2a'], [0.17, '#ffb300'], [0.33, '#59ff1f'], [0.5, '#00f0d0'], [0.67, '#1f6bff'], [0.83, '#a32bff'], [1, '#ff2a8a']]} /><Grad id={`${id}wh`} stops={[[0, '#fff', 0.92], [0.45, '#fff', 0], [0.55, '#000', 0], [1, '#000', 0.82]]} />
        <radialGradient id={`${id}gw`}><stop offset="0" stopColor="#86b4ff" stopOpacity="0.5" /><stop offset="1" stopColor="#3f74ff" stopOpacity="0" /></radialGradient>
        <Glow id={`${id}r`} color="#ff4136" /><Glow id={`${id}g`} color="#2fe36f" /><Glow id={`${id}b`} color="#2f7bff" /><Glow id={`${id}w`} color="#dfeaff" />
        <Grad id={`${id}cone`} x2={1} y2={0} stops={[[0, '#9dbbff', 0.34], [1, '#9dbbff', 0.05]]} />
      </defs>
      <Part n={5} on={on}><path className="edge" fill={`url(#${id}fl)`} d={path([...f0, ...f1.slice().reverse()])} /><path className="thin" stroke="#ffdf9f" opacity="0.7" d={[0.12, 0.28, 0.44, 0.6, 0.76, 0.9].map((m) => path(f0.map((p, i) => [p[0] + (f1[i][0] - p[0]) * m, p[1] + (f1[i][1] - p[1]) * m]), false)).join('')} /></Part>
      <Part n={4} on={on}>
        <path className="edge" fill={`url(#${id}de)`} d={drive.wall} /><path className="edge" fill={`url(#${id}dr)`} d={drive.top} />
        <path className="thin" stroke="#7ea0ea" opacity="0.55" d={Array.from({ length: 10 }, (_, i) => row(b * (0.9 - i * 0.2), hd)).join('') + Array.from({ length: 17 }, (_, i) => path([P(-a * 0.96 + i * a * 0.12, -b * 0.96, hd), P(-a * 0.96 + i * a * 0.12, b * 0.96, hd)], false)).join('')} />
        <path className="pads" d={Array.from({ length: 11 }, (_, i) => path([P(-a - 0.25, b * (0.55 - i * 0.105), hd), P(-a + 0.35, b * (0.55 - i * 0.105), hd)], false)).join('')} />
      </Part>
      {FEW.map(([u, v], i) => <path key={i} className="amp" style={{ animationDelay: `${-i * 0.13}s` }} d={path([at(u + 0.5, v + 0.5, hd), at(u + 0.5, v + 0.5, z.pixels)], false)} />)}
      <g transform={slid} style={{ opacity: ghost }}><Part n={3} on={on}><path className="ghost" d={back.wall} /><path className="ghost" d={back.top} /></Part></g>
      <ellipse className="px-glow" cx={cam(0, 0, hp)[0]} cy={cam(0, 0, hp + 0.6)[1]} rx="370" ry="200" fill={`url(#${id}gw)`} />
      <Part n={2} on={on}>
        <path className="edge" fill={`url(#${id}px)`} d={pix.wall} /><path className="edge" fill="#0b101f" d={pix.top} />
        <g className="px px--pic">{Array.from({ length: STRIPS }, (_, i) => { const n = cols / STRIPS, u = u0 + i * n; return <g key={i} transform={lay(at(u, 0), at(u + n * 1.02, 0), at(u, 27), n, 27)}><svg width={n} height="27" viewBox={`${u} 0 ${n} 27`} preserveAspectRatio="none"><image href={picture} width="48" height="27" preserveAspectRatio="none" /></svg></g>; })}</g>
        <g transform={flat} className="plane">
          <rect className="px px--hue" width={cols} height="27" fill={`url(#${id}hue)`} /><rect className="px px--hue" width={cols} height="27" fill={`url(#${id}wh)`} />
          <g className="px px--bar"><rect width="2" height="27" fill="#eaf3ff" style={{ '--run': `${cols - 2}px` } as React.CSSProperties} /></g>
          <g className="px px--age"><rect width={cols} height="27" fill="#e9f1ff" /><rect className="worn" x={cols * 0.5} y="7" width={cols * 0.34} height="13" fill="#4d4c3f" /></g>
          <g className="px px--few">{FEW.map(([u, v], i) => <rect key={i} x={u - u0} y={v} width="1.6" height="1.6" fill="#eaf6ff" />)}</g>
        </g>
        <path className="px-grid" d={Array.from({ length: cols - 1 }, (_, i) => path([at(u0 + i + 1, 0), at(u0 + i + 1, 27)], false)).join('') + Array.from({ length: 26 }, (_, i) => row(b - (i + 1) * cell, hp)).join('')} />
        <g className="px px--star">{STARS.filter(([u]) => u > u0).map(([u, v, c], i) => { const [x, y] = at(u + 0.5, v + 0.5); return <g key={i} style={{ transitionDelay: `${i * 35}ms` }}><circle cx={x} cy={y} r="30" fill={`url(#${id}${c})`} /><path className={c} d={path([at(u, v), at(u + 1, v), at(u + 1, v + 1), at(u, v + 1)])} /></g>; })}</g>
      </Part>
      <Part n={1} on={on}><path className="edge" fill={`url(#${id}ge)`} d={glass.wall} /><path className="edge" fill={`url(#${id}gl)`} d={glass.top} /><path fill="#fff" opacity="0.13" d={path([P(-a * 0.5, b * 0.92, z.glass + 0.31), P(-a * 0.12, b * 0.92, z.glass + 0.31), P(-a * 0.42, -b * 0.92, z.glass + 0.31), P(-a * 0.8, -b * 0.92, z.glass + 0.31)])} /></Part>
      <Part n={6} on={on}>
        <path fill={`url(#${id}cone)`} d={path([frame[0], touch(1), touch(-1), frame[3]])} /><path className="thin join" d={path([frame[0], touch(1)], false) + path([frame[3], touch(-1)], false)} /><path className="spot" d={path(frame)} />
        <Lens kind={arrangement(rows?.pixel_arrangement)} step={step} id={id} />
        {rows?.pixel_size && <path className="dimline" d={`M${LENS.x - 39} ${LENS.y - LENS.r - 14}v-22M${LENS.x + 39} ${LENS.y - LENS.r - 14}v-22M${LENS.x - 39} ${LENS.y - LENS.r - 25}h78`} />}
      </Part>
    </>
  );
}
/** The middle of the lens and where its size is printed, for the page's own label. */
export const LENS_SIZE: Pt = [LENS.x, LENS.y - LENS.r - 60];
export const oled: Drawing = {
  w: W, h: H, View, pose: (step) => STATES[step] ?? STATES[''],
  marks(k, rows, q) {
    const { a, b } = shape(rows), z = heights(k, q.gap), P = curve(a, q.bend * BEND), near = (h: number): Pt => P(a + 0.2, -b * 0.35, h), window = P(-a * 0.2, b + 0.3, z.glass + 0.3), flex = tail(P, a, -b * 0.42, z.drive + 0.2)[4], x = 704;
    const all: Mark[] = [
      { n: 1, to: window, b: [window[0] - 6, window[1] - 58] }, { n: 2, to: near(z.pixels), b: [x, Math.max(508, near(z.pixels)[1] + 82)], f: [816, 484] }, { n: 3, to: near(z.back + 0.2), b: [x, Math.max(563, near(z.back)[1] + 80)], f: [734, 578] }, { n: 4, to: near(z.drive + 0.1), b: [x, Math.max(618, near(z.drive)[1] + 74)], f: [648, 668] },
      { n: 5, to: flex, b: [flex[0] + 72, Math.min(674, flex[1] + 54)] }, { n: 6, to: [LENS.x + LENS.r * 0.64, LENS.y + LENS.r * 0.77], b: [LENS.x + LENS.r * 0.64, LENS.y + LENS.r + 14], f: [LENS.x + LENS.r * 0.72, LENS.y + LENS.r + 46] },
    ];
    // Where there is no backlight, there is no number on it.
    return q.back < 0.5 ? all.filter((m) => m.n !== 3) : all;
  },
};
