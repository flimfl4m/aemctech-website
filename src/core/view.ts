// Draws the core on a 2D canvas from its layers: seven pictures, slid along the device's axis and laid back to front. No WebGL, no layout, no work between draws.
import meta from './layers.json';
import { lens, MID, project, type Camera, type Pair, type PartName, type Travel } from './space';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Scene { z: Travel; camera: Camera }
export interface DrawOptions { w: number; h: number; dpr: number; /** this part of the stage is seen in heat, CSS pixels */ heat?: Rect | null; /** how strongly, while it comes and goes: 0 to 1 */ warm?: number; /** the part in focus; the others dim by `dim`, 0 to 1 */ lit?: PartName | null; dim?: number; /** or the light on every part: 1 lit, 0 as it is, -1 dimmed */ light?: Travel | null; /** a core sold without a lens: how solid the lens is */ ghost?: number }
export interface ViewOptions {
  /** 'lens-1.avif' to its address */ base: (file: string) => string;
  /** The closed picture that stands in the page. While nothing has moved the canvas shows exactly this, so it can take over unseen; then its shadows leave with the parts. */ still?: HTMLImageElement | null;
  /** Called when sharper or heat layers have arrived: draw again. */ change?: () => void;
}
type Pic = CanvasImageSource & { width: number; height: number };
const L = meta.layers, [ax, ay, az] = meta.axis, D = meta.dist, S = meta.stills.closed;
// Back to front. The boards (1-3) are drawn behind the housing's near half (4), and again in front of it (5-7) as far as they have come out.
const STEPS = [0, 1, 2, 3, 4, 1, 2, 3, 5, 6], RIM = 6.9, HOLE = 8.84;
/** Back and front of the boards, closed. */
const DEEP: Record<string, readonly [number, number]> = { rear: [-9.6, -5.1], board: [-2.5, -0.6], detector: [3.1, 6.1] };
/** How much of itself a lit part gains: black parts need more than metal ones. */
const LIT: Record<string, number> = { lens: 0.14, frame: 0.35, detector: 0.12, board: 0.3, rear: 0.26, shell: 0.14 };
const VIS = ['-1', '-2', '-3'], HOT = ['-heat-1', '-heat-2', '-heat-3'];
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function createCoreView(canvas: HTMLCanvasElement, opt: ViewOptions) {
  const main = canvas.getContext('2d')!;
  let dead = false, spare: HTMLCanvasElement | null = null, seated: HTMLCanvasElement[] | null = null;
  const sets: Record<string, Pic[] | null | undefined> = {};
  const one = async (file: string): Promise<Pic> => { for (const type of ['avif', 'webp']) try { return await createImageBitmap(await (await fetch(opt.base(`${file}.${type}`))).blob()); } catch { /* the next format */ } throw new Error(file); };
  /** '' or '-heat', then -1 (large) or -2 (small). Small sets also keep a half-size copy for far shots. */
  const load = async (set: string) => {
    if (set in sets) return;
    sets[set] = null;
    try {
      const pics = await Promise.all(L.map((l) => one(l.name + set)));
      if (dead) return pics.forEach((p) => (p as ImageBitmap).close?.());
      if (set.endsWith('2')) sets[set.replace('2', '3')] = pics.map((p) => { const c = sheet(p.width >> 1, p.height >> 1), x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(p, 0, 0, c.width, c.height); return c; });
      sets[set] = pics;
    } catch (e) { delete sets[set]; throw e; }
  };
  const want = (set: string) => { if (!(set in sets)) load(set).then(() => { if (!dead) opt.change?.(); }, () => {}); };
  const still = () => (opt.still?.naturalWidth ? opt.still : null);

  // The closed picture cut into what belongs to the housing, the frame and the lens, with the shadows they throw on each other.
  const cut = (pic: HTMLImageElement, pics: Pic[]) => {
    const w = pic.naturalWidth, h = Math.round((w * S.h) / S.w), k = (S.ppm * w) / S.w, at = (x: CanvasRenderingContext2D, i: number, mode: GlobalCompositeOperation) => { x.globalCompositeOperation = mode; x.drawImage(pics[i], (L[i].x * k) + (S.cx * w) / S.w, (S.cy * w) / S.w - L[i].y * k, (L[i].w / L[i].ppm) * k, (L[i].h / L[i].ppm) * k); };
    return [0, 1, 2].map((n) => { const c = sheet(w, h), x = c.getContext('2d')!; x.drawImage(pic, 0, 0, w, h); if (n) at(x, n + 4, 'destination-in'); if (n < 1) at(x, 5, 'destination-out'); if (n < 2) at(x, 6, 'destination-out'); return c; });
  };

  // This frame's numbers, kept here so that drawing allocates nothing.
  let k = 1, ox = 0, oy = 0, s = 1, px = 0, py = 0, pics: Pic[], Z: Travel;
  /** Puts a layer's frame of reference at its part's place: after this, a plane point (x, y) is at px + x * s, py - y * s. */
  const place = (i: number) => { const l = L[i], d = Z[l.part as PartName], a = l.mid - MID, f0 = D / (D - a * az), f1 = D / (D - (a + d) * az); s = (k * f1) / f0; px = ox + (a + d) * ax * f1 * k - a * ax * f0 * s; py = oy - (a + d) * ay * f1 * k + a * ay * f0 * s; };
  const own: Travel = { lens: 0, frame: 0, detector: 0, board: 0, rear: 0, shell: 0 }, q: Pair = [0, 0], cam: [number, number, number] = [1, 0, 0];
  const point = (x: number, y: number, z: number) => { project(x, y, z, q); X = ox + q[0] * k; Y = oy - q[1] * k; };
  let X = 0, Y = 0;
  /** Everything a board has pushed past the housing's rim lies left of and below the rim's near corner. */
  const past = (c: CanvasRenderingContext2D) => { const z = RIM + Z.shell; point(HOLE, HOLE, z); const x0 = X, y0 = Y; point(HOLE, -HOLE, z); const dx = (X - x0) * 40, dy = (Y - y0) * 40; point(-HOLE, HOLE, z); const ex = (X - x0) * 60, ey = (Y - y0) * 60; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + dx, y0 + dy); c.lineTo(x0 + dx + ex, y0 + dy + ey); c.lineTo(x0 + ex, y0 + ey); c.clip(); };
  const step = (c: CanvasRenderingContext2D, n: number, heat: boolean, alpha: number) => {
    const i = STEPS[n], l = L[i], deep = DEEP[l.part]; let clip = false;
    if (deep) { const d = Z[l.part as PartName], rim = RIM + Z.shell, inside = deep[0] + d < rim; if (n < 4 ? !inside : deep[1] + d <= rim) return; clip = n > 4 && inside; }
    place(i);
    if (clip) { c.save(); past(c); }
    c.globalAlpha = alpha;
    c.drawImage(pics[i], px + l.x * s, py - l.y * s, (l.w / l.ppm) * s, (l.h / l.ppm) * s);
    if (clip) c.restore();
    // Shadows between touching parts go with the first seven millimeters.
    if (!heat && seated && n !== 0 && i !== 1 && i !== 2 && i !== 3) { const g = i === 4 ? Z.frame - Z.shell : Z.lens - Z.frame; if (g < 7) { c.globalAlpha = alpha * (1 - smooth(g / 7)); c.drawImage(seated[i - 4], px - (S.cx / S.ppm) * s, py - (S.cy / S.ppm) * s, (S.w / S.ppm) * s, (S.h / S.ppm) * s); } }
    c.globalAlpha = 1;
  };
  const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
  /** The set whose pixels fit the screen best, or the nearest one that has arrived. */
  const pick = (n: readonly string[], dpx: number) => { const big = dpx > 29; if (big) want(n[0]); want(n[1]); return (big && sets[n[0]]) || (dpx < 14 && sets[n[2]]) || sets[n[1]] || null; };

  // The shadows are cut out now, while nothing moves, not in the film's first frame.
  const ready = load('-2').then(() => opt.still?.decode().catch(() => {})).then(() => { const p = still(), l = sets['-2']; if (p && l && !dead) seated = cut(p, l); });
  ready.catch(() => {});
  return {
    ready,
    /** Fetches layers before they are needed: the large ones, the heat ones. */
    warm(heat: boolean, big: boolean) { if (heat) want('-heat-2'); if (big) want('-1'); if (heat && big) want('-heat-1'); },
    draw(scene: Scene, o: DrawOptions) {
      const W = Math.round(o.w * o.dpr), H = Math.round(o.h * o.dpr), c = main, shut = still(), ghost = o.ghost ?? 1;
      let V = o.light ?? null; if (o.lit) { V = own; for (const n in own) own[n as PartName] = (n === o.lit ? 1 : -1) * (o.dim ?? 1); }
      const even = !V || !(V.lens || V.frame || V.detector || V.board || V.rear || V.shell);
      if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } else c.clearRect(0, 0, W, H);
      c.imageSmoothingQuality = 'high';
      lens(scene.camera, W, H, cam); k = cam[0]; ox = cam[1]; oy = cam[2]; Z = scene.z;
      const closed = !(Z.lens || Z.frame || Z.detector || Z.board || Z.rear || Z.shell), got = pick(VIS, k);
      if (closed && shut && ghost === 1 && even) {
        // As the browser draws the picture itself: medium smoothing and, where heroCamera has set the camera, whole device pixels.
        const x = ox - (S.cx / S.ppm) * k, y = oy - (S.cy / S.ppm) * k, q = (S.w / S.ppm) * k;
        c.imageSmoothingQuality = 'medium'; if (scene.camera.px) c.drawImage(shut, Math.round(x), Math.round(y), Math.round(q), scene.camera.px); else c.drawImage(shut, x, y, q, (q * S.h) / S.w);
      } else if (got) {
        pics = got;
        if (shut && !seated && ghost === 1) seated = cut(shut, sets['-2']!);
        if (even) for (let n = 0; n < 10; n++) step(c, n, false, n === 9 ? ghost : 1);
        else {
          // Runs of dimmed layers are darkened on a spare sheet, so they still hide what is behind them.
          if (!spare) spare = sheet(W, H); if (spare.width !== W || spare.height !== H) { spare.width = W; spare.height = H; }
          const x = spare.getContext('2d')!; let run = 0; x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, W, H);
          for (let n = 0; n <= 10; n++) {
            const v = n < 10 ? V![L[STEPS[n]].part as PartName] : 0, d = v < 0 ? -v : 0;
            if (run && run !== d) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.46 * run; x.fillStyle = '#070f26'; x.fillRect(0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; c.drawImage(spare, 0, 0); x.clearRect(0, 0, W, H); run = 0; }
            if (n === 10) break;
            step(d ? x : c, n, false, n === 9 ? ghost : 1); run = d;
            if (v > 0) { c.globalCompositeOperation = 'lighter'; step(c, n, true, LIT[L[STEPS[n]].part] * v); c.globalCompositeOperation = 'source-over'; }
          }
        }
      }
      const r = o.heat;
      if (r && r.w > 0 && r.h > 0) {
        const hot = pick(HOT, k), a = o.warm ?? 1; if (!hot) return; pics = hot;
        c.save(); c.beginPath(); c.rect(r.x * o.dpr, r.y * o.dpr, r.w * o.dpr, r.h * o.dpr); c.clip(); if (a === 1) c.clearRect(0, 0, W, H); c.globalAlpha = 0.72 * a; c.fillStyle = '#080f2a'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
        for (let n = 0; n < 10; n++) step(c, n, true, n === 9 ? ghost * a : a);
        c.restore();
      }
    },
    dispose() { dead = true; for (const a of Object.values(sets)) a?.forEach((p) => (p as ImageBitmap).close?.()); spare = seated = null; },
  };
}
export type CoreView = ReturnType<typeof createCoreView>;
