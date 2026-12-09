# Post-mortem v6 — animator's audit of v5 against the full reference (frame-by-frame study)

Reference: `What If You Could See How Long Someone Has Crush on You_.mp4` (1920×1080 @30, 13:43.9). Italian output only (`it` channel), 2.5D = 2D ink sprites in a lit 3D set.
Tags: **[measured]** number from pixels/ffmpeg/ASR · **[seen]** I looked at the image · **[unverified]**.

> **সারসংক্ষেপ (বাংলা):** v5 এর ক্যারেক্টার ঠিক ছিল কিন্তু *অভিনয়, ব্লকিং আর পরিবেশ* বোরিং ছিল: OTS শটে partner ফ্রেমের বাইরে ছিল (কেউ দেখা যেত না), hero আর Tess ভিড়ের extra হিসেবেও আঁকা হতো, হাত ছিল শুধু বিন্দু, সবাই স্ট্যাচুর মতো সামনে তাকিয়ে, ক্যাফেটেরিয়া ছিল ফ্যাকাশে ল্যাভেন্ডার। v6 এ এগুলো ঠিক করা হয়েছে, নতুন `animation-audit` টুল যোগ হয়েছে, আর রেফারেন্সের প্রথম ২ মিনিটের **আসল ট্রান্সক্রিপ্ট থেকে ইতালিয়ান অনুবাদ** (`episodes/it-ref-script.json`) দিয়ে ভিডিও বানানো হয়েছে।

## 0. Coverage (what was actually done this pass)
* **[seen]** all 165 frames of the film at 1 frame / 5 s (7 labelled contact sheets, `docs/reference/source-sheets-v6/`) — v5 only looked at 82 (1 / 10 s).
* **[measured]** whole-film shot detection (ffmpeg scene > 0.22 @320 px): **254 cuts, mean shot 3.23 s, median 2.4 s, p10 1.4 s, p90 5.7 s, 3 % < 1 s, 9 % > 6 s** (`docs/reference/cuts-v6.json`). v5/v2 said ~160 cuts / median 2.7 s — that detector was too coarse; the film cuts **more** often than we thought.
* **[measured]** ASR of the English narration (faster-whisper base.en, 365 segments, `docs/reference/transcript-en-asr.json`): **189 wpm, median phrase 2.2 s, 68 % of cuts within ±0.2 s of a phrase boundary, 89 % within ±0.4 s** (random baseline 14 % / 34 %) → v5's "narration law" confirmed on a denser cut list. Wording is ASR (may contain mishearings) → **[unverified]** word-for-word.
* v5 never transcribed the film; its Italian script was "original". **v6 translates the real narration (0:00–2:14) into Italian**: `episodes/it-ref-script.json` → TTS (`it-IT-DiegoNeural`) → `episodes/it-ref.json` (55 beats, 186 s).
* Rendered 30+ stills with Chrome (before/after pairs in `docs/compare/v6-*`). **[unverified]** full video not rendered here (swangle ≈ 10 s/frame); use `npm run render:ref` on CI/GPU.

## 1. What the reference does that a boring engine does not  [seen]
| Craft element | Reference | v5 engine |
|---|---|---|
| Staging | **Over-the-shoulder with a big blurred foreground head** (0:10, 4:10, 11:35); two heads overlapping, touching (1:00, 1:35, 4:05); hero off-centre on thirds | OTS partner was **outside the frustum** (see B1); close shots centred, partner tiny at z=-2.1 |
| Eyelines | Characters look **at each other**; away only for a beat | base gaze = **away** from partner → everyone looks disengaged |
| Acting range | smirk, deadpan half-lid, raised brows, lens-mouth grin with teeth, worry brows, hand on chin (2:40), finger on lip (1:15), eyes closed contentment, wink | 10 faces, 7 arm poses, none of the above |
| Hands | fat white **mittens** with thumb, holding pen / phone / guitar | 25 px skin dot |
| Props & inserts | notebook **with writing hand** (10:25–10:40, 2:55), phone with spot-disc (11:00), portrait cards, bookshelves "STRANGERS" | notebook alone, no hand; no phone |
| Set | grey-blue, **dark**, raking window light on floor, warm pendant halos, trays/cups on tables, menu boards with coloured lines, side + back windows with dusk-pink | lavender, over-exposed window bands, bare white planks, purple stools |
| Crowd | a few readable faces, each doing something (talk, glance, smile); orbs are bokeh, **1–3 timers labelled** | statues, one flat row, **10 labelled timers** colliding |
| Place changes | cafeteria → hallway → bus → library → stage → street every ~40 s | one set for 75 s |

## 2. Bugs / faults found in v5 (each verified) and v6 status
| # | Class | Fault | Evidence | v6 |
|---|---|---|---|---|
| B1 | **blocking** | `ots`: foreground partner at x=-0.95 with a 28° lens at 1.65 m ⇒ half-width 0.73 m ⇒ the partner was **never on screen** (cafeteria and hallway, hallway x=-0.8) | [seen] stills; [measured] frustum maths | **fixed**; verified in stills (`v6-AFTER-hallway-ots`, `…ots-notebook-hand`) |
| B2 | **character consistency** | extras were drawn from *all* looks ⇒ the hero (curl + mustard hoodie) and Tess (bun + pencil) also stood in the crowd as strangers | [seen] hallway still: a second yellow hoodie behind the hero | **fixed** – `PRINCIPALS` reserved + current cast excluded from the crowd |
| B3 | eyeline | base gaze `-0.4·side` = looking away from the partner | acting.ts | **fixed** `engaged` flag → eyeline on partner, glance away is the exception |
| B4 | blocking | `close` with 2 cast put the partner at z=-2.1 (tiny, unreadable) | [seen] | partner is now a soft second face (z=-1.25) |
| B5 | blocking | seated cast stood in the aisle with the lower body "below floor", no table | [seen] | `CafeTable` foreground prop (hides hips, carries tray/cup, hands rest) |
| B6 | acting | arms eased in/out then snapped to rest = mannequin; no overshoot | code | `backOut` follow-through (≈9 % overshoot) |
| B7 | acting | head floated at idle while talking | code | head rides the speech envelope (+ small sway) |
| B8 | acting range | missing faces/poses of the reference | §1 | + `grin, worry, deadpan, wow, wink`; + `chin, lip, write, phone, shrug`; + emotions `excited, shock, deadpan, anxious, thinking, wink` |
| B9 | hands | dots | [seen] | **mitten** (palm, thumb, crease) + pen + phone props; chin/lip hand painted *over* the face |
| B10 | crowd | statues + 10 timer labels overlapping; flat single row ("string of fairy lights") | [seen] it-demo f20 | extras: varied faces, glances, tilts, out-of-sync blinks, 25 % fidget; orbs `label:false` except 2; seats on real table columns, higher camera (2.5 m), 30 extras |
| B11 | richness | cafeteria palette / bare tables / no light shafts | [seen] pair | rebuilt (`envs/index.tsx`): grey-blue, side windows, raking light patches, trays/cups, menu boards, lamp halos. Palette gate PASS (V 0.29–0.32) |
| B12 | richness | notebook insert = floating card, no hand | [seen] vs 10:25 | writing mitten + pen + mustard sleeve follows the line being written |
| B13 | framing | `hands` gestures impossible in head-and-shoulders crop | [seen] | `close` auto lowers/pulls back for write/phone/chin/lip/hold, seats the actor |
| B14 | process | linter had no notion of eyeline/blocking/continuity; `it-demo` has `orb 'cont'` that continues nothing (FAIL), 0 authored gestures | `animation-audit` on it-demo | new tool §3 |

## 3. New tooling
* `scripts/animation-audit.mjs` — **animator's QA on a storyboard** (blocking, eyeline, acting range, pacing vs the measured reference, continuity, richness). `npm run audit:ref`. Exits 1 on FAIL. Current: `it-ref` **0 FAIL / 7 WARN**, `it-demo` 1 FAIL / 9 WARN (kept as the "before").
* `scripts/reference-cuts.py` — repeat the pacing measurement on *any* new reference video.
* `episodes/v6-lab.json` — 8-beat lab for new faces/poses/framings (`Episode-v6-lab`).
* Storyboard: framing `face2`; emotions above; `gesture: write|phone|chin|lip|shrug`; `orb.label`.

## 4. Numbers (it-ref, after)
185.7 s · 55 beats · median 3.10 s (ref 2.4 s) · close/ots/two/face2 share 78 % (ref band 50–78 %) · 3 notebook inserts · 3 places + stage + bus · palette mean V 0.29–0.32 / S 0.17–0.28 (film 0.38 / 0.21; band PASS).

## 5. STILL WRONG (first item = next task)
1. **Beats are still longer than the film's** (median 3.1 vs 2.4 s): Italian TTS is 130 wpm vs 189 in the film; split lines at commas and raise the rate, then re-run `audit:ref`.
2. Remaining audit warnings (7): 2 mannequin holds >5 s, one 3×close run, one 78 s run in the same set, share at the band's edge.
3. **Missing shot types [seen]**: library, street-at-dusk with bus exterior, bookshelf "STRANGERS", portrait cards with tally marks (3:50), phone with spot-disc (11:00), "ANDROMEDA/2 YEARS" titles, snow window (1:50), campfire (4:55), 300-orb theatre (7:30). Mitten-hand **guitar** (5:45) not built.
4. Heads are always frontal discs with shifted features; the reference also **squashes** the head at 3/4 and moves the hair tuft independently. Foreground blur head shows a slightly dark outline halo.
5. No motion measurement of the reference camera (push-in speed, handheld amplitude) — **[unverified]** the 0.5 m / 4 s push is still a v2 guess.
6. TTS prosody is flat; ElevenLabs/Azure styles would help the "deadpan" delivery.
7. Bus set: seats look like green boxes, windows not in frame in `close` — needs the yellow school-bus interior from 10:05.

## 6. Rules added
* **Compute the frustum before placing a foreground actor** (`half-width = d·tan(fov/2)·aspect`). If the head centre is further than ~0.9× half-width it is off-screen.
* Principal characters are **never extras**.
* Every shot that has two people states who looks at whom; partner presence is checked by `animation-audit`.
* A beat that needs hands needs a framing that shows hands.
* Verify language support, framing and props with a **still next to the source frame**, then the numbers (kept from v5).

## 7. Security
The GitHub PAT was pasted in chat (again). It was used only for `git push` to this repo via a transient `http.extraheader`; it is **not** written to `.git/config` or any file. **Revoke it now** (GitHub → Settings → Developer settings) and issue a fine-grained token limited to this repo, 7 days.
