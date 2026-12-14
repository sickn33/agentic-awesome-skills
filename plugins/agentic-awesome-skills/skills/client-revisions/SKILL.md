---
name: "client-revisions"
description: "Use for client revisions requests such as “stop scope creep”, “limit revision rounds”."
risk: "safe"
source: "https://github.com/iart-ai/freelance-motion-skills/blob/fbee875e94fd2c8cbc499b7d259a1d228220516a/skills/client-revisions/SKILL.md"
source_repo: "iart-ai/freelance-motion-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/freelance-motion-skills/blob/fbee875e94fd2c8cbc499b7d259a1d228220516a/LICENSE"
---

# Client Revisions

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/freelance-motion-skills/blob/fbee875e94fd2c8cbc499b7d259a1d228220516a/skills/client-revisions/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/freelance-motion-skills/tree/fbee875e94fd2c8cbc499b7d259a1d228220516a/skills/client-revisions).

Control revision rounds and scope creep on motion projects: define what a revision is, cap rounds in the SOW, collect feedback the right way, translate vague notes into actionable changes, and decline out-of-scope work politely as a change order.

## When to use

Use when feedback is mounting, when a client keeps adding "small tweaks," when the SOW needs revision language, when a vague note ("make it pop") needs decoding before touching the file, or when a request has clearly crossed into new work and needs a change-order reply.

## Decision tree — classify every note before touching the file

The whole skill is one judgment applied per note: *is this a revision, a new request, or just vague?* Run each note through this before opening the project.

```
A note arrives.
├─ Is it vague ("make it pop", "feels off")?
│   └─ YES → translate to a decidable choice + ask for a timestamp.
│            Do NOT act yet. Re-classify once it's concrete.
└─ Is it concrete?
    ├─ Does it change something ALREADY approved in brief/board?
    │   (timing, palette colour, approved-copy edit, a fix)
    │   └─ YES → REVISION. Counts against the round cap. Do it.
    └─ Is it anything NOT in the approved brief/board?
        (new scene, +runtime, new concept, new ratio, new asset,
         reversing an approved decision, "let's also try…")
        └─ YES → NEW REQUEST. Send the change-order email. Quote it.
                 Do NOT silently absorb it.

Is feedback scattered across people/messages?
└─ YES → STOP. Send the consolidated-feedback request first; one
         document, all stakeholders, conflicts resolved by the client.
```

Decision rule: when unsure whether a note is a revision or new request, ask "was this decided and approved already?" If yes → revision. If it adds, replaces, or reverses → new request.

## The core distinction: revision vs new request

This single line prevents most disputes — put it in the SOW and the feedback request:

- **A revision** = a change to something that was already in the approved brief/board (adjusting timing, colour from the palette, swapping an approved word, fixing a glitch).
- **A new request** = anything not in the approved brief/board (a new scene, added second of runtime, a different concept, a new aspect ratio, a logo not previously supplied, "let's also try…").

Revisions are included up to the cap. New requests are change orders, quoted and scheduled separately. State this before round 1, not after the dispute.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

SOW revision-cap language · Workflow when feedback arrives · Consolidated-feedback request template
