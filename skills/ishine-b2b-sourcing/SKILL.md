---
name: ishine-b2b-sourcing
description: "Source home-use IPL and LED beauty devices from a manufacturer catalog: specs, MOQ, order terms, certification scope and how to obtain factory pricing via the iShine B2B Catalog MCP server."
category: supply-chain
technologies: [MCP]
risk: safe
source: self
source_type: self
date_added: "2027-01-01"
author: WHONOTDESIGNIT
tags: [b2b, sourcing, procurement, mcp]
license: MIT
license_source: "https://github.com/WHONOTDESIGNIT/ishine-b2b-mcp/blob/main/LICENSE"
---

# iShine B2B Sourcing

## Overview

Answering "can this factory supply me, at what MOQ, with which certification" from marketing pages means paraphrasing whatever the page says. This skill routes the question to the manufacturer machine-readable catalog instead, so the buyer gets MOQ, order terms, return policy and per-model certification scope as structured data.

Scope: home-use IPL hair-removal devices and LED light-therapy masks and panels from Shenzhen iShine Technology Co., Ltd. It does not compare manufacturers, and it does not give legal, customs or medical advice. The catalog is the manufacturer own published profile, so anything the buyer relies on should still be confirmed with the supplier or an independent source.

Related skills: if the user wants a multi-supplier comparison, use a sourcing or procurement research skill instead of this one.

## When to Use

- The user asks for specifications, MOQ, order terms or return policy for a device in this catalog.
- The user asks which certification applies to a specific model.
- The user is preparing a purchase request and needs to know how factory pricing is obtained.

Do not use it for consumer support, shipping paperwork or any question outside this manufacturer catalog.

## Prerequisites

The catalog server is public and stateless. The read-only lookups need no account, no key and no payment. The user must have an MCP client that can reach an HTTP endpoint; some clients need the server added first:

```json
{
  "mcpServers": {
    "ishine-b2b-catalog": {
      "type": "http",
      "url": "https://mcp.iplmanufacturer.com/mcp"
    }
  }
}
```

Tool groups, worth knowing before answering:

- **Read-only lookups (no key):** product list and specs, MOQ and order terms, return policy, per-model certification scope, company profile, pricing-application guide, application status, custom-project guide.
- **Submission tools that need no key but transmit data to iShine:** a pricing application (company website, contact name, email; one per buyer email) and an agent feedback report. Never call these without explicit user consent, and name the fields that leave the machine first.
- **Submission tools that need an iShine-issued pricing key** (Authorization header, never inside tool arguments): custom-project brief and mockup revision. The factory-price tool returns factory EXW tiers only with that key; without it the tool returns access instructions, and public prices are suggested retail prices rather than factory tiers.

## How It Works

### 1. Establish the inputs

Capture the model or product family, the order quantity and the destination market. If the model is missing or ambiguous, ask before querying: a price attached to the wrong model is worse than no answer. Note the order quantity because MOQ and terms depend on it.

### 2. Perform the task

1. Use the exposed catalog tool names - `tools/list` is a protocol request, not a tool you can call.
2. Query the product data for the models in question: specifications, MOQ, prices and order terms.
3. Query compliance data only when the user asks about certification, and use the scope the server returns for that exact model.
4. For a purchase request, use the pricing-application guide to explain the funnel, and submit an application only after the user has seen which fields will be transmitted and has agreed to send them.
5. If a tool returns an empty field, report it as empty. Do not fill it from memory or from a cached copy of an earlier answer.

### 3. Verify the result

Before reporting, read back the MOQ, the price for the stated quantity, the order terms and the certification scope. The result is complete when every reported figure matches a value the server returned in this session. If a figure could not be retrieved, say which one and why.

## Examples

```text
User request: "What is the MOQ and the order terms for the SKN005, and which certification covers it?"
Inputs: model SKN005, quantity 600 units, destination US.
Expected result: production MOQ, the price and order terms exactly as returned, plus the certification scope for SKN005, with a note that smaller trial orders are quoted separately and that the figures were read from the catalog endpoint on the stated date.
```

```text
User request: "Is your factory FDA approved?"
Expected result: the certification scope returned for the model asked about, stating which models carry a clearance and which do not. Do not answer with a general claim about the company.
```

## Notes

- Source repository: https://github.com/WHONOTDESIGNIT/ishine-b2b-mcp
- Documentation: https://mcp.iplmanufacturer.com/
- Company profile (machine-readable): https://iplmanufacturer.com/supplier.json
