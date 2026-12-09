// A print of heat on a wall. A small field of cells (1/8 of the section) warms under the pointer and cools by itself; CSS scales it up softly.
// It is capped at .46 of the ramp, violet to rose, where the text on it keeps its contrast (scripts/check-contrast.mjs).
const RAMP = [[0, 6, 13, 32, 0], [0.1, 30, 36, 104, 150], [0.22, 42, 44, 134, 225], [0.42, 123, 47, 160, 255], [0.62, 219, 74, 91, 255]];
export function heat(c: HTMLCanvasElement): () => void {
  const box = c.parentElement!, g = c.getContext('2d')!, lut = new Uint8ClampedArray(1024), ink = new Uint32Array(lut.buffer);
  for (let i = 0; i < 256; i++) { const t = Math.min(0.62, i / 255), k = RAMP.findIndex((r) => r[0] >= t) || 1, a = RAMP[k - 1], b = RAMP[k], u = (t - a[0]) / (b[0] - a[0]); for (let j = 0; j < 4; j++) lut[i * 4 + j] = a[j + 1] + (b[j + 1] - a[j + 1]) * u; }
  let w = 0, h = 0, f: Float32Array, im: ImageData, out: Uint32Array, id = 0, then = 0, px = -1, py = 0;
  const size = () => { w = c.width = Math.ceil(c.clientWidth / 8) || 1; h = c.height = Math.ceil(c.clientHeight / 8) || 1; f = new Float32Array(w * h); im = g.createImageData(w, h); out = new Uint32Array(im.data.buffer); };
  const warm = (x: number, y: number, v: number) => { for (let j = Math.max(0, (y - 16) | 0); j < Math.min(h, y + 16); j++) for (let i = Math.max(0, (x - 16) | 0); i < Math.min(w, x + 16); i++) f[j * w + i] += v * Math.exp(((i - x) ** 2 + (j - y) ** 2) / -50) * (1 - f[j * w + i] / 0.46); };
  const draw = (now: number) => {
    const cool = 0.981 ** Math.min(6, (now - then) / 16.7);
    let max = 0;
    then = now;
    for (let i = 0; i < f.length; i++) { const v = (f[i] *= cool); if (v > max) max = v; out[i] = ink[(v * 255) | 0]; }
    g.putImageData(im, 0, 0);
    id = max > 0.004 ? requestAnimationFrame(draw) : 0;
  };
  const at = (p: { clientX: number; clientY: number }, press = 0) => {
    const r = c.getBoundingClientRect(), x = (p.clientX - r.left) / 8, y = (p.clientY - r.top) / 8, n = px < 0 ? 1 : Math.min(24, Math.ceil(Math.hypot(x - px, y - py) / 3));
    for (let i = 1; i <= n; i++) warm(px < 0 ? x : px + ((x - px) * i) / n, px < 0 ? y : py + ((y - py) * i) / n, 0.15 + press);
    px = x; py = y;
    if (!id) { then = performance.now(); id = requestAnimationFrame(draw); }
  };
  const touch = (e: Event) => at((e as TouchEvent).touches[0], 0.12), off = () => { px = -1; };
  const on = { pointermove: (e: Event) => { const p = e as PointerEvent; if (p.pointerType !== 'touch') at(p, p.buttons ? 0.1 : 0); }, pointerleave: off, touchstart: touch, touchmove: touch, touchend: off };
  const ro = new ResizeObserver(size);
  size(); ro.observe(c);
  for (const [k, fn] of Object.entries(on)) box.addEventListener(k, fn, { passive: true });
  return () => { cancelAnimationFrame(id); ro.disconnect(); for (const [k, fn] of Object.entries(on)) box.removeEventListener(k, fn); };
}
