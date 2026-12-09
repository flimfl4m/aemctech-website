// The thermal core, built from primitives after photos A2654-A2657, A2662 and A2663. Millimeters; the front is +z. Illustrative: the inside is a plausible arrangement, not a drawing of the product.
// `fine` is for the path tracer (scripts/studio); without it the same shapes stay under 90,000 triangles for "View in 3D".
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BOARD, boardArt, type BoardKind } from './pcb';
import { PARTS, type PartName } from '../../core/space';

/** What the tracer adds to a material: a fine surface (bump, in slope) and a thin film over it (nanometers). */
export interface Surface { bump?: 'cast' | 'lathe' | 'mill'; amount?: number; film?: number; art?: BoardKind; array?: boolean }
const std = (color: number, roughness: number, metalness: number, surface: Surface = {}) => Object.assign(new THREE.MeshStandardMaterial({ color, roughness, metalness }), { userData: surface });
const phys = (o: THREE.MeshPhysicalMaterialParameters, surface: Surface = {}) => Object.assign(new THREE.MeshPhysicalMaterial(o), { userData: surface });

/** Soft normals over small edges, weighted by area, so a large flat face stays flat right up to its bevel. */
function smooth(geo: THREE.BufferGeometry, angle: number) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = p.length / 9, f = new Float32Array(n * 3), out = new Float32Array(p.length), at = new Map<string, number[]>(), min = Math.cos(angle);
  const key = (i: number) => `${Math.round(p[i] * 2e4)},${Math.round(p[i + 1] * 2e4)},${Math.round(p[i + 2] * 2e4)}`;
  for (let t = 0; t < n; t++) {
    const o = t * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    f.set([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx], t * 3);
    for (let k = 0; k < 3; k++) { const q = key(o + k * 3), l = at.get(q); if (l) l.push(t); else at.set(q, [t]); }
  }
  for (let t = 0; t < n; t++) {
    const x = f[t * 3], y = f[t * 3 + 1], z = f[t * 3 + 2], l = Math.hypot(x, y, z) || 1;
    for (let k = 0; k < 3; k++) { let sx = 0, sy = 0, sz = 0; for (const q of at.get(key(t * 9 + k * 3))!) { const u = f[q * 3], v = f[q * 3 + 1], w = f[q * 3 + 2], m = Math.hypot(u, v, w); if (m && (u * x + v * y + w * z) / (m * l) > min) { sx += u; sy += v; sz += w; } } const m = Math.hypot(sx, sy, sz) || 1; out.set([sx / m, sy / m, sz / m], t * 9 + k * 3); }
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}

/** Gives the flat front and back of a plate exact normals, domed by a hair (slope per mm). A truly flat mirror shows one single color; real machined faces carry a gradient. The slope is linear in x and y, so no triangle shows. */
function dome(g: THREE.BufferGeometry, k: number) {
  const p = g.attributes.position, n = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const z = b.cross(c).normalize().z; if (Math.abs(z) > 0.99999) for (let j = i; j < i + 3; j++) { a.set(p.getX(j) * k, p.getY(j) * k, Math.sign(z)).normalize(); n.setXYZ(j, a.x, a.y, a.z); } }
  return g;
}

function boardMaterial(kind: BoardKind) {
  const m = phys({ color: 0xffffff, roughness: 0.34, metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.2 }, { art: kind });
  if (typeof document === 'undefined') return m;
  const a = boardArt(kind, 512), map = new Uint8Array(a.n * a.n * 4), metal = new Uint8Array(a.n * a.n * 4);
  for (let y = 0; y < a.n; y++) for (let x = 0; x < a.n; x++) { const s = y * a.n + x, d = ((a.n - 1 - y) * a.n + x) * 4; map.set([a.rgb[s * 3], a.rgb[s * 3 + 1], a.rgb[s * 3 + 2], 255], d); metal.set([255, 255, a.gold[s], 255], d); }
  const tex = (d: Uint8Array, srgb: boolean) => { const t = new THREE.DataTexture(d, a.n, a.n); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(1 / BOARD, 1 / BOARD); t.offset.set(0.5, 0.5); t.needsUpdate = true; return t; };
  m.map = tex(map, true); m.metalnessMap = tex(metal, false); m.metalness = 1;
  return m;
}

export function buildCore({ fine = false } = {}) {
  const M = {
    alu: std(0xc6cbd3, 0.3, 1, { bump: 'cast', amount: 0.035 }), plate: std(0xcdd2da, 0.37, 1, { bump: 'cast', amount: 0.05 }), face: std(0xc2c8d1, 0.27, 1, { bump: 'lathe', amount: 0.16 }), mill: std(0xc6cbd3, 0.26, 1, { bump: 'mill', amount: 0.07 }),
    black: phys({ color: 0x2b303a, roughness: 0.46, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.26 }, { bump: 'cast', amount: 0.025 }), oxide: std(0x444a56, 0.3, 0.9), steel: std(0xd9dde3, 0.2, 1), hole: std(0x05070b, 0.9, 0),
    gold: std(0xf2c878, 0.22, 1), wire: std(0xf2c463, 0.16, 1), chip: phys({ color: 0x1d2026, roughness: 0.5, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.36 }, { bump: 'cast', amount: 0.05 }), mark: std(0x62676f, 0.7, 0), sub: std(0x0c2f2a, 0.4, 0),
    ceramic: std(0x9a9690, 0.5, 0), cap: std(0x8a6a48, 0.42, 0), dark: std(0x2a2c31, 0.45, 0), tin: std(0xcfd3d8, 0.3, 1), ferrite: std(0x4a4d53, 0.55, 0.1), roic: std(0x272b3d, 0.22, 0.7),
    sensor: std(0x46568f, 0.2, 1, { film: 303, array: true }),
    glass: phys({ color: 0x2a3a66, roughness: 0.05, metalness: 0.9, clearcoat: 1, clearcoatRoughness: 0.02 }, { film: 276 }),
    pcbD: boardMaterial('detector'), pcbB: boardMaterial('board'), pcbR: boardMaterial('rear'), edge: std(0x7a8f5e, 0.6, 0),
  };
  // Live, the thin films are painted: the colors the tracer finds for them.
  if (!fine) { M.glass.color.set(0xd08a6a); M.sensor.color.set(0xffffff); M.sensor.vertexColors = true; M.sensor.roughness = 0.55; M.sensor.emissive.set(0x5a1450); }
  const root = new THREE.Group();
  const g = Object.fromEntries(PARTS.map((n) => { const x = new THREE.Group(); x.name = n; root.add(x); return [n, x]; })) as Record<PartName, THREE.Group>;

  const add = (to: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; };
  const round = fine ? 40 : 14, steps = fine ? 4 : 2, around = fine ? 220 : 96;
  const box = (w: number, h: number, d: number, r = 0) => (r ? new RoundedBoxGeometry(w, h, d, fine ? 4 : 1, r) : new THREE.BoxGeometry(w, h, d));
  const cyl = (r: number, d: number, n = around, r2 = r) => smooth(new THREE.CylinderGeometry(r2, r, d, n).rotateX(Math.PI / 2), 0.6);
  const rr = (w: number, r: number, h = w, x = 0, y = 0) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(x - a + r, y - b).lineTo(x + a - r, y - b).absarc(x + a - r, y - b + r, r, -Math.PI / 2, 0, false).lineTo(x + a, y + b - r).absarc(x + a - r, y + b - r, r, 0, Math.PI / 2, false).lineTo(x - a + r, y + b).absarc(x - a + r, y + b - r, r, Math.PI / 2, Math.PI, false).lineTo(x - a, y - b + r).absarc(x - a + r, y - b + r, r, Math.PI, Math.PI * 1.5, false); return s; };
  const cut = (s: THREE.Shape) => new THREE.Path(s.getPoints(fine ? 24 : 10).reverse());
  const ext = (s: THREE.Shape, depth: number, bevel = 0.18, k = 0.007) => dome(smooth(new THREE.ExtrudeGeometry(s, { depth: depth - 2 * bevel, bevelEnabled: bevel > 0, bevelSize: bevel, bevelOffset: -bevel, bevelThickness: bevel, bevelSegments: steps, curveSegments: round }).translate(0, 0, -(depth - 2 * bevel) / 2), 0.62), k);
  const circle = (r: number, x = 0, y = 0) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true);
  /** A slot with round ends, l long and w wide, as a hole. */
  const slot = (x: number, y: number, l: number, w: number, up = false) => { const r = w / 2, e = l / 2 - r, n = fine ? 28 : 8, p: THREE.Vector2[] = []; for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const t = (i / n - 0.5) * Math.PI, a = s * (e + Math.cos(t) * r), b = s * Math.sin(t) * r; p.push(up ? new THREE.Vector2(x - b, y + a) : new THREE.Vector2(x + a, y + b)); } return new THREE.Path(p.reverse()); };
  const lathe = (pts: number[][]) => smooth(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), around).rotateX(Math.PI / 2), 0.5);
  const corners = (d: number) => [[d, d], [-d, d], [-d, -d], [d, -d]] as const;
  const star = (n: number, r: number, r2: number) => { const s = new THREE.Shape(); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, t = (Math.PI * 2) / n; for (const [f, q] of [[0.06, r2], [0.2, r], [0.62, r], [0.76, r2]]) { const x = Math.cos(a + f * t) * q, y = Math.sin(a + f * t) * q; if (i || f > 0.06) s.lineTo(x, y); else s.moveTo(x, y); } } s.closePath(); return s; };
  /** A cap screw: knurled head with a hex socket. z is where the head sits; dir is the way it faces. */
  const screw = (to: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, r: number, h: number, dir: 1 | -1) => {
    const head = star(fine ? 30 : 20, r, r * 0.95); head.holes.push(new THREE.Path(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(Math.cos((i * Math.PI) / 3) * r * 0.52, Math.sin((i * Math.PI) / 3) * r * 0.52)).reverse()));
    add(to, ext(head, h, 0.12), mat, x, y, z + (dir * h) / 2); add(to, cyl(r * 0.6, h * 0.3, 6), M.hole, x, y, z + dir * h * 0.16);
  };

  // 1 Lens: square mount, milled focus ring, polished line, notched black ring, coated germanium.
  const mount = rr(17.6, 4.4); mount.holes.push(circle(6.6));
  add(g.lens, ext(mount, 2.5, 0.22, 0.009), M.plate, 0, 0, 11.2);
  add(g.lens, lathe([[6.4, 0], [8.2, 0], [8.2, 0.75], [8, 0.95], [6.4, 0.95]]), M.face, 0, 0, 12.45);
  const ring = star(64, 8.5, 8.16); ring.holes.push(circle(6.4));
  add(g.lens, ext(ring, 3.5, 0.14), M.alu, 0, 0, 15.1);
  add(g.lens, lathe([[6.4, 0], [8, 0], [8.1, 0.12], [8.1, 0.55], [7.9, 0.75], [6.4, 0.75]]), M.steel, 0, 0, 16.84);
  const lock = new THREE.Shape(); // steps inward at four notches
  for (let i = 0; i < 4; i++) { const c = (i * Math.PI) / 2 + 0.785, n = 0.15; lock.absarc(0, 0, 7.95, c - Math.PI / 2 + n, c - n, false); lock.absarc(0, 0, 7, c - n, c + n, false); }
  lock.closePath(); lock.holes.push(circle(6.5));
  add(g.lens, ext(lock, 2.3, 0.2), M.black, 0, 0, 18.72);
  add(g.lens, lathe([[6.4, 0], [7.1, 0], [7.1, 0.7], [6.4, 0.7]]), M.black, 0, 0, 17.4);
  // The stepped bore and the front element.
  add(g.lens, lathe([[6.62, 2.2], [6.45, 2.32], [6.1, 1.7], [6.1, 1.1], [5.86, 0.95], [5.86, 0.2], [5.7, 0]]), M.black, 0, 0, 17.5);
  add(g.lens, new THREE.SphereGeometry(12.2, fine ? 160 : 48, fine ? 48 : 14, 0, Math.PI * 2, 0, 0.502).rotateX(Math.PI / 2), M.glass, 0, 0, 6.15);
  add(g.lens, cyl(6.5, 0.5), M.black, 0, 0, 10.3);

  // 2 Front frame, with the shutter's window and the four screws seated. Open, as here, the shutter's two leaves are out of sight.
  const fr = rr(21, 2.3); fr.holes.push(cut(rr(13.4, 2.6)));
  add(g.frame, ext(fr, 2, 0.22, 0.008), M.black, 0, 0, 8);
  // Its corners step back around the screw heads.
  const cover = new THREE.Shape(); for (let i = 0; i < 4; i++) { const t = (i * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t); cover.absarc(8.55 * (c - s), 8.55 * (s + c), 1.6, t - 0.768, t + 2.339, true); } cover.closePath();
  cover.holes.push(cut(rr(12.2, 2.9)), slot(5, 8.1, 2.6, 0.9), slot(-5, -8.1, 2.6, 0.9), slot(-8.1, 4.4, 2.6, 0.9, true), slot(8.1, -4.4, 2.6, 0.9, true));
  add(g.frame, ext(cover, 0.9, 0.12, 0.008), M.black, 0, 0, 9.35);
  for (const [x, y] of corners(8.55)) screw(g.frame, M.oxide, x, y, 8.98, 1.28, 1.5, 1);

  // 3 Detector on its board. Boards are 17.4 mm square with plated corner holes.
  const board = (to: THREE.Group, z: number, mat: THREE.Material) => {
    const s = rr(BOARD, 1.2); for (const [x, y] of corners(7.5)) s.holes.push(circle(0.75, x, y));
    add(to, ext(s, 0.9, 0.04), [mat, M.edge], 0, 0, z);
    for (const [x, y] of corners(7.5)) { const p = new THREE.Shape().absarc(0, 0, 1.2, 0, Math.PI * 2, false) as THREE.Shape; p.holes.push(circle(0.74)); add(to, ext(p, 0.98, 0.03), M.gold, x, y, z); }
  };
  /** A chip capacitor or resistor: body and two tinned ends. */
  const cap = (to: THREE.Group, x: number, y: number, z: number, l = 1, w = 0.5, up = false, mat: THREE.Material = M.cap) => { const h = w * 0.9, t = l * 0.22, e = (l - t) / 2, b = (a: number, m: THREE.Material, k: number) => add(to, up ? box(w * k, a, h * k, 0.03) : box(a, w * k, h * k, 0.03), m, x, y, z + h / 2); b(l - t * 1.5, mat, 0.94); for (const q of [-e, e]) { const m = b(t, M.tin, 1); if (up) m.position.y += q; else m.position.x += q; } };
  const pads = (to: THREE.Group, n: number, pitch: number, x: number, y: number, z: number, w: number, h: number, mat: THREE.Material = M.gold) => { for (let i = 0; i < n; i++) add(to, box(w, h, 0.07), mat, x + (i - (n - 1) / 2) * pitch, y, z + 0.035); };
  board(g.detector, 3.6, M.pcbD);
  add(g.detector, box(12.4, 10.6, 1.1, 0.22), M.ceramic, 0, 0, 4.6);
  const seat = rr(11.5, 0.7, 9.6); seat.holes.push(cut(rr(10.2, 0.5, 8.3)));
  add(g.detector, ext(seat, 0.34, 0.06, 0.015), M.gold, 0, 0, 5.3);
  add(g.detector, box(10.4, 8.5, 0.06), M.gold, 0, 0, 5.16);
  add(g.detector, box(8.7, 6.8, 0.3), M.roic, 0, 0, 5.3);
  const die = box(7.68, 5.76, 0.03), at = die.attributes.position, tint = new Float32Array(at.count * 3), c = new THREE.Color();
  for (let i = 0; i < at.count; i++) c.set(at.getX(i) < 0 ? (at.getY(i) > 0 ? 0xf08a4a : 0xd03a7a) : at.getY(i) > 0 ? 0xa02ab0 : 0x6a4ad0).toArray(tint, i * 3);
  die.setAttribute('color', new THREE.BufferAttribute(tint, 3)); add(g.detector, die, M.sensor, 0, 0, 5.465);
  // Bond wires, above and below the die.
  const wires = 34; for (let i = 0; i < wires; i++) for (const s of [-1, 1]) { const x = ((i - (wires - 1) / 2) * 8.1) / wires, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, s * 3.2, 5.45), new THREE.Vector3(x * 1.06, s * 3.5, 6.02), new THREE.Vector3(x * 1.12, s * 3.92, 5.19)); add(g.detector, new THREE.TubeGeometry(c, fine ? 12 : 5, 0.026, fine ? 8 : 3), M.wire); add(g.detector, box(0.11, 0.15, 0.02), M.wire, x, s * 3.2, 5.455); }
  for (const s of [-1, 1]) { pads(g.detector, 15, 0.8, 0, s * 6.05, 4.05, 0.42, 1.1); for (let i = 0; i < 15; i++) add(g.detector, box(0.42, 0.06, 0.8), M.gold, (i - 7) * 0.8, s * 5.31, 4.5); }
  for (let i = 0; i < 4; i++) { cap(g.detector, -7.35, 3.6 - i * 1.5, 4.05, 1, 0.55, true, i % 2 ? M.dark : M.cap); cap(g.detector, 7.35, 2.2 - i * 1.5, 4.05, 1, 0.55, true, i === 1 ? M.dark : M.cap); }

  // 4 Processing board.
  const chip = (to: THREE.Group, w: number, h: number, t: number, x: number, y: number, z: number, sub = 0) => { if (sub) add(to, box(w, h, 0.3), M.sub, x, y, z + 0.15); add(to, dome(box(w - sub, h - sub, t, 0.1), 0.02), M.chip, x, y, z + (sub ? 0.3 : 0.06) + t / 2); add(to, cyl(0.26, 0.02, 24), M.mark, x - w / 2 + sub / 2 + 0.75, y + h / 2 - sub / 2 - 0.75, z + (sub ? 0.3 : 0.06) + t + 0.004); };
  const qfn = (to: THREE.Group, w: number, x: number, y: number, z: number) => { const n = Math.round(w / 0.5) - 1; chip(to, w, w, 0.7, x, y, z); for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 0.5; add(to, box(0.24, 0.28, 0.12), M.tin, x + o, y + s * (w / 2 + 0.06), z + 0.06); add(to, box(0.28, 0.24, 0.12), M.tin, x + s * (w / 2 + 0.06), y + o, z + 0.06); } };
  board(g.board, -2, M.pcbB);
  chip(g.board, 7.8, 7.8, 0.72, -1.6, 1.4, -1.55, 0.9);
  chip(g.board, 4.4, 5.4, 0.8, 5.4, 2.2, -1.55, 0.3);
  qfn(g.board, 2.9, -4.8, -4.85, -1.55);
  add(g.board, box(2.5, 1.9, 0.75, 0.28), M.steel, 0.4, -5.4, -1.17);
  for (let i = 0; i < 5; i++) { cap(g.board, 3.1 + i * 0.95, -3.5, -1.55, 1, 0.55, true, i % 3 === 1 ? M.dark : M.cap); cap(g.board, 3.1 + i * 0.95, -5.1, -1.55, 1, 0.55, true, i % 3 === 2 ? M.dark : M.cap); }
  for (let i = 0; i < 6; i++) cap(g.board, -7.3, 4.2 - i * 1.15, -1.55, 0.8, 0.42, true, i % 2 ? M.cap : M.dark);
  for (const [x, y] of [[2.6, -7.2], [4.2, -7.2], [-2.1, -4.3], [-2.1, -5.2], [-2.1, -6.1]]) cap(g.board, x, y, -1.55, 0.8, 0.42);
  add(g.board, box(9.4, 1.5, 0.8, 0.12), M.black, -0.6, 7.25, -1.15); add(g.board, box(8.6, 0.42, 0.1), M.hole, -0.6, 7.25, -0.78); for (const s of [-1, 1]) pads(g.board, 20, 0.42, -0.6, 7.25 + s * 0.8, -1.55, 0.2, 0.4);

  // 5 Rear board: power parts in front, its two connectors face the back.
  board(g.rear, -6.8, M.pcbR);
  qfn(g.rear, 3.4, 3.6, -4.4, -6.35); chip(g.rear, 4.6, 2.9, 0.75, -4.4, 4.2, -6.35);
  for (const [x, y] of [[-1, 0.3], [2, 0.3], [5, 0.3]]) { add(g.rear, box(2.3, 2.3, 1.15, 0.22), M.ferrite, x, y, -5.76); for (const s of [-1, 1]) add(g.rear, box(0.34, 1.7, 0.5), M.tin, x + s * 1.1, y, -6.1); }
  for (let i = 0; i < 6; i++) cap(g.rear, -0.6 + i * 1.15, 7.1, -6.35, 1, 0.55, true, i % 2 ? M.cap : M.dark);
  for (let i = 0; i < 5; i++) cap(g.rear, -4.6 + i * 1.2, -7, -6.35, 1, 0.55, true);
  for (const [w, y] of [[12.6, 4.2], [8.4, -3.6]]) { const s = rr(w, 0.3, 2.7); s.holes.push(cut(rr(w - 1, 0.2, 1.5))); add(g.rear, ext(s, 2.2, 0.08), M.black, 0, y, -8.35); add(g.rear, box(w - 1.6, 0.5, 1.9), M.black, 0, y, -8.2); for (const q of [-0.36, 0.36]) for (let i = 0; i < Math.round(w / 0.5) - 3; i++) add(g.rear, box(0.2, 0.2, 1.6), M.gold, (i - (Math.round(w / 0.5) - 4) / 2) * 0.5, y + q, -8.3); }

  // 6 Housing: a square tube with three vents in each wall, front rim, rear frame and plate, round flange.
  const ringSq = (w: number, hole: number, r: number) => { const s = rr(w, r); s.holes.push(cut(rr(hole, Math.max(0.6, r - (w - hole) / 2 + 0.3)))); return s; };
  const wall = new THREE.Shape([[-6.95, -8], [6.95, -8], [6.95, 8], [-6.95, 8]].map(([x, y]) => new THREE.Vector2(x, y))); for (const [a, b] of [[3.2, 4.9], [-3.5, -1.3], [-7, -4.8]]) wall.holes.push(slot((a + b) / 2 + 1.05, 0, 10.8, b - a, true));
  for (let i = 0; i < 4; i++) {
    // The wall is drawn in its own plane (its x runs along the device), then stood up and turned into place.
    add(g.shell, ext(wall, 1.1, 0.1, 0).rotateY(Math.PI / 2).rotateX(Math.PI).translate(9.45, 0, -1.05).rotateZ((i * Math.PI) / 2), M.mill);
    const q = new THREE.Shape().absarc(0, 0, 2, 0, Math.PI / 2, false).absarc(0, 0, 0.9, Math.PI / 2, 0, true) as THREE.Shape; q.closePath();
    add(g.shell, ext(q, 13.9, 0).translate(8, 8, -1.05).rotateZ((i * Math.PI) / 2), M.mill);
  }
  add(g.shell, ext(ringSq(20.2, 17.7, 2.1), 1.3, 0.2), M.alu, 0, 0, 6.25);
  add(g.shell, ext(ringSq(20.4, 16.8, 2.2), 1.9, 0.24), M.alu, 0, 0, -8.6);
  const back = rr(17.6, 1); back.holes.push(cut(rr(13.5, 0.5, 3.6, 0, 4.2)), cut(rr(9.3, 0.5, 3.6, 0, -3.6)));
  add(g.shell, ext(back, 0.7, 0.08), M.alu, 0, 0, -8.15);
  for (const [x, y] of corners(8.4)) screw(g.shell, M.steel, x, y, -9.5, 1.28, 1.3, -1);
  // The flange: its four segments beyond the body are the "compact wings".
  const fl = new THREE.Shape().absarc(0, 0, 13.9, 0, Math.PI * 2, false) as THREE.Shape; fl.curves.forEach((c) => { (c as any).arcLengthDivisions = around; });
  const disc = new THREE.Shape(fl.getPoints(fine ? 180 : 60)); disc.holes.push(cut(rr(19.7, 1.9)));
  for (let i = 0; i < 4; i++) disc.holes.push(circle(0.85, Math.cos((i * Math.PI) / 2) * 12.1, Math.sin((i * Math.PI) / 2) * 12.1));
  add(g.shell, ext(disc, 1.7, 0.2, 0.003), M.face, 0, 0, 1.6);

  let triangles = 0;
  const geos = new Set<THREE.BufferGeometry>(), mats = Object.values(M) as THREE.Material[];
  root.traverse((o) => { const x = o as THREE.Mesh; if (x.geometry) { geos.add(x.geometry); triangles += (x.geometry.index?.count ?? x.geometry.attributes.position.count) / 3; } });
  return {
    root, parts: g, triangles,
    /** For a core sold without a lens: makes the lens glass-clear and returns a way to set how solid it is. */
    ghostLens() { const own: THREE.Material[] = []; g.lens.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const x = (m.material as THREE.Material).clone(); x.transparent = true; x.depthWrite = false; own.push(x); m.material = x; } }); mats.push(...own); return (v: number) => { g.lens.visible = v > 0; for (const x of own) x.opacity = v; }; },
    dispose() { geos.forEach((x) => x.dispose()); for (const m of mats) { const s = m as THREE.MeshPhysicalMaterial; s.map?.dispose(); s.metalnessMap?.dispose(); m.dispose(); } },
  };
}
