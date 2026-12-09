// The camera of the drawn devices: seen from the front, a little from the left and above, without perspective, so a flat picture stays a flat picture.
export type Pt = [number, number];
const C = Math.cos(0.42), S = Math.sin(0.42), U = Math.sin(0.62), V = Math.cos(0.62);
export type Cam = (x: number, y: number, z: number) => Pt;
/** x to the right, y away, z up; `s` is the size of one unit, ox and oy the place of the origin. */
export const camera = (s: number, ox: number, oy: number): Cam => (x, y, z) => [ox + (x * C - y * S) * s, oy - ((x * S + y * C) * U + z * V) * s];
const f = (v: number) => +v.toFixed(1);
export const path = (p: Pt[], close = true) => `M${p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${close ? 'z' : ''}`;
/** The transform that lays a flat drawing, u to the right and v toward the viewer, on a plane given by three of its corners. */
export const lay = (o: Pt, u: Pt, v: Pt, w: number, h: number) => `matrix(${[(u[0] - o[0]) / w, (u[1] - o[1]) / w, (v[0] - o[0]) / h, (v[1] - o[1]) / h, o[0], o[1]].map((n) => +n.toFixed(4)).join(' ')})`;
/** A rectangle with round corners, 2a by 2b, from the front left corner to the right. The long sides are cut into short pieces, so the plate can bend. */
export function outline(a: number, b: number, r: number, n = 12): Pt[] {
  const p: Pt[] = [], arc = (cx: number, cy: number, from: number) => { for (let i = 0; i <= 5; i++) { const t = from + (i / 5) * (Math.PI / 2); p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } }, side = (x0: number, x1: number, y: number) => { for (let i = 1; i < n; i++) p.push([x0 + ((x1 - x0) * i) / n, y]); };
  arc(-a + r, -b + r, Math.PI); side(-a + r, a - r, -b); arc(a - r, -b + r, -Math.PI / 2); arc(a - r, b - r, 0); side(a - r, -a + r, b); arc(-a + r, b - r, Math.PI / 2);
  return p;
}
/** The near wall of a plate: its outline from the far left to the far right of the picture, at the top and back along the bottom. */
export function wall(top: Pt[], bottom: Pt[]): Pt[] {
  let l = 0, r = 0; top.forEach((p, i) => { if (p[0] < top[l][0]) l = i; if (p[0] > top[r][0]) r = i; });
  const run: number[] = []; for (let i = l; ; i = (i + 1) % top.length) { run.push(i); if (i === r) break; }
  return [...run.map((i) => top[i]), ...run.reverse().map((i) => bottom[i])];
}
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
/** How far the i-th of n parts is on its way at k: they leave one after another and all arrive at 1. */
export const turn = (k: number, i: number, n: number, lag = 0.35) => ease((k - (lag * i) / Math.max(1, n - 1)) / (1 - lag));
