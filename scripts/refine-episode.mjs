// v7: it-ref.json  ->  it-ref7.json   (pacing + coverage upgrade WITHOUT touching the narration audio)
//   1. median shot was 3.1 s vs the reference's 2.4 s (v6 POSTMORTEM "STILL WRONG" #1). Italian TTS is slower than the film's 189 wpm, so
//      long beats are cut at a WORD boundary (comma if there is one) into shot / reverse-shot. Cuts stay on narration time; no audio is re-timed.
//   2. coverage: street + school bus exterior, phone insert (RETRACTED), bookshelf insert (ESTRANEI/AMICI), partner gestures.
// usage: node scripts/refine-episode.mjs [in=episodes/it-ref.json] [out=episodes/it-ref7.json]
import fs from 'node:fs';
const [inp = 'episodes/it-ref.json', out = 'episodes/it-ref7.json'] = process.argv.slice(2);
const sb = JSON.parse(fs.readFileSync(inp, 'utf8'));
const MAXBEAT = 3.6, MINPART = 1.2;
const r2 = (x) => Math.round(x * 1000) / 1000;

/** manual overrides on the ORIGINAL beat index */
const OVR = {
  5: {gesture2: 'hold'},                                    // Marco holds his tray while Tess' friend talks about him
  48: {gesture: undefined},                                  // 'hold' in a wide: hands unreadable (audit)
  10: {gesture2: 'hold'},                                   // Tess steals his fries: she DOES something (v6: listener was a statue)
  13: {gesture2: 'hold'},
  17: {gesture2: 'chin'},
  26: {gesture2: 'shrug'},
  31: {gesture2: 'shrug'},
};
/** beats that get a prop insert on their SECOND half (the first half stays on the actors) */
const TAIL_INSERT = {
  35: {kind: 'phone', headline: 'IL DOPPIO DEL PREVISTO', sub: 'Studio sul corteggiamento', stamp: 'RITRATTATO, 2020', tag: 'Fonte: rivista di psicologia'},
  37: {kind: 'books', word: 'ESTRANEI', special: 'AMICI', cite: 'Stinson, Cameron & Hoplock, 2021'},
};
/** beats that get a street-at-dusk establishing shot first (place change; source 9:48) */
const HEAD_STREET = new Set([38]);

const beats = [];
let soloN = 0;
const swapCast = (c) => (c.length > 1 ? [c[1], c[0]] : c);
sb.beats.forEach((b, i) => {
  b = {...b, ...(OVR[i] ?? {})};
  const dur = b.end - b.start;
  if (b.framing === 'insert' || b.framing === 'orbs' || dur < MAXBEAT || (dur < 2 * MINPART + 0.2)) {
    if (TAIL_INSERT[i] && dur < MAXBEAT) { beats.push({start: b.start, end: b.end, env: b.env, framing: 'insert', cast: [], text: b.text, insert: TAIL_INSERT[i], _orig: i}); return; }
    if (HEAD_STREET.has(i)) {
      const cut = r2(b.start + Math.min(2.2, dur * 0.42));
      beats.push({start: b.start, end: cut, env: 'street', framing: 'wide', cast: b.cast.slice(0, 2), emo: 'thoughtful', text: b.text?.split(' ').slice(0, 5).join(' '), _orig: i});
      beats.push({...b, start: cut, tag: undefined, _orig: i});
    } else beats.push({...b, _orig: i});
    return;
  }
  // choose the cut: word boundary closest to the time middle, preferring a comma within +-1 word
  const words = (b.text ?? '').split(/\s+/).filter(Boolean);
  let k = Math.max(1, Math.min(words.length - 1, Math.round(words.length / 2)));
  for (const d of [0, 1, -1, 2, -2]) { const j = k + d; if (j >= 1 && j < words.length && /[,;:.]$/.test(words[j - 1])) { k = j; break; } }
  const frac = words.length ? k / words.length : 0.5;
  let cut = r2(b.start + dur * Math.min(0.62, Math.max(0.38, frac)));
  cut = Math.min(b.end - MINPART, Math.max(b.start + MINPART, cut));
  const tA = words.slice(0, k).join(' '), tB = words.slice(k).join(' ');
  let A = {...b, end: cut, text: tA, _orig: i};
  let B = {...b, start: cut, text: tB, tag: undefined, stamp: undefined, title: undefined, gesture: undefined, _orig: i};
  if (b.orb !== undefined) B.orb = 'cont';
  if (b.orb2 !== undefined) B.orb2 = 'cont';
  // reverse shot
  const two = b.cast.length > 1;
  const hasOrb = b.orb !== undefined || b.orb2 !== undefined;       // a timer must stay on the SAME person -> never swap the subject of a beat that has one
  if (two && !hasOrb) B.cast = swapCast(b.cast);
  soloN += b.cast.length < 2 ? 1 : 0;
  if (b.cast.length < 2 && b.env === 'bus') { B.framing = 'two'; B.cast = [b.cast[0], b.cast[0] === 'itGiulia' ? 'curlKid' : 'itGiulia']; B.emo2 = 'sleepy'; }
  if (b.cast.length < 2 && b.env !== 'bus' && b.env !== 'street') {
    // solo beat: a second close of the SAME face is a jump cut (audit). Cut to the room (every 3rd) or to his/her POV listener over the shoulder.
    const friend = b.cast[0] === 'itGiulia' ? 'curlKid' : 'itGiulia';
    if (b.env === 'stage') { B.framing = b.framing === 'close' ? 'wide' : 'close'; }
    else if (b.framing === 'close' && b.env === 'cafeteria') {
      if (soloN % 3 === 0 && !hasOrb) { B.framing = 'wide'; B.cast = b.cast; }
      else { B.framing = 'ots'; B.cast = [b.cast[0], friend]; B.emo2 = 'thinking'; }
    } else if (b.framing === 'close') { B.framing = 'close'; B.gaze = 'away'; }
  }
  if (b.framing === 'close' && two) B.framing = 'ots';
  else if (b.framing === 'two') B.framing = 'close';
  else if (b.framing === 'wide') B.framing = 'close';
  else if (b.framing === 'ots') B.framing = 'close';
  else if (b.framing === 'face2') B.framing = 'ots';
  B.side = (b.side ?? (A.side ?? 1)) * -1;
  if (B.framing === 'ots' && B.cast.length < 2) B.framing = 'close';
  B.gesture2 = undefined;
  if (TAIL_INSERT[i]) {
    const ins = TAIL_INSERT[i];
    B = {start: cut, end: b.end, env: b.env, framing: 'insert', cast: [], text: tB, insert: ins, _orig: i};
  }
  if (HEAD_STREET.has(i)) { A = {...A, env: 'street', framing: 'wide', cast: b.cast.slice(0, 2)}; }
  beats.push(A, B);
});
// kill 3-in-a-row identical framing for the same subject (audit: monotone rhythm)
for (let i = 2; i < beats.length; i++) {
  const [a, b, c] = [beats[i - 2], beats[i - 1], beats[i]];
  if (a.framing === b.framing && b.framing === c.framing && c.framing === 'close' && c.cast?.length > 1) c.framing = 'ots';
  else if (a.framing === b.framing && b.framing === c.framing && c.framing === 'close' && c.env === 'cafeteria') c.framing = 'two';
  if (c.framing === 'two' && c.cast.length < 2) c.framing = 'close';
}
beats.forEach((b) => delete b._orig);
const outSb = {...sb, title: sb.title + ' (v7)', beats};
fs.writeFileSync(out, JSON.stringify(outSb, null, 1));
const d = beats.map((b) => b.end - b.start).sort((x, y) => x - y);
console.log(`[refine] ${sb.beats.length} -> ${beats.length} beats, median ${d[d.length >> 1].toFixed(2)} s (was ${(() => { const q = sb.beats.map((b) => b.end - b.start).sort((x, y) => x - y); return q[q.length >> 1].toFixed(2); })()} s, reference 2.4 s) -> ${out}`);
