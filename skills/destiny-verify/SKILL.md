---
name: destiny-verify
description: "96-tool zero-dependency local verifier and stdio MCP suite for offline MCP security, GitHub Actions pinning, CycloneDX SBOMs, and supply-chain audits."
category: security
risk: safe
source: "https://github.com/karany97/destiny"
source_repo: "karany97/destiny"
source_type: community
date_added: "2026-11-30"
author: "karany97"
tags: [security, verification, mcp, audit, offline, compliance, sbom, github-actions, unicode, static-analysis]
tools: [claude, cursor, codex, gemini]
license: "MIT"
---

# Destiny Verify — 96-Tool Zero-Upload Verification Skill

## When to Use

Use this skill whenever auditing local software supply chains, CI workflows, AI agent MCP configs, cryptographic provenance, scholarly citations, or Apple Silicon GGUF memory budgets without uploading sensitive artifacts or credentials to external servers:

- **Audit local MCP configurations:** Verify `.well-known/mcp.json` against schema, unpinned binaries, and insecure flags.
- **Pin CI workflows:** Check GitHub Actions YAML for immutable SHA pinning and least-privilege permissions.
- **Compliance & SBOM:** Validate CycloneDX 1.6, OpenVEX, and OSCAL manifests for EU CRA readiness.
- **Code safety:** Detect Trojan Source, Bidi overrides, and hidden zero-width Unicode injection.
- **Local execution:** 100% offline via `Python >=3.10` standard library with zero third-party dependencies.

Use this Open Agent Skill whenever verifying local software supply chains, CI workflows, AI agent MCP configs, cryptographic provenance, scholarly citations, SEO/AEO metadata, or Apple Silicon (`M1`–`M4 Ultra`) GGUF memory budgets without uploading sensitive artifacts to external servers.

## 1. Quick Invocation (Cross-Platform CLI, `0` Dependencies)

- **macOS / Linux (`Bash` or `brew install karany97/destiny/destiny-verify`):**
  ```bash
  ./cli/destiny-verify.sh self-test
  ./cli/destiny-verify.sh mcp-audit .well-known/mcp.json --json --strict
  ./cli/destiny-verify.sh gha-audit .github/workflows/ci.yml --json --strict
  ./cli/destiny-verify.sh appcast release/appcast.xml --json --strict
  ./cli/destiny-verify.sh sbom release/destiny-2.0.0.cdx.json --json
  ./cli/destiny-verify.sh unicode src/ --json --strict
  ./cli/destiny-verify.sh cite CITATION.cff --json --strict
  ./cli/destiny-verify.sh c2pa image.png --json --strict
  ./cli/destiny-verify.sh headers response_headers.txt --json --strict
  ./cli/destiny-verify.sh llms-txt llms.txt --json --strict
  ./cli/destiny-verify.sh jsonld page.html --json --strict
  ./cli/destiny-verify.sh quant "[-0.025, 0.018, 0.012, -0.009, 0.031]" --json
  ./cli/destiny-verify.sh cad model.step --json --strict
  ./cli/destiny-verify.sh pdf document.pdf --json --strict
  ./cli/destiny-verify.sh secrets .env.example --json --strict
  ./cli/destiny-verify.sh entitlements Destiny.entitlements --json --strict
  ./cli/destiny-verify.sh sri index.html --json --strict
  ./cli/destiny-verify.sh launchd com.destiny.sovereign.plist --json --strict
  ./cli/destiny-verify.sh slsa slsa-provenance.json --json --strict
  ./cli/destiny-verify.sh openapi-mcp openapi.json --mcp server.json --json --strict
  ./cli/destiny-verify.sh governance CITATION.cff --json --strict
  ./cli/destiny-verify.sh oscal oscal-component.json --json --strict
  ./cli/destiny-verify.sh vex vex.cdx.json --json --strict
  ./cli/destiny-verify.sh sizing --seats 100 --ram-gb 24 --mode enterprise_mdm --json
  ./cli/destiny-verify.sh gatekeeper /Applications/Destiny.app --json --strict
  ./cli/destiny-verify.sh gguf model.gguf --ram-gb 24 --context 131072 --json --strict
  ./cli/destiny-verify.sh mdm destiny-sparkle-mdm.mobileconfig --fleet-pinned --json --strict
  ./cli/destiny-verify.sh brewfile Brewfile --mcp .vscode/mcp.json --require-sha256 --json --strict
  ./cli/destiny-verify.sh egress airgap.lsrules --airgap --json --strict
  ./cli/destiny-verify.sh tco --profile solo_founder --tier pro_annual --json
  ./cli/destiny-verify.sh offline ./offline-workspace-bundle --json --strict
  ./cli/destiny-verify.sh rfp sig-lite-response.json --framework sig_lite --json --strict
  ./cli/destiny-verify.sh lab --chip "M4 Pro" --ram-gb 24 --context 131072 --json --strict
  ./cli/destiny-verify.sh proofs proof-receipt.json --json --strict
  ./cli/destiny-verify.sh exports export-bundle.json --target-lufs -14.0 --json --strict
  ./cli/destiny-verify.sh chips --chip "M4 Pro" --ram-gb 24 --json --strict
  ./cli/destiny-verify.sh diagnostics studio-health.json --json --strict
  ./cli/destiny-verify.sh methodology bench-manifest.json --json --strict
  ./cli/destiny-verify.sh policies ai-policy.json --json --strict
  ./cli/destiny-verify.sh workshops syllabus.json --json --strict
  ./cli/destiny-verify.sh matrices matrix.json --json --strict
  ./cli/destiny-verify.sh adr adr-01.md --json --strict
  ./cli/destiny-verify.sh buyers buyer-dossier.json --json --strict
  ./cli/destiny-verify.sh questions faq-jsonld.json --json --strict
  ./cli/destiny-verify.sh standards standards-manifest.json --json --strict
  ./cli/destiny-verify.sh audits audit-bundle.json --json --strict
  ./cli/destiny-verify.sh scenarios --scenario ma_due_diligence --chip "M4 Pro" --ram-gb 24 --json --strict
  ./cli/destiny-verify.sh quickstart --track homebrew_cli --json --strict
  ./cli/destiny-verify.sh patterns pattern.json --json --strict
  ./cli/destiny-verify.sh handbook --chapter ch1_uma_sympathy --json --strict
  ./cli/destiny-verify.sh teams --team-type startup_3_10 --seats 8 --ram-gb 24 --json --strict
  ./cli/destiny-verify.sh playbooks --playbook day1_15min_onboarding --json --strict
  ./cli/destiny-verify.sh workstations --build founder_ceo_m4_pro --ram-gb 24 --json --strict
  ./cli/destiny-verify.sh stacks --stack solo_founder_stack --ram-gb 24 --json --strict
  ./cli/destiny-verify.sh solutions --solution airgapped_offline_ai --json --strict
  ./cli/destiny-verify.sh workflows --workflow llm_citations_minisite --json --strict
  ./cli/destiny-verify.sh blueprints --blueprint quant_macro_portal --json --strict
  ./cli/destiny-verify.sh guides --guide uma_kv_cache_math --json --strict
  ./cli/destiny-verify.sh checklists --checklist local_llm_deployment --json --strict
  ./cli/destiny-verify.sh specs --spec cinema_acescc_48khz --json --strict
  ./cli/destiny-verify.sh commands --command-sheet codesign_spctl_stapler --json --strict
  ./cli/destiny-verify.sh troubleshooting --runbook gguf_oom_kv_cache --json --strict
  ./cli/destiny-verify.sh setup --track homebrew_cask_sequoia --json --strict
  ./cli/destiny-verify.sh integrations --integration model_context_protocol_mcp --json --strict
  ./cli/destiny-verify.sh migrate --playbook cloud_chatbots_to_local_mac_ai --json --strict
  ./cli/destiny-verify.sh academy --course local_apple_silicon_llm --json --strict
  ./cli/destiny-verify.sh trust --charter zero_escrow_data_residency --json --strict
  ./cli/destiny-verify.sh datasets --dataset m4_pro_hardware_benchmarks --json --strict
  ./cli/destiny-verify.sh formats --format step_ap242_stl_glb_cad --json --strict
  ./cli/destiny-verify.sh research --study m4_pro_uma_throughput_study --json --strict
  ./cli/destiny-verify.sh use-cases --use-case run_local_llms_mac --json --strict
  ./cli/destiny-verify.sh alternatives --category private_local_ai_desktop --json --strict
  ./cli/destiny-verify.sh industries --vertical boutique_software_cyber --json --strict
  ./cli/destiny-verify.sh personas --persona developers --json --strict
  ./cli/destiny-verify.sh jurisdictions --jurisdiction ca --json --strict
  ./cli/destiny-verify.sh ai-governance --mapping eu_ai_act_art50 --json --strict
  ./cli/destiny-verify.sh automation --recipe sbom_trojan_pipeline --json --strict
  ./cli/destiny-verify.sh prompts --pack academic_research_citations --json --strict
  ./cli/destiny-verify.sh matrices --matrix ram_to_gguf_uma --json --strict
  ./cli/destiny-verify.sh workshops --runbook eng_team_gguf --json --strict
  ./cli/destiny-verify.sh starters --starter b2b_devtool_saas --json --strict
  ./cli/destiny-verify.sh shortcuts --sheet ai_chat_command_palette --json --strict
  ./cli/destiny-verify.sh glossary --domain apple_silicon_uma_metal --json --strict
  ./cli/destiny-verify.sh model-vault --model destiny_swift_lfm2_8b_a1b --ram-gb 24 --json --strict
  ./cli/destiny-verify.sh tutorials --tutorial ai_chat_section_control --json --strict
  ./cli/destiny-verify.sh security-posture --profile pqc_xwing_openmls --json --strict
  ./cli/destiny-verify.sh privacy-contract --scope gpc_and_non_sale --json --strict
  ./cli/destiny-verify.sh architecture --profile swift6_concurrency_zero_mainactor_io --json --strict
  ./cli/destiny-verify.sh compare --scope everyday_7tool_baseline --json --strict
  ./cli/destiny-verify.sh matrix --params-b 8.3 --context 8192 --concurrency 8 --json
  ```
- **Windows (`PowerShell` or `scoop bucket add destiny https://github.com/karany97/destiny && scoop install destiny-verify`):**
  ```powershell
  .\cli\destiny-verify.ps1 self-test
  .\cli\destiny-verify.ps1 mcp-audit .vscode\mcp.json --json --strict
  .\cli\destiny-verify.ps1 gha-audit .github\workflows\ci.yml --json --strict
  ```
- **Stdio MCP Server (`io.github.karany97/destiny@2.0.0`):**
  ```bash
  python3 -u mcp/destiny_mcp_server.py
  ```

## 2. All `96` Zero-Upload Tools

| Tool Name | CLI Subcommand | Purpose (`0 B` Uploaded for Local Inputs) |
|---|---|---|
| `apple_silicon_vram_calc` | `uma --offline` | Apple Silicon `M1`–`M4 Ultra` Unified Memory + KV-cache calculator |
| `estimate_apple_silicon_tok_per_sec` | `uma` | Manufacturer bandwidth roofline & realistic Metal decode `tok/s` |
| `recommend_apple_silicon_tier_matrix` | `matrix` | `8 GB`–`192 GB` chassis sizing matrix (`Q4_K_M`, `Q6_K`, `Q8_0`, `BF16`) |
| `list_destiny_models` | MCP | Ed25519-verified R2 / Hugging Face GGUF manifest lookup |
| `verify_destiny_release` | `--manifest-check` | Apple Notary (`J5BH67967P`), DMG SHA-256 & `appcast.json` cross-check |
| `query_apple_silicon_benchmarks` | MCP | M4 Pro `24 GB` telemetry + `entity-graph.json` lookup |
| `search_destiny_docs` | MCP | Keyword search across `nandai.org/llms-full.txt` |
| `inspect_c2pa_or_sha256` | MCP | SHA-256 + PNG/JPEG/WebP/MP4 C2PA header detection |
| `inspect_c2pa_provenance_boxes` | `c2pa` | Deep box offsets for JPEG `APP11`, PNG `caBX`, MP4 `uuid`, WebP & PDF |
| `audit_local_cyclonedx_sbom` | `sbom` | Regulation (EU) 2024/2847 (Cyber Resilience Act Annex I) CycloneDX/SPDX audit |
| `verify_citation_identifiers` | `cite` | Offline ISO 2108 ISBN-10/13, ISO 3297 ISSN, DOI, arXiv & BibTeX verification |
| `scan_unicode_trojan_and_redos` | `unicode` | CVE-2021-42574 bidi overrides, Plane-14 prompt tags, homoglyphs & ReDoS AST scan |
| `audit_mcp_config_security` | `mcp-audit` | Shell wrappers, unpinned `npx -y`/`@latest`, hardcoded secrets & broad mounts |
| `audit_http_security_headers` | `headers` | CSP, HSTS, XCTO, Permissions-Policy, COOP & CORS/cookie grading (`0–100`, `A+`–`F`) |
| `audit_llms_txt_readiness` | `llms-txt` | `# Title`, `> Summary`, `<= 8,192 B` fast-prefill budget & `https://` links audit |
| `audit_jsonld_schema_graph` | `jsonld` | Schema.org `@context`, duplicate `@id`, dangling `@id` refs & required fields |
| `audit_github_actions_security` | `gha-audit` | 40-hex SHA pinning, `pull_request_target` pwn-requests, `${{ github.event.* }}` injection |
| `audit_sparkle_appcast_provenance` | `appcast` | XXE-safe XML parsing, 64-byte Ed25519 `sparkle:edSignature`, HTTPS enclosures & versions |
| `compute_portfolio_tail_risk` | `quant` | Historical & Parametric VaR (`95%`/`99%`), CVaR, Sharpe, Sortino, Drawdown & Half-Kelly *(CFTC Rule 4.41; not investment advice)* |
| `inspect_cad_step_stl_glb` | `cad` | ISO `10303-21` STEP (`AP203`/`AP214`/`AP242`), Binary/ASCII STL (`84+50*N`), and glTF 2.0 `.glb` integrity |
| `audit_pdf_forensic_hygiene` | `pdf` | ISO `32000-2` PDF incremental `%%EOF`/`/Prev` redaction leaks, `/JavaScript`/`/OpenAction`/`/AA`/`/Launch`/`/EmbeddedFiles`/`/XFA` & metadata leaks |
| `scan_secrets_and_dotenv_hygiene` | `secrets` | Offline PEM key, API/git/payment/HF token, DB URI & `.env` Shannon-entropy scanner with redaction (`destiny-secret-scan`) |
| `audit_macos_entitlements_plist` | `entitlements` | macOS `.entitlements` / `codesign -d` Hardened Runtime weakens, release `get-task-allow` notarization blockers & temporary exceptions (`0–100`, `A+`–`F`) |
| `verify_w3c_sri_and_hashes` | `sri` | Offline W3C Subresource Integrity `sha256-`/`sha384-`/`sha512-` digest generation & HTML `<script>`/`<link>` CDN pin audit |
| `audit_macos_launchd_plist` | `launchd` | macOS `LaunchAgents`/`LaunchDaemons` `.plist` & MDM `.mobileconfig` auditor (`RunAtLoad` writable paths, `KeepAlive` root daemons, `DYLD_*` env injection, writable stdout/err leaks, `0–100` / `A+`–`F`) |
| `verify_slsa_intoto_provenance` | `slsa` | Offline **SLSA `v1.0`** & **in-toto `Statement v1`** / DSSE bundle verifier (`_type`, `subject[]` SHA-256 `64`-hex, `buildType`, `builder.id`, DSSE base64 + `64`-byte Ed25519 signature integrity) |
| `audit_openapi_mcp_parity` | `openapi-mcp` | OpenAPI `3.0`/`3.1` & MCP (`mcp.json`/`server.json`) auditor (unauthenticated mutating verbs, `$ref` cycles, tool-description prompt injection, rate-limit headers & origin parity) |
| `verify_oss_governance_manifests` | `governance` | Zero-dependency validator for `CITATION.cff` (`1.2.0`), `CodeMeta 3.0`, W3C `DCAT-3` (`dcat.json`), and FLOSS/Fund `funding.json` (`v1.0.0`/`v1.1.0`) |
| `audit_nist_oscal_component` | `oscal` | Offline **NIST OSCAL `1.1.2` `component-definition`** validator (`uuid`, `metadata`, HTTPS catalog URIs, NIST SP 800-53 Rev 5 `SC-8`, `SC-28`, `SI-7`, `SR-3`, `SR-4`, `AU-2`) |
| `verify_cyclonedx_vex_attestation` | `vex` | Pure-stdlib **CycloneDX `1.6` VEX** (`vex.cdx.json`) & **OpenVEX** verifier (`bomFormat`, `specVersion`, `analysis.{state,justification}`, `affects[].ref`, `0` exploitable criticals) |
| `calculate_apple_silicon_fleet_sizing` | `sizing` | Deterministic Apple Silicon (`8 GB`–`192 GB`) workstation & `3–500` seat MDM fleet + `APFS (Encrypted)` Thunderbolt NVMe cache planner |
| `audit_macos_bundle_and_gatekeeper` | `gatekeeper` | Offline macOS `.app`/`.dmg` `Info.plist`, `CodeResources` SHA-256 seals, Sparkle `SUPublicEDKey` Ed25519 + `https://` `SUFeedURL`, `LSMinimumSystemVersion` & ATS auditor |
| `inspect_gguf_header_and_quantization` | `gguf` | Offline GGUF `v2`/`v3` binary header (`0x46554747`) & JSON model manifest inspector validating SHA-256 integrity and `128K–1M` Apple Silicon UMA KV-cache budgets |
| `audit_mdm_mobileconfig_profile` | `mdm` | Offline Jamf Pro / Kandji / Mosyle `.mobileconfig` Configuration Profile auditor flagging unsigned profiles, `SystemPolicyAllFiles` PPPC grants, `http://` payloads & Sparkle pins |
| `audit_brewfile_and_mcp_lock` | `brewfile` | Offline supply-chain auditor for `Brewfile`, `Brewfile.lock.json`, Cask SHA-256 checksums, `curl\|bash` hooks & MCP JSON configs |
| `audit_macos_egress_lsrules` | `egress` | Offline Little Snitch `.lsrules` & macOS `pf.conf` firewall auditor flagging `*` port `80/443` AI egress, DNS `53` leaks & verifying zero-telemetry airgap isolation |
| `calculate_saas_consolidation_tco` | `tco` | Deterministic 3-year SaaS consolidation & Apple Silicon workstation ROI/TCO calculator comparing cloud SaaS + token markups vs Destiny `2.0` (`nandai.org/roi`) |
| `audit_offline_airgap_bundle` | `offline` | Offline verifier for 100% airplane-mode AI workspace bundles (local GGUF SHA-256 manifest, zero CDN HTML deps, self-contained fonts & loopback endpoints; `nandai.org/offline`) |
| `audit_enterprise_rfp_questionnaire` | `rfp` | Offline CISO SIG-Lite, University IRB, Law-Firm OCG, EU AI Act/CRA/GDPR & PIPEDA/Law 25 vendor-security scorer (encryption, zero prompt escrow, HTTPS attestation links; `nandai.org/rfp`) |
| `run_unified_five_phase_lab` | `lab` | `1`-click unified `5`-phase sovereign verification lab (SHA-256/Ed25519 + SBOM/VEX + SLSA/OSCAL + UMA/GGUF + Zero-Egress/C2PA; `nandai.org/labs`) |
| `verify_buyer_proof_receipt` | `proofs` | Buyer-verifiable cryptographic & zero-egress proof receipt verifier (`arm64` Mach-O `0xfeedfacf`, notarization staple, `0`-byte DevTools/packet egress, DOI `10.5281/zenodo.24642737`, AEO, analytical STEP/Euler `V-E+F=2`; `nandai.org/proofs`) |
| `validate_zero_lockin_export` | `exports` | Zero-lock-in downstream export validator certifying HTML5 (`0` CDN), STEP/STL/GLB CAD, `-14 LUFS` `48 kHz` WAV stems, BibTeX, CycloneDX `1.6` & RFC `4180` CSV (`nandai.org/exports`) |
| `profile_apple_silicon_soc_roofline` | `chips` | M1–M4 Ultra SoC bandwidth, theoretical vs sustained decode `tok/s`, prefill crossover & thermal envelope profiler (`nandai.org/chips`) |
| `audit_macos_studio_diagnostics` | `diagnostics` | 60s macOS workstation diagnostics (`iogpu.wired_limit_mb`, swap pressure, APFS `mmap` headroom, `48 kHz` CoreAudio & loopback; `nandai.org/diagnostics`) |
| `verify_benchmark_methodology` | `methodology` | Hardware & LLM benchmark methodology validator (cold/warm disclosure, `N>=10`, `p50/p95/p99`, OS/SoC pinning, quant SHA-256 & Zenodo DOI; `nandai.org/methodology`) |
| `audit_ai_governance_policy` | `policies` | Corporate AI AUP, Law-Firm OCG, University Syllabus & EU CRA release-gate compliance scorer (zero-prompt-escrow, PII/NDA airgap, citations, SBOM/VEX/BiDi; `nandai.org/policies`) |
| `audit_workshop_curriculum_lab` | `workshops` | Hands-on 45–60 min team, university, legal, SEO/AEO, quant, AppSec & CAD workshop syllabus validator (`$0` zero-login/zero-upload exercises; `nandai.org/workshops`) |
| `evaluate_capability_matrix` | `matrices` | Capability & conformance crosswalk evaluator across plans, airgap boundaries, `8–192 GB` UMA, open formats, sovereign market feeds & `/.well-known/` endpoints (`nandai.org/matrices`) |
| `verify_architecture_decision_record` | `adr` | MADR / Architecture Decision Record (`ADR-01..ADR-07`) validator verifying status, context, chosen native/open design, rejected alternatives & metrics (`nandai.org/decisions`) |
| `audit_executive_buyer_readiness` | `buyers` | **Historic 50th MIT tool:** 10-min CTO, CISO, CFO, GC, Dean, Quant COO & Agency procurement readiness & 60s–5m quickstart scorer (`nandai.org/buyers` & `nandai.org/quickstart`) |
| `verify_faq_qna_jsonld` | `questions` | `FAQPage` / `QAPage` JSON-LD validator checking `40–120` word self-contained AEO answer budgets, HTTPS citations & injection hygiene (`nandai.org/questions`) |
| `audit_open_standards_conformance` | `standards` | Cross-standard auditor for RFC 9116 (`security.txt`), RFC 8615 (`.well-known`), ECMA-424 (`CycloneDX 1.6`), SLSA `v1.0`, NIST OSCAL `1.1.2`, W3C `DCAT-3`, ISO 10303-242 (`STEP AP242`) & ITU-R BS.1770-4 (`-14 LUFS`, `nandai.org/standards`) |
| `run_pre_release_audit_bundle` | `audits` | Deterministic 4-phase pre-release engineering audit gate validator covering all `6` checklists (`academic_doi_isbn`, `c2pa_loudness`, `seo_aeo_llms_txt`, `eu_cra_sbom_bidi`, `nda_pdf_revision`, `step_ap242_stl`; `nandai.org/audits`) |
| `simulate_end_to_end_scenario` | `scenarios` | Deterministic Apple Silicon UMA RAM/latency/egress workflow planner across all `9` end-to-end production scenarios (`nandai.org/scenarios`) |
| `verify_quickstart_readiness` | `quickstart` | Day-1 60s–5m onboarding readiness validator covering all `6` quickstart tracks (`browser_zero_install`, `dmg_swift`, `homebrew_cli`, `trader_120hz`, `minisite_aeo`, `step_ap242_cad`; `nandai.org/quickstart`) |
| `audit_architecture_pattern_conformance` | `patterns` | Local-first systems architecture invariant verifier covering all `7` design pattern blueprints (`uma_mmap_metal`, `keychain_zero_escrow`, `single_graph_jsonld`, `dual_tier_llms_txt`, `pit_utc_vdsp`, `esl_fair_winnowing`, `single_eof_pdf`; `nandai.org/patterns`) |
| `verify_handbook_chapter_invariants` | `handbook` | 6-chapter Sovereign Apple Silicon Engineering Handbook invariant validator (`ch1_uma_sympathy`..`ch6_cinema_step_cad`; `nandai.org/handbook`) |
| `plan_team_rollout_topology` | `teams` | Multi-seat Apple Silicon deployment/MDM/governance topology planner across all `6` team playbooks (`startup_3_10`, `enterprise_50_500`, `boutique_law_firm`, `quant_family_office`, `seo_aeo_agency`, `university_doctoral_lab`; `nandai.org/teams`) |
| `verify_rollout_playbook_gates` | `playbooks` | Day-1 to MDM & air-gapped NVMe onboarding playbook readiness gate validator (`day1_15min_onboarding`..`quant_macro_desk_day1`; `nandai.org/playbooks`) |
| `profile_workstation_reference_build` | `workstations` | Apple Silicon UMA/hardware/studio reference workstation profiler across all `9` builds (`founder_ceo_m4_pro`..`enterprise_ciso_mdm_fleet`; `nandai.org/workstations`) |
| `audit_sovereign_stack_composition` | `stacks` | Vertical stack composition & zero-SaaS-bloat auditor across all `8` blueprints (`solo_founder_stack`..`university_thesis_stack`; `nandai.org/stacks`) |
| `verify_solution_architecture_sla` | `solutions` | End-to-end solution SLA & cryptographic isolation verifier across all `6` architectures (`airgapped_offline_ai`..`sovereign_macro_onchain`; `nandai.org/solutions`) |
| `verify_chained_workflow_handoffs` | `workflows` | Stage-to-stage artifact integrity & zero-egress handoff validator across all `6` chained pipelines (`llm_citations_minisite`..`seo_crawl_schema_edge`; `nandai.org/workflows`) |
| `audit_domain_architecture_blueprint` | `blueprints` | Domain blueprint schema, performance & compliance auditor across all `6` portals (`quant_macro_portal`..`local_business_minisite`; `nandai.org/blueprints`) |
| `verify_engineering_guide_math` | `guides` | Mathematical & cryptographic invariant verifier across all `10` technical monographs (`uma_kv_cache_math`..`zerocopy_metal_microvm`; `nandai.org/guides`) |
| `run_operational_launch_checklist` | `checklists` | 8-gate operational readiness checklist runner across all `6` runbooks (`local_llm_deployment`..`seo_aeo_llms_txt_launch`; `nandai.org/checklists`) |
| `verify_subsystem_spec_bounds` | `specs` | Subsystem engineering specification bounds verifier across all `7` sheets (`cinema_acescc_48khz`..`seo_aeo_graph_llms_txt`; `nandai.org/specs`) |
| `audit_cli_command_runbook` | `commands` | Deterministic CLI command-flag & shell-safety runbook auditor across all `7` sheets (`cmd_k_studio_palette`..`seo_jsonld_indexnow_websub`; `nandai.org/commands`) |
| `diagnose_troubleshooting_runbook` | `troubleshooting` | Root-cause diagnostic & remediation verifier across all `6` runbooks (`gguf_oom_kv_cache`..`backtest_lookahead_byok_tls`; `nandai.org/troubleshooting`) |
| `verify_first_run_setup_profile` | `setup` | Apple Silicon hardware & first-run workstation setup validator across all `7` tracks (`homebrew_cask_sequoia`..`static_nginx_cf_ghpages`; `nandai.org/setup`) |
| `verify_ecosystem_integration_contract` | `integrations` | Integration security, PKCE & protocol contract validator across all `6` connectors (`model_context_protocol_mcp`..`static_edge_publishing`; `nandai.org/integrations`) |
| `audit_zero_lockin_migration_plan` | `migrate` | SaaS/cloud-to-local migration parity & data-portability auditor across all `6` playbooks (`cloud_chatbots_to_local_mac_ai`..`cloud_charts_to_destiny_trader`; `nandai.org/migrate`) |
| `verify_academy_curriculum_lab` | `academy` | Technical engineering course lab & invariant verifier across all `6` courses (`local_apple_silicon_llm`..`step_cad_acescc_cinema`; `nandai.org/academy`) |
| `audit_trust_assurance_charter` | `trust` | Security, notarization, EU AI Act Art. 50/CRA, PIPEDA/GDPR & CFTC 4.41 charter auditor across all `6` packs (`zero_escrow_data_residency`..`academic_esl_fairness`; `nandai.org/trust`) |
| `verify_open_dataset_provenance` | `datasets` | CC-BY-4.0 dataset schema, Zenodo DOI & SHA-256 verifier across all `6` collections (`m4_pro_hardware_benchmarks`..`schema_entity_knowledge_graph`; `nandai.org/datasets`) |
| `audit_open_format_interchange` | `formats` | Zero-lock-in binary, CAD, audio, C2PA & JSON format spec auditor across all `6` specs (`step_ap242_stl_glb_cad`..`bibtex_doi_ris_sqlite`; `nandai.org/formats`) |
| `verify_empirical_research_metrology` | `research` | Empirical benchmark methodology, sample-size & DOI reproducibility verifier across all `6` studies (`m4_pro_uma_throughput_study`..`compact_29mb_arm64_microvm`; `nandai.org/research`) |
| `audit_use_case_workflow_fit` | `use-cases` | Apple Silicon UMA, zero-upload privacy & latency fit auditor across all `8` workflows (`run_local_llms_mac`..`parametric_3d_cad_step_stl`; `nandai.org/use-cases`) |
| `evaluate_software_alternative_fit` | `alternatives` | Candid trade-off, Apple Silicon scope & statutory disclosure evaluator across all `7` categories (`private_local_ai_desktop`..`esl_fair_citation_checker`; `nandai.org/alternatives`) |
| `audit_industry_vertical_compliance` | `industries` | B2B data residency, regulatory boundaries & UMA fit auditor across all `6` verticals (`boutique_software_cyber`..`universities_academic_labs`; `nandai.org/industries`) |
| `audit_role_persona_workflow` | `personas` | Role persona workflow fit, zero-upload privacy & UMA RAM auditor across all `6` hubs (`developers`..`seo_teams`; `nandai.org/for`) |
| `verify_global_jurisdiction_residency` | `jurisdictions` | Sovereign residency, GDPR/PIPEDA/APPI/PDPA/DPDP/LGPD & central-bank feed verifier across all `14` countries (`ae`..`us`; `nandai.org/global`) |
| `audit_enterprise_ai_governance` | `ai-governance` | Shadow-AI block, C2PA/CycloneDX provenance, HITL & ESL-equity auditor across all `6` mappings (`canada_pipeda_law25`..`university_esl_equity`; `nandai.org/governance`) |
| `verify_local_automation_schedule` | `automation` | Cron/launchd bounds, atomic idempotency, UMA RAM & zero-egress verifier across all `6` workflows (`citation_pdf_hygiene`..`videotoolbox_mastering`; `nandai.org/automation`) |
| `audit_structured_prompt_safety` | `prompts` | System/user boundary isolation, zero-escrow residency & injection-surface auditor across all `6` prompt packs (`academic_research_citations`..`parametric_cad_cinema`; `nandai.org/prompts`) |
| `evaluate_capability_tradeoff_matrix` | `matrices` (`tradeoff-matrices`) | Multi-axis capability, latency, 3-year TCO, air-gap & Apple Silicon UMA trade-off evaluator across all `6` crosswalks (`plan_tier_concurrency`..`security_well_known_crosswalk`; `nandai.org/matrices`) |
| `verify_workshop_lab_runbook` | `workshops` (`workshop-runbooks`) | Hands-on lab checkpoints, air-gap prereqs, grading rubric & timing verifier across all `7` workshops (`eng_team_gguf`..`hardware_step_cad`; `nandai.org/workshops`) |
| `audit_project_starter_scaffold` | `starters` | Zero-dep starter template, checksum/lockfile pin, zero-telemetry & clean open-exit auditor across all `6` kits (`b2b_devtool_saas`..`technical_docs_aeo`; `nandai.org/starters`) |
| `verify_macos_keyboard_shortcuts` | `shortcuts` | Native NSMenu bindings, reserved chord safety, VoiceOver & palette latency verifier across all `6` studio sheets (`ai_chat_command_palette`..`writing_citation_contract`; `nandai.org/shortcuts`) |
| `audit_technical_glossary_taxonomy` | `glossary` | Schema.org `DefinedTermSet`/`DefinedTerm` JSON-LD, slug/`termCode` & cross-reference auditor across all `200` glossary entries (`DEF-01`..`DEF-200`; `nandai.org/glossary`) |
| `audit_local_model_vault_manifest` | `model-vault` | Ed25519-signed local model catalog, SHA-256 digest pin, SPDX open-weights & Apple Silicon UMA tier auditor across all `8` cards (`MDL-01`..`MDL-08`; `nandai.org/models`) |
| `verify_native_video_tutorial_provenance` | `tutorials` | Native `1080p60` `ScreenCaptureKit` capture provenance, `VideoObject` JSON-LD, WebVTT caption & HTTP `206` verifier across all `8` walkthroughs (`TUT-01`..`TUT-08`; `nandai.org/tutorials`) |
| `audit_cryptographic_security_posture` | `security-posture` | Post-quantum `X-Wing`/`OpenMLS`, macOS Keychain/Secure Enclave, `Virtualization.framework` micro-VM & TLS `1.3`/CSP auditor (`SEC-01`..`SEC-06`; `nandai.org/security`) |
| `verify_zero_telemetry_privacy_contract` | `privacy-contract` | `Sec-GPC: 1` / `gpc.json`, zero prompt/training escrow, zero ad beacons & GDPR/PIPEDA/FADP minimization verifier (`PRV-01`..`PRV-06`; `nandai.org/privacy`) |
| `verify_system_architecture_invariants` | `architecture` | Swift 6 concurrency / zero `MainActor`-blocking I/O, Metal 3 UMA, `Virtualization.framework` & local WAL crash-safety verifier (`ARC-01`..`ARC-06`; `nandai.org/architecture`) |
| `audit_vendor_comparison_fairness` | `compare` | Dated `2026-11-15` `$318.93/mo` vs `$29.99/mo` benchmark parity, FTC/EU claim substantiation & nominative trademark auditor (`CMP-01`..`CMP-06`; `nandai.org/compare`) |

## 3. References

- CLI entrypoint (Bash): [cli/destiny-verify.sh](https://github.com/karany97/destiny/blob/main/cli/destiny-verify.sh)
- CLI entrypoint (PowerShell): [cli/destiny-verify.ps1](https://github.com/karany97/destiny/blob/main/cli/destiny-verify.ps1)
- MCP server implementation: [mcp/destiny_mcp_server.py](https://github.com/karany97/destiny/blob/main/mcp/destiny_mcp_server.py)
- GitHub Actions composite action: [action.yml](https://github.com/karany97/destiny/blob/main/action.yml)
- Native macOS client setups: [integrations/zed/README.md](https://github.com/karany97/destiny/blob/main/integrations/zed/README.md) · [integrations/obsidian/README.md](https://github.com/karany97/destiny/blob/main/integrations/obsidian/README.md) · [integrations/neovim/README.md](https://github.com/karany97/destiny/blob/main/integrations/neovim/README.md) · [integrations/raycast/README.md](https://github.com/karany97/destiny/blob/main/integrations/raycast/README.md) · [integrations/alfred/README.md](https://github.com/karany97/destiny/blob/main/integrations/alfred/README.md)
- 80-tab browser mirror (`0 B` uploaded): [Destiny Apple Silicon Workspace](https://huggingface.co/spaces/nandai-org/Destiny-Apple-Silicon-Workspace)
