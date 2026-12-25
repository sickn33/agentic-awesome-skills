---
name: s3-multipart-checksum-audit
description: "Recompute S3 SHA-256 COMPOSITE checksum evidence using explicitly selected ordered local part bytes and canonical Base64 digests."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [s3, sha256, storage]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# S3 Multipart Checksum Audit

## Overview

Compare per-part and composite SHA-256 of a saved multipart artifact with captured checksum evidence. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when validating ordered local parts or distinguishing a checksum of checksums from a digest of concatenated payload bytes.
- Use the completion manifest audit to investigate missing or stale part receipts independently.

## Prerequisites

Supply decoded metadata for the S3 SHA256 COMPOSITE profile and, when authorized, the exact already-local bytes for each part. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Confirm the algorithm and checksum type from the source. Export the composite Base64 digest and the reported part count as separate fields. Preserve consecutive per-part checksum records.

### 2. Perform the task

Check each supplied byte stream against its part checksum. Compute SHA-256 over ordered raw 32-byte digests. A metadata-only run checks internal arithmetic and records missing byte evidence.

### 3. Verify the result

Retain the finding codes and part positions. Investigate any mismatch using the original receipt and byte scope.

## Examples

Two local part files are supplied in reverse order under an otherwise valid checksum record. The illustrative expected result is per-part and composite checksum mismatch findings. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit checksums.json part-1.bin part-2.bin`.

## Limitations

- The profile supports SHA256 COMPOSITE only. It excludes full-object checksums, other algorithms and interpretation of multipart ETags as integrity signals.
- The supplied digest's provenance and server state need independent confirmation. Hash comparison provides byte equality against the given digest.
- Amazon S3's checksum documentation defines the supported multipart algorithm and composite scope. Local data limits are fixture policy.

## Safety and side effects

Read only explicitly selected regular files from an authorized, stable local directory. There is no S3 operation, credential use or upload.

## Sources and related skills

- [S3 2006-03-01 checksum structure](https://docs.aws.amazon.com/AmazonS3/latest/API/API_Checksum.html)
- [S3 upload integrity and multipart algorithms](https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity-upload.html)
- [aws-s3](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/aws-s3/SKILL.md)
- [cloud-architect](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cloud-architect/SKILL.md)
