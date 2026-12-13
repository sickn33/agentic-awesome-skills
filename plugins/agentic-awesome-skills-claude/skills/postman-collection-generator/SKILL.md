---
name: postman-collection-generator
description: "Generate complete, import-ready Postman Collection v2.1 JSON files from natural language API descriptions or cURL commands."
risk: critical
source: https://github.com/LambdaTest/agent-skills/tree/main/api-skill/postman/postman-collection-generator
source_repo: LambdaTest/agent-skills
source_type: community
date_added: 2026-07-01
license: MIT
license_source: https://github.com/LambdaTest/agent-skills/blob/main/LICENSE
---

# Postman Collection Generator
## When to Use

Convert an API description, pasted cURL commands or a mix of both into a Postman v2.1 collection. Treat the input as text. Never execute commands, send requests or upload a collection as part of conversion.

---

## Step 1 — Extract API Information

Parse the user's input and extract for **each endpoint**:

| Field | Source |
|---|---|
| Name | Described name or inferred from path |
| Method | Explicit or inferred (GET for fetches, POST for creates, etc.) |
| URL | Full URL or path; use `{{base_url}}` variable for the host |
| Headers | From cURL `-H` flags or described headers |
| Auth | Bearer token, Basic, API Key, or None |
| Body | From cURL `-d` / `--data` or described payload (JSON, form-data) |
| Query params | From URL `?key=value` or described filters |

If input is ambiguous, label method/auth/schema assumptions rather than claiming endpoint validity. Preserve cURL request semantics (including data-implied POST, repeated query keys and explicit flags) or ask when a conversion could change behavior.

---

## Step 2 — Build the Collection JSON

Start with this offline example. Replace the sample item with the requested operations and validate the complete file against the linked schema. Add collection auth only if shared. Keep secrets in local variables.

```json
{
  "info": {
    "name": "Sample users",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    { "key": "base_url", "value": "https://example.invalid", "type": "string" }
  ],
  "item": [{
    "name": "Get users",
    "request": {
      "method": "GET",
      "header": [{ "key": "Accept", "value": "application/json" }],
      "url": "{{base_url}}/users"
    }
  }]
}
```

### Request item structure:
```json
{
  "name": "Get Users",
  "request": {
    "method": "GET",
    "header": [
      { "key": "Accept", "value": "application/json" }
    ],
    "url": {
      "raw": "{{base_url}}/users",
      "host": ["{{base_url}}"],
      "path": ["users"],
      "query": []
    },
    "description": ""
  },
  "response": []
}
```

### JSON request fragment

Merge these fields into a request that accepts a JSON body. Preserve existing unrelated headers.
```json
{
  "header": [{"key":"Content-Type","value":"application/json"}],
  "body": {
    "mode": "raw",
    "raw": "{\n  \"key\": \"value\"\n}",
    "options": { "raw": { "language": "json" } }
  }
}
```

### Grouping:
- Group related endpoints into **folders** using the `item` array nested inside an item with `"name"` but no `"request"` key.
- Use logical grouping: by resource (Users, Orders) or by feature.

---

## Step 3 — Environment Variables

Extract names into a companion **Postman Environment** file with empty secret values. Never copy real credentials from cURL into exported/shared artifacts; parse cURL as inert text, not shell code:
- `base_url` — the API host
- Any tokens, API keys, or IDs mentioned

```json
{
  "id": "de5ee379-9866-4716-82cb-196a3c48ba1c",
  "name": "Sample users Environment",
  "values": [
    { "key": "base_url", "value": "https://example.invalid", "enabled": true },
    { "key": "api_key", "value": "", "enabled": true }
  ],
  "_postman_variable_scope": "environment"
}
```

---

## Step 4 — Output

1. Output the **Collection JSON** in a code block labeled `collection.json`
2. Output the **Environment JSON** in a code block labeled `environment.json`
3. List any **assumptions** made (inferred methods, placeholder values, etc.)
4. Provide **import instructions**:
   > Import via Postman → File → Import → paste or upload the JSON

---

## cURL Parsing Reference

| cURL flag | Maps to |
|---|---|
| `-X POST` | method |
| `-H "Key: Value"` | header |
| `-d '{"a":1}'` | body (raw JSON) |
| `--data-urlencode` | body (`urlencoded`, preserve encoding semantics) |
| `-u user:pass` | Basic auth |
| `--oauth2-bearer <token>` or `-H "Authorization: Bearer ..."` | Bearer auth |
| `?key=val` in URL | query params |

---

## Quality Checklist

Before outputting, verify:
- [ ] Schema URL is exactly `https://schema.getpostman.com/json/collection/v2.1.0/collection.json`
- [ ] All URLs use `{{base_url}}` variable, not hardcoded hosts
- [ ] JSON is valid (no trailing commas, balanced braces)
- [ ] Every request has at least `method`, `url`, and `header` fields
- [ ] Auth tokens are variables (`{{token}}`), not hardcoded values


---

Validate the collection offline and report any unresolved variables. Generate a separate specification only on request.

## Limitations

- Use this skill only when the task clearly matches its upstream source and local project context.
- Verify commands, generated code, dependencies, credentials, and external service behavior before applying changes.
- Do not treat examples as a substitute for environment-specific tests, security review, or user approval for destructive or costly actions.
