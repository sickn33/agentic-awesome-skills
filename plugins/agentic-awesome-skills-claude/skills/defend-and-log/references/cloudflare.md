# Cloudflare Defend & Log Reference

Load **only** when Cloudflare IaC (`cloudflare_*` Terraform/OpenTofu) or Workers config (`wrangler.toml`, `wrangler.json*`) is detected. Do **not** load on repos that merely mention Cloudflare in prose or app code.

## 1. WAF Rulesets & Edge Scope (`cloudflare_ruleset`)

- **Default blind spot:** Proxied DNS (`proxied = true`) provides basic DDoS mitigation, **not** WAF Managed Rules (`phase = "http_request_firewall_managed"`) or rate limiting (`phase = "http_ratelimit"`).
- **DNS-only bypass:** `proxied = false` bypasses Cloudflare WAF, rate limiting, and Logpush completely. Classify as `Needs Live Verification` if DNS-only routing may be intentional (e.g., email records, apex verification, internal origins).
- **Deprecated resources — do NOT recommend:** Never emit `cloudflare_firewall_rule` or `cloudflare_filter`. Always use `cloudflare_ruleset` (`http_request_firewall_custom`, `http_request_firewall_managed`, `http_ratelimit`).
- **Provider v4 vs. v5 syntax warning:** Terraform provider v5 changed nested blocks (`rules { }`, `output_options { }`) to attribute assignments (`rules = [...]`, `output_options = { ... }`). Always match the repo's pinned provider version before emitting diffs.

### Good — Custom Rate Limit / WAF Ruleset (Provider v5 Attribute Syntax)

```hcl
resource "cloudflare_ruleset" "edge_custom_waf" {
  zone_id     = var.zone_id
  name        = "Edge custom security rules"
  description = "Protect sensitive endpoints from abuse"
  kind        = "zone"
  phase       = "http_request_firewall_custom"

  rules = [
    {
      ref         = "challenge_auth_burst"
      description = "Challenge suspicious automated requests to login"
      expression  = "(http.request.uri.path eq \"/api/login\" and cf.threat_score gt 14)"
      action      = "managed_challenge"
      enabled     = true
    }
  ]
}
```

- Cost tier: `Low-cost high-signal` (note plan tier availability for managed/rate-limiting rules).

## 2. Logpush Cost, Filtering & PII Traps (`cloudflare_logpush_job`)

- **High-volume cost trap:** An unfiltered `dataset = "http_requests"` job with `sample_rate = 1` (or omitted `filter`) exports every static asset and `200 OK` health check, multiplying SIEM and object-storage bills (`High-volume (scope/sample carefully)`).
- **PII & credential leak trap:** Requesting raw `RequestHeaders` (which can hold `Authorization` and `Cookie`) or unsanitized query strings (`ClientRequestURI` vs. `ClientRequestPath`) in `field_names` or deprecated `logpull_options` writes secrets into S3/GCS/SIEM destinations.
- **Asymmetric signal strategy:** Keep `dataset = "firewall_events"` at 100% (`Low-cost high-signal`); filter or sample only routine `2xx` `http_requests` traffic.
- **Prefer `output_options` + JSON `filter`:** Replace deprecated `logpull_options` with `output_options` (`field_names` allowlist, `output_type = "ndjson"`, `timestamp_format = "rfc3339"`, `sample_rate`) and a `jsonencode({ where = { ... } })` filter.

### Good — Allowlisted, Filtered HTTP Requests Logpush (Provider v5 Syntax)

```hcl
resource "cloudflare_logpush_job" "http_security_sample" {
  enabled          = true
  zone_id          = var.zone_id
  name             = "prod-http-filtered"
  dataset          = "http_requests"
  destination_conf = "s3://my-cloudflare-logs?region=eu-central-1"

  filter = jsonencode({
    where = {
      and = [
        { key = "ClientRequestPath", operator = "!eq", value = "/healthz" },
        { key = "EdgeResponseStatus", operator = "gte", value = 400 }
      ]
    }
  })

  output_options = {
    field_names      = ["RayID", "ClientIP", "EdgeStartTimestamp", "ClientRequestHost", "ClientRequestMethod", "ClientRequestPath", "EdgeResponseStatus", "SecurityAction"]
    output_type      = "ndjson"
    timestamp_format = "rfc3339"
    sample_rate      = 1
  }
}
```

*(Note: verify `ownership_challenge` / destination IAM separately — never commit real challenge tokens or bucket secrets.)*

## 3. Workers Observability (`wrangler.toml` / `wrangler.jsonc`)

- **Off by default:** Workers Logs (`observability.enabled`) and Workers Traces (`observability.traces.enabled`) default to `false`.
- **100% sampling cost trap:** Once `observability.enabled = true`, **`head_sampling_rate` defaults to `1` (100% of invocations)**. On busy Workers, explicitly set `head_sampling_rate` (e.g., `0.1`–`0.2` in production) and avoid logging `request.headers`, cookies, or raw request bodies via `console.log`.

### Good — Bounded Production Workers Logging (`wrangler.toml`)

```toml
[observability]
enabled = true
head_sampling_rate = 0.1

[observability.traces]
enabled = true
head_sampling_rate = 0.05
```

## 4. Read-Only Live Verification Command Templates

Strictly read-only (`GET` / `list`) templates for a human operator to run manually (`CLOUDFLARE_API_TOKEN` kept outside repo files):

```bash
# Zone rulesets (WAF managed rules, custom rules, rate limits)
curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones/<ZONE_ID>/rulesets"

# Active Logpush jobs, filters, and output options
curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones/<ZONE_ID>/logpush/jobs"

# DNS proxy status (proxied vs DNS-only bypass)
curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/zones/<ZONE_ID>/dns_records?per_page=100"

# Recent Worker deployments (use an already-installed `wrangler`; do not auto-install it)
wrangler deployments list
```
