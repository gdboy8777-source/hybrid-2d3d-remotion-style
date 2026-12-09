import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Stage, ShotSpec} from '../style/Stage';
import {AgeStamp, Caption, NotebookInsert, SourceTag, Title} from '../style/Overlays';
import {PhoneInsert, BooksInsert} from '../style/Inserts';
import {compileBeat} from './recipes';
import {resolveOrbs, validateStoryboard} from './validate';
import {channelOf} from '../channel';
import type {Channel} from '../channel';
import type {Beat, Storyboard} from './types';

/** default; real value = storyboard.fps ?? channel.fps — use `epFps(sb)` */
export const EP_FPS = 30;
export const epFps = (sb: Storyboard) => sb.fps ?? channelOf(sb.channel).fps ?? EP_FPS;

/** Frame boundaries come from ABSOLUTE rounded times, so cuts never drift off the narration. */
export function timeline(sb: Storyboard, fps = epFps(sb)) {
  const t0 = sb.beats[0]?.start ?? 0;
  const frames = sb.beats.map((b) => Math.round((b.start - t0) * fps));
  const end = Math.round(((sb.beats[sb.beats.length - 1]?.end ?? 0) - t0) * fps);
  return {from: frames, dur: frames.map((f, i) => (i + 1 < frames.length ? frames[i + 1] : end) - f), total: end};
}

function overlayFor(b: Beat, ch: Channel, captions: boolean): React.ReactNode {
  const parts: React.ReactNode[] = [];
  if (b.tag) parts.push(<SourceTag key="tag" text={b.tag} start={4} />);
  if (b.stamp) parts.push(<AgeStamp key="stamp" y={b.stamp.y} m={b.stamp.m} d={b.stamp.d} top="12%" size={44} start={4} lang={ch.lang} numerals={ch.numerals} />);
  if (b.title) parts.push(<Title key="title" words={b.title.words} hi={b.title.hi} start={6} top="46%" size={44} />);
  if (captions && b.caption) parts.push(<Caption key="cap" text={b.caption} start={2} />);
  return parts.length ? <>{parts}</> : undefined;
}

export const Episode: React.FC<{sb: Storyboard}> = ({sb}) => {
  const ch = channelOf(sb.channel);
  const fps = epFps(sb);
  const tl = useMemo(() => timeline(sb, fps), [sb, fps]);
  const issues = useMemo(() => validateStoryboard(sb), [sb]);
  const errors = issues.filter((i) => i.sev === 'error');
  // fail LOUDLY with the beat number instead of crashing inside WebGL (audit v4 B3)
  if (errors.length) throw new Error('Storyboard invalid:\n' + errors.map((e) => `  beat ${e.beat ?? '-'}: ${e.msg}`).join('\n'));
  const beats = useMemo(() => resolveOrbs(sb.beats), [sb]);
  const captions = sb.captions ?? ch.captions;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {sb.audio ? <Audio src={staticFile(sb.audio)} startFrom={Math.round((sb.beats[0]?.start ?? 0) * fps)} /> : null}
      {beats.map((b, i) => {
        const d = Math.max(1, tl.dur[i]);
        return (
          <Sequence key={i} from={tl.from[i]} durationInFrames={d}>
            {b.framing === 'insert' && b.insert ? (
              b.insert.kind === 'phone' ? <PhoneInsert headline={b.insert.headline} sub={b.insert.sub} stamp={b.insert.stamp} tag={b.insert.tag} dur={d / fps} />
              : b.insert.kind === 'books' ? <BooksInsert word={b.insert.word} special={b.insert.special} cite={b.insert.cite} dur={d / fps} />
              : <NotebookInsert lines={b.insert.lines} dur={d / fps} />
            ) : (
              <Stage shot={{...compileBeat(b, i), dur: d / fps, bar: ch.letterbox, numerals: ch.numerals, overlay: overlayFor(b, ch, captions)} as ShotSpec} />
            )}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
