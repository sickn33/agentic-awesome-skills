---
name: slidemuse
description: Turn PDFs, papers, or reports into visually unified image-based PPT decks, with optional editable PPTX restoration. Use for presentation generation from source documents.
category: presentation-processing
risk: critical
source: https://github.com/helloo1568/slidemuse
---

# SlideMuse

Turn a source document (PDF, paper, report) into a visually unified,
image-based presentation deck, then restore slides to editable PPTX on demand.

## When to Use
- Building a deck from a paper/report for a defense, work report, coursework,
  or paper presentation, where design quality matters and last-minute edits
  to numbers/names/charts are expected.

## Do Not Use
- When fully native, template-based slides are required from the start.
- Without user consent for any paid image-generation API calls or uploading
  private documents to an external service.

## Workflow
1. Read and outline the source document; plan each slide's message.
2. Generate each slide as a designed image with a unified style system.
3. On request, restore slides to object-level editable PPTX.

## Example
"Turn this paper PDF into a 10-slide defense deck, then give me an editable PPTX."

## Limitations & Safety
- Image slides are not natively editable until the restoration step.
- Image generation may require an API key and incur cost — confirm first.
- Bundled upstream components retain their original licenses; see source repo.
