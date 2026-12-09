---
name: hybrid-2d3d-remotion
description: (v5 — DEFAULT ENGINE IS 2.5D `src/ink25d`: 2D inked sprites in a lit 3D set; Italian channel) Reverse-engineer an animated explainer that mixes 3D-lit toon scenes, flat 2D cards and 2D typography, then rebuild it (or make new videos in that style) with Remotion + three.js. Use when a reference video has real perspective, depth-of-field, thick-outline toon characters, letterboxing and crisp 2D text on top. v4 - flat-hero character style, one-command same-moment pair + gates (scripts/pair.py), no-root sandbox bootstrap.
---

# Playbook: reverse-engineering a 2D+3D hybrid video in Remotion

> Read `docs/POSTMORTEM.md` first. The #1 failure of every earlier attempt was **judging the style from memory instead of against the source**.
> Hard rules: (1) measure before you build, (2) every shot gets a source|ours side-by-side, (3) say what you did NOT verify.

## 0. Decide the medium per shot, not per video
Three modes appear in the reference (see POSTMORTEM §1):
| Mode | Tells | Build with |
|---|---|---|
| **3D scene** | camera moves change perspective, off-axis angles, blur grows with distance incl. foreground, floor shadows, light shafts | `Scene3D` + `Post` |
| **Flat 2D card** | no parallax, vignette + spotlight disc, crosshair ticks, notebook / phone / stats / book-spine | DOM/SVG layer (`ui/Overlays.tsx`) over a blurred plate |
| **2D type/graphics over either** | counters pinned to orbs, source tags, titles | `OrbLabels`/`Title`/`SourceTag` via pure `cameraAt()` |
Pipeline: three.js → HDR target → DOF (+tiny bloom) → grade → 2D overlay. Letter-box last (picture 1920×944, bars 68 px).

## 1. Analyse the reference — in THIS order (`node scripts/analyze.mjs video.mp4`)
1. **Probe + letterbox** (`cropdetect`). Never assume 16:9 picture area. *(source: 1920×944 @ y=68)*
2. **Cut detection** → `docs/reference/cuts.json` (count, mean, **median**, min/max, long takes). *(source: 160 shots, median 2.7 s, longest 33 s — bimodal)*
3. **Audio**: loudness (`ebur128`), speech windows (`silencedetect`), words (`python3 scripts/transcribe.py video.mp4` → faster-whisper). The narration is the **master clock**; write the storyboard against speech time, not guessed seconds.
4. **Contact sheets** 1 frame / 8 s, time-stamped — look at *every* sheet. Then 1 frame / 2 s around each new location.
5. **Hi-res frames** of one example per shot type (wide, medium, close-up, over-shoulder, insert, flat card, crowd) at ≥ 960 px; measure: head-to-frame ratio, outline px, eye size, text px, palette (sample pixels).
6. **Motion**: 8-frame bursts (every 4 frames) around 3–4 representative moves → camera path and easing.
7. Per shot write: location, mode, camera (angle/height/dist/fov), who, expression, orb value, overlays, grade, speech line. State coverage honestly.
Download: `curl -L "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t" -o v.mp4` (the plain `uc?export=download` URL returns a "virus scan" HTML page for big files). ffmpeg: `npm i -D ffmpeg-static`.

## 2. Look rules (measured on the source)
* **Characters**: flat pale-lavender head `#dcd8ea`, shade band ≥ 50 % luminance, **thick ink outline `#16122b` in screen px** (≈ 1.5 px far extras · 3 px medium · 5–10 px hero close-up @1080), tall oval eyes + **one** white catch-light, thin arched brows, mouth with **white teeth**, antenna curl on the hero, **no blush**, tiny body, **stick-thin limbs**, extras often cropped at the chest.
* **Light**: lit colour is clamped < 1 on characters (orbs can't burn them); gold shows as a **thin rim** only; bloom is nearly 0 except lamps/orbs.
* **Orb**: ≈ 0.1 m halo + 3 cm core, gold `#ffc83a`; counters cream `#ece6d4` + thick ink stroke, Montserrat Black, numerals ×1.3 of unit words.
* **Grade**: muted blue-violet, sat ≈ 0.72, vignette ≈ 0.5, grain ≈ 0.03.
* **No burned-in captions**; only a small bottom-left source tag.

## 3. Architecture & Remotion/WebGL pitfalls
`storyboard (data) → ShotView → [ThreeCanvas(Scene3D + Post)] + [2D overlays pinned via the pure cameraAt()]`, all inside the 1920×944 picture box.
* Camera = **pure function of frame**; overlays project 3D points with zero drift. Only `useCurrentFrame()`; **never `Math.random`**.
| Symptom | Cause / fix |
|---|---|
| `Error creating WebGL context` | no GPU → `--gl=swangle`; GPU machine → `--gl=angle` |
| `libnspr4.so / libnss3.so: cannot open shared object file` | with root: `apt-get install -y libnss3 libnspr4 libgbm1 …`. **Without root**: `curl -O http://deb.debian.org/debian/pool/main/n/nss/libnss3_3.87.1-1+deb12u2_amd64.deb` + `…/nspr/libnspr4_4.35-1_amd64.deb`, `dpkg -x each ex/`, then `export LD_LIBRARY_PATH=$PWD/ex/usr/lib/x86_64-linux-gnu` (verified in this repo's sandbox) |
| face is a pale rectangle / seam | face must use the **same lit toon material** as the head (v1 bug) |
| heads glow peach | clamp lit colour in the shader, thin rim, small orb light (v1 bug) |
| hairline outlines | size outlines in **screen px**, not world units (v1 bug) |
| face texture never updates | redraw canvas and set `texture.needsUpdate = true` every frame |
| flicker | something time-based; use frame only |
| frame blown white | HDR + no tone-map: ACES in post, lights 0.7–1.1, emissive ×1.4–2.6 on small panels |
| `PCFSoftShadowMap has been removed` | pass `shadows` boolean |
| slow iteration | `--scale=0.5`; `node scripts/stills.mjs 0.5 <filter>` (30 s/still on CPU) |

## 4. QA loop (mandatory, per shot)
1. `npm run typecheck`
2. `node scripts/compare.mjs video.mp4 S-<id> <source-seconds>` → **left = source, right = ours**. Fix the biggest difference first (framing → outline/face → light → grade → text).
3. Checklist: ① letterbox/aspect ② face readable & matches ③ outline px ④ one focus plane ⑤ gold only accent ⑥ text in safe area ⑦ camera really moves in 3D (first vs last frame) ⑧ no highlight clipping.
4. Commit the best pairs to `docs/compare/` — a style claim without a pair is not a claim.
5. 3 s clip of the hardest shot before any full render.

## 5. Extending
* **Character**: row in `CAST` (`src/three/cast.ts`). **Room**: component in `rooms.tsx` (floor y=0, cast z∈[−6,0], camera +z) registered in `Scene3D.tsx`. **Expression**: `EX` in `face.ts`. **Pose**: `POSES` in `Character3D.tsx`. **Orb**: `orbLive(from, ±1)` / `orbYMD(y,m,d,'H:MM:SS')`.
* **Next to build (POSTMORTEM §4)**: crowd instancing, flat-2D card mode, hands/props, full storyboard against `docs/reference/cuts.json`.

## 6. Don'ts
No run of static front-on shots; no CSS blur for DOF; no committing source audio/video; no `Math.random`; no unreviewed renders; **no style claim without a source|ours pair**; never commit a token (`git remote set-url origin https://github.com/<repo>.git` after pushing with one).

## 7. v3 additions — the order of work and the numeric gates (read `docs/POSTMORTEM_v3.md`)
**Fix order (cheapest, biggest first):** ① tone curve (black level, white point, saturation) → ② line weight → ③ shapes/proportions → ④ textures/props → ⑤ motion. Never start at ③ before ① and ② pass.
1. Extract the *same moment* from the source: `ffmpeg -ss <t> -i src.mp4 -frames:v 1 -vf scale=960:540 src.png`, render ours at scale 0.5 for the shot, then `python3 scripts/measure.py src.png ours.png`.
2. Gates (tolerances in the script): **black ≈ 6** (ink must be black: never apply black-lift to pixels with luma < 0.05), **white ≈ 185** (no pure white in the picture; output ×0.84 after ACES), **sat ≈ 0.27**, ink-% ≈ 3-11 %, line ≈ 20-25 px @1920 on hero close-ups.
3. **Line weight is a ratio**: ring ≈ 3.6 % of head diameter (hero close-up). Convert to world metres (head Ø 0.68 m → 0.024 m *visible*, hull 0.047 m because the hull is half hidden), not to a guessed px range.
4. A gate failing = look at the pair; a gate passing ≠ match. Write `[measured]` / `[unverified]` on every claim in docs.
5. Hero close-ups in the source are a **flat lavender disc + one uniform ink line + black oval eyes with one catch-light + lens mouth with teeth, no ears, stick neck**. A shaded 3D head is the wrong primitive there (POSTMORTEM_v3 §3.1) — build a flat-hero head next.
6. Tokens: use `git -c http.extraheader="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$TOKEN" | base64 -w0)" push …` so the token never lands in `.git/config`; ask the user to revoke it afterwards.

## 8. v4 additions (read `docs/POSTMORTEM_v4.md`)
**Bootstrap in a fresh no-root sandbox (≈ 2 min):** `scripts/setup-sandbox.sh <drive-file-id>` → prints the `LD_LIBRARY_PATH` to export; video lands in `.sandbox/source.mp4` (gdown ≥ 6: pass the **bare id**, there is no `--fuzzy`). `pip` needs `--break-system-packages`. ffmpeg comes from `imageio-ffmpeg`.
**Audit protocol (what a good agent does first):** (1) contact sheets 1 frame/10 s, picture area, time-stamped, *view all of them*; (2) view your own `docs/stills` contact sheet next to them; (3) list differences in an order: palette → camera scale → character construction → set dressing → inserts; (4) pick ONE source moment per shot type and run `python3 scripts/pair.py .sandbox/source.mp4 <t> ours.png out.jpg` (it feeds `measure.py` the letter-boxed frames — **never pre-crop**); (5) write coverage (what you did not watch/listen to) at the top of the doc.
**Character style:** `CastSpec.style` = `'flat'` (default) | `'ball'`. Flat = lavender-white disc `#dcd8ea` (hue-locked material `flatHead`, shade band ≥ 85 % luminance), ONE ink ring (hair cap has no hull of its own and hugs the head), no ears, line-art face drawn 1.9× larger with 1.3× line weight, fat oval eyes + one catch-light, lens mouth with white teeth. Do not reintroduce shaded spheres for heroes.
**Rules learned:** (a) the first item in "still wrong" is the next task, not a note; (b) render the *matching* frame (`remotion still … --frame=N`), not the shot midpoint, before reading any gate; (c) a recipe in the skill must have been run end-to-end by whoever wrote it; (d) palette is desaturated grey-blue-violet in interiors — only the gold orb and a yellow bus are warm; (e) no burned-in captions; (f) most shots are medium/close, not wide.
**Still open (priority order):** desaturate rooms (pink/orange/blue-snow shots), camera scale → medium/close, mitten hands + props, crowd with varied seated characters, 2D insert shots (portrait-card board, phone, galaxy, thought bubble, 3D title on window), ink% gate (21 % vs 10.7 %), port `toon25d` storyboard-from-transcript + lint, 160-shot storyboard against `docs/reference/cuts.json`.


## 9. v5 additions — READ FIRST (docs/POSTMORTEM_v5.md)
**The medium decision beats every number.** The reference is **2.5D = 2D hand-inked characters (flat lavender disc, one thick ink ring, NO ears, black bead eyes + catch-light, lens mouth with teeth) billboarded in a lit 3D set** with DOF/bloom/grade and 2D type on top. The shaded-3D-body engine (`src/three`, compositions `Demo`/`S-*`) is **legacy** — use it only for shots that really need a 3D body. Default engine: `src/ink25d` (compositions `Episode-<id>`, `Showcase`).
**Make an Italian (or any) video — the verified path (≈ 5 min + render):**
```bash
pip install --break-system-packages edge-tts imageio-ffmpeg pillow numpy
# 1 script -> beats (episodes/it-script.json: one CLAUSE per beat, 2-4 s; fields: text env framing cast emo orb stamp tag title insert)
npm run narrate:it              # Italian TTS -> public/audio/it-narration.mp3 + episodes/it-demo.json (cuts exactly on phrase edges)
npm run lint:story              # median 1.6-3.4 s, close/ots/two >= 55 %, wide <= 20 %, inserts   (must not FAIL)
export LD_LIBRARY_PATH=$PWD/.sandbox/ex/usr/lib/x86_64-linux-gnu   # no-root Chrome libs: scripts/setup-sandbox.sh
node scripts/stills25.mjs 59 184 486 --comp=Episode-it-demo --scale=0.5   # ~10 s/still
npm run palette                 # exit != 0 when a still leaves the V/S band
npm run render:it               # CI / GPU only (CPU swangle = hours)
```
**New language = new channel** (`channels/<id>.json`: `lang`, `numerals`, `wpmMax`, `captions`) + units in `AgeStamp` (Overlays.tsx) + keyword pack in `acting.ts` + cast rows + TTS voice. Italian specifics: `ANNI · MESI · GIORNI` (singular `ANNO/MESE/GIORNO`), regexes without `\b` around accented letters, ~190 wpm cap, **captions off** (the source has none; `captions:true` for subtitles), tags/titles in Italian, research citations kept as in the source (`Moreland & Beach, 1992`) only where the beat really is about that study.
**Fix order (v5):** medium (2D ink vs 3D body vs flat card) -> tone/palette (`palette.mjs`) -> line weight (`INK_K`) -> face construction (`EARS`, eyes, mouth) -> set dressing -> shot types -> motion.
**Pitfalls learned:** (a) never view a file in the same tool batch that writes it; (b) `stills25.mjs` renders `Episode-*` compositions, `stills.mjs` the legacy ones; (c) the source has two stage looks (navy+white disc; sepia haze) — pick per shot; (d) commit source|ours pairs, never the source video; (e) never commit a token; push with `git -c http.extraheader="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$TOKEN" | base64 -w0)" push`.
**Still open (first item = next task):** see POSTMORTEM_v5 §5.

## §10 v6 — animator's laws (added after the frame-by-frame audit; details in `docs/POSTMORTEM_v6.md`)
1. **Staging first.** Two people = `face2` (heads overlapping, eyelines on each other) or `ots` (big blurred foreground head cropped by the frame edge). Compute the lens half-width before placing a foreground actor; off-screen partners were v5's worst bug.
2. **Principals are never extras.** Hero/protagonists are reserved looks; the crowd chats, glances, blinks out of sync, and only 1–3 orb timers are labelled.
3. **Acting range.** Author `emo` (+`emo2` for the listener) on every dialogue beat; use `thinking/anxious/excited/shock/deadpan/wink`; give hands something to do (`write`, `phone`, `chin`, `lip`, `shrug`) and a framing that shows hands.
4. **Props make the world.** Foreground table with tray/cup, notebook insert with the writing mitten, raking window light, lamp halos. Grey-blue and dark, never lavender.
5. **Rhythm.** Reference: 254 cuts / 13:44, median 2.4 s, p90 5.7 s, cuts on phrase boundaries (±0.2 s: 68 %), a prop insert every ~30 s, a change of place every ~40 s. `npm run audit:ref` must be 0 FAIL before any render.
6. **Italian = translate the reference's real narration** (ASR in `docs/reference/transcript-en-asr.json`), not invent a story: `episodes/it-ref-script.json`.


## 10. v7 additions (read `docs/POSTMORTEM_v7.md`)
**Animator's audit loop that worked (≈ 40 min):** ① contact sheets 1 frame/4 s *and view them*; ② render 6–8 stills of your own episode at the same story moments (`scripts/stills25.mjs`, 0.5 scale, ≈ 12 s each); ③ stack source|ours (`scripts/pairs.py`) and write each difference as a class — consistency / environment / expression / acting / blocking / pacing; ④ measure what you can (`scripts/camera-motion.py`, `scripts/palette.mjs`, `scripts/animation-audit.mjs`); ⑤ fix, re-render, re-pair; ⑥ **audit your own fixes** (v7 found 3 bugs it had just introduced).
**Camera:** push rate is a per-shot draw from the measured distribution (25 % locked, median 2.8 %/s, 75 % push in) — `compileBeat` in `src/ink25d/episode/recipes.ts`.
**Acting:** `gesture2` directs the listener; `refine-episode.mjs` cuts long beats at word/comma boundaries into shot/reverse-shot without touching audio.
**Props & places:** `street` env + `SchoolBus`; `PhoneInsert` (stamp slam), `BooksInsert` (pastel spines, text reads top→bottom); bus windows = dusk gradient + silhouettes + stars; hallway cool grey-blue with cork board + clock.
**Don'ts added:** blush; keying behaviour to cast order; trusting an audit threshold you did not derive from the reference; judging a reference frame that may be a whip-blur (extract t and t+3 s).
