// The studio: soft-edged light panels around the device, far enough away that moving a part changes nothing. One list for the path tracer
// (scripts/studio, which makes every still and layer) and for "View in 3D" (stage.ts), so both stand in the same light.
export interface Panel { w: number; h: number; at: readonly [number, number, number]; color: number; k: number }
export interface Rig { ground: readonly [number, number, number]; exposure: number; panels: Panel[] }

const p = (w: number, h: number, at: Panel['at'], color: number, k: number): Panel => ({ w, h, at, color, k });
/** View space: the camera looks from +z, the device's front points left. */
export const NIGHT: Rig = {
  ground: [0.016, 0.024, 0.052], exposure: 1.08,
  panels: [
    p(13, 6, [-1, 10, -3], 0xf6f8ff, 9), // overhead, a little behind
    p(6, 12, [-10.5, 2.6, -1.2], 0xfff1e0, 1.5), // soft card, left: what the flat metal faces mirror
    p(6, 6, [-7, 7, 6.5], 0xfff6ec, 5), // key, high and in front: boards, plastics and edges
    p(1.5, 12, [-9.5, 2.5, 5.5], 0xf2f6ff, 9), // strip, front left: the line in the glass
    p(9, 9, [-5, -2, 10], 0x8aa6ff, 0.75), // faint cool fill
    p(3, 12, [9.5, 2.5, -6.5], 0x8fb2ff, 13), // blue rim, behind right
    p(3.6, 9, [10, 3.4, -0.4], 0xb4caff, 3), // side light: the near walls, brighter toward the top and the back
    p(14, 4, [0, -9.5, 2], 0x2b5fe0, 1.1), // floor bounce
  ],
};
/** A pale seamless set, for the light .set ground. */
export const DAY: Rig = {
  ground: [0.24, 0.27, 0.33], exposure: 0.84,
  panels: [p(16, 14, [0, 10, -0.5], 0xffffff, 4.6), p(9, 12, [-11, 4, 1], 0xffffff, 3.6), p(5, 13, [11, 2, -4], 0xe4ecff, 5), p(20, 8, [0, -9, 3], 0xc6d0e2, 0.5)],
};
/** Panels fall off toward their edges like real softboxes. t: -1 to 1 across the panel. */
export const fall = (t: number) => { const q = Math.min(1, Math.max(0, (1 - Math.abs(t)) / 0.55)); return q * q * (3 - 2 * q); };
