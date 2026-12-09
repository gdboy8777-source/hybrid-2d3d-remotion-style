import {useLayoutEffect, useMemo, useRef} from 'react';
import {BoxGeometry, Color, InstancedMesh, MeshToonMaterial, Object3D, SphereGeometry} from 'three';
import {OUTLINE_THIN, RAMP, std, glow} from './materials';
import {staticFace} from './face';
import {Box, Plane, Shaft} from './prims';
import {rng} from '../lib/math';
import type {V3} from '../types';

/**
 * Instanced auditorium (source ~6:48 / 7:04: 300+ identical heads in raked rows, varied hair colour).
 * 4 draw calls for the whole crowd: head, hair cap, face patch, seat back (+1 outline hull) - this is why a 200-head room is cheap.
 */
const HAIR = ['#16122b', '#2b2220', '#8a5a33', '#c9742f', '#d8b45a', '#e0a050', '#5a3a2a', '#3a3350'];
const SKIN = '#dcd8ea';
const HR = 0.25;

export const Audience = ({rows = 11, cols = 18, seed = 5, center = [0, 0, 6] as V3}: {rows?: number; cols?: number; seed?: number; center?: V3}) => {
  const n = rows * cols;
  const headRef = useRef<InstancedMesh>(null), hullRef = useRef<InstancedMesh>(null), hairRef = useRef<InstancedMesh>(null), faceRef = useRef<InstancedMesh>(null), seatRef = useRef<InstancedMesh>(null);
  const geo = useMemo(() => ({
    head: new SphereGeometry(HR, 28, 18),
    hair: new SphereGeometry(HR * 1.06, 24, 14, 0, Math.PI * 2, 0, 1.45).rotateX(-0.38),
    face: new SphereGeometry(HR * 1.006, 28, 16, Math.PI / 2 - 0.95, 1.9, Math.PI / 2 - 0.7, 1.4),
    seat: new BoxGeometry(0.62, 0.36, 0.12),
  }), []);
  const mat = useMemo(() => ({
    head: new MeshToonMaterial({color: SKIN, gradientMap: RAMP}),
    hair: new MeshToonMaterial({color: '#ffffff', gradientMap: RAMP}),
    face: new MeshToonMaterial({map: staticFace('neutral', false), transparent: true, gradientMap: RAMP, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2}),
    seat: new MeshToonMaterial({color: '#4a3b6b', gradientMap: RAMP}),
  }), []);

  useLayoutEffect(() => {
    const r = rng(seed), o = new Object3D(), s = new Object3D(), col = new Color();
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
      const i = row * cols + c;
      const x = center[0] + (c - (cols - 1) / 2) * 0.86 + (r() - 0.5) * 0.12;
      const y = 0.55 + row * 0.3 + (r() - 0.5) * 0.04;
      const z = center[2] + row * 0.95;
      const seated = r() < 0.12 ? 0.06 : 0;      // a few people sit a bit taller
      o.position.set(x, y + 0.62 + seated, z);
      o.rotation.set((r() - 0.5) * 0.08, Math.PI + (r() - 0.5) * 0.5, 0);
      const k = 0.92 + r() * 0.18; o.scale.set(k, k * 1.03, k); o.updateMatrix();
      headRef.current!.setMatrixAt(i, o.matrix); hullRef.current!.setMatrixAt(i, o.matrix);
      hairRef.current!.setMatrixAt(i, o.matrix); faceRef.current!.setMatrixAt(i, o.matrix);
      hairRef.current!.setColorAt(i, col.set(HAIR[Math.floor(r() * HAIR.length)]));
      s.position.set(x, y + 0.1, z + 0.34); s.rotation.set(-0.12, 0, 0); s.scale.set(1, 1, 1); s.updateMatrix();
      seatRef.current!.setMatrixAt(i, s.matrix);
    }
    for (const m of [headRef, hullRef, hairRef, faceRef, seatRef]) { m.current!.instanceMatrix.needsUpdate = true; if (m.current!.instanceColor) m.current!.instanceColor.needsUpdate = true; }
  }, [rows, cols, seed, center]);

  return (
    <group>
      <instancedMesh ref={hullRef} args={[geo.head, OUTLINE_THIN, n]} frustumCulled={false} />
      <instancedMesh ref={headRef} args={[geo.head, mat.head, n]} frustumCulled={false} castShadow />
      <instancedMesh ref={hairRef} args={[geo.hair, mat.hair, n]} frustumCulled={false} />
      <instancedMesh ref={faceRef} args={[geo.face, mat.face, n]} frustumCulled={false} renderOrder={5} />
      <instancedMesh ref={seatRef} args={[geo.seat, mat.seat, n]} frustumCulled={false} />
    </group>
  );
};

/** theatre: raked floor, purple wall panels with small lamps, red-curtained stage on the right of the picture */
export const Auditorium = ({f}: {f: number}) => {
  void f;
  return (
    <group>
      <Plane p={[0, 0, 4]} s={[40, 40]} r={[-Math.PI / 2, 0, 0]} color="#241c36" rough={0.5} />
      <Box p={[0, 0.12, -3.6]} s={[16, 0.24, 6.4]} color="#1d1a26" rough={0.4} />
      <Plane p={[0, 3.2, -6.8]} s={[30, 10]} color="#1a1020" />
      {[-9, -7, -4.5, -2, 0.5].map((x, i) => <Box key={x} p={[x, 3, -6.6 + (i % 2) * 0.2]} s={[2.4, 7, 0.4]} color={i % 2 ? '#6e1d33' : '#7e2339'} shadow={false} />)}
      <Box p={[0, 4.8, -6.2]} s={[18, 0.9, 0.3]} color="#5a1830" shadow={false} />
      {/* side wall of the hall behind the audience */}
      <Plane p={[-1, 4, 20]} s={[40, 12]} r={[0, Math.PI, 0]} color="#3c2d55" />
      <Plane p={[-11, 4, 8]} s={[40, 12]} r={[0, Math.PI / 2, 0]} color="#3a2b52" />
      {[3, 6, 9, 12, 15, 18].map((z) => <mesh key={z} position={[-10.9, 3.2, z]} rotation={[0, Math.PI / 2, 0]} material={glow('#ffe4b0', 1.5)}><planeGeometry args={[0.22, 0.5]} /></mesh>)}
      {[3, 6, 9, 12, 15, 18].map((z) => <mesh key={`b${z}`} position={[-10.8, 3.2, z]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.6, 3.4]} /><meshBasicMaterial color="#8a78b8" transparent opacity={0.1} toneMapped={false} /></mesh>)}
      {/* raked floor under the seats: 0.3 m rise per 0.95 m row */}
      <Plane p={[0, 1.93, 10.75]} s={[30, 12]} r={[-Math.PI / 2 - 0.306, 0, 0]} color="#2c2342" rough={0.6} />
      <Audience />
      <spotLight position={[0, 8, -1]} angle={0.3} penumbra={0.8} intensity={260} color="#fff0d8" distance={20} castShadow target-position={[0, 0, -3.4]} />
      <Shaft from={[0, 8, -1]} dir={[0, -1, -0.15]} len={8} w={3} k={0.1} color="#fff0d8" />
      {[-9, -6, -3, 0, 3, 6, 9].map((x) => <mesh key={`c${x}`} position={[x, 7.4, 6]} material={glow('#ffe4b0', 1.8)}><sphereGeometry args={[0.07, 8, 6]} /></mesh>)}
    </group>
  );
};
void std;
