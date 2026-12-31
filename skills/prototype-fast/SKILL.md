---
name: "prototype-fast"
description: "Builds a throwaway playable prototype in about an hour to answer one question, usually \"is this mechanic fun?\": a one-question brief, a greybox, a debug HUD, a playtest and a keep, kill or retune call."
risk: "critical"
source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/workflows/prototype-fast/SKILL.md"
source_repo: "gamedev-skills/awesome-gamedev-agent-skills"
source_type: "community"
date_added: "2026-12-13"
license: "Apache-2.0"
license_source: "https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/LICENSE"
---

# Prototype Fast

## Limitations

Adapted 2026-12-31 from the [upstream guide](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/workflows/prototype-fast/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/1963ef1e45628f2e7ade9acf23ef5f2cb09c0c74/skills/workflows/prototype-fast). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals. Match the project’s engine version. Test the smallest playable case before integrating.

Get a mechanic playable fast to learn whether it is worth building. The output is a
**decision** (keep, kill or retune) written in `BRIEF.md`, not a product. A pitch slice
can also demonstrate target quality.

## When to use

- Validating one mechanic or "what if", a quick slice of one interaction, or de-risking an idea
  before committing real time.

**Not for:** a jam with a deadline and submission (`game-jam`); level layout and blockout
(`level-design`); shipping (`steam-publish`, `itch-publish`); the production build of a
validated feature (engine or genre skill).

## Workflow

1. **Write the brief first** to `prototypes/<idea>/BRIEF.md` (Pattern 1): the uncertainty
   that could change the design, the core verb, keep and kill signals and the user's
   timebox. Confirm it with the user unless their request already states the question.
   Two questions means two prototypes. One that tests everything decides nothing.
2. **Default to throwaway, and contain it.** Build in `prototypes/<idea>/` (in Unity,
   `Assets/Prototypes/<idea>/`) or a test scene the main game never imports. Hard-code
   values as named constants (step 4). One file is fine. Add structure only when
   the user says the code will grow, and then follow the existing architecture. Prototypes
   that pretend to be production code rot into the shipping codebase.
3. **Greybox everything but the verb.** Boxes, capsules, the engine's default font, no
   audio or one debug beep. If the question depends on music, lighting or a camera, make
   that part real too.
4. **Instrument the question.** Show the values being judged (speed, timing window, time
   to first success) in a debug HUD or trace. Put tuning values in named constants at the
   top of the file, so a retune is a one-line change.
5. **Run it yourself first** (Verify). Try the mechanic, make a deliberate mistake, then
   retry. A self-test shows whether the mechanic works, not whether others want to replay it.
6. **Get an uncoached playtest.** Ask the user to play without explanation and report: did
   they do the core verb unprompted, how long did it take, did they replay, what felt off?
   If someone else can play, ask the user to watch them and report the same.
7. **Make the call against the brief** and add the RESULT line to `BRIEF.md`: keep (plan a
   rewrite in the real project), kill (one line on what was learned) or retune (change one
   constant and play again). Without a playtest yet, mark the result provisional.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Vertical slice · Patterns · Verify
