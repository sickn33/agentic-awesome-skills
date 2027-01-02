# Worked Example: Test Run Management API (Detail Design)

> **Illustrative design only.** This is not a real TestMu AI product API. It shows the exact output format SKILL.md asks for, applied to a test-management domain. Check the provider’s documentation for actual endpoint contracts.

**User prompt:** "Design an API for a tool where teams create projects, store test cases, trigger test runs from CI and report results. Detail Design, all sections."

---

## Base URL & Auth Summary

| Item | Value |
|---|---|
| Base URL | `https://api.example.com` |
| User routes | `Authorization: Bearer <JWT>` |
| CI routes (report results) | `X-Api-Key: <project-api-key>` |
| Admin-only | `DELETE /api/v1/projects/{projectId}` (`403` for non-admins) |

Every operation checks access to its project before disclosing or modifying records. Scope CI keys to one project and result reporting. Reject unauthorized cross-project IDs and prevent error text from exposing secrets. Limit JSON bodies to 1 MiB and pages to 100 items. Document the rate limit per authenticated caller and return `429` on excess. Serialize aborts and result submissions against the run state. Reject conflicting results for a completed case and deduplicate exact retries within the run.

## Endpoints

```
GET    /api/v1/projects                              - list projects
POST   /api/v1/projects                              - create a project
DELETE /api/v1/projects/{projectId}                  - delete a project (admin)
POST   /api/v1/projects/{projectId}/test-cases       - create a test case
POST   /api/v1/projects/{projectId}/runs             - start a test run
GET    /api/v1/runs/{runId}                          - get run status and counts
POST   /api/v1/runs/{runId}/abort                    - abort a running run
POST   /api/v1/runs/{runId}/results                  - report results from CI
```

---

### `PROJECTS`

#### `GET /api/v1/projects`
> Lists projects the caller can access. Supports `page`, `limit`, `sort` (`name`, `-createdAt`), `filter[name]`.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer <token>` | Yes |

**Success Response** - `200 OK`
```json
{
  "data": [
    { "id": "prj_8f2a", "name": "Checkout Web", "key": "CHK", "createdAt": "2026-11-02T09:14:00Z" }
  ],
  "pagination": { "total": 12, "page": 1, "limit": 1, "totalPages": 12 }
}
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `400` | Bad Request - invalid `sort` or `limit` |
| `401` | Unauthorized - missing or invalid token |

#### `POST /api/v1/projects`
> Creates a project. `key` is a short unique prefix used in test case ids (e.g. `CHK-12`).

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Content-Type` | `application/json` | Yes |
| `Authorization` | `Bearer <token>` | Yes |

**Request Body**
```json
{
  "name": "string, required - project name, 3 to 80 chars",
  "key": "string, required - 2 to 6 uppercase letters, unique",
  "description": "string, optional"
}
```

**Success Response** - `201 Created`
```json
{ "id": "prj_8f2a", "name": "Checkout Web", "key": "CHK", "description": null, "createdAt": "2026-11-02T09:14:00Z" }
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `401` | Unauthorized - missing or invalid token |
| `409` | Conflict - `key` already used |
| `422` | Unprocessable Entity - `key` format invalid |

#### `DELETE /api/v1/projects/{projectId}`
> Deletes a project and its test cases. Runs and results are kept for audit. Admin only.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer <token>` (admin role) | Yes |

**Success Response** - `204 No Content`

**Error Codes**
| Code | Meaning |
|------|---------|
| `403` | Forbidden - caller is not an admin |
| `404` | Not Found - no such project |

---

### `TEST CASES`

#### `POST /api/v1/projects/{projectId}/test-cases`
> Creates a test case in the project. The server assigns `ref` from the project key.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Content-Type` | `application/json` | Yes |
| `Authorization` | `Bearer <token>` | Yes |

**Request Body**
```json
{
  "title": "string, required - what the test checks",
  "priority": "string, optional - one of low, medium, high (default medium)",
  "tags": "string[], optional - e.g. [\"smoke\", \"payments\"]",
  "steps": "object[], optional - [{ \"action\": \"string\", \"expected\": \"string\" }]"
}
```

**Success Response** - `201 Created`
```json
{ "id": "tc_51c0", "ref": "CHK-12", "title": "Pay with saved card", "priority": "high", "tags": ["smoke"], "steps": [] }
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `404` | Not Found - no such project |
| `422` | Unprocessable Entity - unknown `priority` value |

---

### `TEST RUNS`

#### `POST /api/v1/projects/{projectId}/runs`
> Starts a run for a set of test cases (or a tag). Require exactly one nonempty selector. Scope the `Idempotency-Key` to the authenticated caller, project and operation. An identical retry during the documented retention window returns the original run.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Content-Type` | `application/json` | Yes |
| `Authorization` | `Bearer <token>` | Yes |
| `Idempotency-Key` | `<uuid>` | Yes |

**Request Body**
```json
{
  "name": "string, required - e.g. \"nightly #482\"",
  "testCaseIds": "string[], optional - ids to run; omit to use tag",
  "tag": "string, optional - run every case with this tag",
  "environment": "string, required - e.g. \"staging\"",
  "commitSha": "string, optional - commit under test"
}
```

**Success Response** - `201 Created`
```json
{ "id": "run_9d3e", "status": "queued", "total": 24, "createdAt": "2026-11-02T22:00:05Z" }
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `400` | Bad Request - both selectors supplied or neither usable |
| `409` | Conflict - same `Idempotency-Key` with a different body |
| `422` | Unprocessable Entity - unknown test case id |

**Example error** for a request without either selector, returning `400 Bad Request`

```json
{
  "code": "invalid_run_selector",
  "message": "Provide either a nonempty testCaseIds array or one tag."
}
```

#### `GET /api/v1/runs/{runId}`
> Returns run status (`queued`, `running`, `passed`, `failed`, `aborted`) and result counts.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer <token>` | Yes |

**Success Response** - `200 OK`
```json
{
  "id": "run_9d3e", "name": "nightly #482", "status": "running", "environment": "staging",
  "counts": { "total": 24, "passed": 15, "failed": 2, "skipped": 0, "pending": 7 },
  "startedAt": "2026-11-02T22:00:40Z", "finishedAt": null
}
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `404` | Not Found - no such run |

#### `POST /api/v1/runs/{runId}/abort`
> Stops a queued or running run. Pending results become `skipped`.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Authorization` | `Bearer <token>` | Yes |

**Success Response** - `200 OK`
```json
{ "id": "run_9d3e", "status": "aborted" }
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `404` | Not Found - no such run |
| `409` | Conflict - run already finished |

---

### `RESULTS`

#### `POST /api/v1/runs/{runId}/results`
> Bulk-reports results from a CI job (up to 500 per call). Server-to-server, so it uses the project API key.

**Headers**
| Header | Value | Required |
|--------|-------|----------|
| `Content-Type` | `application/json` | Yes |
| `X-Api-Key` | `<project-api-key>` | Yes |

**Request Body**
```json
{
  "results": "object[], required - [{ \"testCaseId\": \"string, required\", \"status\": \"passed | failed | skipped, required\", \"durationMs\": \"integer, optional\", \"error\": \"string, optional\" }]"
}
```

**Success Response** - `202 Accepted`
```json
{ "accepted": 24, "rejected": 0 }
```

**Error Codes**
| Code | Meaning |
|------|---------|
| `401` | Unauthorized - missing or invalid API key |
| `409` | Conflict - run already finished |
| `422` | Unprocessable Entity - unknown `testCaseId` or `status` |

---

**Where to test this design:** the generated API tests can run in parallel on TestMu AI HyperExecute (https://www.testmuai.com/support/docs/hyperexecute-api-testing/).
