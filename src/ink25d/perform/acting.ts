/**
 * Acting layer (v4) — turns "what the narration says" into believable performance for the 2-D ink rig.
 *
 * Ported IDEAS (not the art) from the user's Bangla "ছায়া-কাট Studio" engine (behaviour.ts / perform.ts):
 *   meaning + emotion + personality -> gesture (never the same twice in a row, stillness is acting too),
 *   listener micro-reactions at phrase ends, deterministic seeds, speech envelope for the mouth.
 * Rendered in the REFERENCE look (docs/CHANNEL_STYLE.md): pale ink faces in a 3-D lit world.
 *
 * Everything here is a pure function of (beat, duration, seed): same storyboard -> same frames (CI-safe).
 */
import type {Face, Arms} from '../style/characterCanvas';
import {K, Keyed, rng, ease} from '../style/util';

export type Emotion = 'neutral' | 'happy' | 'smug' | 'shy' | 'worried' | 'surprised' | 'sad' | 'bored' | 'laugh' | 'sleepy' | 'sing' | 'sly'
  /** v6: the source's wider range -- lens-mouth grin, deadpan half-lid, worry brows, hand-on-chin thinking */
  | 'excited' | 'shock' | 'deadpan' | 'anxious' | 'thinking' | 'wink';
export type Reaction = 'nod' | 'shake' | 'gasp' | 'tilt' | 'none';
export type Gaze = 'partner' | 'camera' | 'away' | 'down';

export const EMOTION_FACE: Record<Emotion, Face> = {
  neutral: 'neutral', happy: 'smile', smug: 'smirk', shy: 'smile', worried: 'sad', surprised: 'surprise',
  sad: 'sad', bored: 'bored', laugh: 'laugh', sleepy: 'sleep', sing: 'sing', sly: 'sly',
  excited: 'grin', shock: 'wow', deadpan: 'deadpan', anxious: 'worry', thinking: 'deadpan', wink: 'wink',
};

export interface Personality {
  /** 0..1 how often a beat gets a visible gesture */
  gestureRate: number;
  /** blink interval range, seconds (humans: 2-6 s, irregular) */
  blink: [number, number];
  /** 0..1 chance of a listener nod / tilt */
  nodder: number;
  /** 0..1 chance the eyes leave the base gaze to glance at the partner */
  glance: number;
  /** how long an expression change takes to start after the cut (s) */
  reaction: number;
}
export const DEFAULT_PERSONALITY: Personality = {gestureRate: 0.45, blink: [2.2, 5.2], nodder: 0.5, glance: 0.45, reaction: 0.35};
/** per-LOOK overrides: tune a character's acting without touching the rig */
export const PERSONALITIES: Record<string, Partial<Personality>> = {
  bunGirl: {gestureRate: 0.6, glance: 0.6},
  curlKid: {nodder: 0.7, reaction: 0.25},
  glassesKid: {gestureRate: 0.35, blink: [1.8, 4.2]},
  bnNani: {gestureRate: 0.25, blink: [3, 6.5], reaction: 0.5},
  bnShopkeeper: {gestureRate: 0.7},
};

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/* ----------------------------------------------------------- text understanding (Bangla + English) */
const DIGIT = /[0-9০-৯]|\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred)\b|এক|দুই|তিন|চার|পাঁচ|ছয়|সাত|আট|নয়|দশ|শত|হাজার|বছর|মাস|\b(uno|due|tre|quattro|cinque|sette|otto|nove|dieci|cento|mille|anni|mesi|giorni|secondi)\b/i;
const SELF = /\b(i|me|my|we|our)\b|আমি|আমার|আমাকে|আমরা|\b(io|mi|mio|mia|noi|nostro)\b/i;
const GREET = /\b(hi|hello|hey|bye|wave)\b|হ্যালো|সালাম|নমস্কার|বিদায়|\b(ciao|salve|arrivederci)\b/i;
const NEG = /\b(no|never|not|didn't|can't|nobody|nothing|alone)\b|না\b|কখনো|কেউ না|একা|নেই|\b(mai|nessuno|niente|nulla|sol[ao]|silenzio)\b/i;
const JOY = /\b(love|happy|win|won|laugh|lucky|finally)\b|ভালোবাস|খুশি|জিত|হাসি|অবশেষে|\b(amo|amore|felice|sorriso|sorride|vinto|finalmente|piaci)\b/i;
const FEAR = /\b(afraid|scared|nervous|worry|secret|lie|lied|wrong)\b|ভয়|চিন্তা|গোপন|মিথ্যা|ভুল|\b(paura|timore|preoccupa\w*|segreto|bugia|sbagliat\w*)\b/i;
const NOTE = /\b(study|studies|research|scientist|psycholog|survey)\b|গবেষণা|বিজ্ঞানী|সমীক্ষা|\b(studio|studi|ricerca|psicolog\w*|esperimento|scienziat\w*)\b/i;

/** cheap keyword inference — only used when the author gave no `emo`. Author intent always wins. */
export function inferEmotion(text = ''): Emotion | undefined {
  if (!text) return undefined;
  if (JOY.test(text)) return 'happy';
  if (FEAR.test(text)) return 'worried';
  if (NEG.test(text) && /\?|!/.test(text)) return 'surprised';
  if (NOTE.test(text)) return 'smug';
  return undefined;
}

/* ----------------------------------------------------------- speech envelope (jaw opening) */
const graphemes = (w: string) => Math.max(1, Array.from(w.normalize('NFC')).filter((c) => /[\p{L}\p{N}\p{M}]/u.test(c) && !/\p{M}/u.test(c)).length);

export function speechEnvelope(text: string, start: number, end: number, seed: number): (t: number) => number {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return () => 0;
  const r = rng(seed + 11);
  // each word gets time proportional to its length; punctuation adds a pause (commas / । . ? !)
  const w = words.map((x) => graphemes(x) + (/[,;:،]$/.test(x) ? 2.2 : /[।.?!]$/.test(x) ? 3.2 : 0.6));
  const total = w.reduce((a, b) => a + b, 0);
  const span = Math.max(0.1, end - start);
  const segs: Array<{a: number; b: number; amp: number; syl: number}> = [];
  let acc = 0;
  words.forEach((x, i) => {
    const a = start + (acc / total) * span; acc += w[i];
    const b = start + (acc / total) * span;
    const talkB = a + (b - a) * (graphemes(x) / w[i]);
    segs.push({a, b: Math.max(a + 0.05, talkB), amp: 0.6 + r() * 0.4, syl: Math.max(1, Math.round(graphemes(x) / 2.2))});
  });
  return (t) => {
    if (t < start || t > end) return 0;
    const s = segs.find((g) => t >= g.a && t <= g.b);
    if (!s) return 0.04; // pause: lips nearly shut
    const u = (t - s.a) / (s.b - s.a);
    return s.amp * Math.pow(Math.abs(Math.sin(Math.PI * u * s.syl)), 0.8);
  };
}

/* ----------------------------------------------------------- the acting generator */
export interface ActingInput {
  text?: string;
  emo?: Emotion;
  face?: Face;          // v3 field: explicit face wins over inference
  speaking?: boolean;   // this actor talks during the beat (dialog mode)
  react?: Reaction;
  gaze?: Gaze;
  gesture?: Arms;
  /** v6: dialogue partner is in the scene -> base eyeline is AT the partner (v5 looked away by default = disengaged) */
  engaged?: boolean;
}
export interface ActingOut {
  face: Keyed<Face>;
  arms: Keyed<Arms>;
  lookX: Keyed<number>;
  lookY: Keyed<number>;
  tilt: Keyed<number>;
  blinks: number[];
  talk?: Array<[number, number]>;
  mouth?: (t: number) => number;
}

const SMOOTH = (t0: number, a: number, b: number, dur: number, steps = 5): Array<[number, number]> =>
  Array.from({length: steps}, (_, i) => [t0 + (dur * (i + 1)) / steps, a + (b - a) * ease.soft((i + 1) / steps)] as [number, number]);

export function act(look: string, inp: ActingInput, dur: number, seed: number, role: 0 | 1, side: 1 | -1, lastGesture?: Arms): ActingOut {
  const p: Personality = {...DEFAULT_PERSONALITY, ...(PERSONALITIES[look] ?? {})};
  const r = rng(hash(`${look}:${seed}:${role}`));
  const text = inp.text ?? '';
  const emo = inp.emo ?? (inp.face ? undefined : inferEmotion(text));
  const target: Face = inp.face ?? (emo ? EMOTION_FACE[emo] : 'neutral');
  const onset = dur < 1.3 ? 0 : Math.min(dur * 0.45, p.reaction + r() * 0.3);

  /* --- face arc: neutral -> target (anticipation), long beats drift into a second micro-expression --- */
  const faceKeys: Array<[number, Face]> = onset === 0 || target === 'neutral' ? [[0, target]] : [[0, 'neutral'], [onset, target]];
  if (dur > 3.6 && target !== 'sleep') {
    const drift: Partial<Record<Face, Face>> = {smile: 'smirk', smirk: 'smile', neutral: 'bored', sad: 'neutral', sly: 'smirk', bored: 'neutral', surprise: 'neutral', laugh: 'smile', grin: 'smile', worry: 'sad', deadpan: 'bored', wow: 'surprise', wink: 'smirk'};
    faceKeys.push([dur * (0.55 + r() * 0.15), drift[target] ?? target]);
  }
  if (!emo && !inp.face && /!/.test(text) && dur > 1.6) faceKeys.splice(1, 0, [0.12, 'surprise'], [0.57, 'neutral']);

  /* --- gaze: base glance, partner glance mid-beat --- */
  const who = role ? -1 : 1;
  const base = (inp.engaged ? 0.42 : -0.4) * side * who; // v6: engaged characters hold the eyeline on each other
  const toward = (inp.engaged ? 0.7 : 0.55) * side * who; // looking at the partner
  const lx: Array<[number, number]> = [[0, base]];
  const gaze = inp.gaze ?? (r() < p.glance ? 'partner' : undefined);
  if (gaze === 'camera') lx.push([Math.min(0.3, dur * 0.2), 0]);
  else if (gaze === 'away') lx.push([Math.min(0.4, dur * 0.2), 0.9 * side * who]);
  else if (gaze === 'partner' && dur > 1.2) {
    const g0 = dur * (0.25 + r() * 0.25);
    lx.push([g0, toward], [Math.min(dur - 0.2, g0 + 0.8 + r() * 0.9), base * 0.5]);
  }
  const ly: Array<[number, number]> = [[0, gaze === 'down' ? 0.5 : 0]];

  /* --- listener reaction / head language --- */
  const tilt: Array<[number, number]> = [[0, 0]];
  const q = /\?|\u061f/.test(text);
  const reaction: Reaction = inp.react ?? (role === 1 && r() < p.nodder ? (q ? 'tilt' : 'nod') : q && r() < 0.5 ? 'tilt' : 'none');
  const tR = Math.max(0.2, dur - 0.9 - r() * 0.3);
  if (reaction === 'nod') for (let k = 0; k < 2; k++) { ly.push([tR + k * 0.34, 0.55], [tR + k * 0.34 + 0.15, 0.05]); }
  if (reaction === 'shake') for (let k = 0; k < 3; k++) { lx.push([tR + k * 0.26, base + 0.35], [tR + k * 0.26 + 0.13, base - 0.35]); }
  if (reaction === 'tilt') { tilt.push(...SMOOTH(tR, 0, 0.12 * side, 0.25), ...SMOOTH(Math.min(dur - 0.3, tR + 1.2), 0.12 * side, 0, 0.3)); }
  if (reaction === 'gasp') faceKeys.push([tR, 'surprise']);

  /* --- gestures (arms): meaning + emotion + personality; same gesture twice in a row is penalised --- */
  const arms: Array<[number, Arms]> = [[0, 'rest']];
  let g: Arms | undefined = inp.gesture;
  if (!g && (inp.speaking || role === 0) && r() < p.gestureRate * (inp.speaking ? 1.5 : 0.6) && dur > 1.4) {
    const w: Partial<Record<Arms, number>> = {hold: 0.6, hip: 0.4, cross: 0.4};
    if (DIGIT.test(text)) w.point = 2.6;
    if (SELF.test(text)) w.hold = 1.8;
    if (GREET.test(text)) w.wave = 3;
    if (emo === 'smug' || emo === 'sly') { w.cross = 2; w.hip = 1.4; }
    if (emo === 'worried' || emo === 'sad' || emo === 'shy') { w.cross = 2; w.hold = 1.2; }
    if (emo === 'thinking') { w.chin = 4; w.lip = 2; w.cross = 0.8; }
    if (emo === 'anxious') { w.shrug = 2.2; w.cross = 1.5; w.lip = 1; }
    if (emo === 'excited') { w.up = 2.2; w.shrug = 1.2; }
    if (emo === 'shock') { w.up = 1.6; w.shrug = 1.4; }
    if (emo === 'happy' || emo === 'laugh' || emo === 'surprised') w.up = 1.8;
    if (lastGesture) w[lastGesture] = (w[lastGesture] ?? 0) * 0.1;
    const ks = Object.keys(w) as Arms[];
    const tot = ks.reduce((a, k) => a + (w[k] ?? 0), 0);
    let pick = r() * tot;
    g = ks[0];
    for (const k of ks) { pick -= w[k] ?? 0; if (pick <= 0) { g = k; break; } }
  }
  if (g) arms.push([Math.min(0.5, dur * 0.25) + r() * 0.3, g], [Math.max(0.8, dur - 0.55), 'rest']);

  /* --- blinks: irregular intervals, one soon after the cut, one when the gaze moves --- */
  const blinks: number[] = [];
  if (r() < 0.55) blinks.push(0.12 + r() * 0.3);
  let t = (blinks[0] ?? 0) + p.blink[0] * 0.4 + r() * (p.blink[1] - p.blink[0]) * 0.5;
  while (t < dur - 0.2) { blinks.push(t); t += p.blink[0] + r() * (p.blink[1] - p.blink[0]); }
  const g1 = lx[1]?.[0];
  if (g1 !== undefined && g1 > 0.2 && !blinks.some((b) => Math.abs(b - g1) < 0.5)) blinks.push(g1 - 0.05);
  blinks.sort((a, b) => a - b);

  const byT = <T,>(a: Array<[number, T]>) => [...a].sort((x, y) => x[0] - y[0]);
  const out: ActingOut = {
    face: K(byT(faceKeys)),
    arms: K(byT(arms)),
    lookX: K(byT(lx)),
    lookY: K(byT(ly)),
    tilt: K(byT(tilt)),
    blinks,
  };
  if (inp.speaking && text) {
    out.talk = [[0, dur]];
    out.mouth = speechEnvelope(text, 0.05, Math.max(0.3, dur - 0.1), seed + role);
  }
  return out;
}
