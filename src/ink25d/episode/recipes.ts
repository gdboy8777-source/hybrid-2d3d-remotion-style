import React from 'react';
import type {ShotSpec} from '../style/Stage';
import {CafeTable} from '../style/envs';
import type {ActorSpec} from '../style/Actor';
import type {CamKey} from '../style/camera';
import {LOOKS} from '../style/characterCanvas';
import type {Face, Arms} from '../style/characterCanvas';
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
const ALL_LOOKS = Object.keys(LOOKS);
/** v6 CHARACTER-CONSISTENCY FIX: v5 drew extras from ALL looks -> the hero (curl + mustard hoodie) and Tess (bun + pencil) sat in the crowd as
 *  "strangers", so the audience could not tell who the protagonist is. Principals are reserved: never an extra, in any shot. */
const PRINCIPALS = new Set(['curlKid', 'bunGirl', 'itGiulia']);
let EXCLUDE = new Set<string>();
const extras = () => { const e = ALL_LOOKS.filter((k) => !PRINCIPALS.has(k) && !EXCLUDE.has(k)); return e.length ? e : ALL_LOOKS; };

/** v7 CONTINUITY FIX: stools sit at z = 1.5 - 1.4 k (envs: Cafeteria). v6 scattered extras at random z with +-0.25 m jitter, so people hovered in the aisles
 *  and 60 % of the stools stayed empty black cylinders. `snap` puts each extra ON a stool (distinct seats, no two people in one seat). */
const SEAT_Z = (k: number) => 1.5 - 1.4 * k;
function crowd(seed: number, n: number, xs: number[], zr: [number, number], opts: Partial<ActorSpec> & {snap?: boolean} = {}): ActorSpec[] {
  const r = rng(seed);
  const {snap, ...ropts} = opts; opts = ropts;
  const taken = new Set<string>();
  return Array.from({length: n}, (_, i) => {
    let x = xs[Math.floor(r() * xs.length)], z = zr[0] + r() * (zr[1] - zr[0]);
    if (snap) {
      for (let tries = 0; tries < 12; tries++) {
        z = SEAT_Z(Math.round((1.5 - (zr[0] + r() * (zr[1] - zr[0]))) / 1.4)); x = xs[Math.floor(r() * xs.length)];
        if (!taken.has(x + '|' + z)) break;
      }
      taken.add(x + '|' + z);
    }
    return {
    look: extras()[Math.floor(r() * extras().length)],
    at: (snap ? [x, z] : [x + (r() - 0.5) * 0.5, z]) as [number, number],
    res: 0.32,
    seed: seed + i,
    ...opts,
  };}).map((p, i) => {
    // v6: extras are not statues. They chat with a neighbour (turn toward the aisle centre), glance around, smile, blink out of sync.
    const r2 = rng(seed * 31 + i * 17);
    const toward = p.at[0] < 0 ? 1 : -1;
    const faces = ['neutral', 'smile', 'deadpan', 'bored', 'smirk', 'smile'] as const;
    const f0 = faces[Math.floor(r2() * faces.length)];
    const f1 = faces[Math.floor(r2() * faces.length)];
    const t1 = 1.2 + r2() * 4;
    return {
      ...p,
      face: opts.face ?? K<Face>([[0, f0], [t1, f1], [t1 + 2 + r2() * 4, f0]]),
      lookX: opts.lookX ?? K([[0, toward * (0.2 + r2() * 0.4)], [0.8 + r2() * 3, -toward * 0.3 + (r2() - 0.5) * 0.4], [4 + r2() * 4, toward * 0.5]]),
      tilt: opts.tilt ?? K([[0, (r2() - 0.5) * 0.08], [t1, (r2() - 0.5) * 0.12]]),
      blinks: [0.3 + r2() * 2, 2.8 + r2() * 3, 6 + r2() * 3],
      arms: opts.arms ?? (r2() < 0.25 ? K<Arms>([[0, 'rest'], [1 + r2() * 4, 'hold'], [4 + r2() * 4, 'rest']]) : undefined),
    } as ActorSpec;
  });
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
  EXCLUDE = new Set(b.cast ?? []);
  const dur = Math.max(0.5, b.end - b.start);
  const side = (b.side ?? (i % 2 ? 1 : -1)) as 1 | -1;
  const seed = b.seed ?? 100 + i * 7;
  // v7 [measured, scripts/camera-motion.py, 40 long takes of the reference]: median zoom 2.8 %/s (p25-p75 0.4-6.5), 75 % push in, 5 % pull out, ~25 % locked off.
  // v1-v6 pushed EVERY shot 0.5 m/4 s = 4.8 %/s at 2.6 m = a constant conveyor-belt camera. Now a per-shot rate drawn from the measured distribution.
  const u = rng(seed * 13 + 5)();
  const zoomRate = u < 0.25 ? 0 : u < 0.5 ? 0.012 : u < 0.8 ? 0.028 : 0.06; // fraction of subject distance per second
  const push = zoomRate * 3.2 * dur; // metres (3.2 m = typical subject distance)
  const subj = b.cast[0] ?? 'curlKid';
  const mate = b.cast[1] ?? 'bunGirl';
  const orbOf = (v: Beat['orb']) => (typeof v === 'number' ? v : undefined); // 'cont' is resolved in Episode (resolveOrbs)
  const side0 = side;
  // v4 acting: one performance track per principal; crowd extras keep the rig's own idle
  const A0 = act(subj, {text: b.text, emo: b.emo, face: b.face, speaking: b.speaker === 0, react: b.react, gaze: b.gaze ?? (b.framing === 'face2' ? 'partner' : undefined), gesture: b.gesture, engaged: b.cast.length > 1}, dur, seed, 0, side0);
  const A1 = act(mate, {text: undefined, emo: b.emo2, speaking: b.speaker === 1, react: b.react2, gesture: b.gesture2, engaged: b.cast.length > 1}, dur, seed + 1, 1, side0);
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
        // v7 [seen 1:32-1:44]: Tess's head rests ON the hero's shoulder (touching, rolled towards him, lower than his). v6 had two upright heads side by side;
        // the first v7 pass leaned `mate` -> when the beat's cast was reversed the HERO fell asleep on Tess (identity bug). The leaner is Tess, whoever is cast[0].
        ...(() => {
          const leanSubj = subj === 'itGiulia' || subj === 'bunGirl';
          const sPos = leanSubj ? [0.98, 0.6] : [0.55, 0.62], mPos = leanSubj ? [0.55, 0.62] : [0.98, 0.6];
          return [
            subjActor(sPos as [number, number], {y: leanSubj ? -0.34 : -0.2, scale: 0.92, tilt: leanSubj ? -0.34 : 0.05}),
            ...(b.framing !== 'close' || b.cast.length > 1 ? [mateActor(mPos as [number, number], {y: leanSubj ? -0.2 : -0.34, scale: 0.92, tilt: leanSubj ? 0.05 : -0.34})] : []),
          ];
        })(),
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

  /* ------------------------------------------------------------------ street at dusk (v7; source 9:48, 9:52, 13:28-13:44) */
  if (b.env === 'street') {
    if (b.framing === 'wide') {
      // establishing: low camera, two tiny figures, the school bus looming in perspective (source 9:48)
      const a: CamKey = {pos: [-0.8 * side, 1.15, 5.2], look: [1.0 * side, 1.5, -6], fov: 40};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.5, dof: 14, focus: [{t: 0, p: [-0.2, 1.2, -0.5]}]},
        actors: [
          subjActor([-0.9, -0.2], {y: undefined, legs: true, walk: {to: [-0.5, 0.2], t0: 0, t1: dur}}),
          ...(b.cast.length > 1 ? [mateActor([0.2, -0.5], {y: undefined, legs: true})] : []),
        ],
      };
    }
    const a: CamKey = b.framing === 'ots'
      ? {pos: [0.3 * side, 1.4, 2.8], look: [0.2 * side, 1.4, -1], fov: 28}
      : {pos: [0.15 * side, 1.38, 2.5], look: [0.05 * side, 1.38, -1], fov: 28, roll: 0.015 * side};
    return {
      ...base, ...whip,
      cam: {a, b: pushed(a, push), handheld: 0.5, dof: 40, focus: [{t: 0, p: [-0.45 * side, 1.4, -0.5]}]},
      actors: [
        subjActor([-0.45 * side, -0.5], {y: undefined}),
        ...(b.cast.length > 1 ? [mateActor([b.framing === 'ots' ? -0.1 * side : 0.7 * side, b.framing === 'ots' ? 1.3 : -0.9], {y: undefined, ...(b.framing === 'ots' ? {scale: 1.1} : {})})] : []),
      ],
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
        ...(b.framing === 'ots' ? [mateActor([-0.5 * side, 0.7], {y: undefined, lookX: 0.9 * side})] : []), // v6: was x=-0.8 = off-screen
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
          // v6 BLOCKING FIX: v5 put this head at x=-0.95 -> OUTSIDE the 28deg frustum (half-width 0.73 m at 1.65 m) = the partner was never on screen.
          // Now the head sits on the frame edge, cropped by it, like the source's OTS (0:00, 4:10).
          mateActor([-0.14 * side, 1.5], {y: -0.3, lookX: 0.9 * side, scale: 1.1}), // out-of-focus foreground head
          subjActor([0.55 * side, -0.9], {y: -0.2}),
          ...crowd(seed, 10, [-4.4, -1.45, 1.45, 4.4].flatMap((c) => [c - 0.95, c + 0.95]), [-4, -9], {y: -0.42, snap: true}),
        ],
        extras: React.createElement(CafeTable, {p: [0.2 * side, 0, -0.2], size: [2.6, 0.9]}),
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
          ...crowd(seed, 12, [-5.35, -3.45, 3.45, 5.35, -2.4, 2.4], [-3, -10.5], {y: -0.4, snap: true}),
        ],
        extras: React.createElement(CafeTable, {p: [0.1 * side, 0, -0.1], size: [2.6, 0.9]}),
      };
    }
    case 'face2': {
      // v6 [seen 1:00, 1:35, 4:05, 5:30]: two big heads, touching/overlapping, eyelines on each other; the table is IN FRONT so the hands rest on it
      // v7 [seen vs v6 still f990]: v6 stood them 0.9 m apart at 2.9 m = two small separate people, heads 25 % of frame height (source ~45 %, overlapping).
      const a: CamKey = {pos: [0.1 * side, 1.3, 2.15], look: [0.02 * side, 1.3, -1], fov: 30, roll: 0.012 * side};
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push * 0.8), handheld: 0.45, dof: 38, focus: [{t: 0, p: [-0.3 * side, 1.3, -0.8]}, {t: Math.max(1, dur * 0.55), p: [0.34 * side, 1.3, -0.9]}]},
        actors: [
          subjActor([-0.3 * side, -0.8], {y: -0.3, tilt: 0.07 * side, scale: 1.04}),
          mateActor([0.36 * side, -0.95], {y: -0.3, tilt: -0.1 * side}),
          ...crowd(seed, 8, [-4.4, -1.45, 1.45, 4.4].flatMap((c) => [c - 0.95, c + 0.95]), [-4, -9], {y: -0.42, snap: true}),
        ],
        extras: React.createElement(CafeTable, {p: [0, 0, -0.1], size: [2.4, 0.9]}),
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
          ...crowd(seed, 40, [-5.35, -3.45, -2.4, -0.5, 0.5, 2.4, 3.45, 5.35], [-2, -11], {legs: false, y: -0.4, res: 0.36, snap: true}),
        ],
        overlay: undefined,
      };
    }
    case 'orbs': {
      // v6: higher camera + people on the REAL seat columns (v5 spread them over aisles in one flat row = a 'string of fairy lights')
      const a: CamKey = {pos: [0.4 * side, 2.5, 6.8], look: [0, 1.0, -5], fov: 36};
      const SEATS = [-5.35, -3.45, -2.4, -0.5, 0.5, 2.4, 3.45, 5.35];
      const people = crowd(seed, 44, SEATS, [-1.0, -11], {y: -0.4, res: 0.4, snap: true}).map((p, k) => ({...p, orb: {timer: (k * 37 + seed) % 600, size: 0.9, label: k < 2}}));
      return {
        ...base, ...whip,
        cam: {a, b: pushed(a, push), handheld: 0.4, dof: 12, focus: [{t: 0, p: [0, 1.3, -4]}]},
        actors: [subjActor([0.8 * side, -0.4]), ...people],
      };
    }
    case 'close':
    default: {
      // v6: when the beat needs HANDS (write/phone/chin/hold) the head-and-shoulders crop cuts them off -> lower + pull back, table in front
      const hands = ['write', 'phone', 'chin', 'lip', 'hold'].includes(b.gesture ?? '');
      const a: CamKey = hands
        ? {pos: [0.15 * side, 1.3, 3.0], look: [0.05 * side, 1.15, -1], fov: 30, roll: 0.02 * side}
        : {pos: [0.15 * side, 1.52, 2.6], look: [0.05 * side, 1.5, -1], fov: 27, roll: 0.02 * side};
      return {
        ...base, ...whip,
        cam: {a, b: {...pushed(a, push), roll: 0.006 * side}, handheld: 0.5, dof: 44, focus: [{t: 0, p: [-0.55 * side, 1.5, -0.5]}]},
        actors: [
          subjActor([-0.55 * side, -0.5], {y: hands ? -0.3 : undefined}),
          ...(b.cast.length > 1 ? [mateActor([1.05 * side, -1.25], {y: undefined, scale: 1.04})] : []), // v6: was z=-2.1 (a tiny, unreadable partner); now a soft second face that balances the frame
          ...crowd(seed, 10, [-4.4, -1.45, 1.45, 4.4].flatMap((c) => [c - 0.95, c + 0.95]), [-4, -9], {y: -0.42, snap: true}),
        ],
        extras: hands ? React.createElement(CafeTable, {p: [-0.5 * side, 0, 0.3], size: [2.2, 0.9]}) : undefined,
      };
    }
  }
}

export {flipKey};
