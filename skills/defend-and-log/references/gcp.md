# Google Cloud (GCP) Defend & Log Reference

Load when GCP resources (`google_*`), `cloudbuild.y*ml`, GKE, Cloud Run, or GCP SDKs are detected. Accounts for authoritative IAM overwrite traps, irreversible Bucket Lock hazards, double-billing, and deprecated Cloud Armor expressions.

## 1. Cloud Audit Logs Mental Model

| Log Type | Default | Cost Tier | Notes |
| --- | --- | --- | --- |
| **Admin Activity** | Always on | `Free / Included` | Cannot be disabled; routed to `_Required` (400-day immutable retention). |
| **System Event** | Always on | `Free / Included` | Routed to `_Required` (400-day retention). |
| **Policy Denied** | Always on | `Low-cost high-signal` | High signal for IAM/VPC-SC probing. |
| **Data Access: `ADMIN_READ`** | Off by default | `Low-cost high-signal` | Logs IAM/metadata reads (e.g., `getIamPolicy`) at much lower volume than `DATA_READ`. |
| **Data Access: `DATA_READ` / `DATA_WRITE`** | **Off by default** *(except **BigQuery**, which is always on!)* | `High-volume (scope/sample carefully)` | Never flag BigQuery-only repos for missing Data Access config. Scope selectively to sensitive services (GCS, Secret Manager, Vertex/AI APIs) and exempt noisy service accounts. |

### CRITICAL: Authoritative Overwrite & Org Inheritance Traps

- **`google_project_iam_audit_config` is authoritative per `service`.** Declaring it for `storage.googleapis.com` **silently overwrites** existing console- or other-TF-managed `audit_log_config` blocks (wiping `ADMIN_READ` or `exempted_members`) for that service. Always warn before adding it, and note that `allServices` configs at Org/Folder level cannot be suppressed by per-service exemptions.
- **Org/Folder inheritance:** Missing `google_project_iam_audit_config` in an app repo is typically **`Needs Live Verification`**, not `Confirmed in Repo`, because organizations often configure Data Access logs at the Organization or Folder level in a separate landing-zone repo.

```hcl
# Good: scoped per sensitive service; confirm no conflicting audit_config exists first
resource "google_project_iam_audit_config" "storage_audit" {
  project = var.project_id
  service = "storage.googleapis.com"

  audit_log_config {
    log_type = "ADMIN_READ"
  }
  audit_log_config {
    log_type = "DATA_WRITE"
  }
  audit_log_config {
    log_type         = "DATA_READ"
    exempted_members = ["serviceAccount:cdn-reader@${var.project_id}.iam.gserviceaccount.com"]
  }
}
```

## 2. Cloud Logging Buckets, Bucket Lock & Double-Billing Trap

- **`_Required`**: 400 days, free, immutable by default.
- **`_Default` and custom buckets default to 30 days:** Both `_Default` and custom `google_logging_project_bucket_config` buckets default to 30 days retention when `retention_days` is omitted, billable past free allotment, mutable. Flag custom audit/security buckets omitting `retention_days` as a short-retention forensic gap and verify live `retentionDays` and `locked` state before modifying.
- **Storage billing accuracy:** First **30 days** of storage are included with ingestion. **Any `retention_days > 30` (e.g., `365`) incurs billable storage (~$0.01/GiB/month)** — do **NOT** tag extending retention past 30 days as `Free / Included`.
- **CRITICAL Bucket Lock hazard:** `locked = true` is **irreversible** — it blocks unlocking, **blocks shortening `retention_days`** (only lengthening is allowed), and blocks deleting the bucket until logs expire. **NEVER recommend `locked = true` on `_Default` or noisy app log buckets.** Locking `_Default` at 365 days means a runaway logging bug locks you into paying storage for a full year. Use Bucket Lock strictly on dedicated, tightly filtered forensic/audit buckets.
- **Double-billing trap:** Routing Data Access or `severity>=WARNING` logs into a custom `security-audit` bucket via a sink **without excluding them from `_Default`** ingests and **bills them twice** (or add `google_logging_project_exclusion` on `_Default`). Also note sink writer IAM rules: `unique_writer_identity = true` plus a destination IAM grant is required for cross-project log buckets, Cloud Storage, BigQuery, or Pub/Sub destinations, whereas **same-project log-bucket sinks** do not need `unique_writer_identity` or `roles/logging.bucketWriter`.
- **Log View filter-grammar trap:** `google_logging_log_view.filter` accepts only a restricted subset of Cloud Logging filter syntax (`LOG_ID()`, `SOURCE()`, `resource.type`, `operation.id` — **not** `jsonPayload.*` or `textPayload` predicates). To expose a narrow subset of structured JSON application events to a least-privilege reader without granting access to general app stdout, route those events via a log sink to a dedicated log bucket and grant `roles/logging.viewAccessor` on that bucket instead.

```hcl
# Good: dedicated, filtered forensic bucket with explicit retention & lock (confirm days first!)
resource "google_logging_project_bucket_config" "security_audit" {
  project        = var.project_id
  location       = "global"
  bucket_id      = "security-audit"
  retention_days = 365
  locked         = false # set to true only after confirming the retention days; the lock cannot be shortened or removed
}

resource "google_logging_project_sink" "security_archive" {
  name                   = "security-archive"
  destination            = "logging.googleapis.com/projects/${var.project_id}/locations/global/buckets/${google_logging_project_bucket_config.security_audit.bucket_id}"
  filter                 = "logName:\"cloudaudit.googleapis.com\" OR severity>=WARNING"
  # unique_writer_identity not required for same-project log-bucket sinks
}

# Drop routine 200 OK health checks from _Default to cut billable ingest (Free / Included)
resource "google_logging_project_exclusion" "drop_healthchecks" {
  name        = "drop-healthcheck-200"
  description = "Exclude routine 200 OK load balancer health checks from _Default"
  filter      = "httpRequest.requestUrl:\"/healthz\" AND httpRequest.status=200"
}
```

## 3. Cloud Armor, Load Balancer Logging & External Scope

- **Scope check:** Standard Cloud Armor WAF policies apply to **external** backend services (`EXTERNAL`, `EXTERNAL_MANAGED`) on **both** `google_compute_backend_service` and `google_compute_region_backend_service`. **`load_balancing_scheme` defaults to `"EXTERNAL"` when omitted** on `google_compute_backend_service`. **Do NOT flag** `INTERNAL`, `INTERNAL_MANAGED`, or `INTERNAL_SELF_MANAGED` backend services.
- **Use `evaluatePreconfiguredWaf()`**, **NOT** deprecated `evaluatePreconfiguredExpr()`.
- **Silent LB logging blind spot:** HTTP(S) Load Balancer logging (`log_config { enable = true }`) is **OFF (disabled) by default**. Explicitly state both the default `"EXTERNAL"` scheme (when omitted) and that request logging defaults to disabled when flagging an external backend service. Attaching Cloud Armor without enabling LB logging leaves you blind to WAF blocks and rate-limit actions (`sample_rate = 0.1–0.5` balances cost vs. signal on busy LBs).

```hcl
resource "google_compute_backend_service" "api" {
  name                  = "api-backend"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  security_policy       = google_compute_security_policy.edge_waf.id

  log_config {
    enable      = true
    sample_rate = 0.5
  }
}
```

## 4. VPC Flow Logs & Other Silent GCP Defaults

- **VPC Flow Logs (`google_compute_subnetwork`):** When `log_config` is enabled, `aggregation_interval` **defaults to `"INTERVAL_5_SEC"`** if omitted, and `flow_sampling` defaults to `0.5`. Flag `flow_sampling = 1.0` with either explicit `INTERVAL_5_SEC` OR omitted `aggregation_interval` (`High-volume (scope/sample carefully)`). Balanced baseline: `INTERVAL_5_MIN` + `flow_sampling = 0.1–0.2`.
- **Other off-by-default GCP logs:**
  - VPC Firewall Rule logging (`log_config` on `google_compute_firewall`)
  - Cloud NAT logging (`log_config` on `google_compute_router_nat`)
  - Cloud DNS query logging (`enable_logging = true` on `google_dns_policy`)
  - GKE `logging_config` / `security_posture_config`
- **Cloud Run / GKE structured JSON gotcha:** Cloud Logging ignores generic `"level": "error"`. Emit `"severity"` (`DEBUG`/`INFO`/`WARNING`/`ERROR`/`CRITICAL`), `"message"`, and `"logging.googleapis.com/trace"` (`projects/<PROJECT_ID>/traces/<TRACE_ID>`). Go's `slog.NewJSONHandler` emits `"level"` (`"WARN"`) instead of Cloud Logging's `"severity"` (`"WARNING"`) unless a `ReplaceAttr` remaps it — **only flag this when Cloud Run or GKE deployment of that service is confirmed in the repo** (do not speculatively flag standalone `slog` files).
- **Default Compute SA implicit consumers & rollout hazard:** Before revoking roles from `<project-number>-compute@developer.gserviceaccount.com`, audit all implicit consumers — specifically `google_cloudfunctions2_function` builds (which default to the Compute SA unless `build_config.service_account` is explicitly set) and Cloud Run services/jobs with `lifecycle { ignore_changes = [template] }` (where Terraform/OpenTofu will not switch existing revisions; CI `--service-account` and any manually deployed services must redeploy before revoking default SA bindings).
- **Alerting on defensive Cloud Functions:** For budget circuit breakers or automated triage functions, alert on `severity>=ERROR` (or structured failure verdicts) via an out-of-band channel (e.g., email/PagerDuty) — never route a triage function's own failure alerts back to its triggering Pub/Sub topic. Account for dual-emit logging (e.g., `print()` + `logger.info()`) and intentional dry-run `CRITICAL` lines when choosing thresholds.

## 5. Read-Only Live Verification Command Templates

Present these for the human operator to run manually on `Needs Live Verification` items:

```bash
# Project-level Data Access audit configs and org ancestry (check org/folder policies separately)
gcloud projects get-ancestors <PROJECT_ID>
gcloud projects get-iam-policy <PROJECT_ID> --format="json(auditConfigs)"
gcloud organizations get-iam-policy <ORG_ID> --format="json(auditConfigs)"

# Sinks (project & org, including inline exclusions on _Default), log buckets (retention + lock state), and log-based metrics
gcloud logging sinks list --project=<PROJECT_ID>
gcloud logging sinks list --organization=<ORG_ID>
gcloud logging sinks describe _Default --project=<PROJECT_ID> --format="yaml(name,destination,filter,exclusions)"
gcloud logging buckets list --project=<PROJECT_ID>
gcloud logging buckets describe <BUCKET_ID> --project=<PROJECT_ID> --location=global --format="yaml(name,retentionDays,locked,lifecycleState)"
gcloud logging metrics list --project=<PROJECT_ID>

# External backend services, Cloud Armor attachment, and LB logging
gcloud compute security-policies list --project=<PROJECT_ID>
gcloud compute backend-services list --project=<PROJECT_ID> --format="table(name,loadBalancingScheme,securityPolicy,logConfig.enable,logConfig.sampleRate)"

# Subnetwork VPC Flow Logs settings (use logConfig.*, NOT deprecated enableFlowLogs)
gcloud compute networks subnets list --project=<PROJECT_ID> --format="table(name,region,logConfig.enable,logConfig.flowSampling,logConfig.aggregationInterval)"
```
