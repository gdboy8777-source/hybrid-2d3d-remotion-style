import type {EnvName} from '../style/envs';
import type {Face, Arms} from '../style/characterCanvas';
import type {Emotion, Reaction, Gaze} from '../perform/acting';

/**
 * Storyboard = the ONLY thing you author per video.  One beat = one shot = one narration phrase.
 *
 * Measured law of the reference film (docs/AUDIT_V3.md §2, scripts/narration-law.py):
 *   67-70 % of all picture cuts land within ±0.2 s of a narration phrase boundary (random baseline 14 %),
 *   88 % within ±0.4 s (baseline 34 %).  Median phrase 2.2 s / 7 words  ==  median shot 2.3 s.
 * => beats are timed from the transcript (start/end in narration seconds), never "~4-6 s each".
 */
export type Framing =
  | 'close'  // head & shoulders, eye level, shallow DOF, slow push-in (the film's bread and butter)
  | 'ots'    // over-the-shoulder: blurred foreground head + in-focus subject
  | 'two'    // two-shot, seated / side by side
  | 'wide'   // elevated establishing wide at modest height, crowd + orbs (punctuation, not default)
  | 'orbs'   // crowd with a timer on every head (bokeh)
  | 'face2'  // v6: face-to-face two-shot, both heads large and overlapping, eyelines on each other (source 1:00, 1:35, 4:05)
  | 'insert'; // full-screen prop (notebook, ...) -- see `insert`

export interface Beat {
  /** narration seconds (from transcript.tsv). Beats must be contiguous: beat[n].start == beat[n-1].end */
  start: number;
  end: number;
  /** narration phrase (documentation + optional caption) */
  text?: string;
  env: EnvName;
  framing: Framing;
  /** keys of LOOKS; cast[0] is the subject (in focus), cast[1] the partner / foreground */
  cast: string[];
  /** explicit face (wins over `emo`) */
  face?: Face;
  /** v4 acting: author the FEELING, the engine does blink / gaze / glance / gesture / expression arc (src/perform/acting.ts) */
  emo?: Emotion;
  emo2?: Emotion;
  /** which cast member talks during this beat (dialog / lip-flap mode). Narration-only films: leave undefined. */
  speaker?: 0 | 1;
  react?: Reaction;
  react2?: Reaction;
  gaze?: Gaze;
  gesture?: Arms;
  /** v7: the PARTNER's gesture (v6 could only direct the subject's hands -> the listener never did anything with her hands) */
  gesture2?: Arms;
  /** gold-orb timer in seconds shown above the subject. 'cont' = continue the previous beat's timer (+ its length) */
  orb?: number | 'cont';
  /** extra orb on the partner */
  orb2?: number | 'cont';
  /** running age stamp, e.g. 3y 2m 11d */
  stamp?: {y: number; m: number; d: number};
  /** citation tag, bottom-left (e.g. "University of Kansas, 2016") */
  tag?: string;
  /** in-world kinetic title (dust/pop), words + highlighted indexes */
  title?: {words: string[]; hi?: number[]};
  /** burned-in caption (the reference has NONE; use for Bangla/English subtitles only if you want them) */
  caption?: string;
  insert?:
    | {kind: 'notebook'; lines: string[]}
    // v7 [seen 4:00, 4:20]: phone held by two mitten hands, headline card + red RETRACTED stamp
    | {kind: 'phone'; headline: string; sub?: string; stamp?: string; tag?: string}
    // v7 [seen 10:16]: bookshelf of identical spines, ONE glowing differently (STRANGERS ... FRIENDS)
    | {kind: 'books'; word: string; special: string; cite?: string};
  /** hard cut is the default (reference); use 'whip' only for scene transitions */
  transition?: 'cut' | 'whip';
  /** camera drift side, +1 / -1; default alternates automatically so consecutive shots are not mirror twins */
  side?: 1 | -1;
  seed?: number;
}

export interface Storyboard {
  title: string;
  /** channel id in channels/*.json (default 'night-toon'); sets language, numerals, letterbox and the lint/palette thresholds */
  channel?: string;
  fps?: number;
  /** file inside public/ (e.g. "audio/narration.mp3"); omit for silent preview */
  audio?: string;
  /** show beat.caption burned-in (default false, like the reference) */
  captions?: boolean;
  beats: Beat[];
}
