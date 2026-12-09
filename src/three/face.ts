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

/** logical drawing space is 512x320; the canvas is 2x for crisp lines on close-ups */
export const FACE_W = 1024, FACE_H = 640, FS = 2;
const EYE_X = 88, EYE_Y = 170, BROW_Y = 112, MOUTH_Y = 238;

export type FaceParams = {expr: Expr; blink: number; talk: number; blush: boolean; /** v4 flat-hero line art: one heavy uniform line, fat oval eyes, lens mouth with teeth */ flat?: boolean};

/**
 * Source face language (measured on 960 px frames): tall black oval eyes with ONE white catch-light,
 * thin arched brows, a small open mouth with white teeth, NO blush on hero characters.
 * Line weight ~ 7 logical px (= ~5 px on a 1080p close-up).
 */
export const drawFace = (g: CanvasRenderingContext2D, p: FaceParams) => {
  const e = EX[p.expr];
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, FACE_W, FACE_H);
  g.setTransform(FS, 0, 0, FS, 0, 0);
  /* v4 flat: source features are ~2x larger relative to the head (eye 0.12x0.18 head-diameters, measured on S-02 @64 s) */
  if (p.flat) { g.translate(256, 200); g.scale(1.9, 1.9); g.translate(-256, -200); }
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.fillStyle = C.ink;
  const cx = 256;
  const LW = p.flat ? 1.3 : 1;            // v4: source face lines are as heavy as ~half the head ring
  const ES = p.flat ? 1.1 : 1;           // v4: source eyes are tall fat ovals
  const bl = (p.blush ? 0.1 : 0) + (e.blush ?? 0) * 0.25;
  if (bl > 0.01) {
    for (const s of [-1, 1]) {
      const gr = g.createRadialGradient(cx + s * 140, 222, 0, cx + s * 140, 222, 38);
      gr.addColorStop(0, `rgba(235,140,170,${bl})`); gr.addColorStop(1, 'rgba(235,140,170,0)');
      g.fillStyle = gr; g.fillRect(cx + s * 140 - 45, 170, 90, 100);
    }
  }
  g.fillStyle = C.ink;
  const open = e.shut ? 0 : e.eye * (1 - p.blink);
  for (const s of [-1, 1]) {
    const x = cx + s * EYE_X * (p.flat ? 0.68 : 1), i = s < 0 ? 0 : 1;
    if (e.arc || e.shut || open < 0.14) {
      g.lineWidth = 7.5 * LW; g.beginPath();
      if (e.arc) g.arc(x, EYE_Y + 8, 17, Math.PI * 1.08, Math.PI * 1.92);
      else { g.moveTo(x - 16, EYE_Y + 3); g.quadraticCurveTo(x, EYE_Y + (e.shut ? 13 : 7), x + 16, EYE_Y + 3); }
      g.stroke();
    } else {
      const rx = 12.5 * ES * (e.eye > 1.2 ? 1.12 : 1), ry = 19 * ES * open;
      g.save();
      if (e.lid > 0.05) { g.beginPath(); g.rect(x - 30, EYE_Y - ry + e.lid * ry * 1.25, 60, 80); g.clip(); } // heavy lid = clipped oval
      g.beginPath(); g.ellipse(x, EYE_Y, rx, Math.max(3, ry), 0, 0, Math.PI * 2); g.fill();
      g.restore();
      if (e.lid > 0.05) { g.lineWidth = 7 * LW; g.beginPath(); const ly = EYE_Y - ry + e.lid * ry * 1.25; g.moveTo(x - 18, ly + (s < 0 ? 1.5 : -1.5)); g.lineTo(x + 18, ly + (s < 0 ? -1.5 : 1.5)); g.stroke(); }
      else { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + 3.2, EYE_Y - ry * 0.36, 4.4, Math.max(2, ry * 0.2), 0, 0, Math.PI * 2); g.fill(); g.fillStyle = C.ink; }
    }
    const by = BROW_Y - e.brow[i] * 1.5;
    g.lineWidth = 6.5 * LW; g.beginPath();
    const t = e.tilt[i] * 22;
    const ix = x - s * 24, ox = x + s * 24;
    g.moveTo(ix, by + t + 3); g.quadraticCurveTo(x, by - 7 + (t - t) , ox, by - t + 3);
    g.stroke();
  }
  const talk = p.talk;
  g.lineWidth = 6.5 * LW; g.strokeStyle = C.ink;
  const my = MOUTH_Y;
  const openMouth = (w: number, h: number) => {
    if (p.flat) {   // v4: lens-shaped mouth (pointed corners) with white teeth + ink line, as in the source
      g.fillStyle = '#fbf9ff'; g.beginPath(); g.moveTo(cx - w * 1.15, my + h * 0.2);
      g.quadraticCurveTo(cx, my - h * 0.95, cx + w * 1.15, my + h * 0.2); g.quadraticCurveTo(cx, my + h * 1.9, cx - w * 1.15, my + h * 0.2); g.closePath(); g.fill(); g.stroke(); return;
    }
    g.fillStyle = '#fbf9ff'; g.beginPath(); g.ellipse(cx, my + h * 0.3, w, h, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.lineWidth = 4.5 * LW; g.beginPath(); g.moveTo(cx - w * 0.85, my + h * 0.05); g.lineTo(cx + w * 0.85, my + h * 0.05); g.stroke(); g.lineWidth = 6.5 * LW;
  };
  g.beginPath();
  switch (e.mouth) {
    case 'flat': if (talk > 0.08) { openMouth(16, 5 + talk * 16); } else { g.moveTo(cx - 17, my); g.lineTo(cx + 17, my); g.stroke(); } break;
    case 'tiny': if (talk > 0.08 || p.flat) { openMouth(13, 4 + Math.max(talk, 0.18) * 14); } else { g.moveTo(cx - 10, my); g.quadraticCurveTo(cx, my + 4, cx + 10, my); g.stroke(); } break;
    case 'smile': if (talk > 0.08) { openMouth(22, 7 + talk * 15); } else { g.moveTo(cx - 30, my - 4); g.quadraticCurveTo(cx, my + 26, cx + 30, my - 4); g.stroke(); } break;
    case 'smirk': if (talk > 0.08) { openMouth(18, 5 + talk * 13); } else { g.moveTo(cx - 22, my + 3); g.quadraticCurveTo(cx + 5, my + 9, cx + 30, my - 8); g.stroke(); } break;
    case 'frown': g.moveTo(cx - 22, my + 8); g.quadraticCurveTo(cx, my - 10, cx + 22, my + 8); g.stroke(); break;
    case 'laugh': openMouth(28, 15 + talk * 6); break;
    case 'open': openMouth(20, 11 + talk * 10); break;
    case 'o': openMouth(12, 14 + talk * 4); break;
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
export const staticFace = (expr: Expr, blush: boolean, flat = false) => {
  const k = `${expr}${blush}${flat}`;
  let t = staticCache.get(k);
  if (!t) {
    const f = makeFaceTexture();
    drawFace(f.ctx, {expr, blink: 0, talk: 0, blush, flat});
    f.tex.needsUpdate = true; t = f.tex; staticCache.set(k, t);
  }
  return t;
};
