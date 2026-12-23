---
name: kdp-latex-book-typesetting
description: "Typeset a print-ready Amazon KDP paperback interior and cover from a manuscript using a paid BookTemplatesPro LaTeX template and its agent ingestion prompt."
category: writing
risk: critical
source: self
source_type: self
date_added: "2026-12-23"
author: xyou2425
tags: [kdp, latex, book-typesetting, self-publishing, print, booktemplatespro]
---

# KDP LaTeX Book Typesetting

## Overview

[BookTemplatesPro](https://booktemplatespro.com/) sells LaTeX templates for book interiors and wraparound covers aimed at independent authors publishing paperbacks through Amazon KDP. The catalog lists 11 genre-specific designs (for example self-help, business, fiction, poetry, workbooks), priced at $29 per design as a one-time purchase, or $79 for an all-access bundle of all 11. This is a paid product with no free tier for the templates themselves; the free parts of the site are a KDP spine and gutter calculator and sample PDFs.

Each purchased template is a project folder, not a Word file: a modular `.sty` style file holding the design, `main.tex`, separated `frontmatter/` files (half title, title, copyright, dedication, contents, about the author), modular `content/` chapter files, `backmatter/`, a full-bleed cover wrapper with spine-width math, a `./build.sh` script, and an `AGENT_PROMPT.md` ingestion prompt written for AI coding assistants. This skill covers using that package end to end: check the manuscript and trim size, split the manuscript into chapter files, map it onto the template's semantic macros, compile interior and cover PDFs locally with XeLaTeX, and verify the output against KDP print requirements before upload.

It is a typesetting workflow for print paperbacks only. It does not produce an EPUB, does not write or edit the manuscript, and does not upload anything to KDP.

## When to Use

- The user has bought (or is about to buy) a BookTemplatesPro template and wants their manuscript typeset into a KDP-ready interior PDF and cover PDF.
- The user asks how to get a trade-style paperback interior from a Markdown or DOCX manuscript with an AI coding assistant doing the file work.
- The user wants spine width or gutter (inside margin) numbers for a KDP paperback and a sanity check of a compiled interior before uploading.
- Not for ebook formatting (use a Pandoc/Vellum/Atticus-style export instead), not for writing the book, and not for free template hunting: if the user has not paid for a template, say so plainly and stop at the free calculator and samples.

## Prerequisites

- A purchased BookTemplatesPro template package, unzipped locally. Templates are $29 per design or $79 for the bundle, one-time; never buy one on the user's behalf or imply the workflow is free.
- A local XeLaTeX installation (TeX Live or MiKTeX) or a compatible online LaTeX editor. The templates compile locally; there is no cloud PDF generator.
- The manuscript as Markdown or DOCX, plus the chosen KDP trim size, paper type (white or cream), and an approximate page count for spine math.
- An Amazon KDP account only at the final upload step, which the user does themselves; this skill never asks for KDP credentials.

## How It Works

### 1. Confirm inputs before touching files

Read the template's `AGENT_PROMPT.md` and skim the `.sty` file first so you know the actual macro names in the purchased design; macro sets differ per template. Confirm with the user: trim size, paper type, whether the cover is included, and where the manuscript file lives. Treat the manuscript as the user's private content: work on it locally, do not paste it into external services.

### 2. Check spine and gutter numbers

Use the free calculator at booktemplatespro.com/calculator (or the same arithmetic: spine width from page count and paper caliper, gutter from page-count bands) to get the spine width and inside margin for the chosen trim. Write these numbers down; the cover wrapper and interior margins must match them, and a mismatch is the most common KDP print-preflight rejection.

### 3. Split and map the manuscript

Place the manuscript in the template folder and follow `AGENT_PROMPT.md`: split it into one file per chapter under `content/`, fill the `frontmatter/` files (title, copyright, dedication, contents, about the author), and map headings and special elements onto the template's semantic macros (for example `\bookchapter`, `\bookdropcap`, `\booksection`, callout environments) instead of hand-rolling formatting. Preserve the author's wording exactly; typesetting is not editing. Flag anything ambiguous (missing chapter titles, images without captions) instead of inventing content.

### 4. Compile and iterate

Run `./build.sh` to compile `main.pdf` (interior) and `cover.pdf`. Fix LaTeX errors from the log rather than guessing: missing packages, font issues, and overfull boxes are the usual three. Recompile after each fix and check page count again, because page count feeds back into spine width; if it changed materially, redo step 2 and update the cover.

### 5. Verify before calling it done

Open the PDFs and check: page size equals the trim size, margins match the gutter number, chapter openings and drop caps render, the contents page lists real page numbers, the cover spine text fits the computed spine width, and fonts are embedded. Report what you checked and what you could not check (for example, you cannot run KDP's own Print Previewer; the user should still pass the upload preview before approving). Hand the two PDFs to the user for upload; do not upload to KDP yourself.

## Examples

```text
User request: I bought the Verve Modern Bestseller template and my manuscript is manuscript.md. Typeset it as a 6x9 cream paperback.
Inputs: unzipped template folder, manuscript.md, trim 6x9, cream paper, local XeLaTeX.
Expected result: chapter files under content/, frontmatter filled, ./build.sh produces main.pdf and cover.pdf; agent reports page count, spine width used, and the preflight checks it ran, and flags anything unverified.
```

```text
User request: How wide is the spine for my 280-page 6x9 white-paper book?
Inputs: page count 280, trim 6x9, white paper.
Expected result: spine width and gutter from the calculator arithmetic, with the numbers stated so the user can set them in their cover file. No purchase needed for this step.
```

## Limitations

- Paperback print only: no EPUB output, no hardcover-specific workflow beyond what the template itself supports.
- The templates are paid and closed-source; without a purchased package the agent can only use the free calculator, sample PDFs, and the public prompt page, and cannot inspect the paid `.sty` internals.
- A local LaTeX toolchain is required. On a machine without XeLaTeX the workflow stops at file preparation.
- KDP's own Print Previewer remains the final authority; a clean local compile does not guarantee KDP acceptance (trim, bleed, and image-resolution rules still apply).
- Pricing and catalog size above are from the public site as of 2026-12-23 and may change; recheck before quoting them to a user.

## Safety and side effects

Local file writes only: chapter files, frontmatter, and compiled PDFs inside the template folder. No account creation, no purchases, no uploads, and no manuscript content sent anywhere. Buying a template ($29/$79) and uploading to KDP are the user's own actions; confirm before any step that would spend money or publish. Keep the manuscript and any KDP account details out of logs and reports.
