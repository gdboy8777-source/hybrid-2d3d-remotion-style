/**
 * <Stage shot={…}/> = one cinematic shot:
 *   3D set  +  2D inked sprites standing in it  +  real camera (dolly/orbit/crane/handheld/rack-focus)
 *   +  depth-aware post  +  3D-tracked 2D UI (orb timers)  +  free 2D overlays.
 */
import React, {useLayoutEffect} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {ENVS, EnvName, mergeGrade} from './envs';
import {Actor, ActorSpec, orbWorldPos} from './Actor';
import {StageCtx, StageState} from './stageCtx';
import {CamSpec, CamState, evalCam} from './camera';
import {Grade, Post} from './Post';
import {LightFx} from './characterCanvas';
import {clamp} from './util';
import {FONT_DISPLAY, FONT_BN} from './fonts';
import {num} from '../channel';

export interface ShotSpec {
  env: EnvName;
  dur: number; // seconds
  cam: CamSpec;
  actors?: ActorSpec[];
  /** extra 3D children (props, extra lights…) */
  extras?: React.ReactNode;
  grade?: Partial<Grade>;
  light?: Partial<LightFx>;
  overlay?: React.ReactNode;
  /** frames of whip-pan blur at the head / tail of the shot (cut hides at the peak) */
  whipIn?: number;
  whipOut?: number;
  fadeIn?: number; // frames, from black
  fadeOut?: number;
  /** letterbox fraction (channel.letterbox) */
  bar?: number;
  numerals?: 'bn' | 'latin';
}

const CamApply: React.FC<{cam: CamState}> = ({cam}) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    camera.position.set(...cam.pos);
    camera.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
    camera.fov = cam.fov;
    camera.near = 0.1;
    camera.far = 80;
    camera.aspect = size.width / size.height;
    camera.lookAt(...cam.look);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  });
  return null;
};

function project(cam: CamState, aspect: number, p: [number, number, number]) {
  const c = new THREE.PerspectiveCamera(cam.fov, aspect, 0.1, 80);
  c.position.set(...cam.pos);
  c.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
  c.lookAt(...cam.look);
  c.updateMatrixWorld(true);
  const v = new THREE.Vector3(...p);
  const dist = v.distanceTo(c.position);
  v.project(c);
  return {x: v.x, y: v.y, behind: v.z > 1, dist};
}

const fmtClock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

export const Stage: React.FC<{shot: ShotSpec}> = ({shot}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const env = ENVS[shot.env];
  const cam = evalCam(shot.cam, t, shot.dur);
  const light: LightFx = {...env.light, ...(shot.light ?? {})};
  const grade: Grade = mergeGrade({...env.grade, ...(shot.grade ?? {})});
  const total = Math.round(shot.dur * fps);

  const wIn = shot.whipIn ? Math.pow(1 - clamp(frame / shot.whipIn), 1.6) : 0;
  const wOut = shot.whipOut ? Math.pow(clamp((frame - (total - shot.whipOut)) / shot.whipOut), 1.6) : 0;
  const whip = Math.max(wIn, wOut);
  const fadeIn = shot.fadeIn ? 1 - clamp(frame / shot.fadeIn) : 0;
  const fadeOut = shot.fadeOut ? clamp((frame - (total - shot.fadeOut)) / shot.fadeOut) : 0;

  const state: StageState = {t, frame, fps, cam, light};
  const Env = env.C;
  const aspect = width / height;
  const tanH = Math.tan((cam.fov * Math.PI) / 360);

  return (
    <div style={{position: 'absolute', inset: 0, background: '#000', overflow: 'hidden'}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: cam.fov, near: 0.1, far: 80, position: cam.pos}}
        gl={{antialias: false, toneMapping: THREE.NoToneMapping}}
        dpr={1}
      >
        <StageCtx.Provider value={state}>
          <color attach="background" args={[env.bg]} />
          <fog attach="fog" args={env.fog} />
          <CamApply cam={cam} />
          <Env />
          {(shot.actors ?? []).map((a, i) => (
            <Actor key={i} tint={env.tint} {...a} />
          ))}
          {shot.extras}
          <Post focus={cam.focusDist} aperture={cam.aperture} whip={whip} frame={frame} fade={Math.max(fadeIn, fadeOut)} bar={shot.bar ?? 0.065} grade={grade} />
        </StageCtx.Provider>
      </ThreeCanvas>

      {/* 3D-tracked 2D UI: timers that follow the orbs in perspective */}
      {(shot.actors ?? []).map((a, i) => {
        if (!a.orb || a.orb.label === false || (!a.orb.timer && a.orb.timer !== 0 && !a.orb.text)) return null;
        const p = project(cam, aspect, orbWorldPos(a, t));
        if (p.behind || Math.abs(p.x) > 1.3 || Math.abs(p.y) > 1.3) return null;
        const px = clamp((0.13 * height) / (2 * tanH * p.dist), 11, 64) * (a.orb.size ?? 1) ** 0.3;
        const coc = cam.aperture * (Math.abs(p.dist - cam.focusDist) / p.dist) * (height / 1080) * 0.45;
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: ((p.x + 1) / 2) * width, top: ((1 - p.y) / 2) * height + px * 1.5,
              transform: 'translate(-50%,0)', textAlign: 'center', fontFamily: `${FONT_DISPLAY}, ${FONT_BN}`, fontWeight: 800,
              fontSize: px, color: '#fff', letterSpacing: '0.02em', whiteSpace: 'nowrap',
              WebkitTextStroke: `${px * 0.1}px rgba(20,16,36,0.9)`, paintOrder: 'stroke fill',
              filter: `blur(${Math.min(coc, 14)}px) drop-shadow(0 0 ${px * 0.25}px rgba(255,200,80,0.5))`,
            }}
          >
            {a.orb.text ? <div style={{fontVariant: 'small-caps'}}>{a.orb.text}</div> : null}
            {a.orb.timer !== undefined ? <div style={{fontSize: a.orb.text ? px * 0.7 : px, opacity: a.orb.text ? 0.8 : 1}}>{num(fmtClock(a.orb.timer + t), {numerals: shot.numerals ?? 'latin'})}</div> : null}
          </div>
        );
      })}

      {shot.overlay}
    </div>
  );
};
