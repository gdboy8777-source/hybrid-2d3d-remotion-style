/**
 * Real 3D sets (low-poly volumes + painted canvas textures + light pools).
 * Units = metres, floor at y=0, camera normally sits at +z looking toward -z.
 */
import React from 'react';
import * as THREE from 'three';
import {Grade, DEFAULT_GRADE} from '../Post';
import {LightFx} from '../characterCanvas';
import {GlowPlane, Shaft, Dust} from '../fx';
import {checkerTex, lockerTex, radialTex, vGradTex, windowTex} from '../textures';
import {useStage} from '../stageCtx';

type V = [number, number, number];

export const Box: React.FC<{p: V; s: V; c: string; rot?: V; map?: THREE.Texture; unlit?: boolean; mul?: number}> = ({p, s, c, rot, map, unlit, mul = 1}) => (
  <mesh position={p} rotation={rot}>
    <boxGeometry args={s} />
    {unlit ? <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(mul)} map={map} toneMapped={false} /> : <meshLambertMaterial color={c} map={map} />}
  </mesh>
);
const Plane: React.FC<{p: V; s: [number, number]; c?: string; rot?: V; map?: THREE.Texture; unlit?: boolean; mul?: number}> = ({p, s, c = '#ffffff', rot, map, unlit, mul = 1}) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    {unlit ? <meshBasicMaterial color={new THREE.Color(c).multiplyScalar(mul)} map={map} toneMapped={false} side={THREE.DoubleSide} /> : <meshLambertMaterial color={c} map={map} side={THREE.DoubleSide} />}
  </mesh>
);
const FLOOR: V = [-Math.PI / 2, 0, 0];

const Lamp: React.FC<{p: V; r?: number}> = ({p, r = 0.42}) => (
  <group position={p}>
    <mesh position={[0, 2, 0]}><cylinderGeometry args={[0.012, 0.012, 4, 6]} /><meshBasicMaterial color="#15151f" /></mesh>
    <mesh><cylinderGeometry args={[r * 0.35, r, 0.3, 24, 1, true]} /><meshLambertMaterial color="#1f1f30" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[r * 0.8, 24]} /><meshBasicMaterial color={new THREE.Color('#ffd89a').multiplyScalar(2.2)} toneMapped={false} /></mesh>
  </group>
);

/* ===================== CAFETERIA ===================== */
const Cafeteria: React.FC = () => {
  const win = windowTex('cafe', 9, 3, '#e4e9ff', '#aeb8ea');
  const floor = checkerTex('cafe-floor', '#7a7ea6', '#6d7199', 12);
  floor.repeat.set(14, 14); floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  const cols = [-4.4, -1.45, 1.45, 4.4];
  return (
    <group>
      <hemisphereLight args={['#c4c9ee', '#3e4068', 2.1]} />
      <directionalLight position={[-4, 6, 6]} intensity={0.9} color="#fff0d8" />
      <pointLight position={[0, 4, -3]} color="#ffd9a0" intensity={30} distance={16} decay={2} />
      <Plane p={[0, 0, -4]} s={[44, 44]} rot={FLOOR} map={floor} />
      <Plane p={[0, 3.2, -13]} s={[40, 6.4]} map={win} unlit mul={1.18} />
      <Box p={[0, 0.25, -12.95]} s={[40, 0.5, 0.1]} c="#4d5073" />
      <Plane p={[0, 8.8, -3]} s={[44, 44]} c="#2e3048" rot={[Math.PI / 2, 0, 0]} />
      <Box p={[0, 7.7, -12.95]} s={[40, 2.7, 0.1]} c="#2f3150" />
      <Plane p={[-14, 4.4, -3]} s={[40, 9]} c="#3a3d5d" rot={[0, Math.PI / 2, 0]} />
      <Plane p={[14, 4.4, -3]} s={[40, 9]} c="#3a3d5d" rot={[0, -Math.PI / 2, 0]} />
      <Box p={[7.2, 1.1, -12.85]} s={[1.5, 2.2, 0.12]} c="#6b4a42" />
      <Box p={[7.2, 1.1, -12.78]} s={[1.3, 2.0, 0.05]} c="#7d5a50" />
      {[0, 1, 2].map((i) => (
        <Box key={i} p={[3.6 + i * 1.5, 3.7, -12.85]} s={[1.35, 0.7, 0.08]} c="#14141f" />
      ))}
      {cols.map((x) => (
        <group key={x}>
          <Box p={[x, 0.74, -5.5]} s={[1.25, 0.07, 15]} c="#efedfb" />
          <Box p={[x, 0.38, -5.5]} s={[0.5, 0.7, 15]} c="#8d8fb4" />
          {Array.from({length: 11}, (_, i) => (
            <React.Fragment key={i}>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[x + sd * 0.95, 0.22, 1.5 - i * 1.4]}>
                  <cylinderGeometry args={[0.2, 0.17, 0.44, 14]} />
                  <meshLambertMaterial color="#7a56a6" />
                </mesh>
              ))}
            </React.Fragment>
          ))}
        </group>
      ))}
      {[[-3, -2], [3, -2], [-3, -7], [3, -7], [0, -10]].map(([x, z], i) => (
        <Lamp key={i} p={[x, 4.5, z]} />
      ))}
      <GlowPlane pos={[0, 0.02, -4]} size={[14, 14]} color="#ffe2b0" opacity={0.18} />
      <Dust box={[-8, 8, 0.5, 4.8, -10, 4]} count={90} size={0.045} vel={[0.01, 0.025, 0]} seed={3} />
    </group>
  );
};

/* ===================== HALLWAY (lockers + window wall) ===================== */
const Hallway: React.FC = () => {
  const lock = lockerTex('hall', '#4a5882');
  lock.wrapS = THREE.RepeatWrapping; lock.repeat.set(4, 1);
  const win = windowTex('hall', 6, 2, '#f1d6ea', '#bfa6dc', 1);
  win.wrapS = THREE.RepeatWrapping; win.repeat.set(3, 1);
  const floor = checkerTex('hall-floor', '#60648a', '#575b80', 4);
  floor.wrapS = floor.wrapT = THREE.RepeatWrapping; floor.repeat.set(2, 14);
  return (
    <group>
      <hemisphereLight args={['#b9bfe6', '#34365a', 1.7]} />
      <pointLight position={[0, 2.8, -2]} color="#ffeccc" intensity={14} distance={12} decay={2} />
      <pointLight position={[0, 2.8, -9]} color="#ffeccc" intensity={14} distance={12} decay={2} />
      <Plane p={[0, 0, -8]} s={[4.4, 40]} rot={FLOOR} map={floor} />
      <Plane p={[0, 3.2, -8]} s={[4.4, 40]} c="#3a3c58" rot={[Math.PI / 2, 0, 0]} />
      <Plane p={[-2.2, 1.6, -8]} s={[40, 3.2]} rot={[0, Math.PI / 2, 0]} map={lock} />
      <Plane p={[2.2, 1.6, -8]} s={[40, 3.2]} rot={[0, -Math.PI / 2, 0]} map={win} unlit mul={1.1} />
      <Plane p={[0, 1.6, -25]} s={[4.4, 3.2]} c="#8b92c4" unlit mul={1.1} />
      {Array.from({length: 7}, (_, i) => (
        <Plane key={i} p={[0, 3.18, -1 - i * 3]} s={[0.7, 1.7]} rot={[Math.PI / 2, 0, 0]} c="#fff4dc" unlit mul={1.5} />
      ))}
      {Array.from({length: 6}, (_, i) => (
        <GlowPlane key={i} pos={[-0.6, 0.02, -2 - i * 4.2]} size={[2.6, 4]} color="#e8b8e8" opacity={0.28} />
      ))}
      <Dust box={[-2, 2, 0.3, 3, -14, 4]} count={70} size={0.04} vel={[0.01, 0.02, 0.05]} seed={5} />
    </group>
  );
};

/* ===================== BUS INTERIOR (night / snow) ===================== */
const Bus: React.FC = () => {
  const {t} = useStage();
  const night = vGradTex('bus-night', [[0, '#232a57'], [1, '#3c3560']]);
  const seatC = '#3f8056';
  return (
    <group>
      <hemisphereLight args={['#aab6e6', '#2c3452', 1.5]} />
      <pointLight position={[0, 2.1, 1]} color="#ffe9c4" intensity={9} distance={9} decay={2} />
      <pointLight position={[0, 2.1, -3]} color="#ffe9c4" intensity={9} distance={9} decay={2} />
      <Plane p={[0, 0, -8]} s={[2.9, 30]} rot={FLOOR} c="#4b4f6e" />
      <Plane p={[0, 2.5, -8]} s={[2.9, 30]} rot={[Math.PI / 2, 0, 0]} c="#aab0cf" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Plane p={[s * 1.45, 1.25, -8]} s={[30, 2.5]} rot={[0, -s * Math.PI / 2, 0]} c="#454a6c" />
          {/* window glass showing the night outside */}
          <Plane p={[s * 1.44, 1.5, -8]} s={[30, 1.15]} rot={[0, -s * Math.PI / 2, 0]} map={night} unlit mul={0.95} />
          {/* window frames */}
          {Array.from({length: 10}, (_, i) => (
            <Box key={i} p={[s * 1.43, 1.5, 3 - i * 1.55]} s={[0.07, 1.25, 0.08]} c="#262a40" />
          ))}
          <Box p={[s * 1.43, 2.1, -8]} s={[0.07, 0.07, 30]} c="#262a40" />
          <Box p={[s * 1.43, 0.9, -8]} s={[0.07, 0.07, 30]} c="#262a40" />
          {/* seat rows */}
          {Array.from({length: 9}, (_, i) => (
            <group key={i} position={[s * 0.85, 0, 2.2 - i * 1.55]}>
              <Box p={[0, 0.42, 0]} s={[0.78, 0.14, 0.72]} c={seatC} />
              <Box p={[0, 0.88, s * 0.36 + 0.18]} s={[0.78, 0.9, 0.13]} c="#356f4a" />
              <Box p={[0, 0.2, 0]} s={[0.1, 0.4, 0.1]} c="#2b2f48" />
            </group>
          ))}
          <mesh position={[s * 0.5, 2.15, -8]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 30, 8]} /><meshLambertMaterial color="#c8cde6" /></mesh>
        </group>
      ))}
      {Array.from({length: 7}, (_, i) => (
        <Plane key={i} p={[0, 2.49, 1 - i * 2.6]} s={[0.35, 1.6]} rot={[Math.PI / 2, 0, 0]} c="#fff1cf" unlit mul={1.6} />
      ))}
      {/* passing street lamps outside (motion cue) */}
      {[-1, 1].map((s) =>
        Array.from({length: 6}, (_, i) => {
          const z = ((((3 - i * 5 + t * (s > 0 ? 7 : 6)) % 30) + 30) % 30) - 22;
          return (
            <sprite key={i + '_' + s} position={[s * 4, 1.8 + (i % 3) * 0.2, z]} scale={[0.9, 0.9, 1]}>
              <spriteMaterial map={radialTex('lampg', [[0, 'rgba(255,214,150,1)'], [0.3, 'rgba(255,190,100,0.45)'], [1, 'rgba(255,170,80,0)']])} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </sprite>
          );
        }),
      )}
      <Dust box={[1.55, 5.5, 0, 4, -14, 4]} count={90} size={0.05} color="#ffffff" vel={[-0.2, -0.5, 1.8]} seed={8} opacity={0.85} />
      <Dust box={[-5.5, -1.55, 0, 4, -14, 4]} count={90} size={0.05} color="#ffffff" vel={[0.2, -0.5, 1.8]} seed={9} opacity={0.85} />
    </group>
  );
};

/* ===================== STAGE VOID (single spotlight) ===================== */
const StageVoid: React.FC = () => (
  <group>
    {/* v5 [measured]: source stage = deep navy-violet (V≈0.2, hue ~240°) with a WHITE-GREY spot disc (6:40, 7:10, 11:50); v4 was brown/beige -> palette FAIL */}
    <hemisphereLight args={['#5a6290', '#141630', 1.0]} />
    <spotLight position={[0, 7, -1.5]} angle={0.5} penumbra={0.9} intensity={150} distance={20} decay={2} color="#e6eaff" target-position={[0, 0, -2]} />
    <Plane p={[0, 0, -4]} s={[40, 40]} rot={FLOOR} c="#1c2040" />
    <Plane p={[0, 4, -12]} s={[50, 20]} c="#101328" />
    <GlowPlane pos={[0, 0.01, -2]} size={[8, 5]} color="#c9d0ee" opacity={0.55} />
    <GlowPlane pos={[0, 1.9, -5.2]} rot={[0, 0, 0]} size={[7.4, 7.4]} color="#d3d6e6" opacity={0.8} />
    <Shaft from={[0, 7, -1.5]} to={[0, 0, -2]} r0={0.2} r1={2.3} opacity={0.18} />
    <Dust box={[-4, 4, 0, 5, -8, 3]} count={150} size={0.035} color="#e8ecff" vel={[0.015, 0.03, 0]} seed={11} opacity={0.8} />
  </group>
);

/* ===================== registry ===================== */
export interface EnvDef {
  C: React.FC;
  bg: string;
  fog: [string, number, number];
  grade: Partial<Grade>;
  light: LightFx;
  tint: string;
}
export const ENVS = {
  cafeteria: {
    C: Cafeteria, bg: '#40436a', fog: ['#4a4e78', 14, 46],
    grade: {tint: [0.99, 0.96, 1.02] as [number, number, number], vignette: 0.66, exposure: 0.46, contrast: 1.14, saturation: 0.95},
    light: {rim: 0.55, shade: '#14143a', shadeAmt: 0.22, lightDir: -1},
    tint: '#ffffff',
  },
  hallway: {
    C: Hallway, bg: '#3a3d62', fog: ['#454873', 8, 30],
    grade: {tint: [1.0, 0.96, 1.03] as [number, number, number], vignette: 0.66, exposure: 0.52, contrast: 1.12, saturation: 0.95},
    light: {rim: 0.6, shade: '#1a1a42', shadeAmt: 0.3, lightDir: 1},
    tint: '#f2eeff',
  },
  bus: {
    C: Bus, bg: '#262a52', fog: ['#2c315c', 6, 24],
    grade: {tint: [0.92, 0.95, 1.04] as [number, number, number], vignette: 0.7, bloom: 0.7, exposure: 1.08, saturation: 0.6},
    light: {rim: 0.5, shade: '#0c1038', shadeAmt: 0.4, lightDir: -1},
    tint: '#d9dcff',
  },
  stage: {
    C: StageVoid, bg: '#11132b', fog: ['#151833', 6, 22],
    grade: {tint: [0.95, 0.97, 1.06] as [number, number, number], lift: [0.012, 0.014, 0.03] as [number, number, number], vignette: 0.7, bloom: 0.6, exposure: 0.8},
    light: {rim: 0.45, shade: '#14173a', shadeAmt: 0.45, lightDir: 0},
    tint: '#eef0ff',
  },
} satisfies Record<string, EnvDef>;
export type EnvName = keyof typeof ENVS;
export const mergeGrade = (g?: Partial<Grade>): Grade => ({...DEFAULT_GRADE, ...(g ?? {})});
