// Prints durationInFrames of a composition (CI needs it to split a render into chunks; v3 hard-coded 896 and dropped frames).
//   node scripts/frames-of.mjs Episode-bn-demo
import {bundle} from '@remotion/bundler';
import {selectComposition} from '@remotion/renderer';
import path from 'node:path';
const id = process.argv[2];
if (!id) { console.error('usage: frames-of.mjs <composition id>'); process.exit(2); }
const serveUrl = await bundle({entryPoint: path.resolve('src/index.ts')});
const c = await selectComposition({serveUrl, id, chromiumOptions: {gl: 'swangle'}, logLevel: 'error'});
console.log(c.durationInFrames);
