---
name: asyncapi-v3-operation-contract-testing
description: "Verify one AsyncAPI 3.0.0 operation's declared channel message references and check that each supplied JSON payload matches exactly one message."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [asyncapi, events, contracts]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# AsyncAPI v3 Operation Contract Testing

## Overview

Review one event operation's declared message contract and detect cross-channel references or ambiguous valid payloads before integration. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when a producer emits samples that may match several message schemas or a selected operation refers to a different channel's messages.
- Verify broker reconnect and delivery behavior separately using a saved transport transcript.

## Prerequisites

Supply a minimal local AsyncAPI 3.0.0 JSON document for one selected operation and a bounded array of representative JSON payloads. The harness uses Python 3.12 and its standard library. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Select the operation and its root channel. Preserve actual local JSON Pointer references and the declared message names. Use independent samples for each intended message.

### 2. Perform the task

Check that channel and message references are in scope, then test each payload against the supported primitive object schemas. Require exactly one match.

### 3. Verify the result

Report the sample or reference index with its finding. Use a full AsyncAPI validator independently for the complete specification and any omitted message headers or bindings.

## Examples

Two message payload schemas accept the same device-ready fixture without any distinguishing const. The illustrative expected result is `payload_message_match_count` with count two. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- This restricted inline schema profile covers only the payload and supports flat string, integer and boolean fields, const, required and additionalProperties. The message objects in the profile contain payload only.
- YAML, remote or percent-encoded references, components, nested schemas, bindings, traits, replies and schema dialect discovery are outside scope.
- AsyncAPI 3.0.0 defines operation message ownership and the exact-one requirement. The accepted JSON keywords and reference profile limit the verification.

## Safety and side effects

Read the supplied JSON from a stable local directory. The verifier follows only its supported document-local references and makes no network or broker calls.

## Sources and related skills

- [AsyncAPI specification 3.0.0 Operation Object](https://www.asyncapi.com/docs/reference/specification/v3.0.0#operationObject)
- [RFC 6901 JSON Pointer](https://www.rfc-editor.org/rfc/rfc6901)
- [api-documenter](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/api-documenter/SKILL.md)
- [event-sourcing-architect](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/event-sourcing-architect/SKILL.md)
