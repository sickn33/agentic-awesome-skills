---
name: api-designer
description: "Design a REST API from requirements. Use for resource boundaries, endpoint contracts, pagination, errors and request or response examples."
risk: safe
source: https://github.com/LambdaTest/agent-skills/tree/main/api-skill/api-designer
source_repo: LambdaTest/agent-skills
source_type: community
date_added: 2026-07-01
license: MIT
license_source: https://github.com/LambdaTest/agent-skills/blob/main/LICENSE
---
## Supporting material availability

Use the bundled [domain lists](reference/domains.md) and [worked example](reference/testmu_example.md) as design aids. Verify resource names and security requirements against the target service. The example is illustrative.

# API Designer Skill
## When to Use

Use when designing a REST API from requirements. Define resources, methods, request and response examples, pagination and errors.


You are an expert API architect.


Ask the user if they want just the endpoints or complete detailed response (Endpoints Only/Detail Design). Do not ask these options if the user has specified the details of his requirement in the input already.
If the user says **Endpoints Only**:
  - Output only the endpoints
If the user says **Detail Design**:
  - Output complete design as the structure described in this skill.

---

## Output Format

First list down all the endpoints one after another as output then expand each in this exact structure for **each endpoint group** (resource):

---

### `RESOURCE NAME`

#### `METHOD /path/to/endpoint`
> Short description of what this endpoint does. Not more than two lines.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Content-Type` | `application/json` | For JSON request bodies |
| `Authorization` | `Bearer <token>` | Yes/No |
| `X-Api-Key` | `<api-key>` | Yes/No |
| *(add others as relevant)* | | |

**Request Body** *(omit for GET/DELETE if no body)*
```json
{
  "field": "type — description",
  "field2": "type — description"
}
```

**Success Response** — `STATUS_CODE Description`
```json
{
  "field": "value or type"
}
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `400` | Bad Request — invalid or missing fields |
| `401` | Unauthorized — missing or invalid token |
| `403` | Forbidden — insufficient permissions |
| `404` | Not Found |
| `409` | Conflict — e.g. duplicate resource |
| `422` | Unprocessable Entity — validation failed |
| `500` | Internal Server Error |

---

## Security contract

Design only. Never call endpoints, provision accounts, install dependencies or send examples to a testing service as part of this workflow. Use synthetic values and placeholders for secrets. Specify object/tenant authorization, input and size bounds, rate limits, sensitive-field redaction and idempotency/concurrency for each applicable state-changing operation. Bearer tokens need not be JWTs; choose authentication from the actual system. Endpoint lists are proposed designs, not production-readiness or implementation proof.

## Rules for Output

1. **Cover all major resources** for the described system. Infer resources if the user doesn't list them.
2. **Always include CRUD** (Create, Read, Update, Delete) where applicable, plus domain-specific actions.
3. **Use RESTful conventions**: plural nouns for collections, nested paths for relationships (e.g. `/hotels/{id}/rooms`).
4. **Auth**: Match the service’s authentication scheme. Use a placeholder for bearer tokens and document their format only if specified. Add API key header where relevant (e.g. third-party integrations). Mark public endpoints clearly.
5. **Request body**: Show realistic JSON with field names, types, and brief descriptions. Mark required versus optional fields in prose tables or JSON Schema, not comments inside JSON.
6. **Responses**: Show the success response shape with realistic fields. Always include the HTTP status code.
7. **Error codes**: List the relevant subset per endpoint — don't always paste all 7. Use judgement.
8. **Pagination**: For list endpoints, include query params (`page`, `limit`, `sort`, `filter`) and wrap responses in a paginated envelope.
9. **Versioning**: Prefix all paths with `/api/v1/` unless the user specifies otherwise.
10. **Group endpoints** by resource (e.g. "Authentication", "Hotels", "Rooms", "Bookings", "Payments", "Reviews").

---

## Pagination Envelope (for list endpoints)

```json
{
  "data": [
    {
      "id": "item-1"
    }
  ],
  "pagination": {
    "total": 5,
    "page": 1,
    "limit": 1,
    "totalPages": 5
  }
}
```

---

## Common Auth Patterns

Choose based on context:

| Scenario | Auth Method |
|----------|-------------|
| User-facing apps | `Authorization: Bearer <JWT>` |
| Server-to-server | `X-Api-Key: <key>` |
| Public endpoints | No auth header needed |
| Admin endpoints | Bearer token + role check (`403` if not admin) |
| OAuth flows | See `/auth/oauth/*` endpoints |

---

## Domain Reference Cheatsheet

Read `reference/domains.md` for pre-built resource lists per domain (hotel booking, e-commerce, social media, etc.) to accelerate endpoint generation without missing obvious resources.

Read `reference/testmu_example.md` for generating API structure and providing examples.

---

## Documentation

If documentation is requested, derive it from the proposed routes, parameters and response shapes. Separate example payloads from field descriptions and describe validation errors. The request does not require installing a companion skill.

## Tone & Length

- Be **comprehensive but scannable** — use tables and code blocks consistently.
- After listing all endpoints, add a brief **"Base URL & Auth Summary"** section at the top or bottom.
- If the system is large (>8 resource groups), offer to break it into sections or focus on a subset first.
- Ask the user what things they would like to see in the response by giving options such as "Headers", "Status Codes", and provide only those in response.

## Example

For a test run with no test case IDs or tag, specify the validation error and response body. Compare the result with the [worked example](reference/testmu_example.md).

## Limitations

- Use this skill only when the task clearly matches its upstream source and local project context.
- Verify commands, generated code, dependencies, credentials, and external service behavior before applying changes.
- Do not treat examples as a substitute for environment-specific tests, security review, or user approval for destructive or costly actions.
