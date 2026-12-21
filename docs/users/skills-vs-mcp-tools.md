# Agent skills, system prompts and MCP tools

A **skill** describes how to repeat a task. A **system prompt** sets the assistant's role or standing instructions. An **MCP server** can expose tools or resources to a connected client through the Model Context Protocol. You can use all three in one code review.

| What you need | Where it belongs | Example |
| --- | --- | --- |
| A rule for every conversation in your application | System prompt, if you control the application | Ask the assistant to separate verified findings from assumptions. |
| Instructions for today's job | User prompt | Review the change to the project rename form. |
| A reusable review procedure | [Skill](ai-agent-skills.md) | Check affected callers, regressions and missing tests. |
| Access to an external system | An authorized client tool or MCP server | Read the changed files of a pull request from a repository service. |

## What a skill does

An agent skill packages a procedure in `SKILL.md`, sometimes with examples, reference files and scripts. For instance, [code-review-checklist](https://aaskills.tech/skill/code-review-checklist/) guides a review of a patch. If the agent already has the diff, it can follow the checklist without connecting to a repository service.

Read any [bundled scripts and requirements](security-and-antivirus.md) first. The skill itself grants no permission to run code, post comments or access accounts.

## What AAS MCP does

The local AAS Core server gives Codex or Claude Code read-only access to the release catalog. The agent uses its own tools to inspect the project. It searches with `search_skills`, reads candidates with `get_skill` and can inspect [supporting files](aas-core.md#read-the-complete-bundle) with `list_skill_files` and `read_skill_file`.

The agent chooses the IDs. The server validates them and returns a proposed manifest in memory through `compose_stack`. The client can inspect it with `inspect_stack`, compare versions with `diff_stack` or [record selection evidence](aas-core.md#selection-evidence-sidecar). Local catalog requests work offline after setup. Your coding agent may still use its own network services.

The [hosted plugin for Codex and ChatGPT](https://aaskills.tech/plugins/aas-core/) is another way to search. It receives the data your client sends and cannot inspect local files. It exposes files for reviewed bundles only. Other entries are available for discovery. Keep secrets and private code out of queries.

## What other MCP tools do

A repository server might let an agent read a diff and post a comment. A database server might expose a read-only query. Check the [tools each server offers](https://modelcontextprotocol.io/docs/learn/server-concepts) and the account permissions behind them. For a review that needs only the supplied diff, leave write access disabled.

## What the CLI does

The local AAS CLI validates `aas-stack.json` against its catalog and [previews a plan](aas-core.md#validate-and-preview-the-plan) for a specific target. The manifest contains the project profile, targets and selected IDs. Ask the agent to explain its choices before you save them. Review the [separate installer preview](aas-core.md#use-the-reviewed-selection) before copying files.

## Which path should you start with?

For a one-off review, give the agent the patch and a clear request. When you need the same procedure across reviews, try a [single skill](getting-started.md#install-one-skill-from-github) or a [pack](plugins.md). If several parts of the project need different procedures, [compare candidates and build a stack](choosing-agent-skills.md).

> Review this diff using the code review checklist. For each finding, give a file, line, likely user impact and a way to reproduce the issue. Flag missing context. Leave files unchanged and keep the review in this conversation.

## Preview limits

A valid stack means Core could check the structure, catalog identity and skill IDs. You still need to verify that each skill fits your task. Planning can write a requested plan file and leaves the target skills unchanged. Core apply and recovery remain experimental.
