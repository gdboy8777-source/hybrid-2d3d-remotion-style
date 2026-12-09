import {ENVS} from '../style/envs';
import {LOOKS, FACE_NAMES} from '../style/characterCanvas';
import {channelOf} from '../channel';
import type {Beat, Storyboard} from './types';

export interface Issue {sev: 'error' | 'warn'; beat?: number; msg: string}

const FRAMINGS = ['close', 'ots', 'two', 'wide', 'orbs', 'face2', 'insert'];

/**
 * Runtime storyboard check. v3 crashed deep inside three.js (`LOOKS[x] is undefined`) or silently rendered an
 * `insert` beat without data as a cafeteria close-up (audit v4 B3/B4). Now every problem is named, with the beat number.
 */
export function validateStoryboard(sb: Storyboard): Issue[] {
  const out: Issue[] = [];
  const ch = channelOf(sb.channel);
  const e = (beat: number | undefined, msg: string) => out.push({sev: 'error', beat, msg});
  const w = (beat: number | undefined, msg: string) => out.push({sev: 'warn', beat, msg});
  if (!sb.beats?.length) { e(undefined, 'storyboard has no beats'); return out; }
  if (sb.fps && sb.fps !== ch.fps) w(undefined, `storyboard fps ${sb.fps} differs from channel fps ${ch.fps}`);
  sb.beats.forEach((b, i) => {
    if (!(b.end > b.start)) e(i, `end (${b.end}) must be > start (${b.start})`);
    else if (b.end - b.start < ch.grammar.minBeat) w(i, `beat is ${(b.end - b.start).toFixed(2)} s — shorter than ${ch.grammar.minBeat} s will be stretched`);
    if (i > 0 && Math.abs(b.start - sb.beats[i - 1].end) > 0.02) e(i, `not contiguous with beat ${i - 1} (gap ${(b.start - sb.beats[i - 1].end).toFixed(2)} s) — cuts would drift off the narration`);
    if (!ENVS[b.env as keyof typeof ENVS]) e(i, `unknown env "${b.env}" (have: ${Object.keys(ENVS).join(', ')})`);
    if (!FRAMINGS.includes(b.framing)) e(i, `unknown framing "${b.framing}" (have: ${FRAMINGS.join(', ')})`);
    if (!b.cast?.length && b.framing !== 'insert') e(i, 'cast is empty');
    for (const c of b.cast ?? []) if (!LOOKS[c]) e(i, `unknown cast "${c}" (have: ${Object.keys(LOOKS).join(', ')})`);
    if (b.face && !FACE_NAMES.includes(b.face)) e(i, `unknown face "${b.face}" (have: ${FACE_NAMES.join(', ')})`);
    if (b.framing === 'insert') {
      const ins = b.insert;
      if (!ins) e(i, 'framing "insert" needs `insert`');
      else if (ins.kind === 'notebook' && !ins.lines?.length) e(i, 'notebook insert needs insert.lines');
      else if (ins.kind === 'phone' && !ins.headline) e(i, 'phone insert needs insert.headline');
      else if (ins.kind === 'books' && !(ins.word && ins.special)) e(i, 'books insert needs insert.word + insert.special');
    }
    if (b.speaker !== undefined && !b.cast?.[b.speaker]) e(i, `speaker ${b.speaker} is not in cast`);
    if (b.orb === 'cont' && i === 0) e(i, "orb 'cont' on the first beat has nothing to continue");
  });
  return out;
}

/** replace orb:'cont' by (previous orb + previous beat length): a timer must keep ticking across cuts */
export function resolveOrbs(beats: Beat[]): Beat[] {
  const res: Beat[] = [];
  beats.forEach((b, i) => {
    const p = res[i - 1];
    const f = (v: Beat['orb'], pv: Beat['orb']) => (v === 'cont' ? (typeof pv === 'number' && p ? pv + (p.end - p.start) : 0) : v);
    res.push({...b, orb: f(b.orb, p?.orb), orb2: f(b.orb2, p?.orb2)});
  });
  return res;
}
