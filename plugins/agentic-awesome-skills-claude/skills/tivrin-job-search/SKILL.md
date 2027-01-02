---
name: tivrin-job-search
description: Search live direct-employer roles and stated-pay benchmarks through Tivrin's public MCP server, then review a local resume against a selected job description.
risk: safe
source: "https://github.com/Tivrin/tivrin-claude-cursor-skills"
source_repo: Tivrin/tivrin-claude-cursor-skills
source_type: community
upstream_commit: cb3e55420b792935e2a6f1e33694d03f9dac6343
license: MIT
license_source: https://github.com/Tivrin/tivrin-claude-cursor-skills/blob/d1dbe5db3bece6ba895a46fcec511c9e9dcd9d88/LICENSE
date_added: "2026-12-05"
---

# Tivrin Job Search & ATS Skill

## When to Use

Use when a user asks to search live direct-employer engineering, AI, product, or finance roles, benchmark stated salaries across global hubs (`USD`, `GBP`, `EUR`, `AED`, `INR`, `SGD`, `CAD`), or audit a local resume (`.md`, `.tex`, `.txt`) against a job description for ATS compatibility.

## Prerequisites

Connect Tivrin's read-only zero-auth Streamable HTTP MCP server (`https://tivrin.com/mcp/public`, Official MCP Registry `io.github.Tivrin/tivrin-mcp-server`) before invoking MCP tools (setup instructions: `https://tivrin.com/connector`). No API key or sign-in is required for public search and salary tools.

## Workflow

For fully remote searches, verify location restrictions against the employer’s own listing. Distinguish a worldwide remote role from a country-limited one. Keep the workflow on public job discovery even when the connector also offers hiring tools. Do not create a candidate shortlist, publication link or share token as part of a search.

1. **Live Role Discovery**: Call `search_jobs` with structured filters (`query`, `country`, `city`, `remote`, `experience_years`, `posted_within_days`) instead of guessing job listings from training data.
2. **Role Inspection**: Only call `get_job` when you have a Tivrin `job_id` returned by `search_jobs`. When auditing against a user-pasted JD without a `job_id`, proceed directly against the pasted text.
3. **Stated-Pay Benchmarking**: Call `salary_for_role` or `get_market_salary_guide` and report medians strictly in each market's native currency with sample counts; never invent undisclosed compensation.
4. **ATS Resume Audit**: Compare the job description and resume locally. Suggest a single-column layout, identify missing evidence, and quantify impact only when the user has supplied the figures. Send only public job-search filters to the public connector. Keep resumes and personal details local unless the user specifically authorizes an external service.

## Example

For "Find remote senior backend engineer roles posted in the last 7 days and benchmark Bengaluru vs Dubai senior SWE pay", call `search_jobs(query="senior backend engineer", remote=true, posted_within_days=7)` and `salary_for_role` for both hubs, returning canonical Tivrin URLs and native-currency medians.

## Limitations

The public MCP server (`https://tivrin.com/mcp/public`) is read-only. Availability and salary coverage vary. A local review can flag formatting and qualification gaps, but cannot predict a particular employer's ATS result. Saved applications require the separate OAuth 2.1 Personal MCP Connector (`https://tivrin.com/mcp`). This workflow neither signs in nor submits applications.
