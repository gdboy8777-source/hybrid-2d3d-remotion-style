import type {ShotSpec} from '../style/Stage';
import type {ActorSpec} from '../style/Actor';
import type {CamKey} from '../style/camera';
import {LOOKS} from '../style/characterCanvas';
import {rng, V3, Timeline, K} from '../style/util';
import {act} from '../perform/acting';
import type {Beat} from './types';

/**
 * Framing recipes: (beat, duration, index) -> ShotSpec.
 * They encode the SHOT GRAMMAR measured on the reference (docs/ANALYSIS.md §2, AUDIT_V3 §3):
 *   - eye level (1.1-1.5 m), seated cast, head-and-shoulders dominates, wide = punctuation
 *   - slow push-in of ≈0.5 m per 4 s + handheld breathing 0.3-0.5, hard cuts
 *   - asymmetric: the subject sits off-centre, the partner/foreground is out of focus
 *   - shallow DOF, focus on the subject (rack focus only when the beat names two people)
 */
const EXTRAS = Object.keys(LOOKS);

function crowd(seed: number, n: number, xs: number[], zr: [number, number], opts: Partial<ActorSpec> = {}): ActorSpec[] {
  const r = rng(seed);
  return Array.from({length: n}, (_, i) => ({
    look: EXTRAS[Math.floor(r() * EXTRAS.length)],
    at: [xs[Math.floor(r() * xs.length)] + (r() - 0.5) * 0.5, zr[0] + r() * (zr[1] - zr[0])] as [number, number],
    res: 0.32,
    seed: seed + i,
    face: 'neutral' as const,
    lookX: (r() - 0.5) * 0.6,
    ...opts,
  }));
}

/** move camera key `d` metres along its viewing direction (a push-in) */
function pushed(k: CamKey, d: number): CamKey {
  const v: V3 = [k.look[0] - k.pos[0], k.look[1] - k.pos[1], k.look[2] - k.pos[2]];
  const n = Math.hypot(...v) || 1;
  return {...k, pos: [k.pos[0] + (v[0] / n) * d, k.pos[1] + (v[1] / n) * d, k.pos[2] + (v[2] / n) * d]};
}

const mirrorX = (v: V3, s: number): V3 => [v[0] * s, v[1], v[2]];
const flipKey = (k: CamKey, s: number): CamKey => ({...k, pos: mirrorX(k.pos, s), look: mirrorX(k.look, s)});

export function compileBeat(b: Beat, i: number): ShotSpec {
  const dur = Math.max(0.5, b.end - b.start);
  const side = (b.side ?? (i % 2 ? 1 : -1)) as 1 | -1;
  const push = 0.5 * (dur / 4); // metres
  const seed = b.seed ?? 100 + i * 7;
  const subj = b.cast[0] ?? 'curlKid';
  const mate = b.cast[1] ?? 'bunGirl';
  const orbOf = (v: Beat['orb']) => (typeof v === 'number' ? v : undefined); // 'cont' is resolved in Episode (resolveOrbs)
  const side0 = side;
  // v4 acting: one performance track per principal; crowd extras keep the rig's own idle
  const A0 = act(subj, {text: b.text, emo: b.emo, face: b.face, speaking: b.speaker === 0, react: b.react, gaze: b.gaze, gesture: b.gesture}, dur, seed, 0, side0);
  const A1 = act(mate, {text: undefined, emo: b.emo2, speaking: b.speaker === 1, react: b.react2}, dur, seed + 1, 1, side0);
  // a recipe may add a static seat lean (`tilt: number`); fold it into the acting tilt track instead of killing the reaction
  const withTilt = (A: typeof A0, extra: Partial<ActorSpec>): Partial<ActorSpec> => {
    if (typeof extra.tilt !== 'number' || !(A.tilt instanceof Timeline)) return {};
    const off = extra.tilt;
    return {tilt: K(A.tilt.keys.map(([t, v]) => [t, v + off] as [number, number]))};
  };
  const seated = b.env === 'cafeteria';
  const y = seated ? -0.4 : undefined;
  const base: Pick<ShotSpec, 'env' | 'dur'> = {env: b.env, dur};
  const whip = b.transition === 'whip' ? {whipIn: 6, whipOut: 6} : {};

  const subjActor = (at: [number, number], extra: Partial<ActorSpec> = {}): ActorSpec => ({
    look: subj, at, y, ...A0, orb: orbOf(b.orb) != null ? {timer: orbOf(b.orb)} : undefined, seed, ...extra, ...withTilt(A0, extra),
  });
  const mateActor = (at: [number, number], extra: Partial<ActorSpec> = {}): ActorSpec => ({
    look: mate, at, y, ...A1, orb: orbOf(b.orb2) != null ? {timer: orbOf(b.orb2)} : undefined, seed: seed + 1, ...extra, ...withTilt(A1, extra),
  });

  /* ------------------------------------------------------------------ bus: two seats, window mullions */
  if (b.env === 'bus') {
    // v4: the v3 'close' camera sat 1 m from two seated heads (two giant overlapping faces) -> pull back, keep the lens tight
    const a: CamKey = b.framing === 'close' && b.cast.length > 1
      ? {pos: [-0.6, 1.25, -0.9], look: [0.8, 1.2, 0.62], fov: 50}
      : {pos: [0, 1.3, 0], look: [0.85, 1.4, 0.65], fov: b.framing === 'close' ? 40 : 52};
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push * 0.5), handheld: 0.5, dof: b.framing === 'close' ? 30 : 22, focus: [{t: 0, p: [0.85, 1.45, 0.65]}]},
      actors: [
        subjActor([0.55, 0.62], {y: -0.2, scale: 0.92, tilt: 0.04}),
        ...(b.framing !== 'close' || b.cast.length > 1 ? [mateActor([1.05, 0.62], {y: -0.2, scale: 0.92, tilt: -0.1})] : []),
      ],
      overlay: undefined,
    };
  }

  /* ------------------------------------------------------------------ stage: lone figure in a white circle */
  if (b.env === 'stage') {
    const a: CamKey = b.framing === 'wide'
      ? {pos: [0, 1.0, 6.0], look: [0, 1.3, -2], fov: 30}
      : {pos: [0, 1.15, 3.7], look: [0, 1.4, -2], fov: 30}; // v5: source stage hero fills ~35% of frame height, v4 ~12%
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push * 0.6), handheld: 0.3, dof: 12, focus: [{t: 0, p: [0, 1.4, -2]}]},
      actors: [subjActor([0, -2], {y: undefined, legs: true, scale: 1.25, light: {shadeAmt: 0.5}, arms: 'hold'})],
    };
  }

  /* ------------------------------------------------------------------ hallway: depth corridor, walkers */
  if (b.env === 'hallway') {
    if (b.framing === 'wide' || b.framing === 'two' || b.framing === 'orbs') {
      const a: CamKey = {pos: [0.1 * side, 1.15, 4.2], look: [0, 1.35, -8], fov: 34};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push * 1.4), handheld: 0.9, dof: 14, focus: [{t: 0, p: [0, 1.4, -4]}, {t: dur, p: [0, 1.4, -0.8]}]},
        actors: [
          subjActor([-0.35, -9], {y: undefined, walk: {to: [-0.35, 0.2], t0: 0, t1: dur}, legs: true}),
          mateActor([0.45, -9.8], {y: undefined, walk: {to: [0.45, -0.7], t0: 0, t1: dur}, legs: true}),
          ...crowd(seed, 3, [-1.4, 1.4], [-6, -11], {y: undefined, legs: true}),
        ],
      };
    }
    const a: CamKey = {pos: [0.25 * side, 1.4, 2.6], look: [0, 1.45, -3], fov: 27};
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push), handheld: 0.5, dof: 36, focus: [{t: 0, p: [0, 1.45, -0.4]}]},
      actors: [
        subjActor([0, -0.4], {y: undefined, lookX: 0.5 * side}),
        ...(b.framing === 'ots' ? [mateActor([-0.8 * side, 1.2], {y: undefined, lookX: 0.9 * side})] : []),
        ...crowd(seed, 4, [-1.3, 1.3], [-4, -9], {y: undefined, legs: true}),
      ],
    };
  }

  /* ------------------------------------------------------------------ cafeteria (default set) */
  switch (b.framing) {
    case 'ots': {
      const a: CamKey = {pos: [0.25 * side, 1.45, 3.0], look: [0.2 * side, 1.45, -1], fov: 28, roll: 0.01 * side};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.5, dof: 42, focus: [{t: 0, p: [0.5 * side, 1.45, -0.9]}]},
        actors: [
          mateActor([-0.95 * side, 1.35], {y: -0.3, lookX: 0.9 * side, scale: 1.05}), // out-of-focus foreground head
          subjActor([0.55 * side, -0.9], {y: -0.2}),
          ...crowd(seed, 10, [-4, -2.9, 2.9, 4], [-4, -9], {y: -0.42}),
        ],
      };
    }
    case 'two': {
      const a: CamKey = {pos: [0.15 * side, 1.25, 3.6], look: [0, 1.3, -2], fov: 30};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.4, dof: 28, focus: [{t: 0, p: [-0.5 * side, 1.3, -0.6]}, {t: Math.max(1, dur * 0.6), p: [0.7 * side, 1.3, -0.9]}]},
        actors: [
          subjActor([-0.5 * side, -0.6], {y: -0.35}),
          mateActor([0.7 * side, -0.9], {y: -0.35}),
          ...crowd(seed, 12, [-5.35, -3.45, 3.45, 5.35, -2.4, 2.4], [-3, -10.5], {y: -0.4}),
        ],
      };
    }
    case 'wide': {
      // elevated establishing wide at MODEST height (≈2.4 m) -- not a 7 m crane
      const a: CamKey = {pos: [1.2 * side, 2.4, 7.4], look: [0, 1.0, -4], fov: 38};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push * 1.2), handheld: 0.4, dof: 10, focus: [{t: 0, p: [0, 1.0, -4]}]},
        actors: [
          subjActor([-0.6, -1.5], {y: -0.4, lookX: 0.3}),
          mateActor([0.5, -1.9], {y: -0.4, lookX: -0.3}),
          ...crowd(seed, 22, [-5.9, -2.9, 0, 2.9, 5.9], [-2, -10], {legs: false, y: -0.4, res: 0.36}),
        ],
        overlay: undefined,
      };
    }
    case 'orbs': {
      const a: CamKey = {pos: [0, 1.7, 6.5], look: [0, 1.3, -5], fov: 34};
      const people = crowd(seed, 20, [-5.9, -2.9, 0, 2.9, 5.9], [-1.5, -10], {y: -0.4, res: 0.4}).map((p, k) => ({...p, orb: {timer: (k * 37 + seed) % 600, size: 0.9}, lookX: 0}));
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.4, dof: 12, focus: [{t: 0, p: [0, 1.3, -4]}]},
        actors: [subjActor([0.8 * side, -0.4]), ...people],
      };
    }
    case 'close':
    default: {
      const a: CamKey = {pos: [0.15 * side, 1.52, 2.6], look: [0.05 * side, 1.5, -1], fov: 27, roll: 0.02 * side};
      return {
        ...base, ...whip,
        cam: {a, b: {...pushed(a, push), roll: 0.006 * side}, handheld: 0.5, dof: 44, focus: [{t: 0, p: [-0.55 * side, 1.5, -0.5]}]},
        actors: [
          subjActor([-0.55 * side, -0.5], {y: undefined}),
          ...(b.cast.length > 1 ? [mateActor([0.7 * side, -2.1], {y: undefined})] : []),
          ...crowd(seed, 10, [-4, -2.9, 2.9, 4], [-4, -9], {y: -0.42}),
        ],
      };
    }
  }
}

export {flipKey};
