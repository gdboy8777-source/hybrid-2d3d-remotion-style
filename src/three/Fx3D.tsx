import {useMemo} from 'react';
import {AdditiveBlending, Color, MeshBasicMaterial, PointsMaterial, SpriteMaterial} from 'three';
import type {V3} from '../types';
import {C} from '../theme';
import {radialTex} from './materials';
import {rng} from '../lib/math';

export const Orb3D = ({p, size = 1, light = true, f}: {p: V3; size?: number; light?: boolean; f: number}) => {
  const tex = useMemo(() => radialTex('rgba(255,225,130,1)', 'rgba(255,170,30,0)'), []);
  const spr = useMemo(() => new SpriteMaterial({map: tex, blending: AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.95}), [tex]);
  const pulse = 1 + Math.sin(f * 0.14) * 0.07;
  const core = useMemo(() => new MeshBasicMaterial({color: new Color(C.goldHot).multiplyScalar(2.6), toneMapped: false}), []);
  return (
    <group position={p}>
      <sprite material={spr} scale={[0.5 * size * pulse, 0.5 * size * pulse, 1]} />
      <sprite material={spr} scale={[0.2 * size, 0.2 * size, 1]} />
      <mesh material={core}><sphereGeometry args={[0.032 * size, 20, 14]} /></mesh>
      {light && <pointLight color="#ffb830" intensity={0.55 * size} distance={3.2} decay={1.6} />}
    </group>
  );
};

/** drifting dust / pollen motes (deterministic: seeded + frame-driven) */
export const Dust = ({f, n = 90, center, spread = [6, 3, 6], color = '#fff3d6', size = 0.05, opacity = 0.5, seed = 7}: {f: number; n?: number; center: V3; spread?: V3; color?: string; size?: number; opacity?: number; seed?: number}) => {
  const base = useMemo(() => {
    const r = rng(seed);
    return Array.from({length: n}, () => [r() - 0.5, r(), r() - 0.5, r() * 6.28, 0.3 + r() * 0.7]);
  }, [n, seed]);
  const pos = new Float32Array(n * 3);
  base.forEach((b, i) => {
    pos[i * 3] = center[0] + b[0] * spread[0] + Math.sin(f * 0.012 * b[4] + b[3]) * 0.35;
    pos[i * 3 + 1] = center[1] + (((b[1] + f * 0.0012 * b[4]) % 1) - 0.1) * spread[1];
    pos[i * 3 + 2] = center[2] + b[2] * spread[2] + Math.cos(f * 0.01 * b[4] + b[3]) * 0.3;
  });
  const tex = useMemo(() => radialTex(), []);
  const mat = useMemo(() => new PointsMaterial({map: tex, size, color, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, toneMapped: false}), [tex, size, color, opacity]);
  return <points material={mat}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry></points>;
};

export const Snow = ({f, n = 260, center, spread = [14, 8, 14], size = 0.07, fall = 0.012, seed = 3}: {f: number; n?: number; center: V3; spread?: V3; size?: number; fall?: number; seed?: number}) => {
  const base = useMemo(() => { const r = rng(seed); return Array.from({length: n}, () => [r() - 0.5, r(), r() - 0.5, r() * 6.28, 0.5 + r()]); }, [n, seed]);
  const pos = new Float32Array(n * 3);
  base.forEach((b, i) => {
    pos[i * 3] = center[0] + b[0] * spread[0] + Math.sin(f * 0.02 + b[3]) * 0.3;
    pos[i * 3 + 1] = center[1] + (1 - (((b[1] + f * fall * b[4] * 0.2) % 1))) * spread[1];
    pos[i * 3 + 2] = center[2] + b[2] * spread[2];
  });
  const tex = useMemo(() => radialTex(), []);
  const mat = useMemo(() => new PointsMaterial({map: tex, size, color: '#eaf0ff', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false}), [tex, size]);
  return <points material={mat}><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry></points>;
};

export const Rain = ({f, n = 500, center, spread = [16, 9, 16]}: {f: number; n?: number; center: V3; spread?: V3}) => {
  const base = useMemo(() => { const r = rng(11); return Array.from({length: n}, () => [r() - 0.5, r(), r() - 0.5, 0.8 + r() * 0.6]); }, [n]);
  const pos = new Float32Array(n * 6);
  base.forEach((b, i) => {
    const y = center[1] + (1 - ((b[1] + f * 0.035 * b[3]) % 1)) * spread[1];
    const x = center[0] + b[0] * spread[0], z = center[2] + b[2] * spread[2];
    pos.set([x, y, z, x - 0.04, y + 0.34, z], i * 6);
  });
  return <lineSegments><bufferGeometry><bufferAttribute attach="attributes-position" args={[pos, 3]} /></bufferGeometry><lineBasicMaterial color="#c4ccff" transparent opacity={0.4} toneMapped={false} /></lineSegments>;
};
