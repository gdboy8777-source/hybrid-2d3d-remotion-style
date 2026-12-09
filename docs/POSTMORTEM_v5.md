# Post-mortem v5 — audit of v1–v4 against the full source video; Italian 2.5D pivot

Source: `What If You Could See How Long Someone Has Crush on You_.mp4` — 1920×1080 @30, 13:43.9, VP9 + Opus, 258 MB, Drive id `10DCjekRjV-9Uwx1ZN0Lu3x_0WG1Ud5or` (it **is** a real MP4 this time; I checked the header before trusting it).
Tags: **[measured]** number from pixels · **[seen]** I looked at the image · **[unverified]** not checked.

## 0. Coverage — what I did and did NOT do
* **[seen]** every one of **82 frames** (1 per 10 s, picture area 1920×944, 0:00 → 13:40) via 7 contact sheets, + 2 hi-res source frames (t = 64 s, 430 s) + the hybrid repo's own contact sheet + the sibling `toon25d` contact sheet.
* **[measured]** palette (mean V/S, p5/p95, dark-pixel share) over those 82 source frames vs 9 of our stills.
* Rendered 9 stills of the new Italian episode with Chrome (no-root libs, swangle), three rounds (before/after pairs committed).
* **[unverified]** I did **not** listen to / transcribe the English narration, did **not** re-derive the 160-shot cut list (v2's `docs/reference/cuts.json` reused), did **not** measure camera motion/easing, did **not** render the full 111 s video (CPU swangle ≈ 10 s/frame ⇒ hours; use CI or a GPU — `npm run render:it`).
* The Italian narration is **my own original script** following the film's *structure* (hook → orbs/timers → mere-exposure study → notebook → stage → "would you tell them?"). It is not a translation of the English voice-over because I did not transcribe it.

## 1. Verdict — the root cause of 4 failed passes
The repo's engine (v1–v4) renders **characters as shaded 3D bodies** (clay balls, sausage limbs). The source's characters are **2D hand-inked sprites** (flat lavender disc, one thick ink ring, no ears, black bead eyes with a catch-light, lens mouth with teeth, mitten hands) **standing in a lit, perspective 3D set** with real depth-of-field. That is exactly *2.5D*: 2D ink in a 3D world.
Evidence: `docs/stills/v4-3d-contact-sheet-for-comparison.jpg` vs the source sheets — [seen] they read as two different art styles. v3 and v4 each polished the 3D head (tone curve, outline px, "flat hero" material) — correct *measurements*, wrong *primitive*. The sibling repo `toon25d-remotion-style` had already chosen the right primitive (2D ink canvas billboarded in 3D, `characterCanvas.ts`/`Actor.tsx`) but lacked the hybrid repo's measuring tools, the stage/spotlight look and Italian.
**Decision (v5):** the 2.5D ink layer becomes the default engine in this repo (`src/ink25d/`), the 3D-body engine stays as legacy for 3D-only shots (`Demo`, `S-*`). All work happens in this repo.

## 2. What was ported / built
| Area | Change |
|---|---|
| Engine | `src/ink25d/{style,perform,episode,channel}` from toon25d: ink rig billboards, Stage/Post (DOF, bloom, grade, letterbox), acting layer (blink/gaze/gesture from *feelings*), storyboard→Episode engine, recipes (close/ots/two/wide/orbs/insert), validation |
| Tools | `storyboard-lint.mjs`, `palette.mjs` (exit non-zero), `narration-law.py`, `storyboard-from-transcript.mjs`, `stills25.mjs`, `compare.sh`, `analyze-video.sh`; **new** `it-narration.py` (script → Italian TTS → contiguous storyboard) |
| **Italian** | channel `channels/it.json` (lang `it`); AgeStamp `3 ANNI · 2 MESI · 11 GIORNI` with singulars (`1 ANNO/MESE/GIORNO`); Italian keyword pack in `acting.ts` (emotion inference, written without `\b` around accented letters); Italian cast (`itSofia, itGiulia, itMarco, itLuca, itProf`; hero stays `curlKid`); Italian titles/captions/tags; narration voice `it-IT-DiegoNeural`; `lint` wpm limit 190 (Italian is syllable-dense) |
| Episode | `episodes/it-script.json` (34 clause-beats) → `episodes/it-demo.json` + `public/audio/it-narration.mp3` (111.7 s, median beat 3.22 s, cuts exactly on phrase boundaries by construction) |

## 3. Faults found in the previous output (each verified) and status
| # | Fault | Evidence | v5 |
|---|---|---|---|
| 1 | Characters are 3D clay bodies, not 2D ink | [seen] sheets | **fixed** (engine switch) |
| 2 | Heads had **ears**; source heads have none (hero and extras) | [seen] pair1 | **fixed** (`EARS=false`) |
| 3 | Eyes thin half-lids, no catch-light; source = fat black ovals + white dot | [seen] pair1 | **partly fixed** (eyes 12→18 high, catch-light 3.4→5.2). `smug/sly` beats still half-lid by design |
| 4 | Ink ring too thin (~⅔ of source) | [seen] pair1 vs pair2 | **fixed** (`INK_K` 1.35→1.75), not pixel-gated [unverified] |
| 5 | Stage set brown/beige; source stage is deep navy-violet with a white-grey spot disc | [measured] palette FAIL V 0.208 → PASS 0.271 | **fixed**. Note: the source has a second, sepia stage look (e.g. t≈430 s) — not built |
| 6 | Stage hero tiny in `close` (≈12 % of frame height vs ~35 % in source) | [seen] pair | **fixed** (camera z 5.0→3.7) |
| 7 | v4 palette: saturated pink/orange/blue rooms | [seen] v4 sheet | superseded — new engine passes the V/S gate on 9/9 stills |
| 8 | v4 demo burned a white caption bar; source has none | [seen] | captions are **off** in the `it` channel (flag `captions:true` exists for subtitles) |
| 9 | Storyboard = 11 hand-timed shots; source = ~160 shots, median 2.7 s, cuts on words | v2 cut list | `it-demo`: 34 beats, median 3.2 s, lint **PASS** (warnings only) |
| 10 | Crowd = grid of identical half-spheres (v4) | [seen] | engine crowd = individual ink actors with varied hair/clothes (≤ 12 per shot — the 300-head theatre at 7:30 is **not** built) |

## 4. Measured numbers (82 source frames vs 9 ours) [measured]
| metric | source | ours (final) |
|---|---|---|
| mean V (HSV max) | 0.356 | 0.40 |
| mean S | 0.305 (my metric) / 0.21 (`palette.mjs`) | 0.283 / 0.22 |
| p5 / p95 of V | 0.171 / 0.639 | 0.130 / 0.665 |
| dark-pixel share (V<0.12) | 4.4 % | 8.5 % — **still 2× too much ink/dark** (cafeteria is brighter and more lavender than the source's grey-blue) |
`palette.mjs --channel=it`: 9/9 PASS after the stage fix.

## 5. STILL WRONG (ordered — the first item is the next task, not a note)
1. **Hero close-up face**: source face is shifted to the right (3/4 view), mouth is a lens with white teeth, eyes are wide-open ovals; ours is centred, line mouth. Source ring ≈ 28 px @1920, ours ≈ 20 [estimated from pair2, not gated].
2. **Cafeteria set**: ours = lavender, overexposed white window bands, purple stools; source = grey-blue, dark tables, soft pendant lamps. Dark-pixel share 8.5 vs 4.4 %.
3. **Missing shot types** (all [seen] in the source): crosshair spot-disc (10:50), phone with pause icon (11:00), phone+notebook (10:40), portrait cards with tally marks (3:50), galaxy "ANDROMEDA" (12:50), "2 YEARS" 3D title on window reflection (12:40), snow/frosted window (1:50), thought bubbles (1:20), theatre with hundreds of orbs (7:30), library, bus exterior at dusk.
4. Mitten hands / props (guitar case, pen, phone) — only basic arms.
5. Whole video not rendered; no motion measurement; Italian voice is TTS (flat prosody).

## 6. Process faults of earlier agents (rule added)
* Polished the wrong primitive for three passes because the sheets were never put **side by side with the sibling repo's output** → **Rule: before polishing, compare the *medium* (2D sprite vs 3D body vs flat card), then the numbers.**
* Parallel tool calls that read a file another call is still writing → I hit it twice; **write → then view** in separate steps.
* "Language support" must be tested with real text in the target language: Italian needed unit plurals (ANNO/ANNI), accent-safe regexes, wpm limit, and its own channel.

## 7. Security — correction included
You pasted a GitHub PAT in chat. **What really happened (corrected):** I first cloned with `https://x-access-token:<TOKEN>@github.com/...`, which wrote the token into the *sandbox's local* `.git/config`. I noticed after the first push, reset the remote URL to the token-free one, and pushed with a transient `git -c http.extraheader=…`. The token is **not** in any committed file (scanned: `grep -r github_pat_` = 0 hits) and **not** in the pushed history, but it *was* on that sandbox disk and in this chat. Treat it as compromised: **revoke it now** (GitHub → Settings → Developer settings → Tokens) and create a fine-grained token limited to this repo, Contents: read/write, 7 days. Rule for next time: clone token-free and use the extraheader from the first command.
