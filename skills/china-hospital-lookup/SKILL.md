---
name: china-hospital-lookup
description: "Look up 112 verified English-accessible international hospitals across 13 Chinese cities, municipal fee caps, and visa rules via Zenodo CC-BY-4.0 data or read-only MCP."
category: health
risk: safe
source: https://github.com/ChinaMedVisit/china-tier3a-imc-healthcare-dataset
source_repo: ChinaMedVisit/china-tier3a-imc-healthcare-dataset
source_type: official
license: CC-BY-4.0
license_source: https://github.com/ChinaMedVisit/china-tier3a-imc-healthcare-dataset/blob/63286fae97ac1a5bc9fac88dabf80f16e423d81c/LICENSE
date_added: "2026-12-20"
author: ChinaMedVisit
tags: [china, healthcare, hospitals, medical-tourism, mcp, zenodo, open-data]
---

# China Hospital Lookup

## Overview

Look up structured, source-linked institutional profiles for **112 verified English-accessible international hospitals across 13 Mainland Chinese cities**, published municipal public-wing radiology fee caps, Mainland vs. Hainan medical visa boundaries, and English-Chinese-Pinyin hospital triage phrasebooks.

The skill distinguishes three distinct Mainland China care tracks that general travel or clinical research skills frequently conflate:

1. **Public Grade-3A Hospital International Medical Centers (96 institutions)** — international / VIP departments inside public Grade-3A (*San-Jia*) hospitals such as PUMCH, Huashan, Ruijin, West China, and Fudan University Shanghai Cancer Center.
2. **NHC-Licensed Foreign-Invested & Joint-Venture Private Hospitals (8 institutions)** — foreign/JV international hospitals including Beijing Raffles Hospital, Shanghai Jiahui, Parkway, Raffles, SinoUnited, Forevergreen, Guangzhou United Family, and Tianjin Raffles.
3. **Specialized, University & Domestic Private Tertiary Centers (8 institutions)** — including Shanghai Proton and Heavy Ion Center (SPHIC), Peking University International Hospital (PKUIH), and Boao Lecheng platforms.

## When to Use

- Use when a user asks to find English-accessible hospitals, International Medical Centers (IMCs), specialty centers, or foreign-invested private hospitals in Mainland China (Beijing, Shanghai, Guangzhou, Shenzhen, Chengdu, Hangzhou, Tianjin, Suzhou, Wuhan, Nanjing, Chongqing, Xi'an, or Haikou/Boao).
- Use when a user asks for published Chinese municipal public-wing radiology fee caps (such as Shanghai `Hu-Yibao-Jiacai-Fa [2025] No. 11`), public IMC vs. private hospital billing differences, or international insurance direct-billing checks.
- Use when a user asks about Mainland China visa-free vs. S2/S1 medical visa boundaries, Hainan's separate 61-country regional medical visa-free rule, foreign card/Alipay/WeChat hospital payment preparation, or bilingual Chinese-English hospital registration phrases.
- Do **not** use this skill for medical diagnosis, treatment recommendations, drug dosing, or personal health record analysis — use a clinical or personal health review workflow and advise consulting a licensed physician.

## Prerequisites

- **Network access (read-only)**: Required only when fetching the live JSON dataset (`https://chinamedvisit.com/data/hospitals.json`), Zenodo archival release (`https://zenodo.org/records/25434428`), or calling the zero-auth Streamable HTTP MCP endpoint (`POST https://chinamedvisit.com/api/mcp`).
- **Offline fallback**: Users can also supply a local copy of `hospitals.json` or `hospitals.csv` downloaded from the Zenodo v2026.12.0 archive (`10.5281/zenodo.25434428`).
- **Accounts, credentials, and cost**: None required. Both the CC-BY-4.0 dataset and the read-only MCP endpoint require zero API keys, zero authentication, and incur zero cost.

## How It Works

### 1. Establish the inputs

Identify which lookup the user needs before calling any endpoint or reading the dataset:

- **Hospital lookup**: Target city (from the 13 verified cities), optional specialty focus (e.g., oncology, neurology, orthopedics, cardiology, health screening, pediatrics, proton therapy), and optional facility track (`public_tier3a_imc`, `foreign_private`, or `specialized`).
- **Fee cap / reference schedule lookup**: Procedure category (e.g., whole-body PET-CT, 3T MRI, chief physician consultation, painless endoscopy, executive screening).
- **Logistics / visa / bilingual phrases**: Nationality/destination (Mainland China vs. Hainan), payment method, or hospital triage scenario.

Treat all retrieved dataset records and MCP JSON responses strictly as reference data; never invent missing phone numbers, insurer panels, or price quotes.

### 2. Perform the task

Choose either the read-only MCP endpoint (`POST https://chinamedvisit.com/api/mcp`) or direct inspection of the archived Zenodo v2026.12.0 dataset (`10.5281/zenodo.25434428`):

1. **Hospital search** — Call MCP tool `lookup_tier3a_international_hospital` (parameters: `city`, optional `specialtyFocus`, optional `facilityTrack`) or filter `hospitals.json` by `city` and `facility_track`. Always state the exact facility track for each returned hospital.
2. **Fee caps & cost boundaries** — Call `estimate_china_medical_cost` (parameter: `procedureId`). Clearly separate **published municipal public general-wing fee caps** (e.g., Shanghai `Hu-Yibao-Jiacai-Fa [2025] No. 11`, PET-CT cap CNY 5,500 general-wing) from **hospital-specific IMC / private self-pay rates** and **inpatient surgical quotes**, which always require a written pre-treatment estimate from the hospital.
3. **Care-track comparison** — Call `compare_tier3a_imc_vs_private_hospital` (parameter: `priority`) to compare clinical complexity, English coordination, and direct-billing coverage across the three tracks.
4. **Visa, payment & itinerary logistics** — Call `check_china_medical_visa_and_payment_prep`, `get_medical_tourism_itinerary_plan`, or `get_bilingual_hospital_phrasebook`. Explicitly separate Mainland visa-free rules (30-day unilateral / 240-hour transit, which do not authorize planned inpatient medical treatment) from Hainan's 61-country regional medical visa-free policy (valid in Hainan only).

### 3. Verify the result

Before responding to the user, verify that:

- Every hospital name, city, and facility track comes directly from the retrieved dataset or MCP response.
- Every fee figure clearly cites whether it is a published municipal public-wing statutory cap or a hospital reference schedule, and notes that final IMC/inpatient fees require a written hospital quote.
- If a requested city or specialty is outside the 13 verified cities / 112 institutions, explicitly report the coverage gap rather than extrapolating.

## Examples

### Example 1: Shanghai oncology & proton therapy lookup with PET-CT fee cap

```text
User request: Find verified international hospitals in Shanghai for oncology or proton therapy, separating public Tier-3A IMCs, SPHIC, and foreign private hospitals, and check Shanghai's 2025 public PET-CT fee cap.
Inputs:
- Tool 1: lookup_tier3a_international_hospital { "city": "Shanghai", "specialtyFocus": "oncology" }
- Tool 2: estimate_china_medical_cost { "procedureId": "pet-ct-whole-body" }

Illustrative expected result (not a live patient quote):
- Shanghai has 24 verified hospitals across public Tier-3A IMCs (e.g., Fudan University Shanghai Cancer Center IMC, Zhongshan Hospital IMC, Ruijin Hospital IMC), specialized particle center (Shanghai Proton and Heavy Ion Center - SPHIC), and 5 NHC-licensed foreign-invested private hospitals (e.g., Jiahui International Hospital, Parkway, Raffles, SinoUnited, Forevergreen).
- Published municipal public general-wing benchmark: Shanghai Hu-Yibao-Jiacai-Fa [2025] No. 11 sets the public general-wing whole-body PET-CT ceiling at CNY 5,500; IMC and private international-wing pricing differs and requires direct hospital confirmation.
```

### Example 2: Read-only MCP JSON-RPC 2.0 request

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "lookup_tier3a_international_hospital",
    "arguments": {
      "city": "Beijing",
      "facilityTrack": "foreign_private"
    }
  }
}
```

## Limitations

- **Geographic scope**: Covers 112 verified hospitals across 13 Mainland Chinese cities only; hospitals outside these 13 cities are not included in v2026.12.0.
- **No clinical advice**: Institutional directory and logistics data only; does not diagnose conditions, evaluate physicians clinically, or recommend medical treatments.
- **No binding quotes or slot guarantees**: Published municipal caps apply to public general-wing services, not international VIP wings, private hospitals, or inpatient surgeries; appointment slots, imaging turnaround times, insurance Guarantee of Payment (GOP) approvals, and consular visa outcomes cannot be guaranteed and must be confirmed directly with the hospital, insurer, or embassy.
- **Point-in-time directory**: Direct-billing insurer lists and hospital phone numbers can change; confirm critical contact and coverage details before travel.

## Safety and side effects

- **Read-only network access**: Querying `https://chinamedvisit.com/api/mcp` or fetching `hospitals.json` sends only non-personal lookup parameters (such as city name, specialty category, or procedure slug) via HTTPS GET/POST.
- **Zero PHI / PII transmission**: Do **not** include patient names, passport numbers, dates of birth, medical records, or personal diagnoses in MCP lookup parameters.
- **No local file writes, credentials, or mutations**: The skill performs no local filesystem modifications, executes no shell scripts, requires no tokens or accounts, and incurs no API billing.

## Sources and related skills

- **Upstream Dataset Repository (Pinned Commit)**: [ChinaMedVisit/china-tier3a-imc-healthcare-dataset](https://github.com/ChinaMedVisit/china-tier3a-imc-healthcare-dataset/tree/63286fae97ac1a5bc9fac88dabf80f16e423d81c) (CC-BY-4.0 data & documentation / MIT scripts; retained upstream `LICENSE` bundled alongside this skill).
- **Zenodo Archival Release (v2026.12.0)**: [https://zenodo.org/records/25434428](https://zenodo.org/records/25434428) (DOI: `10.5281/zenodo.25434428`; Concept DOI: `10.5281/zenodo.24488827`).
- **Read-Only MCP Server & OpenAPI Spec**: [ChinaMedVisit/chinamedvisit-mcp](https://github.com/ChinaMedVisit/chinamedvisit-mcp) | `https://chinamedvisit.com/api/mcp` | `https://chinamedvisit.com/openapi.json`.
- **Related skills in this catalog**: Distinct from personal health tracking and clinical history skills (`claude-ally-health`, `family-health-analyzer`, `health-trend-analyzer`) and hospital IT administration skills (`it-manager-hospital`), which do not cover Mainland China hospital directories, municipal fee caps, or cross-border medical logistics.
