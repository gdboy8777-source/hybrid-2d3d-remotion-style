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

/* ===================== CAFETERIA (v6: grey-blue, dark, lived-in) ===================== */
/** foreground table: hides hips/legs, gives the hands somewhere to rest, carries trays + cups (source 0:20, 1:00, 5:05) */
export const CafeTable: React.FC<{p: V; size?: [number, number]}> = ({p, size = [2.4, 0.9]}) => (
  <group position={p}>
    <Box p={[0, 0.3, 0]} s={[size[0], 0.06, size[1]]} c="#c9cbdc" />
    <Box p={[0, 0.15, 0]} s={[size[0] * 0.9, 0.3, size[1] * 0.8]} c="#6b6f91" />
    <Box p={[-size[0] * 0.28, 0.34, 0.12]} s={[0.5, 0.025, 0.34]} c="#9a8f86" />
    <mesh position={[-size[0] * 0.28 - 0.06, 0.375, 0.1]}><cylinderGeometry args={[0.1, 0.1, 0.04, 16]} /><meshLambertMaterial color="#d9a441" /></mesh>
    <mesh position={[size[0] * 0.3, 0.38, -0.1]}><cylinderGeometry args={[0.045, 0.04, 0.09, 12]} /><meshLambertMaterial color="#e8e4f4" /></mesh>
    <mesh position={[size[0] * 0.18, 0.345, 0.2]}><boxGeometry args={[0.2, 0.03, 0.14]} /><meshLambertMaterial color="#5e8f5a" /></mesh>
  </group>
);

const Cafeteria: React.FC = () => {
  // windows: dusk grey with a faint pink low band (source: grey-blue room, pink-violet sky behind frosted panes)
  const win = windowTex('cafe', 9, 3, '#8d95b8', '#b79bb8', 0.7);
  const winSide = windowTex('cafeside', 12, 2, '#8f98ba', '#b5a0bd', 0.7);
  const floor = checkerTex('cafe-floor', '#555a78', '#4d5270', 12);
  floor.repeat.set(14, 14); floor.wrapS = floor.wrapT = THREE.RepeatWrapping;
  const cols = [-4.4, -1.45, 1.45, 4.4];
  const lampGlow = radialTex('lampglow', [[0, 'rgba(255,214,150,0.9)'], [0.3, 'rgba(255,190,110,0.28)'], [1, 'rgba(255,170,80,0)']]);
  return (
    <group>
      <hemisphereLight args={['#aab1d0', '#2b2d47', 1.55]} />
      <directionalLight position={[-6, 6, 4]} intensity={1.15} color="#ffe9d0" />
      <pointLight position={[0, 4, -3]} color="#ffd9a0" intensity={22} distance={16} decay={2} />
      <Plane p={[0, 0, -4]} s={[44, 44]} rot={FLOOR} map={floor} />
      <Plane p={[0, 3.2, -13]} s={[40, 6.4]} map={win} unlit mul={0.78} />
      {/* side wall of windows (the source's light comes from the side and rakes across the floor) */}
      <Plane p={[-9.6, 2.8, -4]} s={[34, 4.2]} rot={[0, Math.PI / 2, 0]} map={winSide} unlit mul={0.72} />
      <Box p={[0, 0.25, -12.95]} s={[40, 0.5, 0.1]} c="#3e415f" />
      <Plane p={[0, 8.8, -3]} s={[44, 44]} c="#26283d" rot={[Math.PI / 2, 0, 0]} />
      <Box p={[0, 7.7, -12.95]} s={[40, 2.7, 0.1]} c="#2a2c47" />
      <Plane p={[-14, 4.4, -3]} s={[40, 9]} c="#33364f" rot={[0, Math.PI / 2, 0]} />
      <Plane p={[14, 4.4, -3]} s={[40, 9]} c="#33364f" rot={[0, -Math.PI / 2, 0]} />
      <Box p={[7.2, 1.1, -12.85]} s={[1.5, 2.2, 0.12]} c="#5a4440" />
      <Box p={[7.2, 1.1, -12.78]} s={[1.3, 2.0, 0.05]} c="#6a4f4a" />
      {/* menu boards with coloured lines of text (source 0:15) */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[3.6 + i * 1.5, 3.7, -12.85]}>
          <Box p={[0, 0, 0]} s={[1.35, 0.7, 0.08]} c="#1b1c28" />
          <Box p={[-0.2, 0.14, 0.05]} s={[0.55, 0.05, 0.01]} c={['#e7b04a', '#d9786a', '#8bbf8f'][i]} unlit />
          <Box p={[-0.1, 0, 0.05]} s={[0.75, 0.04, 0.01]} c="#d9d9e8" unlit mul={0.8} />
          <Box p={[-0.25, -0.14, 0.05]} s={[0.45, 0.04, 0.01]} c="#b7b9d6" unlit mul={0.7} />
        </group>
      ))}
      {cols.map((x, ci) => (
        <group key={x}>
          <Box p={[x, 0.74, -5.5]} s={[1.25, 0.07, 15]} c="#bfc1d3" />
          <Box p={[x, 0.38, -5.5]} s={[0.5, 0.7, 15]} c="#5b5f82" />
          {Array.from({length: 11}, (_, i) => (
            <React.Fragment key={i}>
              {[-1, 1].map((sd) => (
                <mesh key={sd} position={[x + sd * 0.95, 0.22, 1.5 - i * 1.4]}>
                  <cylinderGeometry args={[0.2, 0.17, 0.44, 14]} />
                  <meshLambertMaterial color="#3d3560" />
                </mesh>
              ))}
              {/* clutter: a tray on most seats, a cup on some -- tables read as USED, not as white planks */}
              {i % 2 === (ci % 2) ? <Box p={[x + (i % 3 - 1) * 0.12, 0.79, 1.5 - i * 1.4 + 0.1]} s={[0.46, 0.025, 0.32]} c="#8a8794" /> : null}
              {i % 3 === ci % 3 ? (
                <mesh position={[x + 0.25, 0.83, 1.2 - i * 1.4]}><cylinderGeometry args={[0.04, 0.035, 0.08, 10]} /><meshLambertMaterial color={['#e8e4f4', '#d9a441', '#6fa57a'][i % 3]} /></mesh>
              ) : null}
            </React.Fragment>
          ))}
        </group>
      ))}
      {/* pendant lamps WITH a soft halo each (source: warm bokeh pools in the grey) */}
      {[[-3, -2], [3, -2], [-3, -7], [3, -7], [0, -10], [0, 1]].map(([x, z], i) => (
        <group key={i}>
          <Lamp p={[x, 4.5, z]} />
          <sprite position={[x, 4.3, z]} scale={[2.4, 2.4, 1]}>
            <spriteMaterial map={lampGlow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} opacity={0.55} />
          </sprite>
        </group>
      ))}
      {/* raking window light on the floor: diagonal pale patches (source 0:20, 0:45, 3:30) */}
      {[[-5.5, -1, 0.3], [-3.2, -4, 0.28], [-0.8, -7, 0.24], [1.6, -2, 0.18], [3.2, -6, 0.2], [-6.5, -8, 0.26]].map(([x, z, o], i) => (
        <GlowPlane key={i} pos={[x, 0.03, z]} rot={[-Math.PI / 2, 0, -0.55]} size={[1.5, 8]} color="#eef0ff" opacity={o} />
      ))}
      <GlowPlane pos={[0, 0.02, -4]} size={[14, 14]} color="#ffe2b0" opacity={0.1} />
      <Dust box={[-8, 8, 0.5, 4.8, -10, 4]} count={90} size={0.045} vel={[0.01, 0.025, 0]} seed={3} />
    </group>
  );
};

/* ===================== HALLWAY (lockers + window wall) ===================== */
const Hallway: React.FC = () => {
  const lock = lockerTex('hall', '#4a5882');
  lock.wrapS = THREE.RepeatWrapping; lock.repeat.set(4, 1);
  // v7 [seen 2:16, 4:28-4:40]: the school hallway is grey-blue, not lavender; v6 right wall was saturated pink-violet
  const win = windowTex('hall', 6, 2, '#cfd8ea', '#9fb0d0', 1);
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
      <Plane p={[0, 1.6, -25]} s={[4.4, 3.2]} c="#dfe6f5" unlit mul={1.15} />
      {/* v7 richness [seen 4:28, 4:36]: cork bulletin board with pinned notes on the locker wall, wall clock, door frames, glass doors with a bright outside */}
      <Box p={[-2.17, 1.65, -6]} s={[0.05, 1.0, 2.4]} c="#7d5a4e" />
      {[0, 1, 2, 3, 4].map((i) => <Box key={'n' + i} p={[-2.13, 1.5 + (i % 2) * 0.32, -5.2 - i * 0.42]} s={[0.02, 0.26, 0.2]} c={['#efe6c8', '#e7b04a', '#c9d3ea', '#efe6c8', '#d9a0a0'][i]} />)}
      <mesh position={[2.14, 2.7, -4]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[0.22, 24]} /><meshBasicMaterial color="#e8e8f2" toneMapped={false} /></mesh>
      {[-14, -22].map((z) => <Box key={'d' + z} p={[-2.15, 1.0, z]} s={[0.08, 2.1, 1.0]} c="#3a3f63" />)}
      <GlowPlane pos={[0, 1.4, -24.5]} rot={[0, 0, 0]} size={[4, 4]} color="#fff2d8" opacity={0.5} />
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
  // v7 [seen 1:32-1:48, 13:20]: windows show a DUSK sky (violet top -> pink -> orange horizon band) with dark tree/roof silhouettes; v6 was flat navy = a bus in a void
  const night = vGradTex('bus-dusk', [[0, '#3b3a78'], [0.45, '#7a5a96'], [0.72, '#d9809a'], [0.9, '#f0a27c'], [1, '#2b2742']]);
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
          {/* silhouettes outside: treeline + roofs sliding past (parallax) */}
          {Array.from({length: 14}, (_, i) => {
            const z = ((((i * 2.3 + t * (s > 0 ? 3.2 : 2.6)) % 32) + 32) % 32) - 24;
            return <Box key={'sil' + i} p={[s * 4.6, 0.7 + (i % 3) * 0.28, z]} s={[0.3, 1.1 + (i % 4) * 0.45, 1.3 + (i % 3) * 0.6]} c="#2a2540" unlit mul={0.9} />;
          })}
          {/* faint constellations in the upper panes (source 1:40: stars + joined lines at dusk) */}
          {Array.from({length: 9}, (_, i) => (
            <sprite key={'st' + i} position={[s * 5.2, 2.0 + ((i * 37) % 10) * 0.06, -3 - i * 1.9 + ((i * 53) % 7) * 0.2]} scale={[0.1, 0.1, 1]}>
              <spriteMaterial color="#fff6dc" transparent opacity={0.55 + 0.35 * Math.sin(t * 2 + i)} toneMapped={false} />
            </sprite>
          ))}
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

/* ===================== STREET AT DUSK + SCHOOL BUS (v7; source 9:48-10:04, 13:28-13:44) ===================== */
export const SchoolBus: React.FC<{p: V; rot?: number; len?: number}> = ({p, rot = 0, len = 9}) => (
  <group position={p} rotation={[0, rot, 0]}>
    <Box p={[0, 1.45, 0]} s={[len, 1.9, 2.5]} c="#e2ae25" />
    <Box p={[len / 2 - 1.1, 0.95, 0]} s={[2.2, 1.0, 2.4]} c="#dca21f" />
    <Box p={[0, 0.75, 1.26]} s={[len + 0.05, 0.12, 0.02]} c="#1c1727" unlit />
    <Box p={[0, 1.55, 1.26]} s={[len + 0.05, 0.1, 0.02]} c="#1c1727" unlit />
    {Array.from({length: Math.floor(len / 1.2) - 1}, (_, i) => (
      <group key={i} position={[-len / 2 + 1.2 + i * 1.2, 1.9, 1.27]}>
        <Box p={[0, 0, 0]} s={[0.92, 0.7, 0.03]} c="#26263c" />
        <Box p={[0, 0, 0.02]} s={[0.84, 0.6, 0.02]} c={i % 3 === 1 ? '#d9a35c' : '#4b5272'} unlit mul={i % 3 === 1 ? 1.2 : 0.8} />
      </group>
    ))}
    {[-len * 0.32, len * 0.3].map((x, i) => (
      <group key={i} position={[x, 0.45, 1.25]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh><cylinderGeometry args={[0.46, 0.46, 0.3, 20]} /><meshLambertMaterial color="#14141f" /></mesh>
        <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.2, 0.2, 0.04, 16]} /><meshLambertMaterial color="#8c90a8" /></mesh>
      </group>
    ))}
    <sprite position={[len / 2 + 0.2, 0.8, 0.8]} scale={[1.2, 1.2, 1]}>
      <spriteMaterial map={radialTex('hl', [[0, 'rgba(255,240,200,1)'], [0.4, 'rgba(255,220,150,0.35)'], [1, 'rgba(255,200,120,0)']])} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </sprite>
  </group>
);

const Street: React.FC = () => {
  const {t} = useStage();
  // dusk sky: violet -> pink -> orange band at the horizon, dark cloud bellies
  const sky = vGradTex('street-sky', [[0, '#4a3f7e'], [0.35, '#7d5c98'], [0.62, '#d9809c'], [0.8, '#f2a67e'], [1, '#e9b98a']]);
  const clouds = vGradTex('street-clouds', [[0, 'rgba(60,40,90,0.9)'], [1, 'rgba(60,40,90,0)']]);
  const glow = radialTex('lampg2', [[0, 'rgba(255,214,150,1)'], [0.3, 'rgba(255,190,100,0.45)'], [1, 'rgba(255,170,80,0)']]);
  return (
    <group>
      <hemisphereLight args={['#b5a4d6', '#2c2a48', 1.35]} />
      <directionalLight position={[-6, 3, -6]} intensity={1.4} color="#ffc9a0" />
      <Plane p={[0, 12, -40]} s={[140, 50]} map={sky} unlit mul={0.95} />
      {/* cloud banks (dark undersides, pink lit tops) */}
      {[[-22, 17, 0.9], [-4, 19, 1.1], [16, 16, 1.0], [34, 18, 0.8]].map(([x, y, k], i) => (
        <Plane key={i} p={[x + Math.sin(t * 0.05 + i) * 0.5, y, -39]} s={[26 * k, 7 * k]} map={clouds} unlit mul={0.8} />
      ))}
      <Plane p={[0, 0, -10]} s={[140, 80]} rot={FLOOR} c="#4a4a63" />
      <Plane p={[0, 0.02, -14]} s={[140, 9]} rot={FLOOR} c="#3a3a52" />
      <Box p={[0, 0.05, -2.9]} s={[140, 0.12, 0.9]} c="#7b7b98" />
      {/* school building at the left with lit windows (source 9:48) */}
      <Box p={[-9, 3.2, -17]} s={[12, 6.4, 5]} c="#4d4767" />
      {Array.from({length: 10}, (_, i) => (
        <Box key={i} p={[-13.4 + (i % 5) * 2.2, 2.2 + Math.floor(i / 5) * 2.1, -14.45]} s={[1.0, 1.2, 0.05]} c={i % 3 === 0 ? '#ffd9a0' : '#6d7195'} unlit mul={i % 3 === 0 ? 1.1 : 0.75} />
      ))}
      {/* far treeline silhouette */}
      {Array.from({length: 22}, (_, i) => (
        <Box key={i} p={[-40 + i * 4, 1.5 + (i % 4) * 0.5, -34]} s={[3.4, 3 + (i % 5) * 0.7, 1]} c="#2b2744" unlit mul={0.95} />
      ))}
      <SchoolBus p={[5.6, 0, -6.5]} rot={0.18} />
      {[-7, 0.5].map((x, i) => (
        <group key={i} position={[x, 0, -3.8]}>
          <mesh position={[0, 2.2, 0]}><cylinderGeometry args={[0.04, 0.05, 4.4, 8]} /><meshBasicMaterial color="#17171f" /></mesh>
          <sprite position={[0, 4.4, 0]} scale={[2.6, 2.6, 1]}><spriteMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} opacity={0.9} /></sprite>
        </group>
      ))}
      <Dust box={[-8, 8, 0.3, 4.5, -10, 3]} count={80} size={0.04} vel={[0.02, 0.03, 0]} seed={21} opacity={0.7} />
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
    C: Cafeteria, bg: '#34374f', fog: ['#3d4160', 14, 46],
    grade: {tint: [0.97, 0.97, 1.02] as [number, number, number], vignette: 0.7, exposure: 0.5, contrast: 1.16, saturation: 0.88},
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
  street: {
    C: Street, bg: '#7d5c98', fog: ['#8a6a9c', 22, 90],
    grade: {tint: [1.0, 0.96, 1.02] as [number, number, number], vignette: 0.62, bloom: 0.5, exposure: 0.95, contrast: 1.12, saturation: 0.92},
    light: {rim: 0.7, shade: '#241c4a', shadeAmt: 0.32, lightDir: -1},
    tint: '#f4e8f4',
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
