// Turns src/three/core/model.ts into plain triangle arrays and a bounding volume tree that every worker shares.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const ROOT = path.resolve(import.meta.dirname, '../..');
export const R = (pitch, yaw) => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch); return [cy, 0, sy, sy * sx, cx, -cy * sx, -sy * cx, sx, cy * cx]; }; // rows: device to view
const shared = (A, n) => new A(new SharedArrayBuffer(Math.max(8, n * A.BYTES_PER_ELEMENT)));

/** The model, the light and the board art, bundled from src so there is one source of truth. */
export async function load(tmp) {
  const b = await rolldown({ input: { core: `${ROOT}/scripts/studio/entry.ts` }, logLevel: 'silent', platform: 'node' });
  await b.write({ dir: tmp, format: 'esm', entryFileNames: '[name].mjs' });
  return import(`${pathToFileURL(`${tmp}/core.mjs`)}?t=${Date.now()}`);
}

export function bake(src, log = () => {}) {
  const core = src.buildCore({ fine: true }), mats = [], ids = new Map(), P = [], N = [], T = [];
  const matId = (m) => { if (!ids.has(m)) { ids.set(m, mats.length); const u = m.userData ?? {}; mats.push({ rgb: [m.color.r, m.color.g, m.color.b], rough: m.roughness, metal: u.art ? 0 : m.metalness, coat: m.clearcoat ?? 0, coatRough: m.clearcoatRoughness ?? 0, bump: ['', 'cast', 'lathe', 'mill'].indexOf(u.bump ?? ''), amount: u.amount ?? 0, film: u.film ?? 0, art: u.art ?? '', array: !!u.array }); } return ids.get(m); };
  core.root.updateMatrixWorld(true);
  const v = new src.THREE.Vector3(), nm = new src.THREE.Matrix3();
  src.PARTS.forEach((name, part) => core.parts[name].traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry, pos = g.attributes.position, nor = g.attributes.normal, idx = g.index, count = idx ? idx.count : pos.count; nm.getNormalMatrix(o.matrixWorld);
    const multi = Array.isArray(o.material), groups = multi ? g.groups : [{ start: 0, count, materialIndex: 0 }];
    for (const gr of groups) { const id = matId(multi ? o.material[gr.materialIndex] : o.material); for (let i = gr.start; i < gr.start + gr.count; i += 3) { const a = P.length; for (let k = 0; k < 3; k++) { const q = idx ? idx.getX(i + k) : i + k; v.fromBufferAttribute(pos, q).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(nor, q).applyNormalMatrix(nm); N.push(v.x, v.y, v.z); } const e = (j, k) => P[a + j * 3 + k] - P[a + k], cx = e(1, 1) * e(2, 2) - e(1, 2) * e(2, 1), cy = e(1, 2) * e(2, 0) - e(1, 0) * e(2, 2), cz = e(1, 0) * e(2, 1) - e(1, 1) * e(2, 0); if (Math.hypot(cx, cy, cz) < 1e-9) { P.length = N.length = a; continue; } T.push(id, part); } }
  }));
  log(`${T.length / 2} triangles`);
  return { P: Float32Array.from(P), N: Float32Array.from(N), T: Int32Array.from(T), mats };
}

/** The scene in one pose: parts shifted along the axis, `hide` left out, tree built. */
export function pose(base, z, hide = []) {
  const keep = []; for (let i = 0; i < base.T.length / 2; i++) if (!hide.includes(base.T[i * 2 + 1])) keep.push(i);
  const n = keep.length, box = new Float32Array(n * 6), cen = new Float32Array(n * 3), P = new Float32Array(n * 9), order = Int32Array.from({ length: n }, (_, i) => i);
  keep.forEach((t, i) => { const dz = z[base.T[t * 2 + 1]] ?? 0; for (let k = 0; k < 9; k++) P[i * 9 + k] = base.P[t * 9 + k] + (k % 3 === 2 ? dz : 0); for (let a = 0; a < 3; a++) { const q = [P[i * 9 + a], P[i * 9 + 3 + a], P[i * 9 + 6 + a]]; box[i * 6 + a] = Math.min(...q); box[i * 6 + 3 + a] = Math.max(...q); cen[i * 3 + a] = (box[i * 6 + a] + box[i * 6 + 3 + a]) / 2; } });
  const nodes = shared(Float32Array, n * 2 * 8), info = shared(Int32Array, n * 2 * 2); let used = 1;
  const BINS = 16, bn = new Int32Array(BINS), bb = new Float32Array(BINS * 6), area = (b, o = 0) => { const x = b[o + 3] - b[o], y = b[o + 4] - b[o + 1], w = b[o + 5] - b[o + 2]; return x < 0 ? 0 : x * y + y * w + w * x; };
  const stack = [[0, 0, n]];
  while (stack.length) {
    const [id, s, e] = stack.pop(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], cl = [1e9, 1e9, 1e9], ch = [-1e9, -1e9, -1e9];
    for (let i = s; i < e; i++) { const t = order[i]; for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], box[t * 6 + a]); hi[a] = Math.max(hi[a], box[t * 6 + 3 + a]); cl[a] = Math.min(cl[a], cen[t * 3 + a]); ch[a] = Math.max(ch[a], cen[t * 3 + a]); } }
    nodes.set([...lo, ...hi], id * 8);
    let best = Infinity, bx = -1, cutAt = 0;
    if (e - s > 4) for (let a = 0; a < 3; a++) {
      const w = ch[a] - cl[a]; if (w < 1e-7) continue;
      bn.fill(0); for (let b = 0; b < BINS; b++) bb.set([1e9, 1e9, 1e9, -1e9, -1e9, -1e9], b * 6);
      for (let i = s; i < e; i++) { const t = order[i], b = Math.min(BINS - 1, ((cen[t * 3 + a] - cl[a]) / w * BINS) | 0); bn[b]++; for (let q = 0; q < 3; q++) { bb[b * 6 + q] = Math.min(bb[b * 6 + q], box[t * 6 + q]); bb[b * 6 + 3 + q] = Math.max(bb[b * 6 + 3 + q], box[t * 6 + 3 + q]); } }
      const right = new Float64Array(BINS), acc = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; let c = 0;
      const grow = (b) => { for (let q = 0; q < 3; q++) { acc[q] = Math.min(acc[q], bb[b * 6 + q]); acc[q + 3] = Math.max(acc[q + 3], bb[b * 6 + 3 + q]); } };
      for (let b = BINS - 1; b > 0; b--) { grow(b); c += bn[b]; right[b] = c ? area(acc) * c : 0; }
      acc.splice(0, 6, 1e9, 1e9, 1e9, -1e9, -1e9, -1e9); c = 0;
      for (let b = 0; b < BINS - 1; b++) { grow(b); c += bn[b]; if (!c || c === e - s) continue; const cost = area(acc) * c + right[b + 1]; if (cost < best) { best = cost; bx = a; cutAt = b + 1; } }
    }
    if (bx < 0) { info[id * 2] = s; info[id * 2 + 1] = e - s; continue; }
    const w = ch[bx] - cl[bx]; let m = s; for (let i = s; i < e; i++) { const t = order[i]; if (Math.min(BINS - 1, ((cen[t * 3 + bx] - cl[bx]) / w * BINS) | 0) < cutAt) { order[i] = order[m]; order[m++] = t; } }
    const l = used; used += 2; info[id * 2] = l; info[id * 2 + 1] = -1 - bx; stack.push([l, s, m], [l + 1, m, e]);
  }
  const V = shared(Float32Array, n * 9), N = shared(Float32Array, n * 9), T = shared(Int32Array, n * 2);
  order.forEach((t, i) => { for (let a = 0; a < 3; a++) { V[i * 9 + a] = P[t * 9 + a]; V[i * 9 + 3 + a] = P[t * 9 + 3 + a] - P[t * 9 + a]; V[i * 9 + 6 + a] = P[t * 9 + 6 + a] - P[t * 9 + a]; } const k = keep[t]; N.set(base.N.subarray(k * 9, k * 9 + 9), i * 9); T[i * 2] = base.T[k * 2]; T[i * 2 + 1] = base.T[k * 2 + 1]; });
  return { nodes, info, V, N, T };
}
