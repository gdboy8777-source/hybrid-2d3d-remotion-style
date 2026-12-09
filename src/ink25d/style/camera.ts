import {ease, EaseName, lerp, lerp3, n2, V3, clamp} from './util';

export interface CamKey {
  pos: V3;
  look: V3;
  fov?: number;
  roll?: number; // radians (dutch angle)
}
export interface CamSpec {
  a: CamKey;
  b?: CamKey;
  ease?: EaseName;
  /** circle the point `center` instead of linear pos interpolation (degrees) */
  orbit?: {center: V3; radius: number; from: number; to: number; height?: number | [number, number]};
  handheld?: number; // 0..1.5
  /** rack focus keys: world point or camera distance */
  focus?: Array<{t: number; p: V3 | number}>;
  /** aperture in px (at 1080p). 0 = everything sharp */
  dof?: number;
}
export interface CamState {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
  focusDist: number;
  aperture: number;
}

export function evalCam(c: CamSpec, t: number, dur: number): CamState {
  const e = ease[c.ease ?? 'inOut'](clamp(t / Math.max(0.001, dur)));
  const bKey = c.b ?? c.a;
  let pos = lerp3(c.a.pos, bKey.pos, e);
  const look = lerp3(c.a.look, bKey.look, e);
  const fov = lerp(c.a.fov ?? 35, bKey.fov ?? c.a.fov ?? 35, e);
  let roll = lerp(c.a.roll ?? 0, bKey.roll ?? c.a.roll ?? 0, e);

  if (c.orbit) {
    const o = c.orbit;
    const ang = (lerp(o.from, o.to, e) * Math.PI) / 180;
    const h = Array.isArray(o.height) ? lerp(o.height[0], o.height[1], e) : o.height ?? c.a.pos[1];
    pos = [o.center[0] + Math.sin(ang) * o.radius, h, o.center[2] + Math.cos(ang) * o.radius];
  }

  const hh = c.handheld ?? 0;
  if (hh > 0) {
    pos = [pos[0] + n2('hx', t * 0.8, 1) * 0.035 * hh, pos[1] + n2('hy', t * 0.9, 2) * 0.03 * hh, pos[2] + n2('hz', t * 0.7, 3) * 0.03 * hh];
    look[0] += n2('lx', t * 0.6, 4) * 0.05 * hh;
    look[1] += n2('ly', t * 0.7, 5) * 0.04 * hh;
    roll += n2('hr', t * 0.5, 6) * 0.006 * hh;
  }

  let focusDist = Math.hypot(look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]);
  if (c.focus && c.focus.length) {
    const dist = (p: V3 | number) => (typeof p === 'number' ? p : Math.hypot(p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]));
    const f = c.focus;
    if (t <= f[0].t) focusDist = dist(f[0].p);
    else if (t >= f[f.length - 1].t) focusDist = dist(f[f.length - 1].p);
    else {
      for (let i = 0; i < f.length - 1; i++) {
        if (t >= f[i].t && t <= f[i + 1].t) {
          const u = ease.soft((t - f[i].t) / (f[i + 1].t - f[i].t));
          focusDist = lerp(dist(f[i].p), dist(f[i + 1].p), u);
        }
      }
    }
  }
  return {pos, look, fov, roll, focusDist, aperture: c.dof ?? 0};
}
