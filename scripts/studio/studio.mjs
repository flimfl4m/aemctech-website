// The studio's front desk: give it a camera and a pose, get a picture with transparency.
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { bake, load, pose, R } from './scene.mjs';

/** Heat by part: base, shading, strength, then two warm places (x, y, z, radius). Illustrative, no scale behind it. */
export const HEAT = {
  closed: [{ b: 0.17, e: 0.3, a: 0.75, s: [0, 0, 14, 7.2], t: [0, 0, 8, 12] }, { b: 0.2, e: 0.24, a: 1.5, s: [0, 0, 6, 8.5], t: [0, 0, 5, 11] }, { b: 0.3, e: 0.16, a: 1, s: [0, 0, 5.8, 6.4], t: [0, 0, 5, 9] }, { b: 0.28, e: 0.16, a: 1, s: [-1.6, 1.4, -0.6, 5.4], t: [5.4, 2.2, -0.8, 3.4] }, { b: 0.26, e: 0.16, a: 1, s: [0, 4.2, -7, 5], t: [0, -3.6, -7, 4.4] }, { b: 0.17, e: 0.32, a: 1.7, s: [-2, 2, -2, 12.5], t: [0, 0, 2, 12] }],
};

export async function studio({ tmp, threads = Math.max(4, Math.min(44, os.availableParallelism() - 16)), log = console.log } = {}) {
  const src = await load(tmp), base = bake(src, log), art = Object.fromEntries(['detector', 'board', 'rear'].map((k) => { const a = src.boardArt(k, 1400), s = (u) => { const v = new Uint8Array(new SharedArrayBuffer(u.length)); v.set(u); return v; }; return [k, { n: a.n, rgb: s(a.rgb), gold: s(a.gold) }]; }));
  const pool = Array.from({ length: threads }, () => { const w = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { mats: base.mats, art, BOARD: src.BOARD } }); w.on('error', (e) => { console.error(e); process.exit(1); }); return w; });
  const P = src.PARTS;
  /** o: w, h, ppm (pixels per mm), cx, cy (where the anchor AT falls), z (shift per part), only, hide, vol, n (samples), set, heat, dof, focus, follow (a part to frame as if it had not moved). */
  async function shot(o) {
    const z = P.map((n) => o.z?.[n] ?? 0), scene = pose(base, z, (o.hide ?? []).map((n) => P.indexOf(n))), fz = o.follow ? z[P.indexOf(o.follow)] : 0, at = o.at ?? [0, 0, src.MID];
    const out = new Float32Array(new SharedArrayBuffer(o.w * o.h * 16)), next = new SharedArrayBuffer(4), t = Date.now();
    const job = { scene, z, w: o.w, h: o.h, n: o.n ?? 64, out, next, deep: o.deep ?? 6, rig: { NIGHT: src.NIGHT, DAY: src.DAY }[o.set ?? 'NIGHT'], cam: { m: R(o.pitch ?? src.PITCH, o.yaw ?? src.YAW), dist: o.dist ?? src.DIST, ppm: o.ppm, cx: o.cx ?? o.w / 2, cy: o.cy ?? o.h / 2, at: [at[0], at[1], at[2] + fz] }, mask: o.only ? 1 << P.indexOf(o.only) : 63, vol: o.vol && { ...o.vol, z: fz }, dof: o.dof, focus: o.focus, heat: o.heat, floor: o.floor, aux: o.heat ? null : new Float32Array(new SharedArrayBuffer(o.w * o.h * 28)) };
    const run = (m) => Promise.all(pool.map((w) => new Promise((ok) => { w.once('message', ok); w.postMessage(m); })));
    await run(job);
    if (job.aux) { const to = new Float32Array(new SharedArrayBuffer(o.w * o.h * 16)); await run({ w: o.w, h: o.h, out, aux: job.aux, to, next: new SharedArrayBuffer(4) }); const KEEP = 0.34; for (let i = 0; i < to.length; i++) { const v = to[i]; out[i] = i % 4 === 3 ? v : v + KEEP * Math.max(-0.4 * v, Math.min(0.4 * v, out[i] - v)); } } // a little of the grain stays: it reads as metal, and clean areas would look painted
    log(`  ${o.name ?? ''} ${o.w}x${o.h} ${o.n ?? 64} samples, ${((Date.now() - t) / 1000).toFixed(1)} s`);
    return { w: o.w, h: o.h, data: out, exposure: job.rig.exposure, heat: !!o.heat };
  }
  /** The smallest picture that holds a part (or, with no name, the whole posed device), in picture-plane millimeters: left, top, right, bottom. */
  const bounds = (name, z = {}) => { const b = [1e9, -1e9, -1e9, 1e9], i = P.indexOf(name); for (let t = 0; t < base.T.length / 2; t++) { const q = base.T[t * 2 + 1]; if (name && q !== i) continue; for (let k = 0; k < 3; k++) { const [x, y] = src.project(base.P[t * 9 + k * 3], base.P[t * 9 + k * 3 + 1], base.P[t * 9 + k * 3 + 2] + (z[P[q]] ?? 0)); b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.min(b[3], y); } } return b; };
  return { shot, bounds, src, parts: P, close: () => Promise.all(pool.map((w) => w.terminate())) };
}

// three.js's ACES curve, so "View in 3D" and the stills agree.
const IN = [0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777], OUT = [1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602];
const mul = (m, r, g, b) => [m[0] * r + m[1] * g + m[2] * b, m[3] * r + m[4] * g + m[5] * b, m[6] * r + m[7] * g + m[8] * b], fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081), srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(0, c) ** (1 / 2.4) - 0.055);
// The false color runs from the logo's navy to its amber.
const STOPS = [[0, 0.039, 0.071, 0.188], [0.22, 0.165, 0.173, 0.525], [0.42, 0.482, 0.184, 0.627], [0.62, 0.859, 0.29, 0.357], [0.8, 0.973, 0.659, 0], [1, 1, 0.957, 0.812]];
const ramp = (t) => { t = Math.min(1, Math.max(0, t)); let i = 1; while (i < STOPS.length - 1 && t > STOPS[i][0]) i++; const a = STOPS[i - 1], b = STOPS[i], f = (t - a[0]) / (b[0] - a[0]), s = f * f * (3 - 2 * f) * 0.5 + f * 0.5; return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * s); };

/** Light to 8-bit RGBA. Color fades out under the edge, so nothing halos. */
export function develop(p) {
  const n = p.w * p.h, px = Buffer.alloc(n * 4), d = p.data;
  for (let i = 0; i < n; i++) { const o = i * 4, a = d[o + 3]; if (!a) continue; let c; if (p.heat) c = ramp(d[o]); else { const e = p.exposure / 0.6, [r, g, b] = mul(IN, d[o] * e, d[o + 1] * e, d[o + 2] * e); c = mul(OUT, fit(r), fit(g), fit(b)).map((v) => srgb(Math.min(1, Math.max(0, v)))); } for (let k = 0; k < 3; k++) px[o + k] = Math.round(Math.min(1, Math.max(0, c[k])) * 255); px[o + 3] = Math.round(a * 255); }
  return px;
}
