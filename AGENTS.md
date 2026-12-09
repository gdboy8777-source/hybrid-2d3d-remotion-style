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
