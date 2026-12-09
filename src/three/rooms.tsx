import {useMemo} from 'react';
import {Color, MeshBasicMaterial, SphereGeometry, BackSide, DoubleSide, type Texture} from 'three';
import type {CastSpec, Mood, V3} from '../types';
import {C} from '../theme';
import {canvasTex, gradTex, std, glow} from './materials';
import {Box, Plane, Cyl, GlowDisc, Shaft} from './prims';
import {Character3D} from './Character3D';
import {EXTRA_KEYS} from './cast';
import {rng} from '../lib/math';

const bm = (map: Texture, k = 1, side = DoubleSide) => new MeshBasicMaterial({map, toneMapped: false, color: new Color(k, k, k), side});

/* ------------------------------------------------------------------ lights */
export const Lights = ({mood, f}: {mood: Mood; f: number}) => {
  void f;
  const cfg = {
    day:   {hs: '#c9cdf0', hg: '#4b4766', hi: 0.8, key: '#fff0dc', ki: 1.0, kp: [-6, 9, 7] as V3},
    warm:  {hs: '#ffe3c2', hg: '#5a4636', hi: 0.8, key: '#ffd9a0', ki: 1.1, kp: [4, 8, 6] as V3},
    dusk:  {hs: '#d7b4d8', hg: '#3b3355', hi: 0.7, key: '#ffb98a', ki: 1.2, kp: [-7, 4, 5] as V3},
    night: {hs: '#6f7bd0', hg: '#1c1d3d', hi: 0.7, key: '#9fb0ff', ki: 0.8, kp: [3, 8, 6] as V3},
    void:  {hs: '#8d8fbf', hg: '#262846', hi: 0.75, key: '#dfe0ff', ki: 1.1, kp: [2, 7, 7] as V3},
  }[mood];
  return (
    <>
      <hemisphereLight args={[cfg.hs, cfg.hg, cfg.hi]} />
      <directionalLight color={cfg.key} intensity={cfg.ki} position={cfg.kp} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9}
        shadow-camera-near={1} shadow-camera-far={40} shadow-bias={-0.0004} shadow-radius={5} />
    </>
  );
};

/* ------------------------------------------------------------------ cafeteria */
const windowTex = (cols: number, tint = '#cdd3f6', dark = '#2b2d45') =>
  canvasTex(1024, 256, (g) => {
    g.fillStyle = dark; g.fillRect(0, 0, 1024, 256);
    const w = 1024 / cols;
    for (let i = 0; i < cols; i++) {
      const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#f2f4ff'); gr.addColorStop(1, tint);
      g.fillStyle = gr; g.fillRect(i * w + 8, 10, w - 16, 236);
      g.fillStyle = dark; g.fillRect(i * w + w / 2 - 3, 10, 6, 236); g.fillRect(i * w + 8, 120, w - 16, 5);
    }
  });

const Crowd = ({f, rows, seed, x0, x1, zs}: {f: number; rows: number; seed: number; x0: number; x1: number; zs: number[]}) => {
  const people = useMemo(() => {
    const r = rng(seed); const out: CastSpec[] = [];
    zs.slice(0, rows).forEach((z, ri) => {
      for (let x = x0 + r() * 0.8; x < x1; x += 1.1 + r() * 0.9) {
        if (r() < 0.18) continue;
        out.push({who: EXTRA_KEYS[Math.floor(r() * EXTRA_KEYS.length)], pos: [x, 0, z - 0.75], ry: (r() - 0.5) * 0.5, sit: true, lo: true, expr: r() < 0.5 ? 'neutral' : 'smile', scale: 1});
      }
      void ri;
    });
    return out;
  }, [rows, seed, x0, x1, zs]);
  return <>{people.map((c, i) => <Character3D key={i} c={c} f={f} u={0} seed={seed + i * 5} />)}</>;
};

export const Cafeteria = ({f, crowd = 3, mood = 'day'}: {f: number; crowd?: number; mood?: Mood}) => {
  const winB = useMemo(() => bm(windowTex(6), 1.35), []);
  const winL = useMemo(() => bm(windowTex(5), 1.2), []);
  const rowsZ = [-1.2, -4.4, -7.6, -10.8];
  void mood;
  return (
    <group>
      <Plane p={[0, 0, -4]} s={[24, 26]} r={[-Math.PI / 2, 0, 0]} color="#565a78" rough={0.55} />
      <Plane p={[0, 4.4, -4]} s={[24, 26]} r={[Math.PI / 2, 0, 0]} color="#2c2d48" />
      <Plane p={[0, 2.2, -14]} s={[24, 4.4]} color="#4a4c66" />
      <mesh position={[0, 2.35, -13.95]} material={winB}><planeGeometry args={[22, 2.6]} /></mesh>
      <Plane p={[-11, 2.2, -4]} s={[26, 4.4]} r={[0, Math.PI / 2, 0]} color="#4a4c66" />
      <mesh position={[-10.95, 2.35, -4]} rotation={[0, Math.PI / 2, 0]} material={winL}><planeGeometry args={[24, 2.6]} /></mesh>
      <Plane p={[11, 2.2, -4]} s={[26, 4.4]} r={[0, -Math.PI / 2, 0]} color="#3d3f5a" />
      <Box p={[10.6, 1.05, -6]} s={[0.1, 2.1, 1.2]} color="#5b4638" />
      {/* pendant lamps */}
      {[-7, -2.5, 2.5, 7].flatMap((x) => [-2, -6, -10].map((z) => (
        <group key={`${x}_${z}`} position={[x, 3.6, z]}>
          <Cyl p={[0, 0.5, 0]} r={0.008} h={1} color="#111" />
          <mesh position={[0, 0, 0]} material={std('#1d1e33')}><coneGeometry args={[0.28, 0.24, 18, 1, true]} /></mesh>
          <mesh position={[0, -0.1, 0]} material={glow('#ffd9a0', 2.4)}><sphereGeometry args={[0.07, 12, 8]} /></mesh>
        </group>
      )))}
      {/* tables + stools */}
      {rowsZ.map((z, i) => (
        <group key={z}>
          <Box p={[-1, 0.6, z]} s={[18, 0.06, 0.92]} color="#c7c9de" rough={0.45} />
          <Box p={[-1, 0.3, z]} s={[17.6, 0.05, 0.12]} color="#3b3d58" />
          {[-9, -5, -1, 3, 7].map((x) => <Box key={x} p={[x, 0.3, z]} s={[0.07, 0.6, 0.8]} color="#2f3047" />)}
          {i < 2 && [-6.5, -3.5, -0.5, 2.5, 5.5].map((x) => <Cyl key={x} p={[x, 0.1, z - 0.9]} r={0.17} h={0.2} color="#5d3b82" />)}
        </group>
      ))}
      <Crowd f={f} rows={crowd} seed={21} x0={-8} x1={7} zs={rowsZ.slice(1)} />
      <GlowDisc p={[0, 2.3, -13.8]} s={26} color="#aab4ff" k={0.25} />
      <Shaft from={[-5, 3.6, -13]} dir={[0.25, -1, 0.8]} len={9} w={3} k={0.1} color="#cdd6ff" />
      <Shaft from={[2, 3.6, -13]} dir={[0.2, -1, 0.8]} len={9} w={3} k={0.08} color="#cdd6ff" />
    </group>
  );
};

/* ------------------------------------------------------------------ hallway */
export const Hallway = ({f, mood = 'day'}: {f: number; mood?: Mood}) => {
  void f;
  const dim = mood === 'night' ? 0.35 : 1;
  const lockers = useMemo(() => canvasTex(1024, 512, (g) => {
    g.fillStyle = '#34466c'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 8; i++) {
      const x = i * 128;
      const gr = g.createLinearGradient(x, 0, x + 128, 0); gr.addColorStop(0, '#41578a'); gr.addColorStop(1, '#2f4068');
      g.fillStyle = gr; g.fillRect(x + 3, 6, 122, 500);
      g.fillStyle = '#1f2a46'; for (let k = 0; k < 6; k++) g.fillRect(x + 26, 28 + k * 11, 76, 4);
      g.fillStyle = '#1f2a46'; for (let k = 0; k < 4; k++) g.fillRect(x + 26, 392 + k * 11, 76, 4);
      g.fillStyle = '#8ea0cc'; g.fillRect(x + 100, 250, 6, 40);
      g.fillStyle = '#242f4d'; g.fillRect(x, 0, 4, 512); g.fillRect(x, 300, 128, 3);
    }
  }, [10, 1]), []);
  const floor = useMemo(() => canvasTex(128, 128, (g) => { g.fillStyle = '#6d7090'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4a4c68'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); }, [4, 40]), []);
  const poster = useMemo(() => canvasTex(256, 380, (g) => {
    g.fillStyle = '#4b2f7a'; g.fillRect(0, 0, 256, 380); g.fillStyle = '#e6dcff'; g.beginPath(); g.arc(128, 130, 70, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '800 64px Montserrat, Arial'; g.textAlign = 'center'; g.fillText('PROM', 128, 300);
  }), []);
  const lm = useMemo(() => bm(floor, 1), [floor]);
  void lm;
  return (
    <group>
      <mesh position={[0, 0, -10]} rotation={[-Math.PI / 2, 0, 0]} material={std('#fff', 0.35)} receiveShadow>
        <planeGeometry args={[4.4, 40]} />
      </mesh>
      <mesh position={[0, 0.002, -10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 40]} />
        <meshStandardMaterial map={floor} roughness={0.35} />
      </mesh>
      <Plane p={[0, 3.3, -10]} s={[4.4, 40]} r={[Math.PI / 2, 0, 0]} color="#3d3f58" />
      <mesh position={[-2.18, 1.3, -10]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[40, 2.6]} />
        <meshStandardMaterial map={lockers} roughness={0.6} />
      </mesh>
      <mesh position={[-2.18, 1.3, -10]} rotation={[0, Math.PI / 2, 0]} material={std('#34466c')} visible={false}><planeGeometry args={[1, 1]} /></mesh>
      <Plane p={[-2.2, 2.95, -10]} s={[40, 0.7]} r={[0, Math.PI / 2, 0]} color="#565a78" />
      <Plane p={[2.2, 1.65, -10]} s={[40, 3.3]} r={[0, -Math.PI / 2, 0]} color="#6a6c88" />
      <Plane p={[0, 1.65, -30]} s={[4.4, 3.3]} color="#d8dcff" mat={glow('#dfe4ff', 1.4)} />
      {[-4, -10, -16, -22].map((z) => (
        <group key={z}>
          <Box p={[2.15, 1.05, z]} s={[0.1, 2.1, 1.1]} color="#6a4a3a" />
          <Box p={[2.1, 1.5, z]} s={[0.05, 0.4, 0.3]} mat={glow('#cfd8ff', 1.1)} shadow={false} />
        </group>
      ))}
      <mesh position={[2.13, 1.6, -7]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.8, 1.2]} /><meshBasicMaterial map={poster} toneMapped={false} color={new Color(0.8 * dim, 0.8 * dim, 0.9 * dim)} /></mesh>
      <Box p={[2.15, 1.55, -13]} s={[0.04, 0.8, 1.3]} color="#8a6a4a" shadow={false} />
      {Array.from({length: 11}, (_, i) => -i * 3 + 1).map((z) => (
        <group key={z}>
          <Box p={[0, 3.27, z]} s={[1.3, 0.04, 0.5]} mat={glow('#f2f4ff', 2.6 * dim)} shadow={false} />
          <GlowDisc p={[0, 3.1, z]} s={3} color="#cdd6ff" k={0.12 * dim} r={[Math.PI / 2, 0, 0]} />
        </group>
      ))}
      <Cyl p={[2.1, 2.7, -3]} r={0.22} h={0.04} color="#e9e6f4" rot={[0, 0, Math.PI / 2]} />
    </group>
  );
};

/* ------------------------------------------------------------------ library */
export const Library = ({f}: {f: number}) => {
  void f;
  const books = useMemo(() => canvasTex(1024, 512, (g) => {
    const r = rng(5);
    g.fillStyle = '#2a1f1c'; g.fillRect(0, 0, 1024, 512);
    const pal = ['#8a3b3b', '#3b5a8a', '#4f7a4d', '#a8863a', '#6b4a8a', '#c26b3a', '#3a7a7a', '#7a3a5a'];
    for (let row = 0; row < 6; row++) {
      let x = 6;
      while (x < 1010) {
        const w = 12 + r() * 20, h = 50 + r() * 22;
        g.fillStyle = pal[Math.floor(r() * pal.length)]; g.fillRect(x, row * 85 + 80 - h, w, h);
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(x + 2, row * 85 + 80 - h + 6, 2, h - 12);
        x += w + 1;
      }
      g.fillStyle = '#5a4030'; g.fillRect(0, row * 85 + 80, 1024, 8);
    }
  }, [6, 1]), []);
  return (
    <group>
      <Plane p={[0, 0, -4]} s={[10, 24]} r={[-Math.PI / 2, 0, 0]} color="#6b4f40" rough={0.5} />
      <Plane p={[0, 3.8, -4]} s={[10, 24]} r={[Math.PI / 2, 0, 0]} color="#2b2230" />
      <Plane p={[0, 1.9, -14]} s={[10, 3.8]} color="#3a2f38" />
      <Plane p={[0, 1.7, -13.9]} s={[1.5, 3.1]} mat={glow('#fff0cf', 1.7)} />
      <GlowDisc p={[0, 1.7, -13.7]} s={9} color="#ffd9a0" k={0.5} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 3.9, 1.8, -4]} rotation={[0, -s * Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[24, 3.6]} /><meshStandardMaterial map={books} roughness={0.8} />
          </mesh>
          {[-1, -4.5, -8, -11.5].map((z) => <Box key={z} p={[s * 3.5, 1.7, z]} s={[0.8, 3.4, 0.06]} color="#3a2a22" />)}
        </group>
      ))}
      <Box p={[0, 0.74, -6]} s={[1.6, 0.07, 5]} color="#8a5f3d" rough={0.4} />
      {[-2.2, 2.2].flatMap((z) => [-0.7, 0.7].map((x) => <Box key={`${x}${z}`} p={[x, 0.37, -6 + z]} s={[0.07, 0.74, 0.07]} color="#4a3324" />))}
      {[-8, -4].map((z) => (
        <group key={z} position={[0, 3.2, z]}>
          <Cyl p={[0, 0.4, 0]} r={0.008} h={0.8} color="#111" />
          <mesh material={std('#1f4a3a')}><coneGeometry args={[0.3, 0.2, 18, 1, true]} /></mesh>
          <mesh position={[0, -0.08, 0]} material={glow('#ffd9a0', 2.4)}><sphereGeometry args={[0.07, 12, 8]} /></mesh>
        </group>
      ))}
      <Shaft from={[0, 3.2, -13.6]} dir={[0, -0.6, 1]} len={11} w={2} k={0.12} color="#ffe0a8" />
    </group>
  );
};

/* ------------------------------------------------------------------ bus interior */
export const BusInterior = ({f, mood = 'night'}: {f: number; mood?: Mood}) => {
  const dusk = mood === 'dusk';
  const win = useMemo(() => canvasTex(1024, 128, (g) => {
    const r = rng(9);
    const gr = g.createLinearGradient(0, 0, 0, 128);
    if (dusk) { gr.addColorStop(0, '#6e4f8c'); gr.addColorStop(0.55, '#f0a07c'); gr.addColorStop(0.62, '#3c5a46'); gr.addColorStop(1, '#2a3a34'); }
    else { gr.addColorStop(0, '#0c1030'); gr.addColorStop(1, '#16193d'); }
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 128);
    for (let i = 0; i < 40; i++) {
      const x = r() * 1024, y = 20 + r() * 80;
      g.fillStyle = dusk ? 'rgba(40,60,50,0.9)' : (r() < 0.5 ? 'rgba(255,200,120,0.95)' : 'rgba(180,200,255,0.8)');
      g.beginPath(); g.arc(x, y, dusk ? 14 + r() * 18 : 2 + r() * 4, 0, 7); g.fill();
    }
    if (!dusk) for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillRect(r() * 1024, r() * 128, 2, 2); }
  }, [3, 1]), [dusk]);
  win.offset.x = (f * 0.004) % 1;
  const winM = useMemo(() => bm(win, dusk ? 1.0 : 0.9), [win, dusk]);
  const seat = '#4c7a5b';
  return (
    <group>
      <Plane p={[0, 0, -5]} s={[2.7, 22]} r={[-Math.PI / 2, 0, 0]} color="#59586f" rough={0.5} />
      <Plane p={[0, 2.35, -5]} s={[2.7, 22]} r={[Math.PI / 2, 0, 0]} color="#bfc2d8" />
      <Plane p={[0, 1.2, -16]} s={[2.7, 2.4]} color="#8d90a8" />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Plane p={[s * 1.33, 0.55, -5]} s={[22, 1.1]} r={[0, -s * Math.PI / 2, 0]} color="#8d90a8" />
          <Plane p={[s * 1.33, 2.2, -5]} s={[22, 0.3]} r={[0, -s * Math.PI / 2, 0]} color="#8d90a8" />
          <mesh position={[s * 1.325, 1.52, -5]} rotation={[0, -s * Math.PI / 2, 0]} material={winM}><planeGeometry args={[22, 0.95]} /></mesh>
          {Array.from({length: 13}, (_, i) => 2.6 - i * 1.6).map((z) => <Box key={z} p={[s * 1.3, 1.52, z]} s={[0.05, 1.05, 0.07]} color="#c9ccdd" shadow={false} />)}
          {Array.from({length: 11}, (_, i) => 1.7 - i * 1.05).map((z) => (
            <group key={z} position={[s * 0.84, 0, z]}>
              <Box p={[0, 0.34, 0]} s={[0.92, 0.18, 0.5]} color={seat} rough={0.7} />
              <Box p={[0, 0.68, -0.22]} s={[0.92, 0.7, 0.1]} color={seat} rough={0.7} />
              <Box p={[0, 0.15, 0]} s={[0.84, 0.3, 0.44]} color="#2b3a30" />
            </group>
          ))}
          <Cyl p={[s * 0.45, 2.0, -5]} r={0.018} h={22} color="#cfd2e2" rot={[Math.PI / 2, 0, 0]} />
        </group>
      ))}
      {Array.from({length: 9}, (_, i) => 1.6 - i * 2.2).map((z) => (
        <Box key={z} p={[0, 2.31, z]} s={[0.55, 0.03, 1.1]} mat={glow(dusk ? '#f1ecff' : '#dfe6ff', dusk ? 1.7 : 1.5)} shadow={false} />
      ))}
      <pointLight position={[0, 2.0, 0]} intensity={dusk ? 1.0 : 0.7} color={dusk ? '#ffd2b0' : '#bcd0ff'} distance={7} />
    </group>
  );
};

/* ------------------------------------------------------------------ street + exterior bus */
export const Street = ({f, mood = 'dusk', rain = false}: {f: number; mood?: Mood; rain?: boolean}) => {
  void rain; void f;
  const sky = useMemo(() => gradTex([[0, '#2d2850'], [0.35, '#7a4a78'], [0.62, '#f08c78'], [0.75, '#ffc9a0'], [1, '#6a5a78']], 4, 512), []);
  const skyM = useMemo(() => new MeshBasicMaterial({map: sky, side: BackSide, toneMapped: false, fog: false}), [sky]);
  const skyG = useMemo(() => new SphereGeometry(70, 24, 16), []);
  const bld = useMemo(() => canvasTex(256, 512, (g) => {
    const r = rng(2); g.fillStyle = '#2a2542'; g.fillRect(0, 0, 256, 512);
    for (let y = 20; y < 500; y += 40) for (let x = 14; x < 240; x += 36) { g.fillStyle = r() < 0.4 ? '#ffc27a' : '#3b3558'; g.fillRect(x, y, 20, 22); }
  }), []);
  void mood;
  const wheel = (z: number, x = 0) => <Cyl key={z + x} p={[x, 0.5, z]} r={0.5} h={0.4} color="#15131f" rot={[0, 0, Math.PI / 2]} />;
  return (
    <group>
      <mesh geometry={skyG} material={skyM} position={[0, 0, -10]} />
      <Plane p={[0, 0, -10]} s={[80, 80]} r={[-Math.PI / 2, 0, 0]} color="#4a4a62" rough={0.3} />
      <Plane p={[-1.2, 0.08, -10]} s={[3, 80]} r={[-Math.PI / 2, 0, 0]} color="#8a8aa2" />
      {[-26, -34, -42, -50].map((z, i) => (
        <mesh key={z} position={[-9 - (i % 2) * 3, 5, z]}><boxGeometry args={[5, 10 + i * 2, 5]} /><meshBasicMaterial map={bld} toneMapped={false} color={new Color(0.55, 0.5, 0.65)} /></mesh>
      ))}
      <mesh position={[-14, 6, -6]}><boxGeometry args={[6, 12, 12]} /><meshBasicMaterial map={bld} toneMapped={false} color={new Color(0.5, 0.45, 0.6)} /></mesh>
      {/* bus */}
      <group position={[3.4, 0, -6]} rotation={[0, 0.12, 0]}>
        <Box p={[0, 1.45, 0]} s={[2.5, 2.1, 8]} color="#e0a820" rough={0.5} />
        <Box p={[0, 0.5, 0]} s={[2.52, 0.35, 8.02]} color="#17151f" />
        <Box p={[0, 1.2, 0]} s={[2.52, 0.12, 8.02]} color="#17151f" />
        {Array.from({length: 7}, (_, i) => -3.3 + i * 1.1).map((z) => <Box key={z} p={[-1.26, 1.85, z]} s={[0.04, 0.8, 0.85]} mat={glow('#9bb0a0', 0.8)} shadow={false} />)}
        {wheel(-2.4, -1.1)}{wheel(2.4, -1.1)}{wheel(-2.4, 1.1)}{wheel(2.4, 1.1)}
        <Box p={[-0.8, 0.9, 4.02]} s={[0.35, 0.2, 0.05]} mat={glow('#fff2c0', 2)} shadow={false} />
        <Box p={[0.8, 0.9, 4.02]} s={[0.35, 0.2, 0.05]} mat={glow('#fff2c0', 2)} shadow={false} />
        <Cyl p={[-1.35, 1.65, 3.5]} r={0.12} h={0.04} color="#f2f0f6" rot={[0, 0, Math.PI / 2]} />
      </group>
      {/* lamp */}
      <group position={[-2.6, 0, -9]}>
        <Cyl p={[0, 2.2, 0]} r={0.05} h={4.4} color="#17151f" />
        <mesh position={[0, 4.4, 0]} material={glow('#ffd9a0', 3)}><sphereGeometry args={[0.18, 14, 10]} /></mesh>
        <GlowDisc p={[0, 4.4, 0.1]} s={4} color="#ffc27a" k={0.55} />
        <pointLight position={[0, 4.2, 0.5]} intensity={2.0} color="#ffc27a" distance={9} />
      </group>
    </group>
  );
};

/* ------------------------------------------------------------------ stage */
export const Stage = ({f}: {f: number}) => {
  const heads = useMemo(() => { const r = rng(3); return Array.from({length: 50}, (_, i) => ({x: (i % 25 - 12) * 0.5 + r() * 0.15, y: 0.4 + Math.floor(i / 25) * 0.25, z: 4.5 + Math.floor(i / 25) * 0.9, c: ['#1d1a2c', '#2a2438', '#241f33'][i % 3]})); }, []);
  void f;
  return (
    <group>
      <Plane p={[0, 0, -2]} s={[30, 30]} r={[-Math.PI / 2, 0, 0]} color="#1a1a2c" rough={0.3} />
      <Box p={[0, 0.12, -3.5]} s={[10, 0.24, 6]} color="#4a3626" rough={0.4} />
      <Plane p={[0, 3, -7]} s={[24, 9]} color="#1b0f1d" />
      {[-7, -4.5, -2, 0.5, 3, 5.5, 8].map((x, i) => <Box key={x} p={[x, 3, -6.8 + (i % 2) * 0.25]} s={[2.4, 7, 0.4]} color={i % 2 ? '#6e1d33' : '#7e2339'} shadow={false} />)}
      {heads.map((h, i) => (
        <mesh key={i} position={[h.x * 1.4, h.y, h.z]} material={std(h.c)}><sphereGeometry args={[0.2, 16, 12]} /></mesh>
      ))}
      <spotLight position={[0, 8, -1]} angle={0.34} penumbra={0.7} intensity={420} color="#fff0d8" distance={20} castShadow target-position={[0, 0, -3]} />
      <Shaft from={[0, 8, -1]} dir={[0, -1, -0.15]} len={8} w={3.6} k={0.18} color="#fff0d8" />
    </group>
  );
};

/* ------------------------------------------------------------------ snow night + moon */
export const Snow3 = ({f}: {f: number}) => {
  const sky = useMemo(() => gradTex([[0, '#0d1236'], [0.6, '#232a68'], [1, '#4a5a9a']], 4, 512), []);
  const skyM = useMemo(() => new MeshBasicMaterial({map: sky, side: BackSide, toneMapped: false}), [sky]);
  void f;
  return (
    <group>
      <mesh material={skyM} position={[0, 0, 0]}><sphereGeometry args={[60, 24, 16]} /></mesh>
      <GlowDisc p={[0, 4.2, -14]} s={26} color="#aab8ff" k={0.6} />
      <mesh position={[0, 4.2, -14]} material={glow('#e9ecff', 1.6)}><circleGeometry args={[4.4, 48]} /></mesh>
      <Plane p={[0, 0, -10]} s={[60, 60]} r={[-Math.PI / 2, 0, 0]} color="#c3cdf0" rough={0.8} />
      {[-12, -4, 8, 14].map((x, i) => <mesh key={x} position={[x, -0.6, -12 - (i % 2) * 4]} scale={[8, 1.2, 4]} material={std('#d4dcf8')}><sphereGeometry args={[1, 24, 12]} /></mesh>)}
    </group>
  );
};

export const VoidRoom = () => {
  const bg = useMemo(() => gradTex([[0, '#1a1b36'], [1, '#3a3c60']], 4, 256), []);
  return (
    <group>
      <mesh position={[0, 2, -9]} material={new MeshBasicMaterial({map: bg, toneMapped: false})}><planeGeometry args={[60, 30]} /></mesh>
      <Plane p={[0, 0, -4]} s={[40, 40]} r={[-Math.PI / 2, 0, 0]} color="#2a2c48" rough={0.4} />
    </group>
  );
};
export {C};
