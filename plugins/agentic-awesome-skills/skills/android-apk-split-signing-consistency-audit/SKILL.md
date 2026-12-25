---
name: android-apk-split-signing-consistency-audit
description: "Check captured APK package names, version codes and verified signer SHA-256 sets for one split install session and selected API level."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [android, apk, signing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Android APK Split Signing Consistency Audit

## Overview

Evaluate one new split install's identity and distinguish absent signature evidence from a verified signer mismatch. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a base and configuration split were signed in different pipeline stages or a captured split install reports an identity mismatch.
- Review device-target coverage and App Links identity independently where those requirements apply.

## Prerequisites

Supply final APK metadata and verification evidence for one API level, 33 or 34. For a separately authorized trusted tool run, apksigner from Build Tools 35.0.1 supports verify --print-certs --min-sdk-version N --max-sdk-version N on each explicitly selected APK. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Identify the final package, intended version code and API level. Capture each APK's manifest split name, full version code and the same tool/API level's verified certificate fingerprints.

### 2. Perform the task

Require one base and unique split names. Compare the package and version to the release plan and each verified split signer set to the verified base signer set.

### 3. Verify the result

Record missing, failed and inconsistent evidence distinctly. Confirm a real installation separately when approved and needed.

## Examples

A trusted verification record reports two certificates for the base and only one for a config split. The illustrative expected result is a verified signer set mismatch on that split. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- One API 33 or 34 snapshot is compared as a new session. The audit excludes key rotation eligibility, upgrade lineage, v4 incremental install, Play processing and mixed API bands.
- Fingerprint equality only compares the supplied verification results. The harness does not verify APK signatures or parse package manifests.
- Android PackageInstaller requires matching package, version and signing certificates, unique split names and a single base. The expected release identity is project policy.

## Safety and side effects

Read saved metadata only. No signing, keys, application install, network or device connection is required.

## Sources and related skills

- [Android platform PackageInstaller session requirements](https://developer.android.com/reference/android/content/pm/PackageInstaller.Session)
- [Android 14 APK install identity enforcement](https://android.googlesource.com/platform/frameworks/base/+/refs/tags/android-14.0.0_r1/services/core/java/com/android/server/pm/PackageInstallerSession.java)
- [Android SDK apksigner](https://developer.android.com/tools/apksigner)
- [mobile-developer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mobile-developer/SKILL.md)
- [mobile-security-coder](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mobile-security-coder/SKILL.md)
