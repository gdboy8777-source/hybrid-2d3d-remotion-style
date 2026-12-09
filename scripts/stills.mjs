// QA tool: renders ONE still per shot (mid-point) -> out/stills/*.png  (+ optional contact sheet via ffmpeg)
// usage: node scripts/stills.mjs [scale=0.5] [filter]
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';

const scale = Number(process.argv[2] ?? 0.5);
const filter = process.argv[3] ?? '';
const gl = process.env.GL ?? 'swangle';
const out = path.resolve(process.env.OUT ?? 'out/stills');
fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const ids = (await import('node:child_process')).execSync('npx remotion compositions src/index.ts --quiet', {encoding: 'utf8'})
  
  .split(/\s+/).map((x) => x.trim()).filter((x) => x.startsWith('S-') && x.includes(filter));
for (const id of ids) {
  const comp = await selectComposition({serveUrl, id});
  const frame = Math.floor(comp.durationInFrames * 0.55);
  await renderStill({composition: comp, serveUrl, frame, scale, output: path.join(out, `${id}.jpg`), chromiumOptions: {gl}, timeoutInMilliseconds: 180000, imageFormat: 'jpeg', jpegQuality: 88});
  console.log('✓', id, 'frame', frame);
}
