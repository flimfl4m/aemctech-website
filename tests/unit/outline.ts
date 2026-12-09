// The outline of every part as points in the device, to check framings without drawing anything.
import { lens, project, type Camera, type PartName, type Travel } from '../../src/core/space';
const sq = (r: number, z: number) => Array.from({ length: 17 }, (_, i) => -r + (i * r) / 8).flatMap((t) => [[t, r, z], [t, -r, z], [r, t, z], [-r, t, z]]);
const ring = (r: number, z: number) => Array.from({ length: 48 }, (_, i) => [Math.cos((i / 24) * Math.PI) * r, Math.sin((i / 24) * Math.PI) * r, z]);
const POINTS: Record<PartName, number[][]> = {
  lens: [...ring(8, 20), ...ring(8.5, 16.8), ...ring(8.5, 13.4), ...sq(8, 10)], frame: [...sq(10.1, 10.5), ...sq(10.1, 7)], detector: [...sq(8.4, 4), ...sq(8.4, 3.1)], board: [...sq(8.4, -0.8), ...sq(8.4, -2.5)], rear: [...sq(8.4, -5.2), ...sq(8.4, -9.6)], shell: [...ring(13.9, 2.4), ...ring(13.9, 0.8), ...sq(9.8, 6.9), ...sq(9.9, -10.5)],
};
/** A part's outline on the stage, as fractions of its width and height. */
export function outline(n: PartName, z: Travel, c: Camera, aspect: number) {
  const [k, ox, oy] = lens(c, aspect, 1);
  return POINTS[n].map(([x, y, d]) => { const [a, b] = project(x, y, d + z[n]); return [(ox + a * k) / aspect, oy - b * k]; });
}
