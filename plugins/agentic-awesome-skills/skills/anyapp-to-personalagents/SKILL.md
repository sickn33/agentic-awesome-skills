---
name: anyapp-to-personalagents
description: "Rebuild what an app is for as a personal agent loop for one person, run by hand: a language course, a podcast, a training log. Use when someone names an app and wants their own version."
category: productivity
risk: critical
source: community
source_repo: yuzhang-zhong/AnyAPP-to-PersonalAgents
source_type: community
license: MIT
license_source: https://github.com/yuzhang-zhong/AnyAPP-to-PersonalAgents/blob/085ce93687c448114d6574edcaaf545a177f1bb5/LICENSE
date_added: "2026-12-21"
author: yuzhang-zhong
tags: [personal-agent, workflow, planning, spaced-repetition, learning]
---

# AnyApp to Personal Agents

## Overview

An app is a loop: a job someone hires it for, a unit it hands over, sources, a recipe, memory and a rhythm. This skill has the agent run that loop itself for one person, without opening, signing in to or copying the app. "Make me a Duolingo for my Osaka trip" becomes ten-minute sessions built from the person's itinerary, with spaced review of what they missed.

This is the planning workflow on its own: no scripts, with state kept in one Markdown file. The full project adds 30 ready blueprints, a generator and a learning runtime; see Sources below.

## When to Use

- The person names an app and wants their own version of it ("turn Ximalaya into my own podcast", "a Keep that plans my next week").
- The person asks what their agent could do in place of an app.
- Not for operating the app itself (posting, booking, paying, messaging): use that app or its official connector.

## Prerequisites

The ability to write one file. Web search helps for checking facts and language; without it, the agent works from the person's own material and says nothing was freshly checked. Nothing is sent anywhere and nothing costs money.

## How It Works

### 1. Fit gate

Ask one question: what does the person get from this app that they would miss?

| Value | Verdict | Loop |
|---|---|---|
| things to read, watch or hear | rebuild | **feed**: make it for them, on a rhythm |
| drills, lessons, cards, quizzes | rebuild | **coach**: write the exercises, keep the schedule |
| an answer, a recommendation, a plan | rebuild | **guide**: research it and lay it out |
| work done on their own files | companion | **studio**: do the work next to the app |
| sense made of what they log or export | companion | **ledger**: review what they export |
| other people, live supply, money, hardware | network-bound | say it cannot be rebuilt, and why |

If the app has an official connector or MCP server, connect that instead and build only what it cannot do.

### 2. Write the blueprint

Answer seven questions, briefly: the **job**; one **unit** (what, format, size); the **sources**, without the app; the **stages** that turn sources into a unit; the **state** kept between units; the **rhythm**; and the **feedback** that tunes the next unit. Add what **stays in the app** and the **checks** that must hold before delivery. Mark any stage where the person confirms (a taste check) and any condition that sends work back to an earlier stage. For each optional capability (web, voice), write a fallback that still delivers.

### 3. Run it now

1. Ask the blueprint's setup questions once, in one message. Accept "you choose".
2. Run the stages in order and deliver the first unit in the same turn. Setup is not a result.
3. Keep `state.md` in a folder the person can find, defaulting to `~/.anyapp/<slug>/state.md` (for the Osaka example, `~/.anyapp/duolingo/state.md`): their answers, the cards or history, ratings and a short log. Say where it is, and use another folder if the person prefers one.
4. For a coach loop, move each card through review intervals of 1, 2, 4, 7, 15 and 30 days: again means tomorrow, hard keeps the interval, good moves to the next, easy skips one.
5. Ask for feedback where the blueprint says to, and use it for the next unit.

## Examples

An illustrative request and what the agent does, not a measured test:

```text
User request: Make me a Duolingo for my Osaka trip in March. I know hiragana and about 50 words.
Inputs: one line of the person's itinerary (airport, train to Namba, a booked izakaya dinner)
Expected result: the three setup questions asked once, eight cards drawn from the itinerary with each phrase
checked against a source or marked unconfirmed, a ten-minute session, and each card's next review date in state.md
```

`references/example-duolingo-osaka.md` is a full first session for "Make me a Duolingo for my Osaka trip in March": the three setup questions, eight cards from the itinerary, verification with sources (one card marked unconfirmed), a session excerpt, the text fallback for speaking, the wrap and the review schedule. The learner's answers in it are illustrative.

## Limitations

- Without a runtime there is no learned recall model or ranking: review follows the fixed ladder above, and the agent finds what is due by reading `state.md`.
- It cannot rebuild apps whose value is other people, live inventory, payments or a device.
- Recurring runs need a host that can schedule; otherwise it runs when the person asks.

## Safety and side effects

Writes `state.md` to the person's disk, by default at `~/.anyapp/<slug>/state.md`: that file holds their answers, cards, ratings and log, so it persists between sessions and is readable by anything with access to their home folder. It writes nothing else. Never signs in to, scrapes or automates the app, and never copies its paid or licensed content; everything is made new from public sources and the person's own material. Drafts and plans only: nothing is posted, sent, paid, booked or applied for. For health, money and law, it gives information, not advice to act on.

## Sources and related skills

- Upstream project, MIT: https://github.com/yuzhang-zhong/AnyAPP-to-PersonalAgents (pinned at 085ce93687c448114d6574edcaaf545a177f1bb5), with 30 blueprints, a fit gate and a generator for a standalone skill with a learning runtime.
- App names and icons are trademarks of their owners; this skill is not affiliated with or endorsed by the apps it references.
