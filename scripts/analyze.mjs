// Reference-video analyser  ->  docs/reference/*
//   node scripts/analyze.mjs <video.mp4> [--sheet=8] [--thr=0.3]
// Produces, in this order (this order matters - see skills/hybrid-2d3d-remotion/SKILL.md §1):
//   1. probe       : resolution / fps / duration
//   2. letterbox   : cropdetect  -> exact picture rectangle (the source has 68 px bars!)
//   3. cuts.json   : scene-cut list + mean/median shot length   (NEVER assume a shot length)
//   4. speech-timing.json : audio activity windows (silencedetect) = master clock for the storyboard
//   5. sheets      : contact sheets, 1 frame / N s, time-stamped (out/analysis/sheet_XX.jpg)
// Needs ffmpeg: uses `ffmpeg-static` when installed, otherwise the `ffmpeg` on PATH ($FFMPEG overrides).
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';

const args = process.argv.slice(2);
const video = args.find((a) => !a.startsWith('--'));
if (!video) { console.error('usage: node scripts/analyze.mjs <video.mp4> [--sheet=8] [--thr=0.3]'); process.exit(1); }
const opt = (k, d) => Number((args.find((a) => a.startsWith(`--${k}=`)) ?? `--${k}=${d}`).split('=')[1]);
const every = opt('sheet', 8), thr = opt('thr', 0.3);

let ff = process.env.FFMPEG ?? 'ffmpeg';
try { ff = createRequire(import.meta.url)('ffmpeg-static') ?? ff; } catch { /* use PATH */ }
const run = (a) => spawnSync(ff, ['-hide_banner', ...a], {encoding: 'utf8', maxBuffer: 1 << 28});
const outRef = path.resolve('docs/reference'), outSheets = path.resolve('out/analysis');
fs.mkdirSync(outRef, {recursive: true}); fs.mkdirSync(outSheets, {recursive: true});

// 1. probe
const probe = run(['-i', video]).stderr;
const dur = (() => { const m = /Duration: (\d+):(\d+):([\d.]+)/.exec(probe); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; })();
console.log('probe:', /Stream.*Video.*/.exec(probe)?.[0]?.trim(), '| duration', dur.toFixed(2), 's');

// 2. letterbox
const cd = run(['-ss', String(Math.min(100, dur / 3)), '-t', '5', '-i', video, '-vf', 'cropdetect=24:2:0', '-f', 'null', '-']).stderr;
const crops = [...cd.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].map((m) => m[0]);
const top = Object.entries(crops.reduce((a, c) => ({...a, [c]: (a[c] ?? 0) + 1}), {})).sort((a, b) => b[1] - a[1])[0];
console.log('letterbox:', top?.[0] ?? 'none');

// 3. cuts
const sc = run(['-i', video, '-vf', `scale=320:-1,select='gt(scene,${thr})',showinfo`, '-an', '-f', 'null', '-']).stderr;
const cuts = [0, ...[...sc.matchAll(/pts_time:([\d.]+)/g)].map((m) => +m[1])];
const shots = cuts.map((s, i) => ({i: i + 1, start: s, end: cuts[i + 1] ?? dur, len: +((cuts[i + 1] ?? dur) - s).toFixed(2)}));
const lens = shots.map((s) => s.len).sort((a, b) => a - b);
const meta = {count: shots.length, mean_len_s: +(dur / shots.length).toFixed(2), median_len_s: lens[lens.length >> 1], min_len_s: lens[0], max_len_s: lens.at(-1), letterbox: top?.[0], threshold: thr};
fs.writeFileSync(path.join(outRef, 'cuts.json'), JSON.stringify({meta, shots}, null, 1));
console.log('cuts:', meta);

// 4. audio activity (speech/music windows)
const sd = run(['-i', video, '-vn', '-af', 'silencedetect=noise=-38dB:d=0.35', '-f', 'null', '-']).stderr;
const starts = [...sd.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
const ends = [...sd.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
const act = []; let t = 0;
for (let i = 0; i <= starts.length; i++) { const s = starts[i] ?? dur; if (s - t > 0.2) act.push([+t.toFixed(2), +s.toFixed(2)]); t = ends[i] ?? dur; }
fs.writeFileSync(path.join(outRef, 'speech-timing.json'), JSON.stringify({note: 'audio-activity windows (silencedetect); use scripts/transcribe.py for words', segments: act}));
console.log('audio windows:', act.length);

// 5. contact sheets (5x4 per sheet)
const r = run(['-i', video, '-vf', `fps=1/${every},scale=384:-1,drawtext=text='%{pts\\:hms}':x=4:y=4:fontcolor=white:box=1:boxcolor=black@0.6:fontsize=16,tile=5x4`, '-an', path.join(outSheets, 'sheet_%02d.jpg'), '-y', '-loglevel', 'error']);
console.log('sheets ->', outSheets, r.status === 0 ? 'ok' : r.stderr);
console.log('\nNEXT: look at every sheet, write the storyboard against cuts.json, then use scripts/compare.mjs for each shot.');
