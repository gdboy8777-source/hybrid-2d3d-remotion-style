# hybrid-2d3d-remotion-style

A **2D + 3D hybrid ("paper-diorama") video style engine for Remotion**, built after auditing two earlier pure-2D attempts
at re-creating the explainer *"What If You Could See How Long Someone Has Crush on You"*.

> 3D **toon characters** and **real perspective rooms** (three.js) → **HDR render target** → custom **depth-of-field + bokeh + bloom + colour grade + grain** shader → **2D typography / counters / hand-drawn inserts** pinned to 3D points.

```
npm install
npm run dev                 # Remotion Studio  (one composition per shot: S-01-..., plus the full "Demo")
npm run stills              # QA: one still per shot -> out/stills   (node scripts/stills.mjs 0.5 [filter])
npm run render              # out/demo.mp4   (GL=angle on GPU machines, default swangle on CPU-only)
npm run typecheck
node scripts/analyze.mjs ref.mp4            # reference: letterbox, cuts.json, audio windows, contact sheets
node scripts/compare.mjs ref.mp4 S-<id> <t> # source | ours side-by-side  (the QA step v1 skipped)
python3 scripts/transcribe.py ref.mp4       # narration text + timings = master clock
```
Linux without a GPU needs the Chrome libs (`libnss3 libnspr4 libgbm1 …`, see `.github/workflows/render.yml`) and `--gl=swangle`.

## What is in the box
| Layer | Files |
|---|---|
| Characters (3D toon rig, ink outline, rim-light, FK arm poses, walk/sit, blink + lip-sync, 13 expressions, 9 hair kinds) | `src/three/Character3D.tsx`, `cast.ts`, `face.ts` (2D canvas face painted on a 3D head) |
| Crowd (instanced audience, 200+ heads in 5 draw calls) | `src/three/Audience.tsx` (room `auditorium`) |
| Rooms (real 3D, one-point & off-axis camera friendly) | `src/three/rooms.tsx` – cafeteria, hallway, library, bus interior, dusk street + bus, stage, snow/moon, void |
| FX | `Fx3D.tsx` – gold **Orb** (sprite + HDR core + point light), dust, snow, rain, sparks; `prims.tsx` – god-rays, glow discs |
| Camera | `camera.ts` – **pure** `cameraAt()`; same function drives WebGL camera *and* 2D overlays (zero drift) |
| Post | `Post.tsx` – MSAA HDR target + depth → gather-DOF with bokeh highlights, bloom, grade, vignette, grain |
| 2D | `ui/Overlays.tsx` – orb counters (`H:MM:SS`, `Y YEARS · M MONTHS · D DAYS`), kinetic titles, source tags, Bangla captions, notebook insert |
| Authoring | `story/dsl.ts` + `story/demo.ts` – one shot = one `shot(...)` call |

## Make a new video
1. `node scripts/analyze.mjs ref.mp4` and **look at every sheet** (SKILL §1). Write shots against `docs/reference/cuts.json` + speech timing.
2. Copy `src/story/demo.ts`, write `shot(id, seconds, {room, cast:[P(...)], cam: push/orbit/hold, dof, grade, fx, title})`, register in `src/Root.tsx`.
3. For each shot: `node scripts/compare.mjs ref.mp4 S-<id> <source-seconds>` → fix the biggest difference → repeat.
4. Read **`docs/POSTMORTEM.md`** (what v1 got wrong, measured), `docs/AUDIT.md` (the two earlier 2D repos), `docs/STYLE_BIBLE.md` (numbers) and **`skills/hybrid-2d3d-remotion/SKILL.md`** (agent playbook, v2).

Audio: bring your own narration (`<Audio src={staticFile('narration.mp3')}/>`); none is committed.

## Status (v2) — honest
Fixed vs v1 (see `docs/POSTMORTEM.md §2`, verified with `docs/compare/*.jpg`): letterbox 1920×944, peach-glow heads, face seam, thin outline (now screen-space px), muddy toon bands, tiny eyes/blush, 10× orb, counter typography, first-pass instanced auditorium crowd (technique works: 200 heads / 5 draw calls; **composition, floor rake and scale still do not match the source** - see `docs/stills/S-08b-*`).
**Still not matching the source** (`POSTMORTEM §4`): no full 160-shot storyboard yet, extras look like pawns, no flat-2D "casting card" mode, hands/props are spheres, rooms are procedural boxes, outline of hero close-ups is still lighter than the source's ~8 px ink ring, CPU render is slow. The demo is a *style test*, not a reproduction.

Samples: `docs/stills/_contact-sheet.jpg`, per-shot stills in `docs/stills/`, source|ours pairs in `docs/compare/`.

## Status (v3) — see `docs/POSTMORTEM_v3.md`
Audit of v1+v2 against the full source (82 sampled frames + pixel measurements). Fixed and **measured**: ink is black (black level 33 → 6, source 6), picture white-point 230 → 212 (source 185), hero outline 6 px → ~20 px @1920 (source 22–25). New tool `scripts/measure.py` (numeric look-gate). **Not fixed**: hero head is a shaded 3D sphere whereas the source hero is a flat disc with one uniform ink line; pink head tint near orbs; uneven hull ring; extras/props/rooms/storyboard as listed in the post-mortem. Pair: `docs/compare/S-02-v3-source_v2_v3.jpg`.

## Status (v4) — see `docs/POSTMORTEM_v4.md`
Flat-hero character style (`style:'flat'`, default), `scripts/pair.py` (same-moment source|ours + gates), `scripts/setup-sandbox.sh`. S-02 close-up [measured]: ring line 18 px (v3) → 27 px (source 28). **Still failing:** ink% 21 vs 10.7, saturated rooms, wide camera scale, ball hands, grid crowd.


## Status (v5) — 2.5D engine + Italian, see `docs/POSTMORTEM_v5.md`
Audit result: v1–v4 built **3D clay bodies**; the reference is **2D ink sprites in a 3D set (2.5D)**. v5 ports the ink-billboard engine (`src/ink25d`), episode/acting/lint/palette tooling, adds the **Italian channel** (`channels/it.json`, ANNI · MESI · GIORNI, Italian cast, TTS narration pipeline) and an original Italian episode `Episode-it-demo` (34 beats, 111.7 s, cuts on phrase boundaries).
```
npm run narrate:it && npm run lint:story        # script -> narration + storyboard -> gate
node scripts/stills25.mjs 59 184 486 --comp=Episode-it-demo --scale=0.5 && npm run palette
npm run dev                                       # Studio: Episode-it-demo, Showcase, legacy Demo / S-*
```
Evidence: `docs/stills/IT-v5-contact-sheet.jpg` (9 stills) · `docs/compare/v5-pair*.jpg` (source | ours). Palette gate 9/9 PASS. **Not done:** full render (CI/GPU), hero 3/4 face + teeth mouth, grey-blue cafeteria, phone/crosshair/portrait-card/galaxy shots, 300-head theatre — see POSTMORTEM_v5 §5.


## Status (v7) — see `docs/POSTMORTEM_v7.md`
Animator audit of v6 against the reference (stills pairs + **measured camera motion** on 40 takes). Fixed: no blush; bus dusk windows + head-on-shoulder; street-at-dusk + school bus env; phone and bookshelf inserts; crowd seated on real stools; face2 overlapping heads; hallway grey-blue + cork board/clock; partner gestures (`gesture2`); per-shot camera law from measurement; episode `it-ref7` (72 beats, median 2.48 s, audit 0 FAIL). Pairs: `docs/compare/v7-pairs-A.jpg`, `v7-pairs-B.jpg`; sheet `docs/stills/v7-contact-sheet.jpg`.
**Not done (POSTMORTEM_v7 §5):** tighter bus close-ups, larger street bus, hallway glass-door end, tilted phone, full render.
```
npm run refine:ref && npm run audit:ref7
node scripts/stills25.mjs 240 1005 3443 3626 3700 3860 --comp=Episode-it-ref7 --scale=0.5
```
