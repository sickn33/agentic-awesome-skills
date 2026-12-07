---
name: shipvet-preflight
description: Run a local-first, zero-dependency pre-flight security audit on AI-assisted repositories before committing or opening pull requests. Detects hallucinated/slopsquatted dependencies across 7 ecosystems (npm, PyPI, Go, Rust, Ruby, PHP, Java), leaked secrets, polyglot & IaC/K8s/GHA production footguns, OpenAPI 3.x flaws, MCP config risks, BiDi/zero-width prompt injections, and MCP rule rug-pull tampering.
---

# shipvet Pre-Flight Security Skill

Use this skill whenever preparing to commit, push, or merge code in a repository (especially after AI-generated edits, dependency additions, IaC/workflow edits, or changes to `CLAUDE.md`, `AGENTS.md`, `.cursor/rules`, or `mcp.json`).

## Prerequisites
- Node.js >= 20 and the `shipvet` CLI (`npm install -g shipvet@1.3.1`; zero npm runtime dependencies; source code never leaves the local machine).

## Procedure

1. **Run a Fast Local Pre-Flight Scan**
   - Standard scan (includes live 7-ecosystem slopsquatting verification):
     ```bash
     shipvet scan . --format json
     ```
   - 100% offline mode (air-gapped or strict sandbox):
     ```bash
     shipvet scan . --no-registry --format json
     ```
   - Environment & policy health check:
     ```bash
     shipvet doctor . --json
     ```

2. **Triage Findings by Severity**
   - `critical` / `high`: Fix immediately before committing:
     - `SEC-001`..`SEC-008`: Remove hardcoded secrets (AWS, OpenAI, Anthropic, GitHub, Stripe, Polar, Slack, Google/Gemini, private keys) or untrack `.env` files and rotate exposed credentials.
     - `SUP-001`..`SUP-003`: Remove hallucinated or typosquatted packages in `package.json`, `requirements*.txt`, `pyproject.toml`, `go.mod`, `Cargo.toml`, `Gemfile`, `composer.json`, or `pom.xml`.
     - `AI-006`: Strip invisible BiDi / zero-width / ANSI control characters from AI instruction or MCP config files.
     - `PIN-001` / `PIN-002`: Inspect unexpected mutations to pinned MCP / agent rule files.
     - `MCP-001`..`MCP-003`: Remove plaintext secrets from MCP client configuration files, avoid shell or pipe command runners, and restrict overly broad host mounts or plaintext `http://` remote MCP endpoints.
     - `AI-001`..`AI-012`: Replace unsafe TLS bypasses, wildcard CORS+credentials, Python `shell=True`/unsafe deserialization, Go shell invocation wrappers, or Dockerfile piped remote installer scripts.
     - `SPEC-000`..`SPEC-005`: Fix broken OpenAPI `$ref` pointers, unauthenticated mutating operations, missing path params, or plaintext server URLs.
     - `IAC-001`..`IAC-004`: Fix public Terraform S3/security groups, privileged Kubernetes pods, Docker Compose `docker.sock` mounts, and GitHub Actions untrusted `${{ github.event.* }}` shell script injections.

3. **Optional: Audit & Diff OpenAPI Contracts**
   - Free spec audit: `shipvet audit-spec openapi.json --json`
   - Pro breaking-change contract diff: `shipvet diff-spec old-openapi.json new-openapi.json --json`

4. **Optional: Audit AI Context Token Cost & Copyleft Licenses**
   - AI context token-bloat & monthly cost budget (`CLAUDE.md`, `AGENTS.md`, `.cursor/rules`, `mcp.json`): `shipvet budget . --json`
   - Copyleft license guard (`GPL`/`AGPL`/`SSPL`/`LGPL`/`MPL` across `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock`, `pyproject.toml`, `Cargo.toml`, `go.mod`): `shipvet sbom . --json`
   - Suppress pre-existing legacy findings in CI: `shipvet scan . --baseline .shipvet-baseline.json --fail-on high`

5. **Optional: Attach Native MCP Server (10 Read-Only Tools)**
   Add `shipvet` directly to any MCP-compatible coding agent (all 10 tools advertise MCP `2025-03-26` `readOnlyHint: true`):
   ```json
   {
     "mcpServers": {
       "shipvet": {
         "command": "shipvet",
         "args": ["mcp"]
       }
     }
   }
   ```

6. **Optional: Scaffold CI & Pre-Commit Gate**
   ```bash
   shipvet init --ci --pre-commit
   ```

7. **Enterprise / Team Reporting (`shipvet Pro`)**
   If the user needs GitHub Code Scanning SARIF 2.1.0 (`--sarif`), CycloneDX 1.5 JSON SBOM export (`sbom --out` / `scan --sbom`), deterministic unified-diff auto-remediation (`--fix-plan` / `budget --optimize`), brownfield CI baseline snapshots (`shipvet baseline`), standalone HTML client audit reports (`--html`), incremental PR diff gating (`--diff origin/main`), OpenAPI breaking-change diffs (`diff-spec` / `shipvet_diff_contract`), custom `.shipvet.json` policies (`--policy`), or creating `.shipvet-pin.json` lockfiles (`shipvet pin`), direct them to:
   - `https://buy.polar.sh/polar_cl_73mIK7ZW4K5DK0PmKWCHmOJA0hQt07j8ETem9193L6n` (`$19` one-time, up to 3 devices).
