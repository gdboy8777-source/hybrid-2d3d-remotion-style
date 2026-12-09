import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {Stage, ShotSpec} from './style/Stage';
import {ActorSpec} from './style/Actor';
import {AgeStamp, Caption, NotebookInsert, SourceTag, Title} from './style/Overlays';
import {K, rng} from './style/util';
import {LOOKS} from './style/characterCanvas';

export const FPS = 30;

const ROW = ['curlKid', 'bunGirl', 'longGirl', 'spikyBoy', 'hijabGirl', 'glassesKid'];
const EXTRAS = Object.keys(LOOKS);

/** Scatter background extras (low-res sprites, redrawn every 3rd frame). */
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

/* 1 ─ cafeteria cold-open, v2: SEATED cast on the stools (tables + torsos like the reference, not a standing line-up),
       asymmetric framing, low camera at eye-level, very slow push-in, shallow DOF. Measured against ref frames @0:02/0:12. */
const s1: ShotSpec = {
  env: 'cafeteria', dur: 4.5, whipOut: 8,
  cam: {a: {pos: [0.35, 1.12, 3.2], look: [-0.1, 1.15, -3], fov: 31}, b: {pos: [0.2, 1.12, 2.5], look: [-0.1, 1.15, -3], fov: 31}, handheld: 0.35, dof: 26, focus: [{t: 0, p: [0.5, 1.1, -0.4]}, {t: 3.2, p: [0.5, 1.1, -0.4]}, {t: 4.2, p: [-0.5, 1.1, -3.6]}]},
  actors: [
    {look: 'bunGirl', at: [0.5, -0.4], y: -0.4, face: K([[0, 'neutral'], [1.6, 'smile']]), lookX: -0.45, orb: {timer: 239}},
    {look: 'curlKid', at: [-0.55, -1.8], y: -0.4, face: K([[0, 'neutral'], [2.4, 'smirk']]), lookX: 0.4},
    {look: 'spikyBoy', at: [-2.4, -1.8], y: -0.4, face: 'neutral', lookX: 0.5, orb: {timer: 9}},
    {look: 'hijabGirl', at: [2.4, -2.8], y: -0.4, face: 'smile', lookX: -0.4},
    {look: 'longGirl', at: [-0.5, -3.6], y: -0.4, face: 'bored', lookX: 0.2},
    {look: 'glassesKid', at: [0.5, -5.0], y: -0.4, face: 'neutral', lookX: -0.2},
    ...crowd(4, 12, [-5.35, -3.45, 3.45, 5.35, -2.4, 2.4], [-5.5, -10.5], {y: -0.4}),
  ],
  overlay: <SourceTag text="University of Kansas, 2016" />,
};

/* 2 ─ close-up, rack-focus from foreground to background character */
const s2: ShotSpec = {
  env: 'cafeteria', dur: 4.2, whipIn: 8,
  cam: {
    a: {pos: [0.15, 1.55, 2.6], look: [0.05, 1.5, -1], fov: 27, roll: 0.025}, b: {pos: [0.05, 1.52, 2.2], look: [0.02, 1.5, -1], fov: 27, roll: 0.008},
    handheld: 0.5, dof: 44,
    focus: [{t: 0, p: [-0.55, 1.5, -0.5]}, {t: 1.3, p: [-0.55, 1.5, -0.5]}, {t: 2.2, p: [0.6, 1.5, -2.1]}],
  },
  actors: [
    {look: 'curlKid', at: [-0.55, -0.5], face: K([[0, 'smirk'], [2.4, 'neutral']]), lookX: 0.5, arms: 'hold'},
    {look: 'bunGirl', at: [0.7, -2.1], face: K([[0, 'bored'], [2.4, 'smile']]), lookX: -0.4, orb: {timer: 0}, arms: 'cross'},
    ...crowd(9, 10, [-4, -2.9, 2.9, 4], [-4, -9], {y: -0.42}),
  ],
};

/* 3 ─ crane-up reveal, every head carries its own light, kinetic title */
const aisles = [-5.9, -2.9, 0, 2.9, 5.9];
const s3: ShotSpec = {
  env: 'cafeteria', dur: 4.5,
  cam: {a: {pos: [0, 1.9, 6.5], look: [0, 1.4, -5], fov: 36}, b: {pos: [0, 7.2, 3.5], look: [0, 0.6, -6.5], fov: 42}, ease: 'inOut', dof: 10, focus: [{t: 0, p: [0, 1.3, -4]}, {t: 4.5, p: [0, 0, -7]}]},
  actors: crowd(21, 24, aisles, [-1.5, -10], {legs: true}).map((a, i) => ({...a, res: 0.4, orb: {timer: (i * 37) % 600, size: 0.9}, lookX: 0})),
  overlay: <Title words={['What', 'if', 'you', 'could', 'see', 'who', 'finds', 'you', 'attractive']} hi={[5, 6, 8]} start={14} top="52%" size={62} />,
};

/* 4 ─ hallway dolly, pair walks toward camera, handheld */
const s4: ShotSpec = {
  env: 'hallway', dur: 4.5, whipIn: 8, whipOut: 8,
  cam: {a: {pos: [0.1, 1.15, 4.2], look: [0, 1.35, -8], fov: 34}, b: {pos: [-0.05, 1.3, 2.6], look: [0, 1.4, -8], fov: 30}, handheld: 1, dof: 14, focus: [{t: 0, p: [0, 1.4, -4]}, {t: 4.5, p: [0, 1.4, -0.4]}]},
  actors: [
    {look: 'bunGirl', at: [-0.35, -9], walk: {to: [-0.35, 0.2], t0: 0, t1: 4.5}, legs: true, face: 'smile', orb: {timer: 1}},
    {look: 'blueBoy', at: [0.45, -9.8], walk: {to: [0.45, -0.7], t0: 0, t1: 4.5}, legs: true, face: 'neutral'},
    {look: 'longGirl', at: [-1.2, -8], scale: 1, legs: true, face: 'bored', lookX: 0.6, arms: 'hip'},
  ],
};

/* 5 ─ bus at night, orbit around two sleepy passengers, snow streaking past the glass */
const s5: ShotSpec = {
  env: 'bus', dur: 4.5, whipIn: 8,
  cam: {a: {pos: [0, 1.3, 0], look: [0.85, 1.4, 0.65], fov: 52}, orbit: {center: [0.85, 1.15, 0.65], radius: 1.5, from: -96, to: -64, height: [1.3, 1.45]}, handheld: 0.5, dof: 22, focus: [{t: 0, p: [0.85, 1.45, 0.65]}]},
  actors: [
    {look: 'curlKid', at: [0.55, 0.62], y: -0.2, scale: 0.92, face: K([[0, 'bored'], [2.6, 'smirk']]), lookX: 0.6, tilt: 0.04},
    {look: 'bunGirl', at: [1.05, 0.62], y: -0.2, scale: 0.92, face: 'sleep', lookX: -0.5, tilt: -0.14, orb: {timer: 0}},
  ],
  overlay: <AgeStamp y={3} m={2} d={11} top="14%" size={46} start={10} />,
};

/* 6 ─ lone figure in a spotlight, volumetric shaft + dust, Bangla caption */
const s6: ShotSpec = {
  env: 'stage', dur: 4.5, whipIn: 6, fadeOut: 10,
  cam: {a: {pos: [0, 1.0, 6.2], look: [0, 1.3, -2], fov: 30}, b: {pos: [0, 1.7, 4.2], look: [0, 1.4, -2], fov: 30}, handheld: 0.3, dof: 12, focus: [{t: 0, p: [0, 1.4, -2]}]},
  actors: [{look: 'curlKid', at: [0, -2], legs: true, scale: 1.25, face: K([[0, 'sad'], [2.8, 'neutral']]), arms: K([[0, 'rest'], [2.2, 'hold']]), light: {shadeAmt: 0.5}}],
  overlay: <Caption text="আপনি একা দাঁড়িয়ে আছেন — শুধু একটা আলো।" start={12} />,
};

const shots: Array<{kind: 'stage'; shot: ShotSpec} | {kind: 'note'; dur: number}> = [
  {kind: 'stage', shot: s1}, {kind: 'stage', shot: s2}, {kind: 'stage', shot: s3},
  {kind: 'stage', shot: s4}, {kind: 'stage', shot: s5}, {kind: 'stage', shot: s6},
  {kind: 'note', dur: 3.2},
];
const durOf = (s: (typeof shots)[number]) => (s.kind === 'stage' ? s.shot.dur : s.dur);
export const SHOT_STARTS = shots.reduce<number[]>((acc, s, i) => [...acc, i === 0 ? 0 : acc[i - 1] + Math.round(durOf(shots[i - 1]) * FPS)], []);
export const TOTAL_FRAMES = Math.round(shots.reduce((a, s) => a + durOf(s), 0) * FPS);

export const Showcase: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    {shots.map((s, i) => (
      <Sequence key={i} from={SHOT_STARTS[i]} durationInFrames={Math.round(durOf(s) * FPS)}>
        {s.kind === 'stage' ? <Stage shot={s.shot} /> : <NotebookInsert lines={['Day 01 — nothing', 'Day 07 — a glance', 'Day 15 — a smile']} dur={3.2} />}
      </Sequence>
    ))}
  </AbsoluteFill>
);
