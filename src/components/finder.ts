// The viewfinder: a 4:3 window, the detector's own shape, in which the device is seen in heat. And the heat wipe on the cards of thermal products.
// Only product photos on a white or transparent ground come here, and every picture in heat says "Illustrative palette".
import { finePointer, motionOk } from '../motion/core';

/** Red, green and blue from cold to hot in 13 even steps: the palette of the rendered core. */
const HEAT = ['.04 .13 .22 .33 .47 .62 .75 .86 .94 .97 .98 .99 1', '.07 .10 .14 .15 .17 .19 .23 .31 .43 .56 .69 .82 .93', '.18 .36 .48 .57 .61 .59 .51 .40 .27 .14 .08 .28 .62'];
let table: Uint8ClampedArray | null = null;
/** The same in 256 steps. */
const colors = () => table ??= Uint8ClampedArray.from({ length: 768 }, (_, i) => { const row = HEAT[i % 3].split(' ').map(Number), at = (Math.floor(i / 3) / 255) * 12, n = Math.min(11, Math.floor(at)); return 255 * (row[n] + (row[n + 1] - row[n]) * (at - n)); });
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high'; return [c, x] as const; };

/** The picture in false color, no wider than 300 px: soft, as a detector sees, which also hides old retouching. Drawn once, so moving it costs nothing.
    How warm a point is: dark parts more than light ones, and the middle of the device more than its rim. Its white or clear ground is cold and stays see-through, so the ground behind shows no edge. */
export function heatOf(img: HTMLImageElement) {
  const W = +img.getAttribute('width')!, w = Math.min(300, W), h = Math.round((w * +img.getAttribute('height')!) / W);
  const [c, x] = sheet(w, h), [small, s] = sheet(12, Math.max(3, Math.round((12 * h) / w))), g = sheet(w, h)[1];
  const cut = !!img.closest('[data-kind="cut"]');
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h), p = d.data, t = colors();
  // Where the device is, and the same on a few points: a wide blur that is high in the middle of it.
  for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255; p[i] = 255 * l; if (!cut) p[i + 3] = 255 * Math.min(1, Math.max(0, (0.985 - l) / 0.05)); }
  x.putImageData(d, 0, 0);
  s.drawImage(c, 0, 0, small.width, small.height);
  g.drawImage(small, 0, 0, w, h);
  const m = g.getImageData(0, 0, w, h).data;
  for (let i = 0; i < p.length; i += 4) {
    const dark = 1 - p[i] / 255, core = m[i + 3] / 255, v = 3 * Math.round(255 * (0.06 + 0.44 * dark ** 2.4 + 0.39 * core ** 2.2));
    p[i] = t[v]; p[i + 1] = t[v + 1]; p[i + 2] = t[v + 2];
  }
  x.putImageData(d, 0, 0);
  return c;
}
const CAPTION = 'Illustrative palette';
const el = (cls: string, text = '') => { const d = document.createElement('div'); d.className = cls; d.setAttribute('aria-hidden', 'true'); if (text) { const s = document.createElement('span'); s.textContent = text; d.append(s); } return d; };

/** Cards of thermal products: while a mouse or the keyboard is on one, its photo is wiped over in heat. The layer is made the first time. */
export function warmCards(root: HTMLElement) {
  const on = (e: Event) => {
    const plate = (e.target as Element).closest?.('.pub-card')?.querySelector<HTMLElement>('.pub-plate[data-heat]'), img = plate?.querySelector('img');
    if (!plate || !img?.complete || !img.naturalWidth || plate.dataset.heat || (e.type === 'pointerover' && (e as PointerEvent).pointerType !== 'mouse')) return;
    plate.dataset.heat = 'on';
    const d = el('pub-plate__heat', CAPTION);
    d.prepend(heatOf(img));
    plate.append(d);
    d.getBoundingClientRect(); // closed first, so that it opens by itself
    plate.dataset.heat = 'ready';
  };
  root.addEventListener('pointerover', on);
  root.addEventListener('focusin', on);
  return () => { root.removeEventListener('pointerover', on); root.removeEventListener('focusin', on); };
}

/** Moves the window of a .finder: --x and --y are its corner, as fractions of the box. It glides after its target and stops when it is there. */
function glass(box: HTMLElement, x: number, y: number) {
  const now = { x, y }, to = { x, y };
  let id = 0, t = 0;
  const put = () => { box.style.setProperty('--x', now.x.toFixed(4)); box.style.setProperty('--y', now.y.toFixed(4)); };
  const step = (ms: number) => {
    const k = 1 - Math.exp(-(t ? Math.min(50, ms - t) : 16) / 120);
    t = ms; now.x += (to.x - now.x) * k; now.y += (to.y - now.y) * k;
    const there = Math.hypot(to.x - now.x, to.y - now.y) < 0.0006;
    if (there) Object.assign(now, to);
    put(); id = there ? 0 : requestAnimationFrame(step);
  };
  return {
    now, put,
    go(nx: number, ny: number) { to.x = nx; to.y = ny; if (!id) { t = 0; id = requestAnimationFrame(step); } },
    set(nx: number, ny: number) { cancelAnimationFrame(id); id = 0; now.x = to.x = nx; now.y = to.y = ny; put(); },
    stop() { cancelAnimationFrame(id); id = 0; },
  };
}
const read = (box: HTMLElement, k: string) => +getComputedStyle(box).getPropertyValue(k);
const within = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/** The window's corner for a point in its middle. The window stays whole inside its box, no higher than `top`, so its caption is never cut. */
const under = (box: HTMLElement, x: number, y: number, fw: number, fh: number, top = 0) => { const r = box.getBoundingClientRect(); return [within((x - r.left) / r.width - fw / 2, 0, 1 - fw), within((y - r.top) / r.height - fh / 2, top, 1 - fh)] as const; };
/** Where the photo itself is drawn in its img element, which shows it whole and centered (object-fit: contain): the box is rarely of the photo's shape. */
const drawn = (img: HTMLImageElement) => {
  const r = img.getBoundingClientRect(), ar = +img.getAttribute('width')! / +img.getAttribute('height')!, w = Math.min(r.width, r.height * ar), h = w / ar;
  return new DOMRect(r.left + (r.width - w) / 2, r.top + (r.height - h) / 2, w, h);
};
/** The part of a picture in heat that is the device, without its empty ground: where it is not see-through, as fractions of the picture. */
function extent(c: HTMLCanvasElement) {
  const { width: w, height: h } = c, d = c.getContext('2d')!.getImageData(0, 0, w, h).data;
  let l = w, t = h, r = -1, b = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 96) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return r < 0 ? { l: 0, t: 0, r: 1, b: 1 } : { l: l / w, t: t / h, r: (r + 1) / w, b: (b + 1) / h };
}

/** A .finder that rests on its picture: it follows a mouse over `area` and returns. */
export function restingFinder(box: HTMLElement, area: HTMLElement) {
  if (!finePointer() || !motionOk()) return () => {};
  const x0 = read(box, '--x'), y0 = read(box, '--y'), g = glass(box, x0, y0);
  const move = (e: PointerEvent) => { const [x, y] = under(box, e.clientX, e.clientY, read(box, '--fw'), read(box, '--fh'), Math.min(0, y0)); g.go(x, y); }, away = () => g.go(x0, y0);
  area.addEventListener('pointermove', move); area.addEventListener('pointerleave', away);
  return () => { g.stop(); area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', away); };
}

/** The stage of a thermal product: the window opens on the device, glides along it once and is gone. After that it is there only under a mouse, and only on the device. It never rests on the product. */
export function passingFinder(stage: HTMLElement) {
  const img = stage.querySelector<HTMLImageElement>('.pub-stage__main img'), area = stage.querySelector<HTMLElement>('.pub-stage__main');
  if (!img || !area || !motionOk()) return () => {};
  let dead = false, made = false, run = 0, fw = 0.46, fh = 0.4, dev = { l: 0, t: 0, r: 1, b: 1 };
  const box = el('finder finder--pass'), win = el('finder__win', CAPTION), heat = el('finder__in'), g = glass(box, 0, 0);
  win.prepend(heat); box.append(win);
  /** The picture in heat lies exactly on the photo, at the photo's own shape. The window is 4:3 and about two thirds as wide as the device, so the device is seen
      part in heat and part as it is; never narrower than its caption needs, nor wider than 46% of the stage. `d` is the device on the screen. */
  const fit = () => {
    const b = stage.getBoundingClientRect(), r = drawn(img), d = new DOMRect(r.left + dev.l * r.width, r.top + dev.t * r.height, (dev.r - dev.l) * r.width, (dev.b - dev.t) * r.height);
    const w = Math.min(b.width * 0.46, (b.height * 0.8 * 4) / 3, Math.max(176, d.width * 0.66));
    fw = w / b.width; fh = (w * 0.75) / b.height;
    box.style.setProperty('--fw', fw.toFixed(4)); box.style.setProperty('--fh', fh.toFixed(4));
    Object.assign((heat.firstChild as HTMLElement).style, { left: `${r.left - b.left}px`, top: `${r.top - b.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    return { b, d };
  };
  const make = () => { if (!made) { made = true; const c = heatOf(img); dev = extent(c); heat.append(c); stage.append(box); } return fit(); };
  const show = (on: boolean) => box.toggleAttribute('data-on', on);
  const cross = async () => {
    await img.decode().catch(() => {});
    if (dead || made) return;
    const { b, d } = make(), y = (d.top + d.height / 2 - b.top) / b.height - fh / 2, x0 = (d.left - b.left) / b.width - fw * 0.2, x1 = (d.right - b.left) / b.width - fw * 0.8, T = 2000;
    g.set(x0, y);
    box.getBoundingClientRect(); // closed first, so that it opens by itself
    show(true);
    let t0 = 0;
    const step = (now: number) => { t0 ||= now; const t = Math.min(1, (now - t0) / T); g.set(x0 + (x1 - x0) * (0.5 - Math.cos(Math.PI * t) / 2), y); if (t > 0.84) show(false); run = t < 1 ? requestAnimationFrame(step) : 0; };
    run = requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); setTimeout(() => { if (!dead) cross(); }, 600); } }, { threshold: 0.6 });
  io.observe(stage);
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !img.naturalWidth) return;
    const { b, d } = make();
    cancelAnimationFrame(run); run = 0;
    // The window stays within the device's outline, never on empty ground: it follows the pointer as far as that allows.
    const on = (v: number, lo: number, size: number, win: number) => (size > win ? within(v, lo + win / 2, lo + size - win / 2) : lo + size / 2);
    const [x, y] = under(stage, on(e.clientX, d.left, d.width, fw * b.width), on(e.clientY, d.top, d.height, fh * b.height), fw, fh);
    if (box.dataset.on === undefined) { g.set(x, y); show(true); } else g.go(x, y);
  };
  const away = () => { if (!run) show(false); };
  area.addEventListener('pointermove', move); area.addEventListener('pointerleave', away);
  return () => { dead = true; cancelAnimationFrame(run); g.stop(); io.disconnect(); area.removeEventListener('pointermove', move); area.removeEventListener('pointerleave', away); box.remove(); };
}
