# Kubernetes Defend & Log Reference

Load when Kubernetes/Helm manifests (`k8s/**/*.yaml`, `helm/**/*.yaml`), `audit-policy*.yaml`, Fluent Bit / OpenTelemetry Collector configs, or EKS/GKE/AKS cluster definitions are detected.

## 1. `kube-apiserver` Audit Policy (`apiVersion: audit.k8s.io/v1`)

- **CRITICAL first-match-wins Secret-leak trap:** Kubernetes evaluates `rules:` **top-down and stops at the first matching rule**. Never set `level: RequestResponse` or `level: Request` on `secrets` — and **never place a broad catch-all `Request`/`RequestResponse` rule above a `secrets` `level: Metadata` rule**. Doing so writes base64 credentials, tokens, and TLS private keys into audit logs.
- **Stage-duplication cost bomb (`Free / Included`):** Without top-level `omitStages: ["RequestReceived"]`, the API server emits multiple events per request (`RequestReceived` + `ResponseComplete`), roughly **doubling audit log volume**.
- **Control-plane & probe noise (`Free / Included`):** Drop (`level: None`) high-frequency low-security traffic such as `system:kube-proxy` `watch` on `endpoints`/`services`, node heartbeats (`leases`), and `nonResourceURLs` (`/healthz*`, `/livez*`, `/readyz*`, `/metrics`, `/version`).
- **High-signal forensic mutations (`Low-cost high-signal`):** Keep `pods/exec`, `pods/attach`, `pods/portforward`, RBAC (`clusterrolebindings`, `rolebindings`), and `serviceaccounts/token` (keep `secrets` and `serviceaccounts/token` at `level: Metadata`, never `Request`/`RequestResponse`).

### Good — Secret-Safe, Cost-Bounded `audit-policy.yaml`

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
omitStages:
  - "RequestReceived"
rules:
  # 1. Drop high-frequency noise first
  - level: None
    users: ["system:kube-proxy"]
    verbs: ["watch"]
    resources:
      - group: ""
        resources: ["endpoints", "services"]
  - level: None
    verbs: ["get"]
    nonResourceURLs:
      - "/healthz*"
      - "/livez*"
      - "/readyz*"
      - "/metrics"
      - "/version"

  # 2. Keep secrets, configmaps, and tokens at Metadata BEFORE any Request/RequestResponse rule
  - level: Metadata
    resources:
      - group: ""
        resources: ["secrets", "configmaps"]
      - group: ""
        resources: ["serviceaccounts/token"]

  # 3. Capture high-risk interactive/execution events
  - level: RequestResponse
    verbs: ["create", "update", "patch", "delete"]
    resources:
      - group: ""
        resources: ["pods/exec", "pods/attach", "pods/portforward"]

  # 4. Baseline everything else at Metadata
  - level: Metadata
```

## 2. Managed Control-Plane Audit Logs (Cross-Pointers)

- **EKS (`aws_eks_cluster`):** Check `enabled_cluster_log_types` (`audit` and `authenticator` are OFF by default) and bound retention on `/aws/eks/<cluster>/cluster` (`references/aws.md`).
- **AKS (`azurerm_kubernetes_cluster`):** Prefer `kube-audit-admin` + `guard` over full `kube-audit` to avoid billable read amplification (`references/azure.md`).
- **GKE (`google_container_cluster`):** Check `logging_config.enable_components` and verify `_Default` exclusions so control-plane/system noise is not double-billed (`references/gcp.md`).

## 3. Log Collectors: Fluent Bit & OpenTelemetry Collector Traps

- **Health/probe noise before billable egress (`Free / Included`):** Tailing `/var/log/containers/*.log` with no drop rule ships routine `200 OK` `/healthz`, `/readyz`, `/livez`, and `/metrics` lines to paid SIEMs. Filter them at the collector (`grep` `Exclude` in Fluent Bit or OTTL `filter` processor in OTel Collector) — **never drop `4xx`, `5xx`, auth, or audit events**.
- **OOM & forensic-drop hazard:** Missing `Mem_Buf_Limit` on Fluent Bit `tail` inputs (or missing `memory_limiter` + `batch` processors in OTel Collector) lets log bursts OOM-kill the collector and drop forensic events during an incident.
- **PII / secret forwarding:** Check for raw `Authorization`, `Cookie`, or token fields forwarded without redaction filters.
- **Double-ingestion (`Needs Live Verification`):** Running a self-managed Fluent Bit / OTel DaemonSet tailing `/var/log/containers/*.log` alongside a cloud-managed node logging agent (e.g., GKE Logging Agent, Azure Container Insights, CloudWatch Observability) can ingest and bill every container log twice.

### Good — Fluent Bit `tail` + `grep` Health-Check Drop + Buffer Cap

```ini
[INPUT]
    Name              tail
    Path              /var/log/containers/*.log
    Tag               kube.*
    Parser            cri
    Mem_Buf_Limit     50MB
    Skip_Long_Lines   On

[FILTER]
    Name              grep
    Match             kube.*
    Exclude           log "(GET|HEAD) /(healthz|readyz|livez|metrics)[^\"]*\" 200"
```

The `Tag` is what makes the following `[FILTER]` with `Match kube.*` apply to these container logs at all.

*(Note: verify your container log JSON/CRI field name before enabling the `Exclude` regex so `4xx`/`5xx` health failures are never dropped.)*

## 4. Read-Only Live Verification Command Templates

Strictly read-only (`get`) templates for a human operator to run manually:

```bash
# Running collector DaemonSets/Deployments (check for overlapping cloud + self-managed agents)
kubectl get daemonsets,deployments -A -o custom-columns=NS:.metadata.namespace,NAME:.metadata.name,IMAGES:.spec.template.spec.containers[*].image

# Inspect audit/collector ConfigMap names
kubectl get configmaps -A | grep -iE 'audit|fluent|otel'

# Recent Warning events (check collector OOMKills / CrashLoopBackOff)
kubectl get events -A --field-selector type=Warning --sort-by='.lastTimestamp' | tail -n 30
```
