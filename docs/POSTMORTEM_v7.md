# Post-mortem v7 — animator's audit of v6 (stills + camera + pacing) against the reference

Reference: `What If You Could See How Long Someone Has Crush on You_.mp4` (1920×1080 @30, 13:43.9). Output language: **Italian only** (`it` channel). Look: **2.5D = 2D inked sprites in a lit 3D set**.
Tags: **[measured]** number from pixels / ffmpeg / OpenCV · **[seen]** I looked at the image · **[unverified]**.

> **সারসংক্ষেপ (বাংলা):** v6 এর stills রেফারেন্সের পাশে রেখে আবার অডিট করা হলো। পাওয়া ভুল: (১) মেয়েদের গালে blush — রেফারেন্সে কারো নেই; (২) bus-এ জানালা ছিল না, মাথা কাঁধে হেলানো ছিল না; (৩) বাইরের জায়গা মাত্র ৩টা — street/স্কুলবাস, phone insert, বইয়ের তাক ছিল না; (৪) ক্যামেরা প্রতিটা শটে একই গতিতে push করত — আসল ভিডিওর ৪০টা long take **মেপে** দেখা গেল ২৫% শট স্থির, মাঝারি গতি ২.৮%/সেকেন্ড; (৫) অ্যাকশনহীন শ্রোতা (partner statue); (৬) crowd stool থেকে ভেসে থাকত; (৭) face2 শটে দুজন আলাদা দূরে; (৮) নিজের নতুন কোডেও দুটো bug পেয়ে ঠিক করা হয়েছে (timer ভুল মাথায় যাওয়া, bus-এ হিরো Tess-এর কাঁধে ঘুমিয়ে পড়া)। Median শট ৩.১ → ২.৪৮ সেকেন্ড (রেফারেন্স ২.৪)।

## 0. Coverage — honest
* **[seen]** 11 contact sheets of the film at 1 frame / 4 s (0:00–3:40 + 4:00–5:16 + 9:20–10:36 + 13:20–13:44 were *viewed* as images; the other sheets were generated but **not** inspected one by one). Plus 7 individual full-res frames used for the source|ours pairs. I **cannot play video or listen to audio** — "watching" = looking at frames; the narration timing comes from v6's ASR file, not from my ears.
* **[measured]** camera motion on 40 long takes (≥3 s) with ORB+RANSAC (`scripts/camera-motion.py` → `docs/reference/camera-motion.json`).
* **[seen]** 7 `v6` stills (BEFORE) vs 7 `v7` stills (AFTER) rendered with Chrome/swangle. **[unverified]** no full-episode render (≈10 s/frame on CPU) — use `npm run render:ref7` on GPU/CI. Audio of `it-ref` was **not** regenerated (cuts are moved inside existing phrases only).

## 1. Camera — new measurement  (v6 "STILL WRONG" #5)
| quantity | reference | v6 engine |
|---|---|---|
| zoom rate, median over 40 long takes | **2.8 %/s** (p25–p75 0.4–6.5) [measured] | 4.8 %/s on **every** shot (0.5 m / 4 s at 2.6 m) |
| shots that push in | 75 % [measured] | 100 % |
| shots that pull out | 5 % [measured] | 0 % |
| locked-off (|zoom| < 0.3 %/s) | ≈ 25 % [measured] | 0 % |
| handheld shake | **[unverified]** — ORB std is dominated by moving characters (100–400 px); not usable | 0.3–0.9 (guess) |
v7: per-shot rate drawn from `{0: 25 %, 1.2 %/s: 25 %, 2.8 %/s: 30 %, 6 %/s: 20 %}` (`recipes.ts`, deterministic from the beat seed).

## 2. Faults found by comparing stills with the source, and v7 status
| # | Class | Fault | Evidence | v7 |
|---|---|---|---|---|
| C1 | **character consistency** | Sofia/Tess/other girls have **pink blush**; nobody in the reference does | [seen] v6 f450, f990 vs 0:00–2:40 sheets | `BLUSH_ON=false` |
| C2 | **identity bug (mine)** | first v7 bus pass leaned `mate`; after a reverse shot the **hero** fell asleep on Tess (reference: Tess leans on the hero) | [seen] f3860 first render | lean follows identity (`itGiulia`/`bunGirl`) not cast order |
| C3 | **continuity bug (mine)** | a reverse shot swapped cast but the orb kept on `cast[0]` → the timer jumped to the other person | audit rule added | beats with an orb never swap the subject; audit FAILs it |
| E1 | environment | bus had **no sky**: flat navy windows | [seen] v6 f3720 vs 1:32–1:48 | dusk gradient (violet→pink→orange), treeline silhouettes sliding past, twinkling stars |
| E2 | environment | hallway right wall saturated **lavender**; no end light, no bulletin board / clock | [seen] f2640 vs 2:16, 4:28–4:40 | cool grey-blue panes, cork board with notes, wall clock, door frames, bright glass-door end |
| E3 | richness / place changes | only cafeteria, hallway, bus, stage. No **street at dusk with the school bus** (9:48, 13:28) | sheets 9:20, 13:20 | new env `street` (+ recipe): dusk sky, cloud banks, school, lamp posts, SchoolBus prop |
| E4 | continuity (crowd) | extras hovered in aisles at random z; 60 % of the stools were empty black cylinders | [seen] f240 | `crowd(..., {snap:true})` puts each extra on a real stool, distinct seats; 26→40 and 30→44 people |
| B1 | blocking | `face2`: two small separate people 0.9 m apart (heads 25 % of frame height; source ≈ 45 %, overlapping, touching) | [seen] f990 vs 1:00 | camera 2.9→2.15 m, 0.66 m apart, heads overlap |
| B2 | blocking / acting | the **listener** was a statue — only the speaker could be directed | audit | `gesture2` field; audit WARN "partner has no gesture2/emo2/react2 > 3.5 s" |
| B3 | blocking | bus: two upright heads side by side | [seen] vs 1:32–1:44 | Tess's head rolls onto his shoulder (tilt −0.34 rad, lower, touching) |
| P1 | pacing | median beat 3.1 s vs film 2.4 s (v6 #1) | audit | `scripts/refine-episode.mjs`: cut at word/comma boundaries into shot / reverse-shot → **72 beats, median 2.48 s**, audio untouched |
| P2 | pacing (my audit was wrong) | "cafeteria for 78 s" WARN is **false**: the reference itself stays in the cafeteria 0:00–1:28 (88 s) [measured from sheets] | sheets | threshold 75→95 s |
| I1 | insert coverage | no phone insert (4:00, 4:20) and no bookshelf (10:16) | sheets | `PhoneInsert` (mittens, headline card, red stamp slams in with spring + shake) and `BooksInsert` (pastel spines, glowing cream one, slow dolly) |
| I2 | my own scale error | first BooksInsert had 21 thin dark spines; the source shows ≈ 8–9 wide pastel spines taller than the frame, text reads **top→bottom** | [seen] pair at 10:19 | rebuilt: 11 spines × 236 px, pastel, text direction fixed |

## 3. Tooling added
`scripts/camera-motion.py` · `scripts/refine-episode.mjs` (`npm run refine:ref`) · `scripts/pairs.py` (source|ours stacks) · `scripts/sheet.py` (labelled stills) · audit rules (`acting` listener, `continuity` timer-on-reverse-shot) · compositions `Episode-it-ref7`. Stills: `docs/stills/v7-*`, pairs: `docs/compare/v7-pairs-A/B.jpg`, sheet `docs/stills/v7-contact-sheet.jpg`.

## 4. Numbers
`it-ref7`: 72 beats · median 2.48 s (ref 2.4) · audit **0 FAIL / 6 WARN** (was 0/7, but with 2 new stricter rules) · palette 6/7 PASS; the phone insert (V 0.57) is over the band 0.53 — the source's own phone frame is V 0.50 [measured] so it was toned down (desk #a06b50, screen #dcd8e8), **[unverified]** re-measured after the tone-down.

## 5. STILL WRONG (first item = next task)
1. **Bus close-ups are too far** [seen pair 1:36]: the source has two huge overlapping heads filling the frame; ours are small with green box seats. Needs a tighter lens (fov 50→30, 0.6 m) and rounded seat backs with head-rests.
2. **Street**: the source bus is ~3× larger, open door, window panes show *interior seats*; ours is a small yellow box with coloured squares. The source has ONE actor entering the frame; ours has two standing still.
3. **Hallway end**: source shows a bright glass door with silhouettes and 3 gold orbs (4:16); ours only has a faint glow plane.
4. Phone insert: source phone is smaller, tilted ~25° with guitar-case photo and sleeve cuffs; ours is a flat front-on card.
5. Solo-close splits still produce 4 WARN jump cuts (stage + 1 cafeteria): needs a real second angle (profile / high angle) rather than a side swap.
6. Heads are still frontal discs; source squashes at 3/4 and moves the hair tuft independently (carried from v6 #4).
7. Remaining missing shots: snow window (1:50), campfire (4:55), 300-orb theatre (7:30), guitar mitten, portrait cards (3:50). TTS prosody still flat (v6 #6).

## 6. Rules added
* **Compare the *scale* of props to the source before polishing them** (I2: spines 4× too thin).
* **Anything keyed to cast order must be keyed to identity** (C2/C3) — reverse shots reorder the cast.
* **An audit rule that disagrees with the reference is a bug in the audit** (P2) — derive thresholds from the reference.
* A reference frame can be a motion-blurred transition (10:16): extract two timestamps before judging.
* The listener acts too (`gesture2`).

## 7. Security
The PAT was pasted in chat. It was used only for `git push` via a transient `http.extraheader`; the first clone put it in `.git/config` for ~1 minute, it was removed immediately (`git remote set-url`) and checked (`grep -c github_pat .git/config` = 0). **Revoke it now** (GitHub → Settings → Developer settings → Tokens) and issue a fine-grained token limited to these two repos with a 7-day expiry.
