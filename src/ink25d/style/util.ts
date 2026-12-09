import {noise2D} from '@remotion/noise';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = {
  linear: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  inOut: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  soft: (t: number) => t * t * (3 - 2 * t),
};
export type EaseName = keyof typeof ease;

export const n2 = (seed: string | number, x: number, y: number) => noise2D(String(seed), x, y);

export type V3 = [number, number, number];
export const lerp3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * Step-keyed value. A plain value is constant; an array of [seconds, value] pairs
 * is a timeline (value of the latest key <= t).
 * Wrap in `K([...])` so arrays-as-values (e.g. [x,z]) are never confused with timelines.
 */
export class Timeline<T> {
  constructor(public keys: Array<[number, T]>) {}
}
export const K = <T,>(keys: Array<[number, T]>) => new Timeline<T>(keys);
export type Keyed<T> = T | Timeline<T>;

export function keyAt<T>(v: Keyed<T>, t: number): {value: T; prev: T; since: number} {
  if (!(v instanceof Timeline)) return {value: v as T, prev: v as T, since: 999};
  const k = v.keys;
  let idx = 0;
  for (let i = 0; i < k.length; i++) if (k[i][0] <= t) idx = i;
  return {value: k[idx][1], prev: k[Math.max(0, idx - 1)][1], since: t - k[idx][0]};
}

/** seeded rng (xorshift) */
export function rng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
