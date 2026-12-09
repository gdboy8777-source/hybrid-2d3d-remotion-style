import {PerspectiveCamera, Vector3} from 'three';
import type {CamSpec, CamState, V3} from '../types';
import {EASE, lerp, noise} from '../lib/math';
import {VH, W} from '../theme';

const lv = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * PURE function: same result for the R3F camera and for the 2D overlays (orb labels etc.),
 * so 2D graphics can be pinned to 3D points with zero drift.
 */
export const cameraAt = (spec: CamSpec, u: number, f: number, seed = 0): CamState => {
  const e = EASE[spec.ease ?? 'inOut'](Math.min(1, Math.max(0, u)));
  let p: V3, t: V3, fov: number, roll: number;
  if (spec.orbit) {
    const o = spec.orbit;
    const a = lerp(o.a0, o.a1, e), r = lerp(o.r0, o.r1, e), h = lerp(o.h0, o.h1, e);
    p = [o.c[0] + Math.sin(a) * r, h, o.c[2] + Math.cos(a) * r];
    t = o.look ?? o.c;
    fov = lerp(o.fov0, o.fov1, e);
    roll = 0;
  } else {
    const b = spec.b ?? spec.a;
    p = lv(spec.a.p, b.p, e);
    t = lv(spec.a.t, b.t, e);
    fov = lerp(spec.a.fov, b.fov, e);
    roll = lerp(spec.a.roll ?? 0, b.roll ?? 0, e);
  }
  const s = spec.shake ?? 0.35;
  const k = f / 30;
  p = [p[0] + noise(k * 0.9, seed + 1) * 0.02 * s, p[1] + noise(k * 1.1, seed + 2) * 0.016 * s, p[2] + noise(k * 0.8, seed + 3) * 0.02 * s];
  t = [t[0] + noise(k * 0.7, seed + 4) * 0.02 * s, t[1] + noise(k * 0.8, seed + 5) * 0.015 * s, t[2]];
  roll += noise(k * 0.6, seed + 6) * 0.0022 * s;
  return {p, t, fov, roll};
};

export const applyCam = (cam: PerspectiveCamera, s: CamState) => {
  cam.position.set(...s.p);
  cam.up.set(0, 1, 0);
  cam.lookAt(new Vector3(...s.t));
  cam.rotateZ(s.roll);
  cam.fov = s.fov;
  cam.aspect = W / VH;
  cam.near = 0.1;
  cam.far = 90;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
};

/** world point -> screen px inside the 1920x944 picture area; z<0 means behind camera */
export const project = (s: CamState, p: V3): {x: number; y: number; z: number} => {
  const cam = new PerspectiveCamera();
  applyCam(cam, s);
  const v = new Vector3(...p).project(cam);
  return {x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * VH, z: v.z};
};
