---
name: "text-message-animation"
description: "Use for text message animation requests such as “make a fake text message video”, “animate an iMessage conversation”."
risk: "critical"
source: "https://github.com/iart-ai/text-message-video-skills/blob/f19d6d8d0ed470e5e8a32764389f0784563fa319/skills/text-message-animation/SKILL.md"
source_repo: "iart-ai/text-message-video-skills"
source_type: "community"
date_added: "2026-12-13"
license: "MIT"
license_source: "https://github.com/iart-ai/text-message-video-skills/blob/f19d6d8d0ed470e5e8a32764389f0784563fa319/LICENSE"
---

# Text Message Animation

## Limitations

Adapted 2026-12-13 from the [upstream guide](https://github.com/iart-ai/text-message-video-skills/blob/f19d6d8d0ed470e5e8a32764389f0784563fa319/skills/text-message-animation/SKILL.md). Resolve relative file paths in [its source directory](https://github.com/iart-ai/text-message-video-skills/tree/f19d6d8d0ed470e5e8a32764389f0784563fa319/skills/text-message-animation). Review tools in that checkout before use. Confirm installs, data transfers, charges and publication separately. Keep secrets local and preserve originals.

Turn a chat script into a scroll-stopping conversation video: bubbles appear one at a time, a typing indicator pulses before each reply, sounds pop on send, and the thread auto-scrolls to keep the newest message in frame. This is one of the highest-retention faceless short-form formats — a story told in iMessage/WhatsApp/SMS bubbles that the viewer reads like they're peeking at someone's phone.

## When to use

- "Fake text" / chat-story videos for TikTok, Reels, and Shorts (9:16 vertical).
- Animating an iMessage, WhatsApp, or generic SMS conversation from a script.
- Reply/comment-reaction videos where a thread reveals a punchline message-by-message.
- Batch-producing many chat videos from one template + a messages array or CSV.

## Two non-negotiable rules

1. **One message reveals at a time, on a rhythm.** The retention comes from the drip: a beat of typing, then a bubble pops in, then a pause to read. Never dump the whole thread at frame 0 — pace it like a real conversation (a typing indicator before received replies, a short read-gap after each bubble).
2. **The chrome must read as the real app, instantly.** Sent = right, blue (iMessage) or green (SMS) / WhatsApp-green; received = left, gray. Tail on the last bubble of a run, rounded ~18–22px, correct status bar and header. If a viewer can't tell which app it is in the first half-second, the illusion breaks.

## The data model — script first, render second

Everything is one array of messages. Author the story as data; the renderer just plays it. This is what makes the format batchable: one template × N scripts → N videos.

```ts
type Message = {
  from: "me" | "them";        // me = sent (right/blue), them = received (left/gray)
  text: string;
  typingMs?: number;          // show typing indicator this long before the bubble (received only)
  delayMs?: number;           // read-gap AFTER the previous bubble, before this one
  status?: "delivered" | "read";  // receipt under the last sent bubble
  reaction?: "❤️" | "👍" | "😂" | "‼️" | "❓"; // tapback, lands ~400ms after the bubble
};

const thread: Message[] = [
  { from: "them", text: "wait you're WHERE right now", typingMs: 900 },
  { from: "me",   text: "outside your house 🙂", delayMs: 600, status: "read" },
  { from: "them", text: "...", typingMs: 1400, reaction: "❓" },
];
```

Derive every frame timestamp from this array — see "Timing" below. Keep `text`/`from` as the only required fields so a CSV (`from,text,typingMs,delayMs,status`) maps straight in.

## Continue the workflow

Continue with the [local guide](references/guide.md) before carrying out the remaining steps.

Bubble layout & alignment · Staggered appear + typing indicator · Timing — turn the array into frames
