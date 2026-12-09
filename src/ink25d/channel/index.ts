import nightToon from '../../../channels/night-toon.json';
import reference from '../../../channels/reference.json';
import it from '../../../channels/it.json';

/**
 * A channel = the numbers that define "our look and edit" in ONE place.
 * Runtime (Episode), lint (scripts/storyboard-lint.mjs) and the still gate (scripts/palette.mjs) all read the SAME json,
 * so a threshold can never drift between SKILL.md, lint and palette again (audit v4 F11).
 * New channel = copy channels/night-toon.json, change numbers, set `"channel": "<id>"` in the storyboard.
 */
export interface Channel {
  id: string;
  label: string;
  lang: 'bn' | 'en' | 'it';
  numerals: 'bn' | 'latin';
  fps: number;
  letterbox: number;
  captions: boolean;
  grammar: {medianShot: [number, number]; maxShot: number; minBeat: number; shortShotShare: number; closeOtsTwoMin: number; wideMax: number; insertEverySec: number; wpmMax: number; cutOnWordsTol: number};
  grade: {v: [number, number]; s: [number, number]; meanV: number; meanS: number};
  acting: {blinkEverySec: [number, number]; saccadeSec: number; faceBlendSec: number};
}

export const CHANNELS: Record<string, Channel> = {
  'night-toon': nightToon as unknown as Channel,
  reference: reference as unknown as Channel,
  it: it as unknown as Channel,
};
export const DEFAULT_CHANNEL = 'night-toon';
export const channelOf = (id?: string): Channel => CHANNELS[id ?? DEFAULT_CHANNEL] ?? CHANNELS[DEFAULT_CHANNEL];

const BN = '০১২৩৪৫৬৭৮৯';
/** 0-9 -> ০-৯ when the channel asks for Bangla numerals */
export const num = (s: string | number, c: Pick<Channel, 'numerals'>) => (c.numerals === 'bn' ? String(s).replace(/[0-9]/g, (d) => BN[+d]) : String(s));
