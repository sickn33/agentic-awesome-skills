# Editing, sound and music reference: sourced theory, editor/sound case studies, numbers

Built for short AI films cut in ffmpeg (`cut.py`): ≈20 shots of ≤5 s, TTS laid from clean files, subtitles, a room-tone bed, generated foley, one music cue. Each **Apply** gives the generic rule, then a worked example from FLAT 4B (a 45-s sitcom with a rain bed and one music swell under a mock-epic slow-mo beat, cut dead on a reaction; `examples/flat4b/`) or from a 20–30 s wordless landscape micro-film (ambient plus sparse score).

Source tags: **[P]** primary (the practitioner's own words, the standard itself, or a peer-reviewed paper), **[S]** secondary journalism or summary, **[W]** weak (vendor/SEO blog, self-interested platform research). Quotes are ≤25 words, taken from fetched pages. Frame figures are given at 24 fps, with 30 fps in brackets. Where nothing was found, this file says so rather than inventing a number. The Murch Rule of Six and eye-trace basics are in `cinematography.md` A4 and are not repeated here.

---

## Part A: Theory, with the mechanisms

### A1. A cut is a blink: cut a frame or two *before* the blink, and after it for surprise (Murch)
- **Mechanism.** Murch says a blink marks the moment a thought is completed, the brain's "save to disk", and lasts about 200 ms. A cut placed where an engaged viewer would blink feels inevitable. His timing is "Just before the blink. IF the actor is in character," which in practice means "a frame or two before the actor actually blinks". Cutting *during* a blink feels like grit in the eye. For a double-take he cuts just *after* the blink, which gives "a little stutter which goes along with surprise" ([Art of the Cut, Murch](https://www.provideocoalition.com/aotc-murch-bcpc/amp/) [P]). The theory came from noticing that his cut points on *The Conversation* landed on Hackman's blinks ([PremiumBeat](https://www.premiumbeat.com/blog/cutting-on-the-blink-editing-tips-from-walter-murch) [S]).
- **Apply (manual check; not automated in cut.py).** LTX faces blink at random. Step through the out-points frame by frame (or compute eye-aspect-ratio from insightface landmarks yourself). Default out-point on a speaker's last line: **blink_frame − 2**. On the punchline reaction, cut **1–2 frames after** its blink. Never cut on a half-closed-eye frame.

### A2. Do the most with the least: three tracks can beat a hundred (Murch)
- **Mechanism.** Murch says the quality of a mix can't be judged by its track count; wonderful mixes have been made from three tracks. He also says "suggestion is always more effective than exposition," because detail past a certain point turns the audience from participants into spectators. In editing, the editor is making "twenty-four decisions a second", and most of them are *not* to cut (*In the Blink of an Eye*, 2nd ed., pp. 15–16, [Silman-James](https://www.silmanjamespress.com/in-the-blink-of-an-eye2nd-edition) [P]; read via a secondary copy).
- **Apply.** Budget **3 sound layers at any moment** for a dialogue short; *example (FLAT 4B sitcom):* voice, the rain/room bed, and one foley or music element. Anything more must replace something.

### A3. Murch's density limits: the "Law of Two-and-a-Half" and the five-layer ceiling
- **Mechanism.** Mixing *THX 1138*, Murch found that one or two walking robots had to be in step-sync, "but if there were three robots, nothing had to be in sync." Beyond two, the brain stops tracking individuals and hears one group. In his essay he places sounds on a spectrum from **encoded** (speech, violet) to **embodied** (music, red). Sounds of the same colour mask each other, while speech and music "operate simultaneously without getting in each other's way". He argues "five layers is the maximum that can be tolerated by an audience," provided they are spread across the spectrum, with no more than about 2.5 in any one band. He also warns: "A monotonously dense soundtrack is just as wearing as a monotonously loud film" ([Murch, "Dense Clarity – Clear Density", Transom](https://transom.org/2005/walter-murch/) [P]). 2.5 is a heuristic, not a measured value.
- **Apply.** Sync only two foley sources at once; a third body moving is loose texture. Never put speech under speech (no TV chatter or walla under a TTS line); music under dialogue is fine, kept low. Vary density on purpose: the mock-epic beat is the densest moment (voice off, music up, whoosh), the beat after it the sparsest (bed + one voice).

### A4. Music is the first thing you sacrifice for a voice (Murch, *Apocalypse Now*)
- **Mechanism.** The helicopter attack ran to 175+ tracks and first played as "an unimpressive racket". Murch reduced it to about five layers, and when the boy in the helicopter cries out, the Wagner goes: "Under the circumstances, music was the sacrificial victim" ([Transom](https://transom.org/2005/walter-murch/) [P]).
- **Apply.** This is the mechanism behind our "cut the swell dead on the reaction". The cut-out does not reveal silence. It reveals the *room* (the rain bed) and the one line or reaction that matters. Rule: the music hard-out lands **on the first frame of the reaction shot**, and the bed returns at its normal level on that same frame. Use no fade-out longer than 2 frames, because a fade would read as a mix, not a joke.

### A5. Kuleshov is real but weaker than the legend; music is a second Kuleshov lever
- **Evidence.** No print of the original (Mozzhukhin's face cut against soup, coffin, woman) survives ([Wikipedia, with refs](https://en.wikipedia.org/wiki/Kuleshov_effect) [S]). Prince & Hensley (1992, n=137, one trial each) **failed** to find it. Mobbs et al. (2006, fMRI) found it. Barratt et al. (2016, 36 people × 24 sequences) found "some sort of Kuleshov effect does in fact exist", though gaze did not differ by condition ([PubMed](https://pubmed.ncbi.nlm.nih.gov/27056181/) [P]; [P&H design critique](https://pmc.ncbi.nlm.nih.gov/articles/PMC5632723) [P]). Calbi et al. 2017 found a significant shift only for **fear** ([Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.01684/full) [P]). Baranowski & Hecht: **music alone** shifts how a neutral face is read (via Wikipedia; paper not read).
- **Apply.** AI faces are often blank or ambiguous, and that is an asset here. The *preceding* shot, plus the music under the face, decides what the reaction means. But the effect is modest, so don't rely on context alone. Give the reaction clip a small, readable action (a slow blink, the eyes sliding to the other character) and put the defining context **immediately before it**, with no intervening shot.

### A6. Eisenstein's five montage methods, as cut.py operations
- **Definitions.** **Metric**: shot lengths set by formula. **Rhythmic**: lengths bent to the content's movement. **Tonal**: cut for a shot's dominant emotional "tone". **Overtonal**: the combined calculation of all of a piece's appeals. **Intellectual**: juxtaposition that produces an idea, not a feeling ([New School summary with Eisenstein quotes](https://portfolio.newschool.edu/lune/2016/11/03/montage-methods-in-sergei-eisensteins-article) [S]; [Videomaker](https://www.videomaker.com/how-to/editing/sergei-eisenstein-the-man-the-method-the-montage/) [S]).
- **Apply.** Pick the montage method per sequence. *Example (FLAT 4B sitcom):* the mock-epic beat is **metric + intellectual**: 3–4 slow-mo shots cut to the music's bar length so the grandeur is machine-regular, then the dead cut to a mundane reaction is the collision (epic form vs trivial subject is the joke). *Example (landscape micro-film):* **tonal**: a shot ends when its cloud or light change completes, not its action.

### A7. Conversation timing has measured numbers. Use them for TTS gaps and for "the beat"
- **Evidence.** Across 10 languages, speakers avoid overlap and minimise silence. Mean turn gaps vary only within about 250 ms of the cross-language mean ([Stivers et al. 2009, PNAS](https://pubmed.ncbi.nlm.nih.gov/19553212/) [P]), and the typical gap is about 200 ms ([Levinson review, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC4464110) [P]). In English telephone corpora, **dispreferred** answers (no, refusal, trouble) clearly outnumber preferred ones only once the gap reaches about **700 ms** ([Kendrick & Torreira 2015](https://eprints.whiterose.ac.uk/116177/) [P]).
- **Why it matters for comedy (my inference, not a published editing rule).** Listeners read a gap longer than about 0.7 s as "something is wrong with the answer". That is the comic "beat" before a deadpan reply. Gaps under about 0.2 s read as natural flow. Gaps between 0.3 and 0.6 s read as hesitant TTS without meaning anything.
- **Apply in cut.py.** Normal exchange: next line starts **0–0.2 s (0–5 f [0–6 f])** after the last (our 0.15 s Kokoro gap fits). Beat before a punchline or deadpan answer: **0.7–1.2 s (17–29 f [21–36 f])**, covered by a held reaction picture. Avoid accidental 0.3–0.6 s gaps. Frantic argument: overlap 0.1–0.2 s as an L-cut (Downing's "not a frame between lines", B3).

### A8. Edit blindness: continuity cuts and cuts on motion hide seams; jokes need visible cuts
- **Evidence.** Cuts built to continuity rules are missed more often than cuts that break them. About a quarter of same-scene cuts went undetected, rising to about a third when the cut coincided with sudden motion onset ([Smith & Henderson 2008, JEMR](https://doi.org/10.16910/jemr.2.2.6) [P]; the miss rates come from citing summaries [S]).
- **Apply.** To hide AI drift (identity wobble, prop jumps) between two angles, cut **on the first frames of a movement** (a head turn starting, a mug rising). For a smash-cut joke you want the opposite, a cut the viewer *notices*: no motion match, a big jump in shot size, a hard audio change.

### A9. Shot length: modern feature ASL is about 3–4 s, and variation matters as much as the mean
- **Evidence.** Across 150 films (1935–2005), shot-length sequences increasingly approach a 1/f pattern, argued to hold attention ([Cutting et al. 2010](https://www.psychologicalscience.org/journals/psychological-science/0956797610361679/) [P]). ASL fell from 8–10 s (1960s) to 3–4 s (2005) ([National Geographic](https://www.nationalgeographic.com/culture/article/100225-foxnews-science-of-hollywood-films-chaos-theory) [S]); the variation pattern is independent of the mean ([Cornell](https://news.cornell.edu/node/271563) [S]).
- **Apply.** 20 shots in 45 s is an ASL of ~2.25 s, already faster than features. Don't make them equal: runs of short shots (0.8–1.5 s) in the argument, one 3–5 s hold on the reaction and one on the setup wide.

### A10. Sound design starts in the picture: starve the eye, make characters listen (Randy Thom)
- **Mechanism.** Thom argues that sound gets room when the image withholds: "Starving the eye will inevitably bring the ear, and therefore the imagination, more into play." Darkness at the frame edges, long lenses, extreme close-ups and slow motion "swing the door wide-open to sound". Characters must be seen *listening*, or the audience loses a dimension of their life. "We, the audience, interpret sound with our emotions, not our intellect" ([Thom, "Designing a Movie for Sound", filmsound.org](http://filmsound.org/articles/designing_for_sound.htm) [P]).
- **Apply.**
  - **Generic:** plan at least one shot where a character listens before we see the source. *Example (landscape micro-film):* plan one shot where the figure turns toward an off-screen sound (wind gusting off a ridge, a bell, a river), and only then cut to the source. The sound motivates the cut, which is a picture-led J-cut.
  - *Example (FLAT 4B sitcom):* the slow-mo mock-epic beat is exactly the kind of dream space Thom describes. Give it one exaggerated sound (a whoosh, a heartbeat, a dragged-out ceramic clink) rather than literal foley.

---

## Part B: Case studies

### B1. Lee Smith, *Dunkirk* (Nolan): dead cuts between timelines; sound blends only when they meet
- **What he did.** He intercut land, sea and air across three timescales and moved the convergence point across screenings. Most transitions were **cut dead with no sound carried over**, to keep the timelines separate. As he put it: "the sound really only started to blend when the timelines intersected." The one exception was German artillery from the beach, faintly audible on Dawson's boat. He used no temp score, because editors fall in love with temp. The score runs almost the whole film and is released only twice ([Art of the Cut, Lee Smith](https://www.provideocoalition.com/art-cut-oscar-nominated-editor-lee-smith-ace-dunkirk/) [P]).
- **Steal:** a sound bridge (J/L) *says* "these spaces are connected". For example, cut location changes (living room ↔ stairwell ↔ phone call) with hard audio cuts by default. Spend one L-cut where the joke depends on connecting them.

### B2. *Hacks* editors (Paglia, Daigle, Ettinger), plus a cross-show note from Peggy Tachdjian: the button, two-frame tails, music stopping before a line
- **What they did.** The biggest laugh is "the button" and ideally ends the scene: "the final laugh should always be bigger than every laugh before it." If the button lands mid-scene, the scene ends there. Paglia counts frames: trimming two frames from a tail can break eye contact and so change the joke. Ettinger leaves some jokes "breathing room" and avoids being "too cutty". Tachdjian, from her own comedy work (she edits *Only Murders in the Building*), mines the heads and tails of takes for reactions after "cut", and likes music that **stops abruptly before a line**, which makes viewers perk up ([Television Academy](https://www.televisionacademy.com/features/emmy-magazine/articles/hacks-editors-hbo-max) [P]).
- **Steal:** end on the button (≤1 s hold after it). Render reaction clips 1 s long and pick the reaction from the tail. Kill the music **one beat before** a punchline line: ~0.3–0.5 s of exposed room tone, then the line (the figure is mine, not Tachdjian's).

### B3. Todd Downing ACE and Amelia Allwarden ACE: one frame, lingering vs begging
- **What they said.** "one frame off here or there can really ruin or make a joke." A linger can add awkwardness that makes a moment funnier, but "Staying on something too long can feel like you're begging for a laugh." Downing cut one scene "so quickly, not a frame between lines" for a frantic barrage. Allwarden lets body language play in the two-shot "for a couple of beats", then punctuates with quick singles ([Cut Daily #452](https://www.cut-daily.com/452-emmy-contending-editors-talk-extended-edition/) [S, quoting editors]).
- **Steal:** to decide a reaction hold, render three variants of the end (hold +0, +8, +16 frames) as stills-timed proxies and pick by watching, not by rule. Default to the two-shot for the setup and singles only for the punch.

### B4. Sue Federman (*How I Met Your Mother*): reactions fill the laugh space
- She trims long show-night laughs and plays the time off with more reactions ([postPerspective](https://postperspective.com/chat-emmy-winning-comedy-editor-sue-federman/) [P]). **Steal:** with no laugh track, fill the laugh space with a *different* character's reaction, held 0.8–1.5 s.

### B5. Paul Machliss, *Baby Driver* / *Spaced* (Edgar Wright): lock picture to music before shooting; never vari-speed to fix it
- **What he did.** He cut animatics beat-for-beat to the pre-chosen songs before the shoot, then dropped each take onto that timeline on set to check duration. He refused to fix timing by stretching music: "you can't just magically invent a second and a half to solve your filming problem." On comedy: "sometimes it's good just to have a shot breathe" ([Frame.io](https://blog.frame.io/2017/07/31/baby-driver-workflow/) [P/S]). Tony Zhou's analysis of Wright lists perfectly timed sound effects, sync to music, and funny frame entrances and exits as core tools ([PremiumBeat summary of *Every Frame a Painting*](https://www.premiumbeat.com/blog/8-comedy-techniques-edgar-wright-does-right) [S]).
- **Steal:** generate the ACE-Step swell **first**. Measure its bar length, cut the slow-mo shots to bar lines, then render the LTX clips to those lengths (LTX frame count = 8k+1). Never `atempo` the music to fit picture.

### B6. Thelma Schoonmaker / Frank Warner, *Raging Bull*: non-literal sound, and cutting that tracks power
- **What they did.** Warner put animal sounds (elephants, horses) and a detuned bass drum into the punches. A recreated flashbulb sound **bridged shots that would not normally cut together**. The cutting is expansive when LaMotta is winning and staccato when he is losing. Skip-frames (removed frames) gave a stutter. The slow motion was shot at 48–120 fps ([No Film School, Tribeca talk](https://nofilmschool.com/2014/04/editor-thelma-schoonmaker-breaks-down-raging-bull-tribeca-film-festival) [S]).
- **Steal:** for the mock-epic slow-mo, one *wrong* but emotionally right sound (a distant animal roar, a reversed cymbal) sells the parody better than real foley. A sharp transient (flash pop, clap, door slam) can glue a cut between two AI shots that don't match.

### B7. Rajamouli with M.M. Keeravani (score) and Kotagiri Venkateswara Rao / A. Sreekar Prasad (edit): music mapped in the edit notes; voice over drums
- **What they did.** Rajamouli writes music shape into his editor notes ("this is where the music dulls down", where it crescendos) and cites *Ben-Hur*'s score-free chariot race, where crowd and horses are the music ([IndieWire via Yahoo](https://ca.news.yahoo.com/20-partnership-heart-rrr-223035098.html) [S]). Keeravani: "The human voice is very powerful, I believe in that"; a 10–20 voice chant beats timpani for force ([Geek Vibes Nation](https://geekvibesnation.com/notes-on-a-score-golden-globe-winning-composer-of-rrr-m-m-keeravani) [S]). **Gap:** Kotagiri cut Rajamouli's films through *Baahubali* ([Wikipedia](https://en.wikipedia.org/wiki/Kotagiri_Venkateswara_Rao) [S]), but I found no interview on how he cuts elevation scenes; *RRR* was Sreekar Prasad.
- **Steal:** mark the music map on the shot list. `cut.py` supports one cue per film with `"music": "in"` (enters at that shot) and `"music": "cut"` (hard-out on that shot); a richer per-shot `start | build | dull | peak | out` volume map is a possible future extension, not implemented. Prompt the mock-epic swell as a **wordless male choir chant, building**, not drums: closer parody of elevation scoring.

### B8. Nolan's composers (Zimmer, *Interstellar*; Göransson, *Oppenheimer*): score from the emotional core, before picture
- **What they did.** Nolan gave Zimmer a one-page, plotless letter about a father and child and asked for a day's music; it became the theme. Zimmer: "…there was no movie to discuss, we were talking about our children" ([Far Out](https://faroutmagazine.co.uk/hans-zimmer-gave-christopher-nolan-heart-of-interstellar/) [S]). Göransson had ~2 h of music before shooting, and Jennifer Lame cut with it instead of temp ([TheWrap](https://www.thewrap.com/oppenheimer-music-composer-ludwig-goransson-interview/) [S]). On *Dunkirk* Nolan "asked Hans not to write any emotional music": suspense only, on a ticking watch and a Shepard tone ([MPA](https://www.motionpictures.org/2017/08/brilliant-sound-technique-makes-dunkirk-so-viscerally-intense/) [S]).
- **Steal:** per wordless film, write a 3-sentence plotless "fable", generate the score from it, then cut picture to it. For tension, use a rising Shepard-style drone (octave-spaced tones, top fading out, bottom fading in), not melody.

### B9. Richard King (*Dunkirk* sound): approaching threats escalate in character, not just level
- **What he did.** The Stuka dive-bomber starts as something close to the authentic siren and becomes "more and more intense" as it nears ([A Sound Effect](https://asoundeffect.com/dunkirk-sound/) [P]).
- **Steal:** for an approaching sound (a footstep on the stairs, thunder), swap to a harsher sample as it gets closer, not just a louder one. In ffmpeg: crossfade two foley takes, with more highs and transient in the second.

### B10. Murch's worldizing (*American Graffiti*) and Ben Burtt's found sounds (*Star Wars*)
- **What they did.** Murch and Lucas played the radio-show master through speakers in real spaces and re-recorded it, so the music carried the streets' acoustics ([filmsound.org](https://filmsound.org/terminology/worldizing.htm) [S]; [Lucasfilm](https://www.lucasfilm.com/news/walter-murch-american-graffiti/) [S]). Burtt's lightsaber is an idling projector motor plus TV-set interference; movement came from waving a mic past a speaker ([Mental Floss](https://www.mentalfloss.com/article/72003/meet-man-who-gave-lightsaber-its-hum) [S]).
- **Steal:** never lay diegetic music or a phone voice clean: `highpass=f=300,lowpass=f=3400` for a phone; short `aecho` and −6 dB for a speaker next door. When LTX foley sounds synthetic, blend two real recordings rather than EQ-ing one.

### B11. Foley (Gary Hecker, John Roesch): ADR-clean dialogue needs cloth to sound real
- **What they say.** Foley is footsteps, then props, then movement (cloth). Hecker: "Whatever the character's doing, you have to move the cloth to match". ADR lines sit alone with no production sound, so Foley has to make them feel real ([No Film School](https://nofilmschool.com/foley-101-master-foley-artist-gary-hecker) [S]; [Inverse, Roesch](https://inverse.com/entertainment/the-killer-foley-artist-john-roesch-interview) [S]).
- **Steal:** our Kokoro lines **are** ADR, so they sound pasted on. Under every on-screen spoken line, lay a cloth/movement pass at −18 to −24 dB relative to the voice, timed to visible gestures, plus continuous room tone. Without it, TTS sounds like a voice-over.


### B12. *Mrs. Maisel* editors: stay in the move
- They don't cut out of a designed camera move; they cut to coverage when bodies stop, and take the faster of two equal takes ([Frame.io](https://blog.frame.io/2019/09/16/marvelous-mrs-maisel-editors/) [S]). **Steal:** our zoompan push-ins are designed moves, so never cut mid-push.

---

## Part C: Subtitles, loudness and short-form evidence

- **Netflix subtitle timing** ([timing guidelines](https://partnerhelp.netflixstudios.com/hc/en-us/articles/360051554394-Timed-Text-Style-Guide-Subtitle-Timing-Guidelines) [P]):
  - Start on the first audio frame (±1–2 frames).
  - If no subtitle follows, end at least 0.5 s after the audio.
  - Any gap of 3–11 frames (at 24 fps) closes to a 2-frame gap.
  - If dialogue starts within 0.5 s after a cut, start the subtitle on the cut.
  - If a subtitle ends within 0.5 s before a cut, extend it to 2 frames before the cut.
- **Netflix English (US) style guide** ([style guide](https://partnerhelp.netflixstudios.com/hc/en-us/articles/217350977-English-USA-Timed-Text-Style-Guide) [P]): 42 characters per line, 2 lines, 20 cps for adults, bottom-heavy line breaks, a hyphen per speaker for dual speakers, and an ellipsis for pauses of 2 s or more.
- **Comedy subtitle rule (my inference from the BBC's "retaining humour" exception, [S](https://clevercast.com/bbc-subtitling-guidelines)):** a subtitle must never show the punchline before it is spoken. Make the punchline its own event, starting on its first audio frame, even if the setup event then runs short.
- **Sound-off viewing.** 69% of US consumers watch video with sound off in public, and 25% in private (Verizon Media/Publicis 2019, n≈5,616) ([3Play](https://www.3playmedia.com/blog/verizon-media-and-publicis-media-find-viewers-want-captions/) [S]). Every joke must survive on subtitles + picture. Check how each audio-only gag (a sound effect, a music cut) reads when muted, and caption it in SDH style if needed, e.g. `[music stops]`.
- **Loudness.** No platform publishes a Reels/TikTok target; "−14 LUFS int, −1 dBTP" is vendor consensus ([cutscore](https://cutscore.io/blog/loudness-for-instagram-reels) [W]; [Critical Listening Lab](https://www.criticallisteninglab.com/en/learn/loudness/social-media) [W]), and one vendor says TikTok doesn't normalise at all. AES TD1008 (2021) is the real streaming standard, about −16 LUFS for music ([Production Advice](https://productionadvice.co.uk/td1008/) [S]). Netflix long-form anchors **dialogue** at −27 LKFS dialogue-gated ±2 LU, −2 dBTP ([mix spec](https://backlothelp.netflix.com/hc/en-us/articles/360001794307-Netflix-Sound-Mix-Specifications-Best-Practices-v1-5) [P]): anchor on dialogue, not the music peak. **Verify:** upload a private test, download it, run `ffmpeg -i dl.mp4 -af ebur128 -f null -`.
- **Dialogue over background.** Listeners rated intelligibility and quality better at more favourable dialogue-to-background ratios; +7 and +12 dB were tested ([JSLHR 2026](https://pubs.asha.org/doi/10.1044/2026_JSLHR-25-00127) [P, abstract only]). The UK DPP guidance cited in [arXiv 2305.19100](https://arxiv.org/pdf/2305.19100) asks for at least 4 LU separation [S]. Phones and outdoor listening argue for the upper end.
- **Short-form attention.** YouTube's only official Shorts hook metric is "Viewed (vs. swiped away)", with no published benchmarks ([YouTube Help](https://support.google.com/youtube/answer/12220281) [P]). TikTok: ~50% of an ad's impact in the first 2 s, ~90% of recall by 6 s ([TikTok](https://ads.tiktok.com/business/en-US/blog/resonance-key-factor-ad-effectiveness) [W: ads]). Facebook/Nielsen (~2016): up to 47% of mobile video value in 3 s ([Marketing Dive](https://www.marketingdive.com/news/facebook-offers-tips-for-converting-tv-ads-to-mobile/448510/) [W: old, self-interested]). No public retention curves exist for narrative micro-films; "hook in 2 s" is an ad-derived prior, not a law.

---

## Part D: Numbers table

| Item | Value | 24 fps (30 fps) | Source |
|---|---|---|---|
| Cut before a blink | 1–2 frames before | 1–2 f | Murch, AOTC [P] |
| Double-take cut | just after the blink | +1–2 f | Murch, AOTC [P] |
| Natural turn gap | ~0–200 ms | 0–5 f (0–6) | Stivers 2009; Levinson [P] |
| "Something's wrong" gap = comic beat | ≥ ~700 ms | ≥17 f (21) | Kendrick & Torreira 2015 [P]; beat use is inference |
| Synced foley sources at once | ≤2 (2.5 rule) | — | Murch [P] |
| Max distinct sound layers | 5, spread encoded→embodied | — | Murch [P] |
| Music-out before a punchline | abrupt, before the line | ~8–12 f (10–15) of room tone, my estimate | *Hacks*/Tachdjian [P]; number is inference |
| Music hard-out fade | ≤2 f | ≤2 f | inference from A4/B2 |
| Feature ASL (2005) | 3–4 s | 72–96 f | Cutting et al. [P/S] |
| Subtitle min duration | 20 frames | 20 f (25) | Netflix [P] |
| Subtitle max duration | 7 s | 168 f (210) | Netflix supplementals [P] |
| Subtitle gap | min 2 f; close gaps of 3–11 f to 2 f | 2 f (2) | Netflix [P] |
| Snap subtitle to cut | if within 0.5 s | 12 f (15) | Netflix [P] |
| Subtitle tail after audio | ≥0.5 s if nothing follows | 12 f (15) | Netflix [P] |
| Chars per line / lines | 42 / 2 (16:9). We wrap at 26 for 9:16 | — | Netflix [P]; our rule |
| Reading speed | 20 cps adult (Netflix); 160–180 wpm (BBC) | — | Netflix [P]; BBC via Clevercast [S] |
| Delivery loudness | −14 LUFS int, −1 dBTP | — | vendor consensus [W] |
| Dialogue vs background | ≥ +7 to +12 dB; min 4 LU | — | JSLHR 2026 [P]; DPP via arXiv [S] |
| Sound-off public viewing | 69% | — | Verizon/Publicis 2019 [S] |
| Ad impact front-load | ~50% in 2 s; ~90% recall by 6 s | — | TikTok [W] |

---

## Part E: Edit/sound review checklist (run on every cut before showing the user)

**Picture**
1. **Blink audit (manual).** No cut lands on a half-closed-eye frame. Speaker out-points sit 1–2 f before a blink, and the surprise reaction cuts 1–2 f after one. (A1)
2. **Context-before-face.** Each reaction shot is directly preceded by the shot that defines its meaning, with no insert between them. The reaction clip has a visible micro-action. (A5)
3. **Seams hidden or shown on purpose.** Cuts between angles that might reveal AI drift land on motion onset. The smash cut has no motion match and a size jump. (A8)
4. **Shot-length variance.** Short shots and long holds come in runs. The longest hold is the reaction or the button. No cut falls mid push-in. (A9, B12)
5. **The button is last.** Nothing follows the biggest laugh except a ≤1 s hold. Make three tail variants (+0/+8/+16 f) and pick one by watching. (B2, B3)

**Dialogue**

6. **Gap map.** Print every inter-line gap. Each is either ≤0.2 s (flow), ≥0.7 s (intended beat, covered by a reaction picture), or overlapped. Nothing sits at 0.3–0.6 s by accident. (A7)
7. **TTS isn't naked (manual: cut.py lays the room bed only; add cloth/movement foley yourself).** Every on-screen line has room tone plus a cloth/movement layer under it. Off-screen and phone lines are worldized (band-limited and spaced). (B10, B11)
8. **No speech under speech.** No background TV or radio voices under any line. (A3)

**Sound and music**

9. **Layer count.** At no moment more than 3 layers in a dialogue short (5 is the absolute ceiling). At most 2 synced foley sources. (A2, A3)
10. **Music map.** The cue enters on the shot marked `"music": "in"` and hard-outs on `"music": "cut"`; `cut.py` refuses to run if the file is missing or shorter than the span. The swell was generated before the picture cut, and slow-mo shots sit on bar lines with no `atempo` (`music-and-delivery.md`). (B5, B7)
11. **The music-out joke.** Music stops on the reaction's first frame, or about 0.3–0.5 s before the punchline line, with a fade of ≤2 f. The rain bed is audible underneath at its normal level, never digital zero. (A4, B2)
12. **Bridges mean connection.** Location changes are dead audio cuts unless the joke links the spaces. There is at most one sound bridge per film. (B1)
13. **One "wrong" sound in the epic beat**, not literal foley. An approaching sound escalates in timbre, not just in level. (B6, B9)
14. **Wordless/landscape films:** at least one "listening" shot, with the cut to the sound source motivated by the sound. Score drafted from a 3-sentence fable before the cut. (A10, B8)

**Subtitles and delivery**

15. **Netflix timing pass:** min 20 f, 2-frame gaps, gaps of 3–11 f closed, snapped to cuts within 12 f, tail ≥0.5 s. The punchline is its own event, appearing on its first audio frame. (C)
16. **Mute test:** watch muted. Each sound-only gag is captioned (`[music stops]`) or works visually anyway. (C)
17. **Loudness and files:** `out/episode.srt` exists next to the video; `ebur128` reports −14 ±1 LUFS integrated, ≤−1 dBTP, and dialogue sits at least 7 dB above the music/bed in short-term loudness during lines. (C)
