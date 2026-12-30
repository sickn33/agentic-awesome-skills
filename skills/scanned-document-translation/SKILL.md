---
name: scanned-document-translation
description: "Use when you need to translate forms, certificates, letters or tables from a scan into the requested language. Preserve field alignment, verify identifiers and amounts against the image, and..."
category: agent-tooling
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["documents", "blackice", "agent-discipline"]
---
# Translate a scanned document

Use when the layout of a scan or photograph matters to its translation. Establish the requested target language and output format from the task. Keep the original available while working from oriented, legible page images.

1. Check the page count, order, orientation and cropping. Use text extraction or OCR available in the environment to produce a draft transcription. Compare it with the image, especially where stamps, handwriting or column lines cross text.
2. Translate section by section. Keep headings, labels, values, notes and table rows associated. For a bilingual deliverable, pair each source section with its translation or align corresponding pages. Preserve meaningful blanks, checkboxes and marks.
3. Verify names, identifiers, leading zeros, dates, units, amounts and decimal separators against the original. Preserve the original spelling alongside a transliteration where identity depends on it. If a numeric date is ambiguous, retain its written form and flag the ambiguity.
4. Mark unreadable text at the precise page, row or field. Describe a visible seal or signature when relevant. Certification and signatures belong to the identified signer; keep the translation's status accurate.
5. Return the translation in the requested format. For a generated document, reopen it and compare page order, field alignment and the rendering of both scripts. Mention any missing or unreadable part that affects use of the translation.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `rea-curation-20261204`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
