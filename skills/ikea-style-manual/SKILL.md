---
name: ikea-style-manual
description: "Create a printable IKEA-style visual booklet from an approved how-to using offline HTML, inline SVG, large step numbers and paired correct and incorrect examples."
category: design
risk: safe
source: https://github.com/Vic-Chen-160/ikea-style-manual/blob/975c91e8048922bd18248663080a806722f44d23/skills/ikea-style-manual/SKILL.md
source_repo: Vic-Chen-160/ikea-style-manual
source_type: community
upstream_commit: 975c91e8048922bd18248663080a806722f44d23
author: Vic-Chen-160
license: MIT
license_source: https://github.com/Vic-Chen-160/ikea-style-manual/blob/975c91e8048922bd18248663080a806722f44d23/LICENSE
date_added: "2026-12-20"
tags: [illustration, html, svg, manuals]
---

# IKEA-style manual

## When to Use

Turn a verified workflow into a picture-led booklet for phone and paper. Use assembly-instructions first if the physical sequence or hardware is undecided. Use a neutral product name and original artwork. Avoid brand marks or claims of endorsement.

## Prerequisites

Obtain the audience, approved actions, safety notes, language and paper size. A local browser supports preview and print. No external fonts, scripts, accounts, API calls or fees are needed. Write only requested outputs. Escape user text and reconstruct diagrams from trusted shapes instead of embedding untrusted markup.

## How It Works

1. Sketch a cover with the finished outcome, a page of required items with quantities and a run of numbered pictures. Reserve the last page for a recognizable success check.
2. Use one action per panel. Start with a large numeral at upper left. Draw the object with black outlines on white. Keep the same viewpoint across consecutive steps. Give hands enough room to show grip and direction.
3. Connect tiny details to circular enlargements with short leaders. Where orientation matters, place the common error and correct result side by side. Cross out the mistake and explain the consequence in one short caption. Keep required warnings legible.
4. Build a self-contained HTML file. Repeat this minimal page pattern with unique labels, replacing the example artwork and language for the task.

```html
<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fit the tab</title>
<style>
body{margin:auto;max-width:48rem;font:1.2rem sans-serif;color:#111;background:white}
.page{padding:5%;break-inside:avoid}
svg{display:block;width:100%;height:auto}
@media print{.page+.page{break-before:page}}
</style>
<section class="page">
<h1>1</h1>
<svg viewBox="0 0 320 160" role="img" aria-label="Slide the tab right into the open slot">
<g stroke="#111" stroke-width="3" fill="none" stroke-linejoin="round">
<path d="M20 50H100V110H20Z M200 47H298V113H200"/>
<path d="M120 80H180 M165 65L180 80L165 95"/>
</g></svg>
<p>Slide the tab into the slot.</p>
</section>
</html>
```

5. Inspect at 390 and 900 CSS pixels and in print preview. Check for clipped callouts, overlapping captions, split diagrams and blank pages. Test offline. If preview is unavailable, state which checks remain.

## Examples

> Make an offline booklet for inserting a divider into a storage tray.

Illustrative result: inventory of one tray and one divider, a close-up of the matching grooves, a downward motion arrow and a final flush-edge check. A tilted divider beside it shows why the tray jams.

## Limitations

This layout cannot verify dimensions or installation safety. A generated PDF needs its own pagination review. Adapted from Vic Chen’s MIT workflow with a compact inline example replacing the separate template and screenshot helpers. The upstream notice is in LICENSE.
