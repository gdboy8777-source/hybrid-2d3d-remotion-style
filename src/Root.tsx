import {Composition} from 'remotion';
import {FPS, H, W} from './theme';
import {Film, ShotView, totalFrames} from './ShotView';
import {DEMO} from './story/demo';

export const Root = () => (
  <>
    <Composition id="Demo" component={Film} durationInFrames={totalFrames(DEMO)} fps={FPS} width={W} height={H} defaultProps={{shots: DEMO, quality: 40}} />
    {DEMO.map((s) => (
      <Composition key={s.id} id={`S-${s.id}`} component={ShotView} durationInFrames={Math.round(s.dur * FPS)} fps={FPS} width={W} height={H} defaultProps={{shot: s, quality: 40}} />
    ))}
  </>
);
