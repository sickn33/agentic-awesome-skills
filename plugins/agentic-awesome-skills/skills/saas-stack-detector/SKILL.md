---
name: saas-stack-detector
description: "Reconcile an authorized SaaS inventory against procurement records and owner confirmations, distinguishing current subscriptions from stale evidence."
category: marketing
technologies: []
risk: safe
source: self
source_type: self
date_added: "2026-12-28"
author: bearcatty
license: MIT
---

# SaaS Stack Detector

## Overview

Build a dated inventory of software subscriptions from records supplied by an authorized team. Keep vendor evidence separate from assumptions about usage.

## When to Use

Use for a procurement review, renewal meeting or internal software inventory. Skip external profiling and infrastructure discovery.

## Prerequisites

Request a redacted subscription register, contract dates and dated owner confirmations. Exclude account IDs, payment details, access tokens and staff names.

## How It Works

1. Preserve each supplied record identifier and observation date. Normalize aliases only when the evidence links the products.
2. Separate active contracts, owner-confirmed usage, historical purchases and unresolved mentions. Never infer deployment from a supplier name.
3. Compare cancellation dates to the review date. Keep conflicting evidence visible and list questions for the owner.
4. Return product, category, evidence date, status, source reference and confidence. Check that every confirmed row has direct support.

## Examples

A register lists an expired CRM subscription and a current invoice for a different product from the same vendor. Keep the CRM historical and mark usage of the second product unknown until the owner confirms it.

## Limitations

Billing evidence cannot establish deployment, utilization or seat counts. Absence from the register does not establish absence from the organization.

## Safety and side effects

Use supplied data only. Do not query external systems, inspect third-party infrastructure, upload records or cancel subscriptions.
