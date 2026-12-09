// The copper of a circuit board as pixels: traces under the solder mask, vias, bare gold and the printed outlines. No lettering. Pure, so the tracer and WebGL share it.
export type BoardKind = 'detector' | 'board' | 'rear';
export interface BoardArt { n: number; /** sRGB */ rgb: Uint8Array; /** 255 where the gold is bare */ gold: Uint8Array }
export const BOARD = 17.4;
type P = [number, number];
interface Layout { chips: [number, number, number, number][]; bundles: [number, number, number, number, number, number, number][]; seed: number }
// bundles: start x, y; direction in eighths of a turn; number of traces; first run, diagonal, last run (mm); a negative diagonal bends right.
const LAYOUT: Record<BoardKind, Layout> = {
  detector: { seed: 3, chips: [], bundles: [[-7.35, -1.4, 6, 2, 1.1, -0.4, 1.4], [7.2, -2.9, 6, 3, 0.8, -0.4, 1], [7.2, 2.8, 2, 3, 0.7, 0.4, 0.8]] },
  board: { seed: 11, chips: [[-1.6, 1.4, 8.4, 8.4], [5.4, 2.2, 5, 6], [-4.8, -4.85, 3.6, 3.6], [0.4, -5.4, 3, 2.4]], bundles: [[-5.6, 3.8, 4, 6, 0.6, 0.5, 0.4], [-5.6, 0.2, 4, 7, 0.6, -0.5, 0.4], [-2.2, -2.9, 6, 5, 0.3, 0.3, 0.2], [0.4, -2.9, 6, 6, 0.6, 1.3, 2.4], [-3.4, 5.7, 2, 8, 0.4, 0.6, 0.6], [1, 5.7, 2, 6, 0.4, 0.8, 0.6], [2.3, 3.6, 0, 6, 0.4, 0.3, 0.3], [4.6, 5.3, 2, 6, 0.5, -0.9, 0.5], [5.2, -1, 6, 7, 0.5, 0.8, 1.4], [-2.9, -5.2, 0, 4, 0.3, 0.3, 0.4], [7.5, -2, 6, 3, 1.6, -0.4, 2]] },
  rear: { seed: 23, chips: [[-4.4, 4.2, 5.4, 3.6], [3.6, -4.4, 4.2, 4.2]], bundles: [[-1.5, 5.2, 0, 8, 2, -1.6, 3], [-1.5, 2.6, 0, 5, 1.4, -1.6, 2.4], [-6, 2.2, 6, 8, 1.5, 1.4, 1.4], [-2.6, 2.2, 6, 6, 0.5, 0.4, 0.5], [1.3, -3.6, 4, 7, 2.2, 1.4, 1.6], [4.6, -2.1, 2, 6, 0.5, 0.3, 0.3], [5.8, -5.6, 0, 4, 0.6, 0.5, 0.4], [2, -6.6, 6, 6, 0.3, 0.3, 0.2]] },
};
const MASK = { pour: [13, 92, 74], gap: [6, 52, 45], trace: [38, 132, 102], gold: [226, 176, 84], ink: [214, 224, 226], hole: [4, 8, 10] };

export function boardArt(kind: BoardKind, n = 512): BoardArt {
  const L = LAYOUT[kind], k = n / BOARD, rgb = new Uint8Array(n * n * 3), gold = new Uint8Array(n * n);
  let s = L.seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n * n; i++) rgb.set(MASK.pour, i * 3);
  // Paints everything closer than r to a line, with a soft edge of one pixel.
  const stroke = (a: P, b: P, r: number, c: number[], bare = 0) => {
    const x0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r + BOARD / 2) * k) - 1), x1 = Math.min(n - 1, Math.ceil((Math.max(a[0], b[0]) + r + BOARD / 2) * k) + 1), y0 = Math.max(0, Math.floor((BOARD / 2 - Math.max(a[1], b[1]) - r) * k) - 1), y1 = Math.min(n - 1, Math.ceil((BOARD / 2 - Math.min(a[1], b[1]) + r) * k) + 1);
    const dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const px = (i + 0.5) / k - BOARD / 2, py = BOARD / 2 - (j + 0.5) / k, t = Math.min(1, Math.max(0, ((px - a[0]) * dx + (py - a[1]) * dy) / q));
      const o = Math.min(1, Math.max(0, (r - Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy)) * k + 0.5)); if (!o) continue;
      const m = j * n + i; for (let h = 0; h < 3; h++) rgb[m * 3 + h] += (c[h] - rgb[m * 3 + h]) * o;
      gold[m] += (bare * 255 - gold[m]) * o;
    }
  };
  const lines: [P, P][] = [], vias: P[] = [];
  for (const [x, y, dir, count, a, d, b] of L.bundles) for (let i = 0; i < count; i++) {
    const t = (dir * Math.PI) / 4, u: P = [Math.cos(t), Math.sin(t)], v: P = [-u[1], u[0]], off = (i - (count - 1) / 2) * 0.36, side = Math.sign(d), bend = off * side * 0.414;
    const p0: P = [x + v[0] * off, y + v[1] * off], l1 = a - bend, p1: P = [p0[0] + u[0] * l1, p0[1] + u[1] * l1], e: P = [(u[0] + v[0] * side) * Math.abs(d), (u[1] + v[1] * side) * Math.abs(d)], p2: P = [p1[0] + e[0], p1[1] + e[1]], l2 = b * (0.75 + 0.5 * rnd()), p3: P = [p2[0] + u[0] * l2, p2[1] + u[1] * l2];
    lines.push([p0, p1], [p1, p2], [p2, p3]); vias.push(p3);
  }
  // The package's pads fan out: every second one a little farther, as on a real board.
  if (kind === 'detector') for (let i = -7; i <= 7; i++) for (const q of [1, -1]) { const x = i * 0.8, far = i % 2 ? 0.75 : 0.3, p: P[] = [[x, 6.55 * q], [x, (6.75 + far / 2) * q], [x - Math.sign(i) * 0.12, (6.87 + far / 2) * q], [x - Math.sign(i) * 0.12, (6.8 + far) * q]]; for (let j = 1; j < 4; j++) lines.push([p[j - 1], p[j]]); vias.push(p[3]); }
  for (const [a, b] of lines) stroke(a, b, 0.17, MASK.gap);
  for (const [a, b] of lines) stroke(a, b, 0.075, MASK.trace);
  // The ends of the traces, then gold stitching along the edge.
  const ends = vias.splice(0);
  for (const v of ends) { stroke(v, v, 0.2, MASK.trace); stroke(v, v, 0.07, MASK.gap); } // under the mask
  for (let i = -7; i <= 7; i++) if (Math.abs(i) < 6) for (const q of [-8.25, 8.25]) { if (q < 0 || kind !== 'board') vias.push([i * 1.08, q]); if (kind !== 'detector' || q > 0 || i < -1 || i > 3) vias.push([q, i * 1.08]); }
  for (const v of vias) { if (Math.max(Math.abs(v[0]), Math.abs(v[1])) > 8.4) continue; stroke(v, v, 0.25, MASK.gap); stroke(v, v, 0.17, MASK.gold, 1); stroke(v, v, 0.075, MASK.hole); }
  for (const [x, y, w, h] of L.chips) { const a = x - w / 2, b = x + w / 2, c = y - h / 2, d = y + h / 2, q = Math.min(1, w / 5); for (const [m, o, sx, sy] of [[a, c, 1, 1], [b, c, -1, 1], [a, d, 1, -1], [b, d, -1, -1]] as const) { stroke([m, o], [m + q * sx, o], 0.055, MASK.ink); stroke([m, o], [m, o + q * sy], 0.055, MASK.ink); } stroke([a - 0.35, d], [a - 0.35, d], 0.13, MASK.ink); }
  return { n, rgb, gold };
}
