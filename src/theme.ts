import type {GradeName} from './types';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
/** Source is letter-boxed: picture area is 1920x944 (2.034:1) with 68 px black bars top & bottom (measured with ffmpeg cropdetect). */
export const LB = 68;
export const VH = H - 2 * LB;

export const C = {
  ink: '#16122b',
  skin: '#dcd8ea',
  gold: '#ffc83a',
  goldHot: '#fff0b0',
  wall: '#6c6e8a',
  wallDark: '#3b3d58',
  locker: '#3a4d75',
  floor: '#5b5e7c',
  bus: '#e0a820',
  seat: '#4c7a5b',
  night: '#12132b',
};

export type Grade = {tint: [number, number, number]; lift: [number, number, number]; sat: number; expo: number; vig: number; bloom: number; grain: number};
/** colour-grade bible: muted blue-violet everywhere, single warm accent (gold) */
export const GRADES: Record<GradeName, Grade> = {
  neutral: {tint: [1, 1, 1], lift: [0.01, 0.01, 0.02], sat: 0.95, expo: 1.0, vig: 0.4, bloom: 0.15, grain: 0.03},
  cool: {tint: [0.97, 0.98, 1.06], lift: [0.03, 0.03, 0.055], sat: 0.72, expo: 1.0, vig: 0.5, bloom: 0.16, grain: 0.03},
  warm: {tint: [1.06, 1.0, 0.92], lift: [0.04, 0.03, 0.03], sat: 0.72, expo: 1.0, vig: 0.5, bloom: 0.2, grain: 0.03},
  dusk: {tint: [1.04, 0.97, 1.0], lift: [0.04, 0.025, 0.05], sat: 0.72, expo: 0.95, vig: 0.58, bloom: 0.2, grain: 0.03},
  night: {tint: [0.88, 0.92, 1.1], lift: [0.02, 0.025, 0.06], sat: 0.7, expo: 1.15, vig: 0.7, bloom: 0.3, grain: 0.035},
  gold: {tint: [1.12, 1.0, 0.82], lift: [0.05, 0.03, 0.02], sat: 0.9, expo: 1.05, vig: 0.6, bloom: 0.45, grain: 0.03},
};
