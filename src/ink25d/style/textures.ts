import * as THREE from 'three';
import {rng} from './util';

const cache = new Map<string, THREE.CanvasTexture>();

export function canvasTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, opts?: {repeat?: [number, number]; srgb?: boolean}) {
  const k = key;
  const hit = cache.get(k);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = opts?.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (opts?.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...opts.repeat); }
  cache.set(k, t);
  return t;
}

export const radialTex = (key: string, stops: Array<[number, string]>, size = 256) =>
  canvasTex('radial:' + key, size, size, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

export const vGradTex = (key: string, stops: Array<[number, string]>) =>
  canvasTex('vgrad:' + key, 4, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });

/** big window wall: bright lavender panes, dark mullions, soft sky gradient, faint reflection streaks */
export const windowTex = (key: string, cols: number, rows: number, top: string, bottom: string, glass = 0.5) =>
  canvasTex('win:' + key, 1024, 512, (g, w, h) => {
    g.fillStyle = '#2a2c42'; g.fillRect(0, 0, w, h);
    const pw = w / cols, ph = h / rows, m = 7;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const gr = g.createLinearGradient(0, j * ph, 0, (j + 1) * ph);
      gr.addColorStop(0, top); gr.addColorStop(1, bottom);
      g.fillStyle = gr; g.fillRect(i * pw + m, j * ph + m, pw - m * 2, ph - m * 2);
      g.fillStyle = `rgba(255,255,255,${0.12 * glass})`;
      g.beginPath(); g.moveTo(i * pw + m, (j + 1) * ph - m); g.lineTo(i * pw + pw * 0.55, j * ph + m); g.lineTo(i * pw + pw * 0.75, j * ph + m); g.lineTo(i * pw + m + pw * 0.2, (j + 1) * ph - m); g.fill();
    }
  });

export const lockerTex = (key: string, base: string) =>
  canvasTex('lock:' + key, 1024, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const n = 12, lw = w / n;
    for (let i = 0; i < n; i++) {
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(i * lw, 0, 5, h);
      g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(i * lw + 8, 10, lw - 18, h - 20);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (let v = 0; v < 4; v++) g.fillRect(i * lw + lw * 0.25, 28 + v * 9, lw * 0.5, 3);
      g.fillStyle = '#9aa3bf'; g.fillRect(i * lw + lw * 0.7, h * 0.52, 5, 26);
    }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, h * 0.5 - 2, w, 4);
  });

export const checkerTex = (key: string, a: string, b: string, n = 8) =>
  canvasTex('chk:' + key, 256, 256, (g, w, h) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect((i * w) / n, (j * h) / n, w / n + 1, h / n + 1); }
  });

/** painterly noise overlay so flat colours feel like gouache */
export const paintTex = (key: string, base: string, amp = 0.08) =>
  canvasTex('paint:' + key, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(7);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() * amp})`;
      g.fillRect(r() * w, r() * h, 3 + r() * 24, 2 + r() * 10);
    }
  });
