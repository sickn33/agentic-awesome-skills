---
name: s3-multipart-completion-manifest-audit
description: "Compare one saved S3 multipart completion manifest against acknowledged part numbers, latest ETags and minimum nonfinal part sizes."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [s3, uploads, storage]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# S3 Multipart Completion Manifest Audit

## Overview

Review the proposed multipart completion request using only the receipt history from the same upload. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a replacement part was acknowledged and a generated completion record might still use its previous opaque ETag.
- Recompute the selected checksum profile separately when verifying part data or the final checksum.

## Prerequisites

Supply ordered successful UploadPart receipts and the planned CompleteMultipartUpload part list for one general-purpose bucket upload. Use an independently ordered receipt record. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Bind the evidence to one upload outside the harness. List part number, exact ETag token and byte size in acknowledgement order.

### 2. Perform the task

Compare each ordered manifest record with the latest recorded receipt. Check distinct ascending part numbers and the minimum size except for the last submitted part.

### 3. Verify the result

Report the manifest part and issue. Preserve missing receipts as unverified. Have an authorized operator handle any service action separately.

## Examples

Part one was uploaded twice, and the planned manifest uses the first ETag. The illustrative expected result is `stale_or_incorrect_etag` for part one. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The selected base manifest profile assumes general-purpose buckets and no additional per-part checksum continuity requirements. Directory bucket behavior and additional checksum fields require their own evidence.
- The source projection must supply chronological successful receipts from one UploadId. The audit cannot establish server state or that the operation will succeed.
- The S3 API version 2006-03-01 defines ascending part order, ETag matching and minimum nonfinal size. Latest-receipt selection assumes a complete capture for each submitted part.

## Safety and side effects

Do not supply credentials or contact S3. The harness does not complete, abort, list, bill or download an upload.

## Sources and related skills

- [S3 2006-03-01 CompleteMultipartUpload](https://docs.aws.amazon.com/AmazonS3/latest/API/API_CompleteMultipartUpload.html)
- [S3 multipart limits](https://docs.aws.amazon.com/AmazonS3/latest/userguide/qfacts.html)
- [aws-s3](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/aws-s3/SKILL.md)
- [cloud-architect](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/cloud-architect/SKILL.md)
