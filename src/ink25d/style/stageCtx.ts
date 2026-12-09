import {createContext, useContext} from 'react';
import {CamState} from './camera';
import {LightFx} from './characterCanvas';

export interface StageState {
  t: number; // seconds into the shot
  frame: number; // frames into the shot
  fps: number;
  cam: CamState;
  light: LightFx;
}
export const StageCtx = createContext<StageState>(null as unknown as StageState);
export const useStage = () => useContext(StageCtx);
