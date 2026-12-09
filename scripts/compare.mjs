// Side-by-side QA: SOURCE frame (left)  |  OUR render (right)  ->  out/compare/<id>.jpg
//   node scripts/compare.mjs <video.mp4> <compositionId> <sourceSeconds> [frame=60] [scale=0.5]
// This is the loop the first two agents (and the first version of this repo) never ran: every shot is judged
// against the *same moment of the reference*, not against our own memory of it.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const [video, id, sec, frame = '60', scale = '0.5'] = process.argv.slice(2);
if (!video || !id || sec === undefined) { console.error('usage: node scripts/compare.mjs <video.mp4> <compositionId> <sourceSeconds> [frame] [scale]'); process.exit(1); }
let ff = process.env.FFMPEG ?? 'ffmpeg';
try { ff = createRequire(import.meta.url)('ffmpeg-static') ?? ff; } catch { /* PATH */ }

const out = path.resolve('out/compare'); fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const comp = await selectComposition({serveUrl, id});
const ours = path.join(out, `${id}.ours.jpg`), src = path.join(out, `${id}.src.jpg`);
await renderStill({composition: comp, serveUrl, frame: Number(frame), scale: Number(scale), output: ours, chromiumOptions: {gl: process.env.GL ?? 'swangle'}, imageFormat: 'jpeg', jpegQuality: 90, timeoutInMilliseconds: 180000});
const h = Math.round(1080 * Number(scale));
spawnSync(ff, ['-y', '-loglevel', 'error', '-ss', sec, '-i', video, '-frames:v', '1', '-vf', `scale=-2:${h}`, src]);
const r = spawnSync(ff, ['-y', '-loglevel', 'error', '-i', src, '-i', ours, '-filter_complex', 'hstack=inputs=2', path.join(out, `${id}.jpg`)], {encoding: 'utf8'});
console.log(r.status === 0 ? `wrote out/compare/${id}.jpg  (left = source @${sec}s, right = ours @frame ${frame})` : r.stderr);
