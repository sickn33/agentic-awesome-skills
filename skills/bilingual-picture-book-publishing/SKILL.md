---
name: bilingual-picture-book-publishing
description: "Produce a bilingual illustrated picture book with narration and publish ebook and paperback editions with consistency and preflight checks."
category: media
technologies: [image-generation, text-to-speech, epub, pdf, amazon-kdp, youtube]
risk: critical
source: https://github.com/lhxzw777-hue/bilingual-picture-book-publishing/blob/6f1af68cddbddd9aa0a7995cd09dded680bbcdf6/SKILL.md
upstream_commit: 6f1af68cddbddd9aa0a7995cd09dded680bbcdf6
license_source: https://github.com/lhxzw777-hue/bilingual-picture-book-publishing/blob/6f1af68cddbddd9aa0a7995cd09dded680bbcdf6/LICENSE
source_repo: lhxzw777-hue/bilingual-picture-book-publishing
source_type: community
date_added: "2027-01-01"
author: lhxzw777-hue
tags: [picture-book, bilingual, publishing, kdp, narration, childrens-books]
license: MIT
---

# Bilingual Picture Book Publishing

## Overview

End-to-end workflow for producing a bilingual illustrated picture book with read-aloud narration and publishing matching ebook and paperback editions. It locks characters and manuscript first, audits every illustration for consistency, builds each edition from one source of truth, and runs print and metadata preflight before the user submits.

Before sending scripts, images, voice samples or recordings to an external generator, identify the provider, data, rights, retention and cost. Obtain approval for that transfer and spend. Keep credentials private. Stage versioned files locally. The user performs uploads, scheduling, publication and changes to existing releases. Treat the publishing steps below as a checklist for that handoff.

## When to Use

- Creating a bilingual or multilingual illustrated picture book, especially for children.
- Adding narration audio, per-page audio buttons, or QR-linked read-aloud video to a book.
- Preparing ebook and print-on-demand paperback editions of the same title.
- Fixing character inconsistency, metadata mismatch, or a replacement manuscript before resubmission.

## Prerequisites

- Approved audience age, languages/scripts, page count, trim size, and art style.
- An image generation or illustration route, and a narration route (human recording or text-to-speech).
- The user's own store account (for example Amazon KDP); the user signs in and submits, the agent prepares files and field values.
- Current printer specifications for bleed, safe margins, spine width, and cover size.

## How It Works

### Lock the book before generating pages

- Confirm the audience age, languages and scripts, page count, trim size, art style and narration route before writing the full manuscript. Show a short plan first, then build the whole book once the user approves it.

- Write a character sheet for every recurring character before any illustration work. Fix species, proportions, fur or skin, hair, outfit with exact colors, signature props and what must never change, and reuse that wording verbatim in every image prompt or edit request.

- Keep one editable manuscript as the source of truth, with each page carrying every language version and any pronunciation line. Build the ebook, paperback, narration script and video captions from that file so the versions cannot drift apart.

- When the user asks for the copy to record or paste, send plain text in the chat in only the language they asked for. Do not answer that request with a file attachment or with extra languages they then have to strip out.

### Generate and audit the illustrations

- Generate or edit one approved sample page in the chosen style before producing the full set. Lock the style from that sample instead of re-describing it differently on each page.

- Audit every finished page against the character sheet before assembling any edition. View the pages side by side as a contact sheet and check each recurring character for outfit, colors, props, proportions and art style, because page by page generation quietly changes clothing between pages.

- Fix an inconsistent page by editing only the wrong element and keeping composition, characters and style unchanged. Re-audit the corrected page against its neighbours before rebuilding.

- Treat a late illustration change as a cascade. Rebuild every output that embeds the image, including the ebook, paperback interior, cover if affected, read-aloud videos and any QR code that points at a replaced video, and tell the user which already submitted edition must be resubmitted.

### Build narration and each edition

- Audition narration with a short sample in each language before recording the whole book. Let the user judge voice, speed and background music from samples, and apply the approved settings to the full recording in one pass.

- Record which narration is human and which is synthesized, per language and per book. The publishing disclosure for text, images, translation and audio must match what was actually used in that edition, and it can differ between books in a series.

- Give the ebook and the paperback separate reading instructions. Use embedded narration only in a format and store explicitly supporting it. For KDP deliver a reading edition without embedded audio or audio controls. A compatible separate edition can carry audio buttons, while a paperback needs a QR code or short link to hosted narration, so never copy the ebook description or keywords into the paperback listing without rewriting the parts that describe how listening works.

- Decode every printed QR code from a rendered page image and confirm it opens the intended language version before delivery. Keep the target video or audio public and at the same address for as long as printed copies exist, and never retire a URL printed directly in a book. For a managed redirect, verify the new destination through the original printed code before retiring the previous destination.

### Preflight before handing files over

- Scan every page of the print interior for text outside the safe area before the user uploads it, including the copyright page, dedication, activity page and page numbers. Check the current printer specification for bleed and safe margins, extend backgrounds and images to the bleed edge, and keep all text inside the margin on every page, not only on story pages.

- Check the print cover as a full wrap. Confirm spine width from the final page count and paper choice, keep spine text off thin books, and leave the barcode area blank when the printer generates the barcode.

- Validate the ebook package before delivery. Confirm page order, working internal links, audio placement only for supported editions and a cover that meets the store size rules.

- Give a replacement manuscript a distinct versioned file name and verify its contents against the approved version, such as page, image and audio counts, before the user uploads it. Confirm from their screenshot that the upload shows the new file name and date before they publish, since the old file name looks much the same at a glance.

- Compare metadata across the ebook, paperback, series page and video titles before submission. Author name, series name and book number must read identically in every format, so check the exact form entered for each listing rather than assuming a copied listing kept it.

- Inspect every contributor row, not only the primary author field, when the displayed author name looks wrong. A duplicate contributor entry can corrupt the display while the primary author is already correct, so remove the duplicate rather than rewriting the correct field.

- Verify the value entered in the publishing backend before treating a storefront or translated display as a metadata error. A browser translation can alter a title on screen, and chasing a display artifact wastes a correction route that may be locked after publication.

- Deliver large print files with a direct download link and its expiry, alongside or instead of a chat attachment. If an attachment download fails once, switch to the link immediately and do not resend the same attachment.

### Publish with the user at the keyboard

- Do not promise to operate a store account that blocks automated access. Prepare every file and every field value in advance, then guide the user one page at a time from their screenshot, saying exactly what to select or paste on that page and waiting for the next screenshot.

- Label every guided step with the book number, the format and the page name, and restate all three whenever the format changes. The ebook and paperback of the same volume sit side by side in the bookshelf, and a step that names only the volume leaves the user unsure whether they are already on the right row.

- Check which metadata fields stay editable after publication, and for how long, before planning a correction. Some fields lock on publication, some stay editable briefly, and support may be unable to change anything while a version is in review, so sequence a file replacement and a support request instead of starting both at once. When the user decides a discrepancy is not worth chasing, close that item and do not revive it as a prepared request.

- Send listing text as copy and paste blocks in the chat at the step where the user needs it. Keep bank, tax and identity pages with the user, and tell them not to screenshot pages showing account numbers.

- Verify each submission from the store confirmation the user shows. Record which edition was submitted, its price and review state, and what still needs doing after approval, such as replacing a file, fixing metadata, adding store links to video descriptions and ordering a proof copy to scan the printed QR code.

## Examples

**Example 1 — New title:** Confirm age, languages, trim and style; approve one sample page; generate the full set; audit a contact sheet for outfit/prop consistency; record narration from auditioned samples; build ebook with per-page audio and paperback with QR codes; preflight safe areas, spine and barcode zone; guide the user through submission page by page from screenshots.

**Example 2 — Late illustration fix:** Edit only the wrong element on the inconsistent page, re-audit against neighbours, then rebuild every output embedding that image (ebook, interior, cover if affected, read-aloud video, QR target) and state which submitted edition must be resubmitted.

## Limitations

- Does not operate store accounts that block automated access; submission stays with the user.
- Metadata fields may lock after publication or during review; corrections must be sequenced around review state.
- Print quality depends on the chosen printer's current specifications, which must be checked per title.
- AI disclosure rules differ by store and edition; verify current requirements before submitting.

## Safety and side effects

- Critical risk: produces files and guidance; no payment, account, or publishing action is taken without the user.
- Keep bank, tax, and identity pages with the user; never ask for screenshots showing account numbers.
- Disclose AI-generated text, images, translation, and audio accurately per edition.
- Keep QR target videos public at a stable address while printed copies exist; verify a replacement before retiring the old target.

## Sources and related skills

- [Kindle Direct Publishing](https://kdp.amazon.com/) — ebook/paperback setup, print specifications, preview, pricing.
- [YouTube Studio](https://studio.youtube.com/) — hosting read-aloud videos that printed QR codes point to.
- Related skill: `serialized-episode-production` for recurring narrated episodes on the user's own channels.
