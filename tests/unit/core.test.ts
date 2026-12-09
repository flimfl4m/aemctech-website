import { describe, expect, it } from 'vitest';
import meta from '../../src/core/layers.json';
import { chapterAt, CUTS, FADE, filmAt, heroCamera, reach, restAt, restFor, scrollAt, SHOTS, START, state, TALL, type FilmState } from '../../src/core/film';
import { anchor, apart, lens, MID, OPEN, PARTS, project, sheetCamera, type PartName, type Travel } from '../../src/core/space';
import { outline } from './outline';

const DESKTOP = [1024 / 768, 1280 / 800, 1366 / 768, 1920 / 1080, 2560 / 1080], PHONE = [360 / 371, 390 / 490, 768 / 594, 820 / 684, 844 / 371, 1023 / 445];
const ALL: [number, boolean][] = [...DESKTOP.map((a) => [a, true] as [number, boolean]), ...PHONE.map((a) => [a, false] as [number, boolean])];
const copy = (s: FilmState) => JSON.parse(JSON.stringify(s)) as FilmState, mid = (i: number) => (SHOTS[i].from + SHOTS[i].to) / 2;
const box = (n: PartName, z: Travel, c: FilmState['camera'], a: number) => { const p = outline(n, z, c, a), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return { l: Math.min(...x), r: Math.max(...x), t: Math.min(...y), b: Math.max(...y), p }; };

describe('the film', () => {
  it('covers 0 to 1 without a gap', () => { expect(SHOTS[0].from).toBe(0); expect(SHOTS.at(-1)!.to).toBe(1); SHOTS.slice(1).forEach((s, i) => expect(s.from).toBe(SHOTS[i].to)); });
  it('holds every shot still for half its range', () => {
    for (const [a, w] of ALL) for (const s of SHOTS) { const d = s.to - s.from, at = (q: number) => { const c = copy(state(s.from + d * q, a, w)); return [c.z, c.camera]; }; expect(at(0.26)).toEqual(at(0.74)); expect(at(0.5)).toEqual(at(0.74)); }
  });
  it('is pure: the same picture forwards, backwards and with a reused state', () => {
    const out = state(0, 16 / 9, true), ps = Array.from({ length: 101 }, (_, i) => i / 100), fresh = ps.map((p) => copy(state(p, 16 / 9, true)));
    for (let i = 100; i >= 0; i--) expect(copy(state(ps[i], 16 / 9, true, null, out))).toEqual(fresh[i]);
  });
  it('never jumps', () => {
    for (const [a, w] of ALL) { let b = copy(state(0, a, w)); for (let i = 1; i <= 4000; i++) { const s = copy(state(i / 4000, a, w)); for (const n of PARTS) { expect(Math.abs(s.z[n] - b.z[n])).toBeLessThan(1.6); expect(Math.abs(s.light[n] - b.light[n])).toBeLessThan(0.08); } expect(Math.abs(Math.log(s.camera.mm / b.camera.mm))).toBeLessThan(0.03); expect(Math.abs(s.camera.sx - b.camera.sx) + Math.abs(s.camera.sy - b.camera.sy)).toBeLessThan(0.04); if (s.finder && b.finder) expect(Math.abs(s.finder.x - b.finder.x)).toBeLessThan(0.04); b = s; } }
  });
  it('keeps the parts in order, so none passes through another', () => {
    for (const w of [true, false]) for (let i = 0; i <= 1000; i++) { const { z } = state(i / 1000, 1.7, w); for (let n = 1; n < 5; n++) expect(z[PARTS[n - 1]]).toBeGreaterThanOrEqual(z[PARTS[n]] - 1e-9); expect(z.rear).toBeGreaterThanOrEqual(z.shell - 1e-9); }
  });
  it('shows a part whole or not at all in a still shot', () => {
    for (const [a, w] of ALL) SHOTS.forEach((_, i) => { const s = state(mid(i), a, w); for (const n of PARTS) { const b = box(n, s.z, s.camera, a), out = b.r < 0 || b.l > 1 || b.b < 0 || b.t > 1; if (!out) { expect(b.l, `${i} ${n} ${a}`).toBeGreaterThan(0); expect(b.r, `${i} ${n} ${a}`).toBeLessThan(1); expect(b.t, `${i} ${n} ${a}`).toBeGreaterThan(0.02); expect(b.b, `${i} ${n} ${a}`).toBeLessThan(0.98); } } });
  });
  it('leaves the words room on a desktop', () => {
    for (const a of DESKTOP) SHOTS.forEach((shot, i) => { const s = state(mid(i), a, true); for (const n of PARTS) for (const [x, y] of box(n, s.z, s.camera, a).p) { if (x > 0 && y > 0 && x < 1 && y < 1) { expect(x < 0.38 && y < (i === 5 ? 0.38 : 0.45), `${i} ${n} top left at ${a}`).toBe(false); if (i > 1 && i < 5) expect(x < 0.41 && y < 0.6, `${i} ${n} beside a long text at ${a}`).toBe(false); if (shot.captions[0] || !i) expect(x > 0.7 && y > 0.75, `${i} ${n} bottom right at ${a}`).toBe(false); } } });
  });
  it('keeps the names under the six parts clear', () => { for (const a of DESKTOP) { const s = state(mid(5), a, true); for (const n of PARTS) expect(box(n, s.z, s.camera, a).b, `${n} at ${a}`).toBeLessThan(0.785); } });
  it('keeps a still shot above the fade at the bottom of a phone canvas (TALL_MASK)', () => { for (const a of PHONE) SHOTS.forEach((_, i) => { const s = state(mid(i), a, false); for (const n of PARTS) { const b = box(n, s.z, s.camera, a); if (b.r > 0 && b.l < 1) expect(b.b, `${i} ${n} ${a}`).toBeLessThan(0.92); } }); });
  it('always has a part in view, also between two shots', () => {
    for (const [a, w] of ALL) for (let i = 0; i <= 1000; i++) { const s = state(i / 1000, a, w); let best = 0; for (const n of PARTS) { const b = box(n, s.z, s.camera, a); best = Math.max(best, (Math.min(1, b.r) - Math.max(0, b.l)) / (b.r - b.l)); } expect(best, `${i / 1000} at ${a}`).toBeGreaterThan(0.74); }
  });
  it('fills the width of a phone', () => { for (const i of [0, 1, 2, 5]) { const s = state(mid(i), 390 / 490, false), b = PARTS.map((n) => box(n, s.z, s.camera, 390 / 490)); expect(Math.max(...b.map((q) => q.r)) - Math.min(...b.map((q) => q.l))).toBeGreaterThan(0.9); } });
  it('names five parts once each, in order (the housing is named with all six), and lights the one it names', () => {
    expect(CUTS.filter((c) => c.caption).map((c) => c.caption)).toEqual(['lens', 'frame', 'detector', 'board', 'rear']); CUTS.slice(1).forEach((c, i) => expect(c.p - CUTS[i].p).toBeGreaterThan(FADE));
    const s = state(mid(3), 1.7, true); expect(s.light).toEqual({ lens: -1, frame: -1, detector: 1, board: -1, rear: -1, shell: -1 }); expect(state(0.7, 1.7, true).light.lens).toBe(0);
  });
  it('takes the viewfinder, always 4:3 and whole, over every one of the six parts while they stand still', () => {
    for (const [a, w] of ALL) { const seen = new Set<string>(); let size = 0; for (let i = 0; i <= 2000; i++) { const s = state(i / 2000, a, w), f = s.finder; if (!s.names) continue; expect((f.w * a) / f.h).toBeCloseTo(4 / 3, 5); expect(f.x).toBeGreaterThan(0); expect(f.x + f.w).toBeLessThan(1); expect(s.chapter).toBe(4); if (i / 2000 > 0.67 && i / 2000 < 0.74) { size ||= f.w; expect(f.w).toBeCloseTo(size, 9); } seen.add(s.over); } expect([...seen]).toEqual([...PARTS]); }
  });
  it('keeps the viewfinder off the names on a desktop', () => { for (const a of DESKTOP) for (const p of [0.67, 0.7, 0.74]) { const f = state(p, a, true).finder; expect(f.y + f.h, `${p} at ${a}`).toBeLessThan(0.79); } });
  it('brings the phone only when the device is closing', () => { for (const [a, w] of ALL) for (let i = 0; i <= 1000; i++) { const s = state(i / 1000, a, w); if (s.phone) expect(s.z.lens).toBeLessThan(20); } });
});

describe('scrolling through the film', () => {
  it('maps the page to the film and back, always forwards', () => { for (const w of [true, false]) { expect(filmAt(0, w)).toBeCloseTo(START, 9); expect(filmAt(1, w)).toBe(1); let b = 0; for (let i = 0; i <= 1000; i++) { const p = filmAt(i / 1000, w); expect(p).toBeGreaterThan(b); b = p; expect(scrollAt(p, w)).toBeCloseTo(i / 1000, 9); } } });
  it('gives every chapter on a phone at least 340 px, and every text 220', () => { const len: Record<number, number> = {}; CUTS.slice(1).forEach((c, i) => { const px = (scrollAt(CUTS[i + 2]?.p ?? 1, false) - scrollAt(c.p, false)) * TALL; expect(px).toBeGreaterThan(220); len[SHOTS[c.shot].chapter] = (len[SHOTS[c.shot].chapter] ?? 0) + px; }); for (const c of [1, 2, 3, 4, 5, 6]) expect(Math.round(len[c])).toBeGreaterThanOrEqual(340); });
  it('stops at a still picture of each chapter', () => { for (const c of [1, 2, 3, 4, 5, 6]) { const p = restAt(c), a = copy(state(p, 1.6, true)), b = copy(state(p + 0.01, 1.6, true)); expect(a.chapter).toBe(c); expect(a.z).toEqual(b.z); expect(a.camera).toEqual(b.camera); } });
});

describe('a page that stops', () => {
  it('always gets a still picture with one part lit', () => {
    for (const way of [-1, 0, 1]) for (let i = 0; i <= 3000; i++) { const p = START + ((1 - START) * i) / 3000, r = restFor(p, way), s = SHOTS.find((x) => r <= x.to)!, q = (r - s.from) / (s.to - s.from); expect(s === SHOTS[0] || q > 0.25 - 1e-9, `${p} ${way}`).toBe(true); expect(s === SHOTS.at(-1) || q < 0.75 + 1e-9, `${p} ${way}`).toBe(true); for (const n of PARTS) expect(Math.abs(state(r, 1.6, true).light[n]) % 1, `${n} at ${p}, ${way}`).toBeCloseTo(0, 6); expect(restFor(r, way)).toBeCloseTo(r, 9); expect(copy(state(r, 1.6, true)).z).toEqual(copy(state(mid(SHOTS.indexOf(s)), 1.6, true)).z); }
  });
  it('finishes a move the way the page went, and leaves the hero only with its words', () => {
    const [a, b] = [SHOTS[2], SHOTS[3]], x = a.to - (a.to - a.from) / 4, y = b.from + (b.to - b.from) / 4, p = x + (y - x) * 0.2;
    expect(restFor(p, 1)).toBeCloseTo(y, 3); expect(restFor(p, -1)).toBeCloseTo(x, 3); expect(restFor(p, 0)).toBeCloseTo(x, 3);
    for (const way of [-1, 1]) { expect(restFor(CUTS[1].p - 1e-4, way)).toBe(START); expect(chapterAt(restFor(CUTS[1].p + 1e-4, way))).toBe(1); }
  });
});

describe('the words', () => { it('belong to the same chapter as the picture', () => { for (let i = 0; i <= 1000; i++) expect(chapterAt(i / 1000)).toBe(state(i / 1000, 1.6, true).chapter); }); });

describe('the one camera', () => {
  it('draws the closed device where its picture stands', () => {
    const s = meta.stills.closed, b = { x: 700, y: 60, w: 620, h: 501 }, [k, ox, oy] = lens(heroCamera(b, 1366, 768, s), 1366, 768);
    expect(k).toBeCloseTo((s.ppm * b.w) / s.w, 6); expect(state(0.01, 1366 / 768, true, heroCamera(b, 1366, 768, s)).camera.px).toBe(501); expect(ox).toBeCloseTo(b.x + (s.cx * b.w) / s.w, 4); expect(oy).toBeCloseTo(b.y + (s.cy * b.w) / s.w, 4);
  });
  it('slides a layer as the camera would see the part itself', () => {
    // A layer is a flat picture: exact at the part's middle plane, and close enough at its front and back.
    for (const l of meta.layers) for (const dz of [-40, 12, 40]) { const a = l.mid - MID, az = meta.axis[2], f0 = meta.dist / (meta.dist - a * az), f1 = meta.dist / (meta.dist - (a + dz) * az), p = project(0, 0, l.mid), q = project(0, 0, l.mid + dz); expect(q[0]).toBeCloseTo((a + dz) * meta.axis[0] * f1, 4); expect(p[1]).toBeCloseTo(a * meta.axis[1] * f0, 4); const e0 = project(0, 8, l.mid), e1 = project(0, 8, l.mid + dz); expect(e1[1] - q[1]).toBeCloseTo(((e0[1] - p[1]) * f1) / f0, 1); }
  });
  it('keeps the drawing on its sheet at every k', () => { for (let k = 0; k <= 1.001; k += 0.05) { const z = apart(k), c = sheetCamera(k); for (const n of PARTS) { const b = box(n, z, c, 5 / 3); expect(b.l).toBeGreaterThan(0.015); expect(b.r).toBeLessThan(0.985); expect(b.t).toBeGreaterThan(0.1); expect(b.b).toBeLessThan(0.9); } } });
  it('puts the callouts on their parts', () => { const c = sheetCamera(1); for (const n of PARTS) { const [x, y] = anchor(n, OPEN[n], c, 1, 1 / (5 / 3)), b = box(n, OPEN, c, 5 / 3); expect(x).toBeGreaterThan(b.l); expect(x).toBeLessThan(b.r); expect(y * (5 / 3)).toBeGreaterThan(b.t - 0.01); expect(y * (5 / 3)).toBeLessThan(b.b + 0.01); } });
});

describe('a very wide stage', () => {
  it('composes every still shot in its middle, and its neighbors stand outside the whole stage', () => {
    for (const [a, f] of [[2560 / 1440, 0.75], [3440 / 1440, 1920 / 3440], [2560 / 1080, 0.75]]) SHOTS.forEach((_, i) => {
      const s = state(mid(i), a, true, null, undefined, f);
      for (const n of PARTS) { const b = box(n, s.z, s.camera, a); if (b.r < 0 || b.l > 1) continue; expect(b.l, `${i} ${n} ${a}`).toBeGreaterThan((1 - f) / 2 - 0.01); expect(b.r, `${i} ${n} ${a}`).toBeLessThan((1 + f) / 2 + 0.01); }
    });
  });
  it('is the common composition when the frame is the whole stage', () => { for (let i = 0; i <= 100; i++) expect(copy(state(i / 100, 1.6, true, null, undefined, 1))).toEqual(copy(state(i / 100, 1.6, true))); });
});

describe('room under the header', () => {
  it('reach finds the top of what is drawn, or a little above it, never below', () => {
    for (const a of PHONE) SHOTS.forEach((_, i) => {
      const s = state(mid(i), a, false); let t = 1;
      for (const n of PARTS) { const b = box(n, s.z, s.camera, a); if (b.r < 0 || b.l > 1) continue; t = Math.min(t, b.t); }
      const r = reach(s, a); expect(r, `${i} at ${a.toFixed(2)}`).toBeLessThanOrEqual(t + 0.005); expect(r, `${i} at ${a.toFixed(2)}`).toBeGreaterThan(t - 0.05);
    });
  });
  it('a smaller picture keeps its ground and its middle, and comes down from the top', () => {
    for (const a of PHONE) SHOTS.forEach((_, i) => {
      const s = state(mid(i), a, false), k = state(mid(i), a, false, null, undefined, 1, 0.8);
      expect(reach(k, a), `${i}`).toBeGreaterThan(reach(s, a));
      // The top comes down by a fifth of its height over the ground (the stage's bottom edge).
      expect(1 - reach(k, a), `${i} at ${a.toFixed(2)}`).toBeCloseTo((1 - reach(s, a)) * 0.8, 1);
    });
  });
  it('is the same picture with all the room', () => { for (let i = 0; i <= 100; i++) expect(copy(state(i / 100, 0.8, false, null, undefined, 1, 1))).toEqual(copy(state(i / 100, 0.8, false))); });
});
