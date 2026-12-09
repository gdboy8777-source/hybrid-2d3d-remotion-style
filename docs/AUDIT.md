> **v2 update:** the claims below about *this repo's* look were never checked against the source frame-by-frame; see `docs/POSTMORTEM.md` for the measured audit and fixes.

# Audit & post-mortem

Subjects
* **A** `gdboy8777-source/crush-timer-remotion` (1 commit, ~2.8 k lines, SVG components)
* **B** `gdboy8777-source/crush-timer-remotion-animation` (1 commit, SVG + `@remotion/*` extras)
* **Source** `What If You Could See How Long Someone Has Crush on You_.mp4` – 1920×1080, 30 fps, 13:43.9, VP9 + Opus, 246 MB

> Honesty note: I reviewed the source by extracting frames (41 frames, 1 every 20 s, on contact sheets) and reading both repos' code, docs and their own recreation sheets. I did not play it continuously and did not listen to the audio, so everything about *motion speed / cut rate* below is inferred and flagged as such.

---
## 1. What the source video actually is
Observed in the sampled frames:

| Observation | Evidence (sampled frame) | Consequence |
|---|---|---|
| **Real perspective depth with off-axis cameras**: low-angle down a hallway, high-angle over a crowded cafeteria, over-the-shoulder on a bus, side-on library | cafeteria 0:00-1:20, hallway ~2:20, bus ~4:00 | needs a true 3D camera, not a zoom on a flat plate |
| **Shallow depth of field with bokeh** – far hallway dissolves into soft light discs; foreground characters blur too (rack focus) | hallway CU, library, bus | DOF must depend on *distance*, incl. foreground blur |
| **Characters are lit forms**: soft shaded spheres with a thin warm rim-light near orbs, 2D dot-eyes/brows on top, ink outline | cafeteria, stage | shaded + rim + outline, *not* flat fills |
| **Muted palette**: grey-violet rooms, ONE accent = crush-gold (orbs, hoodie, bus). Low saturation, heavy vignette, grain | everywhere | grade in post, saturation ≈ 0.65-0.75 |
| **Volumetric light & bloom**: window shafts, glowing ceiling panels, pendant lamps, glowing orb | cafeteria, library, stage spot | HDR emissives + bloom + additive shafts |
| **2D layer on top**: stopwatch / `Y YEARS · M MONTHS · D DAYS` counters pinned under orbs, kinetic titles, source tags, hand-written notebook insert, progress dots | cafeteria, notebook (~3:00) | 2D typography pinned to 3D points |
| Environments are *dioramas* (clean boxes, simple props) rather than painterly illustration | all | procedural boxes + canvas textures are enough |

Conclusion: the look is **3D-lit scenes + 2D faces/typography + cinematic post** – a hybrid. Neither repo contains a single 3D primitive.

---
## 2. What A and B got right (keep)
* Character *design language*: huge pale round head, antenna curl, dot eyes with heavy lids, hoodie/jacket colour coding, tiny round ears.
* Gold-orb concept + counter formats, palette keys (`#ffc83a`, ink `#16122b`), caption pipeline from the `.srt`.
* Deterministic code (no `Math.random`), shot list keyed to the SRT, chunked CI render.
* B: narration muxing step. A: a per-shot smoke-still script (the right QA instinct).

## 3. What they got wrong (root causes)
| # | Mistake | Where | Why it hurts | Fix in this repo |
|---|---|---|---|---|
| 1 | **Pure SVG/CSS – no three.js** | A `envs/*.tsx`, B `envs1/2.tsx` | everything front-on, 1-point; no off-axis angles, no parallax | `@remotion/three` rooms + characters |
| 2 | **Fake perspective** – `makeBox()` projects lockers/floor with a hand-made formula | A `envs/common.tsx` | breaks when camera moves; each room hand-tuned | real PerspectiveCamera |
| 3 | **"Camera" = CSS `scale/translate/rotate` on a flat div** | A `Camera.tsx`, B `Scene.tsx` | push-in is a zoom (no parallax) → slideshow feel | `cameraAt()` → real dolly/orbit/crane |
| 4 | **Fake DOF = one CSS blur on the background plate** | B `Scene.tsx`, A `blur` prop | uniform blur, no foreground blur, no bokeh, full-frame filter cost | depth-buffer gather DOF in a shader (`Post.tsx`) |
| 5 | **Flat fills + saturated colours** | A `docs/sheets/recreation_*.jpg` | reads as children's vector cartoon; source is muted & shaded | toon-ramp materials, rim light, grade bible, ACES |
| 6 | **Characters can't turn** (SVG front view only) | `Character.tsx`, `Char.tsx` | source cuts to profile / over-shoulder constantly | 3D rig: any `ry`, `headYaw`, walk, sit |
| 7 | **No real lighting / shadows / rim** – painted gradients | both | no depth cue, orb doesn't light neighbours | point-light orb, shadow map, Fresnel rim |
| 8 | **Reference sampling too coarse** – A: "1 frame / 6 s" | A `docs/ANALYSIS.md` | cannot measure cut rate, camera speed, easing; "142 shots of ≈5-7 s" is an assumption | cut-detection first (skill §1) |
| 9 | **Two diverging forks, no shared engine** | A vs B | same work twice, different bugs, nothing reusable | one engine + storyboard DSL |
| 10 | **SVG scale** – 24 780 frames of big SVG trees + `feTurbulence` grain | A `FX.tsx` | slow, needed 8 CI chunks | grain/vignette/bloom in one shader pass |
| 11 | **Source audio committed** (`public/narration.webm`) | B | copyright risk, repo bloat | bring-your-own audio, none committed |
| 12 | **No visual regression loop** – `smoke.mjs` only checks it renders | A | nobody compared stills to the source | `scripts/stills.mjs` + side-by-side sheet |
| 13 | CI concatenates chunks with `-c copy` and renders `audio:false` → silent output | A `render.yml` | | mux audio explicitly |

## 4. Why the two agents "couldn't catch" the 2D+3D mix
They treated the task as *"copy what each frame looks like"* (image → SVG). The look is the product of a **pipeline** (3D scene → lens → grade → 2D graphics). Copying frames never reveals the pipeline; you must rebuild the pipeline, then dress it.

## 5. Residual gaps in THIS repo (honest list)
* Characters are simplified (FK arm poses only; hands are spheres; no cloth/hair physics).
* Rooms are procedural boxes; bus-window parallax is just a scrolling texture; the street is minimal.
* DOF is a 40-tap gather (some banding on heavy blur). `swangle` (CPU) renders ≈3-6 s/frame at 1080p; use a GPU machine (`--gl=angle`) for a full-length film.
* Not built yet: gold-orb audience, lighting booth, 3D notebook/phone, audio.
