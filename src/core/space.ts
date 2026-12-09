// Where everything is. Millimeters in the device: the front is +z, y is up. One camera for the whole site: a long lens, from the front and a little above, fixed.
// The layers, the stills, the labels and the film all use this file, so they always agree.
export const PARTS = ['lens', 'frame', 'detector', 'board', 'rear', 'shell'] as const;
export type PartName = (typeof PARTS)[number];
export type Travel = Record<PartName, number>;
export const YAW = -0.8, PITCH = 0.19, DIST = 250;
/** The point of the axis the camera was focused on: the middle of the closed device. */
export const MID = 4;
/** How far each part has slid when all six stand apart. */
export const OPEN: Travel = { lens: 41, frame: 24.5, detector: 9.5, board: -4, rear: -18, shell: -43 };
/** The point of each part a caption may touch. */
export const ANCHOR: Record<PartName, readonly [number, number, number]> = { lens: [0, 8.5, 15], frame: [0, -10.5, 8], detector: [0, 8.7, 3.6], board: [0, -8.7, -2], rear: [0, 8.7, -6.8], shell: [0, -13.9, 1.6] };

const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
/** One millimeter along the device's axis, as the camera sees it: right, up, nearer. */
export const AXIS = [sy, -cy * sp, cy * cp] as const;
/** A point of the device to the picture plane (millimeters right of and above the middle of the closed device). */
export type Pair = [number, number];
export function project(x: number, y: number, z: number, out: Pair = [0, 0]): Pair {
  z -= MID;
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, f = DIST / (DIST - y * sp - z1 * cp);
  out[0] = x1 * f; out[1] = (y * cp - z1 * sp) * f;
  return out;
}
const tmp: Pair = [0, 0];
/** The view is mm high; the axis point `at` falls at sx, sy (-1 to 1, y up). */
export interface Camera { mm: number; at: number; sx: number; sy: number; /** from heroCamera: the height in device pixels the browser gives the closed picture */ px?: number }
/** Picture plane to pixels of a stage w by h: scale, then the offset of the plane's origin. */
export function lens(c: Camera, w: number, h: number, out: [k: number, x: number, y: number] = [0, 0, 0]) {
  const k = h / c.mm, p = project(0, 0, c.at, tmp);
  out[0] = k; out[1] = ((c.sx + 1) / 2) * w - p[0] * k; out[2] = ((1 - c.sy) / 2) * h + p[1] * k;
  return out;
}
/** Where a part's caption point is on the stage, in pixels. */
export function anchor(n: PartName, z: number, c: Camera, w: number, h: number): Pair {
  const [k, ox, oy] = lens(c, w, h), a = ANCHOR[n], [x, y] = project(a[0], a[1], a[2] + z);
  return [ox + x * k, oy - y * k];
}
export const smoother = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10));
/** k: 0 closed, 1 all apart. */
export const apart = (k: number, out = {} as Travel): Travel => { for (const n of PARTS) out[n] = OPEN[n] * k; return out; };
/** A core sold without a lens: there is none on the closed device; as the parts separate it appears as a shadow of itself. */
export const ghostly = (k: number) => 0.2 * smoother(k / 0.5);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The drawing's framing (product pages, Engineering, About) on its 5:3 sheet: the device fills it closed, apart and at every k between, and stays in the middle. */
export function sheetCamera(k: number, out: Camera = { mm: 1, at: 0, sx: 0, sy: 0 }): Camera {
  out.mm = Math.exp(mix(Math.log(38), Math.log(62), k)); out.at = mix(4.1, 11.3, k * (0.6 + 0.4 * k)); out.sx = 0; out.sy = -0.025;
  return out;
}
