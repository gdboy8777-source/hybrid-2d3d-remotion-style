# Instructions for AI agents
Before touching anything read `skills/hybrid-2d3d-remotion/SKILL.md` (esp. §7, §8), `docs/POSTMORTEM_v4.md`, `docs/POSTMORTEM_v3.md` and `docs/AUDIT.md`.
Never use `Math.random`; never edit a shot without re-rendering its still (`node scripts/stills.mjs 0.5 <id>`), looking at it, and running `python3 scripts/measure.py src.png ours.png` against the same source moment.
Fix order: tone curve -> line weight -> shape -> texture -> motion. Tag every claim [measured] / [seen] / [unverified]. Never commit a token.

Sandbox: `scripts/setup-sandbox.sh <drive-id>`; gate: `python3 scripts/pair.py <video> <t> ours.png out.jpg` (never pre-crop frames). The first item of 'still open' in SKILL §8 is the next task.
