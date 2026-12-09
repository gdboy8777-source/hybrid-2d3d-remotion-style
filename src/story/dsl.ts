import type {CamKey, CamSpec, CastSpec, Expr, OrbSpec, Shot, V3} from '../types';

export const K = (p: V3, t: V3, fov = 35, roll = 0): CamKey => ({p, t, fov, roll});
/** camera helpers: every move is a real 3D camera move, not a 2D zoom */
export const push = (a: CamKey, b: CamKey, shake = 0.4): CamSpec => ({a, b, ease: 'inOut', shake});
export const hold = (a: CamKey, shake = 0.5): CamSpec => ({a, shake});
export const orbit = (c: V3, r0: number, r1: number, h0: number, h1: number, a0: number, a1: number, fov0 = 34, fov1 = 34, look?: V3): CamSpec =>
  ({a: K([0, 0, 0], c), orbit: {c, r0, r1, h0, h1, a0, a1, fov0, fov1, look}, shake: 0.3});

export const P = (who: string, pos: V3, expr: Expr = 'neutral', o: Partial<CastSpec> = {}): CastSpec => ({who, pos, expr, ...o});
export const orbLive = (from: number, dir: 1 | -1 = 1, size = 1): OrbSpec => ({live: {from, dir}, size});
export const orbYMD = (y: number, m: number, d: number, hms?: string, size = 0.8): OrbSpec => ({ymd: [y, m, d], hms, size});
export const shot = (id: string, dur: number, s: Omit<Shot, 'id' | 'dur'>): Shot => ({id, dur, ...s});
