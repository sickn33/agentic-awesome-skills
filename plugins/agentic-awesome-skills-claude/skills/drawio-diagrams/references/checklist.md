# Pre-delivery visual and semantic checklist

Run `python3 "<SKILL_DIR>/scripts/validate_drawio.py" --strict-warnings <file.drawio>`
first, export through `<SKILL_DIR>/scripts/drawio_export.py`, and inspect every
rendered PNG and PDF visually against this checklist before handing off.

## 1. Structural and native compatibility
- [ ] `validate_drawio.py` exits with `0` and zero errors.
- [ ] The file is uncompressed UTF-8 XML with `compressed="false"`,
      `host="Electron"`, and random 20-character diagram and cell ID prefixes.
- [ ] The editable `.drawio` source sits beside exported PNG, SVG, or PDF files.
- [ ] The generator script supports `--export-only` so future manual edits in
      Draw.io Desktop are never overwritten.
- [ ] Any embedded images use draw.io data URIs (`image=data:image/png,<base64>;`)
      with no broken external paths.

## 2. Routing and geometry
- [ ] There are no unintended edge crossings, and parallel branches step in
      separate corridors.
- [ ] All connectors are orthogonal with `rounded=1` and pinned exit and entry
      ports.
- [ ] Arrowheads match real data or control flow direction across writes,
      read-only pulls, bidirectional exchanges, and dashed returns or replies.
- [ ] Sibling cards share consistent width, height, padding, and alignment.
- [ ] Canvas margins are even on all four sides, and no element touches the page
      edge.

## 3. Typography and legibility
- [ ] No text clips, truncates, or overflows inside any box, cylinder, or tab.
- [ ] No label collides with a line or border; edge labels sit near straight
      segments on white fill, and zone titles sit above all edges on zone fill.
- [ ] Font size decreases from page title to card title, body text, and edge
      labels at actual viewing scale.
- [ ] Russian diagrams contain no `ё` or `Ё` characters (only `е` and `Е`) and
      use plain Russian terms instead of raw code identifiers when non-authors
      read the diagram.

## 4. Cleanliness and security
- [ ] One color maps to one meaning across all pages, a legend is present when
      multiple line or node categories appear, and the diagram stays readable in
      grayscale.
- [ ] Set `shadow=0` on shapes, and omit decorative emojis, status badges,
      gradients, captions that repeat what the diagram shows, and changelog
      banners.
- [ ] There are no passwords, tokens, private keys, or internal credentials in
      `.drawio` files or exports.
- [ ] Parent documents in Markdown, PDF, or PowerPoint are updated and rebuilt
      when embedded diagrams change.
