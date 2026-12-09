# Post-mortem v3 — audit of v1 + v2 against the full source video

Audit date: this commit. Source: `What If You Could See How Long Someone Has Crush on You_.mp4` (1920×1080 @30, 823.9 s, VP9+Opus, 246 MB, downloaded from Drive).
Method: 5 contact sheets (1 frame / 10 s, picture area only, 82 frames) viewed, hi-res close-up (t = 64 s) pixel-measured with `scripts/measure.py`, repo stills viewed next to the source, one fix loop run with real renders (Chrome + swangle, no-root libs).
**[measured]** = number from pixels. **[seen]** = looked at it. **[unverified]** = not checked. I did **not** re-listen to the audio in this pass (v2's transcript/timing files are reused, not re-verified).

## 1. What the previous agent (v2) claimed vs what the pixels say
| v2 claim (docs/POSTMORTEM.md §2, README "Status v2") | Reality in this audit |
|---|---|
| "outline is now screen-space px … thin outline fixed" | **[measured] ring was 6 px @1920 (median run 6) vs source 22–25 px (3.6 % of head diameter).** Marked "still lighter than source" in README, but the number was never measured, so the gap was not known to be **4×**. |
| "muddy toon bands fixed, grade = muted blue-violet, lift 0.03–0.055" | **[measured] ink pixels sat at luminance 33–54 (source 1–6).** The grade's *black lift* was added to every pixel, including the ink line → lines read as blue pencil, not as a black marker. This single term made the style look "wrong" more than any geometry. |
| "bloom ×0.4, no peach glow" | **[measured] picture white point 228–255 vs source 185.** The source never contains pure white in the picture (windows `#acb0c8`, heads `#ababb9`, wall `#323149`); v2 over-exposed all windows/heads. |
| "style claim needs a source/ours pair" | The pairs shown (`docs/compare/*`) compare *different characters at different moments* (source hero with antenna curl vs ours: orange-haired Tess) so the pair can't expose metric drift. No numeric gate existed. |

## 2. Fixed in this commit [measured, same shot S-02, before → after]
| metric | source | v2 | v3 |
|---|---|---|---|
| black level (0.5-pct luma) | 6 | 33 | **6** |
| white point (99.5-pct luma) | 185 | 230 | **212** |
| mean saturation | 0.27 | 0.21 | 0.21 |
| ink-line median width @1920 | 32 | 6 | 12 (visual ring ≈ 20 px) |
Changes: `materials.ts` — `INK_BLACK #030208`, hero outline world width 0.047 m / clamp 2.5–44 px, thin outline 0.016 m; `Post.tsx` — black lift is masked by luma (`smoothstep(0.004,0.05,luma)`) so ink stays black; output white-point ×0.84. Picture: `docs/compare/S-02-v3-source_v2_v3.jpg` (source | v2 | v3).

## 3. Still wrong (honest, ordered by visual damage) — v3 did NOT fix these
1. **Character construction.** Source hero = a *near-flat* lavender disc head (`#ababb9` graded, ≈ no shading), one uniform ink line used for head ring, brow, curl, mouth and neck, black oval eyes with ONE white catch-light, lens-shaped mouth with white teeth + red inside, stick neck, **no ears** on the hero. Ours: cream/pink shaded sphere, separate hair cap (own thin outline → visible gap between hair and ring), ears, sphere hands, sausage arms. **[seen]** The 3D toon head is the wrong primitive for hero close-ups: the source's hero reads as a *2D drawn rig placed in 3D light/DOF*. Next step: a "flat hero" head = flat-shaded disc + 2D-drawn line art face on a billboard (still depth-correct), keep 3D bodies for extras.
2. **Head tint is pink** in warm-orb shots (orb point light + rim). Source heads stay lavender-grey near orbs. Gate: sample head pixel hue.
3. Ring is an *inverted hull*: uneven where hair/ear parts overlap (hood-like). Needs one merged silhouette pass (depth/ID-edge post-process) instead of per-mesh hulls.
4. ink% gate still FAILS on S-02 (19 % vs 10.8 %): the room is darker than the source's blurred cafeteria; the source background is lighter, desaturated blue-grey with soft bokeh windows. Room materials/emissive levels need the same measured pass.
5. Everything in v2 §4 still stands: no 160-shot storyboard, extras = pawns, props = spheres, rooms = boxes (source rooms have lockers, notice boards, ceiling lamp rails, window frames with mullions, floor reflections), crowd composition (auditorium), no flat-2D "casting card" mode, CPU render ≈ 30 s/still.
6. **[seen] Source has a lot more set dressing & lighting variety** than the demo storyboard tests: snow-on-glass windows, frost fractals on the bus window, dusk bus-stop with pink sky, a spotlight disc "moon", stage + curtains, stat TV with `3 YEARS · 4 MONTHS · 9 DAYS 18:10:12`, stacked notebook. These are scene recipes still to build.

## 4. Process faults of the *agent* (why this took three passes) and the rules that fix them
| # | Fault | Rule now in the skill |
|---|---|---|
| 1 | Judged look by eye on *different* shots. | Same moment, same character, **and a numeric gate** (`scripts/measure.py`). |
| 2 | Fixed geometry first; the cheapest big error (black lift on ink, white point) was in the *grade*. | Order of fixes: **tone curve (black/white/sat) → line weight → shape → texture**. Measure the tone curve before touching a mesh. |
| 3 | "Clamp to look right" constants guessed (px ranges) without a ruler. | Express line weight as **% of head diameter** from the source, then derive px. |
| 4 | Docs claimed fixes that were visually still failing. | Docs list `measured before → after`; anything un-measured is tagged `[unverified]`. |
| 5 | Chrome libs missing → renders skipped. | SKILL §3 workaround verified again here (`libnss3`/`libnspr4` via `dpkg -x`, `LD_LIBRARY_PATH`). Works in a 1 GB / 2-CPU sandbox, ≈ 30 s/still at scale 0.5. |
| 6 | Token pasted in chat. | See §5. |

## 5. Security
A GitHub PAT was pasted in chat **again**. It was used only through a one-shot `http.extraheader` (never written to `.git/config`, remote URL stays token-free). **Revoke it now** (GitHub → Settings → Developer settings → Fine-grained/Classic tokens) and, for future agents, use a fine-grained token limited to this single repo with `Contents: read/write`, 7-day expiry.
