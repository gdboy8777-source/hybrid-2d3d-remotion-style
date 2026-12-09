#!/usr/bin/env node
/**
 * Animator's QA pass on a STORYBOARD (v6). Complements storyboard-lint (format) and palette.mjs (pixels).
 * Every rule below is a mistake that was actually found in v1-v5 output or in the reference study (docs/POSTMORTEM_v6.md).
 *   usage: node scripts/animation-audit.mjs episodes/it-ref.json [--strict]
 * exit 1 on any FAIL (or any WARN with --strict).
 * Tags: [blocking] who is where / who is hidden · [eyeline] who looks at whom · [acting] expression + gesture range
 *       [pacing] shot rhythm / boredom · [richness] environment + props · [continuity] orbs / stamp / counters.
 */
import fs from 'node:fs';
const file = process.argv.find((a) => a.endsWith('.json'));
const strict = process.argv.includes('--strict');
if (!file) { console.error('usage: node scripts/animation-audit.mjs <storyboard.json> [--strict]'); process.exit(2); }
const sb = JSON.parse(fs.readFileSync(file, 'utf8'));
const B = sb.beats;
const ref = {median: 2.4, p90: 5.7, wpm: 189, closeShare: [0.5, 0.78], insertEvery: 30}; // [measured] docs/reference/cuts-v6.json
const out = [];
const add = (sev, tag, i, msg) => out.push({sev, tag, beat: i, msg});
const dur = (b) => b.end - b.start;
const words = (b) => (b.text || '').split(/\s+/).filter(Boolean).length;
const hasTimes = B.every((b) => typeof b.start === 'number');
const HANDS = new Set(['write', 'phone', 'chin', 'lip', 'hold']);
const FACE2_LIKE = new Set(['ots', 'face2']);

B.forEach((b, i) => {
  const n = b.cast?.length ?? 0;
  const d = hasTimes ? dur(b) : null;
  // ---- blocking
  if (FACE2_LIKE.has(b.framing) && n < 2) add('FAIL', 'blocking', i, `${b.framing} needs 2 cast: with one actor the foreground head is a random extra (the partner is not on screen)`);
  if (b.speaker !== undefined && !b.cast?.[b.speaker]) add('FAIL', 'blocking', i, `speaker ${b.speaker} not in cast`);
  if (/[«"“]/.test(b.text || '') && n > 1 && b.speaker === undefined) add('WARN', 'blocking', i, 'quoted dialogue but no `speaker`: nobody moves their mouth / the listener does not react');
  if (b.orb2 !== undefined && n < 2) add('WARN', 'blocking', i, 'orb2 without a second actor: the light floats over nobody');
  if (HANDS.has(b.gesture) && b.framing !== 'close' && b.framing !== 'two' && b.framing !== 'face2') add('WARN', 'blocking', i, `gesture "${b.gesture}" in "${b.framing}": hands are out of frame or too small to read`);
  // ---- eyeline
  if (n > 1 && b.gaze === 'away') add('WARN', 'eyeline', i, 'two people in the shot but gaze=away: reads as disengaged (use only for a beat of avoidance)');
  if (b.gaze === 'camera' && n > 1) add('WARN', 'eyeline', i, 'gaze=camera in a dialogue shot breaks the eyeline match');
  // ---- acting
  if (!b.emo && !b.face && words(b) > 4 && b.framing !== 'insert' && b.framing !== 'orbs') add('WARN', 'acting', i, 'no emo/face authored: face falls back to keyword inference or neutral deadpan');
  if (d && d > 5 && !b.gesture && !b.emo2 && b.framing !== 'insert') add('WARN', 'pacing', i, `${d.toFixed(1)} s with no gesture and no second performer: a held mannequin (ref p90 shot = ${ref.p90} s)`);
  if (words(b) > 16) add('WARN', 'pacing', i, `${words(b)} words in one beat: split on the clause (ref median phrase = 2.2 s / 7 words)`);
  if (d && words(b) >= 4 && d / words(b) > 0.75) add('WARN', 'pacing', i, 'very slow delivery (>0.75 s/word) — narration drags');
  // ---- continuity
  if (b.orb === 'cont') {
    const p = B[i - 1];
    if (!p || p.orb === undefined) add('FAIL', 'continuity', i, "orb 'cont' continues nothing (previous beat has no timer)");
    else if (p.cast?.[0] !== b.cast?.[0] && !(p.framing === 'orbs' || b.framing === 'orbs')) add('WARN', 'continuity', i, `timer continues from ${p.cast?.[0]} to ${b.cast?.[0]}: viewer reads it as the same person's`);
  }
});

// ---- pacing / variety over the whole film
B.forEach((b, i) => {
  const p = B[i - 1];
  if (!p) return;
  if (p.framing === b.framing && p.env === b.env && p.cast?.[0] === b.cast?.[0] && b.framing !== 'insert') add('WARN', 'pacing', i, 'same framing+env+subject as previous beat: jump cut (change size, angle or subject)');
});
for (let i = 0, run = 1; i < B.length; i++) {
  run = i && B[i].framing === B[i - 1].framing ? run + 1 : 1;
  if (run === 3) add('WARN', 'pacing', i, `3 × "${B[i].framing}" in a row: monotone rhythm`);
}
if (B.length > 6 && !B.slice(0, 4).some((b) => ['wide', 'orbs'].includes(b.framing))) add('WARN', 'pacing', 0, 'no establishing wide/orbs in the first 4 beats: the audience does not know where they are');
const total = hasTimes ? B[B.length - 1].end - B[0].start : null;
const med = hasTimes ? [...B.map(dur)].sort((a, b) => a - b)[Math.floor(B.length / 2)] : null;
if (med && med > ref.median * 1.45) add('WARN', 'pacing', undefined, `median beat ${med.toFixed(2)} s vs reference ${ref.median} s: cut more often / split long lines`);
const share = B.filter((b) => ['close', 'ots', 'two', 'face2'].includes(b.framing)).length / B.length;
if (share < ref.closeShare[0] || share > ref.closeShare[1]) add('WARN', 'pacing', undefined, `close/ots/two/face2 share ${(share * 100).toFixed(0)} % outside the reference band ${ref.closeShare.map((x) => x * 100).join('–')} %`);
const inserts = B.filter((b) => b.framing === 'insert').length;
if (total && total > 45 && inserts < Math.floor(total / (ref.insertEvery * 1.6))) add('WARN', 'richness', undefined, `${inserts} insert(s) in ${total.toFixed(0)} s: the reference cuts to a prop (notebook, phone, card) every ~${ref.insertEvery} s`);
const emos = new Set(B.flatMap((b) => [b.emo, b.emo2, b.face].filter(Boolean)));
if (B.length > 20 && emos.size < 7) add('WARN', 'acting', undefined, `only ${emos.size} distinct emotions in ${B.length} beats: faces go flat (target ≥ 8)`);
const gest = new Set(B.map((b) => b.gesture).filter(Boolean));
if (B.length > 20 && gest.size < 4) add('WARN', 'acting', undefined, `only ${gest.size} authored gestures: bodies stay mannequins`);
const envs = new Set(B.map((b) => b.env));
if (total && total > 90 && envs.size < 3) add('WARN', 'richness', undefined, `${envs.size} environment(s) in ${total.toFixed(0)} s: the reference changes place every ~40 s`);
let run = 0, last = '';
B.forEach((b, i) => { if (b.env === last) run += hasTimes ? dur(b) : 3; else { run = hasTimes ? dur(b) : 3; last = b.env; } if (run > 95 && run - (hasTimes ? dur(b) : 3) <= 95) add('WARN', 'richness', i, `${last} for ${run.toFixed(0)} s without a change of place (reference [measured v7]: cafeteria 0:00-1:28 = 88 s, then a new place every 20-40 s)`); });
// v7: the LISTENER must act too (audit of v6 stills: partner = statue). A two-person beat >3.5 s needs a partner gesture/emotion/reaction.
B.forEach((b, i) => { if ((b.cast?.length ?? 0) > 1 && b.framing !== 'insert' && dur(b) > 3.5 && !b.gesture2 && !b.react2 && !b.emo2) add('WARN', 'acting', i, 'partner has no gesture2/emo2/react2 for >3.5 s: the listener is a statue'); });
// v7: a timer must not jump to another person on a reverse shot
B.forEach((b, i) => { const p = B[i - 1]; if (p && b.orb === 'cont' && p.cast?.[0] !== b.cast?.[0] && p.framing !== 'orbs' && b.framing !== 'orbs') add('FAIL', 'continuity', i, 'reverse shot moved the subject but the timer stayed on cast[0] -> it now floats over the wrong head'); });

const fails = out.filter((o) => o.sev === 'FAIL'), warns = out.filter((o) => o.sev === 'WARN');
console.log(`[audit] ${file}: ${B.length} beats${total ? `, ${total.toFixed(0)} s, median ${med.toFixed(2)} s` : ''}`);
for (const o of out) console.log(`${o.sev.padEnd(4)}  ${o.tag.padEnd(10)} ${o.beat === undefined ? '  film' : 'beat ' + String(o.beat).padStart(2)}  ${o.msg}`);
console.log(`\n${fails.length} FAIL, ${warns.length} WARN`);
process.exit(fails.length || (strict && warns.length) ? 1 : 0);
