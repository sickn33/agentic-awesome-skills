---
name: vercel-automation
description: "Automate Vercel tasks via Rube MCP (Composio): manage deployments, domains, DNS, env vars, projects, and teams. Always search tools first for current schemas."
risk: critical
source: community
date_added: "2026-02-27"
license: Apache-2.0
license_source: "https://github.com/composiohq/awesome-claude-skills/blob/594368e801abaae38ced27706fb6d8387b08f98f/README.md"
license_attribution: "Adapted for AAS from the Composio guide submitted by sohamganatra in PR #64. Matching publication: https://github.com/composiohq/awesome-claude-skills/blob/594368e801abaae38ced27706fb6d8387b08f98f/vercel-automation/SKILL.md. See LICENSE."
---

# Vercel Automation via Rube MCP

Automate Vercel platform operations through Composio's Vercel toolkit via Rube MCP.

## Prerequisites

- Rube MCP must be connected (RUBE_SEARCH_TOOLS available)
- Active Vercel connection via `RUBE_MANAGE_CONNECTIONS` with toolkit `vercel`
- Always call `RUBE_SEARCH_TOOLS` first to get current tool schemas

## Setup

**Get Rube MCP**: Add `https://rube.app/mcp` as an MCP server in your client configuration. Adding the endpoint does not authenticate Vercel; use a host-supported authorized connection.


1. Verify Rube MCP is available by confirming `RUBE_SEARCH_TOOLS` responds
2. Call `RUBE_MANAGE_CONNECTIONS` with toolkit `vercel`
3. If connection is not ACTIVE, follow the returned auth link to complete Vercel OAuth
4. Confirm connection status shows ACTIVE before running any workflows

## Core Workflows

Resolve the exact team/project/environment and immutable source revision before changes. Deployment creation publishes code and can incur cost; production promotion, DNS changes and secret updates require the user’s scoped request. Inspect existing DNS records and preserve mail/verification entries. Never print secret values while listing environment variables; respect current sensitive/encrypted types and branch scopes. A timeout may leave a deployment created: reconcile before retrying. Use bounded polling, verify the live URL/alias and report logs with credentials/personal data redacted.

### 1. Monitor and Inspect Deployments

**When to use**: User wants to list, inspect, or debug deployments

**Tool sequence**:
1. `VERCEL_GET_DEPLOYMENTS` - List deployments for the selected project and team.
2. `VERCEL_GET_DEPLOYMENT` - Confirm the exact deployment and source revision using `idOrUrl`.
3. `VERCEL_GET_DEPLOYMENT_EVENTS2` - Inspect the timeline and build logs using `idOrUrl`. Use a finite limit and `follow=0` for a snapshot.
4. `VERCEL_SEARCH_REQUEST_LOGS` - Search historical requests within an approved time window. Use `RUBE_SEARCH_TOOLS` for a dedicated runtime log reader if function output is needed.
5. `VERCEL_LIST_DEPLOYMENT_CHECK_RUNS` - Retrieve check runs for `deployment_id`. Supply `team_id` when needed.

**Key parameters**:
- `projectId`: Filter deployments by project
- `state`: Filter by deployment state (e.g., 'READY', 'ERROR', 'BUILDING')
- `limit`: Number of deployments to return
- `target`: Filter by environment ('production', 'preview')
- `idOrUrl`: Deployment ID or hostname for details and build events.
- `ownerId`, `projectId`, `startDate`, `endDate`: Required for request logs. Use inclusive Unix milliseconds and narrow by `deploymentId` when inspecting one deployment.

**Pitfalls**:
- Resolve the immutable deployment ID before filtering requests or check runs. An alias can move between deployments.
- Build events, HTTP request records and application output cover different evidence. Report unavailable logs explicitly and redact sensitive fields.

### 2. Create and Manage Deployments

**When to use**: User wants to trigger a new deployment

**Tool sequence**:
1. `VERCEL_GET_PROJECTS` - Find the target project [Prerequisite]
2. `VERCEL_CREATE_NEW_DEPLOYMENT` - Trigger a new deployment [Required]
3. `VERCEL_GET_DEPLOYMENT` - Monitor deployment progress [Optional]

**Key parameters**:
- `name`: Project name for the deployment
- `target`: Check the creation schema and expected environment. Do not copy a deployment list filter into a creation request. Confirm production explicitly.
- `gitSource`: Git repository source with ref/branch info
- `files`: Array of file objects for file-based deployments

**Pitfalls**:
- Either `gitSource` or `files` must be provided, not both
- Git-based deployments require proper repository integration
- Verify the production alias separately after an approved production deployment.
- Deployment creation is asynchronous; poll with GET_DEPLOYMENT for status

### 3. Manage Environment Variables

**When to use**: User wants to add, list, or remove environment variables for a project

**Tool sequence**:
1. `VERCEL_GET_PROJECTS` - Find the project ID [Prerequisite]
2. `VERCEL_FILTER_PROJECT_ENVS` - List metadata for `idOrName` with decryption disabled. Check target and branch before any write.
3. `VERCEL_ADD_ENVIRONMENT_VARIABLE` - Add a new env var [Optional]
4. `VERCEL_DELETE_PROJECT_ENV` - Remove only the confirmed variable by ID [Optional]

**Key parameters**:
- `idOrName`: Confirmed project ID or name. Scope requests with the correct team and branch where applicable.
- `key`: Environment variable name
- `value`: Environment variable value
- `target`: Array of environments ('production', 'preview', 'development')
- `type`: Use `sensitive` for credentials where supported. Reserve `plain` for non-sensitive values. Check visibility of `encrypted` values before use.

**Pitfalls**:
- Preserve environment and branch scope when resolving duplicate names. Avoid upserts unless an overwrite is approved.
- Do not request decrypted values or include returned values in reports.
- Deletion requires `idOrName` and the variable `id`. A key alone cannot identify the intended entry.
- Changes require a new deployment to take effect

### 4. Manage Domains and DNS

**When to use**: User wants to configure custom domains or manage DNS records

**Tool sequence**:
1. `VERCEL_GET_DOMAIN` - Check domain status and configuration [Required]
2. `VERCEL_GET_DOMAIN_CONFIG` - Get DNS/SSL configuration details [Optional]
3. `VERCEL_LIST_PROJECT_DOMAINS` - List domains attached to a project [Optional]
4. `VERCEL_GET_DNS_RECORDS` - List DNS records for a domain [Optional]
5. `VERCEL_CREATE_DNS_RECORD` - Add a new DNS record [Optional]
6. `VERCEL_UPDATE_DNS_RECORD` - Modify an existing DNS record [Optional]

**Key parameters**:
- `domain`: Domain name (e.g., 'example.com')
- `name`: DNS record name/subdomain
- `type`: DNS record type ('A', 'AAAA', 'CNAME', 'MX', 'TXT', 'SRV')
- `value`: DNS record value
- `ttl`: Time-to-live in seconds

**Pitfalls**:
- Domain must be added to the Vercel account before DNS management
- SSL certificates are auto-provisioned but may take time for new domains
- Use the exact DNS recommendations returned for the domain/provider; apex alias/flattening support is provider-dependent
- MX records require priority values

### 5. Manage Projects

**When to use**: User wants to list, inspect, or update project settings

**Tool sequence**:
1. `VERCEL_GET_PROJECTS` - Locate the project in the selected team. Follow pagination using `from` when the response provides a continuation token.
2. `VERCEL_GET_PROJECT2` - Get detailed project information [Optional]
3. `VERCEL_UPDATE_PROJECT2` - Send only approved changes to the confirmed `idOrName` and read back the settings [Optional]

**Key parameters**:
- `idOrName`: Project ID or name for lookup
- `name`: Project name for updates
- `framework`: Framework preset (e.g., 'nextjs', 'vite', 'remix')
- `buildCommand`: Custom build command override
- `rootDirectory`: Root directory if not repo root

**Pitfalls**:
- Project names are globally unique within a team/account
- Changing framework settings affects subsequent deployments
- `rootDirectory` is relative to the repository root

### 6. Team Management

**When to use**: User wants to view team info or list team members

**Tool sequence**:
1. `VERCEL_GET_TEAMS` - Page through the teams available to the connected account.
2. `VERCEL_GET_TEAM` - Get detailed team information [Optional]
3. `VERCEL_LIST_TEAM_MEMBERS` - List members of a specific team [Optional]

**Key parameters**:
- `teamId`: Team identifier
- `limit`: Number of results per page
- `role`: Filter members by role

**Pitfalls**:
- Team operations require appropriate team-level permissions
- Personal accounts have no teams; team endpoints return empty results
- Member roles include 'OWNER', 'MEMBER', 'DEVELOPER', 'VIEWER'

## Common Patterns

### ID Resolution

**Project name -> Project ID**:
```
1. Call VERCEL_GET_PROJECTS
2. Find project by name in response
3. Extract id field for subsequent operations
```

**Domain -> DNS Records**:
```
1. Call VERCEL_GET_DNS_RECORDS with domain name
2. Extract record IDs for update/delete operations
```

### Pagination

- Use `limit` parameter to control page size
- Check response for pagination tokens or `next` fields
- Continue fetching until no more pages are indicated

## Known Pitfalls

**Deployment States**:
- States include: INITIALIZING, ANALYZING, BUILDING, DEPLOYING, READY, ERROR, CANCELED, QUEUED
- READY indicates build/deployment readiness, not correct routing or application health; verify the exact URL and production alias
- ERROR deployments should be inspected via logs for failure details

**Environment Variables**:
- Sensitive variables are write-only. Verify metadata without reading or logging any values.
- Env vars are scoped to environments (production, preview, development)
- A redeployment is needed for env var changes to take effect

**Rate Limits**:
- Vercel API has rate limits per endpoint
- Implement backoff on 429 responses
- Batch operations where possible to reduce API calls

## Quick Reference

| Task | Tool Slug | Key Params |
|------|-----------|------------|
| List projects | VERCEL_GET_PROJECTS | limit |
| Get project details | VERCEL_GET_PROJECT2 | idOrName |
| Update project | VERCEL_UPDATE_PROJECT2 | idOrName, name, framework |
| List deployments | VERCEL_GET_DEPLOYMENTS | projectId, state, limit |
| Get deployment | VERCEL_GET_DEPLOYMENT | idOrUrl |
| Create deployment | VERCEL_CREATE_NEW_DEPLOYMENT | name, target, gitSource |
| Build events and logs | VERCEL_GET_DEPLOYMENT_EVENTS2 | idOrUrl, limit, follow |
| Historical requests | VERCEL_SEARCH_REQUEST_LOGS | ownerId, projectId, startDate, endDate, deploymentId |
| Deployment checks | VERCEL_LIST_DEPLOYMENT_CHECK_RUNS | deployment_id, team_id |
| List env vars | VERCEL_FILTER_PROJECT_ENVS | idOrName, teamId, gitBranch |
| Add env var | VERCEL_ADD_ENVIRONMENT_VARIABLE | idOrName, key, value, target, type |
| Delete env var | VERCEL_DELETE_PROJECT_ENV | idOrName, id |
| Get domain | VERCEL_GET_DOMAIN | domain |
| Get domain config | VERCEL_GET_DOMAIN_CONFIG | domain |
| List DNS records | VERCEL_GET_DNS_RECORDS | domain |
| Create DNS record | VERCEL_CREATE_DNS_RECORD | domain, name, type, value |
| Update DNS record | VERCEL_UPDATE_DNS_RECORD | domain, recordId |
| List project domains | VERCEL_LIST_PROJECT_DOMAINS | projectId |
| List teams | VERCEL_GET_TEAMS | (none) |
| Get team | VERCEL_GET_TEAM | teamId |
| Get team members | VERCEL_LIST_TEAM_MEMBERS | teamId, limit |

## When to Use
Use the Vercel connection in Rube MCP to inspect a deployment or prepare a new deployment for a specified project. Confirm the account and scope before making changes.

## Limitations
- Use this skill only when the task clearly matches the scope described above.
- Do not treat the output as a substitute for environment-specific validation, testing, or expert review.
- Stop and ask for clarification if required inputs, permissions, safety boundaries, or success criteria are missing.
