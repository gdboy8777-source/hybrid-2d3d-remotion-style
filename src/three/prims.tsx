import {useMemo} from 'react';
import {Color, Material, MeshBasicMaterial, Quaternion, Vector3, AdditiveBlending, DoubleSide, type Texture} from 'three';
import type {V3} from '../types';
import {std, glow, radialTex, gradTex} from './materials';

export const Box = ({p, s, color, rough = 0.9, mat, shadow = true, r = [0, 0, 0]}: {p: V3; s: V3; color?: string; rough?: number; mat?: Material; shadow?: boolean; r?: V3}) => (
  <mesh position={p} rotation={r} material={mat ?? std(color ?? '#888', rough)} castShadow={shadow} receiveShadow>
    <boxGeometry args={s} />
  </mesh>
);
export const Plane = ({p, s, r = [0, 0, 0], mat, color, rough = 0.9, receive = true}: {p: V3; s: [number, number]; r?: V3; mat?: Material; color?: string; rough?: number; receive?: boolean}) => (
  <mesh position={p} rotation={r} material={mat ?? std(color ?? '#888', rough)} receiveShadow={receive}>
    <planeGeometry args={s} />
  </mesh>
);
export const Cyl = ({p, r, h, color, mat, rot = [0, 0, 0], seg = 20}: {p: V3; r: number; h: number; color?: string; mat?: Material; rot?: V3; seg?: number}) => (
  <mesh position={p} rotation={rot} material={mat ?? std(color ?? '#777')} castShadow receiveShadow>
    <cylinderGeometry args={[r, r, h, seg]} />
  </mesh>
);
export const texMat = (t: Texture, k = 1, rough = 0.9) => {
  const m = new MeshBasicMaterial({map: t, toneMapped: false, color: new Color(k, k, k)});
  void rough;
  return m;
};

/** volumetric god-ray: two crossed additive gradient quads */
export const Shaft = ({from, dir, len = 8, w = 1.6, k = 0.16, color = '#ffe9c4'}: {from: V3; dir: V3; len?: number; w?: number; k?: number; color?: string}) => {
  const tex = useMemo(() => gradTex([[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]), []);
  const mat = useMemo(() => new MeshBasicMaterial({map: tex, color, transparent: true, opacity: k, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, toneMapped: false}), [tex, color, k]);
  const q = useMemo(() => new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...dir).normalize()), [dir]);
  const mid: V3 = [from[0] + (dir[0] * len) / 2, from[1] + (dir[1] * len) / 2, from[2] + (dir[2] * len) / 2];
  return (
    <group position={mid} quaternion={q}>
      <mesh material={mat}><planeGeometry args={[w, len]} /></mesh>
      <mesh material={mat} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[w, len]} /></mesh>
    </group>
  );
};

export const GlowDisc = ({p, s, color = '#ffd9a0', k = 1, r = [0, 0, 0]}: {p: V3; s: number; color?: string; k?: number; r?: V3}) => {
  const tex = useMemo(() => radialTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), []);
  const mat = useMemo(() => new MeshBasicMaterial({map: tex, color, transparent: true, opacity: k, blending: AdditiveBlending, depthWrite: false, toneMapped: false}), [tex, color, k]);
  return <mesh position={p} rotation={r} material={mat}><planeGeometry args={[s, s]} /></mesh>;
};
export {glow};
