// Bodies with a real side to them, for the drawings that stand on a light set: a flat face, pushed back along one direction, lit from above. Same camera as the other drawn devices (iso.ts).
import type { CSSProperties, ReactNode } from 'react';
import { lay, type Cam, type Pt } from './iso';

type P3 = [number, number, number];
const ARC = 10;
/** A rectangle with round corners as points, u to the right and v up. */
export function round(u0: number, v0: number, u1: number, v1: number, r: number): Pt[] {
  return ([[u1 - r, v1 - r, 0], [u0 + r, v1 - r, 1], [u0 + r, v0 + r, 2], [u1 - r, v0 + r, 3]] as P3[]).flatMap(([x, y, q]) => Array.from({ length: ARC + 1 }, (_, i): Pt => { const t = ((q + i / ARC) * Math.PI) / 2; return [x + r * Math.cos(t), y + r * Math.sin(t)]; }));
}
export const ring = (x: number, y: number, r: number, n = 36): Pt[] => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * 2 * Math.PI), y + r * Math.sin((i / n) * 2 * Math.PI)]);
/** A cloud, 100 wide: four circles on a flat floor, walked around as one line. */
const CLOUD: Pt[] = (() => {
  const c = [[17, 17, 17], [37, 34, 20], [62, 33, 23], [82, 18.5, 18.5]], out: Pt[] = [];
  const meet = (a: number[], b: number[]): Pt => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = (a[2] ** 2 - b[2] ** 2 + d * d) / (2 * d), h = Math.sqrt(a[2] ** 2 - m * m), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; return [a[0] + ux * m - uy * h, a[1] + uy * m + ux * h]; };
  const joints = [[17, 0] as Pt, ...[0, 1, 2].map((i) => meet(c[i], c[i + 1])), [82, 0] as Pt];
  c.forEach(([x, y, r], i) => { const at = (p: Pt) => Math.atan2(p[1] - y, p[0] - x); let from = at(joints[i]); const to = at(joints[i + 1]); while (from < to) from += 2 * Math.PI; const n = Math.max(4, Math.round((from - to) * r * 0.32)); for (let j = 0; j <= n; j++) { const t = from + ((to - from) * j) / n; out.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } });
  return out;
})();

const d2 = (p: Pt[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}z`, TONES = 6;
/** The sides of a face pushed by d, sorted by how much light they catch (0 dark to 1 bright). */
function sides(face: Pt[], d: Pt, lit: Pt, min: number): [number, string][] {
  let area = 0; face.forEach((p, i) => { const q = face[(i + 1) % face.length]; area += p[0] * q[1] - q[0] * p[1]; });
  const way = Math.sign(area), bins = new Map<number, string>();
  face.forEach((p, i) => {
    const q = face[(i + 1) % face.length], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey); if (l < 0.01) return;
    const nx = (way * ey) / l, ny = (-way * ex) / l; if (nx * d[0] + ny * d[1] <= min * Math.hypot(...d)) return;
    const t = Math.round(((nx * lit[0] + ny * lit[1] + 1) / 2) * (TONES - 1)); bins.set(t, (bins.get(t) ?? '') + d2([p, q, [q[0] + d[0], q[1] + d[1]], [p[0] + d[0], p[1] + d[1]]]));
  });
  return [...bins].map(([t, s]) => [t / (TONES - 1), s]);
}
export interface SolidProps { /** the face, already on the picture */ face: Pt[]; /** where the body goes from there */ d: Pt; fill: string; /** its sides in shade and in light */ dark: string; light: string; /** where the light comes from, on the picture */ lit?: Pt; edge?: boolean; /** leaves out sides that turn away almost completely: thin slivers on a shape with notches */ min?: number; children?: ReactNode }
export function Solid({ face, d, fill, dark, light, lit = [-0.5, -0.85], edge = true, min = 0, children }: SolidProps) {
  return <>{sides(face, d, lit, min).map(([t, s]) => { const c = `color-mix(in srgb, ${light} ${Math.round(t * 100)}%, ${dark})`; return <path key={t} d={s} style={{ fill: c, stroke: c, strokeWidth: 0.8 }} />; })}<path className={edge ? 'rim' : undefined} d={d2(face)} style={{ fill }} />{children}</>;
}
/** A plate or a block on the floor: its outline seen from above, its top and its bottom. */
export const Block = ({ c, plan, z0, z1, ...p }: { c: Cam; plan: Pt[]; z0: number; z1: number } & Omit<SolidProps, 'face' | 'd'>) => { const a = c(0, 0, z1), b = c(0, 0, z0); return <Solid {...p} face={plan.map(([x, y]) => c(x, y, z1))} d={[b[0] - a[0], b[1] - a[1]]} />; };
/** Something that stands: its outline seen from the front, at y, and how deep it is. */
export const Upright = ({ c, front, y, deep, ...p }: { c: Cam; front: Pt[]; y: number; deep: number } & Omit<SolidProps, 'face' | 'd'>) => { const a = c(0, y, 0), b = c(0, y + deep, 0); return <Solid {...p} face={front.map(([x, z]) => c(x, y, z))} d={[b[0] - a[0], b[1] - a[1]]} />; };
/** A flat drawing w by h on the floor (or on top of something): x to the right, y toward the viewer. */
export const OnTop = ({ c, x0, x1, y0, y1, z, w, h, children }: { c: Cam; x0: number; x1: number; y0: number; y1: number; z: number; w: number; h: number; children: ReactNode }) => <g transform={lay(c(x0, y1, z), c(x1, y1, z), c(x0, y0, z), w, h)}>{children}</g>;
/** ... and on the front of something that stands. */
export const OnFront = ({ c, x0, x1, z0, z1, y, w, h, children }: { c: Cam; x0: number; x1: number; z0: number; z1: number; y: number; w: number; h: number; children: ReactNode }) => <g transform={lay(c(x0, y, z1), c(x1, y, z1), c(x0, y, z0), w, h)}>{children}</g>;
/** The soft shadow of something that stands on the floor here. */
export const Shade = ({ c, id, x0, x1, y0, y1, o = 1 }: { c: Cam; id: string; x0: number; x1: number; y0: number; y1: number; o?: number }) => <OnTop c={c} x0={x0} x1={x1} y0={y0} y1={y1} z={0} w={100} h={100}><circle className="shade" cx="50" cy="50" r="50" fill={`url(#${id}shade)`} opacity={o} /></OnTop>;
export const ShadeDef = ({ id }: { id: string }) => <radialGradient id={`${id}shade`}><stop offset="0.35" stopColor="#0a1830" stopOpacity="0.42" /><stop offset="0.65" stopColor="#0a1830" stopOpacity="0.16" /><stop offset="1" stopColor="#0a1830" stopOpacity="0" /></radialGradient>;
/** A way through the room, from point to point, with round corners. */
export function route(c: Cam, pts: P3[], r = 22): string {
  const p = pts.map((q) => c(...q)); let d = `M${p[0].map((v) => v.toFixed(1)).join(' ')}`;
  for (let i = 1; i < p.length; i++) {
    const [a, b, n] = [p[i - 1], p[i], p[i + 1]]; if (!n) { d += `L${b.map((v) => v.toFixed(1)).join(' ')}`; break; }
    const cut = (q: Pt): Pt => { const l = Math.hypot(q[0] - b[0], q[1] - b[1]), k = Math.min(r, l / 2) / l; return [b[0] + (q[0] - b[0]) * k, b[1] + (q[1] - b[1]) * k]; }, s = cut(a), e = cut(n);
    d += `L${s.map((v) => v.toFixed(1)).join(' ')}Q${b.map((v) => v.toFixed(1)).join(' ')} ${e.map((v) => v.toFixed(1)).join(' ')}`;
  }
  return d;
}

/** A phone that stands on the floor: x from x0, y its front, z up. The screen is a drawing of 200 by 420. */
export function StandingPhone({ c, id, x0, y, w = 4.9, h = 10.3, z = 0, children }: { c: Cam; id: string; x0: number; y: number; w?: number; h?: number; z?: number; children?: ReactNode }) {
  const m = 0.2;
  return (
    <>
      <defs><linearGradient id={`${id}glass`} x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#203a7e" /><stop offset="0.55" stopColor="#0d1c48" /><stop offset="1" stopColor="#070f2a" /></linearGradient><clipPath id={`${id}scr`}><rect width="200" height="420" rx="24" /></clipPath></defs>
      <Upright c={c} front={round(x0, z, x0 + w, z + h, 0.78)} y={y} deep={0.62} fill="#060a16" dark="#33415f" light="#e9effb" />
      <OnFront c={c} x0={x0 + m} x1={x0 + w - m} z0={z + m} z1={z + h - m} y={y} w={200} h={420}><g clipPath={`url(#${id}scr)`}><rect width="200" height="420" fill={`url(#${id}glass)`} />{children}<path d="M0 0h120L30 420H0z" fill="#dbe6ff" opacity="0.05" /></g><rect x="74" y="13" width="52" height="13" rx="6.500" fill="#03050c" /></OnFront>
    </>
  );
}
/** A cloud that stands in the air, w wide. What is on its front is drawn in 100 by 56. */
export function StandingCloud({ c, id, x0, y, z, w, children, style }: { c: Cam; id: string; x0: number; y: number; z: number; w: number; children?: ReactNode; style?: CSSProperties }) {
  const k = w / 100;
  return (
    <g style={style}>
      <defs><linearGradient id={`${id}cloud`} x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" style={{ stopColor: 'var(--cl1)' }} /><stop offset="1" style={{ stopColor: 'var(--cl2)' }} /></linearGradient></defs>
      <Upright c={c} front={CLOUD.map(([u, v]) => [x0 + u * k, z + v * k])} y={y} deep={w * 0.13} min={0.16} fill={`url(#${id}cloud)`} dark="var(--cl3)" light="color-mix(in srgb, var(--cl1) 48%, var(--cl3))" />
      <OnFront c={c} x0={x0} x1={x0 + w} z0={z} z1={z + 56 * k} y={y} w={100} h={56}>{children}</OnFront>
    </g>
  );
}
