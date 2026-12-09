---
name: hybrid-2d3d-remotion
description: Reverse-engineer an animated explainer video that mixes 2D graphics with 3D-lit scenes and rebuild it (or make new videos in that style) with Remotion + three.js. Use when a reference video has real perspective, depth-of-field, rim light and 2D typography on top.
---

# Playbook: reverse-engineering a 2D+3D hybrid video in Remotion

## 0. Decide the medium BEFORE drawing anything
Tells — if you see ≥3 it is **3D (or 2.5D) + 2D overlay**, not SVG illustration:
1. camera moves change *perspective* (parallax between near/far), not just scale
2. off-axis shots: low angle, high angle, over-shoulder, profile
3. blur that grows with distance **and** blurs the foreground; bokeh discs
4. soft shaded forms + rim light; floor shadows
5. light shafts / glowing emissives with bloom
6. crisp flat 2D text/counters/inserts layered on top
→ build: three.js scene → HDR target → DOF/bloom/grade shader → 2D DOM overlay.

## 1. Analyse the reference properly
* Download: `curl -L "https://drive.usercontent.google.com/download?id=<ID>&export=download&confirm=t" -o v.mp4`; ffmpeg via `npm i ffmpeg-static`.
* **Cut detection first**: `ffmpeg -i v.mp4 -vf "select='gt(scene,0.25)',showinfo" -f null -` → real shot list and average shot length. Never assume 6 s.
* Then contact sheets at 1 frame / 2–3 s for style, and 8-frame bursts around 3–4 representative moves to read camera speed and easing.
* Per shot write: room, camera (angle/height/distance/fov guess), who is in frame, expression, orb value, overlays, grade.
* Use the SRT as the master clock. State your sampled coverage; never claim certainty about what you did not see.

## 2. Architecture (this repo)
`storyboard (data) → ShotView → [ThreeCanvas(Scene3D + Post)] + [2D overlays pinned via the pure cameraAt()]`
* Camera = **pure function of frame**, so overlays can project 3D points with zero drift.
* All motion from `useCurrentFrame()`. Deterministic RNG only (`rng(seed)`); `Math.random` is forbidden (frames render in parallel).
* One storyboard line per shot; rooms/characters are components registered by name.

## 3. Remotion + WebGL pitfalls (all hit in practice)
| Symptom | Cause / fix |
|---|---|
| `THREE.WebGLRenderer: Error creating WebGL context` | no GPU → `--gl=swangle` (CPU). On a GPU machine use `--gl=angle`. |
| `libnspr4.so: cannot open shared object file` | `sudo apt-get install -y libnss3 libnspr4 libgbm1 libatk1.0-0 libatk-bridge2.0-0 libcups2 libxkbcommon0 libxcomposite1 libxdamage1 libxrandr2 libasound2 libpango-1.0-0` |
| `concurrency is set higher than CPU cores` | `--concurrency` ≤ cores |
| face texture never updates | redraw canvas in render and set `texture.needsUpdate = true` every frame |
| flicker between frames | something time-based (`Date.now`, `Math.random`, clock delta). Use frame only. |
| frame blown white | HDR + no tone-map: ACES in the post shader, lights ≈ 0.7-1.1, emissive ×1.4–2.6 only on small panels |
| hero skin blown out | skin ≤ `#dcd8ea`, orb point light ≤ 1, rim ≤ 0.85 |
| seated characters hidden by table | seat drop 0.2, table top 0.6 |
| label cut by frame edge | clamp label x to [330, W−330] |
| `PCFSoftShadowMap has been removed` | pass `shadows` (boolean) |
| slow iteration | `--scale=0.5`; `node scripts/stills.mjs 0.5 <filter>`; final at scale 1 on a GPU |

## 4. QA loop (mandatory)
1. `npm run typecheck`
2. `node scripts/stills.mjs 0.5` → contact sheet → compare **side by side** with the reference sheet
3. Per shot: ① face readable ② one focus plane ③ gold is the only saturated colour ④ labels in safe area ⑤ camera really moves in 3D (compare first/last frame) ⑥ no clipping through walls ⑦ highlights not clipped
4. Render a 3 s clip of the most complex shot before queuing a full render.

## 5. Extending
* **Character**: row in `CAST` (`src/three/cast.ts`).
* **Room**: component in `rooms.tsx` (floor y=0, cast z∈[−6,0], camera at +z), register in `Scene3D.tsx`.
* **Expression**: `EX` in `face.ts`. **Pose**: `POSES` `{x,z,e}` in `Character3D.tsx` (negative x = swing forward).
* **Orb**: `orb: orbLive(from, ±1)` or `orbYMD(y,m,d,'H:MM:SS')`.

## 6. Don'ts
No run of static front-on shots; no CSS blur for DOF; no committing source audio/video; no `Math.random`; no unreviewed renders.
