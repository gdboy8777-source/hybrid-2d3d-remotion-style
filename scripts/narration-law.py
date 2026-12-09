#!/usr/bin/env python3
"""Does the picture cut ON the words?  Measures cut <-> phrase-boundary alignment.
   python3 scripts/narration-law.py analysis/transcript.tsv analysis/cuts.csv [min_score=0.3]
Reference film result (823.9 s, 365 phrases, 219 cuts @0.3):
   cuts within ±0.2 s of a phrase boundary: 70 %   (random baseline 14 %)
   cuts within ±0.4 s                      : 89 %   (random baseline 34 %)
   median phrase 2.2 s / 7 words, narration 189 wpm (175-204 in every minute)  ==  median shot 2.3-2.8 s
Use it on YOUR cut list too: aligned >= 0.85 @0.4 s is the pass mark (storyboards built from the transcript score 100 %)."""
import sys, random, statistics as S
if len(sys.argv) < 3: sys.exit('usage: narration-law.py transcript.tsv cuts.csv [min_score=0.3]')
tr = [l.rstrip('\n').split('\t') for l in open(sys.argv[1], encoding='utf-8') if l.strip()]
if not tr: sys.exit('empty transcript')
th = float(sys.argv[3]) if len(sys.argv) > 3 else 0.3
st = [float(r[0]) for r in tr]; en = [float(r[1]) for r in tr]
rows = [l.split(',') for l in open(sys.argv[2]).read().split('\n')[1:] if l.strip()]
cuts = [float(a) for a, b in rows if float(b) >= th]
if not cuts: sys.exit(f'no cuts with score >= {th} in {sys.argv[2]} — lower min_score')
B = sorted(set(st + en)); dur = max(en)
near = lambda cs, tol: sum(1 for c in cs if min(abs(c - b) for b in B) <= tol) / max(1, len(cs))
random.seed(1); rnd = [random.uniform(0, dur) for _ in cuts]
print(f'phrases {len(tr)}  cuts@{th} {len(cuts)}  duration {dur:.0f}s')
for tol in (0.2, 0.4): print(f'±{tol}s  cuts aligned {near(cuts, tol):.0%}   random baseline {near(rnd, tol):.0%}')
d = [e - s for s, e in zip(st, en)]; w = [len(r[2].split()) for r in tr]
print(f'phrase median {S.median(d):.2f}s  {S.median(w):.0f} words;  narration {sum(w) / dur * 60:.0f} wpm')
