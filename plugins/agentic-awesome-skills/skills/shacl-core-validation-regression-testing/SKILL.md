---
name: shacl-core-validation-regression-testing
description: "Run pinned offline SHACL Core fixtures and assert exact focus nodes, paths and constraint components for selected RDF contract failures."
category: development
risk: safe
source: self
source_type: self
date_added: "2026-12-02"
author: Koushik-Katkam
tags: [shacl, rdf, validation]
license: CC-BY-4.0
license_source: "https://github.com/sickn33/agentic-awesome-skills/blob/8feb46896fd72691fa98dad12c08e879b10e8697/LICENSE-CONTENT"
license_attribution: "Original AAS prose contributed in PR #2873. Code and third-party material have separate terms."
---

# SHACL Core Validation Regression Testing

## Overview

Use the validator's structured report to test whether mapped RDF satisfies selected minimum-count and datatype requirements. The result applies to the supplied evidence and the selected profile.

## When to Use

- Use when the mapping or shape changes and the test must distinguish a missing property from the same property's incorrect RDF datatype.
- Review the source table keys independently before investigating the RDF conversion.

## Prerequisites

Supply a normalized local graph and small selected shape profile. The harness uses Python 3.12, pyshacl 0.30.1 and rdflib 7.4.0 installed beforehand from approved locked inputs. A Python 3.12 virtual environment with exactly pyshacl==0.30.1 and rdflib==7.4.0 is required. Dependency provisioning may be performed offline from a reviewed wheelhouse. Use [the verification reference](references/verification.md) for the input contract and runnable block.

## How It Works

### 1. Establish the inputs

Express the selected fixture resources with stable IDs, explicitly typed literal values and a reviewed target-class shape. Write an expected clean graph and independent failing graphs.

### 2. Perform the task

Build the RDF graphs in memory, apply the selected SHACL Core shapes and inspect conforms, focus node, result path and constraint component.

### 3. Verify the result

Require the exact expected report for each case. Retain wrong-datatype, missing-value and untargeted controls so a skipped validation cannot pass.

## Examples

A targeted Customer has an integer-valued email where the shape requires xsd:string. The illustrative expected result is `shacl_datatype` for the customer and email property. Run `python -I verify.py --self-test` on the extracted reference. Audit the selected fixture or evidence with `python -I verify.py --audit evidence.json`.

## Limitations

- Supports only uris minted from bounded fixture IDs, RDF type and plain typed string, integer and boolean values. One shape uses a literal class and single property IRI with minCount and datatype.
- SPARQL constraints, recursion, subclass input, inference, JSON-LD contexts, external graph parsing and whole-application conformance are outside scope.
- W3C SHACL Core defines targeting, minCount, datatype and report fields. The small RDF projection and supported shape grammar bound the fixture.

## Safety and side effects

Build graphs from the supplied bounded JSON. No RDF parser, network resolution, OWL imports, inference, SHACL-JS or SHACL-SPARQL is enabled.

## Sources and related skills

- [W3C SHACL Recommendation 20 July 2017](https://www.w3.org/TR/2017/REC-shacl-20170720/)
- [pySHACL v0.30.1](https://github.com/RDFLib/pySHACL/tree/v0.30.1)
- [RDFLib 7.4.0](https://rdflib.readthedocs.io/en/7.4.0/)
- [data-engineer](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/data-engineer/SKILL.md)
- [database-design](https://github.com/sickn33/agentic-awesome-skills/blob/00a4cf931d73804619de50f776cf406a85a77844/skills/database-design/SKILL.md)
