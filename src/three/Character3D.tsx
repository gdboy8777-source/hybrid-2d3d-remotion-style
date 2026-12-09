import {useMemo} from 'react';
import {Color, CylinderGeometry, DoubleSide, MeshBasicMaterial, MeshToonMaterial, SphereGeometry, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, ConeGeometry, BufferGeometry, Texture} from 'three';
import type {CastSpec, V3} from '../types';
import {C} from '../theme';
import {G, OUTLINE, OUTLINE_THIN, RAMP, toon, flatHead, radialTex} from './materials';
import {CAST, EXTRA_KEYS, type Look} from './cast';
import {drawFace, makeFaceTexture, staticFace} from './face';
import {clamp, hashStr, lerp, noise} from '../lib/math';

const R = 0.34;           // head radius
const HIP_Y = 0.62, SIT_DROP = 0.2;
type Arm = {x: number; z: number; e: number};
const POSES: Record<string, Arm> = {
  rest:   {x: 0.05, z: 0.16, e: -0.18},
  wave:   {x: -0.2, z: 2.55, e: -0.25},
  point:  {x: -1.5, z: 0.12, e: -0.05},
  hold:   {x: -2.9, z: 0.4,  e: -0.12},
  write:  {x: -0.95, z: -0.05, e: -1.35},
  cross:  {x: -0.45, z: -0.55, e: -2.1},
  pocket: {x: 0.25, z: 0.62, e: -1.15},
  clasp:  {x: -0.55, z: -0.1, e: -1.45},
  down:   {x: 0.0, z: 0.1, e: 0},
};

/** world position of a character at normalised shot time u (shared with 2D overlays) */
export const castPos = (c: CastSpec, u: number): V3 =>
  c.walk ? [lerp(c.pos[0], c.walk[0], u), lerp(c.pos[1], c.walk[1], u), lerp(c.pos[2], c.walk[2], u)] : c.pos;
export const orbPos = (c: CastSpec, u: number, f: number): V3 => {
  const p = castPos(c, u), s = c.scale ?? 1;
  return [p[0], p[1] + (1.32 + R + 0.42 + (c.sit ? -SIT_DROP : 0)) * s + Math.sin(f * 0.075) * 0.018, p[2]];
};

const partial = (r: number, ws: number, wl: number, ts: number, tl: number) => new SphereGeometry(r, 40, 24, ws, wl, ts, tl);
const hairGeo = new Map<string, BufferGeometry>();
const hg = (k: string, f: () => BufferGeometry) => { let g = hairGeo.get(k); if (!g) { g = f(); hairGeo.set(k, g); } return g; };

type PartProps = {geo: BufferGeometry; color: string; p?: V3; r?: V3; s?: V3; rim?: number; line?: 'thick' | 'thin' | 'none'; cast?: boolean};
const Part = ({geo, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], rim = 0, line = 'thick', cast = true}: PartProps) => (
  <group position={p} rotation={r} scale={s}>
    <mesh geometry={geo} material={toon(color, rim)} castShadow={cast} />
    {line !== 'none' && <mesh geometry={geo} material={line === 'thin' ? OUTLINE_THIN : OUTLINE} />}
  </group>
);

const shadowTex = radialTex('rgba(0,0,0,0.9)', 'rgba(0,0,0,0)');
const shadowMat = new MeshBasicMaterial({map: shadowTex, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false});

const Hair = ({look, rim, flat}: {look: Look; rim: number; flat?: boolean}) => {
  const c = look.hairColor;
  /* v4 flat: the cap hugs the head (r 1.015, not 1.05) and has NO hull of its own, so the head's single ink ring wraps head+hair (v3 §3.3 'hood seam') */
  const cap = (rr: number, tl: number, tilt: number, scale: V3 = [1, 1, 1]) => (
    <Part geo={hg(`cap${rr}_${tl}`, () => partial(R * (flat ? Math.min(rr, 1.015) : rr), 0, Math.PI * 2, 0, tl))} color={c} r={[tilt, 0, 0]} s={scale} rim={rim} line={flat ? 'none' : 'thin'} />
  );
  switch (look.hair) {
    case 'curl': {
      const g = hg('curl', () => new TubeGeometry(new CatmullRomCurve3([new Vector3(0, R * 0.97, 0), new Vector3(0, R + 0.09, 0), new Vector3(0.05, R + 0.16, 0), new Vector3(0.12, R + 0.17, 0), new Vector3(0.14, R + 0.12, 0), new Vector3(0.09, R + 0.1, 0)]), 24, 0.012, 8));
      return <mesh geometry={g} material={toon(C.ink)} />;
    }
    case 'bun': return (<>
      {cap(1.05, 1.5, -0.5)}
      <Part geo={G.sphere(R * 0.34)} color={c} p={[0.02, R * 0.88, -R * 0.78]} rim={rim} line="thin" />
      {look.pencil && <mesh position={[0.02, R * 0.95, -R * 0.78]} rotation={[0, 0, -1.0]} geometry={hg('pen', () => new CylinderGeometry(0.012, 0.012, 0.34, 8))} material={toon('#f2c230')} />}
    </>);
    case 'long': return (<>
      {cap(1.06, 1.55, -0.42)}
      <Part geo={G.sphere(R * 0.98)} color={c} p={[0, -R * 0.4, -R * 0.52]} s={[1.02, 1.5, 0.58]} rim={rim} line="thin" />
      <Part geo={G.capsule(0.07, 0.34)} color={c} p={[-R * 0.93, -R * 0.45, R * 0.02]} rim={rim} line="thin" />
      <Part geo={G.capsule(0.07, 0.34)} color={c} p={[R * 0.93, -R * 0.45, R * 0.02]} rim={rim} line="thin" />
    </>);
    case 'short': return (<>{cap(1.05, 1.42, -0.32)}<Part geo={G.sphere(R * 0.3)} color={c} p={[R * 0.3, R * 0.72, R * 0.45]} s={[1.5, 0.7, 1]} line="thin" /></>);
    case 'bob': return (<>{cap(1.06, 1.5, -0.4)}<Part geo={G.sphere(R * 0.98)} color={c} p={[0, -R * 0.22, -R * 0.4]} s={[1.08, 1.0, 0.7]} line="thin" /></>);
    case 'pony': return (<>{cap(1.05, 1.5, -0.45)}<Part geo={G.capsule(0.07, 0.3)} color={c} p={[0.02, R * 0.4, -R * 1.12]} r={[0.3, 0, 0]} line="thin" /></>);
    case 'spiky': return (<>{cap(1.04, 1.25, -0.2)}
      {[-0.25, 0, 0.25, 0.5, -0.5].map((a, i) => <Part key={i} geo={hg('cone', () => new ConeGeometry(0.075, 0.2, 12))} color={c} p={[Math.sin(a) * R * 0.85, R * (0.88 + 0.05 * (i % 2)), 0.02]} r={[0, 0, -a * 1.2]} line="thin" />)}</>);
    case 'hijab': return (
      <Part geo={hg('hijab', () => partial(R * 1.13, Math.PI / 2 + 0.98, Math.PI * 2 - 1.96, 0, Math.PI * 0.72))} color={c} p={[0, -0.02, -0.01]} rim={rim} line="thin" />
    );
    default: return null;
  }
};

export type Char3DProps = {c: CastSpec; f: number; u: number; seed: number};

export const Character3D = ({c, f, u, seed}: Char3DProps) => {
  const look = CAST[c.who] ?? CAST.you;
  const lo = !!c.lo;
  const rim = c.rim ?? 0;
  const sc = c.scale ?? 1;
  const pos = castPos(c, u);
  const sd = seed + hashStr(c.who) % 97;
  const sit = !!c.sit;
  const walking = !!c.walk;
  const expr = c.expr ?? 'neutral';
  const skin = look.skin ?? C.skin;
  const flat = (c.style ?? 'flat') === 'flat';
  const headSkin = flat ? C.skin : skin;   // v4: every source head is the same lavender-white disc

  /* --- face texture: live canvas for hero characters, shared static for extras --- */
  const face = useMemo(() => (lo ? null : makeFaceTexture()), [lo]);
  let faceTex: Texture;
  if (lo) faceTex = staticFace(expr === 'sleep' ? 'neutral' : expr, !!look.blush, flat);
  else {
    const period = 96 + (sd % 40);
    const bph = (f + sd * 7) % period;
    const blink = bph < 5 ? Math.sin((bph / 5) * Math.PI) : 0;
    const talk = c.talk ? clamp(Math.abs(Math.sin(f * 0.62 + sd)) * (0.55 + 0.45 * Math.abs(Math.sin(f * 0.21))), 0, 1) : 0;
    drawFace(face!.ctx, {expr, blink, talk, blush: !!look.blush, flat});
    face!.tex.needsUpdate = true;
    faceTex = face!.tex;
  }
  const faceMat = useMemo(() => {
    const m = new MeshToonMaterial({map: faceTex, transparent: true, gradientMap: RAMP, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2});
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, vec3(0.94));\n#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'face-clamp';
    return m;
  }, [faceTex]);
  const faceGeo = useMemo(() => hg('face', () => new SphereGeometry(R * 1.006, 56, 32, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.7, 1.4)), []);

  /* --- idle / walk motion --- */
  const k = f / 30;
  const sway = noise(k * 0.6, sd) * 0.04;
  const breath = 1 + Math.sin(f * 0.07 + sd) * 0.012;
  const wph = f * 0.28;
  const bob = walking ? Math.abs(Math.sin(wph)) * 0.035 : Math.sin(f * 0.07 + sd) * 0.004;
  const hy = (c.headYaw ?? 0) + noise(k * 0.5, sd + 3) * 0.07;
  const hp = (c.headPitch ?? 0) + noise(k * 0.55, sd + 5) * 0.04 + (expr === 'sleep' ? 0.35 : 0);
  const [pl, pr] = Array.isArray(c.pose) ? c.pose : [c.pose ?? 'rest', c.pose ?? 'rest'];

  const arm = (side: -1 | 1, name: string) => {
    let a = POSES[name] ?? POSES.rest;
    let x = a.x, z = a.z, e = a.e;
    if (walking && (name === 'rest' || name === 'down')) x += Math.sin(wph + (side > 0 ? 0 : Math.PI)) * 0.5;
    if (name === 'wave') z += Math.sin(f * 0.1) * 0.08;
    const wob = name === 'wave' ? Math.sin(f * 0.34) * 0.55 : 0;
    if (name === 'write') e += Math.sin(f * 0.5) * 0.04;
    const col = look.topColor;
    return (
      <group key={side} position={[side * 0.2, 1.06, 0]} rotation={[x, 0, side * z]}>
        <Part geo={G.sphere(0.04)} color={col} line="thin" rim={rim} />
        <Part geo={G.capsule(0.03, 0.17)} color={col} p={[0, -0.12, 0]} rim={rim} line="thin" />
        <group position={[0, -0.23, 0]} rotation={[e, 0, side * wob]}>
          <Part geo={G.capsule(0.027, 0.17)} color={col} p={[0, -0.12, 0]} rim={rim} line="thin" />
          <Part geo={G.sphere(0.05)} color={skin} p={[0, -0.28, 0]} rim={rim} line="thin" />
        </group>
      </group>
    );
  };
  const leg = (side: -1 | 1) => {
    const ph = walking ? Math.sin(wph + (side > 0 ? 0 : Math.PI)) * 0.55 : 0;
    const hipRx = sit ? -Math.PI / 2 + 0.04 : ph;
    const kneeRx = sit ? Math.PI / 2 - 0.04 : Math.max(0, -ph) * 0.9;
    return (
      <group key={side} position={[side * 0.095, HIP_Y, 0]} rotation={[hipRx, 0, 0]}>
        <Part geo={G.capsule(0.042, 0.22)} color={look.pants} p={[0, -0.16, 0]} line="thin" />
        <group position={[0, -0.31, 0]} rotation={[kneeRx, 0, 0]}>
          <Part geo={G.capsule(0.038, 0.2)} color={look.pants} p={[0, -0.14, 0]} line="thin" />
          <Part geo={G.rbox(0.11, 0.07, 0.19, 0.03)} color={look.shoes ?? '#e8e4f1'} p={[0, -0.3, 0.04]} line="thin" />
        </group>
      </group>
    );
  };

  const sitDrop = sit ? -SIT_DROP : 0;
  return (
    <group position={[pos[0], pos[1], pos[2]]} rotation={[0, c.ry ?? 0, 0]} scale={sc}>
      {/* contact shadow stays on the floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} scale={[0.9, 0.9, 1]} material={shadowMat}><planeGeometry args={[1, 1]} /></mesh>
      <group position={[0, bob + sitDrop * 0, 0]} rotation={[0, sway, 0]}>
        {!lo && (<>{leg(-1)}{leg(1)}</>)}
        {lo && !sit && (<>{leg(-1)}{leg(1)}</>)}
        <group position={[0, sitDrop, 0]}>
          {/* torso */}
          <group position={[0, 0.9, 0]} scale={[1.08, breath, 0.82]}>
            <Part geo={G.capsule(0.14, 0.2)} color={look.topColor} rim={rim} />
          </group>
          {look.top === 'hoodie' && (<>
            <Part geo={G.rbox(0.24, 0.1, 0.05, 0.02)} color={C.ink} p={[0, 0.78, 0.16]} line="none" />
            <mesh position={[-0.05, 0.99, 0.15]} geometry={G.capsule(0.008, 0.1)} material={toon('#f4f2ee')} />
            <mesh position={[0.05, 0.99, 0.15]} geometry={G.capsule(0.008, 0.1)} material={toon('#f4f2ee')} />
          </>)}
          {look.top === 'jacket' && look.inner && <Part geo={G.rbox(0.13, 0.4, 0.04, 0.015)} color={look.inner} p={[0, 0.93, 0.14]} line="none" />}
          {look.backpack && (<>
            <Part geo={G.rbox(0.3, 0.38, 0.14, 0.05)} color="#2e3350" p={[0, 0.9, -0.17]} />
            <mesh position={[-0.11, 0.98, 0.1]} rotation={[0.1, 0, 0.05]} geometry={G.capsule(0.015, 0.34)} material={toon('#1d2038')} />
            <mesh position={[0.11, 0.98, 0.1]} rotation={[0.1, 0, -0.05]} geometry={G.capsule(0.015, 0.34)} material={toon('#1d2038')} />
          </>)}
          {!lo && (<>{arm(-1, pl)}{arm(1, pr)}</>)}
          {/* head */}
          <group position={[0, 1.32, 0]} rotation={[hp, hy, 0]} scale={look.hs ?? 1}>
            {flat ? (
              <group scale={[1, 1.03, 0.96]}>
                <mesh geometry={G.sphere(R)} material={flatHead(headSkin, rim)} castShadow />
                <mesh geometry={G.sphere(R)} material={OUTLINE} />
              </group>
            ) : (<>
              <Part geo={G.sphere(R)} color={skin} s={[1, 1.03, 0.96]} rim={rim} />
            </>)}
            <mesh geometry={faceGeo} material={faceMat} scale={[1, 1.03, 0.96]} renderOrder={5} />
            {!flat && (<>
              <Part geo={G.sphere(R * 0.17)} color={skin} p={[-R * 0.99, -0.02, 0]} line="thin" rim={rim} />
              <Part geo={G.sphere(R * 0.17)} color={skin} p={[R * 0.99, -0.02, 0]} line="thin" rim={rim} />
            </>)}
            <Hair look={look} rim={rim} flat={flat} />
            {look.glasses && [-1, 1].map((s) => (
              <mesh key={s} position={[s * R * 0.36, 0.015, R * 0.945]} geometry={hg('gl', () => new TorusGeometry(0.075, 0.007, 8, 28))} material={toon(C.ink)} />
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};

export const extraLook = (i: number) => EXTRA_KEYS[i % EXTRA_KEYS.length];
export {Color, DoubleSide};
