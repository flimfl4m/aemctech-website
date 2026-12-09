// Pixel work for scripts/assets.mjs. `kindOf` and `boxOf` are the same rules as public/private/lib/Images.php uses for uploads: change both together.
// A picture here is { d, w, h }: raw RGBA bytes and its size.
import sharp from 'sharp';

export const MARGIN = 0.04; // of the longer side, the same on all four sides
const WHITE = 244, SMALL = 400;

export async function load(input) {
  const { data, info } = await sharp(input).rotate().toColourspace('srgb').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { d: data, w: info.width, h: info.height };
}
export const toSharp = (p) => sharp(p.d, { raw: { width: p.w, height: p.h, channels: 4 } });

/** 'cut' (transparent, clean edges), 'white' (white ground, or a cut-out with a soft halo that only works on white) or 'photo' (its own ground). */
export async function kindOf(p) {
  const { data: d, info: { width: w, height: h } } = await toSharp(p).resize(SMALL, SMALL, { fit: 'inside', withoutEnlargement: true }).raw().toBuffer({ resolveWithObject: true });
  const at = (x, y) => (y * w + x) * 4;
  let clear = 0, solid = 0, halo = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const a = d[at(x, y) + 3];
    if (a <= 16) clear++;
    else if (a >= 240) solid++;
    else {
      // A clean edge is one soft pixel beside a solid one. A halo is soft pixels with nothing solid within two.
      let near = false;
      for (let j = Math.max(0, y - 2); j <= Math.min(h - 1, y + 2) && !near; j++) for (let i = Math.max(0, x - 2); i <= Math.min(w - 1, x + 2); i++) if (d[at(i, j) + 3] >= 240) { near = true; break; }
      if (!near) halo++;
    }
  }
  if (clear > w * h * 0.05) return halo > solid * 0.02 ? 'white' : 'cut';
  let ring = 0, white = 0;
  const isWhite = (x, y) => { const o = at(x, y); return Math.min(d[o], d[o + 1], d[o + 2]) >= WHITE || d[o + 3] <= 16; };
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { ring++; if (isWhite(x, y)) white++; }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { ring++; if (isWhite(x, y)) white++; }
  return [[1, 1], [w - 2, 1], [1, h - 2], [w - 2, h - 2]].every(([x, y]) => isWhite(Math.max(0, x), Math.max(0, y))) && white >= ring * 0.75 ? 'white' : 'photo';
}

/** Where the object is: [left, top, width, height]. Two pixels in a row or column are enough, one may be dust. */
export function boxOf({ d, w, h }, kind) {
  const cols = new Uint32Array(w), rows = new Uint32Array(h);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) if (kind === 'cut' ? d[o + 3] > 16 : Math.min(d[o], d[o + 1], d[o + 2]) < WHITE) { cols[x]++; rows[y]++; }
  const ends = (a) => [a.findIndex((n) => n > 1), a.findLastIndex((n) => n > 1)];
  const [l, r] = ends(cols), [t, b] = ends(rows);
  return l < 0 || t < 0 ? null : [l, t, r - l + 1, b - t + 1];
}

/** Cut to the object with the same margin all round; the canvas grows where the source had less. */
export async function trim(p, kind) {
  const b = boxOf(p, kind);
  if (!b) return p;
  const m = Math.round(Math.max(b[2], b[3]) * MARGIN), fill = { r: 255, g: 255, b: 255, alpha: kind === 'cut' ? 0 : 1 };
  const x0 = Math.max(0, b[0] - m), y0 = Math.max(0, b[1] - m), x1 = Math.min(p.w, b[0] + b[2] + m), y1 = Math.min(p.h, b[1] + b[3] + m);
  return load(await sharp(await toSharp(p).extract({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 }).png().toBuffer())
    .extend({ left: x0 - b[0] + m, top: y0 - b[1] + m, right: b[0] + b[2] + m - x1, bottom: b[1] + b[3] + m - y1, background: fill }).png().toBuffer());
}

/** The pixels reached from the picture's edges and the seeds without leaving `ground`. */
function flood(w, h, ground, seeds = []) {
  const out = new Uint8Array(w * h), todo = seeds.map(([x, y]) => y * w + x);
  for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
  while (todo.length) {
    const i = todo.pop();
    if (out[i] || !ground(i)) continue;
    out[i] = 1;
    const x = i % w;
    if (x) todo.push(i - 1);
    if (x < w - 1) todo.push(i + 1);
    if (i >= w) todo.push(i - w);
    if (i < w * (h - 1)) todo.push(i + w);
  }
  return out;
}

/** On pure white. The ground of a compressed photo is never quite white (faint squares, a gray cast): what lies outside the object is eased up to it. `fade` softens a ground that was cropped at the bottom. */
export async function onWhite(src, fade = 0) {
  const p = await load(await toSharp(src).flatten({ background: '#ffffff' }).png().toBuffer()), { d, w, h } = p, low = (i) => Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
  const out = flood(w, h, (i) => low(i) >= 236), b = boxOf(p, 'white');
  for (let i = 0; i < out.length; i++) {
    const t = Math.max(out[i] ? Math.min(1, (low(i) - 236) / 13) : 0, fade && b ? Math.min(1, 1 - (b[1] + b[3] - 1 - ((i / w) | 0)) / fade) : 0);
    if (t > 0) for (let c = 0; c < 3; c++) d[i * 4 + c] += Math.round((255 - d[i * 4 + c]) * t);
  }
  return p;
}
const lum = (d, o) => d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11;

/** Steps from the nearest pixel where `out` is 1, up to `max`. */
function depth(out, w, h, max) {
  const t = new Uint8Array(w * h).fill(max + 1);
  let edge = [];
  for (let i = 0; i < t.length; i++) if (out[i]) { t[i] = 0; edge.push(i); }
  for (let n = 1; n <= max; n++) {
    const next = [];
    for (const i of edge) {
      const x = i % w, y = (i / w) | 0;
      for (let b = Math.max(0, y - 1); b <= Math.min(h - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(w - 1, x + 1); a++) if (t[b * w + a] > n) { t[b * w + a] = n; next.push(b * w + a); }
    }
    edge = next;
  }
  return t;
}
/** The mean color of the pixels within `r` for which `ok(index)` holds, or null. */
function mean(p, i, r, ok) {
  const x = i % p.w, y = (i / p.w) | 0, s = [0, 0, 0];
  let n = 0;
  for (let b = Math.max(0, y - r); b <= Math.min(p.h - 1, y + r); b++) for (let a = Math.max(0, x - r); a <= Math.min(p.w - 1, x + r); a++) {
    const k = b * p.w + a;
    if (ok(k)) { n++; for (let c = 0; c < 3; c++) s[c] += p.d[k * 4 + c]; }
  }
  return n ? s.map((v) => v / n) : null;
}

/**
 * Cut-outs made from a pale studio photo keep a thin light rim. The three outermost pixels ease into the color just inside them, only where they are lighter.
 * Faint leftovers outside the object go, and the hidden color of clear pixels follows the edge, so no encoder can bleed white into it.
 */
export function clean({ d, w, h }, rim) {
  const p = { d: Buffer.from(d), w, h }, out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) { const a = p.d[i * 4 + 3]; if (a <= 12) p.d[i * 4 + 3] = 0; else if (a >= 248) p.d[i * 4 + 3] = 255; out[i] = a < 128 ? 1 : 0; }
  const t = depth(out, w, h, 4), src = { d: Buffer.from(p.d), w, h };
  if (rim) for (let i = 0; i < out.length; i++) {
    if (t[i] > 3 || !p.d[i * 4 + 3]) continue;
    const ref = mean(src, i, 4, (k) => t[k] > 3) ?? mean(src, i, 3, (k) => t[k] > 1);
    if (!ref) continue;
    const keep = [0, 0, 0.35, 0.75][t[i]], o = i * 4;
    if (lum(src.d, o) > ref[0] * 0.3 + ref[1] * 0.59 + ref[2] * 0.11) for (let c = 0; c < 3; c++) p.d[o + c] = Math.round(ref[c] * (1 - keep) + src.d[o + c] * keep);
  }
  const s2 = { d: Buffer.from(p.d), w, h }, far = depth(out.map((v) => 1 - v), w, h, 6);
  for (let i = 0; i < out.length; i++) if (!p.d[i * 4 + 3]) { const m = far[i] <= 6 ? mean(s2, i, 7, (k) => !out[k]) : null; for (let c = 0; c < 3; c++) p.d[i * 4 + c] = m ? m[c] : 0; }
  return p;
}

/**
 * Cuts a product off a smooth pale ground: a flood from the picture's edges (and from `seeds`, the through-holes that show the ground) over bright, colorless pixels.
 * On the border line the share of ground in each pixel becomes its transparency; every pixel inside stays as it was.
 */
export function cut(src, { min = 205, gray = 14, seeds = [] } = {}) {
  const { w, h } = src, p = { d: Buffer.from(src.d), w, h };
  const out = flood(w, h, (i) => { const o = i * 4, a = [src.d[o], src.d[o + 1], src.d[o + 2]]; return Math.min(...a) >= min && Math.max(...a) - Math.min(...a) <= gray; }, seeds);
  const inside = depth(out, w, h, 4), outside = depth(out.map((v) => 1 - v), w, h, 4);
  for (let i = 0; i < out.length; i++) {
    const o = i * 4;
    if (outside[i] > 2 && out[i]) { p.d[o + 3] = 0; continue; }
    if (inside[i] > 2) continue;
    const B = mean(src, i, 5, (k) => outside[k] > 2 && out[k]) ?? mean(src, i, 5, (k) => out[k] === 1), F = mean(src, i, 4, (k) => inside[k] > 2 && !out[k]) ?? mean(src, i, 3, (k) => !out[k]);
    if (!B || !F) { p.d[o + 3] = out[i] ? 0 : 255; continue; }
    const l = (v) => v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11, a = Math.min(1, Math.max(0, (l(B) - lum(src.d, o)) / Math.max(20, l(B) - l(F))));
    p.d[o + 3] = Math.round(a * 255);
    if (a < 0.98) for (let c = 0; c < 3; c++) p.d[o + c] = a < 0.5 ? F[c] : Math.min(255, Math.max(0, Math.round((src.d[o + c] - (1 - a) * B[c]) / a)));
  }
  return specks(p);
}

/** Crumbs left beside the object (under 1/2500 of the picture) go. */
function specks(p) {
  const { d, w, h } = p, seen = new Uint8Array(w * h);
  for (let i = 0; i < seen.length; i++) {
    if (seen[i] || d[i * 4 + 3] <= 12) continue;
    const part = [i];
    seen[i] = 1;
    for (let n = 0; n < part.length; n++) {
      const k = part[n], x = k % w;
      for (const j of [x ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (j >= 0 && j < seen.length && !seen[j] && d[j * 4 + 3] > 12) { seen[j] = 1; part.push(j); }
    }
    if (part.length < seen.length / 2500) for (const k of part) d[k * 4 + 3] = 0;
  }
  return p;
}

/** Keeps only these boxes ([x0, y0, x1, y1], ends included): for straight-edged things with a reflection under them. */
export function only(src, boxes) {
  const p = { ...src, d: Buffer.from(src.d) };
  for (let i = 0; i < p.w * p.h; i++) if (!boxes.some(([a, b, c, e]) => i % p.w >= a && i % p.w <= c && ((i / p.w) | 0) >= b && ((i / p.w) | 0) <= e)) p.d[i * 4 + 3] = 0;
  return p;
}
