import {useThree} from '@react-three/fiber';
import type {PerspectiveCamera} from 'three';
import {NoToneMapping} from 'three';
import {useLayoutEffect} from 'react';
import type {CamState, Shot, V3} from '../types';
import {GRADES} from '../theme';
import {applyCam} from './camera';
import {Character3D, castPos, orbPos} from './Character3D';
import {Orb3D, Dust, Snow, Rain} from './Fx3D';
import {Post} from './Post';
import {BusInterior, Cafeteria, Hallway, Library, Lights, Snow3, Stage, Street, VoidRoom} from './rooms';
import {Shaft} from './prims';
import {Auditorium} from './Audience';
import {hashStr} from '../lib/math';

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export const Scene3D = ({shot, f, u, cam, quality}: {shot: Shot; f: number; u: number; cam: CamState; quality: number}) => {
  const three = useThree();
  const camera = three.camera as PerspectiveCamera;
  useLayoutEffect(() => { three.gl.toneMapping = NoToneMapping; }, [three.gl]);
  applyCam(camera, cam);

  const mood = shot.mood ?? 'day';
  let focus = dist(cam.p, cam.t);
  const fo = shot.dof?.focus;
  if (typeof fo === 'number') focus = fo;
  else if (Array.isArray(fo)) focus = dist(cam.p, fo as V3);
  else if (typeof fo === 'string') {
    const c = shot.cast.find((x) => x.who === fo);
    if (c) { const p = castPos(c, u); focus = dist(cam.p, [p[0], p[1] + (c.sit ? 1.0 : 1.3), p[2]]); }
  }
  const seed = hashStr(shot.id);
  const orbs = shot.cast.filter((c) => c.orb);
  const fx = shot.fx ?? {};
  const at: V3 = cam.t;
  const rooms = {
    cafeteria: <Cafeteria f={f} crowd={(shot.props?.crowd as number) ?? 3} mood={mood} />,
    hallway: <Hallway f={f} mood={mood} />,
    library: <Library f={f} />,
    bus: <BusInterior f={f} mood={mood} />,
    street: <Street f={f} mood={mood} />,
    stage: <Stage f={f} />,
    auditorium: <Auditorium f={f} />,
    snow: <Snow3 f={f} />,
    void: <VoidRoom />,
  } as const;

  return (
    <>
      <Lights mood={mood === 'warm' ? 'warm' : mood} f={f} />
      {rooms[shot.room]}
      {shot.cast.map((c, i) => <Character3D key={`${c.who}${i}`} c={c} f={f} u={u} seed={seed + i * 13} />)}
      {orbs.map((c, i) => <Orb3D key={`o${i}`} p={orbPos(c, u, f)} size={c.orb!.size ?? 1} light={i < 2} f={f + i * 17} />)}
      {fx.dust ? <Dust f={f} n={fx.dust} center={[at[0], 0.2, at[2] + 1]} spread={[8, 4, 9]} /> : null}
      {fx.sparks ? <Dust f={f * 2} n={fx.sparks} center={[at[0], 0.4, at[2]]} spread={[4, 3, 4]} color="#ffd36a" size={0.07} opacity={0.9} seed={31} /> : null}
      {fx.snow ? <Snow f={f} n={fx.snow} center={[at[0], 0, at[2]]} /> : null}
      {fx.rain ? <Rain f={f} n={fx.rain} center={[at[0], 0, at[2]]} /> : null}
      {fx.shafts ? <Shaft from={[-5, 6, at[2] - 6]} dir={[0.5, -1, 0.9]} len={12} w={4} k={0.12 * fx.shafts} /> : null}
      <Post focus={focus} aperture={shot.dof?.aperture ?? 0.5} grade={GRADES[shot.grade ?? 'cool']} frame={f} quality={quality} />
    </>
  );
};
