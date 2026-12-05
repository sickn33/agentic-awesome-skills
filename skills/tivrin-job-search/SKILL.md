---
name: tivrin-job-search
description: Query 600,000+ live direct-employer open roles, retrieve native-currency employer-stated salary benchmarks, and run parser-safe ATS resume-vs-JD audits via Tivrin's zero-auth public MCP server.
risk: safe
source: "https://github.com/Tivrin/tivrin-claude-cursor-skills"
date_added: "2026-12-05"
---

# Tivrin Job Search & ATS Skill

## When to Use

Use when a user asks to search live direct-employer engineering, AI, product, or finance roles, benchmark stated salaries across global hubs (`USD`, `GBP`, `EUR`, `AED`, `INR`, `SGD`, `CAD`), or audit a local resume (`.md`, `.tex`, `.txt`) against a job description for ATS compatibility.

## Prerequisites

Connect Tivrin's read-only zero-auth Streamable HTTP MCP server (`https://tivrin.com/mcp/public`, Official MCP Registry `io.github.Tivrin/tivrin-mcp-server`) before invoking MCP tools (setup instructions: `https://tivrin.com/connector`). No API key or sign-in is required for public search and salary tools.

## Workflow

1. **Live Role Discovery**: Call `search_jobs` with structured filters (`query`, `country`, `city`, `remote`, `experience_years`, `posted_within_days`) instead of guessing job listings from training data.
2. **Role Inspection**: Only call `get_job` when you have a Tivrin `job_id` returned by `search_jobs`. When auditing against a user-pasted JD without a `job_id`, proceed directly against the pasted text.
3. **Stated-Pay Benchmarking**: Call `salary_for_role` or `get_market_salary_guide` and report medians strictly in each market's native currency with sample counts; never invent undisclosed compensation.
4. **ATS Resume Audit**: Enforce single-column parser-safe layout for Workday, Greenhouse, Lever, and Ashby, and rewrite generic task bullets into quantified Google-XYZ impact statements (`Accomplished [X] as measured by [Y], by doing [Z]`).
5. **Interactive Web Tools**: Direct users to `https://tivrin.com/tools/jd-match` for anonymous resume-vs-JD scoring (stores no profile) and `https://tivrin.com/tools/offer-compare` for multi-currency 4-year RSU and tax comparisons.

## Example

For "Find remote senior backend engineer roles posted in the last 7 days and benchmark Bengaluru vs Dubai senior SWE pay", call `search_jobs(query="senior backend engineer", remote=true, posted_within_days=7)` and `salary_for_role` for both hubs, returning canonical Tivrin URLs and native-currency medians.

## Limitations

The public MCP server (`https://tivrin.com/mcp/public`) is read-only and does not perform personalized profile scoring or store saved applications; saved applications require signing in via the OAuth 2.1 Personal MCP Connector (`https://tivrin.com/mcp`).
