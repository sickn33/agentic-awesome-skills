---
name: recsys-pipeline-architect
description: "Design and evaluate a recommendation pipeline with explicit retrieval, ranking and evaluation contracts."
category: data-ai
risk: critical
source: community
source_repo: mturac/recsys-pipeline-architect
source_type: community
date_added: "2026-05-16"
author: mturac
tags: [recommender-system, ranking, feed-algorithm, recsys, personalization, for-you-feed, rag-reranker, pipeline-architecture]
tools: [claude, codex, cursor, gemini, opencode, cline, continue, windsurf]
license: "MIT"
license_source: "https://github.com/mturac/recsys-pipeline-architect/blob/main/LICENSE"
---

# Recsys Pipeline Architect

## When to Use

Design and evaluate a recommendation pipeline with explicit retrieval, ranking and evaluation contracts.

## Workflow

1. Define the recommendation surface, eligible inventory, request context, interaction feedback and latency budget.
2. Specify candidate retrieval inputs and outputs, deduplication and eligibility rules. Define ranker features, when each is available, and a fallback for new users and empty candidate sets.
3. Create an offline replay with event-time feature availability and chronological splits. Compare candidate recall, ranked relevance at K and inventory coverage against a popularity baseline. Include cold-start and low-activity slices.
4. Design an online validation plan with exposure logging, outcome and guardrail metrics. Test that blocked and unavailable items stay excluded, and that failures reliably return eligible fallbacks.

## Example

For a news feed, use eligible recent articles as the cold-start fallback and verify that embargoed articles never pass the final filter.

## Limitations

This workflow requires evidence for the system under review. Mark observations that remain unverified.

Historical attribution: [recsys-pipeline-architect](https://github.com/mturac/recsys-pipeline-architect).
