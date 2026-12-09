import {
  BackSide, CapsuleGeometry, Color, DataTexture, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial,
  NearestFilter, RGBAFormat, ShaderMaterial, SphereGeometry, BufferGeometry, CanvasTexture, LinearFilter,
  SRGBColorSpace, RepeatWrapping, UnsignedByteType, Vector2,
} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {C} from '../theme';

/* ---------- toon ramp: 4 SHALLOW cel bands (source heads are almost flat: shade band >= 50 % luminance) ---------- */
const ramp = (() => {
  const d = new Uint8Array([128, 128, 140, 255, 188, 188, 198, 255, 232, 232, 238, 255, 255, 255, 255, 255]);
  const t = new DataTexture(d, 4, 1, RGBAFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
})();

export const RAMP = ramp;
const toonCache = new Map<string, MeshToonMaterial>();
/** cel-shaded material with an optional Fresnel rim-light (gold when a character stands near an orb) */
export const toon = (color: string, rim = 0, rimColor = '#ffc83a') => {
  const key = `${color}|${rim.toFixed(2)}|${rimColor}`;
  let m = toonCache.get(key);
  if (m) return m;
  m = new MeshToonMaterial({color, gradientMap: ramp});
  const rc = new Color(rimColor);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = {value: rc};
    sh.uniforms.rimK = {value: rim};
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 rimColor; uniform float rimK;\nvoid main() {')
      .replace(
        '#include <opaque_fragment>',
        `// characters never exceed 0.94 -> orb point-lights can no longer blow the head out into the bloom (was the "peach glow" bug)
         outgoingLight = min(outgoingLight, vec3(0.94));
         float fres = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 4.0);
         outgoingLight += rimColor * smoothstep(0.55, 1.0, fres) * rimK * 0.9;   // thin gold edge only
         #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `toon-rim-${rim.toFixed(2)}`;
  toonCache.set(key, m);
  return m;
};

/* ---------- v4 FLAT HERO HEAD: hue-locked, 2-band, no pink drift ----------
 * Source heads (measured v3, S-02): near-flat lavender disc #ababb9 graded, shade band >= 80 % luminance, hue stays lavender even beside the gold orb.
 * v1-v3 used a cream toon sphere whose hue followed the lights (orb -> peach). Here the lit LUMINANCE is kept and the HUE is forced back to the head colour. */
const flatRamp = (() => {
  const d = new Uint8Array([214, 214, 226, 255, 255, 255, 255, 255]);
  const t = new DataTexture(d, 2, 1, RGBAFormat, UnsignedByteType);
  t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t;
})();
const flatCache = new Map<string, MeshToonMaterial>();
export const flatHead = (color: string, rim = 0, rimColor = '#ffc83a') => {
  const key = `${color}|${rim.toFixed(2)}|${rimColor}`;
  let m = flatCache.get(key);
  if (m) return m;
  m = new MeshToonMaterial({color, gradientMap: flatRamp});
  const base = new Color(color), bl = base.r * 0.299 + base.g * 0.587 + base.b * 0.114;
  const tint = new Color(base.r / bl, base.g / bl, base.b / bl), rc = new Color(rimColor);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.rimColor = {value: rc}; sh.uniforms.rimK = {value: rim}; sh.uniforms.flatTint = {value: tint};
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'uniform vec3 rimColor; uniform float rimK; uniform vec3 flatTint;\nvoid main() {')
      .replace('#include <opaque_fragment>', `float fl = dot(outgoingLight, vec3(0.299, 0.587, 0.114));
         outgoingLight = vec3(min(fl, 0.9)) * flatTint;                       // hue lock (kills the peach drift)
         float fres = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 4.0);
         outgoingLight += rimColor * smoothstep(0.55, 1.0, fres) * rimK * 0.9;
         #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `flat-head-${rim.toFixed(2)}`;
  flatCache.set(key, m);
  return m;
};

/* ---------- inverted-hull ink outline (world-space thickness, grows with distance a bit) ---------- */
/** shared with Post.tsx: drawing-buffer size, so outlines can be sized in *pixels* */
export const OUTLINE_RES = {value: new Vector2(1920, 944)};
/**
 * Inverted-hull ink line with SCREEN-SPACE width: world thickness projected to pixels, then clamped to [minPx,maxPx]
 * (source: ~1.5 px on far extras, ~3 px medium, ~10 px on a hero close-up @1080p; the old world-space hull gave hairlines).
 */
export const outlineMat = (thick = 0.021, color = C.ink, minPx = 1.8, maxPx = 20) =>
  new ShaderMaterial({
    side: BackSide,
    uniforms: {th: {value: thick}, col: {value: new Color(color)}, res: OUTLINE_RES, mn: {value: minPx}, mx: {value: maxPx}},
    vertexShader: `uniform float th; uniform vec2 res; uniform float mn; uniform float mx; void main(){
      mat4 mvm = modelViewMatrix;
      #ifdef USE_INSTANCING
      mvm = modelViewMatrix * instanceMatrix;
      #endif
      vec4 clip = projectionMatrix * mvm * vec4(position, 1.0);
      float pxPerM = projectionMatrix[1][1] * 944.0 * 0.5 / max(clip.w, 0.05);   // px per metre at the 944-px reference height
      float px = clamp(th * pxPerM, mn, mx) * (res.y / 944.0);
      vec3 nv = normalize(mat3(mvm) * normal);
      vec2 dir = normalize((projectionMatrix * vec4(nv, 0.0)).xy + 1e-5);
      clip.xy += dir * px * 2.0 / res * clip.w;
      gl_Position = clip; }`,
    fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col,1.0); }`,
  });
/** v3: measured on the source hero close-up: ring = 22-25 px @1920 = 3.6 % of head diameter, pure black (#000112). v2 was ~6 px and lifted-grey. */
export const INK_BLACK = '#030208';
export const OUTLINE = outlineMat(0.047, INK_BLACK, 2.5, 44);
export const OUTLINE_THIN = outlineMat(0.016, INK_BLACK, 1.8, 18);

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
