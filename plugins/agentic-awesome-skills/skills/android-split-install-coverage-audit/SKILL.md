---
name: android-split-install-coverage-audit
description: "Compare a saved device-targeted APK selection with the expected base, required module and single-ABI coverage for a release fixture."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [android, bundletool, release]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# Android Split Install Coverage Audit

## Overview

Compare the selected APK IDs from a device-targeted split set with an independent, explicit coverage plan. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a release extracted for a chosen device appears to omit the base, a required feature master or its native ABI split.
- Verify the resulting split identities and certificates independently before treating the selected set as cohesive.

## Prerequisites

Supply a bundletool 1.18.2 release snapshot, the test device SDK and single selected ABI, the known split inventory and an independently declared list of required modules. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Record the checked-in device spec and the required module delivery and ABI plan. For trusted APK sets in an isolated workspace, bundletool extract-apks accepts --apks, --device-spec and --output-dir. Save its resulting APK IDs after reviewing access and extraction limits.

### 2. Perform the task

Project the release inventory to one master and at most one config split per module and ABI. Compare the supplied selected set with the contract for the SDK and ABI.

### 3. Verify the result

Report a missing package target separately from a target that exists but was omitted. Record unexpected exact selections and keep the device profile with the result.

## Examples

A device fixture expects arm64-v8a, but the selection has the base master and the x86_64 split. The illustrative expected result is one missing required split and one unexpected split. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- This fixture models SDK 21 through 35 and one selected ABI, with a closed set of modules and explicit ABI requirements. Density, locale, universal APK, dynamic delivery, dependency ordering and ABI preference fallback require additional evidence.
- The comparison assumes independently captured inventory and requirements. Bundletool selection and installation remain separate checks.
- Bundletool 1.18.2 supplies device-targeted extraction. Exact expected members are a declared project policy for this fixture.

## Safety and side effects

Default to saved metadata. The harness does not open or unpack APK sets, run Java or ADB, read signing keys or install applications.

## Sources and related skills

- [Google bundletool 1.18.2 source and release](https://github.com/google/bundletool/releases/tag/1.18.2)
- [Android Developers device-targeted APK sets](https://developer.android.com/tools/bundletool#extract_apks)
- [mobile-developer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mobile-developer/SKILL.md)
- [mobile-security-coder](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/mobile-security-coder/SKILL.md)
