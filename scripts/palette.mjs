// Mean colour of stills (letterbox bars removed, same crop as analyze-video.sh) + PASS/FAIL against the CHANNEL's band.
//   node scripts/palette.mjs out/stills/*.png [--channel=night-toon]
// PNG is decoded in pure Node (no ffmpeg needed); JPEG falls back to ffmpeg (bash scripts/ffmpeg-path.sh).
// Exit code 1 if any still is outside the band — a QA number must be able to fail.
import fs from 'node:fs';
import zlib from 'node:zlib';
import {spawnSync} from 'node:child_process';

const args = process.argv.slice(2);
const chId = (args.find((a) => a.startsWith('--channel=')) || '--channel=night-toon').split('=')[1];
const chFile = `channels/${chId}.json`;
if (!fs.existsSync(chFile)) { console.error(`unknown channel ${chId} (no ${chFile})`); process.exit(2); }
const ch = JSON.parse(fs.readFileSync(chFile, 'utf8'));
const BAND = ch.grade; // {v:[lo,hi], s:[lo,hi], meanV, meanS}  -- single source of truth, shared with lint + runtime

function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let p = 8, w = 0, h = 0, bpp = 0, depth = 8, ctype = 2, il = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (type === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; ctype = d[9]; il = d[12]; }
    else if (type === 'IDAT') idat.push(d);
    p += 12 + len;
  }
  if (depth !== 8 || il !== 0 || ![2, 6].includes(ctype)) throw new Error(`unsupported PNG (depth ${depth}, colour type ${ctype}, interlace ${il})`);
  bpp = ctype === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), o = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[o + x - bpp] : 0, b = y ? out[o - stride + x] : 0, c = x >= bpp && y ? out[o - stride + x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[o + x] = v & 255;
    }
  }
  return {w, h, bpp, data: out};
}
function meanRgb(file) {
  if (/\.png$/i.test(file)) {
    const {w, h, bpp, data} = decodePng(fs.readFileSync(file));
    const y0 = Math.round(h * 0.063), y1 = Math.round(h * (1 - 0.063)); // cut the 6.3 % letterbox like analyze-video.sh
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = y0; y < y1; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * bpp; r += data[i]; g += data[i + 1]; b += data[i + 2]; n++; }
    return [r / n, g / n, b / n].map(Math.round);
  }
  const ff = spawnSync('bash', [new URL('./ffmpeg-path.sh', import.meta.url).pathname]);
  if (ff.status !== 0) throw new Error(String(ff.stderr));
  const r = spawnSync(String(ff.stdout).trim(), ['-v', 'error', '-i', file, '-vf', 'crop=iw:ih*0.874:0:ih*0.063,scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  if (!r.stdout || r.stdout.length < 3) throw new Error(`cannot decode ${file}: ${r.stderr}`);
  return [...r.stdout.slice(0, 3)];
}
const hsv = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return {v: mx, s: mx === 0 ? 0 : (mx - mn) / mx}; };

const files = args.filter((a) => !a.startsWith('--'));
if (!files.length) { console.error('usage: node scripts/palette.mjs out/stills/*.png [--channel=id]   (no files matched — render stills first)'); process.exit(2); }
let n = 0, sv = 0, ss = 0, bad = 0;
for (const f of files) {
  if (!fs.existsSync(f)) { console.error(`missing ${f}`); bad++; continue; }
  let c; try { c = meanRgb(f); } catch (e) { console.error(`${f}: ${e.message}`); bad++; continue; }
  const h = hsv(c);
  const ok = h.v >= BAND.v[0] && h.v <= BAND.v[1] && h.s >= BAND.s[0] && h.s <= BAND.s[1];
  if (!ok) bad++;
  n++; sv += h.v; ss += h.s;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${f}  rgb(${c.join(',')})  V ${h.v.toFixed(3)}  S ${h.s.toFixed(3)}`);
}
if (n) console.log(`\nmean V ${(sv / n).toFixed(3)}  S ${(ss / n).toFixed(3)}   channel ${chId}: film mean V ${BAND.meanV} / S ${BAND.meanS}   band V ${BAND.v.join('-')}  S ${BAND.s.join('-')}`);
process.exit(bad ? 1 : 0);
