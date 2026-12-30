---
name: message-format-recovery
description: "Use when you need to reconstruct a message schema and exchange sequence from saved protocol transcripts or local fixtures. Validate an interoperable reader against independent exchanges."
category: developer-tools
technologies: []
risk: none
source: "https://github.com/MoonlightClarity/blackice-skills"
source_repo: "MoonlightClarity/blackice-skills"
source_type: "external"
license: "Apache-2.0"
license_source: "https://github.com/MoonlightClarity/blackice-skills/blob/main/LICENSE"
date_added: "2026-12-30"
author: "MoonlightClarity"
tags: ["reasoning", "blackice", "agent-discipline"]
---
# Infer a message format for interoperability

Use when two components need to exchange data and the documentation is missing or incomplete. Start with supplied transcripts, saved messages, local fixtures or the application's existing diagnostic export.

1. Establish which component and version produced each sample and which operation it represents. Preserve direction, message order and boundaries. A chunk in a stream may contain part of a message or several messages.
2. Group successful examples by operation. Align a request with its corresponding response using a known identifier or ordering rule. Compare an exchange with a changed input, an empty result or an omitted optional value. Keep distinctions such as absent, null and zero visible.
3. Document each message with its direction, framing, fields, types or units, and when it can occur. Attribute each interpretation to a sample and mark tentative meanings. Use a schematic or sanitized example when a transcript contains private values.
4. If asked to build a reader or writer, use local fixtures for the comparison. Reserve an independent exchange for verification. For a stream, split one message across reads and combine two messages in one read. For a structured format, check missing optional fields and a version or field the implementation does not yet understand.
5. Return the schema or working adapter the user asked for, a representative exchange and the cases actually verified. When samples permit two interpretations, describe a specific local example that would distinguish them.

For example, a counter echoed by a reply could be a request ID or a sequence number. Two outstanding requests answered in the opposite order can distinguish the two interpretations.

## Sources and provenance

- **Packaged skill repository**: [MoonlightClarity/blackice-skills](https://github.com/MoonlightClarity/blackice-skills) (tag `v3.0.28`)
- **Upstream origin**: [MoonlightClarity/BLACKICE](https://github.com/MoonlightClarity/BLACKICE) `v3.0.28` (commit `c60a27feb4d1`, source revision `rea-curation-20261204`)
- **License**: Apache-2.0 (see bundled `LICENSE` and `NOTICE` files)
