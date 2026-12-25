# Cinematography reference: sourced theory, DP case studies, vertical framing, AI translation

Built for short AI films: 9:16 by default (other aspects in `formats.md`), FLUX Kontext keyframes, LTX-2.5 clips ≤5 s, locked-off; moves, ramps and grade in post. Each **Apply** gives the generic rule first, then a worked example from FLAT 4B (a sitcom: 3 flatmates, rainy-night living room, practicals: floor lamp, string lights, candles, cool window rim; files in `examples/flat4b/`) or from a wordless landscape micro-film.

Source-quality tags: **[P]** primary (DP/director's own words in a trade or official outlet), **[S]** secondary journalism or analysis, **[W]** weak (SEO blog, gear or AI vendor, AI-assisted article). Quotes are under 25 words and were taken from fetched pages. Where no source was found, the gap is stated rather than filled.

---

## Part A: Theory, with the mechanics

### A1. Contrast and affinity drive intensity (Bruce Block)
- **Mechanism.** Block's book is built on one principle applied to seven visual components: space, line/shape, tone, colour, movement and rhythm. The more two shots or elements differ in a component, the more visually intense the result. The more alike they are, the calmer it is. Story intensity is then graphed, and visual intensity is designed to rise and fall with it. ([O'Reilly, *The Visual Story* ch. 2](https://www.oreilly.com/library/view/the-visual-story/9780240807799/009_9780080551692_chapter2.html) [P]; [UT Austin RTF course wiki](https://cloud.wikis.utexas.edu/wiki/spaces/rtf318/pages/80021989/Graphing+Visual+Structure) [S]; [Better Posters review](https://betterposters.blogspot.com/2022/07/review-visual-story.html?m=0) [S])
- **The non-obvious part.** Contrast only registers if affinity came first. A shot that is wide, warm and soft after six shots that were all wide, warm and soft carries no intensity. The value is in withholding.
- **Apply.** For each film, draw a 3-row intensity strip (tone, colour, shot size) against the beats; hold affinity through the setup and break one or two components on the turn. *Example (FLAT 4B sitcom):* setup beats get affinity: same warm-amber tone, mid shots, a 2:1-ish look. The punchline or turn gets contrast in one or two components only, for example the first hard cool-window rim on a face, or the first close-up. *Example (landscape micro-film):* hold affinity (cool, wide, static) for 15–20 s, then break exactly one component (the first warm sun-hit, or the first close shot) on the emotional beat.

### A2. Image size equals importance at that moment (Hitchcock)
- **Mechanism.** Hitchcock varied image size according to the emotional weight of the moment. Truffaut's *Rope* chapter discusses scaling the image to its "emotional importance within a given episode" (*Hitchcock/Truffaut*, Simon & Schuster, [publisher page](https://www.simonandschuster.com/books/Hitchcock/Francois-Truffaut/9780671604295) [P]; read via a secondary copy of the *Rope* chapter). The popular phrasing "size in frame ∝ importance" is a later paraphrase ([No Film School](https://nofilmschool.com/directing-lessons-from-alfred-hitchcock) [S]). Bordwell notes that the book covers technique "from image size to the expansion of time" ([davidbordwell.net](https://davidbordwell.net/blog/2015/06/12/truffauthitchcock-hitchcocktruffaut-and-the-big-reveal/) [S]).
- **Apply.** A prop that pays off later (phone, key, rent letter) gets one insert at frame-filling size before it matters, never at the moment it matters. The person whose reaction is the joke gets the bigger image, not the person speaking.

### A3. The close-up is a currency, and it inflates (Mascelli; van Hoytema)
- **Mechanism.** Mascelli's *Five C's* (camera angles, continuity, cutting, close-ups, composition) splits angles into **objective** (unseen observer), **subjective** (camera as a participant's eye) and **point-of-view** (an intermediate angle: beside the character, at their eye height) ([Silman-James](https://silmanjamespress.com/the-five-cs-of-cinematography/) [P]; [Robert C. Morton summary](https://www.robertcmorton.com/the-5-cs-of-cinematography/) [S]). Van Hoytema found the inflation problem on *Oppenheimer*: when almost everything is a close-up, "a typical close-up doesn't feel like a close-up anymore", so the extreme close-up had to be held back for different moments ([AOL/LA Times](https://www.aol.com/news/hoyte-van-hoytema-ready-close-130048484.html) [S]).
- **Apply.** Allow at most **2 tight close-ups per 45 s** (eyes plus mouth) and at most 1 ECU; scale the budget with runtime (`formats.md` for other aspects). Default dialogue to POV-angle mids, with the lens just off the listener's shoulder at eye height. In 9:16 the mid is already "big", so inflation sets in faster than in 16:9.

### A4. Cut priorities: emotion first, spatial continuity last (Murch)
- **Mechanism.** Murch ranks cut criteria as emotion 51%, story 23%, rhythm 10%, eye-trace 7%, the 2D screen plane 5% and 3D space 4%. If something has to be sacrificed, it is spatial continuity before emotion ([No Film School](https://nofilmschool.com/2016/11/6-rules-good-cutting-according-oscar-winning-editor-walter-murch) [S]; [UT Austin wiki](https://cloud.wikis.utexas.edu/wiki/spaces/rtf318/pages/80022510/Murch+s+Rule+of+Six) [S]).
- **Apply.** **Eye-trace** is the useful one for AI. In a 9:16 cut, put the incoming subject's eyes within about ⅙ of frame height of where the outgoing subject's eyes were. LTX will not move the camera to fix a mismatch, so it has to be fixed at the keyframe.

### A5. 180° and 30°, eyelines, and deliberate breaks
- **Rule.** Keep the camera on one side of the axis between characters so screen direction and eyelines stay consistent. Change angle by at least about 30° (or change shot size) between cuts to avoid a jump cut ([Mascelli summary on jump cuts](https://www.robertcmorton.com/the-5-cs-of-cinematography/) [S]).
- **How the pros break it, and why:**
  - **Ozu** used "compass-point" cutting in a 360° space and crossed the line habitually. The rule-break became a style that re-orients the viewer around a room rather than a conversation ([Bordwell](https://www.davidbordwell.net/blog/category/directors-ozu-yasujiro/page/3/) [P-scholar]).
  - ***Normal People***: when Connell and Marianne are together, the shooting is symmetrical with matching eyelines. During fights the symmetry breaks ([No Film School](https://nofilmschool.com/normal-people-creates-intimate-visual-language) [S]). So the break is the emotional event itself.
  - ***Fleabag*** (cinematography credited to Tony Miller, with Laurie Rose on the pilot, per [Wikipedia](https://en.wikipedia.org/wiki/Fleabag) [S]). Looks into the lens are the show's device. Miller operated himself so framing stayed close to her on each fourth-wall break, and chose Cooke anamorphics after height and lens tests ([search excerpt of StudioDaily interview](https://studiodaily.com/2019/08/emmy-nominated-cinematographer-tony-miller-bsc-fleabag); live page now 404s) [S].
  - ***Abbott Elementary***: looks to camera are motivated as interviews. The director is actually asking the actors questions off-camera ([Yahoo/Gold Derby, Einhorn](https://www.yahoo.com/entertainment/randall-einhorn-abbott-elementary-director-190000033.html) [S]).
- **Apply.** No lens contact. If a project deliberately wants direct address (a confessional device), record it in `bible.decisions` before Stage 5, with the shots and framing; never improvised. Lens-stares in generated clips are the most-cited AI tell, so the default is off-axis eyelines everywhere. Line-crossing is allowed only on the beat where the flatmates' alliance flips (A1: contrast in direction).

### A6. Lens psychology, from the DPs themselves
| Focal look (FF/S35 equivalent) | What it does | DP evidence |
|---|---|---|
| 12–14 mm, camera close | Exaggerated space, subject plus context, childlike or uneasy | Lubezki: mostly 24 mm on Alexa 65, which he called equivalent to 12 mm, used to "show all the context" while staying close to actors ([Screen Daily](https://www.screendaily.com/awards/emmanuel-lubezki-on-thegruelling-shoot-of-the-revenant/5098541.article) [P]). Macat added a 14 mm "bonus cam" close to the subject on *Home Alone* for a child's sense of distance ([No Film School](https://nofilmschool.com/2017/12/5-ways-shoot-comedy-well-according-julio-macat) [S]). |
| 27 mm for nearly everything | Slight exaggeration, surreal deadpan | Carl Herse shot *Barry* almost entirely on a 27 mm: "everything feels a little bit exaggerated" ([SlashFilm](https://www.slashfilm.com/860652/barry-season-3-cinematographer-carl-herse-talks-about-leaning-into-darkness-interview) [P]). |
| Wide, but right beside the actor | Intimacy without compression | Abrahamson on *Normal People*: wider lenses, and "those close ups were right beside the characters" ([search excerpt, likely BTL News](https://www.btlnews.com/?p=89116) [S, page not opened; verify]). |
| Wider close-up, rebuilt to limit distortion | Paranoia, intimidation | Van Hoytema had the 40 mm IMAX lens rebuilt "to get closer while reducing the distortion" ([MPA](https://www.motionpictures.org/2023/08/oppenheimer-cinematographer-hoyte-van-hoytema-on-making-history-with-christopher-nolan/) [P]; [PetaPixel](https://petapixel.com/2024/02/23/wide-lenses-were-created-especially-to-film-close-ups-in-oppenheimer) [S]). |
| 35 mm vs 40 mm | Claustrophobia vs neutral | Deakins on *1917*: 40 mm for nearly everything, 35 mm in tunnels "to accentuate the claustrophobic feeling" ([ASC](https://theasc.com/articles/lives-under-siege-the-goldfinch-and-1917) [P]). |
| ~40 mm close-up | Comfortable, undistorted face | Deakins: "I don't like shooting close-ups of people on wide lenses. A 40 mm is very comfortable…" ([ARRI](https://www.arri.com/news-en/roger-deakins-cbe-asc-bsc-on-his-journey-to-arri-large-format) [P]). |

- **Apply.** The lens phrase in the prompt has to match the camera distance it implies, or FLUX produces a telephoto face on a wide background. Pick one house lens look and one exception. *Example (FLAT 4B sitcom)* house lens: "35mm, camera at arm's length, slight wide-angle perspective" for group mids (Barry-style deadpan). Faces: "40mm, natural proportions". Reserve "wide-angle close, 18mm, nose slightly enlarged" for one paranoid or chaotic beat per episode. *Example (landscape micro-film):* "very wide, 14mm, figure small and close to camera with vast valley" (the Lubezki solution: context plus closeness in one frame).

### A7. Motivated light from practicals: the actual recipes
- **Deakins:** practical lamps "set the tone of the lighting", and "I would usually add a small bounce source to augment what comes naturally." On *Revolutionary Road* the bounce was a 4×4 unbleached muslin resting on the floor ([Deakins forum: Prisoners](https://www.rogerdeakins.com/?p=219867); [Rev Road](https://www.rogerdeakins.com/forums/topic/revolutionary-road-night-interior-lighting/) [P]).
- **Sources outside the room.** On *Sicario*, Deakins kept units outside and used windows as the cutters, with a T12 as a ¾ backlight for most of the raid, moved to the side for the reverse ([ASC Sicario](https://theasc.com/blog/the-film-book/sicario-interview-with-roger-deakins-asc-bsc) [P]).
- **Flame.** On *1917*, period lamps were dummied with 500 W FEP bulbs dimmed to about 23% and programmed to "pulse slowly" ([ASC](https://theasc.com/articles/lives-under-siege-the-goldfinch-and-1917) [P]). On *What We Do in the Shadows*, D.J. Stipsen used flicker LED bulbs that read as firelight, hid cube lights under furniture and LED strips behind chairs, and kept a very soft SkyPanel top light "as insurance" ([PremiumBeat](https://www.premiumbeat.com/blog/interview-dj-stipsen-dp-what-we-do-in-the-shadows/) [S-interview]; [Yahoo/IndieWire](https://www.yahoo.com/entertainment/shadows-cinematographer-d-j-stipsen-213207074.html) [S]).
- **Apply (generic keyframe light spec; example values from the FLAT 4B sitcom).**
  - Key on each face is the nearest practical, at ¾ from the side the practical sits.
  - Fill is "soft warm bounce from below/side", which is the muslin-on-floor idea.
  - The cool window rim is the back or edge light only, never on the front of the face.
  - Candles add flicker in post as a 2–4% luminance pulse. Do not prompt "flickering"; LTX turns that into lighting jumps.

### A8. Key-to-fill: comedy is not automatically high-key
- **Textbook claim.** Comedy is about 2:1 (one stop), drama 4:1, noir 8:1+ ([StudioBinder](https://www.studiobinder.com/blog/lighting-ratios/) [W]; [PremiumBeat](https://www.premiumbeat.com/blog/cinematography-tips-high-key-lighting) [W]; no Blain Brown primary was retrievable).
- **What prestige comedy DPs actually say:**
  - David Rom: *Ted Lasso* discussions "always fell on the side of shooting it more like a drama" ([British Cinematographer, via search excerpt](https://britishcinematographer.co.uk/david-rom-and-vanessa-whyte-ted-lasso/) [P]). He used fast T1.5 Tokina Vistas for shallow depth ([same](https://britishcinematographer.co.uk/?p=48612)).
  - Herse: *Barry*'s light sources "need to feel motivated" in a realist way ([MPA](https://www.motionpictures.org/2022/06/barry-cinematographer-carl-herse-on-lighting-season-3s-dark-path/) [P]).
  - The real comedy constraint is that faces must read. The ASC's *Walk Hard* piece: dramatic lighting, but you must "see the performances clearly" ([ASC](https://theasc.com/articles/walk-hard-dewey-cox-cinematography) [P]).
- **Apply.** Keep faces readable: about 3:1 for comedy, deeper only for the one dark beat. *Example (FLAT 4B sitcom):* about 3:1 warm practical look with both eyes always catching light. That is a cosy single-cam comedy, not a multicam sitcom. Drop to 6:1+ only for the one "dark" beat. Check by sampling face luminance in the keyframe: shadow-side cheek at roughly 30–40% of key-side, never crushed.

### A9. Colour scripts and colour as a story variable
- **Pixar.** Ralph Eggleston drew the first colour script, in pastel, on *Toy Story*, unprompted. Lou Romano's *Up* script tracks colour draining from Carl's world and returning with the balloons and Russell's sash ([SlashFilm](https://www.slashfilm.com/503975/cool-stuff-lou-romanos-color-script-for-pixars-up/) [S]; [MoMA audio](https://www.moma.org/audio/playlist/192/2575) [P]).
- **Planting a colour.** On *Sicario*, Deakins gelled a red curtain (two reds plus ½ CTO) because "we wanted the red to really pop", and the red pre-echoes the blood later in the scene ([ASC](https://theasc.com/blog/the-film-book/sicario-interview-with-roger-deakins-asc-bsc) [P]).
- **Palette discipline.** Stipsen expected only about 3 colours in the whole *Shadows* house, offset the candle yellow with complementary greens, lavender, red and blue, and kept some white in frame as a neutral reference ([PremiumBeat](https://www.premiumbeat.com/blog/interview-dj-stipsen-dp-what-we-do-in-the-shadows/) [S]).
- **Colour as point of view.** *Oppenheimer*: colour is Oppenheimer's inner world, black and white is Strauss's objective track ([MPA](https://www.motionpictures.org/2023/08/oppenheimer-cinematographer-hoyte-van-hoytema-on-making-history-with-christopher-nolan/) [P]).
- **Colour as character identity.** *RRR*: Bheem is water, Ram is fire, and the interval fight is designed around how the two elements interact ([SlashFilm](https://www.slashfilm.com/1122322/rrr-cinematographer-kk-senthil-kumar-on-shooting-the-wildest-blockbuster-of-the-year-exclusive-interview) [P]).
- **Apply.**
  - Make an 8–12 thumbnail colour script per episode before rendering keyframes.
  - *Example (FLAT 4B sitcom)* palette: amber (lamp), teal-blue (window/rain), plus one accent colour per flatmate in wardrobe, so 3 colours plus one neutral white mug or wall.
  - Plant the accent of the payoff object early, as with the Sicario curtain.
  - *Example (landscape micro-film):* cool-to-warm arc; the first warm light lands on the turn.

### A10. Headroom, tilt, centre-punching
- **Sher.** Lawrence Sher prefers a neutral, level tilt ("I got very focused recently on a neutral tilt angle") and will ask for headroom operators find odd because the balance feels better ([No Film School](https://nofilmschool.com/lawrence-sher-headroom) [S-interview]).
- **Nolan.** Nolan's team "center punches the action" so nothing is lost across IMAX, 2.39 and other crops ([same](https://nofilmschool.com/lawrence-sher-headroom)).
- **Apply.** Centre-punch is the 9:16 answer to platform UI (Part C). Keep eyes and action in the vertical middle band. Keep the camera level; tilt only for a "something's off" beat.

---

## Part B: DP case studies

**Roger Deakins, *Skyfall* (Shanghai tower fight and the burning house).**
- **Technique.** The fight is staged in silhouette against giant moving jellyfish imagery, generally reported as LED screens. It was built as a set for control, with moiré between camera and LED pixels managed at about 70 ft. Mendes wanted one slow push-in. Colour was "predominantly blue". For the burning house, the fire was to be the only source.
- **Story reason.** Mendes's noir take on a hero facing mortality led Deakins "to do silhouettes and have people come in and out of darkness."
- **Sources.** [No Film School](https://nofilmschool.com/deakins-skyfall-beauty) [S]; [ASC MI6 under siege](https://theasc.com/articles/skyfall-mi6-under-siege) [P, partial]; [SlashFilm](https://www.slashfilm.com/1093966/how-the-fantastic-shanghai-fight-scene-in-skyfall-came-together) [S].
- **Steal.** For a confrontation, light the background, not the people. Prompt "figures in near-silhouette against the bright rain-streaked window, faces unlit". Add the slow push-in in post (2–4% scale over 4 s).

**Deakins, *Sicario* (raid house and holding area).**
- **Technique.** 65 space lights plus six T12 Fresnels for hard sun through windows. Sources stayed outside the rooms. 2K Blondes were bounced or used through diffusion. The holding area used about 45 2K Blondes in fake sodium fixtures with ¼ CTO, warm, slightly exaggerated in the grade.
- **Story reason.** Institutional realism, plus a planted colour (the red curtain foreshadows blood).
- **Quote.** "The T12 actually gives you almost as much light as a 20K."
- **Source.** [ASC](https://theasc.com/blog/the-film-book/sicario-interview-with-roger-deakins-asc-bsc) [P].
- **Steal.** Treat the window as the cutter that shapes the cool light, and the motivated colour as a foreshadowing device.

**Deakins, *1917*.**
- **Technique.** Mini LF, 40 mm Signature Prime for nearly everything, 35 mm in bunkers. Overcast skies were chosen for matching across 360° moves.
- **Night town.** The burning church was the only source apart from flares. A 50 ft six-tier rig of Maxi-Brutes and 12-, 9- and 6-lights ran on dimmers, with a dimmer operator "riding" brighter patches to punch the action.
- **Bunkers.** FEPs at 23% pulsing slowly.
- **Source.** [ASC](https://theasc.com/articles/lives-under-siege-the-goldfinch-and-1917) [P].
- **Steal.** One lens for the whole film gives coherence; change it only for a spatial emotion (claustrophobia). A landscape micro-film should pick one lens look and hold it.

**Hoyte van Hoytema, *Oppenheimer* / *Interstellar*.**
- **Technique.** IMAX and 65 mm, mostly close-ups, with a rebuilt wider-than-usual close-focus lens and many handheld IMAX close-ups. Colour for the subjective track, B&W for the objective one. In-camera first.
- **Quotes.** "Faces become your landscape." "Film is a collection of thousands of 'less is more' choices."
- **Story reason.** To put the audience inside Oppenheimer's head; for Trinity, to "let go of the Hollywood inside you" and stay with witnesses' emotional accounts.
- **Interstellar.** He insisted on shouldering the IMAX: "I was just very determined to get the bloody thing on my shoulder."
- **Sources.** [MPA](https://www.motionpictures.org/2023/08/oppenheimer-cinematographer-hoyte-van-hoytema-on-making-history-with-christopher-nolan/) [P]; [CineD](https://www.cined.com/emotional-close-ups-of-oppenheimer-conversation-with-cinematographer-hoyte-van-hoytema/) [S]; [Den of Geek](https://www.denofgeek.com/movies/interview-interstellar-cinematographer-hoyte-van-hoytema/) [P].
- **Steal.** In landscape films, cut the vista to a face, at equal scale importance. The face is the second landscape. Never use a spectacle shot without a face to read it.

**K.K. Senthil Kumar with S.S. Rajamouli, *Baahubali* / *RRR*.**
- **Technique (RRR).** Alexa LF Open Gate with Signature Primes. SkyPanels on actors because LEDs "don't generate heat" (it ruins makeup). Light is source-motivated: windows, lampposts, fire. In the courtroom, Arrimax units bounced off mirrors make parallel sunbeams, and the officer is placed "in direct sunlight, so he gets lots of attention". Extreme close-ups to get "into the minds of the characters" ([ASC](https://theasc.com/article/shooting-stars-for-rrr/) [P]; [ARRI](https://www.arri.com/news-en/alexa-lf-signature-primes-and-skypanels-on-the-film-rrr) [P-vendor]).
- **Interval sequence.** Heavy slow motion over a 200–300 ft area needed "the maximum number of lights" of his career; high frame rates eat light. Ram's intro was shot from inside the crowd for claustrophobia ([SlashFilm](https://www.slashfilm.com/1122322/rrr-cinematographer-kk-senthil-kumar-on-shooting-the-wildest-blockbuster-of-the-year-exclusive-interview) [P]).
- **The "elevation" theory, from Rajamouli.** The image must have "an emotion attached to it", and "keeping the audience in that state of mind is as important as getting a great image" ([BFI Sight & Sound](https://bfi.org.uk/sight-and-sound/interviews/one-politician-threatened-burn-down-theatre-beat-me-publicly-interview-with-ss-rajamouli) [P]). Senthil: "Every shot has to carry an emotion, a meaning" ([Deccan Chronicle](https://www.deccanchronicle.com/amp/entertainment/baahubali-cinematographer-kk-senthil-kumar-interview-1915515) [P]).
- **Gap.** No DP-sourced breakdown of the hero low-angle, backlight or speed-ramp grammar was found. That grammar is widely observed but unsourced here.
- **Steal.** An elevation beat is earned by anticipation, not by the angle. In practice:
  - Build 2–3 shots of others reacting and of the obstacle first.
  - Then isolate the hero in the strongest single source (the "direct sunlight" logic).
  - Then retime to slow motion in post. Generate the clip with a slow action so interpolation doesn't smear.

**Suzie Lavelle (with Kate McCullough), *Normal People*.**
- **Technique.** Alexa with Canon K35s for shallow focus, flare and fogging. A single handheld camera, a small footprint and few lights. A big silk flattens shadow in intimate scenes. Apart, the leads sit on the frame edges; together, symmetrical and with matching eyelines ([No Film School](https://nofilmschool.com/normal-people-creates-intimate-visual-language) [S]; [ASC Clubhouse video](https://theasc.com/video/clubhouse-conversations-normal-people/) [P, video not transcribed]).
- **Source caveat.** No first-hand Lavelle lens quote was retrievable.
- **Steal.** Use placement in frame as relationship state: edges when estranged, shared centre when aligned. That works natively in 9:16 as top and bottom thirds.

**Emmanuel Lubezki, *The Revenant*.**
- **Technique.** Natural light and firelight only. Day-long rehearsals, then shooting when "that window of light" arrived. Very wide lenses close to actors. Digital because it sees into shadow; later DI work darkened backgrounds and lifted faces ([Screen Daily](https://www.screendaily.com/awards/emmanuel-lubezki-on-thegruelling-shoot-of-the-revenant/5098541.article) [P]; [Tribeca](https://www.tribecafilm.com/news/the-revenant-interview-cinematographer-emmanuel-lubezki-alejandro-gonzalez-inarritu-leonardo-dicaprio) [S]).
- **Steal.** Landscape keyframes specify a time of day and an atmosphere event ("steam rising off the river at 4 pm low sun"), not just "golden hour". In the grade, darken the background and lift the face, as Lubezki's DI did.

**Bradford Young (*Selma*, *Arrival*, *Ain't Them Bodies Saints*).**
- **Technique.** Deliberate underexposure. "How many stops of underexposure can I [get away with] … before the image falls apart?" ([Filmmaker](https://filmmakermagazine.com/?p=75637) [P]; [AC Feb 2015](https://www.nxtbook.com/nxtbooks/ac/ac0215/index.php?startid=45) [P, partial]). He refused to over-light Black skin and let darkness hold its richness ([CBC](https://www.cbc.ca/lite/story/1.3270970) [S]).
- **Steal.** For a melancholy late-night beat, render the face a stop under with the skin's colour kept. Do not lift shadows to grey in the grade.

**Julio Macat, *Home Alone*.**
- **Technique.** Find the single static angle that tells the whole scene (the "goods"). Add a 14 mm close bonus camera. Think like the editor. Time camera moves to music ([No Film School](https://nofilmschool.com/2017/12/5-ways-shoot-comedy-well-according-julio-macat) [S]).
- **Steal.** Every comedy scene starts from one locked wide that plays the whole joke. All other shots are inserts into it. LTX's locked-off limit becomes the house style.

**Tony Miller, *Fleabag* S2.** Cooke anamorphic for contrast. He self-operated to stay tight on fourth-wall breaks ([StudioDaily via search](https://studiodaily.com/2019/08/emmy-nominated-cinematographer-tony-miller-bsc-fleabag) [S]; [Pushing Pixels](https://www.pushing-pixels.org/?p=17052) [P]).

**D.J. Stipsen, *What We Do in the Shadows*.**
- **Technique.** Real candles were needed "because of the base ISO". The Venice was run at 2500 base, dialled to 1600 for cleaner shadows. Onboard camera lights signal a documentary crew. Operators get no marks, and every character must be "pannable to" ([PremiumBeat](https://www.premiumbeat.com/blog/interview-dj-stipsen-dp-what-we-do-in-the-shadows/) [S]; [Yahoo/IndieWire](https://www.yahoo.com/entertainment/shadows-cinematographer-d-j-stipsen-213207074.html) [S]).
- **Steal.** The closest analogue to a candlelit domestic comedy such as the FLAT 4B example. Use complementary-colour set dressing against the candle amber, and include one white object per frame.

**David Rom, *Ted Lasso*.** Alexa LF (some sources say Mini LF) with Tokina Vista T1.5 for a "big, colorful" look. Shot "more like a drama" to avoid a generic network comedy look ([British Cinematographer](https://britishcinematographer.co.uk/?p=48612) [P]).
- **Steal.** Comedy gets shallow depth and a cinematic look. The joke lives in performance and timing, not flat light.

**Carl Herse, *Barry*.** A 27 mm for almost everything. An "imperturbable perspective", camera as "blind justice". Shots start as objective wides and push in to go subjective. Hader shoots "the wide shot for the first two lines … and then cut" ([SlashFilm](https://www.slashfilm.com/860652/barry-season-3-cinematographer-carl-herse-talks-about-leaning-into-darkness-interview) [P]).
- **Steal.** Use one push-in per episode, in post, to flip from objective to subjective on the reveal.

**Abbott Elementary (Kurt Jones pilot; Michael J. Pepin from S2; dir. Randall Einhorn).**
- **Technique.** Vintage glass, framed tight, for warm interviews. Zooms "find" the joke, for example a zoom-out reveals who Gregory is looking at. A 50 mm prime is used once, for a "reality" moment ([ProVideo Coalition](https://www.provideocoalition.com/capturing-the-heroes-of-abbott-elementary-with-vintage-glass/) [S]; [ShootOnline](https://shootonline.com/article/abbott-elementary-place-learning-and-lensing) [S]; [Yahoo/IndieWire](https://www.yahoo.com/entertainment/abbott-elementary-righteous-gemstones-camera-214524896.html) [S]).
- **Steal.** A post-zoom-out from the gazer to reveal the object of the gaze is a punchline that a locked-off clip plus a crop can do: render wide, start cropped, ease out.

**Detectorists.** DPs Jamie Cairney (S1–2) and Mattias Nyberg (S3). No DP interview was found. An academic draft notes the static landscape openings ([UCL draft](https://discovery.ucl.ac.uk/10109745/1/Detectorists%20Chapter%20draft.pdf) [S]). Treat any specific claim about its cinematography as unsourced.

---

## Part C: Vertical 9:16, what practitioners say (thin evidence, flagged)
- **Ruben Contreras, DP of *Girls Room*** (vertical series, camera rotated 90°):
  - "Giving lots of headroom is not a unique idea, but its use in a vertical frame exaggerates its effect."
  - Collarbone-up framing with big headroom made characters small, vulnerable and isolated.
  - The frame suits one person and "fills quickly", which he used for claustrophobic bullying scenes.
  - Source: [USC](https://cinema.usc.edu/news/article.cfm?id=55011) [P].
- **Sebastian Weiland, Black Forest Studios:** 9:16 "demands close-up-driven scenes and stacked blocking for character positioning". Grade checked on multiple phones; strict bitrate to avoid HDR banding ([TVBEurope](https://www.tvbeurope.com/production-post/the-rise-of-the-microdramas) [P]).
- **ReelShort team (LA Film School):**
  - Vertical "isn't just about cropping the frame".
  - Rack focus works well for directing the eye.
  - Dolly zoom loses impact.
  - Hook in 3 s.
  - About 10 pages a day.
  - Source: [LA Film School](https://www.lafilm.edu/?p=31325) [S].
- **Nathan Caselton, Crew Studio:** a "director's triangle" of camera, blocking and performance in sync; techniques from wide formats don't all transfer ([Definition, partial](https://online.bright-publishing.com/view/832670268/29) [P, partial]).
- **Commercial DPs:** stay "a little bit wider" with "breathing space", and fill 9:16 with story-relevant layers on wide lenses ([search excerpt, Adorama/Alpha Universe](https://alphauniverse.com/stories/how-cinematographer-mic-anthony-hay-shoots-vertical-videos-for-igtv) [W-vendor]).
- **Weak or unverified:**
  - [Film Threat](https://filmthreat.com/features/what-are-the-characteristics-of-vertical-micro-dramas-key-insights-on-length-and-format/) [W]: close-ups and eye-level dominate.
  - [ETC Journal](https://etcjournal.com/2026/08/25/the-two-minute-cliffhanger-how-vertical-microdrama-became-entertainments-fastest-growing-story-form/) [W, AI-assisted]: "9:16 frame punishes wide shots".
  - [DEV posts](https://dev.to/cartney/vertical-video-composition-for-drama-the-2026-guide-567l) [W]: "push into the frame, don't dolly laterally".
  - No ReelShort or DramaBox DP interview with lens or headroom numbers was found.
  - Platform safe zones: Meta's Reels **ads** guide says keep key elements out of "the top 14%, the bottom 35%, and 6% on each side" ([Meta ads guide](https://www.facebook.com/business/ads-guide/update/video/instagram-reels) [P]); TikTok publishes templates rather than numbers. No organic-post safe zones are published. Numbers per platform and aspect are in `formats.md`.
- **Apply (generic, synthesised from the above; examples from the FLAT 4B sitcom):**
  - **Two-shots stack in depth, not side by side.** Near flatmate low and big in the lower third, far flatmate small in the upper-middle. This is Weiland's stacked blocking. Shoot it on a 35 mm look so both stay legible, and rack focus between them in post with a blur mask.
  - **OTS in vertical.** The foreground shoulder and head take the bottom-left ¼; the listener's face sits centre-upper. Never split the frame left and right.
  - **Headroom is a dial.** Tight headroom means pressure or comedy crowding. Big headroom means isolation (Contreras), for the lonely-flatmate beat.
  - **Centre-punch** (Nolan) eyes and hands into the middle band to survive captions and UI.

---

## Part D: What the AI pipeline can and cannot express
| Technique | Keyframe prompt (FLUX Kontext) | Post (ffmpeg/grade) | Not achievable or unreliable |
|---|---|---|---|
| Shot size, angle, headroom, stacking in depth | Yes: state subject position in thirds, height of lens ("lens at seated eye height") | Crop/reframe if rendered with margin | LTX re-framing mid-clip |
| Lens look | Partly: "35mm wide-angle, camera at arm's length" works if distance is stated; focal number alone is weak | — | True optical distortion consistency across shots; verify by eye |
| Silhouette vs window (Skyfall) | Yes | Push-in 2–4% | — |
| Practical-motivated key, bounce fill, cool rim | Yes: name each source and side | Flicker as a 2–4% pulse | Light that changes during the clip (LTX drifts) |
| Key-to-fill ratio | Approximate: "deep shadow side" / "soft fill" | Curves on shadow side, face mask | Exact stops |
| Colour script, planted accent colour | Yes: wardrobe/prop colours in bible | Grade per beat | — |
| Push-in objective→subjective (Barry) | Render a wider frame | Scale ramp | Real parallax (it's a zoom, not a dolly) |
| Slow-mo elevation (RRR) | Prompt the slow action itself | Retime 50–60% with interpolation | Ramps on fast action (smear) |
| Rack focus (ReelShort) | Render deep focus | Blur mask animated | True focus breathing |
| Zoom-to-reveal (Abbott) | Render the wide | Start cropped, ease out | — |
| 180° / eyeline | Yes: state screen direction per character from bible | Flip only if no text or asymmetric props | LTX keeping eyelines through the clip; audit |
| Handheld intimacy (Normal People) | — | Subtle synthetic shake ≤1% | Real operator response to performance |

---

## Part E: Shot design checklist (from the sources above only)
1. Draw an intensity strip (tone, colour, shot size) and mark where affinity is held and the one component that breaks on the turn. *(Block)*
2. The person whose reaction is the beat gets the biggest image. The payoff prop gets its big insert before it pays off. *(Hitchcock)*
3. Count close-ups: at most 2 tight close-ups per 45 s and at most 1 ECU. Is each one spent on a turn? *(van Hoytema)*
4. One locked wide that plays the whole scene exists before any coverage. *(Macat; Hader/Herse "wide for the first two lines")*
5. Name one house lens look and one exception, each with a story reason (claustrophobia, paranoia, child's eye). *(Deakins 40/35; Herse 27; Lubezki; Macat 14)*
6. Close-up faces use a "~40mm natural" look unless the beat calls for distortion. *(Deakins)*
7. Every light in the frame has a visible or implied source, with a ¾ key from the practical, a low warm bounce and a cool edge only. *(Deakins Prisoners, Sicario)*
8. Flame is a slow, low-amplitude pulse added in post, not a prompt word. *(1917 FEP at 23%; Stipsen flicker LEDs)*
9. Use 3 colours plus a neutral white, complements set against the dominant practical colour, and plant one accent early. *(Stipsen; Sicario curtain; Pixar)*
10. Faces readable in comedy. Ratio is about 3:1, deeper only for the dark beat, and shadows stay rich rather than lifted. *(Walk Hard; Rom; Bradford Young)*
11. Frame position as relationship: edges when apart, shared centre or matched eyelines when aligned, and broken symmetry on the fight. *(Normal People)*
12. No lens contact. Direct address only if recorded in `bible.decisions` before Stage 5; never improvised. *(Fleabag, Abbott as the device cases)*
13. Elevation beat: 2–3 anticipation shots, then the hero in the strongest single source, then the slow-mo retime. *(Rajamouli; Senthil courtroom)*
14. Vertical: stack in depth, OTS bottom-quarter shoulder, headroom as an isolation dial, and centre-punch eyes into the middle band. *(Weiland; Contreras; Nolan via Sher)*
15. Vista shot paired with a face at equal importance. *(van Hoytema "faces become your landscape")*
16. Landscape keyframes name a time and an atmosphere event, not "golden hour", and the grade darkens the background and lifts the face. *(Lubezki)*
17. Push-in used once, to switch objective to subjective. Zoom-out used to reveal what someone is looking at. *(Herse; Abbott)*
18. Check the grade on at least 2 phones and look for banding in rain or night gradients. *(Weiland)*
