import {AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import type {Shot} from './types';
import {FPS, LB, VH, W} from './theme';
import {cameraAt} from './three/camera';
import {Scene3D} from './three/Scene3D';
import {Caption, Fade, Notebook, OrbLabels, SourceTag, Title} from './ui/Overlays';
import {hashStr} from './lib/math';

export const ShotView = ({shot, quality = 40}: {shot: Shot; quality?: number}) => {
  const f = useCurrentFrame();
  const {durationInFrames: dur} = useVideoConfig();
  const u = f / Math.max(1, dur - 1);
  const cam = cameraAt(shot.cam, u, f, hashStr(shot.id) % 50);
  return (
    <Fade f={f} dur={dur} n={shot.fade ?? 0}>
      <div style={{position: 'absolute', left: 0, top: LB, width: W, height: VH, overflow: 'hidden'}}>
        <ThreeCanvas width={W} height={VH} shadows dpr={1} gl={{antialias: false, preserveDrawingBuffer: true}} camera={{fov: cam.fov, near: 0.1, far: 90, position: cam.p}}>
          <Scene3D shot={shot} f={f} u={u} cam={cam} quality={quality} />
        </ThreeCanvas>
        <OrbLabels cast={shot.cast} cam={cam} f={f} u={u} />
        {shot.insert === 'notebook' && <Notebook f={f} />}
        {shot.title && <Title t={shot.title} f={f} />}
        {shot.src && <SourceTag text={shot.src} f={f} />}
      </div>
      {shot.caption && <Caption text={shot.caption} f={f} />}
    </Fade>
  );
};

export const Film = ({shots, quality = 40}: {shots: Shot[]; quality?: number}) => {
  let t = 0;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {shots.map((s) => {
        const from = t, d = Math.round(s.dur * FPS);
        t += d;
        return <Sequence key={s.id} from={from} durationInFrames={d} name={s.id}><ShotView shot={s} quality={quality} /></Sequence>;
      })}
    </AbsoluteFill>
  );
};
export const totalFrames = (shots: Shot[]) => shots.reduce((a, s) => a + Math.round(s.dur * FPS), 0);
