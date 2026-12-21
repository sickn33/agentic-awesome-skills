---
name: android-app-link-association-audit
description: "Compare saved Android App Link filters and local Digital Asset Links statements with the final release application ID and signing fingerprint."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [android, app-links, release]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Android App Link Association Audit

## Overview

Check that each intended literal HTTPS host has a saved association statement matching the shipped app identity. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when app links are intended to be verified but a site lists a debug certificate or Play upload key instead of the app signing certificate.
- Use verified release signatures as an independent source for the fingerprint when available.

## Prerequisites

Supply projected released manifest filters and saved assetlinks.json statements per host, plus the shipped app ID and public SHA-256 signing fingerprint. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Collect the released manifest filter action, categories, HTTPS host and autoVerify flag. Obtain the shipped certificate fingerprint from authorized release evidence. Capture each intended host's association document independently.

### 2. Perform the task

Find a statement for the literal host with the handle_all_urls relation, Android app namespace, exact app ID and matching public fingerprint. Preserve missing capture separately.

### 3. Verify the result

Report filter indexes and whether the selected statement matches. Treat device verification status and served HTTPS metadata as independent observations.

## Examples

A saved host document lists the upload signer while the shipped app uses a different Play App Signing certificate. The illustrative expected result is `release_identity_unassociated` for that filter. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- Supports literal HTTPS host projection for Android API 31 through 34. Wildcard or IDN transformation, route matching, redirects, certificates for upgrades and dynamic Android 15 App Links are outside scope.
- This local match cannot establish whether a host serves the capture, is reachable or has verified successfully on a device.
- The Digital Asset Links relation and target fields identify the app. Requiring the selected manifest flag profile is a fixture policy.

## Safety and side effects

The audit does not fetch a host, publish association files, connect to ADB or access a keystore. Use redacted authorized captures.

## Sources and related skills

- [Digital Asset Links v1 statement syntax](https://developers.google.com/digital-asset-links/v1/statements)
- [Android Developers App Links and Play signing](https://developer.android.com/training/app-links/configure-assetlinks)
- [Android 12 host verification behavior](https://developer.android.com/training/app-links/verify-applinks)
- [mobile-developer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mobile-developer/SKILL.md)
- [mobile-security-coder](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mobile-security-coder/SKILL.md)
