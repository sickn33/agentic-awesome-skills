---
name: serialized-episode-production
description: "Produce and publish recurring narrated audio or video episodes with voice, narration-quality, and account preflight checks before release."
category: media
technologies: [text-to-speech, audio-production, video-production, subtitles, podcasting, youtube]
risk: critical
source: https://github.com/lhxzw777-hue/serialized-episode-production/blob/2aa11d153b65fdb7b3ecbfd8d3f78212e56fb65c/SKILL.md
upstream_commit: 2aa11d153b65fdb7b3ecbfd8d3f78212e56fb65c
license_source: https://github.com/lhxzw777-hue/serialized-episode-production/blob/2aa11d153b65fdb7b3ecbfd8d3f78212e56fb65c/LICENSE
source_repo: lhxzw777-hue/serialized-episode-production
source_type: community
date_added: "2027-01-01"
author: lhxzw777-hue
tags: [podcast, audio-drama, narration, serialized-content, publishing, sleep-stories]
license: MIT
---

# Serialized Episode Production

## Overview

Workflow for producing and publishing recurring narrated audio or video episodes on the user's own channels. It plans each series once into a reusable template, proves voices can actually generate, transcription-checks every narration, preflights accounts before any release time is promised, and verifies each destination on its public page.

Before sending scripts, images, voice samples or recordings to an external generator, identify the provider, data, rights, retention and cost. Obtain approval for that transfer and spend. Keep credentials private. Stage versioned files locally. The user performs uploads, scheduling, publication and changes to existing releases. Treat the publishing steps below as a checklist for that handoff.

## When to Use

- Launching or reviving a recurring narrated series (podcast, sleep stories, serialized fiction, explainer episodes).
- Running a daily or multi-episode-per-day production cadence without dropping quality checks.
- Choosing or replacing a narration voice, or diagnosing garbled synthesized narration.
- Pausing or retiring a series cleanly without deleting its materials.

## Prerequisites

- Approved series plan: audience, episode length, cadence, title pattern, cover style, destinations.
- A narration route (human recording or text-to-speech) whose voices are test-generated under the current account plan.
- The user's own publishing accounts/channels, verified to belong to the signed-in account.
- A topic ledger of episodes already covered, including pre-revival episodes.

## How It Works

### Plan a new series or format before producing it

- Present a short plan and wait for approval when a series, platform or format is new, unless the user told you to just build it. Cover the audience, episode length, cadence, title pattern, cover style and what each destination version looks like.

- State the visual plan in concrete numbers for a video version. Say how many images an episode uses, how often they change, the aspect ratio, where subtitles sit and how large they are, and name comparable channels or shows whose style the plan follows.

- Verify the existing format of a series you are reviving from its published episodes or from the user before recommending a change. Episode counts and statistics do not show whether a show was solo narration or a two host conversation, so do not infer the format from metadata.

- Write the approved settings into one template per series and reuse it every episode. Keep templates for parallel series separate, since voice, length, cover style, subtitle placement and posting time differ between them and must not bleed across.

- Write template preferences as checkable numbers where they can be checked, such as a duration range, a script length range and a subtitle character limit. Check the finished episode against those numbers and hold it back when it falls outside the agreed range instead of publishing and explaining after.

- Keep a ledger of topics or people already covered, including episodes from before a revival, and check the next episode and its closing preview against it before recording. When a repeat turns up, present it as a choice with a prepared alternative rather than presuming it is an error, since retelling an old topic in the new format may be exactly what the user wants. Keep the unused alternative as a backup instead of discarding it.

- Keep the destination list in the template limited to platforms the user has approved for that series. A version made once for another platform, or a platform discussed but not decided, does not add that platform to later episodes, so leave it out of the production plan and the next steps you offer until the user reopens it. When the user pauses a destination, record the pause in the template and stop naming it as upcoming work.

- Show cover and thumbnail options as a small batch to choose from rather than one finished design. Mood, lighting and whether people appear are taste calls the user settles faster by looking than by description.

### Cast voices that can actually generate

- Prove each candidate voice can generate under the account's current plan with a short test generation before presenting it as a usable choice or recording a full episode. A saved or favourite voice can belong to a premium tier whose entitlement has expired while the base membership still runs, and the block only appears when generation is attempted.

- When a voice turns out to be locked, offer the real choice between renewing that tier and switching to alternatives you have test generated the same way.

- Stop at auditions when the user wants to listen and choose first. Do not generate the full episode with a provisional voice while they are still deciding.

- Record the chosen voice, service, speed and pitch in the series template once approved, and log the same details for every episode at generation time, including a one-off or unnamed system voice. Reuse those exact settings for later episodes and for any patch recording, since a later episode cannot reuse or answer for a voice that was never written down.

- Do not pick a substitute voice yourself when the series voice is not locked yet, even if the substitute is known to generate. Sending a script for narration is not approval of whichever voice you choose, so stop and get the voice named or auditioned before generating the full episode.

### Check the narration before building on it

- Proofread a translated narration script for grammar before synthesis, and keep the script as the source for subtitles. Subtitle wording and spoken wording may differ slightly after a repair, so note where they diverge.

- Transcribe the full generated narration and compare it against the script before assembling video or publishing audio. Synthesized voices can garble a passage into letter by letter reading or drop a segment, and the failure is inaudible in a file listing.

- Repair only the faulty segment. Re-record that passage, splitting long sentences into shorter ones when the same passage garbles twice, splice it into the clean audio, then transcribe the whole final track again to confirm no garbled or missing part remains.

- Derive subtitle timing and page or scene boundaries from the actual audio timestamps, not from assumed reading speed or script word count. Extract frames from the finished video and check full frame coverage with no black bars, subtitle placement and size, and that faces and key props are not cropped.

- Save each revision as a new versioned file and never overwrite an approved or published version. A replacement that turns out worse, or a platform that rejects the new file, then still leaves the version that was working.

- Keep background music clearly under the voice, and near inaudible for sleep or relaxation content. Send a short mixed sample for approval, record the approved level in the template, and apply that level instead of rejudging it each episode.

### Preflight accounts before promising a release time

- Confirm the exact account and channel identity before production deadlines depend on it. Similar account names and saved logins for a neighbouring account are a common trap, so verify the signed in account actually owns the target channel or show.

- Test the real publishing path early. Confirm the login works in the browser that will upload, that file upload is supported there, and whether daily upload limits, phone verification or identity verification restrict the account.

- Preflight the narration generation service the same way, in the browser that will generate, before a deadline depends on it. A saved draft, pasted script and selected voice do not prove the session is alive, since a login can expire between drafting and the generate click and only surface at generation. Check the signed in state early enough that a scan request still leaves time to meet the target, and checkpoint script, cover and voice settings so a blocked login resumes instead of restarting.

- Treat a verified generation session as perishable, not as a guarantee for a later production slot. When the script and voice settings for an authorized episode are ready and the session is alive, generate, download and checkpoint the narration then, even if publishing stays at its later slot, unless the user has asked to hold generation. A morning readiness check can pass and the session can still drop before an afternoon run, leaving a finished script with no audio. Reverify the session at generation time either way.

- Record the expiry date of the generation membership and of any premium voice tier the series depends on, and surface the renewal choice while there is still lead time to decide, naming every series that would stop. Verify renewal tiers and prices during a login that is already needed when that helps the choice. Never pay or renew without the user's approval, and treat silence on an early reminder as no decision rather than approval.

- Gather every step only the user can do, such as scanning a login code, approving a sign in or entering a code, into one request, instead of letting production run for hours and then stalling repeatedly on separate prompts. When parallel series share one generation account, queue every episode waiting on that login into the same scan and session instead of asking once per series, and generate and download all of them before the session ends. Label each download at once by episode, voice and speed, duration and file size, since batch files look alike and are easy to swap between series.

- Verify the signed in state after the user scans or hands the browser back, before generating. Handback does not prove the login took, so check the page shows the member state and no login prompt. If still signed out, refresh the code and ask again with drafts and settings intact, rather than re-pasting scripts.

- Verify a signed out state just as carefully before asking the user to scan again, especially after a stalled download or a page reload. A generation site can briefly paint a login button on its home page before redirecting into the signed in workspace, so reopen the workspace, wait for the redirect to settle, and check the account or membership panel and the saved work before reporting a dropped login. When the session is still alive, retry the download from the saved generated work instead of regenerating it.

- Check the login in the same browser surface and profile that holds the generation session and will do the generating. When that session lives in the desktop browser, a phone sized viewport or the user's phone browser can redirect the site to a mini program page, a blank page or a login prompt while the desktop session is still signed in, so none of those views proves a dropped login. State the required surface in the scheduled job wording as well, and do not send the user to open or scan on a different surface until the workspace check on the session's own surface has actually failed.

- Promise a publication time only after the generation login, publishing account and upload path are verified. When a blocker is unresolved, report the last verified production stage, missing outputs and the blocked step, and give the next time only once the blocker clears.

- Design the cadence inside the platform limits you found. Publish one main episode and at most one short per day when limits are tight or untested, produce the next episode ahead of its day, and do not upload two days of episodes at once to catch up. An approved higher daily volume is not catch up and follows the batch rules below.

- Put the same preflight and failure reporting into any recurring scheduled job, covering the generation service as well as the publishing account. A scheduled run that cannot sign in to either should checkpoint what is ready, report exactly what is blocked and the single step waiting on the user, and stop, not retry logins, substitute a voice, pay to unblock it or claim a release happened.

### Publish and verify each destination

- Treat uploaded, scheduled and public as three different states, and report the one you verified. Read back the live or scheduled item on each destination and return its link, visibility and release time with timezone.

- Verify the cover, title and description on the public page after review clears, not only in the publishing backend. A backend can show a new episode cover saved while the public page still shows the show default or nothing at all during review, so report the cover as live only once the public page displays it.

- Make every scheduled run idempotent. Before creating anything, check the ledger and the publishing backend for an episode already submitted for that slot, including one the user moved earlier by hand. Track each destination separately. Verify existing submissions, reuse the same master for missing destinations and stage only missing handoffs. Stop on uncertain status until reconciled.

- Let a fresh public page check settle conflicting reports about whether an episode is live. When the backend shows review and the public page is still missing, report the episode as in review rather than live, recheck later, and do not remake or resubmit it to chase the missing page.

- Carry the exact approved title, description, audience setting, language and AI content disclosure into each destination. Disclosure must match what was actually used for that episode, including synthesized voices and generated images.

- Check the scope and options of a monetization setting in the backend before promising the user a specific result. A tip or donation control may apply to the whole show rather than one episode and may offer fixed tiers instead of the single amount requested, so report the tiers and scope the platform actually allows.

- Track each destination separately when one episode goes to several platforms. A failure on one must not cause a duplicate publish on another that already succeeded.

- Report progress as a short list when the user asks where things stand. Say what is finished, what is blocked and which single step is waiting on them.

### Run a multi episode batch without losing order or checks

- When the user raises a series to several episodes a day, first confirm the destination allows that volume, then build the whole ordered queue before generating anything. Take the order from the ledger and the closing preview chain, confirm each topic is uncovered or an approved retelling, and exclude episodes already submitted outside the batch so the day's count is not double filled.

- Generate, transcribe check, finish and checkpoint the batch one episode at a time in queue order while the verified session is alive. Higher volume does not waive the voice settings, full transcription check, cover or disclosure checks for any episode in the batch.

- Submit in queue order and record each episode state separately, since review can clear out of order. If one episode blocks on login, review or a faulty passage, checkpoint it and say which later episodes are held by the preview chain and which can still proceed, instead of silently reordering the series or resubmitting the blocked one.

### Pause or retire a series cleanly

- When the user says to abandon or delete a series task, first pause its queued generation and uploads at once, then confirm the scope if it is unclear. Deleting a recurring schedule, cancelling one episode and retiring the whole series are different actions, so offer those as distinct choices and carry out only the one chosen.

- Verify the deletion or pause took effect, such as the schedule no longer appearing with a next run, and report that check. Keep scripts, covers, audio and upload packages on disk unless the user asked to delete files, since a paused series may resume by hand without its schedule.

- Remove only that series from any shared login queue or batch. Parallel series sharing the same generation account keep their place and settings, and the retired series does not resume, generate or upload again until the user asks.

## Examples

**Example 1 — Daily episode:** Check the ledger and closing preview chain; write to the template's numeric length range; generate narration with the locked voice and speed; transcribe the full track and repair only faulty segments; mix music clearly under the voice; publish with matching title, cover, and AI disclosure; verify on the public page and report link, visibility, and release time with timezone.

**Example 2 — Blocked login:** Checkpoint script, cover, and voice settings; batch every episode waiting on the same login into one scan request; generate and download all of them in that session; never substitute a voice or pay to unblock without approval.

## Limitations

- Release times cannot be promised until generation login, publishing account, and upload path are verified; sessions can expire between checks.
- Platform upload limits, review queues, and monetization settings vary; verify current limits and tier options in the backend.
- Synthesized voices can garble or drop passages; full transcription checking is required, not optional, at any volume.
- Premium voice tiers can expire independently of base memberships; availability must be re-proven by test generation.

## Safety and side effects

- Critical risk: produces episodes and guidance; publishing, payment, and renewal require the user's approval.
- Never pay, renew a membership, or substitute a locked voice without the user's explicit decision.
- Disclose synthesized voices and generated images accurately on every destination.
- Keep scheduled runs idempotent: check for an already-submitted episode before creating another for the same slot.

## Sources and related skills

- [YouTube Studio](https://studio.youtube.com/) — uploading and scheduling long videos and Shorts.
- Related skill: `bilingual-picture-book-publishing` for narrated picture books and print editions.
