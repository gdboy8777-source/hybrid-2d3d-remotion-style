# Instructions for AI agents
Before touching anything read `skills/hybrid-2d3d-remotion/SKILL.md` (esp. §7), `docs/POSTMORTEM_v3.md` and `docs/AUDIT.md`.
Never use `Math.random`; never edit a shot without re-rendering its still (`node scripts/stills.mjs 0.5 <id>`), looking at it, and running `python3 scripts/measure.py src.png ours.png` against the same source moment.
Fix order: tone curve -> line weight -> shape -> texture -> motion. Tag every claim [measured] / [seen] / [unverified]. Never commit a token.
