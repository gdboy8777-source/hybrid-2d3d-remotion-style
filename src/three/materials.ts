import {
  BackSide, CapsuleGeometry, Color, DataTexture, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial,
  NearestFilter, RGBAFormat, ShaderMaterial, SphereGeometry, BufferGeometry, CanvasTexture, LinearFilter,
  SRGBColorSpace, RepeatWrapping, UnsignedByteType,
} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {C} from '../theme';

/* ---------- toon ramp: 4 soft cel bands ---------- */
const ramp = (() => {
  const d = new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]);
  const t = new DataTexture(d, 4, 1, RGBAFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const toonCache = new Map<string, MeshToonMaterial>();
/** cel-shaded material with an optional Fresnel rim-light (gold when a character stands near an orb) */
export const toon = (color: string, rim = 0, rimColor = '#ffc83a') => {
  const key = `${color}|${rim.toFixed(2)}|${rimColor}`;
  let m = toonCache.get(key);
  if (m) return m;
  m = new MeshToonMaterial({color, gradientMap: ramp});
  if (rim > 0) {
    const rc = new Color(rimColor);
    m.onBeforeCompile = (sh) => {
      sh.uniforms.rimColor = {value: rc};
      sh.uniforms.rimK = {value: rim};
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', 'uniform vec3 rimColor; uniform float rimK;\nvoid main() {')
        .replace(
          '#include <opaque_fragment>',
          `float fres = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 2.2);
           outgoingLight += rimColor * fres * rimK * 0.85;
           #include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => `rim-${rim.toFixed(2)}`;
  }
  toonCache.set(key, m);
  return m;
};

/* ---------- inverted-hull ink outline (world-space thickness, grows with distance a bit) ---------- */
export const outlineMat = (thick = 0.014, color = C.ink) =>
  new ShaderMaterial({
    side: BackSide,
    uniforms: {th: {value: thick}, col: {value: new Color(color)}},
    vertexShader: `uniform float th; void main(){
      vec4 mv = modelViewMatrix * vec4(position,1.0);
      float d = clamp(-mv.z * 0.28, 0.8, 2.6);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * th * d, 1.0); }`,
    fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }`,
  });
export const OUTLINE = outlineMat();
export const OUTLINE_THIN = outlineMat(0.008);

/* ---------- cached geometry ---------- */
const geoCache = new Map<string, BufferGeometry>();
const memo = <T extends BufferGeometry>(k: string, f: () => T): T => {
  let g = geoCache.get(k) as T | undefined;
  if (!g) { g = f(); geoCache.set(k, g); }
  return g;
};
export const G = {
  sphere: (r: number) => memo(`s${r}`, () => new SphereGeometry(r, 48, 32)),
  capsule: (r: number, len: number) => memo(`c${r}_${len}`, () => new CapsuleGeometry(r, len, 8, 20)),
  rbox: (w: number, h: number, d: number, r = 0.02) => memo(`b${w}_${h}_${d}_${r}`, () => new RoundedBoxGeometry(w, h, d, 3, r)),
};

/* ---------- environment (no outline, soft PBR-ish) ---------- */
const stdCache = new Map<string, MeshStandardMaterial>();
export const std = (color: string, rough = 0.9) => {
  const k = `${color}|${rough}`;
  let m = stdCache.get(k);
  if (!m) { m = new MeshStandardMaterial({color, roughness: rough, metalness: 0}); stdCache.set(k, m); }
  return m;
};
const glowCache = new Map<string, MeshBasicMaterial>();
/** emissive (values > 1 survive in the HDR target and feed the bloom) */
export const glow = (color: string, k = 2) => {
  const key = `${color}|${k}`;
  let m = glowCache.get(key);
  if (!m) {
    m = new MeshBasicMaterial({color: new Color(color).multiplyScalar(k), toneMapped: false});
    glowCache.set(key, m);
  }
  return m;
};

/* ---------- canvas textures ---------- */
export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.minFilter = LinearFilter;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};
export const gradTex = (stops: [number, string][], w = 4, h = 512, horizontal = false) =>
  canvasTex(w, h, (g) => {
    const gr = horizontal ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, c]) => gr.addColorStop(o, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
export const radialTex = (inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)') =>
  canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.55)')); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
