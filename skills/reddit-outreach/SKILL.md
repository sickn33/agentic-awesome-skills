---
name: reddit-outreach
description: "Answer qualifying Reddit threads with one individual, disclosed developer reply per thread: rules and style checked, human approval before posting, no DMs."
category: social-media
technologies: [Reddit]
risk: critical
source: https://github.com/simwai/reddit-research-skills/tree/master/reddit_outreach
source_repo: simwai/reddit-research-skills
source_type: community
license: MIT
license_source: https://github.com/simwai/reddit-research-skills/blob/master/LICENSE
date_added: "2026-12-31"
author: simwai
tags: [reddit, social-media, outreach, community]
---

# Reddit Outreach — individual public replies, behind hard gates

One of four Reddit skills. The others are `reddit_gold_nuggets`,
`reddit_pain_mining` and `reddit_prospect_mining`, all read-only.
This is the family's only write path, and it is deliberately narrow:
one individual public reply per qualifying thread, drafted per
thread, checked, approved by a human, then posted. The governing
principle is restraint: on Reddit, the same pitch sent to many people
is spam, whoever sends it, and accounts are worth more than any
single comment.

Use it to answer Reddit threads where people ask for what the user
offers, with a link to the product where the thread asks for exactly
that.

## Inputs / configuration

Set these before a run; the skill invents none of them:

- **Product.** Name, one-line description, and the link. Plus its
  honest limits: the features it lacks that askers commonly want.
- **Disclosure text.** Who is posting and their relationship to the
  product. Default shape: "I am the developer of [product]", plus
  any further disclosure the user configures (for example how the
  product was built). The disclosure is never optional and never
  hidden.
- **Qualifying need.** The stated pains or asks the product genuinely
  answers, checked against its real feature set. Research from
  `reddit_pain_mining`, or candidates from `reddit_prospect_mining`,
  supply these.
- **Style check.** The checker every draft must pass (a personal
  style profile, a house style guide, or a named editing skill or
  tool). If none is configured, drafts still get a plain-language
  self-check against the voice rules below.
- **Approver.** The human who sees and approves every draft before
  posting. Default: the user themselves. Never the agent.
- **Log location.** The working folder where posted comments are
  logged (see rule 8).
- **Account.** Posting happens through a browser, signed in with the
  user's own Reddit account.

Example: product "ChartFree, a free charting tool with no indicator
cap, chartfree.example"; disclosure "I am the developer of
ChartFree"; qualifying need "users asking for a free alternative
without a two-indicator limit"; approver the user.

## The rules, in order

The defaults below are the safe settings. Configuration may tighten
any rule; it may not loosen rules 2, 4, 6 or the prohibitions.

1. **Qualifying thread.** Someone in the thread explicitly asks for
   what the user offers, or raises the exact problem the product
   solves, in their own words. A thread that is merely on-topic is
   not qualifying. The ask must be verified on the page itself, not
   taken from a research summary.
2. **Subreddit rules checked first.** Before any drafting, read the
   subreddit's rules (sidebar and rules page) for self-promotion,
   developer replies and link posting. A sub that bans
   self-promotion, or requires prior moderator approval the user does
   not have, is skipped entirely. When the rules are ambiguous, the
   conservative reading wins. Fixed rule: never loosen.
3. **One individual comment per thread.** The comment answers that
   thread's actual question, in that thread's terms, and names the
   poster's stated problem before it names the product. No template
   with swapped nouns: if two drafts could be interchanged between
   threads, both are wrong.
4. **Honest disclosure.** The comment states the disclosure text
   plainly, in the comment body, not in a footnote, an edit, or only
   on the profile. Fixed rule: never loosen.
5. **Style check on the final text.** Every draft passes the
   configured style check on its latest, personalised version, after
   all edits. No asterisk formatting, no bolded feature lists, no
   marketing structure: it reads as a developer answering a question,
   because that is what it is.
6. **Human approval, every draft, no exceptions.** The approver sees
   each final draft and approves it before anything is posted. Batch
   approval means the approver sees the whole batch as one changeset
   and decides once; it never means drafts nobody has seen. A vetoed
   or edited draft returns to rule 5 on the edited version. Fixed
   rule: never loosen.
7. **Post exactly what was approved.** The posted text is the
   approved text, byte-identical. Any change after approval returns
   the draft to rules 5 and 6.
8. **Log it.** Same day, in the configured log location: thread URL,
   subreddit, date, the final posted text, and the outcome as it
   develops (replies, score, removal, moderator message). A removed
   comment is logged as removed, with the stated reason; it is never
   reposted elsewhere to make up the number.

A thread that fails any rule is skipped, and the skip is logged with
its reason.

## Voice

Plain developer voice, in the thread's language. Answer the question
first, including the product's honest limits where the thread's ask
touches them (a missing feature is stated, not glossed). The link
appears once, where it answers the ask. No success promises, no
growth claims, no marketing plural, no justifications for posting. If
the thread turns hostile or a moderator objects, stop: reply politely
at most once, log it, and do not argue the rules.

## Absolute prohibitions

- No pitch DMs and no mass chat messages. Reddit's spam rules count
  bulk unsolicited messages as a violation regardless of who or what
  sends them; platform admins remove them in the millions. This skill
  never sends a Reddit DM or chat message, at any volume.
- No copy-paste or near-identical comments across threads, and no
  volume targets. Ten qualifying threads are ten individual drafts
  or fewer posts, never a campaign.
- No posting in subreddits whose rules were not checked, and no
  posting under a second account, a borrowed account, or a misleading
  identity.
- No engagement bait: no asking others to upvote, reply or
  cross-post.

## Failure modes

- A comment removed by moderators or filters: log it, read the
  stated reason, and treat the subreddit as closed for this skill
  until the user decides otherwise.
- Approver unavailable: drafts wait. Nothing is posted to keep a
  schedule.
- A thread that qualified at research time but has since been locked,
  deleted or answered conclusively by someone else: skip it. A late
  pitch in a settled thread reads as spam even when the draft is
  good.
