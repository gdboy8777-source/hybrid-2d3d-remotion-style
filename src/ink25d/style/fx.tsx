import React, {useLayoutEffect, useMemo} from 'react';
import * as THREE from 'three';
import {radialTex, vGradTex} from './textures';
import {rng} from './util';
import {useStage} from './stageCtx';

/* ---------- Golden crush-orb (HDR core => bloom + bokeh ball under DOF) ---------- */
export interface OrbSpec {
  /** stopwatch start value in seconds (label is drawn in 2D overlay, tracked to this 3D point) */
  timer?: number;
  text?: string;
  size?: number;
  lift?: number;
  color?: [number, number, number];
  /** v6: false = glowing orb only (crowd bokeh). The source labels 1-3 timers per shot; 10 labels = unreadable clutter */
  label?: boolean;
}

export const Orb: React.FC<OrbSpec> = ({size = 1, color = [2.6, 1.9, 0.55]}) => {
  const {t} = useStage();
  const pulse = 1 + Math.sin(t * 4.2) * 0.07;
  const core = radialTex('orbcore', [[0, '#fffbe8'], [0.35, '#ffd96a'], [0.78, '#f7a817'], [0.86, 'rgba(247,168,23,0)'], [1, 'rgba(247,168,23,0)']]);
  const glow = radialTex('orbglow', [[0, 'rgba(255,200,70,0.85)'], [0.25, 'rgba(255,170,40,0.35)'], [0.6, 'rgba(255,140,20,0.08)'], [1, 'rgba(255,140,20,0)']]);
  return (
    <group>
      <sprite scale={[0.17 * size * pulse, 0.17 * size * pulse, 1]}>
        <spriteMaterial map={core} color={new THREE.Color(...color)} alphaTest={0.5} depthWrite toneMapped={false} />
      </sprite>
      <sprite scale={[1.1 * size * pulse, 1.1 * size * pulse, 1]}>
        <spriteMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

/* ---------- Floating dust / snow / fireflies ---------- */
export interface DustProps {
  count?: number;
  box: [number, number, number, number, number, number]; // x0,x1,y0,y1,z0,z1
  vel?: [number, number, number];
  size?: number;
  color?: string;
  seed?: number;
  opacity?: number;
}
export const Dust: React.FC<DustProps> = ({count = 160, box, vel = [0.02, 0.03, 0], size = 0.05, color = '#ffe6a8', seed = 1, opacity = 0.9}) => {
  const {t} = useStage();
  const base = useMemo(() => {
    const r = rng(seed * 977);
    return Array.from({length: count}, () => [r(), r(), r(), r() * 6.28, 0.4 + r()]);
  }, [count, seed]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), 1e4);
    return g;
  }, [count]);
  const tex = radialTex('dot', [[0, 'rgba(255,255,255,1)'], [0.7, 'rgba(255,255,255,1)'], [0.78, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,0)']], 64);
  useLayoutEffect(() => {
    const arr = geo.getAttribute('position') as THREE.BufferAttribute;
    const [x0, x1, y0, y1, z0, z1] = box;
    base.forEach((b, i) => {
      const fx = (((b[0] + (vel[0] * t) / (x1 - x0)) % 1) + 1) % 1;
      const fy = (((b[1] + (vel[1] * t) / (y1 - y0)) % 1) + 1) % 1;
      const fz = (((b[2] + (vel[2] * t) / (z1 - z0)) % 1) + 1) % 1;
      arr.setXYZ(i, x0 + fx * (x1 - x0) + Math.sin(t * b[4] + b[3]) * 0.06, y0 + fy * (y1 - y0), z0 + fz * (z1 - z0));
    });
    arr.needsUpdate = true;
  });
  return (
    <points geometry={geo} frustumCulled={false}>
      <pointsMaterial map={tex} color={color} size={size} sizeAttenuation transparent alphaTest={0.4} opacity={opacity} depthWrite toneMapped={false} />
    </points>
  );
};

/* ---------- Volumetric light shaft (additive cone) ---------- */
export const Shaft: React.FC<{from: [number, number, number]; to: [number, number, number]; r0?: number; r1?: number; opacity?: number; color?: string}> = ({from, to, r0 = 0.15, r1 = 1.6, opacity = 0.22, color = '#fff0d0'}) => {
  const f = new THREE.Vector3(...from);
  const tt = new THREE.Vector3(...to);
  const dir = tt.clone().sub(f);
  const len = dir.length();
  const mid = f.clone().add(tt).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.clone().normalize());
  const tex = vGradTex('shaft', [[0, 'rgba(255,255,255,0.95)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
  return (
    <mesh position={mid.toArray()} quaternion={q}>
      <cylinderGeometry args={[r0, r1, len, 40, 1, true]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  );
};

/* ---------- soft additive glow plane (floor pools, halos, window light spill) ---------- */
export const GlowPlane: React.FC<{pos: [number, number, number]; rot?: [number, number, number]; size: [number, number]; color?: string; opacity?: number}> = ({pos, rot = [-Math.PI / 2, 0, 0], size, color = '#ffe8b0', opacity = 0.5}) => {
  const tex = radialTex('soft', [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]);
  return (
    <mesh position={pos} rotation={rot}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};
