// A small path tracer: softbox light sampled directly, GGX metal, clear coats and thin films. Every worker takes rows until none are left.
import { parentPort, workerData } from 'node:worker_threads';

const { scene: S, mats, art, BOARD } = workerData;
const { nodes, info, V, N, T } = S ?? {};
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19], TAB = new Float32Array(8 * 4096);
PRIMES.forEach((b, d) => { for (let i = 0; i < 4096; i++) { let f = 1, x = 0, k = i + 1; while (k > 0) { f /= b; x += f * (k % b); k = Math.floor(k / b); } TAB[d * 4096 + i] = x; } });
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
const hex = (c) => [lin(((c >> 16) & 255) / 255), lin(((c >> 8) & 255) / 255), lin((c & 255) / 255)];
const fall = (t) => { const q = Math.min(1, Math.max(0, (1 - Math.abs(t)) / 0.55)); return q * q * (3 - 2 * q); };
const LAMBDA = [630, 532, 465];

let nodesS = nodes, infoS = info, VS = V, NS = N, TS = T;
const stack = new Int32Array(128);
const hit = { t: 0, i: -1, u: 0, v: 0 };
/** Nearest hit on the parts in `mask`; with `any`, stops at the first. */
function trace(ox, oy, oz, dx, dy, dz, tmin, tmax, mask, any) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, id = 0, best = tmax; hit.i = -1;
  for (;;) {
    const o = id * 8;
    let a = (nodesS[o] - ox) * ix, b = (nodesS[o + 3] - ox) * ix, lo = a < b ? a : b, hi = a < b ? b : a;
    a = (nodesS[o + 1] - oy) * iy; b = (nodesS[o + 4] - oy) * iy; if (a > b) { const q = a; a = b; b = q; } if (a > lo) lo = a; if (b < hi) hi = b;
    a = (nodesS[o + 2] - oz) * iz; b = (nodesS[o + 5] - oz) * iz; if (a > b) { const q = a; a = b; b = q; } if (a > lo) lo = a; if (b < hi) hi = b;
    if (hi * 1.0000004 >= lo && hi >= tmin && lo <= best) {
      const l = infoS[id * 2], c = infoS[id * 2 + 1];
      if (c < 0) { const ax = -1 - c, neg = (ax === 0 ? dx : ax === 1 ? dy : dz) < 0; if (neg) { stack[sp++] = l; id = l + 1; } else { stack[sp++] = l + 1; id = l; } continue; }
      for (let i = l; i < l + c; i++) {
        if (!((mask >> TS[i * 2 + 1]) & 1)) continue;
        const k = i * 9, e1x = VS[k + 3], e1y = VS[k + 4], e1z = VS[k + 5], e2x = VS[k + 6], e2y = VS[k + 7], e2z = VS[k + 8];
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det > -1e-12 && det < 1e-12) continue;
        const f = 1 / det, sx = ox - VS[k], sy = oy - VS[k + 1], sz = oz - VS[k + 2], u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue;
        const t = (e2x * qx + e2y * qy + e2z * qz) * f; if (t > tmin && t < best) { best = t; hit.t = t; hit.i = i; hit.u = u; hit.v = v; if (any) return true; }
      }
    }
    if (!sp) return hit.i >= 0;
    id = stack[--sp];
  }
}
const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const noise1 = (x) => { const i = Math.floor(x), f = x - i; return hash(i) + (hash(i + 1) - hash(i)) * f * f * (3 - 2 * f); };
const h3 = (x, y, z) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)) | 0; n = Math.imul(n ^ (n >>> 15), 0x85ebca6b); n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const noise3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k, l = (a, b, t) => a + (b - a) * t; return l(l(l(h3(i, j, k), h3(i + 1, j, k), fx), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), fx), fy), l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), fx), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), fx), fy), fz) - 0.5; };

function render(job) {
  const { w, h, cam, rig, out, next, n: spp, mask = 63, deep = 6, vol, dof = 0, focus = 0, heat } = job, [m0, m1, m2, m3, m4, m5, m6, m7, m8] = cam.m;
  const panels = rig.panels.map((p) => { const len = Math.hypot(...p.at), n = p.at.map((x) => x / len), c = hex(p.color).map((x) => x * p.k); let ux = n[2], uz = -n[0]; const ul = Math.hypot(ux, uz); ux /= ul; uz /= ul; return { n, len, u: [ux, 0, uz], v: [n[1] * uz, n[2] * ux - n[0] * uz, -n[1] * ux], hw: p.w / 2, hh: p.h / 2, c, pow: (c[0] + c[1] + c[2]) * p.w * p.h / (len * len) }; });
  const total = panels.reduce((a, p) => a + p.pow, 0); panels.forEach((p) => { p.p = p.pow / total; });
  const env = [0, 0, 0]; let envPdf = 0;
  // View-space direction to light; also how likely the direct sampling was to choose it.
  const light = (x, y, z) => { env[0] = rig.ground[0]; env[1] = rig.ground[1]; env[2] = rig.ground[2]; envPdf = 0; for (const p of panels) { const c = x * p.n[0] + y * p.n[1] + z * p.n[2]; if (c <= 1e-4) continue; const t = p.len / c, a = (t * (x * p.u[0] + z * p.u[2])) / p.hw, b = (t * (x * p.v[0] + y * p.v[1] + z * p.v[2])) / p.hh; if (a <= -1 || a >= 1 || b <= -1 || b >= 1) continue; const f = fall(a) * fall(b); env[0] += p.c[0] * f; env[1] += p.c[1] * f; env[2] += p.c[2] * f; envPdf += (p.p * t * t) / (c * 4 * p.hw * p.hh); } };
  let seed = 1; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; };
  const shift = new Float32Array(8);
  // Surface under the ray.
  let M0 = false, nx, ny, nz, gx, gy, gz, cr, cg, cb, rough, metal, coat, coatRough, film;
  const b = [0, 0, 0]; let bPdf = 0;
  const D = (c, a) => { const q = c * c * (a * a - 1) + 1; return (a * a) / (Math.PI * q * q); }, G1 = (c, a) => (2 * c) / (c + Math.sqrt(a * a + (1 - a * a) * c * c));
  // BSDF times cosine, with its sampling density, for directions out (v) and in (l).
  const evalBsdf = (vx, vy, vz, lx, ly, lz) => {
    b[0] = b[1] = b[2] = 0; bPdf = 0; const nl = nx * lx + ny * ly + nz * lz, nv = Math.max(1e-3, nx * vx + ny * vy + nz * vz); if (nl <= 0 || gx * lx + gy * ly + gz * lz <= 0) return;
    let hx = vx + lx, hy = vy + ly, hz = vz + lz; const hl = 1 / Math.hypot(hx, hy, hz); hx *= hl; hy *= hl; hz *= hl; const nh = Math.min(1, nx * hx + ny * hy + nz * hz), vh = Math.max(0, vx * hx + vy * hy + vz * hz), sch = (1 - vh) ** 5;
    const a = rough * rough, d = D(nh, a) * G1(nv, a), sp = (d * G1(nl, a)) / (4 * nv), under = coat ? 1 - coat * (0.04 + 0.96 * sch) : 1; let pd = 1 - metal, ps = 1; const tot = pd * 0.6 + ps + coat * 0.6; pd = (pd * 0.6) / tot; ps /= tot;
    for (let k = 0; k < 3; k++) {
      const c = k === 0 ? cr : k === 1 ? cg : cb; let f0 = 0.04 + (c - 0.04) * metal;
      if (film) { const s2 = 1 - vh * vh, ph = (4 * Math.PI * 1.9 * film * Math.sqrt(1 - s2 / 3.61)) / LAMBDA[k]; f0 = (0.05 + 0.95 * (0.5 - 0.5 * Math.cos(ph))) * (M0 ? 0.72 : 0.42); }
      const F = f0 + (1 - f0) * sch; b[k] = (F * sp + (1 - metal) * (1 - F) * c * nl / Math.PI) * under;
    }
    bPdf = ps * d / (4 * nv) + pd * nl / Math.PI;
    if (coat) { const ca = coatRough * coatRough, cd = D(nh, ca) * G1(nv, ca), s = (coat * (0.04 + 0.96 * sch) * cd * G1(nl, ca)) / (4 * nv); b[0] += s; b[1] += s; b[2] += s; bPdf += (coat * 0.6 / tot) * cd / (4 * nv); }
  };
  const L = new Int32Array(next); // row counter
  for (let y; (y = Atomics.add(L, 0, 1)) < h;) for (let x = 0; x < w; x++) {
    seed = (h3(x, y, 1) * 4294967295) | 1; rnd(); rnd(); for (let i = 0; i < 8; i++) shift[i] = rnd();
    let R = 0, Gr = 0, B = 0, A = 0, R2 = 0, G2 = 0, B2 = 0, ax = 0, ay = 0, az = 0, al = 0;
    for (let s = 0; s < spp; s++) {
      const q = (d) => { const v = TAB[d * 4096 + (s & 4095)] + shift[d]; return v - (v | 0); };
      const X = (x + q(0) - cam.cx) / cam.ppm, Y = (cam.cy - y - q(1)) / cam.ppm;
      // Thin lens: start on the aperture, aim at where the ray meets the plane in focus.
      let ex = 0, ey = 0, dx = X, dy = Y, dz = -cam.dist; if (dof) { const r = Math.sqrt(rnd()) * dof, t = rnd() * Math.PI * 2, f = (cam.dist - focus) / cam.dist; ex = Math.cos(t) * r; ey = Math.sin(t) * r; dx = X * f - ex; dy = Y * f - ey; dz = -(cam.dist - focus); }
      let k = 1 / Math.hypot(dx, dy, dz); dx *= k; dy *= k; dz *= k;
      // To device space.
      let ox = m0 * ex + m3 * ey + m6 * cam.dist + cam.at[0], oy = m1 * ex + m4 * ey + m7 * cam.dist + cam.at[1], oz = m2 * ex + m5 * ey + m8 * cam.dist + cam.at[2];
      let rx = m0 * dx + m3 * dy + m6 * dz, ry = m1 * dx + m4 * dy + m7 * dz, rz = m2 * dx + m5 * dy + m8 * dz, t0 = 1;
      if (vol) { // The housing's near and far halves meet at the space the boards sit in.
        let lo = -1e9, hi = 1e9; const o = [ox, oy, oz - vol.z], d = [rx, ry, rz]; for (let a = 0; a < 3; a++) { const i = 1 / d[a], p = (vol.lo[a] - o[a]) * i, r = (vol.hi[a] - o[a]) * i; lo = Math.max(lo, Math.min(p, r)); hi = Math.min(hi, Math.max(p, r)); }
        if (vol.far) { if (lo >= hi) continue; t0 = lo; if (!trace(ox, oy, oz, rx, ry, rz, t0, 1e9, mask, false)) continue; } else if (!trace(ox, oy, oz, rx, ry, rz, t0, lo < hi ? lo : 1e9, mask, false)) continue;
      } else if (!trace(ox, oy, oz, rx, ry, rz, t0, 1e9, mask, false)) {
        // A shadow on the floor: half of it is how much of the light from above the device keeps from this spot, half how closely it stands over it. The second half grounds it.
        if (!job.floor || ry >= 0) continue; const t = (job.floor.y - oy) / ry, fx = ox + rx * t, fz = oz + rz * t, P = panels[0], near = s & 1; let wx, wy, wz;
        if (near) { const r = Math.sqrt(q(3)), a = q(4) * Math.PI * 2; wx = r * Math.cos(a); wz = r * Math.sin(a); wy = Math.sqrt(1 - r * r); }
        else { const a1 = (q(3) * 2 - 1) * P.hw, a2 = (q(4) * 2 - 1) * P.hh, vx = P.n[0] * P.len + P.u[0] * a1 + P.v[0] * a2, vy = P.n[1] * P.len + P.v[1] * a2, vz = P.n[2] * P.len + P.u[2] * a1 + P.v[2] * a2, il = 1 / Math.hypot(vx, vy, vz); wx = (m0 * vx + m3 * vy + m6 * vz) * il; wy = (m1 * vx + m4 * vy + m7 * vz) * il; wz = (m2 * vx + m5 * vy + m8 * vz) * il; }
        if (trace(fx, job.floor.y, fz, wx, wy, wz, 1e-3, near ? 9 : 1e9, 63, true)) { A += job.floor.k; R += 0.004 * job.floor.k; Gr += 0.011 * job.floor.k; B += 0.035 * job.floor.k; } continue;
      }
      A++;
      let tr = 1, tg = 1, tb = 1, lr = 0, lg = 0, lb = 0;
      for (let depth = 0; ; depth++) {
        const i = hit.i, u = hit.u, v = hit.v, j = i * 9, o = 1 - u - v, t = hit.t, M = mats[TS[i * 2]];
        const px = ox + rx * t, py = oy + ry * t, pz = oz + rz * t, lz0 = pz - (job.z[TS[i * 2 + 1]] ?? 0);
        gx = VS[j + 4] * VS[j + 8] - VS[j + 5] * VS[j + 7]; gy = VS[j + 5] * VS[j + 6] - VS[j + 3] * VS[j + 8]; gz = VS[j + 3] * VS[j + 7] - VS[j + 4] * VS[j + 6]; k = 1 / Math.hypot(gx, gy, gz); if (gx * rx + gy * ry + gz * rz > 0) k = -k; gx *= k; gy *= k; gz *= k;
        nx = NS[j] * o + NS[j + 3] * u + NS[j + 6] * v; ny = NS[j + 1] * o + NS[j + 4] * u + NS[j + 7] * v; nz = NS[j + 2] * o + NS[j + 5] * u + NS[j + 8] * v; k = 1 / Math.hypot(nx, ny, nz); if (nx * gx + ny * gy + nz * gz < 0) k = -k; nx *= k; ny *= k; nz *= k;
        if (heat) { const H = heat[TS[i * 2 + 1]], f = Math.abs(nx * rx + ny * ry + nz * rz), d1 = ((px - H.s[0]) ** 2 + (py - H.s[1]) ** 2 + (lz0 - H.s[2]) ** 2) / (H.s[3] * H.s[3]), d2 = ((px - H.t[0]) ** 2 + (py - H.t[1]) ** 2 + (lz0 - H.t[2]) ** 2) / (H.t[3] * H.t[3]); lr += H.b + (M.metal > 0.8 ? -0.05 : M.rgb[0] + M.rgb[1] + M.rgb[2] < 0.05 ? 0.05 : 0) + (M.film ? H.film ?? 0 : 0) + H.e * (f - 0.5) + H.a * (0.56 * Math.exp(-d1) + 0.22 * Math.exp(-d2)); break; }
        cr = M.rgb[0]; cg = M.rgb[1]; cb = M.rgb[2]; rough = M.rough; metal = M.metal; coat = M.coat; coatRough = M.coatRough; film = M.film; M0 = M.array;
        if (M.art) { const a = art[M.art], ax = Math.min(a.n - 1, Math.max(0, ((px / BOARD + 0.5) * a.n) | 0)), ay = Math.min(a.n - 1, Math.max(0, ((0.5 - py / BOARD) * a.n) | 0)), q0 = ay * a.n + ax, g = nz > 0 ? a.gold[q0] / 255 : 0; cr = LIN[a.rgb[q0 * 3]]; cg = LIN[a.rgb[q0 * 3 + 1]]; cb = LIN[a.rgb[q0 * 3 + 2]]; metal = g; coat *= 1 - g; rough = rough * (1 - g) + 0.26 * g; }
        if (depth === 0) { ax += nx; ay += ny; az += nz; al += Math.cbrt(cg) + metal * 0.3; }
        if (M.array) film += 4.5 * px - 3 * py; // the array's color drifts across the die
        if (M.bump) { // sub-pixel scratches as random slopes, plus a little that stays in place
          let sx = 0, sy = 0, sz = 0; const am = M.amount;
          if (M.bump === 2) { const r = Math.hypot(px, py) || 1, g = (rnd() + rnd() - 1) * am * 1.2 + (noise1(r * 14) - 0.5) * am * 0.35; sx = (px / r) * g; sy = (py / r) * g; } else if (M.bump === 3) sz = (rnd() + rnd() - 1) * am * 1.2 + (noise1(lz0 * 13) - 0.5) * am * 0.3; else { const f = 7, j = 0.5; sx = (j * noise3(px * f, py * f, lz0 * f) + rnd() - 0.5) * am; sy = (j * noise3(px * f + 31, py * f, lz0 * f) + rnd() - 0.5) * am; sz = (j * noise3(px * f, py * f + 57, lz0 * f) + rnd() - 0.5) * am; }
          nx += sx; ny += sy; nz += sz; k = 1 / Math.hypot(nx, ny, nz); nx *= k; ny *= k; nz *= k;
        }
        if (nx * rx + ny * ry + nz * rz > -0.02) { nx = gx; ny = gy; nz = gz; }
        const hx = px + gx * 2e-4, hy = py + gy * 2e-4, hz = pz + gz * 2e-4, vx = -rx, vy = -ry, vz = -rz, first = depth === 0;
        // Straight to a softbox.
        let c = first ? q(2) : rnd(), P = panels[panels.length - 1]; for (const p of panels) { if (c < p.p) { P = p; break; } c -= p.p; }
        const a1 = ((first ? q(3) : rnd()) * 2 - 1) * P.hw, a2 = ((first ? q(4) : rnd()) * 2 - 1) * P.hh; let wx = P.n[0] * P.len + P.u[0] * a1 + P.v[0] * a2, wy = P.n[1] * P.len + P.v[1] * a2, wz = P.n[2] * P.len + P.u[2] * a1 + P.v[2] * a2; k = 1 / Math.hypot(wx, wy, wz); wx *= k; wy *= k; wz *= k;
        let ddx = m0 * wx + m3 * wy + m6 * wz, ddy = m1 * wx + m4 * wy + m7 * wz, ddz = m2 * wx + m5 * wy + m8 * wz; evalBsdf(vx, vy, vz, ddx, ddy, ddz);
        if (bPdf > 0) { light(wx, wy, wz); const lp = envPdf, wgt = lp / (lp * lp + bPdf * bPdf); if (lp > 0 && b[0] + b[1] + b[2] > 1e-6 && !trace(hx, hy, hz, ddx, ddy, ddz, 1e-4, 1e9, 63, true)) { const c3 = first ? 1e9 : 6; lr += Math.min(c3, tr * b[0] * (env[0] - rig.ground[0]) * wgt); lg += Math.min(c3, tg * b[1] * (env[1] - rig.ground[1]) * wgt); lb += Math.min(c3, tb * b[2] * (env[2] - rig.ground[2]) * wgt); } }
        if (depth >= deep) break;
        // On to the next surface.
        const tot = (1 - metal) * 0.6 + 1 + coat * 0.6, pick = (first ? q(5) : rnd()) * tot, u1 = first ? q(6) : rnd(), u2 = first ? q(7) : rnd(), sg = nz >= 0 ? 1 : -1, aa = -1 / (sg + nz), bb = nx * ny * aa, t1x = 1 + sg * nx * nx * aa, t1y = sg * bb, t1z = -sg * nx, t2x = bb, t2y = sg + ny * ny * aa, t2z = -ny;
        if (pick < (1 - metal) * 0.6) { const r = Math.sqrt(u1), th = u2 * Math.PI * 2, z = Math.sqrt(Math.max(0, 1 - u1)); ddx = t1x * r * Math.cos(th) + t2x * r * Math.sin(th) + nx * z; ddy = t1y * r * Math.cos(th) + t2y * r * Math.sin(th) + ny * z; ddz = t1z * r * Math.cos(th) + t2z * r * Math.sin(th) + nz * z; }
        else { // visible-normal sampling
          const al = pick < (1 - metal) * 0.6 + 1 ? rough * rough : coatRough * coatRough, vlx = vx * t1x + vy * t1y + vz * t1z, vly = vx * t2x + vy * t2y + vz * t2z, vlz = Math.max(1e-3, vx * nx + vy * ny + vz * nz);
          let ax = al * vlx, ay = al * vly, az = vlz; k = 1 / Math.hypot(ax, ay, az); ax *= k; ay *= k; az *= k; const ls = ax * ax + ay * ay, il = ls > 1e-12 ? 1 / Math.sqrt(ls) : 0, T1x = ls > 1e-12 ? -ay * il : 1, T1y = ls > 1e-12 ? ax * il : 0, T2x = -az * T1y, T2y = az * T1x, T2z = ax * T1y - ay * T1x;
          const r = Math.sqrt(u1), ph = u2 * Math.PI * 2, p1 = r * Math.cos(ph), s5 = 0.5 * (1 + az), p2 = (1 - s5) * Math.sqrt(1 - p1 * p1) + s5 * r * Math.sin(ph), p3 = Math.sqrt(Math.max(0, 1 - p1 * p1 - p2 * p2)); let mx = (p1 * T1x + p2 * T2x + p3 * ax) * al, my = (p1 * T1y + p2 * T2y + p3 * ay) * al, mz = Math.max(1e-6, p2 * T2z + p3 * az); k = 1 / Math.hypot(mx, my, mz); mx *= k; my *= k; mz *= k;
          const d2 = 2 * (vlx * mx + vly * my + vlz * mz), lx = d2 * mx - vlx, ly = d2 * my - vly, lz = d2 * mz - vlz; ddx = t1x * lx + t2x * ly + nx * lz; ddy = t1y * lx + t2y * ly + ny * lz; ddz = t1z * lx + t2z * ly + nz * lz;
        }
        evalBsdf(vx, vy, vz, ddx, ddy, ddz); if (bPdf <= 1e-9) break; const pdf = bPdf; tr *= b[0] / pdf; tg *= b[1] / pdf; tb *= b[2] / pdf; const top = Math.max(tr, tg, tb); if (top < 1e-3) break;
        if (depth > 2) { const keep = Math.min(0.95, top); if (rnd() > keep) break; tr /= keep; tg /= keep; tb /= keep; }
        ox = hx; oy = hy; oz = hz; rx = ddx; ry = ddy; rz = ddz;
        if (!trace(ox, oy, oz, rx, ry, rz, 1e-4, 1e9, 63, false)) { light(m0 * rx + m1 * ry + m2 * rz, m3 * rx + m4 * ry + m5 * rz, m6 * rx + m7 * ry + m8 * rz); const wgt = (pdf * pdf) / (pdf * pdf + envPdf * envPdf), c3 = first ? 1e9 : 6, e = (v0, g0) => g0 + (v0 - g0) * wgt; lr += Math.min(c3, tr * e(env[0], rig.ground[0])); lg += Math.min(c3, tg * e(env[1], rig.ground[1])); lb += Math.min(c3, tb * e(env[2], rig.ground[2])); break; }
      }
      const cap = 24; lr = Math.min(cap, lr); lg = Math.min(cap, lg); lb = Math.min(cap, lb); R += lr; Gr += lg; B += lb; R2 += lr * lr; G2 += lg * lg; B2 += lb * lb;
    }
    const o = (y * w + x) * 4; if (A) { out[o] = R / A; out[o + 1] = Gr / A; out[o + 2] = B / A; out[o + 3] = A / spp; if (job.aux) { const i = (y * w + x) * 7, v = (a, b) => Math.max(0, b / A - (a / A) ** 2) / A; job.aux[i] = ax / A; job.aux[i + 1] = ay / A; job.aux[i + 2] = az / A; job.aux[i + 3] = al / A; job.aux[i + 4] = v(R, R2); job.aux[i + 5] = v(Gr, G2); job.aux[i + 6] = v(B, B2); } }
  }
}
/** Averages what noise alone could explain: neighbors whose little patches agree within their measured variance and whose surface is the same. */
function clean({ w, h, out, aux, to, next }) {
  const L = new Int32Array(next), RAD = 5, K = 0.55;
  for (let y; (y = Atomics.add(L, 0, 1)) < h;) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4, i = (y * w + x) * 7; if (!out[o + 3]) continue;
    let r = 0, g = 0, b = 0, sum = 0;
    for (let dy = -RAD; dy <= RAD; dy++) for (let dx = -RAD; dx <= RAD; dx++) {
      const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const q = (Y * w + X) * 4, j = (Y * w + X) * 7; if (!out[q + 3]) continue;
      const f = ((aux[i] - aux[j]) ** 2 + (aux[i + 1] - aux[j + 1]) ** 2 + (aux[i + 2] - aux[j + 2]) ** 2) / 0.012 + (aux[i + 3] - aux[j + 3]) ** 2 / 0.0012 + (out[o + 3] - out[q + 3]) ** 2 / 0.02; if (f > 6) continue;
      let d = 0, c = 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const x1 = x + u, y1 = y + v, x2 = X + u, y2 = Y + v; if (x1 < 0 || y1 < 0 || x2 < 0 || y2 < 0 || x1 >= w || x2 >= w || y1 >= h || y2 >= h) continue; const a = y1 * w + x1, e = y2 * w + x2; if (!out[a * 4 + 3] || !out[e * 4 + 3]) continue; for (let k = 0; k < 3; k++) { const va = aux[a * 7 + 4 + k], ve = aux[e * 7 + 4 + k], m = out[a * 4 + k], df = m - out[e * 4 + k], eps = 1e-5 + 2e-4 * m * m; d += (df * df - (va + Math.min(va, ve))) / (eps + K * K * (va + ve)); c++; } }
      const wt = Math.exp(-Math.max(f, c ? Math.max(0, d / c) : 0)); r += out[q] * wt; g += out[q + 1] * wt; b += out[q + 2] * wt; sum += wt;
    }
    to[o] = r / sum; to[o + 1] = g / sum; to[o + 2] = b / sum; to[o + 3] = out[o + 3];
  }
}
parentPort.on('message', (job) => { if (job.to) { clean(job); return parentPort.postMessage('done'); } if (job.scene) ({ nodes: nodesS, info: infoS, V: VS, N: NS, T: TS } = job.scene); render(job); parentPort.postMessage('done'); });
