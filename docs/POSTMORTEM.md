# Post-mortem v2 — what the first version of *this* repo got wrong

Scope: commit `2d71335` ("2D+3D hybrid Remotion style engine") was audited against the **full** source video
(`What If You Could See How Long Someone Has Crush on You_.mp4`, 1920×1080, 30 fps, 13:43.9) — played back as 160 detected shots,
contact sheets at 1 frame / 8 s (103 frames), hi-res frames of the key shot types, side-by-side with this repo's own stills,
plus the audio (loudness + a speech transcript). Everything below is *measured or seen*, and marked **[measured]** / **[seen]**.
Items I could not verify are marked **[unverified]**.

> The previous audit (`AUDIT.md`) says: *"I reviewed the source by extracting 41 frames, 1 every 20 s … I did not listen to the audio …
> everything about motion speed / cut rate is inferred."* That sentence is the root cause of most of what follows:
> a style engine was built and declared "a foundation that matches the style" without ever comparing a render with the same moment of the source.

---
## 1. What the source video really is (facts the first audit did not have)

| # | Fact | How known | Consequence |
|---|---|---|---|
| 1 | **Letter-boxed**: picture area is 1920×**944** at y = 68 (2.034 : 1); 68 px black bars top and bottom | [measured] ffmpeg `cropdetect` | every composition/camera framing in v1 used 16:9 → all framings wrong, text safe-area wrong |
| 2 | **160 shots**: mean 5.15 s, **median 2.73 s**, min 0.77 s, 39 shots < 2 s, 22 shots > 10 s, longest **33.4 s** | [measured] scene-cut detector, `docs/reference/cuts.json` | rhythm is *bimodal*: fast 1–3 s montage/insert cuts **and** long continuous 3D camera moves. v1 had 12 shots of 3.5–4.5 s |
| 3 | Narration is **continuous, second-person, 189 wpm, no pause > 1.5 s**, loudness **−14.1 LUFS**, LRA 2.4 LU (heavily compressed) | [measured] ebur128 + faster-whisper | the storyboard must be driven by the speech clock; v1 had no audio and a made-up script |
| 4 | Not everything is 3D. There is a third mode: **flat 2D cards** (4 portrait panels with a white spotlight disc, crosshair ticks, dashed "floor" marks, soft vignette), notebook / phone / book-spine / stats inserts | [seen] ~4:10, 4:24, 4:48, 10:16, 10:24 and the "casting" panels | hybrid = 3D scenes **+** 2D cards **+** 2D type. v1 only had one notebook card |
| 5 | **Crowds**: a 300+ head auditorium, library rows, hallway/cafeteria extras, bus riders. Heads are rows of identical instances with varied hair colour | [seen] ~6:48, 7:04, 2:00 | needs instancing; v1 had no audience at all (listed as a "known gap") |
| 6 | Hero character is a **flat pale-lavender sphere head with a thick black outline**, one antenna curl, tall black oval eyes with ONE white catch-light, thin arched brows, small open mouth with **white teeth**, **no blush**; body is tiny with **stick-thin limbs** | [seen] close-ups at 1:04, 8:56, 10:56 | see §2 faults 4–8 |
| 7 | Orb = **tiny gold dot with a soft halo (≈ 10 px @ 540 p)**; counters: `3 YEARS · 2 MONTHS · 11 DAYS` with **big numerals, small unit words**, `15:27:16` sub-line, **cream (#ece6d4) fill with a thick ink outline**, Montserrat Black | [seen] 0:24, 1:12, 1:44 | v1 had a ~1 m glow sprite and thin-shadow white text |
| 8 | Grade: muted blue-violet, deep vignette, grain, **almost no bloom** except around lamps/orbs; DOF is strong on far extras and on foreground heads | [seen] | v1 bloom 0.4–0.9 turned everything into soft focus |
| 9 | There are **no burned-in captions** in the bottom bar; only a small white source tag (e.g. "Princeton University, 2006") bottom-left | [seen] 3:12, 4:56 | v1 added a translucent caption box that does not exist |
| 10 | Scenes in the video: cafeteria (long), hallway, bus (day/dusk/night/rain), library & librarian, lecture hall, auditorium + stage + spotlight, notebook / stats inserts, school exterior at dusk | [seen] | v1 covered ~6 of 11 locations, procedural boxes only |

---
## 2. Faults in v1, in order of visual damage (each verified by rendering the same shot before/after)

| # | Fault | Evidence (v1 still `S-02-closeup-orb`) | Root cause in code | Fixed in this commit |
|---|---|---|---|---|
| 1 | **"Peach glow" heads** — skin blown out, whole head tinted gold, bloom halo around the head | head luminance > 1 in HDR target | orb `pointLight` 0.9 @ 4 m + Fresnel `pow(…,2.2)×0.85` added **after** the toon ramp, no clamp, bloom 0.4 | character shader clamps lit colour ≤ 0.94, rim is `smoothstep(0.55,1,fresnel⁴)` (thin edge only), orb light 0.55 @ 3.2 m, bloom ×0.4 |
| 2 | **Face = separate unlit `MeshBasicMaterial` patch** on a lit head → visible lighter rectangle / seam | pale rectangle with hard lower edge | face used `toneMapped:false` basic material | face is now a `MeshToonMaterial` with the same ramp + same clamp |
| 3 | **Eyes tiny, lines 3 px, pink blush on every cheek, dark mouth with pink tongue** | face reads "baby doll", not the source's graphic face | `drawFace()` constants (eye r 11×12, line 5.5, blush 0.32+) | tall oval eyes 12.5×19 + catch-light, brows 6.5 arched, mouth with white teeth, blush ×0.25 (only `shy`/`smile`), canvas 2× (1024×640) |
| 4 | **Hairline outline** (≈ 1–2 px even on a close-up; source ≈ 5–10 px) | outline invisible on extras | inverted hull offset in *world* units × `clamp(dist×0.28)` | outline width is computed in **screen pixels** (clamp 1.8–13 px, 1.4–7 px for thin parts) |
| 5 | **Muddy toon bands**: darkest band was 27 % → heads banded like a ping-pong ball | grey crescent on every head | ramp `[70,150,215,255]` | ramp `[128,188,232,255]` (shade ≥ 50 %) |
| 6 | **Wrong body language**: chunky torso, thick sausage arms, "pawn" extras | extras look like chess pieces | capsule radii 0.17 / 0.043 / 0.058 | torso 0.14, arms 0.03/0.027, legs 0.042/0.038 (still too chunky for extras, see §3) |
| 7 | **Orb 10× too big** (0.95 m additive sprite + 0.4 m inner) | glowing disc covers the face | `Orb3D` sprite scales | 0.5 m / 0.2 m, core 0.032 m |
| 8 | **No letterbox, 16:9 camera** | | `W/H` everywhere | `LB=68`, `VH=944`, camera aspect `W/VH`, overlays pinned inside the picture box |
| 9 | **2D counter styling** wrong | white text, hairline shadow | `Overlays.tsx` | cream fill + 20 % ink stroke painted behind fill, numerals ×1.3 |
| 10 | Captions box invented | | `Caption` | kept as opt-in only (`caption` field); not used in the new storyboards |

---
## 3. Process faults (why 1–10 survived)

1. **Reference coverage = 41 frames of 24 718** (0.17 %), no cut detection, no audio, so no rhythm/clock → the repo's own README says "analysed from sampled frames only" but also "style engine".
2. **No A/B loop.** `scripts/stills.mjs` only rendered *our* stills. Nobody ever put source frame and render in one image. → added `scripts/compare.mjs` (side-by-side) and made it step 2 of the QA loop.
3. **Demo ≠ reproduction.** The storyboard was an invented 12-shot demo with a made-up script ("You were never alone in this room"), so fidelity could not be judged shot by shot. → `docs/reference/cuts.json` (160 shots + timings) + `speech-timing.json` are now the master clock for any real storyboard.
4. **Claims without evidence.** README: "DOF, bloom, grade … style foundation" was true as *features*, false as *look*. Rule now: a style claim needs a source/ours pair in `docs/compare/`.
5. **Environment hurdles not recorded**: missing `libnss3/libnspr4` blocks Chrome — now documented with a **no-root** workaround (SKILL §3).
6. **Secrets**: a GitHub PAT was pasted in chat to let an agent push. Never commit it; `.git/config` remotes with tokens must be reset after pushing; **revoke the token when done** (Settings → Developer settings → Tokens).

---
## 4. Still NOT matching (honest list, ordered by impact)

1. **No full storyboard yet** — 160 shots of the source are listed (`cuts.json`) but only the 12-shot demo exists. Needs a `story/crush.ts` written shot-by-shot against cuts + transcript.
2. **Audience / crowd**: `Audience.tsx` adds GPU-instanced rows (200 heads, 5 draw calls) but it is a first pass — seats/floor rake/camera don't yet reproduce the source's 6:48 frame; library/hallway extras not converted.
3. **Extras** still look like chess pawns (body = capsule stack). Source extras have a head + small hoodie torso + two thin legs and are mostly **cropped at the chest**.
4. **Flat-2D card mode** (spotlight panels with crosshair ticks, stat cards, phone, book spines) — not implemented (only the notebook).
5. **Hands & props** (guitar, violin case, pen, tray, phone) — spheres only.
6. **Environments** are procedural boxes — good enough for a diorama, but window/ceiling-lamp/locker detail and the off-white floor reflections of the source are missing.
7. Hair is cap + blobs; the source uses solid shapes with a clear specular streak.
8. Render speed: CPU `swangle` ≈ 30 s per 1080 p still; a full 13:44 film needs a GPU runner.
9. **[unverified]** exact camera easing/focal lengths: estimated visually, not measured. Use the 8-frame burst method (SKILL §1) per move type.
