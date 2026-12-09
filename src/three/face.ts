import {CanvasTexture, SRGBColorSpace, LinearFilter} from 'three';
import type {Expr} from '../types';
import {C} from '../theme';

type Mouth = 'flat' | 'smile' | 'smirk' | 'open' | 'o' | 'frown' | 'laugh' | 'tiny';
type E = {eye: number; lid: number; arc?: boolean; shut?: boolean; brow: [number, number]; tilt: [number, number]; mouth: Mouth; blush?: number};
const EX: Record<Expr, E> = {
  neutral:  {eye: 1,    lid: 0.12, brow: [0, 0],  tilt: [0, 0],        mouth: 'tiny'},
  bored:    {eye: 1,    lid: 0.55, brow: [-2, -2], tilt: [0.05, 0.05], mouth: 'flat'},
  flat:     {eye: 1,    lid: 0.32, brow: [0, 0],  tilt: [0, 0],        mouth: 'flat'},
  smirk:    {eye: 1,    lid: 0.3,  brow: [3, 9],  tilt: [0, -0.1],     mouth: 'smirk'},
  sly:      {eye: 1,    lid: 0.5,  brow: [-3, 0], tilt: [0.25, 0.25], mouth: 'smirk'},
  smile:    {eye: 1,    lid: 0.08, brow: [3, 3],  tilt: [0, 0],        mouth: 'smile', blush: 0.3},
  laugh:    {eye: 1,    lid: 0,    arc: true, brow: [8, 8], tilt: [0, 0], mouth: 'laugh', blush: 0.4},
  surprise: {eye: 1.4,  lid: 0,    brow: [16, 16], tilt: [0, 0],       mouth: 'o'},
  sad:      {eye: 0.95, lid: 0.3,  brow: [2, 2],  tilt: [-0.35, -0.35], mouth: 'frown'},
  sing:     {eye: 1,    lid: 0,    arc: true, brow: [8, 8], tilt: [0, 0], mouth: 'o'},
  sleep:    {eye: 0,    lid: 1,    shut: true, brow: [0, 0], tilt: [0, 0], mouth: 'tiny'},
  focus:    {eye: 1,    lid: 0.4,  brow: [-5, -5], tilt: [0.3, 0.3],  mouth: 'flat'},
  shy:      {eye: 0.85, lid: 0.2,  brow: [4, 4],  tilt: [-0.15, -0.15], mouth: 'smile', blush: 0.75},
};

export const FACE_W = 512, FACE_H = 320;
const EYE_X = 92, EYE_Y = 168, BROW_Y = 124, MOUTH_Y = 232;

export type FaceParams = {expr: Expr; blink: number; talk: number; blush: boolean};

export const drawFace = (g: CanvasRenderingContext2D, p: FaceParams) => {
  const e = EX[p.expr];
  g.clearRect(0, 0, FACE_W, FACE_H);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.fillStyle = C.ink;
  const cx = FACE_W / 2;
  // blush
  const bl = (p.blush ? 0.32 : 0) + (e.blush ?? 0) * 0.6;
  if (bl > 0.01) {
    for (const s of [-1, 1]) {
      const gr = g.createRadialGradient(cx + s * 138, 214, 0, cx + s * 138, 214, 42);
      gr.addColorStop(0, `rgba(255,120,150,${bl})`); gr.addColorStop(1, 'rgba(255,120,150,0)');
      g.fillStyle = gr; g.fillRect(cx + s * 138 - 50, 160, 100, 100);
    }
  }
  g.fillStyle = C.ink;
  // eyes
  const open = e.shut ? 0 : e.eye * (1 - p.blink);
  for (const s of [-1, 1]) {
    const x = cx + s * EYE_X, i = s < 0 ? 0 : 1;
    if (e.arc || e.shut || open < 0.12) {
      g.lineWidth = 6.5; g.beginPath();
      if (e.arc) g.arc(x, EYE_Y + 6, 15, Math.PI * 1.1, Math.PI * 1.9); else { g.moveTo(x - 15, EYE_Y + 3); g.quadraticCurveTo(x, EYE_Y + (e.shut ? 12 : 6), x + 15, EYE_Y + 3); }
      g.stroke();
    } else {
      const ry = 12.5 * open * (1 - e.lid * 0.55);
      g.beginPath(); g.ellipse(x, EYE_Y + e.lid * 4, 11.5 * (e.eye > 1.2 ? 1.1 : 1), Math.max(2, ry), 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x + 3.5, EYE_Y + e.lid * 4 - ry * 0.3, 3.2, Math.max(1, ry * 0.25), 0, 0, Math.PI * 2); g.fill(); g.fillStyle = C.ink;
      if (e.lid > 0.05) { // heavy lid line
        g.lineWidth = 6; g.beginPath();
        const ly = EYE_Y + e.lid * 4 - ry + 2;
        g.moveTo(x - 17, ly + s * 0 + (s < 0 ? 1 : 0)); g.lineTo(x + 17, ly);
        g.stroke();
      }
    }
    // brow
    const by = BROW_Y - e.brow[i] * 1.4;
    g.lineWidth = 5.5; g.beginPath();
    const t = e.tilt[i] * 22; // + = inner end lowered (angry), - = inner end raised (sad)
    const ix = x - s * 20, ox = x + s * 20;
    g.moveTo(ix, by + t); g.lineTo(ox, by - t);
    g.stroke();
  }
  // mouth
  const talk = p.talk;
  g.lineWidth = 6; g.strokeStyle = C.ink;
  const my = MOUTH_Y;
  const openMouth = (w: number, h: number) => {
    g.fillStyle = '#3a1220'; g.beginPath(); g.ellipse(cx, my + h * 0.3, w, h, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#d65b78'; g.beginPath(); g.ellipse(cx, my + h * 0.75, w * 0.55, h * 0.38, 0, 0, Math.PI * 2); g.fill();
  };
  g.beginPath();
  switch (e.mouth) {
    case 'flat': if (talk > 0.08) { openMouth(15, 4 + talk * 16); } else { g.moveTo(cx - 16, my); g.lineTo(cx + 16, my); g.stroke(); } break;
    case 'tiny': if (talk > 0.08) { openMouth(11, 3 + talk * 14); } else { g.moveTo(cx - 9, my); g.quadraticCurveTo(cx, my + 3, cx + 9, my); g.stroke(); } break;
    case 'smile': if (talk > 0.08) { openMouth(20, 6 + talk * 15); } else { g.moveTo(cx - 28, my - 4); g.quadraticCurveTo(cx, my + 24, cx + 28, my - 4); g.stroke(); } break;
    case 'smirk': if (talk > 0.08) { openMouth(16, 4 + talk * 13); } else { g.moveTo(cx - 20, my + 3); g.quadraticCurveTo(cx + 5, my + 8, cx + 28, my - 8); g.stroke(); } break;
    case 'frown': g.moveTo(cx - 20, my + 8); g.quadraticCurveTo(cx, my - 10, cx + 20, my + 8); g.stroke(); break;
    case 'laugh': openMouth(26, 14 + talk * 6); break;
    case 'open': openMouth(18, 10 + talk * 10); break;
    case 'o': openMouth(11, 13 + talk * 4); break;
  }
};

const staticCache = new Map<string, CanvasTexture>();
export const makeFaceTexture = () => {
  const c = document.createElement('canvas');
  c.width = FACE_W; c.height = FACE_H;
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace; t.minFilter = LinearFilter; t.anisotropy = 8;
  return {canvas: c, tex: t, ctx: c.getContext('2d')!};
};
/** shared, never-animated face for background extras (1 texture upload total, not 1 per frame) */
export const staticFace = (expr: Expr, blush: boolean) => {
  const k = `${expr}${blush}`;
  let t = staticCache.get(k);
  if (!t) {
    const f = makeFaceTexture();
    drawFace(f.ctx, {expr, blink: 0, talk: 0, blush});
    f.tex.needsUpdate = true; t = f.tex; staticCache.set(k, t);
  }
  return t;
};
