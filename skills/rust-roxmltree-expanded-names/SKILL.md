---
name: rust-roxmltree-expanded-names
description: Match Rust XML elements and attributes by namespace URI and local name with roxmltree. Verify prefix aliases and unqualified attributes.
category: development
risk: critical
source: self
source_type: self
author: ShianMike
date_added: "2026-12-03"
tags: [rust, xml, roxmltree, namespaces, testing]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/2032119624285a23a297a7813fc84e07bb47bc77/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2773. Code and third-party material have separate terms."
---

# Rust roxmltree expanded names

## When to Use

- An XML extractor selects entries with the right local name from the wrong namespace.
- Equivalent documents use different prefixes or place elements in a default namespace.
- A qualified and unqualified attribute share a local name and must be read separately.

## Prerequisites

- Identify the namespace URI and local name required by the data contract.
- Check which elements and attributes are namespace-qualified, including any optional fields.
- Use representative XML with prefix aliases, a rebound prefix, and an unqualified attribute.

## Workflow

1. **Reproduce with similar local names.** Include equivalent elements under different prefixes, a foreign element with the same local name, and an element that clears the default namespace. Record which entries the old extractor returns.
2. **Match the expanded element name.** Use `node.has_tag_name((namespace_uri, local_name))` in roxmltree. A bare string tests the local name. If the contract requires an unqualified element, check `tag_name().namespace().is_none()` explicitly.
3. **Check attribute names independently.** Use `node.attribute((namespace_uri, local_name))` for a qualified attribute. The default namespace of the element leaves unprefixed attributes unqualified. To require an unqualified attribute, inspect `Attribute::namespace()` while matching its local name.
4. **Preserve the missing-field behavior.** For each expected field, keep the application's rule for required values, optional values, and rejection. Test an element with a same-named attribute in a different namespace.
5. **Verify the complete extracted result.** Assert the order, IDs, and values expected by the consumer. Change only a prefix alias and confirm that the equivalent expanded name still matches.

## Example

Run [Match namespace and local name](references/match-namespace-and-local-name.md). The local-name scan includes unrelated records. The expanded-name scan selects the intended entries and keeps the unqualified label distinct from its qualified ID.

## Limitations

- The fixture uses roxmltree 0.21.2 and an in-memory document. Streaming readers expose namespace resolution through other APIs.
- This example checks selection by name. Schema validation, cardinality, and document-specific requirements need separate checks.
- Namespace URIs in the fixture are identifiers. Their role here is string identity within the parsed XML model.

## Safety and Side Effects

- Run the example in a scratch Cargo project. It uses synthetic XML and writes local build artifacts.
- Keep existing input size and parser configuration when changing extraction rules.
- Verify what happens to previously selected records before applying a migration to stored data.

## Related Skills and Documentation

- [Rust Pro](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/rust-pro/SKILL.md)
- [Systems programming Rust project](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/systems-programming-rust-project/SKILL.md)
- [XML namespace defaulting](https://www.w3.org/TR/xml-names/#defaulting)
- [roxmltree Node::has_tag_name](https://docs.rs/roxmltree/latest/roxmltree/struct.Node.html#method.has_tag_name)
- [roxmltree Node::attribute](https://docs.rs/roxmltree/latest/roxmltree/struct.Node.html#method.attribute)
