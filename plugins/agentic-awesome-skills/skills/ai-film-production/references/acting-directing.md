# Acting and directing performance for AI film

This reference covers what drama and film schools teach about performance, and how to turn each principle into instructions a FLUX Kontext keyframe edit, an LTX video clip or a Kokoro TTS line can carry out. The core claim, which every school below supports in its own way, is that **an audience reads emotion from behaviour, timing and context, not from a labelled face.** AI models default to labelled faces, which is why AI performances look dead, mugging or over-smiley.

Source quality: **[P]** marks a primary source (official syllabus, the author's own words, a peer-reviewed paper). **[S]** marks a secondary summary. **[W]** marks a weak or unverified source; treat those claims as hints, not facts.

---

## 1. Curriculum map: what the schools teach, in what order

| School | Structure | What is taught, and when | Source |
|---|---|---|---|
| **National School of Drama (NSD), New Delhi** | 3-year diploma. Year 1: basics of acting, theatre techniques and design, and history/aesthetics, first broad then in depth. Year 2: specialise in acting or design. Year 3: advanced work in the specialisation. | Classical Indian drama (Sanskrit drama, **Natyashastra** structure and performance). Voice and speech (breath, clarity, range). **Yoga** (asanas, kriyas, pranayama "for fitness, alertness and breath use"). Movement drawn from **Shilpashastra and Natyashastra** plus modern trends and abhinaya. Theatre music. Acting and improvisation that puts "the major codified theories and methods of acting at the disposal of students." | [P: course page](https://nsd.gov.in/delhi/index.php/course-in-dramatic-arts/), [P: training page](https://nsd.gov.in/delhi/?p=1322). The full module syllabus is only in the prospectus PDF and was not verified. |
| **FTII, Screen Acting (MFA, 2 years, 16 seats)** | Sem 1: foundation (all film crafts, plus improvisation, sensory work, imagination, emotional exploration). Sem 2: a full-length **stage** production. Sem 3: screen acting (character, script analysis, on-camera technique). Sem 4: masterclasses, ending in a thesis film. | Running throughout: voice, movement, **psychological gesture**, improvisation, and the physical disciplines **yoga, kalaripayattu, chhau, thang-ta**, stunts and contemporary dance. | [P](https://ftii.ac.in/screen-acting) |
| **RADA, BA Acting** | Year 1 is "exploration... process rather than performance." Year 2 deepens it. Year 3 is productions. | Stanislavski-based technique, voice, movement, **screen acting from year 1**, improvisation and devising. | [P: programme spec](https://rada.ac.uk/documents/1176/BA_Acting_Programme_Specification_May_2024.pdf), [S](https://www.rada.ac.uk/acting/ba-hons-acting/) |
| **Yale School of Drama, MFA Acting** | 3 years; camera work only in years 2–3. | **Y1:** Acting I (rendering "moment-to-moment life"), **Activated Analysis** (physical études from Stanislavski's last experiments), **Play** (playfulness, *status*, impulse), Voice, Speech, Alexander Technique, "The Body as Source." **Y2:** heightened text, **Clown** (Christopher Bayes), "The Body on Set I." **Y3:** **Commedia**, "On-Camera Acting Technique" (scenes shot as master, two-shot, over-the-shoulder and close-up, then critiqued), "Taming the Cyclops" (shoot, examine, reshoot), self-tape, voiceover. | [P: bulletin](https://bulletin.yale.edu/bulletins/drama/2023-2024/acting-mfa-and-certificate) |
| **Juilliard Drama** | 4 years. Year 1 is called the "Discovery Year." | Movement, voice, Alexander Technique. The public course list is thin. | [S](https://www.juilliard.edu/news/134991/finding-true-north-student-blog) |
| **LAMDA, BA Professional Acting** | 3 years | Improvisation, **Laban, Uta Hagen, Meisner**, and a "Screen and Audio" module. | [S](https://www.lamda.ac.uk/study-at-lamda/courses/ba-hons-professional-acting/) |
| **AFI Conservatory, Directing** | 2 years: up to three short "cycle" films, then a thesis. | **Directing Actors I/II**: directors workshop scenes *as actors* to "differentiate between the preparation of an actor and a director." **Improvisation as a tool of directing craft.** Soundstage seminar on "the translation of subtext through priority treatment of performance, staging and shot design." | [P](https://conservatory.afi.com/directing-curriculum/) |
| **NFTS, MA Directing Fiction** | Performance workshops come *before* the year-1 film. | Each director works with two professional actors in joint workshops with writers, cinematographers and designers. | [S: outline summary](https://nfts.co.uk/directing-actors) |

**The pattern across every school (this is the actual curriculum):**
1. **Undo habit first.** Alexander, yoga, neutral mask, "Body as Source." The actor becomes neutral before adding anything.
2. **Truthful doing and listening.** Stanislavski, Hagen and Meisner: playing actions under given circumstances and reacting to a partner.
3. **Transformation and style.** Laban, Chekhov, clown, commedia, Natyashastra abhinaya, martial forms.
4. **Camera last, as a calibration.** Yale puts on-camera work in years 2–3. FTII puts a stage production *before* the screen semester. Camera acting is taught as scaling a truthful process down, not as a separate style.

**What this means for AI:** we cannot train the actor, so stage 1 becomes **negative prompts** (strip mugging, posing and default smiles). Stages 2 and 3 become **observable behaviour written into the prompt**. Stage 4 becomes **framing and stillness rules**.

---

## 2. Systems: principle → mechanics → exercise → AI translation

### 2.1 Stanislavski: given circumstances, objectives, physical actions
- **Mechanics.** *Given circumstances* are the facts of who, where, when, what just happened and what is at stake. The *magic if* asks what I would do if these circumstances were true. *Objective*: what I want from the other person in this unit. *Super-objective (spine)*: what the character wants across the whole work. In his late work, Stanislavski moved from table analysis to the **Method of Physical Actions / Active Analysis**: improvised études in which a simple, truthful physical action sequence pulls the feeling in after it. [S](https://en.wikipedia.org/wiki/Stanislavski%27s_system), [P: Knebel, *Active Analysis*, Routledge](https://www.routledge.com/Active-Analysis/Vassiliev-Knebel/p/book/9780415498531) (read via a secondary copy), [P: Toporkov's rehearsal memoir](https://www.taylorfrancis.com/books/9781003416395)
- **Exercise.** Yale's "Activated Analysis" stages a scene as a wordless physical étude first. [P](https://bulletin.yale.edu/bulletins/drama/2023-2024/acting-mfa-and-certificate)
- **Apply to AI:**
  - Every shot gets a one-line **given circumstance** that changes the body: "it is 2 a.m. and she has an exam at 9" makes heavy eyelids and a slow reach. Put it in the LTX prompt as physical consequence, never as backstory prose.
  - Every clip gets **one objective aimed at another person or thing**: "to get him to leave the kitchen without asking." Then write only the *physical action* that pursues it: "she wipes the already-clean counter in widening circles toward where he stands."
  - **One unit per clip.** A ≤5 s clip holds one beat: an action, or one change of tactic. Two tactic changes in 5 s reads as mugging.

### 2.2 Uta Hagen: the nine questions and object exercises
- **Mechanics.** The nine questions are: Who am I? What time is it? Where am I? What surrounds me? What are the given circumstances? What are my relationships? What do I want? What is in my way? What do I do to get what I want? "What time is it?" means century, season, day *and minute*. The object exercises are Basic Object, Three Entrances, Immediacy, Fourth Wall, **Endowment**, History, Outdoors, **Conditioning Forces** (heat, cold, pain, fatigue, tipsiness), and so on. [S: Backstage](https://www.backstage.com/magazine/article/the-definitive-guide-to-uta-hagens-acting-technique-68922/), [S: BYU](https://tedb.byu.edu/uta-hagens-object-exercises)
- **Apply to AI:**
  - **Endowment** is the most AI-usable idea in acting. Endow the *prop*, not the face: "she holds the mug as if it is too hot, fingertips only," or "he holds the rent envelope by one corner, away from his body." The model renders hands and objects more reliably than inner states.
  - **Conditioning forces** are free realism. Write the weather and fatigue into the body. *Example (cold landscape film):* "shoulders raised toward ears, hands pulled into sleeves, breath visible, jaw tight." This replaces "she looks determined" and reads as determination anyway.
  - **"What is in my way"** is the obstacle. Give it a physical form in frame: a flatmate blocking the fridge, a phone at 2% battery.

### 2.3 Meisner: the reality of doing, repetition, pinch and ouch
- **Mechanics.** *Reality of doing*: actually doing a task beats pretending to. *Repetition*: partners repeat observed behaviour ("You're smiling." / "I'm smiling.") until they respond to each other, not to the text. *Independent activity*: a hard, urgent task, done while a partner interrupts. *Pinch and ouch*: a response proportionate to the stimulus. No ouch is dead; a scream is overacting. [S: Backstage](https://www.backstage.com/magazine/article/meisner-technique-exercises-76063/), [P: *Sanford Meisner on Acting*, Vintage](https://www.penguinrandomhouse.com/books/113022/sanford-meisner-on-acting-by-sanford-meisner-and-dennis-longwell-with-an-introduction-by-sydney-pollack/9780394750590/) (read via a secondary copy), [S: StageMilk](https://www.stagemilk.com/a-guide-to-the-sanford-meisner-method/)
- **Apply to AI:**
  - Give every non-speaking flatmate an **independent activity** with a real difficulty: threading a needle, untangling earphones, peeling a sticker off a jar. A busy listener who is interrupted is funnier and more alive than one waiting for a cue.
  - **Pinch → ouch sizing.** Decide the stimulus size, then cap the response: small insult, eyes come up from the phone and go back down; big insult, the hands stop moving. Write the cap explicitly: "no change in expression except the thumb stops scrolling."
  - **Repetition logic for multi-shot scenes:** shot B's reaction must reference a specific behaviour from shot A (her sigh, his chewing), not the dialogue.

### 2.4 Stella Adler vs Lee Strasberg
- **Mechanics.** Adler studied with Stanislavski in Paris in 1934 for five weeks, came back reporting that he now favoured **imagination and given circumstances over affective (emotional) memory**, and broke with Strasberg, who kept emotional recall at the centre of the Method. [S](https://en.wikipedia.org/wiki/Stella_Adler), [S: Backstage](https://www.backstage.com/magazine/article/acting-methods-part-stanislavskys-successors-14826/). The Strasberg retort "He may have, but I never will" exists only in a forum post. [W](https://groups.google.com/g/alt.acting/c/bk8SgHtmZxU)
- **Apply to AI:** the model has no memory to recall, but it does respond to **imagined specifics**. Describe what the character *sees* ("she reads the landlord's name on the screen") rather than what she *feels*. That is Adler's method, and it is also the only method a diffusion model can follow.

### 2.5 Michael Chekhov: psychological gesture and atmosphere
- **Mechanics.** A *psychological gesture* (PG) is one archetypal whole-body gesture (push, pull, grasp, shrink, expand) that holds the character's want. It is rehearsed large and then performed internally, leaving only a residue in posture. Its preparatory qualities are **molding, floating, flying and radiating**, plus *expanding* vs *contracting*. *Atmosphere* belongs to the space and is established before the action; the director checks it exists first. [S: Backstage](https://www.backstage.com/magazine/article/what-is-chekhov-technique-acting-explained-74762/), [P: Routledge, To the Actor](https://www.routledge.com/To-the-Actor/Chekhov/p/book/9780415258760). A 2019 study gives preliminary support that expanding and contracting actions shift how people feel. [P](https://pmc.ncbi.nlm.nih.gov/articles/PMC6794455)
- **Apply to AI:**
  - Choose a PG per character per episode and write its **residue** into the Kontext keyframe. Example: "contracting: elbows tucked to ribs, chin slightly down, weight on heels." Or "expanding: chest open, arms off the body, chin level."
  - **Atmosphere goes into the environment and camera, not the face**: "the flat is silent except for the fridge hum; dim tube light; nobody moves for a moment." Establish it in the first second of the clip, before the action starts.

### 2.6 Laban efforts: specifying *how* a body moves
The four motion factors are Weight (strong/light), Time (sudden/sustained), Space (direct/indirect) and Flow (bound/free). The first three combine into eight efforts. [S: Theatrefolk](https://theatrefolk.com/blog/the-eight-efforts-laban-movement), [S: Backstage](https://backstage.com/magazine/article/laban-movement-analysis-guide-50428)

| Effort | Weight / Time / Space | Prompt phrase for LTX (what the model can render) |
|---|---|---|
| Punch | strong, sudden, direct | "jabs the light switch once, hard" |
| Press | strong, sustained, direct | "slowly pushes the door shut with her whole palm" |
| Slash | strong, sudden, indirect | "sweeps the clothes off the chair in one wide swipe" |
| Wring | strong, sustained, indirect | "twists the dish towel in both hands" |
| Dab | light, sudden, direct | "taps the phone screen twice, quick" |
| Flick | light, sudden, indirect | "flicks a crumb off the table without looking" |
| Glide | light, sustained, direct | "slides the plate across the table to him" |
| Float | light, sustained, indirect | "drifts her hand along the railing" |

**Apply to AI:** give each flatmate a **home effort** (for example, Dab for the anxious one, Press for the stubborn one, Float for the dreamer) and keep it across the series. That gives a consistent physical identity that ArcFace cannot check but audiences notice. Change the effort only at a story turn.

### 2.7 Viewpoints (Bogart and Landau)
- **Mechanics.** Nine physical Viewpoints. Time: **Tempo, Duration, Kinesthetic Response, Repetition**. Space: **Shape, Gesture, Architecture, Spatial Relationship, Topography**. Vocal Viewpoints include Pitch, Volume and Timbre. [S](https://reference.org/facts/viewpoints/YuNPjaLn)
- **Apply to AI:**
  - **Spatial relationship** is a story statement. Write the distance between bodies ("he sits on the far arm of the sofa, a full cushion between them").
  - **Kinesthetic response** is the reaction as a movement timed to someone else's movement: "the moment the door slams, she stops chewing."
  - **Architecture**: actors use the room. "Leans on the door frame," "sits on the kitchen counter," not floating in the centre of frame.

### 2.8 Lecoq and Gaulier: neutral mask, clown, the flop
- **Mechanics.** Lecoq trains in sequence: neutral mask, then larval, expressive, commedia and half masks, and finally the red nose, "the smallest mask." The core qualities are *le jeu* (play), *complicité* and *disponibilité* (availability). The clown is "discovered from the outside in," guided by the audience. Gaulier's school calls the dead-air failure **"le flop"** and treats it as where the work begins; comedy starts from "the pleasure of being ridiculous," not from jokes. [S: Lecoq](https://en.wikipedia.org/wiki/Jacques_Lecoq), [P: Glasgow PhD on Gaulier](https://theses.gla.ac.uk/6372/7/2015amsdenphd.pdf), [S: NPR](https://www.npr.org/2026/02/01/nx-s1-5683115/france-gaulier-clown-school)
- **Apply to AI:**
  - **Neutral mask = the baseline keyframe.** Before any expression edit, make a Kontext "neutral" for each character: face relaxed, mouth closed, eyes level, no smile. Every expression edit starts from this keyframe, never from a smiling one.
  - **The clown's flop is a sitcom engine** (it drives the FLAT 4B example). A character tries something with full sincerity, it fails, and the character *stays in the failure* for a beat without commenting. Write the hold: "she remains in the finished pose for two seconds after nothing happens."

### 2.9 Natyashastra: rasa, bhava and the four abhinayas (what NSD teaches)
- **Abhinaya (means of expression):** *Angika* (body: head, eyes, hands, limbs), *Vachika* (speech and voice), *Aharya* (costume, make-up, props, set), and *Sattvika* (involuntary signs of inner state). [P: NIOS Natyakala, ch. 4](https://nios.ac.in/media/documents/285-Natyakala/English/Ch-4P.pdf)
- **Rasa formula:** rasa arises from **vibhava** (cause: the person or object, *alambana*, and the stimulating context, *uddipana*) plus **anubhava** (visible consequences in the body) plus **vyabhichari / sanchari bhava** (33 transient states that "keep rising and disappearing... like bubbles"). [P: NIOS](https://nios.ac.in/media/documents/285-Natyakala/English/Ch-4P.pdf)
- **The 9 rasas and their sthayi (dominant) bhavas:** Shringara/rati (love), Hasya/hasa (mirth), Karuna/shoka (grief), Raudra/krodha (anger), Vira/utsaha (energy), Bhayanaka/bhaya (fear), Bibhatsa/jugupsa (disgust), Adbhuta/vismaya (wonder), Shanta/shama (peace; a later addition, not in Bharata's eight). [P: NIOS](https://nios.ac.in/media/documents/285-Natyakala/English/Ch-4P.pdf)
- **The 8 sattvika bhavas:** stambha (paralysis), sveda (sweat), romancha (hair standing up), svarabheda (voice breaking), vepathu (trembling), vaivarnya (colour change), ashru (tears), pralaya (fainting). Bharata grades performance by them: strong sattva is *uttama* (superior), normal is *madhyama*, weak is *adhama*. The NIOS text says faked crying without real tears and a sob in the voice "will not arise in the audience." [P: NIOS](https://nios.ac.in/media/documents/285-Natyakala/English/Ch-4P.pdf), [P: Sanskrit with translation](https://www.siva.sh/natyashastra/7/94)
- **Drishti (glances):** 36 glances. 8 for rasas, 8 for sthayi bhavas, 20 for transient states, each defined by **eyelid, eyeball and brow** positions. Examples: *Bhayanaka*, eyelids drawn up and fixed, eyeballs turning up. *Raudri*, eyelids still, brows knitted. *Hasya*, eyelids alternately contracted. *Vismita*, eyes fully open, eyelids motionless. [P: Natyashastra ch. 8](https://www.wisdomlib.org/hinduism/book/the-natyashastra/d/doc209704.html)
- **Six grades of laughter (Hasya):** *smita* (smile, teeth hidden) and *hasita* (teeth just visible) belong to **superior** characters. *Vihasita* (soft sound) and *upahasita* (mocking, nostrils flared) are **middling**. *Apahasita* (out of place, tearful) and *atihasita* (loud, holding the sides) are **inferior**. [P: ch. 6 verses](https://www.siva.sh/natyashastra/6/2/6-10), [W: blog glosses](https://www.hindu-blog.com/2022/03/hasita-in-hinduism-various-types-of-laughter.html)
- **Apply to AI:**
  - **Vibhava → put the cause in frame or in the cut.** Rasa needs a visible stimulus. Show the phone screen or the empty fridge *before* the face.
  - **Anubhava → describe consequences, not the state**: "jaw tightens, nostrils widen," not "angry."
  - **Sattvika → small involuntary signs** are what models do well and audiences trust: "a single vein of sweat at the temple," "lower lip trembles once," "voice catches on the second word" (via TTS line splitting, below). Use **one** per shot. Bharata's whole point is that they must look unforced.
  - **Drishti → a precise eye spec** for Kontext: "upper eyelids slightly lowered, eyes looking down-left, brows neutral." Eyes carry most of the read in a 9:16 close-up.
  - **Laughter grading fixes over-smiling.** Default every character to *smita* (teeth hidden) as the ceiling for social moments. Reserve *hasita* and above for story beats. AI defaults to *hasita/vihasita* on everyone, which by Bharata's scale reads as low-status or crude.
  - *Lokadharmi* (realistic) vs *natyadharmi* (stylised) is Bharata's own split. Grounded comedy and drama (the FLAT 4B example) are lokadharmi, so cap gesture size. A stylised or landscape film can go slightly natyadharmi in landscape-scale gestures. [P: NIOS](https://nios.ac.in/media/documents/285-Natyakala/English/Ch-4P.pdf)

---

## 3. Screen acting and comedy

### 3.1 What changes on screen
- **Michael Caine, *Acting in Film* (BBC, 1987).** Reaction is what gives a film moment its force. Stillness is the key: "it's not so much not blinking, it's just being still." In close-up, the actor looks into **one** of the partner's eyes, the one nearest the lens, and stays on it so the face opens to camera. Caine says he trained himself for years not to blink on camera. [S: Backstage, full video](https://www.backstage.com/magazine/article/watch-hour-acting-advice-masterful-michael-caine-5422/), [S](https://www.slashfilm.com/586623/michael-caine-says-he-spent-eight-years-trying-to-not-blink-on-camera), [S: pick-an-eye](https://actingmagazine.com/2020/05/what-is-the-pick-an-eye-technique/). Sources disagree on which eye; follow the video.
- **Blink science refines Caine.** Blink rate *rises* during conversation (about 26/min, vs about 17 at rest) and is driven mainly by **speaking** movements, not by listening. [P](https://pmc.ncbi.nlm.nih.gov/articles/PMC8500445/). **Listener blinks fall at the ends of the speaker's phrases**, as feedback. **Long listener blinks** (~600 ms) mean "got it, move on": speakers gave answers about 3 s shorter in response. [P: Hömke et al. 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6291193/), [P: MPI](https://www.mpi.nl/publications/item2375489/eye-blinking-addressee-feedback-face-face-conversation). **Rules:** the speaker may blink; the listener is still and blinks once at the end of the partner's line. A slow blink is a dismissive "got it," which is a deadpan tool.
- **Kazan:** directing "finally consists of turning Psychology into Behavior" (*Streetcar* notebook, 1947). His *spine* is the one verb that drives the character. [S](https://www.truthdig.com/articles/eric-lax-on-elia-kazan/), [P: Kazan on Directing](https://www.penguinrandomhouse.com/books/90592/kazan-on-directing-by-elia-kazan/9780307271419)
- **Lumet, *Making Movies*.** Rehearsal builds trust, which he calls "the most important element between the actor and me." For emotional peaks he re-rolls immediately: "one of the best ways of accumulating emotion is to go as rapidly as possible from one take to the next." He calls "Action" in the tone of the scene, and with Ralph Richardson used musical notes such as "a little more cello, a little less flute." [P: excerpts](https://www.sheilaomalley.com/?p=36326), [P: DGA interview](https://www.dga.org/craft/dgaq/issues/0305-may-2003/under-the-influence-sidney-lumet)
- **Mamet, *On Directing Film* / *True and False*.** Tell the story in cuts between basically **uninflected** shots. An actor who tries to make each physical action carry the meaning of the scene "is ruining your movie." [S: Wikipedia summary](https://en.wikipedia.org/wiki/On_Directing_Film), [S](https://blog.alex4d.com/2007/10/24/mamet-says-deinflect)
- **Satyajit Ray on non-actors** (1968 interview, preparing his book on the subject). This is the closest human analogue to directing an AI model:
  - People in front of a camera tend to **overact**, so gestures need firm control.
  - With the boy who played Apu, "every turn of his head was dictated," and Ray sometimes used non-actors "as puppets," explaining no motivation.
  - Aimless walking looked stiff, so he put **obstacles in the path** to give the walk a purpose.
  - He **dictated pauses**. Only "the greatest professionals" understand a pause's power, and without it "the sadness wouldn't show through."
  - He pairs speech with a physical action so the delivery relaxes.
  - He writes dialogue that is "realistic rather than naturalistic," with hesitations.
  - He rarely shoots more than three takes, because non-actors get worse.

  [P: Film Comment](https://www.filmcomment.com/blog/interview-satyajit-ray/)
- **Kuleshov effect (the edit acts for you).** A controlled replication found that viewers do attribute emotions to **neutral faces** that match the preceding context shot, though the effect is moderate and eye-tracking showed no difference. [P: Barratt et al. 2016](https://pubmed.ncbi.nlm.nih.gov/27056181/), [P: Calbi et al. 2017](https://www.frontiersin.org/articles/10.3389/fpsyg.2017.01684/full). **Implication:** a near-neutral face plus a strong cause shot beats a labelled face.
- **Smiles.** A "Duchenne" smile adds eye-corner contraction (FACS AU6) to the lip-corner pull (AU12). Viewers read AU6 smiles as more genuine and intense, although it is *not* a reliable sign of felt joy and can be posed. [P: CMU](https://www.cmu.edu/news/stories/archives/2021/january/smiling-eyes.html), [P: Krumhuber](https://discovery.ucl.ac.uk/10111350/9/Krumhuber_20200306_AU6ms_VersionAccepted.pdf). The AI over-smile is a **mouth-only AU12 with teeth**. When you want a real smile, ask for it small and in the eyes ("eyes narrow slightly at the corners, lips closed").

### 3.2 Comedy acting: deadpan, the take, the reaction
- **Deadpan's mechanism.** Keaton said he learned on stage that **when he laughed at his own gag, the audience stopped laughing.** The fixed face also makes the danger funnier. [S](https://en.wikipedia.org/wiki/Keatonesque), [S: Ebert](https://www.rogerebert.com/reviews/great-movie-the-films-of-buster-keaton). The character must not know it is funny. Gaulier puts it as play "for the feelings, not for the laughs." [S](https://www.opb.org/article/2026/02/01/at-france-s-famed-gaulier-clown-school-failure-is-the-lesson/)
- **The take and the double take.** A take is a physical reaction to seeing something. A double take is a glance, a beat of non-registering, then a second, larger look. It depends on timing. [S](https://en.wikipedia.org/wiki/Double-take_(comedy)). For realist deadpan, use the **"micro-take"**: the eyes return to the object, and nothing else moves.
- **The Office (UK).** Shot as a one-camera documentary. Gervais says he "knew how I wanted the actors to act." Characters are always aware of the camera, so **looks to camera** are the punchline device. [S: Empire, paywalled](https://www.empireonline.com/tv/features/the-office-25-anniversary-ricky-gervais-interview/), [S: BCG](https://comedy.co.uk/tv/the_office/about). The claim that UK looks are rarer and harder-hitting than the US version comes from a weak source. [W](https://buildstatus.puri.sm/office-uk-tv-series)
- **Detectorists.** Critics call it "beautifully underplayed." Crook rejects the label "gentle." Silences between characters carry the comedy. [S: The Ringer](https://www.theringer.com/2018/01/15/tv/detectorists-mackenzie-crook)
- **Fleabag.** Direct address makes the viewer a confidant. Series 2 destabilises that role, because another character notices the looks. [P: Gibbons and Whiteley](https://eprints.whiterose.ac.uk/176312/6/0963947020983202.pdf). No primary interview with the director on staging was found.
- **Status (Yale "Play"; Keith Johnstone's improv tradition).** Comedy in a flat-share is status see-saws: who sits, who stands, who holds the remote, who looks away first. [P: Yale course](https://bulletin.yale.edu/bulletins/drama/2023-2024/acting-mfa-and-certificate)

**Comedy rules that follow from the sources (applied in the FLAT 4B example):**
1. The **joke lives in the listener's shot.** Cut to the person *receiving* the line, who is still and does not react (or reacts with one micro-change).
2. **Hold after the line.** Leave 0.5–1.0 s of silence before the reaction or the cut. That is Ray's dictated pause, and the comic "pregnant pause."
3. **No lens contact.** If a project deliberately wants direct address (the *Office*/*Fleabag* device), record it in `bible.decisions` before Stage 5, with the shot and framing; never improvised. Otherwise every eyeline goes off-lens; the substitute for a look to camera is a post push-in on an off-axis face (`screenwriting-comedy.md` 2.4).
4. **Nobody laughs on screen at a joke.** Mirth stops at *smita*.

---

## 4. AI performance direction

### 4.1 Tool constraints that shape everything
- **Kontext:** describe **only what changes**, state what stays ("while maintaining the same facial features and hairstyle"), and use specific verbs ("change the clothes," not "transform"). [P: BFL](https://docs.bfl.ai/guides/prompting_unified_reference.md). Change one thing per pass (expression, *or* pose, *or* gaze). Chain at most 3 single-change passes from an approved frame; re-score ArcFace after each; if the score drops by more than 0.05, restart from the approved source.
- **LTX:** 4–8 sentences in one flowing paragraph, present tense, the action as a beginning-to-end sequence. "Express emotions through physical cues," not "sad." Put dialogue in quotes with cues like "A beat." between lines. **Each added action or character risks being dropped.** [P: LTX guide](https://ltx.io/blog/prompting-guide-for-ltx-2), [P: ComfyUI ≤200 words](https://docs.comfy.org/tutorials/video/ltx/ltx-2). In ≤5 s, budget **one action plus one reaction**.
- **Kokoro:** the only levers are text, `speed` and segmentation. Input is split on a pattern (newline in the README example), and `[word](/IPA/)` overrides pronunciation and stress. [P: Kokoro README](https://raw.githubusercontent.com/hexgrad/kokoro/main/README.md), [P: misaki G2P](https://raw.githubusercontent.com/hexgrad/misaki/main/README.md). There are no emotion controls, so **timing is the whole performance**:
  - **Pauses are placed, not prompted.** Within a cue (one clip), lines are 0.15 s apart only. Any beat of 0.7 s or more lives in the edit: make the phrase its own cue and set the gap in the cut. Punctuation's pause effect is observed but undocumented, so don't rely on it.
  - **Hesitation** is written as a self-interruption in text ("I— no. Fine.") and rendered as two cues; the gap between them is set in the edit.
  - **Deadpan speed** is about 0.9–0.95. Speed is not emotion; changes of 0.05 are audible.
  - **Short sentences**, the stressed word **last** in the phrase (English puts the nuclear stress at the end), and no exclamation marks for deadpan.
  - A "voice catch" (svarabheda) is the line cut mid-word, with the second half rendered as a new cue; the edit places it 300–400 ms later.

### 4.2 Before → after (generic → playable)

| # | Tool | Generic (dead) | Playable (behaviour, cause, timing) |
|---|---|---|---|
| 1 | Kontext | "Make her look sad." | "Lower her gaze to the phone in her lap, upper eyelids slightly lowered, mouth closed and relaxed, shoulders dropped half an inch, thumb resting still on the screen, while maintaining the same face, hair and clothing." |
| 2 | Kontext | "He is angry." | "Change only his expression and hands: jaw set, lips pressed together, nostrils slightly flared, eyes fixed on the sink off-frame left, both hands gripping the counter edge. Keep identity, lighting and framing identical." |
| 3 | Kontext | "She is happy to see him." | "Smile with lips closed, eyes narrowing slightly at the outer corners, head tilted a few degrees toward the doorway, no teeth visible." (*smita*, AU6+12) |
| 4 | Kontext | "Talking to camera." | "Eyes looking past the lens to frame right at eye height toward the flatmate, head turned 15° away from camera." (off-lens eyeline) |
| 5 | LTX | "She is nervous before the call." | "Medium close-up. She sits on the bed edge holding her phone in both hands. She taps the call button, cancels it, smooths her sleeve once, then taps it again and lifts the phone to her ear. Her eyes stay on the floor. Static camera." (Meisner activity, dab effort) |
| 6 | LTX | "He reacts with shock to the news." | "Close-up. He is chewing toast. Off-screen, a door slams. He stops chewing mid-bite and his eyes move to the right; nothing else moves for the rest of the shot. He does not blink." (micro-take, kinesthetic response) |
| 7 | LTX | "They argue in the kitchen." | "Two-shot. She wipes the counter in widening circles toward where he stands at the fridge. He steps aside without looking at her and keeps reading the milk carton's date. She keeps wiping the same spot." (objective by action, spatial relationship) |
| 8 | LTX | "She listens to him talk." | "Close-up of her, listening. Her eyes stay on his eyes, off-camera left. She is still. Halfway through she blinks once, slowly, and keeps folding the T-shirt in her hands." (listener blink at the phrase end, independent activity) |
| 9 | LTX | "Hiker feels awe at the mountain." | "Wide shot, back three-quarter view. The hiker stops walking. Her hands drop from the pack straps. She stands still while the wind moves her jacket. After a moment she exhales a cloud of breath. The camera holds." (vibhava in frame, stillness, conditioning force) |
| 10 | LTX | "He's tired and cold." | "His shoulders are raised to his ears, his hands pulled into his sleeves; he blows into his cupped fists and stamps his feet twice, breath visible, eyes half-closed against the wind." (Hagen conditioning forces) |
| 11 | LTX + dialogue | "She sarcastically says 'great'." | "She keeps looking at her laptop and says flatly, 'Great.' A beat. She types one more word. She does not look up." (deadpan: no face change, action continues) |
| 12 | TTS | `Oh my god, I can't believe you ate my food!` at speed 1.0 | Cue 1: `You ate it.` Pause 800 ms (in the edit, over the listener). Cue 2: `The whole thing.` Speed 0.92, no exclamation marks. Picture: the listener chews slowly, then stops. |
| 13 | TTS | `Well... I guess I could maybe help.` | Cue 1: `I could—` Pause 250 ms (in the edit). Cue 2: `Fine.` Speed 0.95. Ray's hesitation, a broken line. |
| 14 | Kontext / LTX | "Laughing hard at the joke." | "Breath escapes through the nose once; the corners of her mouth press in to stop a smile; she looks down at her bowl." (suppressed laugh beats open laughter on screen) |

### 4.3 Negative prompt bank (stage 1 "unlearning")
- **LTX full mode only** (FLUX.1 Kontext [dev] takes no negative prompt; LTX `--distilled` ignores it): `smiling, grin, teeth showing, looking at camera, eye contact with viewer, posing, exaggerated expression, raised eyebrows, open mouth, mugging, theatrical gesture, hands near face, pointing, thumbs up, head tilt pose, glamour lighting on face, beauty filter, symmetrical stare`
- **For listeners in LTX:** `nodding repeatedly, talking, lip movement, blinking rapidly, looking around`
- Drop items per shot when the beat needs them: `smiling` where the smile is the beat (`"smile": true` in shots.json), `raised eyebrows` and `open mouth` for surprise, `pointing` when the point is the action.

### 4.4 Shot-level direction template (write one per shot before generating)
`CAUSE (vibhava): what they just saw or heard · OBJECTIVE: verb + target · ACTIVITY: hands busy with what · EFFORT: Laban word · EYES: where, blinks · STATUS: up or down · SIZE: pinch → ouch cap · HOLD: seconds of stillness after the beat · LINE: clips + pauses + speed`

---

## 5. Performance audit: how an acting teacher would watch the take

Run this on every generated clip and keyframe. Watch with sound off first, then with sound.

1. **Can you name the verb?** In one transitive verb, what is the character doing *to* someone? If you can only name an adjective ("sad"), regenerate. (Weston; Kazan's spine)
2. **Is there a cause?** Is the vibhava visible in this shot or the previous one? A reaction with no cause reads as mugging.
3. **Eyes.** Off-lens (direct address only where `bible.decisions` records it)? One fixed target, not wandering? Listener blinks rare and at phrase ends; speaker blinks allowed? No dead, unblinking 5 s stare (that reads as uncanny, not still)?
4. **Mouth.** No default smile and no teeth unless the beat is joy? A listener's lips not moving (no ghost lip-sync)?
5. **Hands.** Busy with a real, specific task, or still? Never floating near the face or gesturing at nothing?
6. **Pinch → ouch.** Is the response the right size for the stimulus? A big face for a small line is the most common AI failure.
7. **One beat per clip.** Count the expression changes. More than two in 5 s means regenerate or split the shot.
8. **Stillness.** Does the body settle after the action, or keep "acting"? Ask for a hold if it doesn't.
9. **Status and space.** Is the distance between bodies saying what the scene says? Who looks away first?
10. **Laban consistency.** Is the character moving in their home effort? Off-model movement breaks identity as surely as a face change.
11. **Timing (sound on).** Is there a pause before the punchline and after it? Is the reaction shot long enough to land (≥1 s of stillness)?
12. **Sattva check.** Is there one small involuntary sign (breath, swallow, tremor, voice catch) where the moment needs it, and *only* one?
13. **Comedy check.** Does anyone on screen seem to know it's funny? If yes, cut or regenerate.
14. **Kuleshov test.** Cover the context shot. Does the face alone over-explain the emotion? If yes, it is too big. Neutralise it and let the cut work.

---

## Known gaps
- NSD's detailed module syllabus (named folk forms and teachers per semester) is only in the prospectus PDF, which was not retrieved. The NSD claims above come from the official course and training pages.
- Weston's *Directing Actors* was checked only through secondary summaries ([S](https://scriptreader.ai/guides/directing-actors-weston), [S: USC course](https://scalar.usc.edu/works/experiments-in-game-based-pedagogy/directing-with-action-verbs-game)). Its core thesis ("actors can control actions, not emotions") and its preference for playable verbs over result direction such as "be angrier" are consistent across them.
- No primary source was found for the Fleabag director's staging method or for Gervais's full interview (paywalled).
- Kokoro's handling of punctuation pauses is undocumented. Test it per voice, or use per-phrase clips.
