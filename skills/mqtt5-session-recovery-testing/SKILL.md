---
name: mqtt5-session-recovery-testing
description: "Compare one saved MQTT 5 CONNACK with known pre-reconnect session state and expected project fixture delivery IDs."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [mqtt, events, recovery]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# MQTT 5 Session Recovery Testing

## Overview

Review reconnect evidence to distinguish protocol session-state disagreement from missing expected application delivery. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a device reconnects without Clean Start and unexpectedly loses a session or known queued QoS 1 fixture message.
- Check the message operation and payload contract independently from session recovery.

## Prerequisites

Supply one saved MQTT 5.0 CONNACK with zero properties, the associated Clean Start value and independent prior broker session evidence where available. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Bind the reconnect to one anonymized client and session. Capture complete CONNACK bytes and the independently expected set of application fixture IDs.

### 2. Perform the task

Check the packet type, minimal Remaining Length, flags and property length before comparing Session Present with Clean Start and prior state.

### 3. Verify the result

Report protocol discrepancies and delivery fixture differences. Allow repeated ID observations in the QoS 1 profile. Preserve unavailable server session evidence.

## Examples

A reconnect has Clean Start false, a known prior session and one expected queued message, but CONNACK records Session Present false and the message is absent. The illustrative expected result is one session-state finding and one delivery-set finding. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- The harness inspects a saved property-free CONNACK and projected fixture IDs. It excludes CONNECT parsing, negotiated properties, multi-packet capture, expiry timing inference and broker conformance.
- Delivery ID comparison ignores ordering and multiplicity and does not prove exactly-once behavior or replay protection.
- MQTT 5.0 gives framing, flag and Session Present requirements. The expected delivery ID set comes from the project fixture.

## Safety and side effects

Read local redacted evidence only. The harness connects to no broker, sends no packets and requires no device credentials.

## Sources and related skills

- [OASIS MQTT Version 5.0 sections 1.5.5 and 3.2.2](https://docs.oasis-open.org/mqtt/mqtt/v5.0/os/mqtt-v5.0-os.html)
- [event-sourcing-architect](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/event-sourcing-architect/SKILL.md)
- [api-documenter](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/api-documenter/SKILL.md)
