# AWS Defend & Log Reference

Load when AWS resources, CDK, `serverless.*`, Lambda, or AWS SDKs are detected. Every snippet below accounts for Terraform `ForceNew` replacement hazards, allowlist traps, and actual AWS API constraints.

## 1. CloudTrail: Allowlist Trap, Validation & Scoped Data Events

- **Default blind spot:** Account Event History keeps only 90 days of Management Events. **Data Events** (S3 object reads/writes, Lambda invocations, DynamoDB, Bedrock) are **OFF by default**.
- **CRITICAL allowlist trap:** Unlike legacy `event_selector` (where `include_management_events` defaults to `true`), **`advanced_event_selector` is a strict inclusion allowlist**. Omitting an `eventCategory = ["Management"]` selector **silently disables ALL IAM, STS, KMS, EC2, and CloudTrail management logging**.
- **Also check:** `enable_logging = false` (paused trail), `kms_key_id` (SSE-KMS encryption), S3 bucket policy allowing `cloudtrail.amazonaws.com`, and `cloud_watch_logs_group_arn` + `cloud_watch_logs_role_arn` (required if you want CloudWatch Metric Filter alarms on CloudTrail events). Only name/treat a trail as an Organization trail if `is_organization_trail = true` (which typically lives in a separate management/log-archive repo → `Needs Live Verification`).
- **Scoped Data Events & anti-padding rule:** When flagging missing Data Events in a repo that declares sensitive S3 buckets, DynamoDB tables, or Lambda functions, recommend a **specific scoped Data Events selector** (e.g., `AWS::S3::Object` with `resources.ARN` `starts_with` on the sensitive/audit bucket(s)) while explicitly preserving `eventCategory = ["Management"]`. Conversely, **do NOT flag a well-configured CloudTrail** that already includes a `Management` selector plus a narrowly scoped `Data` selector (e.g., auditing a specific bucket via `starts_with`) as a defect or cost trap.

### Good — Multi-Region Trail with Management + Scoped Data Events

```hcl
resource "aws_cloudtrail" "main" {
  name                          = "account-audit-trail"
  s3_bucket_name                = aws_s3_bucket.audit_logs.id
  is_multi_region_trail         = true
  include_global_service_events = true
  enable_log_file_validation    = true
  enable_logging                = true
  kms_key_id                    = aws_kms_key.cloudtrail.arn
  # Required for CloudWatch Metric Filter alerts:
  cloud_watch_logs_group_arn    = "${aws_cloudwatch_log_group.cloudtrail.arn}:*"
  cloud_watch_logs_role_arn     = aws_iam_role.cloudtrail_cw.arn

  # REQUIRED: keep Management events when using advanced_event_selector!
  advanced_event_selector {
    name = "management-events"
    field_selector {
      field  = "eventCategory"
      equals = ["Management"]
    }
  }

  # Optional high-volume Data Events: scope to sensitive buckets only
  advanced_event_selector {
    name = "sensitive-s3-data-events"
    field_selector {
      field  = "eventCategory"
      equals = ["Data"]
    }
    field_selector {
      field  = "resources.type"
      equals = ["AWS::S3::Object"]
    }
    field_selector {
      field       = "resources.ARN"
      starts_with = ["${aws_s3_bucket.customer_data.arn}/"]
    }
  }
}
```

- Cost tier: Management events + validation = `Low-cost high-signal`. Data Events = `High-volume (scope/sample carefully)` (always exclude noisy scratch/asset buckets).

## 2. CloudWatch Logs: Infinite Retention & `ForceNew` Trap

- **Default blind spot:** Omitting `retention_in_days` **OR setting `retention_in_days = 0`** means **Never Expire**.
- **Auto-created Lambda log groups:** Every `aws_lambda_function` without a pre-declared `aws_cloudwatch_log_group` (`/aws/lambda/<function_name>`) auto-creates one with **Never Expire** retention.
- **Amplification & forensic-tampering IAM:** Check Lambda event-source mappings and handlers for `batch_size = 1`, duplicate/full-payload dumps, missing DLQs/`on_failure` destinations, and overly broad IAM policies (`logs:*` on `*`) that let a compromised workload delete or modify log groups.
- **`ForceNew` warning on `log_group_class = "INFREQUENT_ACCESS"`:**
  - Changing `log_group_class` on an **existing** log group forces Terraform **destroy + recreate**, wiping existing logs (or failing with `ResourceAlreadyExistsException` if `skip_destroy = true`). **Recommend it ONLY for new log groups.**
  - `INFREQUENT_ACCESS` supports **ZERO Subscription Filters** (no Lambda/Kinesis/Firehose/OpenSearch forwarding), **ZERO Metric Filters**, no Live Tail, no S3 Export Tasks, no Data Protection policies, and no Contributor Insights. Use `STANDARD` for security/auth/alerted streams.

```hcl
# Safe change on an existing log group (Free / Included — reduces stored bytes)
resource "aws_cloudwatch_log_group" "api" {
  name              = "/app/prod-api"
  retention_in_days = 90
}

# Lambda native JSON structured logging
resource "aws_lambda_function" "api" {
  # ...
  logging_config {
    log_format            = "JSON"
    application_log_level = "INFO"
    system_log_level      = "WARN"
  }
}
```

## 3. VPC Flow Logs: Routing & Cost Traps

- Sending `traffic_type = "ALL"` to `cloud-watch-logs` (Terraform's default `log_destination_type`) is one of the fastest AWS bill multipliers.
- **Separate bucket:** Route VPC Flow Logs to a **dedicated** S3 bucket (NOT the CloudTrail bucket) with a bucket policy granting `delivery.logs.amazonaws.com` `s3:PutObject` + `s3:GetBucketAcl`.
- **Aggregation interval:** Default is `600` seconds; setting `max_aggregation_interval = 60` multiplies volume significantly.

```hcl
# Bad: ALL traffic to CloudWatch Logs (requires iam_role_arn)
resource "aws_flow_log" "vpc_bad" {
  vpc_id               = aws_vpc.main.id
  traffic_type         = "ALL"
  log_destination_type = "cloud-watch-logs"
  log_destination      = aws_cloudwatch_log_group.flow.arn
  iam_role_arn         = aws_iam_role.flow_logs.arn
}

# Good (forensics): ALL traffic to dedicated S3 bucket as partitioned Parquet
resource "aws_flow_log" "vpc_good" {
  vpc_id                   = aws_vpc.main.id
  traffic_type             = "ALL"
  log_destination_type     = "s3"
  log_destination          = aws_s3_bucket.flow_logs.arn
  max_aggregation_interval = 600

  destination_options {
    file_format        = "parquet"
    per_hour_partition = true
  }
}

# Alternative (real-time security signal in CloudWatch): traffic_type = "REJECT"
```

- Cost tier: `High-volume (scope/sample carefully)` for `ALL`; `Low-cost high-signal` for `REJECT`.

## 4. S3 Object Lock (Immutable Audit Storage)

- **`ForceNew` warning:** Adding `object_lock_enabled = true` on an **existing** `aws_s3_bucket` forces bucket **replacement** (failing on non-empty buckets or destroying history if `force_destroy = true`). On an existing versioned bucket, AWS supports enabling Object Lock in place via `aws_s3_bucket_object_lock_configuration` (verify provider version and test plan before applying).
- **Empty lock config protects NOTHING:** CloudTrail does not pass per-object retention headers. You **must** include `rule { default_retention { ... } }`, and every Object Lock remediation must explicitly show the nested `rule { default_retention { mode = "COMPLIANCE", days = <N> } }` block in HCL (not prose alone).
- **`COMPLIANCE` vs. `GOVERNANCE`:** `GOVERNANCE` mode can be bypassed by any compromised admin with `s3:BypassGovernanceRetention`. Use `COMPLIANCE` for forensic audit buckets (irreversible until retention expires — confirm `days` carefully!).

```hcl
resource "aws_s3_bucket_versioning" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_object_lock_configuration" "audit_logs" {
  bucket = aws_s3_bucket.audit_logs.id
  rule {
    default_retention {
      # COMPLIANCE retention cannot be shortened or removed; confirm days and apply only with explicit human approval
      mode = "COMPLIANCE"
      days = 365
    }
  }
  depends_on = [aws_s3_bucket_versioning.audit_logs]
}
```

## 5. WAFv2, Edge Accuracy & Other Silent AWS Defaults

- **Where `aws_wafv2_web_acl_association` actually works:**
  - External ALBs (`aws_lb` with `load_balancer_type = "application"` and `internal = false`)
  - API Gateway **REST API stages** (`aws_api_gateway_stage.<name>.arn` — **NEVER** `aws_api_gateway_rest_api.<name>`)
  - AppSync, Cognito User Pools, App Runner, Verified Access, Amplify
- **Where it does NOT work (do not false-positive or recommend invalid TF!):**
  - `load_balancer_type = "network"` (NLB) or `"gateway"` (GWLB)
  - Internal ALBs (`internal = true`) — do not label as public edge resources
  - **API Gateway v2 HTTP / WebSocket APIs (`aws_apigatewayv2_api`)** — AWS rejects `AssociateWebACL` (`WAFInvalidParameterException`). Protecting HTTP APIs requires fronting with CloudFront and setting `web_acl_id` on `aws_cloudfront_distribution` (using a `CLOUDFRONT`-scope ACL created in `us-east-1`).
- **WAFv2 logging is OFF by default:** Even when a Web ACL is created or attached, `aws_wafv2_web_acl_logging_configuration` is **disabled by default** (destination name must start with `aws-waf-logs-`). Explicitly state that WAFv2 logging defaults to disabled when flagging it.
- **API Gateway `data_trace_enabled = true` trap:** Logs full request/response headers and bodies — high PII/secret leak and cost risk! Set `data_trace_enabled = false` in production.
- **EKS control-plane logs:** Check `enabled_cluster_log_types` on `aws_eks_cluster` (`audit` and `authenticator` are OFF by default; `audit` can be high-volume — scope/archive carefully).
- **High-signal EventBridge / Metric Filter alerts (`Low-cost high-signal`):** Root account usage, IAM policy/role changes (`CreatePolicyVersion`, `AttachRolePolicy`, `PutRolePolicy`), KMS disable/schedule deletion, CloudTrail `StopLogging`/`DeleteTrail`/`UpdateTrail`, and GuardDuty detector enabled per region.

## 6. Read-Only Live Verification Command Templates

Present these for the human operator to run manually on `Needs Live Verification` items:

```bash
# Trails, multi-region flag, log-file validation, delivery status, and event selectors
aws cloudtrail describe-trails --include-shadow-trails
aws cloudtrail get-trail-status --name <TRAIL_NAME>
aws cloudtrail get-event-selectors --trail-name <TRAIL_NAME>

# CloudWatch Log Groups with Never Expire retention (missing or 0), recent streams, and filters
aws logs describe-log-groups --query "logGroups[?!retentionInDays || retentionInDays==\`0\`].[logGroupName,storedBytes,logGroupClass]" --output table
aws logs describe-log-streams --log-group-name <LOG_GROUP> --order-by LastEventTime --descending --max-items 5
aws logs describe-metric-filters --log-group-name <LOG_GROUP>
aws logs describe-subscription-filters --log-group-name <LOG_GROUP>

# GuardDuty detectors in active region
aws guardduty list-detectors

# WAFv2 ACLs, resource attachments, and REST API stage config (use --scope CLOUDFRONT --region us-east-1 for CloudFront)
aws wafv2 list-web-acls --scope REGIONAL
aws wafv2 list-resources-for-web-acl --web-acl-arn <WEB_ACL_ARN> --resource-type APPLICATION_LOAD_BALANCER
aws wafv2 get-web-acl-for-resource --resource-arn <REST_API_STAGE_OR_ALB_ARN>
aws apigateway get-stage --rest-api-id <API_ID> --stage-name <STAGE>
```
