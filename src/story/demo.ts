import type {Shot} from '../types';
import {K, P, hold, orbLive, orbYMD, orbit, push, shot} from './dsl';

/** Demo storyboard: one shot per room/technique. Copy & rewrite this file to make a new film. */
export const DEMO: Shot[] = [
  shot('01-cafeteria-title', 4, {
    room: 'cafeteria', grade: 'cool', fade: 8, fx: {dust: 90, shafts: 1}, dof: {focus: 'tess', aperture: 0.45},
    cam: push(K([0.5, 1.75, 3.3], [1.0, 0.95, -2.1], 34), K([0.95, 1.6, 2.5], [1.0, 0.95, -2.1], 30)),
    cast: [
      P('you', [-0.5, 0, -2.1], 'bored', {sit: true, pose: 'clasp', talk: true}),
      P('tess', [2.5, 0, -2.1], 'smirk', {sit: true, pose: 'clasp', orb: orbLive(7, 1, 0.9), rim: 0.8, headYaw: -0.25}),
    ],
    title: {words: 'WHAT IF YOU COULD SEE', hi: [3, 4], at: 10, size: 92, y: -0.22},
  }),
  shot('02-closeup-orb', 4, {
    room: 'cafeteria', grade: 'cool', fx: {dust: 70}, dof: {focus: 'tess', aperture: 1.1},
    cam: push(K([2.15, 1.05, 0.2], [2.5, 1.0, -2.1], 30, 0.01), K([2.35, 1.05, -0.35], [2.5, 1.0, -2.1], 25, -0.01)),
    cast: [
      P('tess', [2.5, 0, -2.1], 'smirk', {sit: true, pose: 'clasp', orb: orbYMD(3, 2, 11, '15:26:50', 0.9), rim: 1, headYaw: -0.3}),
      P('you', [-0.5, 0, -2.1], 'bored', {sit: true}),
    ],
  }),
  shot('03-hallway-walk', 4.5, {
    room: 'hallway', grade: 'cool', fx: {dust: 60}, dof: {focus: 'you', aperture: 0.7},
    cam: push(K([0.5, 0.55, 3.2], [0, 1.2, -6], 42), K([0.2, 0.9, 1.4], [0, 1.2, -6], 38), 0.5),
    cast: [
      P('you', [0, 0, -9], 'flat', {walk: [0, 0, -1.2], pose: 'rest'}),
      P('camille', [-1.2, 0, -12], 'smile', {orb: orbLive(1140, -1, 0.9), walk: [-1.0, 0, -8]}),
      P('kai', [1.0, 0, -13], 'neutral', {walk: [0.9, 0, -9], lo: true}),
    ],
  }),
  shot('04-hallway-cu', 3.5, {
    room: 'hallway', grade: 'cool', fx: {dust: 50}, dof: {focus: 'camille', aperture: 1.3},
    cam: push(K([0.6, 1.5, 1.4], [0, 1.45, -3], 28, 0.02), K([0.3, 1.5, 0.9], [0, 1.45, -3], 24, 0.0)),
    cast: [P('camille', [0, 0, -3], 'surprise', {pose: ['wave', 'rest'], orb: {label: 'ORB 2 DAYS · 18 HOURS', size: 0.8}, rim: 0.7, ry: 0.15}), P('nora', [-1.1, 0, -9], 'smile', {lo: true})],
  }),
  shot('05-bus-night', 4.5, {
    room: 'bus', mood: 'night', grade: 'night', fx: {dust: 40}, dof: {focus: 'you', aperture: 0.9},
    cam: push(K([-0.05, 1.28, 2.9], [0.85, 1.0, -0.4], 36, 0.015), K([0.25, 1.2, 2.2], [0.85, 1.0, -0.4], 32, 0), 0.7),
    cast: [
      P('you', [0.62, 0, -0.45], 'bored', {sit: true, headYaw: 0.15}),
      P('tess', [1.05, 0, -0.45], 'sleep', {sit: true, headYaw: -0.3, orb: orbYMD(0, 2, 11, '18:34:17', 0.7), rim: 0.7}),
      P('lia', [-0.9, 0, -1.5], 'neutral', {sit: true, lo: true}),
    ],
  }),
  shot('06-dusk-bus-stop', 4.5, {
    room: 'street', mood: 'dusk', grade: 'dusk', fx: {rain: 420, dust: 30}, dof: {focus: 'you', aperture: 0.6},
    cam: orbit([-1.2, 1.2, -5], 5.2, 4.4, 1.3, 1.5, -0.55, -0.05, 36, 30),
    cast: [P('you', [-1.4, 0, -4], 'flat', {ry: Math.PI, walk: [-1.1, 0, -7.5], pose: 'rest'})],
  }),
  shot('07-snow-moon', 4, {
    room: 'snow', mood: 'void', grade: 'night', fx: {snow: 320, dust: 0}, dof: {focus: 'tess', aperture: 0.6},
    cam: push(K([0.2, 0.7, 5.2], [0, 1.4, -2], 40), K([0.0, 1.05, 3.1], [0, 1.4, -2], 30)),
    cast: [P('tess', [0, 0, -2], 'sad', {pose: 'rest', rim: 0.5, headPitch: 0.05})],
  }),
  shot('08-stage-spot', 4, {
    room: 'stage', mood: 'void', grade: 'warm', fx: {dust: 80}, dof: {focus: 'tess', aperture: 1.0},
    cam: push(K([0, 0.6, 4.2], [0, 1.2, -3], 36), K([0.4, 1.8, 3.0], [0, 1.15, -3], 32)),
    cast: [P('tess', [0, 0.24, -3], 'sing', {pose: 'hold', orb: orbLive(0, 1, 1), rim: 0.8, talk: true})],
  }),
  // source ~6:48 (S-117 in docs/reference/cuts.json): high camera over a 200-head raked audience, stage + curtain on the right
  shot('08b-auditorium-crowd', 4.5, {
    room: 'auditorium', mood: 'warm', grade: 'cool', fx: {dust: 50}, dof: {focus: 11, aperture: 0.3},
    cam: push(K([4.6, 5.4, -2.2], [-3.0, 0.9, 6.5], 44), K([4.0, 5.0, -1.4], [-3.0, 0.9, 6.5], 42), 0.4),
    cast: [P('you', [3.2, 0.24, -3.4], 'neutral', {ry: 0.2, pose: 'rest', headPitch: 0.1})],
  }),
  shot('09-library-dolly', 4.5, {
    room: 'library', grade: 'warm', fx: {dust: 100, shafts: 1}, dof: {focus: 'you', aperture: 0.8},
    cam: push(K([0.5, 1.8, -0.6], [0, 0.95, -6], 38), K([0.3, 1.65, -2.6], [0, 0.95, -6], 34), 0.4),
    cast: [
      P('you', [-0.95, 0, -5.6], 'focus', {sit: true, ry: Math.PI / 2, pose: 'write'}),
      P('nora', [0.95, 0, -5.6], 'smile', {sit: true, ry: -Math.PI / 2, pose: 'write', talk: true}),
    ],
  }),
  shot('10-notebook-insert', 3.5, {
    room: 'library', grade: 'warm', fx: {dust: 40}, dof: {focus: 3, aperture: 2},
    cam: hold(K([0.5, 1.4, -1.5], [0, 1.0, -6], 36)), cast: [P('you', [-0.95, 0, -5.6], 'focus', {sit: true, ry: Math.PI / 2})],
    insert: 'notebook', src: 'Source: Princeton University, 2006',
  }),
  shot('11-finale-gold', 5, {
    room: 'cafeteria', grade: 'gold', fx: {dust: 80, sparks: 70, shafts: 1}, dof: {focus: "you", aperture: 0.5}, fade: 10,
    cam: orbit([0.6, 1.1, -2.1], 4.6, 4.0, 1.6, 1.4, 0.45, -0.1, 34, 30),
    cast: [
      P('you', [-0.5, 0, -2.1], 'smile', {sit: true, pose: 'clasp', orb: orbYMD(0, 0, 0, undefined, 1), rim: 1, headYaw: 0.3}),
      P('tess', [1.6, 0, -2.1], 'shy', {sit: true, pose: 'clasp', orb: orbYMD(0, 0, 0, undefined, 1), rim: 1, headYaw: -0.3}),
    ],
    caption: 'You were never alone in this room.',
  }),
];
