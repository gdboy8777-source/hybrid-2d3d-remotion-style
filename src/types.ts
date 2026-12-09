import type {EaseName} from './lib/math';

export type V3 = [number, number, number];
export type Expr =
  | 'neutral' | 'smirk' | 'sly' | 'smile' | 'laugh' | 'surprise' | 'bored'
  | 'flat' | 'sad' | 'sing' | 'sleep' | 'focus' | 'shy';
export type Mood = 'day' | 'dusk' | 'night' | 'warm' | 'void';
export type GradeName = 'cool' | 'warm' | 'dusk' | 'night' | 'gold' | 'neutral';
export type RoomName =
  | 'cafeteria' | 'hallway' | 'library' | 'bus' | 'street' | 'stage' | 'auditorium' | 'snow' | 'void';

export type CamKey = {p: V3; t: V3; fov: number; roll?: number};
export type CamSpec = {
  a: CamKey;
  b?: CamKey;
  ease?: EaseName;
  /** handheld amount, 0 = locked-off tripod, 1 = documentary handheld */
  shake?: number;
  /** orbit move around a centre (overrides a/b) */
  orbit?: {c: V3; r0: number; r1: number; h0: number; h1: number; a0: number; a1: number; fov0: number; fov1: number; look?: V3};
};
export type CamState = {p: V3; t: V3; fov: number; roll: number};

export type OrbSpec = {
  label?: string;                       // fixed text
  ymd?: [number, number, number];       // "3 YEARS · 2 MONTHS · 11 DAYS"
  hms?: string;                         // sub line under ymd
  live?: {from: number; dir: 1 | -1};   // running stopwatch in seconds
  size?: number;
};
export type CastSpec = {
  who: string;
  pos: V3;
  ry?: number;
  expr?: Expr;
  pose?: string | [string, string];     // 'rest' | 'wave' | 'point' | 'hold' | 'write' | 'cross' | 'pocket' | 'clasp' | [left,right]
  sit?: boolean;
  scale?: number;
  talk?: boolean;
  orb?: OrbSpec;
  rim?: number;                         // gold rim-light strength 0..1
  headYaw?: number;
  headPitch?: number;
  walk?: V3;                            // walk to this position over the shot
  /** v4: 'flat' (default) = flat lavender disc + line-art face, no ears (source hero look); 'ball' = legacy shaded sphere */
  style?: 'flat' | 'ball';
  lo?: boolean;                         // low-detail extra (background crowd)
};
export type FxSpec = {dust?: number; shafts?: number; snow?: number; rain?: number; sparks?: number};
export type TitleSpec = {words: string; hi?: number[]; at?: number; size?: number; y?: number};
export type Shot = {
  id: string;
  dur: number; // seconds
  room: RoomName;
  mood?: Mood;
  cast: CastSpec[];
  cam: CamSpec;
  dof?: {focus?: V3 | number | string; aperture?: number};
  grade?: GradeName;
  fx?: FxSpec;
  title?: TitleSpec;
  src?: string;
  caption?: string;
  insert?: 'notebook';
  fade?: number; // frames of fade in/out
  props?: Record<string, number | string | boolean>;
};
