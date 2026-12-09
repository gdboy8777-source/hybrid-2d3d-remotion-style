# Instructions for AI agents
Read in this order: `skills/hybrid-2d3d-remotion/SKILL.md` (**§9 first**), `docs/POSTMORTEM_v5.md`, then v4/v3/AUDIT.
**The reference is 2.5D: 2D inked sprites in a lit 3D set. Default engine = `src/ink25d` (`Episode-*`). `src/three` is legacy.**
Languages: Italian channel `it` (`episodes/it-script.json` -> `npm run narrate:it`). Never Bangla for Italian videos.
Never use `Math.random`; never edit a shot without re-rendering its still (`node scripts/stills25.mjs <frame> --comp=Episode-it-demo`), looking at it next to the source frame, and running `npm run palette` + `npm run lint:story`.
Tag every claim [measured] / [seen] / [unverified]. The first item of "STILL WRONG" in POSTMORTEM_v5 §5 is the next task. Never commit a token or the source video; never read a file in the same tool batch that writes it.
Sandbox: `scripts/setup-sandbox.sh <drive-id>` (Chrome libs, ffmpeg via imageio-ffmpeg).

## v6 additions (read `docs/POSTMORTEM_v6.md` first)
* Before rendering: `npm run audit:ref` (or `node scripts/animation-audit.mjs <storyboard>`) → 0 FAIL. It encodes blocking / eyeline / acting-range / pacing rules found in the audit.
* New framing `face2`, gestures `write|phone|chin|lip|shrug`, emotions `excited|shock|deadpan|anxious|thinking|wink`. Principals (`curlKid`, `bunGirl`, `itGiulia`) are never crowd extras.
* Real reference script (Italian): `episodes/it-ref-script.json` → `npm run narrate:ref` → `Episode-it-ref`. Reference stats: `docs/reference/cuts-v6.json` (254 cuts, median 2.4 s).
* Place a foreground actor only after computing the lens half-width. Never clone with the token in the URL.

## v7 additions (read `docs/POSTMORTEM_v7.md` first)
* New episode `episodes/it-ref7.json` (`npm run refine:ref` generates it from `it-ref.json`; `npm run audit:ref7` → 0 FAIL; comp `Episode-it-ref7`). Median shot 2.48 s (ref 2.4).
* Camera law is **measured** (`docs/reference/camera-motion.json`): per-shot zoom rate drawn from 0 / 1.2 / 2.8 / 6 %/s — never one constant push.
* New env `street` (dusk + SchoolBus), inserts `phone` and `books`, `gesture2` (partner's hands), `crowd({snap:true})` seats extras on stools. **No blush** on anybody.
* Key anything that depends on *who* (lean, timer) to the character id, never to cast order. A timer never moves on a reverse shot (audit FAIL).
* Compare prop **scale + palette** with the source frame before polishing. First item of POSTMORTEM_v7 §5 is the next task.
* Token: never in the clone URL (`git clone https://github.com/<repo>.git`, push with `-c http.extraheader=...`).
