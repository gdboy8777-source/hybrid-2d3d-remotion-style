// Usage: node scripts/stills.mjs 30 170 290 [--comp=Episode-bn-demo] [--scale=0.5] [--gl=swangle]
// Output: out/stills/<comp>_f0030.png   (v3 wrote f0030.png for EVERY composition, so a second comp silently overwrote the first)
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition} from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const args = process.argv.slice(2);
const opt = (k, d) => (args.find((a) => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const frames = args.filter((a) => /^\d+$/.test(a)).map(Number);
const scale = Number(opt('scale', 0.5)), comp = opt('comp', 'Showcase'), gl = opt('gl', 'swangle');
if (!frames.length) { console.error('usage: node scripts/stills.mjs <frame> [frame…] [--comp=id] [--scale=0.5] [--gl=swangle]'); process.exit(2); }
const out = path.resolve('out/stills');
fs.mkdirSync(out, {recursive: true});
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const chromiumOptions = {gl};
let composition;
try { composition = await selectComposition({serveUrl, id: comp, chromiumOptions}); }
catch (e) { console.error(`composition "${comp}" not found / failed to load:\n${e.message}`); process.exit(1); }
let bad = 0;
for (const frame of frames) {
  if (frame >= composition.durationInFrames) { console.error(`frame ${frame} is outside ${comp} (0–${composition.durationInFrames - 1}) — skipped`); bad++; continue; }
  await renderStill({composition, serveUrl, frame, scale, chromiumOptions, output: path.join(out, `${comp}_f${String(frame).padStart(4, '0')}.png`)});
  console.log('rendered', comp, frame);
}
process.exit(bad ? 1 : 0);
