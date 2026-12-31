# Critique and presentation: how a creative director reviews and shows the work

An agent judges its own render generously. A design crit does not. Run this after the first render of every
proposal (it feeds the **Critique** line of the art-direction card) and again on the final page. Then present the
run as a case study, not as a log.

## 1. Five tests before the rubric

1. **Squint test.** Look at the render small or blurred. Is
   zone 1 the thing the art-direction card says matters most (the product, the headline, the main action)? If the
   strongest pull is a decorative shape or a before-screenshot, the hierarchy is wrong. "No clear focal point" means
   everything is the same weight: make one thing bigger, darker or more saturated, and quiet the rest.
2. **Thumbnail test.** Look at the render at 300px wide. A designed page still has a recognisable shape: one big
   mass, a clear figure and ground. A template becomes a grey stripe pattern.
3. **Grayscale test.** Imagine it without colour. If hierarchy disappears, colour was doing the job that size,
   weight and space should do.
4. **Swap test.** Swap the client's name for a competitor's. If every headline, image and device still fits, the page
   says nothing about this client (the rival-name test applied to the whole page).
5. **Five-second test.** Cover the page after five seconds and write what it is, who it is for and what to do. If
   any answer is wrong, fix the first screen before anything else.

## 2. The rubric (score 1 to 5, write the evidence)

Score each line from what you see in the render, not from intent. One sentence of evidence per score, pointing at
the place on the page. A 5 needs a reference that does it at least as well, by ID.

| Criterion | 1 | 3 | 5 |
|---|---|---|---|
| **Concept** | no idea beyond "clean" | an idea, applied in places | one idea visible in every section, built from a fact |
| **Hierarchy** | everything the same weight | clear first read, muddy after | first, second and third reads obvious at a squint |
| **Scale contrast** | sizes within 2x | display about 3x body | dramatic, purposeful jumps (5x and up where the genre allows) |
| **Tension** | static, centred, symmetrical by default | one break | a deliberate break that the rest of the grid makes visible |
| **Space** | evenly spread, no grouping | grouped, but margins timid | space as material: generous margins, tight groups |
| **Typographic colour** | uneven grey, widows, wrong figures | clean text, one family doing everything | even texture, pairing with roles, finished punctuation |
| **Image direction** | mood pictures, mixed light and ratios | relevant images, inconsistent | a shot list carried out: one light, one ratio system, intentional crops |
| **Unity and variety** | either monotone or a collage | one system, repetitive | one system with variation in rhythm and scale |
| **Craft** | misaligned edges, default states | aligned, states present | optical alignment, transitions, the production pass done |
| **Genre fluency** (when a style was asked for) | costume: props only | the look without the logic | the logic of the genre applied to this client's facts |

Write the scores in `verification.md` (final) or under the card's **Critique** (proposals). Any line at 1 or 2 is a
change to make before showing the user, not a note. Do not average the scores into one number: the lowest line is
the one that tells you what to fix.

### Score blind when you can

Whoever built the page scores it generously. If subagents are available, give a fresh one only the 1440 and 390
renders, the brief's fact sheet and this rubric (not the art-direction card or the build history) and use its scores
next to yours. Where the two differ by 2 or more on a line, the blind score wins until the render changes. Say in
`verification.md` which scores were blind.

### Second lens: an awards jury

Award juries (Awwwards publishes its weights) score design 40%, usability 30%, creativity 20% and content 10%. Use it
as a check on balance, not a target: a page that scores high on the rubric's concept and tension but would lose most
of the usability 30% (hidden navigation, scroll-jacking, text over moving images) is not finished.

## 2b. Usability lenses (from the standard texts, in our own words)

Run these on the render after the rubric. Each is a question with something to look at, not a theory to cite. Write a
finding only when the answer is no, and name the place.

| Lens | Question to ask of the render |
|---|---|
| Self-evident (Krug) | Can a first-time visitor tell what each link and button does without reading help text? Clever labels lose to plain ones. |
| Trunk test (Krug) | Dropped on any inner page: is the site name, the page name, the main sections, where you are, and how to search (if there is search) all visible? |
| Signifiers and feedback (Norman) | Does everything clickable look clickable, and does every action show a result within 100ms (pressed state, spinner, message)? |
| Mapping and constraints (Norman) | Are controls next to what they change, and are impossible inputs prevented rather than reported after submit? |
| Hick | Is the number of choices on each screen as small as the task allows, with one recommended path? |
| Fitts | Are the main action's targets large and close to where the eye and pointer already are? 44px on touch. |
| Jakob | Do common parts (logo top-left links home, cart top-right, search icon) work the way users already know? Break a convention only on purpose. |
| Proximity and common region | Do related items sit closer to each other than to unrelated ones, before any box or line is added? |
| Von Restorff | Is exactly one thing visually different on each screen, and is it the main action? If three things are highlighted, none is. |
| Serial position | Are the most important items first and last in navigation and lists, not buried in the middle? |
| Zeigarnik and goal gradient | Does a multi-step task show progress and how much is left? |
| Tesler | Is complexity the system can absorb (defaults, autofill, sensible units) taken off the user? |
| Progressive disclosure | Are advanced options one step away instead of on the first screen? |
| Pragnanz | Do the shapes read as simple figures at a glance, or does the eye have to work out what belongs together? |
| Aesthetic-usability | Is the polish hiding a usability fault? Visitors forgive small faults on a beautiful page, not large ones. |
| Recognition over recall | Are earlier choices still visible when the next step depends on them? |
| Defaults | Who benefits from the preselected choice? Flag options that add cost or share data without an informed choice. |
| Completion | Does the final screen show what happened, what remains pending and where to find the receipt? |
| Microinteractions (Saffer) | For each small interaction: is the trigger clear, are the rules predictable, is the feedback visible, and does it behave the same the second time? |

Book-level rules the rubric does not cover, kept short:
- **Refactoring UI:** design the feature before the layout; build hierarchy by making secondary things quieter, not
  the primary louder; a label is a last resort when the value explains itself; pick from a fixed spacing and type
  scale, never by eye; shadows express elevation, one light source.
- **Butterick, web typography:** body text is the priority; on screens body is usually 15 to 25px, line length 45 to
  90 characters, line spacing 120 to 145% of the size; use real quotes, apostrophes and dashes.
- **Apple HIG:** content first and chrome quiet; 44pt minimum hit target; motion explains where things come from and
  go; support Dynamic Type, dark mode and reduced motion when building for Apple platforms.
- **Lean UX:** write each design change as a hypothesis with the signal that would prove it wrong. The brief's three
  aesthetic hypotheses follow this; the critique says which held.

## 3. Writing critique like a creative director

- Specific and located: "the price sits in the same grey as the caption, so it disappears at a squint", not "the
  hierarchy could be stronger".
- One cause per note, and the change: "headline at 48px is 2.4x body; set it at 88px and cut it to six words".
- Compare against the references by ID: "R04 sets the product at 60 percent of the first screen; ours is at 25".
- Say what works, once, so it is kept in the next round.
- Never "make it pop", "more premium", "modernise". Those are requests for a critique, not a critique.
