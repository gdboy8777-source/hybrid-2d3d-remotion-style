# Post-mortem v4 — audit of v3 against the full source video (new agent, new sandbox)

Source: `What If You Could See How Long Someone Has Crush on You_.mp4` (1920×1080 @30, 823.9 s, VP9, 258 MB, from Drive file id `10DCjekRjV-9Uwx1ZN0Lu3x_0WG1Ud5or`).
Tags: **[measured]** = number from pixels · **[seen]** = looked at the image · **[unverified]** = not checked.

## 0. What I actually did / did NOT do (coverage)
* Downloaded the whole video (`python3 -m gdown <id>`; gdown ≥ 6 has no `--fuzzy`). **[seen]** 80 contact-sheet frames (1 per 10 s, 0:00 → 13:10, picture area only; `docs/reference/source-sheets/`) + 1 hi-res frame (t = 64 s).
* **[unverified]** last 33 s (sheet 5 exists, not viewed), **audio never listened to** (transcript/timing JSON from v2 reused), motion/easing not re-measured, 160-shot cut list not re-derived.
* Cloned both repos, `npm ci`, `tsc` passes, rendered stills with Chrome (no-root libs) — rendering works (~25 s/still at scale 0.5).
* Compared with the sibling repo `toon25d-remotion-style` only at the doc/tool level (it adds narration-law, storyboard→Episode engine, lint) — see §5 for what to port.

## 1. Verdict on v3
v3's *diagnosis* was honest and mostly right (tone curve, ink black, line weight). Its **#1 remaining fault — "flat lavender hero head, not a shaded 3D sphere" — was written down but never built**, so after three passes the hero still read as a different art style. Pair `docs/compare/S-02-v4-source_v3_v4.jpg` (source | v3 | v4, same moment, same shot).

## 2. Faults found in v3 (each verified)
| # | Fault | Evidence | Status in v4 |
|---|---|---|---|
| 1 | Head = shaded cream/pink sphere + ears + separate hair cap with its own hull (hood seam) | [seen] pair; source = flat lavender disc, one ring, no ears | **fixed** (`style:'flat'` default: `flatHead()` material, no ears, hair cap hugs head & has no own hull) |
| 2 | Head hue drifts peach beside the orb (lit colour follows lights) | [seen] v3 render | **fixed by construction**: luminance kept, hue forced to head colour (`materials.ts flatHead`). Not yet gated numerically [unverified] |
| 3 | Face features ~2× too small and too thin vs source (source eye ≈ 0.12×0.18 head-Ø) | [seen] pair; geometry estimate from face-patch size [estimated, not pixel-measured] | **fixed** (flat face is drawn 1.9× larger, lines ×1.3, lens mouth with teeth, eye gap ×0.68). Still not identical: source face sits 3/4 to the right, ours is centred; eyes need a catch-light check at close range [unverified] |
| 4 | **line_px gate FAILED for v3 when measured correctly**: 18 px vs source 28 | [measured] `scripts/pair.py`, S-02 @ source 64 s | **v4: 27 px PASS** |
| 5 | `measure.py` unusable out-of-the-box: needs Pillow (not documented in the sandbox), expects *letter-boxed* frames — the SKILL's own recipe (`scale=960:540` of the cropped frame) double-crops. I made this exact mistake first and my first v4 numbers were wrong until I rebuilt the pipeline | [seen] traceback; [measured] before/after | **fixed**: `scripts/pair.py` (source frame at full 1080 + ours → side-by-side + gates in one command), `scripts/setup-sandbox.sh` |
| 6 | `stills.mjs` renders every shot at 55 % of its length, but the source moment is arbitrary → numeric gates compare different moments | [seen] code | workflow rule: `remotion still … --frame=N` + `pair.py <t>` for the *matching* moment; per-shot `srcT` field is still TODO |
| 7 | Palette: our rooms are **saturated** (pink dusk bus-stop, orange bus, deep-blue snow, brown library). Source interiors are grey-blue-violet, desaturation everywhere, warm colour only from the gold orb and one yellow school bus | [seen] contact sheets vs `docs/stills/_contact-sheet.jpg` | NOT fixed — next |
| 8 | Demo has a burned-in white caption bar ("You were never alone in this room.") — the source has none, only tiny bottom-left citations ("Moreland & Beach, 1992") and in-world 3D titles | [seen] | NOT fixed |
| 9 | Camera scale: source is mostly medium/close (heads fill 40–80 % of frame height, bokeh crowd behind). Ours: tiny figures in wide corridors | [seen] | NOT fixed |
| 10 | Crowd: ours = a tiled grid of identical half-spheres. Source = rows of seated characters with varied hair, glasses, heads at different heights, a gold orb over each | [seen] 7:30 / 7:00 | NOT fixed |
| 11 | Hands are white balls, limbs sausages; source has mitten hands holding pen/guitar case/phone, jacket folds, hoodie strings, backpack | [seen] | NOT fixed |
| 12 | **ink% gate still FAILS** (21 % vs 10.7 %) | [measured] | NOT fixed — our room is darker/more contrasty than the source's blurred cafeteria |

## 3. What the source contains that the demo storyboard doesn't test (all [seen])
2D/graphic inserts as *first-class shot types*: portrait-card board with tally marks (3:50), notebook with handwriting (3:30, 4:40, 10:30), notebook + phone video (10:40), phone with pause icon (11:00), crosshair spot-disc with hero inside (10:50), thought bubbles (1:20), galaxy still "ANDROMEDA" (12:50), "2 YEARS" 3D title over window reflection (12:40), school bus interior with window reflections (12:30–13:10), theatre with hundreds of orbs (7:30), stage spotlight "moon" (6:40, 7:10, 11:50), frosted window with snowflakes (1:50). Counter text format `3 YEARS · 2 MONTHS · 11 DAYS` + `15:27:15`. A 13-min film is ≈ 160 shots with a bimodal length (median 2.7 s).

## 4. Process faults of the previous *agents* (and the rule added)
1. Wrote the biggest known gap into the doc instead of building it. → **Rule: the top item of "still wrong" is the first task of the next pass.**
2. Numeric gate existed but its recipe was wrong/undocumented. → `pair.py`; every gate recipe must be executed once end-to-end by its author.
3. Three passes judged `docs/stills` made at an arbitrary frame. → render the *matching* frame.
4. Docs claimed "token never written to disk" but the token was pasted in chat three times. → see §6.

## 5. Port from `toon25d-remotion-style` next (not done here)
`narration-law.py` (cut on word boundaries), `storyboard-from-transcript.mjs` + `storyboard-lint.mjs` (data-driven episode), `Episode`/`recipes` (each recipe = scene preset), `palette.mjs` gate. Goal: 160-shot storyboard generated from the transcript, not hand-typed.

## 6. Security
A GitHub PAT was pasted in chat. It was used once through `http.extraheader` (not stored in `.git/config`, remote URL token-free). **Revoke it now** (GitHub → Settings → Developer settings → Tokens) and issue a fine-grained token for this one repo, Contents: read/write, 7 days.
