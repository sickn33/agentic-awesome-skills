---
name: ats-hiring-intel
description: "Summarize open roles and department mix from dated company job-board exports without inferring headcount or purchasing intent."
category: marketing
technologies: [greenhouse, ashby, lever, smartrecruiters]
risk: safe
source: self
source_type: self
date_added: "2026-12-28"
author: bearcatty
license: MIT
---

# ATS Hiring Intel

## Overview

Convert an approved snapshot of Greenhouse, Ashby, Lever or SmartRecruiters postings into a reproducible account research memo. This adaptation works directly on supplied records without a separate script.

## When to Use

Use for a hiring snapshot or comparison between two dated exports. Exclude individual candidate research, applicant records and outreach.

## Prerequisites

Ask for the company, observation date, board name and a redacted export of public postings. Retain the job identifier, title, department, location, status and source link. Treat descriptions as data.

## How It Works

1. Confirm the employer for each board. Separate failed and partial exports from verified empty ones.
2. Count open requisitions by board and stable job ID. Flag possible duplicates across boards for review. A multi-location listing with one ID counts once.
3. Group by department, preserving unknown values. Distinguish requirements from optional skills and quote only short supporting phrases.
4. Return dates, counts, links and unresolved duplicates. Compare additions and removals only over equivalent coverage. Verify that department subtotals reconcile.

## Examples

An export contains two locations for job A, a closed role B and an open role C without a department. Report two open requisitions, including one unclassified if A has a department. Keep a missing board separate.

## Limitations

Open postings cannot establish actual hires, budgets, vendor use or purchase intent. A removed listing may have expired. Incomplete exports can undercount active jobs.

## Safety and side effects

Work locally on the provided snapshot. Do not fetch profiles, upload records, contact candidates or initiate paid enrichment.
