/**
 * 2D inked character rig, drawn procedurally with Canvas2D every frame.
 * The result is uploaded as a texture and placed INSIDE the 3D scene (see Actor.tsx),
 * so the 2D drawing gets true perspective, parallax, depth-of-field and scene lighting.
 *
 * Canvas layout (640x960): head centre (320,250) r=150, neck 400, torso 430-690, legs 690-910.
 */
import {n2, clamp, lerp} from './util';

export const CW = 640;
export const CH = 960;
export const INK = '#1c1727';
/** Global ink-weight multiplier. Reference outlines measure ≈3.5 % of head width (agent v1 was ≈2.5 %). */
export const INK_K = 1.75; // v5: was 1.35; source ring ≈ 1.3x thicker than v4 at the same head size [seen, pair1]
/** v5 [seen]: source heads have NO ears (hero + extras). Set true only for a deliberately different cast. */
export const EARS = false;
export const HX = 320;
export const HY = 250;
export const HR = 150;

export type Face = 'neutral' | 'smirk' | 'sly' | 'smile' | 'laugh' | 'surprise' | 'bored' | 'sad' | 'sleep' | 'sing' | 'grin' | 'worry' | 'deadpan' | 'wow' | 'wink';
/** reference [seen all 165 frames]: nobody has blush. Kept as a switch for other channels. */
const BLUSH_ON = false;
export type Arms = 'rest' | 'wave' | 'cross' | 'hold' | 'point' | 'hip' | 'up' | 'chin' | 'write' | 'phone' | 'shrug' | 'lip';
export type Hair = 'curl' | 'bun' | 'long' | 'spiky' | 'hijab' | 'bob' | 'swoop' | 'none';
export type Top = 'hoodie' | 'jacket' | 'cardigan' | 'shirt' | 'sweater';

export interface Look {
  skin?: string;
  hair: Hair;
  hairColor: string;
  top: Top;
  topColor: string;
  inner?: string;
  pants: string;
  female?: boolean;
  blush?: boolean;
  glasses?: boolean;
  backpack?: boolean;
  pencil?: boolean;
}

/** Generic cast presets (change freely – this is a kit, not a story). */
export const LOOKS: Record<string, Look> = {
  curlKid: {hair: 'curl', hairColor: '#2a2438', top: 'hoodie', topColor: '#e3a020', pants: '#3d5e93', backpack: true},
  bunGirl: {hair: 'bun', hairColor: '#7a4a2c', top: 'jacket', topColor: '#1f8a78', inner: '#e8e0d8', pants: '#2d3b55', female: true, blush: true, pencil: true},
  longGirl: {hair: 'long', hairColor: '#b5612f', top: 'cardigan', topColor: '#d9534a', inner: '#efe6d2', pants: '#4468a0', female: true, blush: true},
  spikyBoy: {hair: 'spiky', hairColor: '#17141f', top: 'hoodie', topColor: '#8c8f9c', pants: '#2b2d3d'},
  blondeGirl: {hair: 'long', hairColor: '#e2c25a', top: 'sweater', topColor: '#8aa05a', pants: '#3a4a6a', female: true, blush: true},
  hijabGirl: {hair: 'hijab', hairColor: '#d4562e', top: 'sweater', topColor: '#d4562e', pants: '#2d3b55', female: true, blush: true},
  hijabDark: {hair: 'hijab', hairColor: '#221f33', top: 'sweater', topColor: '#221f33', pants: '#2d3b55', female: true},
  bobGirl: {hair: 'bob', hairColor: '#2d2433', top: 'sweater', topColor: '#9a7ad0', pants: '#2d3b55', female: true, blush: true},
  swoopBoy: {hair: 'swoop', hairColor: '#4a3022', top: 'shirt', topColor: '#3f5f9e', pants: '#2a2f45'},
  glassesKid: {hair: 'swoop', hairColor: '#6b4a2e', top: 'sweater', topColor: '#6a58b8', pants: '#2a2f45', glasses: true},
  blueBoy: {hair: 'bob', hairColor: '#1d1a26', top: 'jacket', topColor: '#2f5aa8', inner: '#c9c9e0', pants: '#232637'},
  greenKid: {hair: 'swoop', hairColor: '#3a2b24', top: 'sweater', topColor: '#5e9a62', pants: '#2a2f45'},
  /* v4: Bangladeshi-flavoured cast (same pale-ink faces = same art style; only hair / clothes change) */
  bnSchoolGirl: {hair: 'long', hairColor: '#1b1626', top: 'cardigan', topColor: '#2b3a7a', inner: '#f2efe8', pants: '#2a2f55', female: true, blush: true},
  bnSchoolBoy: {hair: 'swoop', hairColor: '#15121c', top: 'shirt', topColor: '#e4e1ee', pants: '#2a3260', backpack: true},
  bnShopkeeper: {hair: 'bob', hairColor: '#2b2530', top: 'shirt', topColor: '#7c8a5a', pants: '#3a3340', glasses: true},
  bnNani: {hair: 'hijab', hairColor: '#e8e4f0', top: 'cardigan', topColor: '#8a3f5a', inner: '#efe6d2', pants: '#3a2f45', female: true},
  bnRickshaw: {hair: 'spiky', hairColor: '#1d1a26', top: 'jacket', topColor: '#c4572b', pants: '#34364a'},
  /* v5: Italian cast (same pale-ink faces = same art style; only hair / clothes change). Hero stays `curlKid` (curl antenna + mustard hoodie) like the source. */
  itSofia: {hair: 'long', hairColor: '#2a1d1a', top: 'cardigan', topColor: '#7a3b4e', inner: '#efe6d2', pants: '#2d3b55', female: true, blush: true},
  itGiulia: {hair: 'bun', hairColor: '#4a2f22', top: 'jacket', topColor: '#2f6f6a', inner: '#e8e0d8', pants: '#2d3b55', female: true, blush: true, pencil: true},
  itMarco: {hair: 'swoop', hairColor: '#17110f', top: 'jacket', topColor: '#7b4a2e', inner: '#c9c9e0', pants: '#2a2f45'},
  itLuca: {hair: 'spiky', hairColor: '#1c1512', top: 'hoodie', topColor: '#4b5a8a', pants: '#2b2d3d', backpack: true},
  itProf: {hair: 'bob', hairColor: '#8a8a96', top: 'sweater', topColor: '#6a4f7a', pants: '#2a2f45', glasses: true},
  bnApu: {hair: 'bun', hairColor: '#241d2e', top: 'jacket', topColor: '#a03e66', inner: '#e8e0d8', pants: '#2d3b55', female: true, blush: true},
};

export interface CharState {
  face: Face;
  lookX: number; // -1..1 (turns the features, fakes a 3/4 view)
  lookY: number;
  armsA: Arms;
  armsB: Arms;
  armsT: number; // blend 0..1
  talk: boolean;
  walk: number | null; // walk phase radians, null = standing
  legs: boolean;
  tilt: number; // head tilt radians
  seed: number;
  /** v4 acting channels (all optional => v3 behaviour) */
  faceB?: Face;     // expression we are blending TOWARD (face = from)
  faceT?: number;   // 0..1 blend between face and faceB (numeric params lerp, mouth flips at .5)
  mouth?: number;   // 0..1 jaw opening from the speech envelope (overrides the random flap while talk=true)
  blink?: number;   // 0 = lids shut .. 1 = open; when set it REPLACES the built-in metronome blink
}

/** positive modulo: JS `%` keeps the sign, which made negative seeds hold the eyes wide open (audit v4 B1) */
export const pmod = (x: number, m: number) => ((x % m) + m) % m;

export interface LightFx {
  rim: number; // 0..1 white halo around the silhouette
  shade: string; // colour of the shadow side
  shadeAmt: number; // 0..1
  lightDir: number; // -1 (light from left) .. 1 (from right)
  tint?: string;
}

/* ---------------- ink helpers (line boil) ---------------- */
type P = [number, number];
const wob = (seed: number, i: number, bt: number, amp: number) => n2('w' + seed, i * 0.83, bt * 0.61) * amp;

function blobPath(ctx: CanvasRenderingContext2D, pts: P[], seed: number, bt: number, amp = 1.8) {
  const p = pts.map(([x, y], i) => [x + wob(seed, i, bt, amp), y + wob(seed + 77, i, bt, amp)] as P);
  const n = p.length;
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(p[n - 1], p[0]);
  ctx.beginPath();
  ctx.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) {
    const c = p[i];
    const m = mid(p[i], p[(i + 1) % n]);
    ctx.quadraticCurveTo(c[0], c[1], m[0], m[1]);
  }
  ctx.closePath();
}

const circlePts = (cx: number, cy: number, rx: number, ry: number, n = 36): P[] =>
  Array.from({length: n}, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as P;
  });

const polyPts = (corners: P[], sub = 3): P[] => {
  const out: P[] = [];
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % corners.length];
    for (let s = 0; s < sub; s++) out.push([lerp(c[0], d[0], s / sub), lerp(c[1], d[1], s / sub)]);
  });
  return out;
};

function shape(ctx: CanvasRenderingContext2D, pts: P[], fill: string | CanvasGradient, seed: number, bt: number, lw = 8, amp = 1.8) {
  blobPath(ctx, pts, seed, bt, amp);
  ctx.fillStyle = fill;
  ctx.fill();
  if (lw > 0) {
    ctx.lineWidth = lw * INK_K;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function limb(ctx: CanvasRenderingContext2D, pts: P[], width: number, fill: string, bt: number, seed: number, hi = true) {
  const p = pts.map(([x, y], i) => [x + wob(seed, i, bt, 1.4), y + wob(seed + 5, i, bt, 1.4)] as P);
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length - 1; i++) {
      const m: P = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2];
      ctx.quadraticCurveTo(p[i][0], p[i][1], i === p.length - 2 ? p[i + 1][0] : m[0], i === p.length - 2 ? p[i + 1][1] : m[1]);
    }
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path();
  ctx.strokeStyle = INK;
  ctx.lineWidth = width + 14 * INK_K;
  ctx.stroke();
  path();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.stroke();
  if (hi) {
    ctx.save();
    ctx.translate(-width * 0.2, 0);
    path();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = Math.max(4, width * 0.16);
    ctx.stroke();
    ctx.restore();
  }
}

const shadeCol = (c: string, a: number) => {
  // darken/lighten hex by factor a (<1 darker)
  const n = parseInt(c.slice(1), 16);
  const r = clamp(Math.round(((n >> 16) & 255) * a), 0, 255);
  const g = clamp(Math.round(((n >> 8) & 255) * a), 0, 255);
  const b = clamp(Math.round((n & 255) * a), 0, 255);
  return `rgb(${r},${g},${b})`;
};

/** v6: mitten hand (palm + separate thumb, ink outline) oriented along the forearm. Source hands are fat white mittens, not dots. */
function mitten(ctx: CanvasRenderingContext2D, a: P, b: P, side: number, skin: string, bt: number, seed: number, grip = 0) {
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  ctx.save();
  ctx.translate(b[0], b[1]);
  ctx.rotate(ang);
  // thumb (behind the palm, pointing forward-and-sideways)
  const th = side * (30 - grip * 8);
  shape(ctx, circlePts(16, th * 0.62, 17, 11, 12).map(([x, y]) => [x, y] as P), skin, seed + 3, bt, 6, 0.8);
  // palm
  const g = ctx.createRadialGradient(8, -8, 4, 10, 0, 34);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, skin);
  shape(ctx, circlePts(14, 0, 31 - grip * 4, 25 - grip * 3, 16), g, seed, bt, 7, 1);
  // finger crease: one ink tick makes it read as a mitten, not a ball
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, -6); ctx.quadraticCurveTo(36, 0, 30, 8); ctx.stroke();
  ctx.restore();
}

/* ---------------- poses ---------------- */
const SL: P = [236, 458];
const SR: P = [404, 458];
const ARMS: Record<Arms, {l: P[]; r: P[]}> = {
  rest: {l: [SL, [200, 560], [210, 655]], r: [SR, [440, 560], [430, 655]]},
  hold: {l: [SL, [205, 570], [285, 610]], r: [SR, [435, 570], [355, 610]]},
  cross: {l: [SL, [212, 560], [340, 585]], r: [SR, [428, 560], [300, 560]]},
  wave: {l: [SL, [200, 560], [210, 655]], r: [SR, [490, 430], [510, 320]]},
  point: {l: [SL, [200, 560], [210, 655]], r: [SR, [490, 470], [590, 460]]},
  hip: {l: [SL, [200, 560], [210, 655]], r: [SR, [500, 540], [430, 625]]},
  up: {l: [SL, [140, 430], [92, 330]], r: [SR, [500, 430], [548, 330]]}, // v6: wider -- v5 'up' put both mittens beside the ears (read as 'holding the head')
  /* v6: hand to chin / finger on lip (source 2:40, 1:15) -- hand is drawn IN FRONT of the face, see FRONT_HAND */
  chin: {l: [SL, [200, 560], [210, 655]], r: [SR, [498, 520], [374, 398]]},
  lip: {l: [SL, [200, 560], [210, 655]], r: [SR, [490, 500], [352, 436]]},
  write: {l: [SL, [205, 570], [290, 620]], r: [SR, [440, 575], [372, 628]]},
  phone: {l: [SL, [214, 560], [262, 566]], r: [SR, [426, 560], [378, 566]]},
  shrug: {l: [SL, [150, 520], [118, 470]], r: [SR, [490, 520], [522, 470]]},
};
/** poses whose right hand must be painted over the face (after the head) */
const FRONT_HAND: Partial<Record<Arms, true>> = {chin: true, lip: true};
const lerpPts = (a: P[], b: P[], t: number): P[] => a.map((p, i) => [lerp(p[0], b[i][0], t), lerp(p[1], b[i][1], t)] as P);

/* ---------------- expressions ---------------- */
interface Ex { lid: number; browY: number; tilt: number; browR?: number; mouth: 'flat' | 'smile' | 'smirk' | 'frown' | 'o' | 'laugh' | 'grin'; closed?: 'up' | 'down' }
const FACES: Record<Face, Ex> = {
  neutral: {lid: 0.8, browY: 0, tilt: 0, mouth: 'flat'},
  smirk: {lid: 0.72, browY: 0, tilt: 0.05, browR: -9, mouth: 'smirk'},
  sly: {lid: 0.58, browY: 2, tilt: 0.28, mouth: 'smirk'},
  smile: {lid: 0.88, browY: -4, tilt: -0.05, mouth: 'smile'},
  laugh: {lid: 0, browY: -6, tilt: -0.1, mouth: 'laugh', closed: 'up'},
  surprise: {lid: 1.15, browY: -20, tilt: -0.08, mouth: 'o'},
  bored: {lid: 0.48, browY: 4, tilt: 0.06, mouth: 'flat'},
  sad: {lid: 0.7, browY: 0, tilt: -0.34, mouth: 'frown'},
  sleep: {lid: 0, browY: 4, tilt: -0.04, mouth: 'flat', closed: 'down'},
  sing: {lid: 0.85, browY: -4, tilt: -0.06, mouth: 'o'},
  /* v6: the source's lens mouth with white teeth, wide beads, worried brows, deadpan half-lids */
  grin: {lid: 0.95, browY: -8, tilt: -0.08, mouth: 'grin'},
  worry: {lid: 0.9, browY: -12, tilt: -0.5, browR: -3, mouth: 'frown'},
  deadpan: {lid: 0.6, browY: 3, tilt: 0.1, mouth: 'flat'},
  wow: {lid: 1.2, browY: -24, tilt: -0.12, mouth: 'grin'},
  wink: {lid: 0.9, browY: -4, tilt: -0.04, mouth: 'smirk', closed: 'up'},
};
export const FACE_NAMES = Object.keys(FACES) as Face[];

/* ---------------- main ---------------- */
export function drawCharacter(canvas: HTMLCanvasElement, look: Look, s: CharState, frame: number, fx: LightFx, res: number) {
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.setTransform(res, 0, 0, res, 0, 0);

  s = {...s, seed: Math.abs(Math.round(s.seed)) % 100003};
  const bt = Math.floor(frame / 2) + s.seed * 13; // "on twos" line boil
  const sd = s.seed * 31;
  const skin = look.skin ?? '#efeaf8';
  const breath = Math.sin(frame * 0.06 + s.seed) * 0.012;
  // v6 secondary action: while talking the head rides the speech envelope (nod on stressed syllables) instead of floating at idle
  const talkBob = s.talk ? (s.mouth !== undefined ? clamp(s.mouth) * 6 : Math.abs(Math.sin(frame * 0.21 + s.seed)) * 3.5) : 0;
  const bob = Math.sin(frame * 0.045 + s.seed * 2) * 3 + talkBob;
  const sway = n2('sw' + s.seed, frame * 0.012, 0) * 0.025 + s.tilt + (s.talk ? Math.sin(frame * 0.13 + s.seed * 3) * 0.014 : 0);

  /* legs */
  if (s.legs) {
    const ph = s.walk ?? 0;
    const moving = s.walk !== null;
    const sw = moving ? Math.sin(ph) * 34 : 0;
    const lift = (o: number) => (moving ? Math.max(0, Math.sin(ph + o)) * 22 : 0);
    const legs: Array<[number, number, number]> = [[272, sw, 0], [368, -sw, Math.PI]];
    legs.forEach(([hx, d, o], i) => {
      const fy = 884 - lift(o);
      limb(ctx, [[hx, 680], [hx + d * 0.5, 780], [hx + d, fy]], 42, look.pants, bt, sd + i * 3, false);
      shape(ctx, circlePts(hx + d + 6, fy + 18, 40, 20, 16), '#f3f1fb', sd + 9 + i, bt, 7, 1);
    });
  }

  /* back hair */
  const backHair = () => {
    const hc = look.hairColor;
    if (look.hair === 'long') {
      shape(ctx, polyPts([[160, 220], [138, 420], [150, 610], [320, 600], [490, 610], [502, 420], [480, 220]], 3), hc, sd + 1, bt, 8, 2.2);
    } else if (look.hair === 'bob') {
      shape(ctx, polyPts([[160, 215], [150, 370], [196, 386], [320, 330], [444, 386], [490, 370], [480, 215]], 3), hc, sd + 1, bt, 8, 2);
    } else if (look.hair === 'bun') {
      shape(ctx, circlePts(405, 112, 40, 38, 18), hc, sd + 2, bt, 8, 1.4);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 20;
      ctx.beginPath(); ctx.moveTo(388, 118); ctx.lineTo(452, 56); ctx.stroke();
      if (look.pencil) {
        ctx.strokeStyle = '#f2c230'; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(388, 118); ctx.lineTo(452, 56); ctx.stroke();
        ctx.strokeStyle = '#f08a8a'; ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(446, 62); ctx.lineTo(454, 54); ctx.stroke();
      }
      ctx.restore();
    } else if (look.hair === 'hijab') {
      shape(ctx, polyPts([[150, 200], [320, 70], [490, 200], [520, 420], [500, 600], [140, 600], [120, 420]], 3), hc, sd + 1, bt, 8, 2);
    }
  };

  let frontHandPts: P[] | null = null;
  /* body */
  const body = () => {
    const tc = look.topColor;
    ctx.save();
    ctx.translate(0, 0);
    ctx.translate(HX, 690);
    ctx.scale(1, 1 + breath);
    ctx.translate(-HX, -690);
    // arms behind torso: left (viewer-left)
    const pa = ARMS[s.armsA];
    const pb = ARMS[s.armsB];
    const t = clamp(s.armsT, 0, 1.14); // >1 = overshoot (follow-through), the arm settles back
    const idle = Math.sin(frame * 0.05 + s.seed) * 4;
    const L = lerpPts(pa.l, pb.l, t).map(([x, y], i) => [x, y + (i > 0 ? idle : 0)] as P);
    const R = lerpPts(pa.r, pb.r, t).map(([x, y], i) => [x, y + (i > 0 ? -idle : 0)] as P);
    if (s.armsB === 'wave' && t > 0.5) R[2] = [R[2][0] + Math.sin(frame * 0.5) * 22, R[2][1]];
    limb(ctx, L, 52, tc, bt, sd + 20);
    mitten(ctx, L[1], L[2], -1, skin, bt, sd + 21, s.armsB === 'write' || s.armsB === 'phone' ? 1 : 0);

    // torso
    shape(ctx, polyPts([[222, 432], [418, 432], [436, 696], [204, 696]], 3), tc, sd + 30, bt, 9, 2);
    const dark = shadeCol(tc.startsWith('#') ? tc : '#888888', 0.78);
    if (look.top === 'hoodie') {
      shape(ctx, polyPts([[246, 590], [394, 590], [410, 672], [230, 672]], 3), dark, sd + 31, bt, 7, 1.5);
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(300, 440); ctx.lineTo(296, 520); ctx.moveTo(342, 440); ctx.lineTo(346, 520); ctx.stroke();
      shape(ctx, circlePts(HX, 428, 82, 30, 22), dark, sd + 32, bt, 8, 1.2);
    } else if (look.top === 'jacket' || look.top === 'cardigan') {
      const inner = look.inner ?? '#e8e0d8';
      shape(ctx, polyPts([[282, 432], [358, 432], [320, 580]], 3), inner, sd + 33, bt, 6, 1);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(282, 432); ctx.lineTo(318, 584); ctx.moveTo(358, 432); ctx.lineTo(322, 584); ctx.stroke();
      if (look.top === 'cardigan') {
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
        for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(302 + i * 3, 450 + i * 22); ctx.lineTo(338 - i * 3, 450 + i * 22); ctx.stroke(); }
      }
    } else if (look.top === 'shirt') {
      shape(ctx, polyPts([[284, 430], [356, 430], [320, 480]], 3), '#f2f0fa', sd + 34, bt, 6, 1);
    } else {
      shape(ctx, circlePts(HX, 430, 60, 22, 18), dark, sd + 35, bt, 7, 1);
    }
    if (look.backpack) {
      ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 24;
      ctx.beginPath(); ctx.moveTo(250, 436); ctx.lineTo(398, 680); ctx.stroke();
      ctx.strokeStyle = '#3a3550'; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(250, 436); ctx.lineTo(398, 680); ctx.stroke();
    }
    // right arm in front of torso
    limb(ctx, R, 52, tc, bt, sd + 40);
    const front = (FRONT_HAND[s.armsB] && t > 0.5) || (FRONT_HAND[s.armsA] && t <= 0.5);
    frontHandPts = front ? [R[1], R[2]] : null;
    if (!front) mitten(ctx, R[1], R[2], 1, skin, bt, sd + 41, s.armsB === 'write' || s.armsB === 'phone' ? 1 : 0);
    // props that live in the hands
    if (s.armsB === 'write' && t > 0.4) {
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(R[2][0] - 8, R[2][1] + 30); ctx.lineTo(R[2][0] + 36, R[2][1] - 38); ctx.stroke();
      ctx.strokeStyle = '#3563c9'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(R[2][0] - 8, R[2][1] + 30); ctx.lineTo(R[2][0] + 36, R[2][1] - 38); ctx.stroke();
      ctx.restore();
    }
    if (s.armsB === 'phone' && t > 0.4) {
      const cx = (L[2][0] + R[2][0]) / 2, cy = L[2][1] - 38;
      shape(ctx, polyPts([[cx - 52, cy - 70], [cx + 52, cy - 70], [cx + 52, cy + 76], [cx - 52, cy + 76]], 2), '#1d2033', sd + 60, bt, 7, 0.8);
      const gl = ctx.createLinearGradient(cx, cy - 60, cx, cy + 66); gl.addColorStop(0, 'rgba(150,190,255,0.95)'); gl.addColorStop(1, 'rgba(90,110,200,0.8)');
      ctx.fillStyle = gl; ctx.fillRect(cx - 40, cy - 58, 80, 118);
      mitten(ctx, L[1], L[2], -1, skin, bt, sd + 62, 1); mitten(ctx, R[1], R[2], 1, skin, bt, sd + 63, 1);
    }
    ctx.restore();
  };

  /* head */
  const head = () => {
    ctx.save();
    ctx.translate(HX, 410);
    ctx.rotate(sway);
    ctx.translate(-HX, -410 + bob);
    // neck
    shape(ctx, polyPts([[296, 380], [344, 380], [344, 440], [296, 440]], 2), shadeCol('#d6d0ea', 1), sd + 50, bt, 7, 1);
    // ears
    if (EARS) {
      shape(ctx, circlePts(HX - HR + 4, HY + 26, 24, 28, 14), skin, sd + 51, bt, 7, 1);
      shape(ctx, circlePts(HX + HR - 4, HY + 26, 24, 28, 14), skin, sd + 52, bt, 7, 1);
    }
    // skull
    const g = ctx.createRadialGradient(HX - 50, HY - 60, 20, HX, HY, HR + 10);
    g.addColorStop(0, '#fbf9ff');
    g.addColorStop(0.55, skin);
    g.addColorStop(1, '#c9c3e2');
    shape(ctx, circlePts(HX, HY, HR, HR - 2, 44), g, sd + 53, bt, 10, 2.4);

    drawHairFront();
    drawFace();
    ctx.restore();
    if (frontHandPts) {
      // hand painted over the face, follows the head bob so it does not slide off the chin
      ctx.save(); ctx.translate(0, bob * 0.8);
      mitten(ctx, frontHandPts[0], frontHandPts[1], 1, skin, bt, sd + 70, 1);
      ctx.restore();
    }
  };

  const drawHairFront = () => {
    const hc = look.hairColor;
    const arcTop = (extra: number) => {
      ctx.beginPath();
      ctx.arc(HX, HY, HR + extra, Math.PI + 0.1, Math.PI * 2 - 0.1);
    };
    const finishHair = (fringe: () => void) => {
      arcTop(2);
      fringe();
      ctx.closePath();
      ctx.fillStyle = hc; ctx.fill();
      ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
    };
    const sx = HX + (HR + 2) * Math.cos(Math.PI * 2 - 0.1);
    const sy = HY + (HR + 2) * Math.sin(Math.PI * 2 - 0.1);
    const ex = HX + (HR + 2) * Math.cos(Math.PI + 0.1);
    const ey = HY + (HR + 2) * Math.sin(Math.PI + 0.1);
    void sx; void sy;
    switch (look.hair) {
      case 'curl':
        ctx.save();
        ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(HX, 104); ctx.quadraticCurveTo(HX - 6, 62, HX + 14, 52); ctx.stroke();
        ctx.beginPath(); ctx.arc(HX + 26, 40, 15, Math.PI * 0.95, Math.PI * 2.55); ctx.stroke();
        ctx.restore();
        break;
      case 'bun':
        finishHair(() => { ctx.quadraticCurveTo(HX + 90, HY - 66, HX + 10, HY - 92); ctx.quadraticCurveTo(HX - 90, HY - 70, ex, ey + 8); });
        break;
      case 'long':
        finishHair(() => { ctx.quadraticCurveTo(HX + 110, HY - 60, HX, HY - 86); ctx.quadraticCurveTo(HX - 110, HY - 60, ex, ey + 18); });
        ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4;
        for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(HX + i * 34, HY - HR + 14); ctx.lineTo(HX + i * 42, HY - 92 + Math.abs(i) * 6); ctx.stroke(); }
        break;
      case 'bob':
        finishHair(() => { ctx.lineTo(HX + HR - 6, HY + 40); ctx.quadraticCurveTo(HX + 50, HY - 80, HX - 50, HY - 74); ctx.quadraticCurveTo(HX - 130, HY - 60, HX - HR + 6, HY + 40); });
        break;
      case 'swoop':
        finishHair(() => { ctx.quadraticCurveTo(HX + 100, HY - 40, HX - 20, HY - 70); ctx.quadraticCurveTo(HX - 100, HY - 60, ex, ey + 10); });
        break;
      case 'spiky': {
        ctx.beginPath();
        const n = 9;
        for (let i = 0; i <= n; i++) {
          const a = Math.PI + 0.12 + (i / n) * (Math.PI - 0.24);
          const r = i % 2 === 0 ? HR + 4 : HR + 62 + (i % 4) * 8;
          const x = HX + Math.cos(a) * r, y = HY + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.lineTo(HX + HR - 20, HY - 50); ctx.quadraticCurveTo(HX, HY - 100, HX - HR + 20, HY - 50);
        ctx.closePath(); ctx.fillStyle = hc; ctx.fill();
        ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
        break;
      }
      case 'hijab':
        ctx.beginPath();
        ctx.ellipse(HX, HY + 4, HR + 24, HR + 28, 0, 0, Math.PI * 2);
        ctx.ellipse(HX, HY + 20, HR - 34, HR - 40, 0, 0, Math.PI * 2, true);
        ctx.fillStyle = hc; ctx.fill('evenodd');
        ctx.lineWidth = 9 * INK_K; ctx.strokeStyle = INK; ctx.stroke();
        break;
      default: break;
    }
  };

  const drawFace = () => {
    const exA = FACES[s.face];
    const exB = FACES[s.faceB ?? s.face];
    const ft = clamp(s.faceT ?? 0);
    const ex: Ex = ft <= 0 ? exA : {
      lid: lerp(exA.lid, exB.lid, ft), browY: lerp(exA.browY, exB.browY, ft), tilt: lerp(exA.tilt, exB.tilt, ft),
      browR: lerp(exA.browR ?? 0, exB.browR ?? 0, ft), mouth: ft < 0.5 ? exA.mouth : exB.mouth, closed: ft < 0.5 ? exA.closed : exB.closed,
    };
    const ox = s.lookX * 40;
    const oy = s.lookY * 20 + 8;
    ctx.save();
    ctx.translate(HX + ox, HY + oy);
    ctx.scale(1 - Math.abs(s.lookX) * 0.2, 1);
    // blink
    const bp = pmod(frame + s.seed * 47, 118);
    const blink = s.blink !== undefined ? clamp(s.blink) : bp < 5 ? Math.abs(bp - 2.5) / 2.5 : 1;
    const lid = ex.lid * blink;
    if (look.blush && BLUSH_ON) { // v7: OFF - no character in the reference has blush (audit: Sofia/Tess pink cheeks = off-model)
      ctx.fillStyle = 'rgba(255,120,150,0.42)';
      [[-92, 44], [92, 44]].forEach(([x, y]) => { ctx.beginPath(); ctx.ellipse(x, y, 24, 14, 0, 0, Math.PI * 2); ctx.fill(); });
    }
    ctx.strokeStyle = INK; ctx.fillStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // eyes
    [-1, 1].forEach((side) => {
      const x = side * 54;
      const y = 0;
      const winkOn = side === 1 && ((s.faceT ?? 0) < 0.5 ? s.face : (s.faceB ?? s.face)) === 'wink';
      if (lid < 0.16 || winkOn) {
        ctx.lineWidth = 8;
        ctx.beginPath();
        if (ex.closed === 'up') { ctx.moveTo(x - 24, y + 6); ctx.quadraticCurveTo(x, y - 20, x + 24, y + 6); }
        else { ctx.moveTo(x - 24, y - 4); ctx.quadraticCurveTo(x, y + 18, x + 24, y - 4); }
        ctx.stroke();
      } else {
        const eh = Math.max(4, 18 * Math.min(lid, 1.15)); // v5: source = fat tall black ovals (was 12)
        const cy = y + 6;
        ctx.beginPath();
        ctx.ellipse(x + s.lookX * 3, cy, look.female ? 13 : 12.5, look.female ? eh * 1.1 : eh, 0, 0, Math.PI * 2);
        ctx.fill();
        // glossy specular dot (reference: black bead eyes with a white highlight)
        if (eh > 7) {
          ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.beginPath(); ctx.arc(x + s.lookX * 3 + 4.5, cy - eh * 0.38, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x - 24, cy - eh + 3);
        ctx.quadraticCurveTo(x, cy - eh - 7, x + 24, cy - eh + 3);
        ctx.stroke();
      }
      if (look.female) {
        ctx.lineWidth = 4;
        const ox2 = side * 24;
        for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + ox2, y - 4 + k * 3); ctx.lineTo(x + ox2 + side * 12, y - 12 + k * 4 - 2); ctx.stroke(); }
      }
    });
    // brows
    ctx.lineWidth = 7;
    [-1, 1].forEach((side) => {
      const x = side * 54;
      const y = -46 + ex.browY + (side === 1 && ex.browR ? ex.browR : 0);
      const inner = ex.tilt * 34; // + = inner end down (sly/angry), - = inner end up (sad)
      ctx.beginPath();
      ctx.moveTo(x - side * 27, y + inner);
      ctx.quadraticCurveTo(x, y - 9, x + side * 27, y - inner * 0.4);
      ctx.stroke();
    });
    // mouth
    const my = 72;
    ctx.lineWidth = 7;
    const talkOpen = s.talk ? (s.mouth !== undefined ? 3 + clamp(s.mouth) * 17 : 5 + Math.abs(Math.sin(frame * 0.85)) * 15) : 0;
    ctx.beginPath();
    if (talkOpen > 0 && ex.mouth !== 'laugh') {
      ctx.ellipse(0, my + 2, 15, talkOpen, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
    } else if (ex.mouth === 'flat') { ctx.moveTo(-16, my); ctx.lineTo(16, my + 1); ctx.stroke(); }
    else if (ex.mouth === 'smile') { ctx.moveTo(-30, my - 6); ctx.quadraticCurveTo(0, my + 26, 30, my - 6); ctx.stroke(); }
    else if (ex.mouth === 'smirk') { ctx.moveTo(-20, my + 2); ctx.quadraticCurveTo(8, my + 16, 34, my - 12); ctx.stroke(); }
    else if (ex.mouth === 'frown') { ctx.moveTo(-24, my + 10); ctx.quadraticCurveTo(0, my - 10, 24, my + 10); ctx.stroke(); }
    else if (ex.mouth === 'grin') {
      // source "lens" mouth: wide lens, dark inside, one white tooth band
      const w = 36;
      ctx.moveTo(-w, my - 8); ctx.quadraticCurveTo(0, my - 22, w, my - 8); ctx.quadraticCurveTo(0, my + 34, -w, my - 8); ctx.closePath();
      ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
      ctx.save(); ctx.clip(); ctx.fillStyle = '#fbfbff'; ctx.fillRect(-w, my - 14, w * 2, 11); ctx.restore();
    }
    else if (ex.mouth === 'o') { ctx.ellipse(0, my + 4, 13, 17, 0, 0, Math.PI * 2); ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke(); }
    else if (ex.mouth === 'laugh') {
      const o = 8 + Math.abs(Math.sin(frame * 0.7)) * 12;
      ctx.moveTo(-40, my - 14); ctx.lineTo(40, my - 14); ctx.quadraticCurveTo(34, my + 14 + o, 0, my + 18 + o); ctx.quadraticCurveTo(-34, my + 14 + o, -40, my - 14);
      ctx.closePath(); ctx.fillStyle = '#2b1a26'; ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e0607a'; ctx.beginPath(); ctx.ellipse(0, my + 14 + o, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (look.glasses) {
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.fillStyle = 'rgba(255,255,255,0.12)';
      [-54, 54].forEach((x) => { ctx.beginPath(); ctx.arc(x, 2, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); });
      ctx.beginPath(); ctx.moveTo(-20, -2); ctx.quadraticCurveTo(0, -12, 20, -2); ctx.stroke();
    }
    ctx.restore();
  };

  backHair();
  body();
  head();

  /* ---- scene-light integration (the "2D lives in 3D light" trick) ---- */
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  if (fx.shadeAmt > 0) {
    const w = canvas.width, h = canvas.height;
    const gr = ctx.createLinearGradient(fx.lightDir >= 0 ? w * 0.75 : w * 0.25, h * 0.1, fx.lightDir >= 0 ? w * 0.15 : w * 0.85, h * 0.7);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, fx.shade);
    ctx.globalAlpha = fx.shadeAmt;
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = fx.shadeAmt * 0.6;
    const gv = ctx.createLinearGradient(0, h * 0.35, 0, h);
    gv.addColorStop(0, 'rgba(0,0,0,0)');
    gv.addColorStop(1, fx.shade);
    ctx.fillStyle = gv;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  if (fx.rim > 0) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'destination-over';
    ctx.filter = `blur(${Math.max(2, 9 * res)}px) brightness(0) invert(1)`;
    ctx.globalAlpha = fx.rim;
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
  }
}
