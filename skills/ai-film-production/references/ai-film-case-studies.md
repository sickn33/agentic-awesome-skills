# AI film case studies and practices (researched Dec 2026)

What working AI filmmakers actually did, with numbers where they published them, mapped onto the skill's local pipeline (FLUX Kontext q8 via mflux, LTX-2.5 22B MLX, Kokoro, ACE-Step, ArcFace, ffmpeg) on a 24 GB Apple Silicon Mac. Each **Steal** line gives the generic lesson first; examples name the FLAT 4B sitcom (`examples/flat4b/`) or a landscape micro-film.

Source flags: **[vendor]** = the tool maker's own page or marketing. **[weak]** = a single blog, SEO page or unverified secondary source. **[local]** = checked on the test machine (a 24 GB Apple Silicon Mac) against mflux 0.25.0 and a local checkout of [ltx-2-mlx](https://github.com/dgrauet/ltx-2-mlx).

---

## 0. The numbers that matter most

| Project | Generated vs used | Time / team | Source |
|---|---|---|---|
| Air Head (Shy Kids, Sora) | about **300:1** footage to final, ~90 s final | 3 people, 1.5–2 weeks | [fxguide](https://www.fxguide.com/?p=410279) |
| The Hardest Part (Paul Trillo, Sora) | **~700 clips → 55–56 used** | ~6 weeks, mostly editing | [No Film School](https://nofilmschool.com/ai-music-video) |
| Kalshi NBA Finals ad (PJ Accetturo, Veo 3) | **300–400 generations → 15 usable clips** | 1 person, 2–3 days, under $2k in generation cost | [NPR](https://www.npr.org/2025/06/23/nx-s1-5432712/ai-video-ad-kalshi-advertising-nba-finals), [PetaPixel](https://petapixel.com/2025/06/12/the-most-unhinged-ai-generated-gambling-ad-ran-during-the-nba-finals) |
| Coca-Cola "Holidays Are Coming" 2025 | **70,000+ clips** in 30 days by five specialists (the ad's own claim) | still shipped trucks with extra wheels | [NBC](https://www.nbcnews.com/news/amp/rcna180665) |
| House of David S2 (Amazon) | **350–400 AI shots** (S1: ~70) | 10–15 chained tools | [TheWrap](https://www.thewrap.com/house-of-david-season-2-showrunner-pro-ai-shots/) |

**What this means for us:** professionals keep one clip for every 13–27 generations, and Shy Kids kept about 1 frame in 300. Our Kontext edit costs 6–16 min and an LTX clip several minutes, so we can't afford those ratios at the video stage. The only way to afford them is to reject at the **keyframe** stage (cheap) and to cut keyframe cost (see FLUX.2 klein, §3.2 Route A).

---

## 1. Case studies

### Air Head: Shy Kids (Toronto), Sora, 2024
- **Workflow:** They worked like a documentary edit. They generated 20 s clips at 480p for speed, often used only 2–3 s of each, then upscaled outside Sora with Topaz ([fxguide](https://www.fxguide.com/?p=410279), [No Film School](https://nofilmschool.com/sora-ai-filmmaker-interview)). Each render took 10–20 min.
- **Failures and fixes:**
  - The balloon changed colour between generations even with the same prompt. They fixed it with roto and a recolour in After Effects, not by regenerating.
  - Faces kept appearing on the balloon, and strings ran down the shirt. Both were painted out.
  - Many clips came back in slow motion nobody asked for, at **50–75 % speed**. They retimed them to real time.
  - Sora wouldn't do a pan from the jeans up to the head. They rendered a **portrait frame and panned it in post**.
  - Camera terms worked "six out of 10 times". The keyword "35mm" was what held the look consistent.
- **Finishing:** a full grade plus a custom filmic layer with **grain and flicker**, and stabilisation.
- **Quote (Cederberg):** "it really was just a lot like documentary editing." ([NFS](https://nofilmschool.com/sora-ai-filmmaker-interview))
- **Steal for our pipeline:** do camera moves by panning across a taller or wider render in post. Fix colour and wardrobe drift with a grade or a Kontext edit instead of re-rendering. Budget for retiming because LTX also drifts into slow motion. Generate longer than needed and cut 2–3 s from the best part.

### The Hardest Part: Paul Trillo for Washed Out, Sora, 2024
- **Workflow:** ~700 generations, 55–56 used. Each render took 15–60 min, about six weeks in total, and most of it went into the edit ([NFS](https://nofilmschool.com/ai-music-video)). Clips were mostly ~20 s, about 230 min of source material ([fxguide](https://www.fxguide.com/?p=419437)).
- **Design choice:** he built the whole film around the one thing the model did well: endless high-speed zooms and dollies through time. One continuous move hides the lack of character consistency because no two shots of the same face are ever compared.
- **Failures:** early outputs looked like a video game or 1990s stock 3D, and motion fell apart after a few frames. The tool couldn't do dialogue.
- **Steal for our pipeline:** design sequences where no shot has to match another shot of the same face (continuous travel, landscapes, POV, hands) and save face continuity for the shots that need it. *Example (landscape micro-film):* a walk told in travel, POV and hands, with one face shot at the turn.

### Kalshi NBA Finals ad: PJ Accetturo, Veo 3, 2025
- **Workflow:** He wrote a rough script with LLMs. Gemini then turned it into a shot list and **wrote prompts five at a time**, and each prompt **re-described the whole scene and character** because Veo carries no context between shots. Then 300–400 generations, 15 kept, and an ordinary edit ([NPR](https://www.npr.org/2025/06/23/nx-s1-5432712/ai-video-ad-kalshi-advertising-nba-finals)). The cost claim ("95 % cheaper") is his own and nobody checked it independently.
- **Design choice:** absurd, fast-cut comedy with a different character in every shot, so there's **no recurring face to keep consistent**.
- **Steal for our pipeline:** this confirms our `bible.json` → compiled prompts approach: every prompt stands alone. For one-off gags or cold opens, use one-shot characters and leave the regulars out (in the FLAT 4B example, the three flatmates).

### Ancestra: Eliza McNitt, Primordial Soup × Google DeepMind (Veo), Tribeca 2025
- **Workflow ([Google, maker's own](https://blog.google/technology/google-deepmind/ancestra-behind-the-scenes/)):**
  - **Newborn:** Gemini described the photos McNitt's father took on the day she was born, those descriptions became Imagen/Veo prompts, and an **Imagen model fine-tuned on reference images** held the art style. Imagen stills were then animated with Veo image-to-video.
  - **Camera moves:** they built a **3D human body, recorded a draft camera move through it**, and had Veo follow that motion. For a recurring motif they supplied reference videos to match.
  - **Birth scene:** they used "add object" to generate a baby **into live-action plates** and leave the rest of the frame alone, then finished with traditional VFX and a grade to match the live action.
  - Team of 200+.
- **Quote:** "Veo is another lens through which I get to imagine the universe around me."
- **Steal for our pipeline:** (1) fine-tune for **style and identity**, not just prompt. (2) Drive camera moves from a **reference motion video** instead of text: our `ltx-2-mlx ic-lora --video-conditioning depth.mp4` is the local version of this. (3) Generate the face into an approved plate and leave the background untouched, which is what we already do with Kontext composites.

### House of David S1–S2: Jon Erwin / Wonder Project, Amazon, 2025–26
- **Workflow:** treated as a "digital second unit" running in parallel with principal photography. Real actors are shot with a real camera, and AI builds the **environments and battles** ("puppetry"). Erwin chained image generators, upscalers and video generators, 10–15 tools in all. There were 350–400 AI shots in S2 ([TheWrap](https://www.thewrap.com/house-of-david-season-2-showrunner-pro-ai-shots/); [Runway customer page](https://runway.com/customers/how-house-of-david-used-runway-to-become-amazons-latest-hit-series) **[vendor]**).
- **Point:** in the highest-budget use, the faces are not AI. AI does wides, crowds and locations.
- **Steal for our pipeline:** let AI carry the establishing shots, wides and inserts. Spend face-consistency effort only on singles.

### My Friend Zeph and Promise Studios: Dave Clark
- **Workflow:** actors were shot on set and blue screen with AI backgrounds, colour-matched to the live action. They worked across bit depths (8-bit generated vs 16-bit camera). He picks models shot by shot inside Adobe Firefly. Nano Banana de-aged the lead from her childhood photos, with her permission ([NFS](https://nofilmschool.com/dave-clark-interview-adobe-max)). Clark calls long-form character consistency "a real challenge". An unverified secondary report says Promise trains **per-character models from hand-drawn art and separates characters and backgrounds into layers** ([weak](https://book.st-hakky.com/en/news/dave-clark-ai-studio-hollywood-movie-rel)).
- **Steal for our pipeline:** keep characters and background as **separate layers**: approved background plate plus character composite. Don't regenerate the whole frame.

### Runway AI Film Festival winners (2024–2026)
- **2024 Grand Prix, "Get Me Out" (Daniel Antebi):** shot as live action on an ARRI Alexa Mini. Luma captured 3D environments, Runway Gen-1 did video-to-video, and ComfyUI made the "second self". He leaned into hallucination and repetition instead of hiding it ([Variety](https://variety.com/vip/runway-ai-film-festival-1235993270), [VentureBeat](https://venturebeat.com/ai/runways-la-film-festival-marked-an-inflection-point-for-ai-movies)).
- **2025 Grand Prix, "Total Pixel Space" (Jacob Adler):** an essay film about the space of all possible images. The judges, including Korine and Noé, rewarded the concept more than the realism ([AP via NY1](https://ny1.com/nyc/all-boroughs/ap-top-news/2025/06/06/film-festival-showcases-what-artificial-intelligence-can-do-on-the-big-screen)).
- **2026 Grand Prix, "A Face Only a Mother Could Love" (Robert Gaudette, no film training):** a 7:50 Paris drama. He built scenes of 30 s or more by **running large numbers of generations until the shots matched** ([aifilmcontests](https://aifilmcontests.com/topics/ai-film-festival-winners-2026) **[weak]**; [Fast Company](https://www.fastcompany.com/91565229/runway-ai-film-festival) was paywalled).
- **Pattern:** winners either make the AI-ness part of the theme (2024, 2025) or pay for continuity with sheer volume (2026). Nobody won on photoreal faces alone.

### Chinese and US AI micro-dramas (2025–26)
- **Scale:** ~470 AI short dramas a day in China in January 2026 (DataEye). Teams of about 10: producers, writers, "AI directors" and "**AI asset curators**" who turn scripts into prompts and **generate reference images of characters, costumes and scenes** for the video models (Nano Banana, Seedance, Kling) ([MIT Tech Review](https://www.technologyreview.com/2026/05/15/1137326/chinese-short-dramas-ai/)). Cost is said to be 80–90 % lower and turnaround under a month. Writers report "sacrificing narrative logic for shock value".
- **US/EU:** Dashverse (~700 staff) estimates $20–30k per hour of AI content vs $150k live action. DashReels reports **68 % retention** on AI content, and Holywater says retention is "really similar" to live action ([TheWrap](https://www.thewrap.com/media-platforms/tv/ai-generated-microdramas-could-be-the-future-of-mobile-entertainment/)). All of these figures are **self-reported**. Holywater uses AI series to **test hooks and characters, then remakes the winners in live action**.
- **Hands-on test:** TheWrap made a four-episode "Off Campus" micro-drama for ~$150 in four days: 146 clips of 10–15 s from 300–400-word prompts. Its verdict was wooden acting, "intense staring", and **furniture and walls shifting or disappearing** between shots ([TheWrap](https://www.thewrap.com/industry-news/tech/off-campus-ai-microdrama-see-the-results-storeel/)). Those are exactly our failure modes.
- **Steal for our pipeline:** a per-character **reference sheet set** (front, three-quarter, profile, each outfit) plus a **per-location plate set**, curated as assets before any shot is prompted. Staring and furniture drift are the known failures at production scale: audit for them first.

### The Frost: Waymark, 2023 (historical baseline)
DALL-E 2 stills animated with D-ID (blinks and lips). The team gave up on photographic accuracy and "leaned into the weirdness". Their stated problems were emotion in faces and consistent facial features ([MIT Tech Review](https://www.technologyreview.com/2023/06/01/1073858/surreal-ai-generative-video-changing-film/)). Those two problems are still the hard ones three years later.

### Critterz (OpenAI-backed feature, Vertigo Films / Native Foreign)
The target was under $30M and nine months, for Cannes 2026. Human voice cast and human sketches feed the OpenAI image and video models, and the human input is partly how they argue for copyright eligibility ([TechRadar](https://www.techradar.com/streaming/entertainment/this-new-openai-backed-movie-has-a-budget-of-just-usd30-million-but-will-it-prove-ai-can-make-movies-hollywood-cant), [Cartoon Brew](https://www.cartoonbrew.com/feature-film/critterz-ai-feature-openai-cannes-254237.html)). No technical breakdown has been published. Stylised animal characters avoid the uncanny human-face problem, as Coca-Cola's 2025 ad also did by switching to animals.

**Not found:** published breakdowns from Toonstar, Curious Refuge students, or Hashem Al-Ghaili with workflow numbers. Searches returned only generic or vendor material, so they aren't cited here.

---

## 2. Techniques: problem → practice → evidence → local how-to

### 2.1 Face and identity drift
- **What practitioners do:**
  - Fine-tune for identity or style (Ancestra's fine-tuned Imagen; Promise's per-character models).
  - Curate reference assets (Chinese "asset curators").
  - Fix drift in compositing rather than regenerating (Air Head).
  - Keep real faces and generate everything else (House of David, Zeph).
- **Evidence on Kontext itself:**
  - The Kontext paper measures identity across successive edits with **AuraFace cosine similarity**.
  - It admits "excessive multi-turn editing can introduce visual artifacts" and that it "occasionally fails to follow instructions". Its Fig. 15 shows **identity loss from a slightly modified prompt** and an object move being ignored (it added foam instead of moving the mug).
  - **Kontext [dev] was trained on single context images only.** Multi-reference is listed as future work ([arXiv 2506.15742](https://arxiv.org/html/2506.15742)).
- **Local how-to:**
  - **Chain at most 3 single-change passes from an approved frame; re-score ArcFace after each; if the score drops by more than 0.05, restart from the approved source.** The paper sees artifacts by about the sixth edit, so 3 keeps a margin.
  - Because Kontext dev takes one reference, compose multi-character frames by **pasting approved face crops into the base** first. That's our current method and the paper supports it.
  - For a native multi-reference edit, use **FLUX.2 klein** (§3.2 Route A).

### 2.2 Kontext ignores pose changes or invents people
- **Evidence:** the paper's own failure cases are ignored instructions and objects added instead of moved ([arXiv](https://arxiv.org/html/2506.15742)). Its examples make **one change per turn**, name the target and the attribute, and state what to preserve.
- **Local how-to:** one action per edit, phrased as the visible end state ("her right hand rests on the mug handle"), never as a motion. Add an explicit preservation clause ("keep face, hair, lighting and framing unchanged"). If the pose is ignored twice, **build the pose as a rough paste-up** (move the arm crop in an image editor) and ask Kontext only to "blend and relight". Kontext is far better at cleanup than at re-posing. A trained **edit LoRA** is the structural fix (§3), but it doesn't run locally on FLUX.1.

### 2.3 Characters looking into the lens
- **Evidence:** mostly vendor and blog advice: state each character's gaze target as a **screen direction** ("eyes on the kettle, screen-left") in every shot prompt, and keep motion low to stop pupils drifting ([Higgsfield](https://higgsfield.ai/blog/ai-video-prompt-mistakes) **[vendor]**, [Hailuo field notes](https://hailuoai.video/knowledge/predictable-eye-line-framing-multi-angle-character-scenes) **[vendor]**, [HackerNoon](https://hackernoon.com/ai-video-generation-forgets-where-the-camera-was-heres-the-screen-direction-workflow-that-fixes-it) **[weak]**). TheWrap's test named "intense staring" as a top tell of AI drama.
- **Local how-to:**
  - Make the **keyframe** carry the eyeline: a three-quarter face with the eyes already on the target.
  - Name the target object or person and its screen side in the LTX prompt.
  - Keep "looking at the camera" in the negative.
  - Pin the last frame on dialogue shots.
  - If one clip stares, use `ltx-2-mlx retake --start --end` to regenerate only the bad span instead of the whole clip **[local]**.

### 2.4 Two faces in a lip-sync clip: the wrong mouth moves
- **Evidence:** the NeurIPS 2025 MultiTalk paper names this exact failure "**incorrect binding between the audio and the person**". Standard audio cross-attention has no notion of which face a voice belongs to. They fixed it architecturally (Label-RoPE ties each audio stream to one person's region) ([arXiv 2505.22647](https://arxiv.org/abs/2505.22647)), so prompting cannot reliably fix it in single-stream models like LTX. Community LTX-2.3 advice is one visible speaker, "no second speaker", transcript quoted in the prompt ("He says: '…'"), verified TTS audio muxed back in, and a dedicated lip-sync tool when mouths are weak ([HF forum](https://discuss.huggingface.co/t/ltx-2-3-problem-with-dialogs/176649)). Another guide recommends rendering character A, then B, and cutting between them ([ltx-23.org](https://ltx-23.org/blog/social-viral-platforms) **[weak]**).
- **Local how-to, in order of reliability:**
  1. Single speaker per clip, with listeners off-frame or with a mug at their lips (current rule).
  2. If a two-shot must have dialogue: render the two-shot **silent** (both listening), then lip-sync **only the speaker's face crop** with **MuseTalk 1.5 MLX**. It's a 256² face inpainter with paste-back, MIT licensed, ~34 face-frames/s and ~7 GB peak on Apple Silicon ([mlx-community card](https://huggingface.co/mlx-community/MuseTalk-1.5-q8)). You choose the face by choosing the crop, so the binding problem disappears. (Face detection and paste-back come from upstream MuseTalk's CPU preprocessing. Untested here.)
  3. `ltx-2-mlx generate --segment` (Prompt Relay) gates local prompts to timeline slices **[local]**. Try "A speaks / B listens" segments, but treat it as an experiment because it doesn't fix binding.
  4. Cut away: play the line over the listener's reaction, which is cheaper and often funnier.
- **Not possible locally:** LTX `lipdub` on 2.5 needs a Dub-It LoRA that isn't published yet **[local README]**. Hedra, sync.so and other cloud lip-sync services are paid and remote.

### 2.5 Background and set continuity
- **Practice:** separate layers (Clark, Promise). Real or approved plates with generated inserts (Ancestra add-object, House of David). Camera moves from a 3D previz (Ancestra). Failures when this is skipped: Coca-Cola's trucks with extra wheels ([NBC](https://www.nbcnews.com/news/amp/rcna180665)) and TheWrap's walls disappearing.
- **Local how-to:**
  - One **plate per reverse angle** per location (empty set, correct wall, correct light), stored in the bible. Every keyframe is the plate plus character composites, and Kontext is asked only to blend and relight.
  - For moving shots, make a **depth or edge video** of the plate (mflux ships **Depth Pro** for depth maps **[local]**; animate a 2.5D push with ffmpeg) and feed it to `ltx-2-mlx ic-lora --video-conditioning depth.mp4`. This is the docs' Union Control approach, which adds conditioning **frame by frame** for stable structure and is ~4× faster than two-stage **[local docs/reference/cli.md]**.

### 2.6 Camera moves warp faces
- **Practice:** Air Head panned in post. Ancestra drove moves from recorded 3D camera paths. Trillo chose moves with no recurring faces.
- **Local how-to:** keep the current rule (locked-off generation, moves in post). For a real parallax move, use IC-LoRA depth conditioning from a plate rather than a text prompt. For pans and tilts, render taller (or outpaint the keyframe) and crop-pan in ffmpeg, as Shy Kids did.

### 2.7 Upscale, retime, grain, grade
- **Practice:**
  - Air Head: 480p → Topaz, clips retimed from 50–75 % speed, custom grain and flicker, full grade ([fxguide](https://www.fxguide.com/?p=410279)).
  - Ancestra: graded and VFX-matched to live action.
  - Clark: matching bit depth and colour between generated and camera footage.
  - A common recipe is **upscale raw → grade → softening plus grain last**, with grain at low opacity because "visible grain reads as an effect, low-opacity grain reads as film" ([invideo](https://invideo.io/blog/luts-film-grain-ai-video/) **[vendor; sells upscaling]**).
- **Local how-to:**
  - LTX's own two-stage upscaler, or a gated pixel-upscaler IC-LoRA **[local README]**.
  - **SeedVR2** in mflux is image-only (`mflux-upscale-seedvr2`), so running it per frame on video risks flicker: use it for keyframes only.
  - Retime with ffmpeg `setpts` (speed up slow-mo drift) or `minterpolate`.
  - Grain with ffmpeg `noise=alls=6:allf=t+u` after the grade. One grade and one grain pass across **all** clips is what unifies footage from different seeds.

---

## 3. Character LoRA on mflux: the facts before we plan it

### 3.1 The blocker found on this machine
- **mflux 0.25.0 (installed) cannot train FLUX.1.**
  - `runner.py` raises `ValueError("Flux1 training is no longer supported.")` for `dev`, `dev-kontext` and other FLUX.1 models.
  - **`mflux-train --dry-run` still prints "Training config validated."** for `"model": "dev"`, so a dry run doesn't prove anything.
  - FLUX.1 DreamBooth code exists up to **v0.15.5** and is gone from **v0.16.0** onward, checked against the tags of [mflux-community/mflux](https://github.com/mflux-community/mflux) **[local + repo]**.
  - Edit-pair training (`*_in.png` / `*_out.png`) is supported **only for FLUX.2-klein-base** (4B/9B).
- **FLUX.1 dev LoRA → Kontext dev:**
  - `mflux-generate-kontext` accepts `--lora PATH SCALE` **[local]**, and Kontext-specific LoRAs are trained on image pairs ([fal](https://blog.fal.ai/announcing-flux-1-kontext-dev-inference-training/) **[vendor]**).
  - I found **no source that tests whether a FLUX.1-dev character LoRA keeps identity when loaded on Kontext dev**. One model card warns that dev-trained LoRAs can behave badly because of guidance distillation ([Flux-Dev2Pro](https://huggingface.co/ashen0209/Flux-Dev2Pro)).
  - Treat it as an experiment: A/B the same edit with and without the LoRA, scored by ArcFace.

### 3.2 Two workable routes

**Route A: FLUX.2 klein (recommended to test first).**
- **What it gives us:**
  - Native **multi-reference editing** (`mflux-generate-flux2-edit --image-paths face.png plate.png`), which Kontext dev lacks.
  - 4 steps, about **20–27 s per 1024² image** on an M4 Pro 64 GB (bf16). Klein-4B weights are 8.6 GB at q8 **[local flux2 README]**.
  - That's roughly 20–40× faster than our Kontext edits, which is what makes pro-style generation ratios (§0) affordable.
  - LoRAs train on `flux2-klein-base-4b` and are used on the distilled `flux2-klein-4b`.
- **Memory warning:** the README says edit training needs `"gradient_checkpointing": true` plus `"quantize": 8` to fit **32–36 GB**. On 24 GB, try the txt2img character LoRA first at `max_resolution` 512 with `low_ram: true`, and watch memory: the old docs warn the Mac "might freeze completely and crash".
- **Config skeleton** (fields and module paths from mflux's own example):
  ```json
  { "model": "flux2-klein-base-4b", "data": "images/", "seed": 42,
    "steps": 40, "guidance": 1.0, "quantize": 8, "low_ram": true,
    "gradient_checkpointing": true, "max_resolution": 512,
    "training_loop": { "num_epochs": 70, "batch_size": 1, "timestep_low": 25, "timestep_high": 40 },
    "optimizer": { "name": "AdamW", "learning_rate": 1e-4 },
    "checkpoint": { "output_path": "train_maya", "save_frequency": 100 },
    "monitoring": { "plot_frequency": 20, "generate_image_frequency": 100 },
    "lora_layers": { "targets": [ /* copy the transformer_blocks + single_transformer_blocks list
      from mflux/models/flux2/README.md, rank 16 */ ] } }
  ```
  Then run `uvx --from mflux mflux-train --config train_maya.json`. The dataset is `01.png` + `01.txt` pairs plus `preview_1.txt` prompts for the periodic preview images.

**Route B: pin `mflux==0.15.5` and train FLUX.1 dev.**
- The old example used 5 images, `"quantize": 4`, 512×512, `num_epochs` 100, AdamW at 1e-4, and **rank 4 on `single_transformer_blocks` 0–38 only** (`proj_out, proj_mlp, attn.to_q/k/v`) ([v0.15.5 example](https://github.com/mflux-community/mflux/tree/v.0.15.5/src/mflux/models/flux/variants/dreambooth/_example)).
- The docs say that setup let a **32 GB M1 Pro** finish, "can take up to several hours", and only the transformer is trained ([v0.9.6 README](https://raw.githubusercontent.com/mflux-community/mflux/v.0.9.6/README.md)).
- On 24 GB, keep q4, rank 4, single blocks only, and close LTX.
- Command: `uvx --from mflux==0.15.5 mflux-train --train-config train.json`. The old flag name is `--train-config`.

### 3.3 Dataset and caption practice (works for either route)
- **Size:** 15–25 images. BFL's official klein example used 27 images and lists 20–40 as optimal, and for characters 10–15 images at **800–1200 steps** ([BFL docs](https://docs.bfl.ai/flux_2/flux2_klein_training_example)). Community figures range from 800 to 2500 steps ([Civitai](https://developer.civitai.com/orchestration/recipes/training-flux1) **[weak]**).
- **Variety:** mix angles (front, both three-quarters, profile), expressions (including mid-speech), lighting and outfits. Use **our approved keyframes and crops (ArcFace ≥ 0.6 vs the sheet)** and never near-duplicates.
- **Captions:** one unique trigger token ("mayaxr woman") plus a description of **everything that varies** (pose, expression, clothing, light, background). Leave out the fixed identity features so they bind to the token. BFL's example captions describe content only, never style.
- **Steps:** in mflux, steps = images × `num_epochs` at batch 1. For 20 images, 60–75 epochs is about 1200–1500 steps. BFL picked the **1500-step checkpoint out of 3000** as best.
- **Checkpoints and selection:** save every ~100 steps. **Choose the checkpoint by ArcFace on held-out prompts** (new location, new outfit), not by the final step. Overfitting looks like strong identity with every scene looking the same ([LTX guide](https://ltx.io/blog/how-to-train-a-character-lora)).
- **Two-shots:** with two LoRA characters in one frame, likenesses tend to bleed into each other. Generate singles with the LoRA and composite two-shots as we do now.

### 3.4 Video-model character LoRA (LTX): not possible on this Mac
- The official LTX trainer is Linux/CUDA only: an 80 GB GPU, or 32 GB with the low-VRAM config. Start at rank 32, 2000 steps and lr 1e-4, then raise to rank 64–128 and ~3000 steps if identity is weak. Validate with first-frame conditioning ([LTX](https://ltx.io/blog/how-to-train-a-character-lora) **[vendor]**).
- Our `ltx-2-mlx train` exists, but `--low-ram` "fits the dev model on **64 GB**" **[local docs]**.
- Rent a GPU or keep identity in the keyframes.

---

## 4. Audience and platform

- **Instagram labels (2 Dec 2026):**
  - Realistic AI content that could pass as authentic must carry the AI label.
  - **Unlabelled realistic AI posts can be made ineligible for recommendation to new audiences**, and repeat offenders lose recommendations for the whole profile. Labelled posts keep full reach. Clearly stylised work (cartoons, digital art) is exempt ([TechCrunch](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/)).
  - Meta detects AI through C2PA/IPTC metadata plus creator disclosure ([Meta](https://transparency.meta.com/governance/tracking-impact/labeling-ai-content)).
  - **So label every photoreal reel.** Not labelling only costs reach.
- **Does disclosure hurt?** In a 479-person experiment, an AI disclosure on a short video **raised engagement intention but lowered perceived quality**. The quality penalty disappeared for viewers who think AI is capable (Chen, Wang & Hao, summarised by [The Decision Lab](https://thedecisionlab.com/the-science/this-video-was-made-by-ai)). A 900-person ad study found no drop from labels ([TV Tech](https://www.tvtechnology.com/insights/analysis/study-ai-labeling-does-not-hurt-video-ad-performance)), but it was co-run with an AI-video vendor, so weigh it accordingly.
- **What audiences reject:** in Luminate's 2025–26 US tracking, the most discomfort was with **synthetic performers replacing actors**, and net interest in AI-written films was negative and fell in every generation. AI **sound effects (+11), VFX (+10), animation (+7) and dubbing (+2)** were net positive ([Luminate](https://luminatedata.com/blog/u-s-consumers-are-most-uncomfortable-with-ai-actors-and-screenplays/)). Coca-Cola's 2025 ad was called "soulless" online, yet System1's testing found private audiences more forgiving than the comments ([NBC](https://www.nbcnews.com/news/amp/rcna180665)).
- **What reads as filmic, according to the makers:**
  1. Documentary-style editing: 2–3 s picked from long takes (Shy Kids).
  2. Building around what the model does well (Trillo's endless zoom).
  3. Real anchors such as real actors, real plates or real photos (House of David, Ancestra, Clark).
  4. One unifying grade with grain and flicker over everything (Air Head).
  5. Owning the strangeness instead of faking photoreal (The Frost, Antebi).
- **What reads as AI:**
  1. Wooden line delivery and "intense staring" (TheWrap).
  2. Drifting sets and props (TheWrap, Coca-Cola).
  3. Plastic, over-sharp skin ([invideo](https://invideo.io/faq/why-does-ai-generated-video-look-plasticky-or-fake-and/) **[vendor]**).
  4. Unrequested slow motion (Air Head).

**Implication (generic, illustrated by the FLAT 4B sitcom):** audiences mind synthetic *performers* most, and performance is the sitcom's whole product. So lean on reaction shots, off-screen lines, cutaways and timing, where AI weaknesses hide, and keep long frontal dialogue singles to a minimum. Stylisation (e.g., a graded, grainy, slightly illustrative look) also falls outside Instagram's photoreal label rule. That is a creative choice for the user, not a requirement.
