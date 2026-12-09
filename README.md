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
```
Linux without a GPU needs the Chrome libs (`libnss3 libnspr4 libgbm1 …`, see `.github/workflows/render.yml`) and `--gl=swangle`.

## What is in the box
| Layer | Files |
|---|---|
| Characters (3D toon rig, ink outline, rim-light, FK arm poses, walk/sit, blink + lip-sync, 13 expressions, 9 hair kinds) | `src/three/Character3D.tsx`, `cast.ts`, `face.ts` (2D canvas face painted on a 3D head) |
| Rooms (real 3D, one-point & off-axis camera friendly) | `src/three/rooms.tsx` – cafeteria, hallway, library, bus interior, dusk street + bus, stage, snow/moon, void |
| FX | `Fx3D.tsx` – gold **Orb** (sprite + HDR core + point light), dust, snow, rain, sparks; `prims.tsx` – god-rays, glow discs |
| Camera | `camera.ts` – **pure** `cameraAt()`; same function drives WebGL camera *and* 2D overlays (zero drift) |
| Post | `Post.tsx` – MSAA HDR target + depth → gather-DOF with bokeh highlights, bloom, grade, vignette, grain |
| 2D | `ui/Overlays.tsx` – orb counters (`H:MM:SS`, `Y YEARS · M MONTHS · D DAYS`), kinetic titles, source tags, Bangla captions, notebook insert |
| Authoring | `story/dsl.ts` + `story/demo.ts` – one shot = one `shot(...)` call |

## Make a new video
1. Copy `src/story/demo.ts`, write shots with `shot(id, seconds, {room, cast:[P(...)], cam: push/orbit/hold, dof, grade, fx, title, caption})`.
2. Register it in `src/Root.tsx` (`Film` takes `shots`).
3. `npm run stills` → look at the sheet → fix framing/exposure → render.
4. Read **`docs/AUDIT.md`** (why the old repos failed), **`docs/STYLE_BIBLE.md`** (numbers), and **`skills/hybrid-2d3d-remotion/SKILL.md`** (the agent playbook).

Audio: bring your own narration (`<Audio src={staticFile('narration.mp3')}/>` in `Film`) – none is bundled.

## Output samples (rendered headless in a CPU-only container with `--gl=swangle`, half resolution)
![contact sheet](docs/stills/_contact-sheet.jpg)

* Per-shot stills: `docs/stills/`
* 3-second video clip of the opening shot (camera push + rack focus + kinetic title + orb counter): `docs/preview/preview-cafeteria.mp4`

## Status / honesty
This is a **style foundation**, not a finished film. Working: real-3D rooms and characters, DOF/bloom/grade, 2D overlays, storyboard DSL, stills QA loop.
Known gaps are listed in `docs/AUDIT.md §5` (simple hands, procedural rooms, CPU render speed, no audience-orb crowd yet, no audio). The source video was analysed from sampled frames only.
