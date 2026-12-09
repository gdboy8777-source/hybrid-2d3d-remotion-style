// Rule check for a storyboard. Thresholds come from the CHANNEL json (channels/<id>.json), names from the kit sources.  Exit 1 on failure.
//   node scripts/storyboard-lint.mjs episodes/bn-demo.json [--channel=id]
import fs from 'node:fs';
const file = process.argv[2];
if (!file || !fs.existsSync(file)) { console.error('usage: storyboard-lint.mjs episodes/<name>.json [--channel=id]'); process.exit(2); }
const sb = JSON.parse(fs.readFileSync(file, 'utf8'));
const chId = (process.argv.find((a) => a.startsWith('--channel=')) || `--channel=${sb.channel || 'night-toon'}`).split('=')[1];
const ch = JSON.parse(fs.readFileSync(`channels/${chId}.json`, 'utf8')), G = ch.grammar;
const b = sb.beats || [];
if (!b.length) { console.log('FAIL  storyboard has no beats'); process.exit(1); }

// names come from the source of truth (no copy that can drift)
const src = (f) => fs.readFileSync(f, 'utf8');
const looks = [...src('src/ink25d/style/characterCanvas.ts').matchAll(/^  (\w+): \{hair:/gm)].map((m) => m[1]);
const faces = (src('src/ink25d/style/characterCanvas.ts').match(/export type Face = ([^;]+);/)?.[1] || '').match(/'(\w+)'/g)?.map((s) => s.slice(1, -1)) || [];
const envs = [...(src('src/ink25d/style/envs/index.tsx').match(/export const ENVS = \{([\s\S]*?)\n\} (?:as|satisfies)/)?.[1] || '').matchAll(/^  (\w+):/gm)].map((m) => m[1]);
const framings = ['close', 'ots', 'two', 'wide', 'orbs', 'face2', 'insert']; // v6: face2

const errs = [], warn = [];
const d = b.map((x) => x.end - x.start), med = [...d].sort((x, y) => x - y)[d.length >> 1];
const total = b[b.length - 1].end - b[0].start;
const cnt = (k) => b.filter((x) => x.framing === k).length / b.length;
b.forEach((x, i) => {
  const at = `beat ${i}`;
  if (!(x.end > x.start)) errs.push(`${at}: end must be > start`);
  if (i && Math.abs(x.start - b[i - 1].end) > 0.02) errs.push(`${at} not contiguous with beat ${i - 1}`);
  if (envs.length && !envs.includes(x.env)) errs.push(`${at}: unknown env "${x.env}" (have ${envs.join(', ')})`);
  if (!framings.includes(x.framing)) errs.push(`${at}: unknown framing "${x.framing}"`);
  if (x.framing !== 'insert' && !(x.cast && x.cast.length)) errs.push(`${at}: empty cast`);
  for (const c of x.cast || []) if (looks.length && !looks.includes(c)) errs.push(`${at}: unknown cast "${c}" (have ${looks.join(', ')})`);
  if (x.face && faces.length && !faces.includes(x.face)) errs.push(`${at}: unknown face "${x.face}" (have ${faces.join(', ')})`);
  if (x.framing === 'insert' && !(x.insert && x.insert.lines && x.insert.lines.length)) errs.push(`${at}: insert needs insert.lines`);
  if (x.speaker !== undefined && !(x.cast || [])[x.speaker]) errs.push(`${at}: speaker ${x.speaker} not in cast`);
  if (x.orb === 'cont' && i === 0) errs.push(`${at}: orb 'cont' on first beat`);
});
if (med < G.medianShot[0] || med > G.medianShot[1]) errs.push(`median shot ${med.toFixed(2)} s — wanted ${G.medianShot.join('–')} (reference 2.3–2.8 s)`);
if (d.filter((x) => x < 0.9).length / d.length > G.shortShotShare) warn.push(`more than ${G.shortShotShare * 100} % of shots shorter than 0.9 s`);
if (Math.max(...d) > G.maxShot) errs.push(`a shot lasts ${Math.max(...d).toFixed(1)} s — max ${G.maxShot}; split it`);
if (cnt('wide') > G.wideMax) errs.push(`wide shots ${(cnt('wide') * 100) | 0} % — wides are punctuation (< ${G.wideMax * 100} %)`);
if (cnt('close') + cnt('ots') + cnt('two') < G.closeOtsTwoMin) errs.push(`close + ots + two must be ≥ ${G.closeOtsTwoMin * 100} % of shots`);
let last = b[0].start, maxGap = 0;
for (const x of b) if (x.framing === 'insert') { maxGap = Math.max(maxGap, x.start - last); last = x.start; }
maxGap = Math.max(maxGap, b[b.length - 1].end - last);
if (total > 60 && maxGap > G.insertEverySec) warn.push(`no insert (notebook/phone/table) for ${maxGap.toFixed(0)} s — reference has one every 20–30 s`);
for (let i = 1; i < b.length; i++) if (b[i].framing === b[i - 1].framing && b[i].env === b[i - 1].env && (b[i].cast || [])[0] === (b[i - 1].cast || [])[0] && b[i].framing !== 'insert') warn.push(`beats ${i - 1}/${i}: identical framing+env+subject (jump cut)`);
// Bangla counts words by whitespace too; wpm is language dependent so it is only a warning
const words = b.reduce((n, x) => n + (x.text || '').split(/\s+/).filter(Boolean).length, 0);
if (words && (words / total) * 60 > G.wpmMax) warn.push(`${((words / total) * 60) | 0} wpm — channel max ${G.wpmMax}`);
// continuity of running timers
for (let i = 1; i < b.length; i++) {
  const p = b[i - 1], x = b[i];
  if (typeof p.orb === 'number' && typeof x.orb === 'number' && p.cast?.[0] === x.cast?.[0] && x.orb !== p.orb + (p.end - p.start) && Math.abs(x.orb - (p.orb + p.end - p.start)) > 1.5) warn.push(`beats ${i - 1}/${i}: same subject, timer jumps ${p.orb}→${x.orb} (use orb:"cont")`);
}
console.log(`[${chId}] ${b.length} beats, ${total.toFixed(1)} s, median ${med.toFixed(2)} s, close/ots/two ${((cnt('close') + cnt('ots') + cnt('two')) * 100) | 0} %, wide ${(cnt('wide') * 100) | 0} %, insert ${(cnt('insert') * 100) | 0} %`);
warn.forEach((w) => console.log('WARN ', w)); errs.forEach((e) => console.log('FAIL ', e));
process.exit(errs.length ? 1 : 0);
