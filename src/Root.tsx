import React from 'react';
import {Composition} from 'remotion';
import {FPS, H, W} from './theme';
import {Film, ShotView, totalFrames} from './ShotView';
import {DEMO} from './story/demo';
import {Showcase, TOTAL_FRAMES, FPS as SHOW_FPS} from './ink25d/Showcase';
import {Episode, timeline, epFps, validateStoryboard} from './ink25d/episode';
import type {Storyboard} from './ink25d/episode';
import demo from '../episodes/demo.json';
import bnDemo from '../episodes/bn-demo.json';
import itDemo from '../episodes/it-demo.json';
import v6Lab from '../episodes/v6-lab.json';
import itRef from '../episodes/it-ref.json';
import itRef7 from '../episodes/it-ref7.json';

/**
 * v5: TWO engines live here.
 *  - ink25d  (DEFAULT, matches the reference): 2D inked characters billboarded in a lit 3D set  -> compositions `Episode-<id>`, `Showcase`
 *  - legacy 3D (v1-v4 hybrid, shaded 3D characters; kept for the 3D-only shots, NOT the reference look) -> `Demo`, `S-<id>`
 * Add a video = drop `episodes/<id>.json` (scripts/it-narration.py makes one from a script) and register it below.
 */
const EPISODES: Record<string, Storyboard> = {
  'it-demo': itDemo as unknown as Storyboard,
  'v6-lab': v6Lab as unknown as Storyboard,
  'it-ref': itRef as unknown as Storyboard,
  'it-ref7': itRef7 as unknown as Storyboard,
  demo: demo as unknown as Storyboard,
  'bn-demo': bnDemo as unknown as Storyboard,
};
for (const [id, sb] of Object.entries(EPISODES)) for (const i of validateStoryboard(sb)) console[i.sev === 'error' ? 'error' : 'warn'](`[episode ${id}] beat ${i.beat ?? '-'}: ${i.msg}`);

export const Root: React.FC = () => (
  <>
    {Object.entries(EPISODES).map(([id, sb]) => (
      <Composition key={id} id={`Episode-${id}`} component={Episode} defaultProps={{sb}} durationInFrames={Math.max(1, timeline(sb).total)} fps={epFps(sb)} width={1920} height={1080} />
    ))}
    <Composition id="Showcase" component={Showcase} durationInFrames={TOTAL_FRAMES} fps={SHOW_FPS} width={1920} height={1080} />
    <Composition id="Demo" component={Film} durationInFrames={totalFrames(DEMO)} fps={FPS} width={W} height={H} defaultProps={{shots: DEMO, quality: 40}} />
    {DEMO.map((s) => (
      <Composition key={s.id} id={`S-${s.id}`} component={ShotView} durationInFrames={Math.round(s.dur * FPS)} fps={FPS} width={W} height={H} defaultProps={{shot: s, quality: 40}} />
    ))}
  </>
);
