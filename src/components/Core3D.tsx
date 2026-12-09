// "View in 3D": the same model and lights as the drawing it lies over, live and turned by hand. It starts in the drawing's own framing, and zooms out when it has to, so nothing is ever cut.
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { apart, DIST, ghostly, MID, PARTS, PITCH, sheetCamera, lens, YAW, type PartName } from '../core/space';
import { motionOk } from '../motion/core';
import { gsap } from '../motion/gsap';
import { createStage, type Stage } from '../three/core/stage';

const ring = (r: number, z: number) => Array.from({ length: 20 }, (_, i) => [Math.cos((i * Math.PI) / 10) * r, Math.sin((i * Math.PI) / 10) * r, z]), square = (r: number, z: number) => [[r, r, z], [r, -r, z], [-r, r, z], [-r, -r, z]];
const OUTLINE: Record<PartName, number[][]> = { lens: [...ring(8.6, 20.2), ...square(8, 10)], frame: [...square(10.2, 10.8), ...square(10.2, 7)], detector: square(8.8, 6), board: square(8.8, -2.5), rear: square(8.8, -9.6), shell: [...ring(14, 2.4), ...ring(14, 0.8), ...square(10, -11)] };
/** What the turned device covers, in millimeters on the picture plane: left, bottom, right, top. */
function bounds(k: number, yaw: number, pitch: number) {
  const z = apart(k), b = [Infinity, Infinity, -Infinity, -Infinity], cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  for (const n of PARTS) for (const [x, y, d] of OUTLINE[n]) { const e = d + z[n] - MID, x1 = x * cy + e * sy, z1 = -x * sy + e * cy, f = DIST / (DIST - y * sp - z1 * cp), X = x1 * f, Y = (y * cp - z1 * sp) * f; b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); }
  return b;
}

export default function Core3D({ k, ghost, on, onReady, onFail }: { k: number; ghost: boolean; on: boolean; onReady: () => void; onFail: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), stage = useRef<Stage>(null), turn = useRef({ x: 0, y: 0 }), last = useRef<[number, number]>([0, 0]), apartBy = useRef(k);
  const [draw] = useState(() => () => {
    const k = apartBy.current;
    const c = canvas.current, w = c?.clientWidth ?? 0, h = c?.clientHeight ?? 0; if (!stage.current || !w) return;
    const yaw = YAW + turn.current.x, pitch = PITCH + turn.current.y, [q, ox, oy] = lens(sheetCamera(k), w, h), b = bounds(k, yaw, pitch), o = bounds(k, YAW, PITCH);
    const mm = Math.max(h / q, ((b[2] - b[0]) / 0.95) * (h / w), (b[3] - b[1]) / 0.94), s = h / mm;
    // The drawing's place for its middle, kept as the middle moves.
    const x = ox + ((o[0] + o[2]) / 2) * q - ((b[0] + b[2]) / 2) * s, y = oy - ((o[1] + o[3]) / 2) * q + ((b[1] + b[3]) / 2) * s;
    stage.current.draw({ z: apart(k), yaw, pitch, mid: MID }, { w, h, dist: DIST, fov: (Math.atan(mm / 2 / DIST) * 360) / Math.PI, sx: (x / w) * 2 - 1, sy: 1 - (y / h) * 2 }, { ghost: ghostly(k) });
  });
  const ready = useEffectEvent(onReady), fail = useEffectEvent(onFail);
  useEffect(() => {
    const c = canvas.current!, t = turn.current; let ro: ResizeObserver | null = null;
    const lost = () => fail();
    c.addEventListener('webglcontextlost', lost);
    // One frame later, so the button can show that it is working.
    const id = setTimeout(() => {
      try { stage.current = createStage(c, { ghostLens: ghost }); } catch { fail(); return; }
      ro = new ResizeObserver(draw); ro.observe(c); draw(); ready();
    }, 40);
    return () => { clearTimeout(id); ro?.disconnect(); gsap.killTweensOf(t); c.removeEventListener('webglcontextlost', lost); stage.current?.dispose(); stage.current = null; };
  }, [ghost, draw]);
  useEffect(() => { apartBy.current = k; draw(); }, [k, draw]);
  // Shown: a slow turn, to say that it turns. Closed, toward the lens; apart, toward the side, so the parts spread and do not slide in front of each other.
  useEffect(() => {
    const t = turn.current;
    // On the way out it first turns back to the drawing's own angle (the short way), so the drawing can take over unseen.
    if (!on) { t.x -= Math.round(t.x / (2 * Math.PI)) * 2 * Math.PI; if (t.x || t.y) gsap.to(t, { x: 0, y: 0, duration: motionOk() ? 0.5 : 0, ease: 'power2.inOut', onUpdate: draw }); return; }
    canvas.current!.focus({ preventScroll: true }); if (motionOk()) gsap.to(t, { x: apartBy.current > 0.5 ? -0.3 : 0.35, duration: 1.2, delay: 0.2, ease: 'power2.inOut', onUpdate: draw });
    return () => { gsap.killTweensOf(t); };
  }, [on, draw]);
  const by = (x: number, y: number) => { const t = turn.current; gsap.killTweensOf(t); t.x += x; t.y = Math.max(-1.2, Math.min(0.9, t.y + y)); draw(); };
  return (
    <div className="core3d">
      <canvas ref={canvas} tabIndex={on ? 0 : -1} role="img" aria-label="Thermal core in 3D. Drag, or use the arrow keys, to turn it." onPointerDown={(e) => { last.current = [e.clientX, e.clientY]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (!e.buttons) return; const [x, y] = last.current; last.current = [e.clientX, e.clientY]; by((e.clientX - x) * 0.008, (e.clientY - y) * 0.006); /* not movementX: it stays 0 under a finger in Safari */ }}
        onKeyDown={(e) => { const d = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key]; if (d) { e.preventDefault(); by(d[0], d[1]); } }} />
    </div>
  );
}
