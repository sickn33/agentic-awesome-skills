---
name: local-business-demo-pitch
description: "Run demo-first local business outreach: verify a shop's facts, build a demo site, draft a pitch for human approval, and track follow-ups. Use to find first website clients."
category: marketing
risk: critical
source: https://github.com/yahyaghourab/local-business-demo-toolkit/tree/02595fbccd4e8dafb50a43581b4084528e0bd5e1/skills/local-business-demo-pitch
source_repo: yahyaghourab/local-business-demo-toolkit
source_type: community
date_added: "2026-12-17"
author: yahyaghourab
tags: [local-business, outreach, web-design, demo-first, small-business]
license: MIT
license_source: https://github.com/yahyaghourab/local-business-demo-toolkit/blob/02595fbccd4e8dafb50a43581b4084528e0bd5e1/LICENSE
---

# Local Business Demo Pitch

## Overview

Win local business clients demo-first: build the website before pitching
it, then send one short message with the link. Instead of cold-pitching
"I build websites" and asking an owner to imagine the result, the agent
finds a business with a visible web gap, verifies its facts from its own
posts and listings, builds a one-page demo, drafts the pitch for explicit
human approval, and tracks replies and one follow-up.

This differs from general marketing or copywriting skills: it is an
operational outreach pipeline with hard ethics gates (verified facts only,
disclosed demo, no spam, human approves every send), extracted from a
real 15-pitch run. Honest status of that run: replies pending, no revenue
claimed. The full playbook, EN/AR pitch templates, tracker, and companion
design/copy skills live in the source repository.

## When to Use

- The user wants to find local business clients (cafés, barbershops,
  restaurants, studios) for website or design work.
- The user asks to build a demo website for a specific shop, pitch it, or
  follow up on pitches already sent.
- The user has no clients or portfolio yet and needs a way to show real
  work to real businesses.
- Not for mass cold outreach, purchased lead lists, or businesses the user
  has no plausible offer for — use a general marketing skill for strategy
  questions instead.

## Prerequisites

- Inputs: the user's offer, target vertical/region, and how many targets
  to work (default one at a time).
- Research access to the business's public posts/profile/listing.
- A way to build and host a one-page demo (any static host or artifact
  tool the user approves).
- Sending requires an account/connector the user has authorized (e.g. a
  social DM account); without one, hand the user the final text to send
  themselves. Publishing a public demo link and sending any message are
  state-changing external actions and need explicit approval each time.
- No paid API is required. Costs, if any, are the user's normal hosting
  or domain costs after a client says yes.

## How It Works

### Hard rules (never break these)

1. **Verified facts only.** Never invent prices, hours, phone numbers,
   reviews, ratings, or offers. Unverified details are omitted or flagged
   to the user — never filled in plausibly.
2. **Human approves before sending.** Show the user the exact pitch or
   reply text and send only on their explicit approval for that business.
   Approval never carries to the next shop or the next message.
3. **No spam.** One pitch, one follow-up nudge, then stop. Any decline
   ends contact immediately.
4. **Disclose the demo.** Every demo carries a discreet "Demo concept —
   not the official site" footer. Never impersonate the business.
5. **No price in the first message**, unless the user explicitly decides
   otherwise. No fake urgency, scarcity, or proof anywhere.

### 1. Pick a target

Prefer a business with a timing hook and a visible gap: recent or
upcoming opening, running promotion, active social posting, and no real
website (or only a booking/menu link). Confirm the owner is reachable:
the exact handle the business itself publishes, the business account
rather than a fan or similarly named one, owner name if public. Keep a
short backup list (name, handle, one line on why). Respect the count,
vertical, and region the user sets.

### 2. Verify facts, fill the brief

Check against the business's own posts, profile, and listing, in that
order of trust: exact name spelling, owner name, location, current
hours, phone/WhatsApp (character by character), booking/ordering link,
services or menu, prices **only if published**, current offer and its
dates, the hook, and exact customer phrases worth echoing. Record
everything in a demo brief, sourcing each fact. Flag conflicts between
sources; list unknowns that must stay off the demo. Build in the
customers' language from the start, including RTL layout where needed.

If the brief cannot name the one action the page drives (book, call,
WhatsApp, order, directions), stop and resolve that before building.

### 3. Build the demo

Keep the one-page demo local or access-controlled by default. Use only original or
authorized assets, including photos, logos and copy. Simulate the primary action
with inert controls. No live forms, bookings, payments or real transactions.
Check layout and controls at desktop and ~390px mobile widths. Require explicit
approval for the exact audience before sharing or publishing. Verify logged-out
access is blocked for private previews and works only for approved public demos.

### 4. Draft the pitch, get approval

Structure: who the user is (one line) → specific hook (opening, promo,
their tagline) → the gap, gently → demo link → one easy ask ("Open to a
quick chat?"). 3–5 short lines. Show the exact final text; send only on
approval. Promise only what the user can deliver on the stated timeline,
and settle a price range and floor with the user before the first reply
arrives so a yes doesn't stall.

### 5. Track, follow up, watch

Log each pitch as it goes out: business, handle, demo link, sent
date/time, hook used, follow-up date (3–5 days out; sooner only for a
real opening/promo deadline). The real tracker is private — never commit
it to a public repo. When the follow-up date arrives, bring the user a
ready-to-approve nudge that changes the angle — never "just checking
in," never sent unapproved. After one nudge with no reply, mark it dead
and stop. Monitor replies only with explicit permission for the specific account,
threads, frequency and time window. Stop on expiry or revocation. Summarize
relevant replies privately and obtain separate approval before responding.

### 6. Close and launch

On interest: answer their question first, state price once with what's
included and a half-deposit / half-on-launch split, name what's not
included (payments, new booking system, logo, ongoing management are
priced add-ons, never free promises). Before launch: scope as sold, no
demo footer/placeholders, every button verified, contact details
character-checked, forms and payments tested only in a sandbox with synthetic
data. Verify a double click creates one simulated charge and no real payment.
Check mobile, logged-out access, domain and HTTPS. Transfer ownership securely
through the provider's account invitation and transfer controls. Verify owner
access and revoke temporary access. Never share credentials. Final payment
only after acceptance.

### Verify the result

Observable success at each gate: brief with sourced facts, demo checked
at desktop and mobile widths, exact pitch text approved by the user,
tracker row logged, any authorized replies summarized privately. If verification
is incomplete (link not checked logged-out, facts conflicting), report
that plainly instead of sending.

## Examples

```text
User request: "Find me a café that just opened near me and pitch them a website."
Inputs: Offer (one-page website), region, count = 1, authorized DM account.
Expected result: One target with a timing hook, a sourced facts brief,
a mobile-checked demo with a demo-concept footer, and the exact pitch
text shown for approval — nothing sent until the user approves.
```

Illustrative only; the source repo documents a real 15-pitch run with
replies pending and no revenue claimed.

## Limitations

- Reply rates are unproven: the originating run (15 pitches) had replies
  still pending at publication. This skill systematizes the attempt; it
  does not guarantee clients.
- Businesses with too few verifiable public facts must be skipped, even
  if they look like good targets.
- It cannot send messages without an authorized account/connector, and
  platform rules and rate limits still apply.
- Walking in or a warm introduction often beats a cold DM when the user
  knows the business or can visit.

## Safety and side effects

Reads public business information; writes demo files and a private
tracker; external side effects (publishing a demo link, sending a pitch
or follow-up, replying to a business) happen only with explicit human
approval for that exact action and text. No spam: one pitch, one
follow-up, then stop. Demos are disclosed as concepts and never
impersonate the business. Keep the real tracker, personal data, and any
credentials out of public repos and outputs. Risk is `critical` because
approved sends change external state, even though every send is gated.

## Sources and related skills

- Source repository (playbook, templates, tracker, companion
  `demo-site-design` and `pitch-copy` skills):
  https://github.com/yahyaghourab/local-business-demo-toolkit
- Pinned upstream revision:
  `02595fbccd4e8dafb50a43581b4084528e0bd5e1`
- License: MIT, retained in `LICENSE` alongside this skill;
  license_source:
  https://github.com/yahyaghourab/local-business-demo-toolkit/blob/02595fbccd4e8dafb50a43581b4084528e0bd5e1/LICENSE
