# Style bible – "paper-diorama 2D+3D"

## Frame (measured)
Output 1920×1080, **picture area 1920×944 (2.034:1) at y=68**, black bars top/bottom. 30 fps. Shot rhythm: median 2.7 s, mean 5.2 s, long takes up to 33 s.
Ink outline (screen px @1080): far extras ≈1.5–2 · medium ≈3–4 · hero close-up ≈8–10 (`outlineMat` clamps 1.8–20). Toon ramp shade ≥ 50 %. Lit character colour clamped < 0.95.

## Units & stage
* 1 unit = 1 m. Y up. Camera looks toward −Z; characters face +Z when `ry = 0`.
* Character: head radius 0.34, head centre y = 1.32, shoulders y = 1.06, hips y = 0.62, sit drop 0.2. A seated hero behind a table whose top is y = 0.6 shows head + shoulders.
* Hero medium shot: camera 3-4 m away, y 1.4-1.8, fov 30-36. Close-up: 1.2-2 m, fov 24-28.

## Camera vocabulary (`src/story/dsl.ts`)
| Helper | Use | Notes |
|---|---|---|
| `push(a,b)` | dolly in/out, slide | different start/end positions = true parallax |
| `orbit(c,r0,r1,h0,h1,a0,a1,fov0,fov1)` | reveal / emotional beat | 0.4–0.6 rad sweep over 4-5 s |
| `hold(k)` | locked-off + handheld | |
| `shake` | 0 tripod … 1 documentary | default 0.35 |
Rules: never zoom with `fov` alone; vary angle shot-to-shot (low hallway, high crowd, over-shoulder, profile); 4-6 s per shot.

## Depth of field
`dof: {focus: 'who' | metres | [x,y,z], aperture}` – 0.4 wide, 0.8–1.1 close-up, 2 for insert backdrops. Max CoC 26 px @1080p.

## Colour
| Role | Hex |
|---|---|
| Ink outline | `#16122b` |
| Skin | `#dcd8ea` |
| Crush-gold (the ONLY saturated accent) | `#ffc83a`, hot core `#fff0b0` |
| Walls | `#6c6e8a`, dark `#3b3d58` |
| Lockers `#3a4d75` · Bus `#e0a820` · Seats `#4c7a5b` | |
Grades (`GRADES` in `theme.ts`): `cool` (default interiors, sat .66), `warm`, `dusk`, `night`, `gold` (payoff, bloom .9), `neutral`.

## Light
Hemisphere 0.7-0.8 + one shadow-casting directional key + emissive panels (×1.4–2.6, they feed bloom) + additive god-ray quads. The orb is a real point light (max 2 per shot) and gives characters a gold Fresnel rim (`rim` 0.5–1).

## Faces (2D on 3D)
512×320 canvas painted on a spherical patch of the head. Dot eyes (r≈12 px) + heavy lid line, thin brows, mouth set. 13 expressions in `face.ts`. Blink every ~100 frames; `talk:true` flaps the mouth. Extras share one static texture.

## 2D layer
Montserrat 800/900 (English), Caveat (handwriting), Noto Sans Bengali (captions). Titles: word-pop every 4 frames, highlight words gold, 3 px ink stroke. Orb counters: `H:MM:SS` or `Y YEARS · M MONTHS · D DAYS` + sub line, size ≈ 0.1 m projected, clamped 14–54 px.

## Post order
scene → MSAA HDR target (+depth) → gather DOF (bokeh-weighted highlights) → 2-ring bloom → exposure → desaturate → tint/lift → ACES → vignette → grain → sRGB.
