---
name: osint-recon-opsec
description: Audit personal or organizational digital exposure from a handle, domain, contact detail, or file and verify OPSEC fixes for profiles, breaches, PDFs, and metadata.
category: security
risk: critical
source: self
source_type: self
date_added: "2026-12-08"
author: sickn33
tags: [osint, opsec, privacy, metadata]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/211cff221597d030ff84006f625b1be8ba52525f/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2945. Code and third-party material have separate terms."
---

# OSINT reconnaissance and exposure audit

## Overview

Audit the public footprint of a person or organization and prioritize fixes the owner can verify. The workflow pairs public evidence with owner-side account records and checks publication files for residual personal data.

## When to Use

- Audit your own handle reuse, indexed contact details, account exposure, or publishing metadata.
- Review public profiles and documents within a defined organizational privacy audit.

## Prerequisites

Start with one in-scope handle, name, domain, contact detail, or file. The examples use Sherlock for public handle searches, ExifTool for local metadata, and Poppler’s `pdftotext` for PDF text extraction. Use the phases relevant to the available inputs.

## Workflow

Establish the seed, its relationship to the requester, and the intended outcome. Ask only for missing scope that changes the work. Use the phases that fit the seed. For external collection, provide user-run commands or queries and analyze the results the user brings back. For an explicitly supplied file, inspect it locally when possible. Keep examples synthetic and mask identifiers in shared reports.

### 1. Check public handles

For an in-scope handle, offer a Sherlock lookup. Example for the user to run in a fresh audit folder:

```sh
sherlock --timeout 60 --output matches.txt example_handle
```

Open each relevant public profile and look for a link back from the owner's known site or other independently corroborated evidence. A matching handle, avatar, or display name alone is a lead. Record timeouts, rate limits, and ambiguous responses as unknown. The timeout controls how long to wait for a response. Stop on throttling.

### 2. Locate indexed profiles and documents

Anchor each query to the authorized domain or another distinguishing detail. Example search-box queries:

```text
site:example.org filetype:pdf "Example Name"
site:example.org "Example Name" ("CV" OR "curriculum vitae") -sample
site:linkedin.com/in "Example Name" "Example Employer"
```

Check the underlying page and record its URL and observation date. For a supplied PDF with suspected redactions, test a local copy with text selection and text extraction, e.g. `pdftotext -layout ./review.pdf -`. Keep recovered values out of the report. An empty result alone cannot verify redaction. For remediation, guide the owner through applying true redactions, sanitizing hidden content and attachments, and exporting a fully rewritten copy that discards prior revisions. Inspect that exact copy visually, repeat text extraction and review document metadata with `exiftool -a -u -G1 -s ./publication.pdf`. ExifTool reports metadata it can read. Its output cannot certify that earlier revisions or hidden content are absent.

### 3. Assess email and phone exposure

For the owner's mailbox, direct them to [Have I Been Pwned](https://haveibeenpwned.com/). For organizational coverage, use its verified-domain workflow. Record breach dates, affected services, and incident-level data classes. State which exposures are confirmed for this address and which fields were merely reported for the incident. A search with no hits still has incomplete coverage.

For an inventory of the owner's registrations, cross-check locally saved logins, signup receipts and connected-app lists in the owner's SSO/OAuth providers. Deleted receipts, unsaved credentials and revoked grants can leave gaps. Record which sources were available.

For an authorized external audit without owner-side records, document only publicly observable links within scope and mark service registration unknown where evidence is missing. Avoid probing signup and password-recovery endpoints.

For a phone number, search authorized public pages for its international and locally formatted variants. Treat carrier and line-type labels as dated leads. Number portability and reassignment limit attribution. Keep the full number out of shareable outputs.

### 4. Inspect original file metadata

Prefer the original file or the actual published download. Note which version was examined. For example, the user can inspect a JPEG locally and create a separate cleaned copy at a fresh output path:

```sh
exiftool -a -u -G1 -s ./original.jpg
exiftool -all= -o ./publication.jpg ./original.jpg
exiftool -a -u -G1 -s ./publication.jpg
```

Check GPS, author identifiers, timestamps and embedded previews. Open the cleaned image to check orientation, colors and identifying details visible in the pixels. For PDFs and office files use format-specific sanitization and inspect comments, revisions, layers and attachments. ExifTool metadata removal alone cannot securely redact a PDF.

### Report and retest

Group results into confirmed exposures, unverified leads and prioritized remediation. For each confirmed item give the source or file, observation date, attribution evidence, impact, fix and a retest. Prioritize a current credential or sensitive document exposure over a weak profile match. Examples include replacing exposed or reused credentials and enabling MFA, replacing an unsafe public document and checking its published download, or unlinking handles the owner wants to keep separate. State which checks actually ran, who ran them, and where coverage was incomplete.

## Examples

```text
User request: Audit this JPEG before I publish it.
Input: A local JPEG owned by the requester.
Expected result: Report whether GPS and creator tags were present, guide the
owner through creating a clean copy, and verify the tags on the final copy.
```

## Limitations

- Public indexing, breach coverage and owner-side account records are incomplete.
- Matching handles and phone labels need corroboration before attribution.
- Text extraction and metadata inspection are partial checks on a PDF. Verify the applied redactions and the exported copy with the redaction tool.

## Safety and side effects

Keep external collection read-only and within the approved scope. Sherlock sends the handle to supported platforms and writes a local results file. Search engines and breach lookups receive the submitted identifiers. Use only inputs approved for those services. The JPEG cleanup example writes a new local file at a fresh path. Keep passwords, tokens and recovered contents out of the audit report.

## Sources and related skills

- [Sherlock usage](https://sherlockproject.xyz/usage)
- [Have I Been Pwned FAQ](https://haveibeenpwned.com/FAQs)
- [ExifTool documentation](https://exiftool.org/)
- [Privacy by Design](https://github.com/sickn33/agentic-awesome-skills/tree/main/skills/privacy-by-design) covers product-level privacy design and data handling. This skill audits existing public exposure and publication files.
