---
name: rust-serde-partial-updates
description: Preserve omitted, null, and supplied fields in Rust Serde JSON partial updates. Use when a missing property must leave state intact and an explicit null must clear it.
category: development
risk: critical
source: self
source_type: self
date_added: "2026-12-02"
author: ShianMike
tags: [rust, serde, json, api, partial-updates]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/c7a3429c0006d8e4fd99d986b99af7a213b71ec6/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2819. Code and third-party material have separate terms."
---

# Rust Serde Partial Updates

## When to Use

- A JSON update must leave a field unchanged when omitted and clear it when explicitly null.
- A request deserializes successfully but loses the distinction between those two cases.
- A queued or forwarded update must preserve omission and explicit null across serialization.

## Prerequisites

- The update contract for each writable field, including its nullability and JSON property name.
- An existing Rust Serde JSON consumer and a synthetic stored record with a populated nullable field.
- Cargo and a `serde_with` version compatible with the package's minimum supported Rust version.

## 1. Define the wire states

- Inspect the request schema and decide what omission, `null`, and a supplied value mean for each field.
- Keep update requests separate from complete records. The stored type can use `Option<T>` for a nullable field while the update request also records whether the field was present.
- Reproduce with three raw payloads. Decode `{}`, a property set to `null`, and a property set to a value. An unadapted `Option<Option<T>>` can map the first two payloads to the same Rust value.
- Confirm whether the endpoint advertises JSON Merge Patch, JSON Patch, or a custom typed update. Match the documented content type and request semantics.

## 2. Preserve presence at the Serde boundary

- For a nullable update property, add `#[serde(default, with = "serde_with::rust::double_option", skip_serializing_if = "Option::is_none")]` to an `Option<Option<T>>` field.
- `default` supplies the outer `None` for a missing property. The adapter yields `Some(None)` for JSON null and `Some(Some(value))` for a supplied value.
- The skip condition omits only the outer `None` during serialization. An explicit clear remains visible as JSON null.
- Match wire names and field validation to existing clients. Check unknown property behavior against the endpoint contract. A strict request can opt into `deny_unknown_fields`.

## 3. Apply and verify the update

- Skip an absent field. For a present field, assign the inner `Option<T>` to the stored nullable field or translate it to the corresponding persistence operation.
- Validate the request before publishing edits. In a durable partial-update path, apply all accepted changes through the existing transaction or concurrency check.
- Assert decoded state, serialized JSON, and final record values for omitted, null, and supplied fields. Include an empty value if the field allows it.
- Assert malformed types fail and unrelated fields retain their values. Test through the normal endpoint when adding the adapter to production code.

## Example

Run [Update a nullable profile property](references/nullable-profile-patch.md). It demonstrates default nested-option behavior and checks all three wire states against an existing profile.

## Limitations

- The fixture illustrates one typed top-level field. Nested merges, array replacement, and other format-specific operations require separate handling.
- The fixture tests an in-memory record. Endpoint middleware, schema generation, persistence, and concurrent updates require implementation-specific checks.

## Safety and Side Effects

- Run the fixture in a scratch Cargo project with synthetic inputs. It creates local build artifacts.
- Applying the workflow can clear stored fields. Use a disposable record or test database to verify null and omission before changing live data.

## Related Skills and Documentation

- [API design principles](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/api-design-principles/SKILL.md)
- [Rust coding guidelines](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/super-code/rust/SKILL.md)
- [Serde field attributes](https://serde.rs/field-attrs.html)
- [serde_with double_option adapter](https://docs.rs/serde_with/3.25.0/serde_with/rust/double_option/)
- [RFC 7396 JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html)
