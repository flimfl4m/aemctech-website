// The live model: draws a pose on demand, nothing more. Loaded late ("View in 3D"), and only where WebGL 2 exists. Same lights as the stills (rig.ts).
import * as THREE from 'three';
import { buildCore } from './model';
import { PARTS, type Travel } from '../../core/space';
import { fall, NIGHT, type Panel, type Rig } from './rig';

const FOV = 20;
export interface Pose { z: Travel; yaw: number; pitch: number; /** the point of the axis it turns about */ mid: number }
/** A stage of w by h pixels, the camera's distance, and where the device's middle falls on it (-1 to 1). */
export interface Framing { w: number; h: number; dist: number; sx: number; sy: number; /** vertical field of view in degrees */ fov?: number }
const WHITE = new THREE.Color(1, 1, 1);
/** One more card than in the stills, above the camera: what plain metal mirrors once it is turned to face you. */
const FRONT: Panel = { w: 17, h: 8, at: [1.5, 5.4, 10], color: 0xf4f7ff, k: 1.5 };
/** The rig's panels, a little paler than in the stills, as glowing cards around the origin, baked once into an environment map. */
function surround(r: THREE.WebGLRenderer, rig: Rig) {
  const px = new Uint8Array(64 * 64 * 4); for (let i = 0; i < 4096; i++) { const v = 255 * fall(((i % 64) + 0.5) / 32 - 1) * fall((Math.floor(i / 64) + 0.5) / 32 - 1); px.set([v, v, v, 255], i * 4); }
  const map = new THREE.DataTexture(px, 64, 64); map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const s = new THREE.Scene(), all: { dispose(): void }[] = [map]; s.background = new THREE.Color(...rig.ground);
  for (const p of [...rig.panels, FRONT]) { const g = new THREE.PlaneGeometry(p.w, p.h), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.color).lerp(WHITE, 0.45).multiplyScalar(p.k), side: THREE.DoubleSide, map, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), x = new THREE.Mesh(g, m); x.position.set(...p.at); x.lookAt(0, 0, 0); s.add(x); all.push(g, m); }
  const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(s, 0.01, 0.1, 100, { size: 512 }); pm.dispose(); all.forEach((x) => x.dispose());
  return env;
}

export function createStage(canvas: HTMLCanvasElement, opt: { dpr?: number; preserve?: boolean; /** sold without a lens */ ghostLens?: boolean } = {}) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: opt.preserve });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = NIGHT.exposure * 0.84;
  r.setPixelRatio(opt.dpr ?? Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene(), env = surround(r, NIGHT);
  scene.environment = env.texture;
  const core = buildCore();
  const ghost = opt.ghostLens ? core.ghostLens() : null;
  const pivot = new THREE.Group();
  pivot.add(core.root); scene.add(pivot);
  const cam = new THREE.PerspectiveCamera(FOV, 1, 10, 2000);
  let w = 0, h = 0;
  return {
    triangles: core.triangles,
    draw(p: Pose, f: Framing, extra: { yaw?: number; pitch?: number; /** how solid a ghost lens is */ ghost?: number } = {}) {
      if (f.w !== w || f.h !== h) { w = f.w; h = f.h; r.setSize(w, h, false); }
      // The distance decides the lens: the field of view is whatever fits the stage's height at that distance.
      cam.fov = f.fov ?? FOV; cam.aspect = w / h; cam.position.z = f.dist; cam.near = Math.max(1, f.dist - 160); cam.far = f.dist + 200;
      cam.updateProjectionMatrix();
      cam.projectionMatrix.elements[8] = -f.sx; cam.projectionMatrix.elements[9] = -f.sy;
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      pivot.rotation.set(p.pitch + (extra.pitch ?? 0), p.yaw + (extra.yaw ?? 0), 0, 'XYZ');
      core.root.position.z = -p.mid; ghost?.(extra.ghost ?? 0.2);
      for (const n of PARTS) core.parts[n].position.z = p.z[n];
      r.render(scene, cam);
    },
    dispose() { core.dispose(); env.dispose(); r.dispose(); },
  };
}
export type Stage = ReturnType<typeof createStage>;
