// The home film as pure functions: for a progress of 0 to 1, where every part is, what the camera frames and which words stand beside it.
// One camera angle throughout: it slides along the device's axis and moves in and out. Every shot holds still for the middle half of its range. While the page scrolls the film follows it; when it stops between two shots, restFor() names the shot the film goes on to by itself, so nobody is ever left with half a move.
import { lens, MID, OPEN, PARTS, project, smoother, type Camera, type Pair, type PartName, type Travel } from './space';

/** A rectangle of the stage, as fractions of its width and height. */
export interface Frame { x: number; y: number; w: number; h: number }
export interface FilmState {
  z: Travel; camera: Camera;
  /** 0 hero, 1 title, 2 optics and shutter, 3 detector, 4 boards, 5 all apart, 6 phone, 7 cloud */ shot: number;
  /** The words beside the picture: 0 the hero's, 1 Inside the device, 2 Imaging, 3 Connected, 4 all six names, 5 Mobile, 6 Software */ chapter: number;
  /** The part named at the bottom right. */ caption: PartName | null;
  /** The light on each part for view.draw: 1 lit, 0 as it is, -1 dimmed. Follows the caption, softly. */ light: Travel;
  /** The six parts stand apart and still: their names are shown, and the viewfinder crosses them. */ names: boolean;
  /** The viewfinder among the parts, always 4:3 in pixels: from the lens to the housing while `names` is true, at rest on one of them otherwise. */ finder: Frame;
  /** The part the viewfinder is on. */ over: PartName;
  /** The device has closed and stepped aside: the phone may stand behind it. */ phone: boolean;
  /** How far parts on their way out fade before they reach the words at the left of a wide stage, 0 to 1: from the title's move to the moment all six stand apart. */ veil: number;
}
/** What a shot has to hold: w by h millimeters, with the axis point `at` at sx, sy (-1 to 1, y up). */
interface Box { w: number; h: number; at: number; sx: number; sy: number }
interface Shot { from: number; to: number; chapter: number; captions: (PartName | null)[]; z: Partial<Travel>; wide: Box; tall: Box; /** closer together on a phone */ zTall?: Partial<Travel>; /** The neighbors stand just outside a 16:9 stage (or a phone's); a wider one moves every part away from this point of the axis until they are outside again. Just outside, so that one part is still in view when the next arrives. */ spread?: number; /** how far into the move that leads here the words change (0.34) */ cut?: number }
/** Desktop boxes are 16:9 and keep the words free: the left 41% beside a long text, the top left 38% x 45% elsewhere, and the bottom right 30% x 25%. */
const wide = (h: number, at: number, sx: number, sy: number): Box => ({ w: (h * 16) / 9, h, at, sx, sy });
const tall = (w: number, h: number, at: number, sx = 0, sy = 0): Box => ({ w, h, at, sx, sy });
const close = Object.fromEntries(PARTS.map((n) => [n, OPEN[n] * 0.52]));
export const SHOTS: Shot[] = [
  { from: 0, to: 0.07, chapter: 0, captions: [null], z: {}, wide: wide(42.5, MID, 0.46, 0.155), tall: tall(36.4, 34, MID, 0, 0.02) },
  { from: 0.07, to: 0.17, chapter: 1, captions: [null], z: {}, wide: wide(36.5, MID, 0.36, 0), tall: tall(36.4, 34, MID, 0, 0.02) },
  { from: 0.17, to: 0.32, chapter: 2, captions: ['lens', 'frame'], z: { lens: 24.5, frame: 11.5, detector: 4.6 }, zTall: { lens: 20, frame: 9, detector: 3.5 }, wide: wide(55.5, 14, 0.46, 0.02), tall: tall(53.2, 36, 15.2, 0, -0.05) },
  { from: 0.32, to: 0.44, chapter: 2, captions: ['detector'], spread: 12, z: { lens: 78, frame: 61, detector: 12, board: -26, rear: -44, shell: -64 }, zTall: { lens: 54, frame: 37, detector: 12, board: -10, rear: -26, shell: -44 }, wide: wide(27.5, 16.5, 0.1, -0.04), tall: tall(17, 26, 15.4, 0, 0.03) },
  { from: 0.44, to: 0.62, chapter: 3, captions: ['board', 'rear'], spread: 0, z: { lens: 90, frame: 71, detector: 49, board: 8, rear: -9.5, shell: -62 }, zTall: { lens: 60, frame: 44, detector: 22, board: 8, rear: -4, shell: -52 }, wide: wide(30.2, -2, 0.285, 0.03), tall: tall(28.2, 30, -3.2, 0, 0.08) },
  { from: 0.62, to: 0.79, chapter: 4, captions: [null], z: OPEN, zTall: close, wide: wide(70, 5, 0.26, 0.05), tall: tall(69.5, 38, 7, 0, -0.05) },
  { from: 0.79, to: 0.9, chapter: 5, cut: 0.5, captions: [null], z: {}, wide: wide(66, MID, -0.18, -0.4), tall: tall(74, 72, MID, -0.47, -0.4) },
  { from: 0.9, to: 1, chapter: 6, captions: [null], z: {}, wide: wide(66, MID, -0.18, -0.4), tall: tall(74, 72, MID, -0.47, -0.4) },
];
/** The hero's viewfinder rests over the device's rear half: its top left corner and its width, in millimeters on the picture plane. The page places it (components/Film.tsx). */
export const REST = { x: -2, y: 9.2, w: 18.4 };
/** The middle of each part along the axis, closed, and the stretch of the film in which the viewfinder goes from the first to the last. */
const HEART: Travel = { lens: 15, frame: 8.5, detector: 4.5, board: -1.6, rear: -7, shell: -1 }, SWEEP = [0.668, 0.745], NAMES = [0.646, 0.757], PHONE = 0.785;
/** The veil lifts from where the words of all six take over to where the six stand still, so parts that come in from the left or leave there pass the words in the dark. */
const VEIL = [0.605, 0.6625];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const zero = (): Travel => ({ lens: 0, frame: 0, detector: 0, board: 0, rear: 0, shell: 0 });
const blank = (): FilmState => ({ z: zero(), light: zero(), camera: { mm: 1, at: 0, sx: 0, sy: 0, px: 0 }, shot: 0, chapter: 0, caption: null, names: false, finder: { x: 0, y: 0, w: 0, h: 0 }, over: 'lens', phone: false, veil: 0 });
/** Where the words change: one entry for every caption of every shot. They change early in a move, so a part that is leaving is already dimmed when it passes them. */
export const CUTS = SHOTS.flatMap((s, i) => { const a = SHOTS[i - 1], w = a ? (a.to - a.from) / 4 : 0; return s.captions.map((caption, j) => ({ p: j ? s.from + (j / s.captions.length) * (s.to - s.from) : a ? a.to - w + (s.cut ?? 0.34) * (w + (s.to - s.from) / 4) : 0, shot: i, caption })); });
/** The light moves from one part to the next over this much of the film. */
export const FADE = 0.016;
/** Where a part stands in a shot's hold. fa: the aspect the shot is composed for; f: the share of the stage's width it is composed in (frame and room, see state). The parts a shot is about are spread for that composition; their neighbors stand just outside the whole stage (whose middle the axis point has moved toward: g). With the composition the whole stage, both are one. */
const travel = (s: Shot, n: PartName, isWide: boolean, fa: number, f: number) => {
  const z = ((!isWide && s.zTall) || s.z)[n] ?? 0, c = isWide ? s.wide : s.tall, base = Math.max(c.w, c.h * (isWide ? 16 / 9 : 0.8)), g = Math.max((1 - c.sx * f) / (1 - c.sx), (1 + c.sx * f) / (1 + c.sx));
  return s.spread === undefined ? z : s.spread + (z - s.spread) * Math.max(1, (s.captions.includes(n) ? Math.max(c.w, c.h * fa) : (Math.max(c.h, c.w / fa) * fa * g) / f) / base);
};
const cam: [number, number, number] = [0, 0, 0], spot: Pair = [0, 0];

/** Below 1024 px the canvas ends above the words. As its CSS mask-image this lets parts on their way out fade there instead of being cut off; nothing at rest reaches it. */
export const TALL_MASK = 'linear-gradient(#000 92%, transparent)';
/** p: progress. aspect: the stage's width over its height. isWide: the desktop framing, with words beside the picture. hero: the camera that matches the closed picture in the page (see heroCamera). out: reuse one state, frame after frame.
 *  frame: the share of the stage's width, in its middle, that the shots are composed for (a very wide screen keeps the composition of a common one; parts on their way still travel to the stage's edges).
 *  room: the shots drawn this much smaller, standing on the middle of the stage's bottom edge, so that what is above stays clear (see reach). */
export function state(p: number, aspect: number, isWide: boolean, hero: Camera | null = null, out: FilmState = blank(), frame = 1, room = 1): FilmState {
  let i = 0; while (i < SHOTS.length - 1 && p >= SHOTS[i].to) i++;
  const s = SHOTS[i], q = (p - s.from) / (s.to - s.from), a = q < 0.25 && i > 0 ? i - 1 : i, b = q > 0.75 && i < SHOTS.length - 1 ? i + 1 : i;
  const A = SHOTS[a], B = SHOTS[b], t = a === b ? 0 : smoother((p - A.to + (A.to - A.from) / 4) / ((A.to - A.from + B.to - B.from) / 4));
  const ca = isWide ? A.wide : A.tall, cb = isWide ? B.wide : B.tall, own = hero && a === 0 ? hero : null, own2 = hero && b === 0 ? hero : null, fa = aspect * frame, f = frame * room;
  for (const n of PARTS) out.z[n] = mix(travel(A, n, isWide, fa, f), travel(B, n, isWide, fa, f), t);
  // Zoom by ratio, so a move in feels as even as a move out. The hero's own camera is in the stage's measure already; the shots' are in their composition's, which stands in the middle of the stage's bottom edge.
  const c = out.camera; c.mm = Math.exp(mix(Math.log(own?.mm ?? Math.max(ca.h, ca.w / fa) / room), Math.log(own2?.mm ?? Math.max(cb.h, cb.w / fa) / room), t));
  c.at = mix((own ?? ca).at, (own2 ?? cb).at, t); c.sx = mix(own?.sx ?? ca.sx * f, own2?.sx ?? cb.sx * f, t); c.sy = mix(own?.sy ?? room * (1 + ca.sy) - 1, own2?.sy ?? room * (1 + cb.sy) - 1, t); c.px = t ? 0 : own?.px ?? 0;
  let j = CUTS.length - 1; while (j > 0 && p < CUTS[j].p) j--;
  const now = CUTS[j]; out.shot = now.shot; out.chapter = SHOTS[now.shot].chapter; out.caption = now.caption;
  const next = CUTS[j + 1], late = !!next && next.p - p < FADE / 2, from = late ? now : CUTS[j - 1] ?? now, to = late ? next : now, g = smoother((p - to.p) / FADE + 0.5);
  for (const n of PARTS) out.light[n] = mix(from.caption ? (n === from.caption ? 1 : -1) : 0, to.caption ? (n === to.caption ? 1 : -1) : 0, from === to ? 1 : g);
  out.names = p >= NAMES[0] && p < NAMES[1]; out.phone = p >= PHONE; out.veil = isWide ? smoother((p - 0.15) / 0.02) * (1 - smoother((p - VEIL[0]) / (VEIL[1] - VEIL[0]))) : 0;
  sweep(Math.min(1, Math.max(0, (p - SWEEP[0]) / (SWEEP[1] - SWEEP[0]))), aspect, out);
  return out;
}

/** Along the device's axis, from the middle of the lens to the middle of the housing; a little larger than the parts it passes over. */
function sweep(run: number, aspect: number, o: FilmState) {
  const [k, ox, oy] = lens(o.camera, aspect, 1, cam), f = o.finder; let best = Infinity;
  project(0, 0, HEART.lens + o.z.lens, spot); const x0 = spot[0], y0 = spot[1]; project(0, 0, HEART.shell + o.z.shell, spot);
  const x = mix(x0, spot[0], run), y = mix(y0, spot[1], run);
  f.h = 26 * k; f.w = (f.h * 4) / 3 / aspect; f.x = Math.min(0.975 - f.w, Math.max(0.025, (ox + x * k) / aspect - f.w / 2)); f.y = oy - y * k - f.h / 2;
  for (const n of PARTS) { project(0, 0, HEART[n] + o.z[n], spot); const d = Math.abs(spot[0] - x); if (d < best) { best = d; o.over = n; } }
}

// ---------------------------------------------------------------- headroom
/** The top edge of each part: its half height and the front and back of it, millimeters. */
const TOPS: [PartName, number, number, number][] = [['lens', 8.5, 20, 13.4], ['frame', 10.1, 10.5, 7], ['detector', 8.4, 4, 3.1], ['board', 8.4, -0.8, -2.5], ['rear', 8.4, -5.2, -9.6], ['shell', 13.9, 2.4, 0.8]];
/** How high the parts in view reach, as a share of the stage's height from its top. Parts wholly beside the stage do not count. */
export function reach(s: FilmState, aspect: number) {
  const [k, ox, oy] = lens(s.camera, aspect, 1, cam); let top = 1;
  for (const [n, r, front, back] of TOPS) {
    let t = 1, l = Infinity, rr = -Infinity;
    for (const z of [front, back]) for (const x of [-r, r]) { project(x, r, z + s.z[n], spot); const sx = ox + spot[0] * k, sy = oy - spot[1] * k; t = Math.min(t, sy); l = Math.min(l, sx); rr = Math.max(rr, sx); }
    if (rr > 0 && l < aspect) top = Math.min(top, t);
  }
  return top;
}

// ---------------------------------------------------------------- scrolling
/** How long the page scrolls for each text (CUTS), in shares: the hero, the title, the five parts, all six, the phone, the cloud. On a phone these are pixels. */
const REEL = { wide: [80, 270, 250, 210, 300, 250, 220, 420, 280, 260], tall: [100, 340, 240, 230, 240, 240, 230, 600, 340, 340] };
/** The length of the phone's film in pixels; home.css gives the page this height. */
export const TALL = REEL.tall.reduce((a, b) => a + b);
/** The film starts where the hero's hold ends, so the first touch of the wheel already moves the device. */
export const START = SHOTS[0].to * 0.75;
const stops = [START, ...CUTS.slice(1).map((c) => c.p), 1], sums = { wide: add(REEL.wide), tall: add(REEL.tall) };
function add(a: number[]) { let t = 0; const all = a.reduce((x, y) => x + y); return [0, ...a.map((v) => (t += v) / all)]; }
const piece = (v: number, a: number[], b: number[]) => { let i = 0; while (i < a.length - 2 && v >= a[i + 1]) i++; return b[i] + ((Math.min(a.at(-1)!, Math.max(a[0], v)) - a[i]) / (a[i + 1] - a[i])) * (b[i + 1] - b[i]); };
/** Scrolled share of the track to film progress, and back. */
export const filmAt = (scrolled: number, isWide: boolean) => piece(scrolled, sums[isWide ? 'wide' : 'tall'], stops);
export const scrollAt = (p: number, isWide: boolean) => piece(p, stops, sums[isWide ? 'wide' : 'tall']);
/** The words that belong to a film position. */
export const chapterAt = (p: number) => { let j = CUTS.length - 1; while (j > 0 && p < CUTS[j].p) j--; return SHOTS[CUTS[j].shot].chapter; };
/** The moves between two shots: where each begins and ends, and where its words change. IN: a hair inside the still part, so that nothing is left of the move. */
const IN = 1e-4, MOVES = SHOTS.slice(1).map((s, i) => ({ from: SHOTS[i].to - (SHOTS[i].to - SHOTS[i].from) / 4, to: s.from + (s.to - s.from) / 4, cut: CUTS.find((c) => c.shot === i + 1)!.p }));
/** Where the film may stay when the page has stopped at p: always a still shot with one part lit. way: 1 or -1 as the page was last scrolled, and a move that has begun that way is finished; 0: the shot whose words stand there. Only the hero is left and reached by its words alone, so a nudge at the top of the page changes nothing. */
export function restFor(p: number, way: number) {
  const m = MOVES.find((x) => p > x.from && p < x.to);
  if (m) { const at = way && m !== MOVES[0] ? m.from + (m.to - m.from) * (way > 0 ? 0.1 : 0.9) : m.cut; return p >= at ? m.to + IN : m === MOVES[0] ? START : m.from - IN; }
  const c = CUTS.find((x) => Math.abs(p - x.p) < FADE / 2);
  return c ? c.p + (FADE / 2) * (way || (p < c.p ? -1 : 1)) : p;
}
/** A film position at which a chapter stands still. */
export const restAt = (chapter: number) => { const s = SHOTS.find((x) => x.chapter === chapter)!, d = s.to - s.from; return chapter ? s.from + d * 0.3 : 0; };

/** The camera that draws the closed device exactly where a picture of it (layers.json, stills.closed) stands: its box in CSS pixels, on a stage w by h. Browsers put each edge of a picture on a whole device pixel, so this does too. */
export function heroCamera(box: { x: number; y: number; w: number; h: number }, w: number, h: number, still: { w: number; ppm: number; cx: number; cy: number }, dpr = 1): Camera {
  const snap = (v: number) => Math.round(v * dpr) / dpr, x = snap(box.x), y = snap(box.y), k = (snap(box.x + box.w) - x) / still.w;
  return { mm: h / (still.ppm * k), at: MID, sx: ((x + still.cx * k) / w) * 2 - 1, sy: 1 - ((y + still.cy * k) / h) * 2, px: Math.round((snap(box.y + box.h) - y) * dpr) };
}
