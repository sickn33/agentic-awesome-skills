# Microsoft Azure Defend & Log Reference

Load when Azure resources (`azurerm_*`), Bicep (`*.bicep`), or Azure SDKs are detected. Accounts for exact diagnostic sub-resource targets, SQL auditing architecture, Log Analytics SIEM-blinding traps, and Application Gateway SKU rules.

## 1. Diagnostic Settings: Exact Resource Targets (Critical)

Azure **Activity Log** records control-plane events only (90-day default retention; export at subscription scope for long-term retention). Data-plane audit logs are **OFF unless routed to the exact resource or sub-resource**:

| Service | Valid Diagnostic Setting Target | Key Audit Category |
| --- | --- | --- |
| **Key Vault** | Key Vault root (`azurerm_key_vault.<name>.id`) | `AuditEvent` |
| **Storage Account (Blob/Queue/Table/File)** | **Sub-resource ONLY** — root only emits metrics! Terraform: `${azurerm_storage_account.<name>.id}/blobServices/default` (also `queueServices/default`, `tableServices/default`, `fileServices/default`). Bicep: `scope: blobService` on `Microsoft.Storage/storageAccounts/blobServices` (`name: 'default'`). | `StorageRead`, `StorageWrite`, `StorageDelete` (high volume — scope carefully!) |
| **Azure SQL Server** | **Server root does NOT support Diagnostic Settings!** Use `azurerm_mssql_server_extended_auditing_policy` (`log_monitoring_enabled = true`) + Diagnostic Setting on **`${azurerm_mssql_server.<name>.id}/databases/master`** (or per-database policy + DB ID). | `SQLSecurityAuditEvents` |
| **AKS (`azurerm_kubernetes_cluster`)** | AKS cluster root | Prefer **`kube-audit-admin`** + `guard` over `kube-audit` (cost trap: `kube-audit` logs every read and can explode Log Analytics bills!) |
| **Subscription Activity Log** | Subscription scope (`azurerm_monitor_diagnostic_setting` targeting `/subscriptions/<SUB_ID>`) | `Administrative`, `Security`, `Policy`, `Alert` |

Also verify at tenant scope (`Needs Live Verification`): **Microsoft Entra ID** sign-in and audit log forwarding to Log Analytics or immutable archival storage.

### Terraform — Storage Blob Data-Plane Diagnostic Setting (Correct Target)

```hcl
resource "azurerm_monitor_diagnostic_setting" "blob_audit" {
  name                       = "blob-audit-to-law"
  target_resource_id         = "${azurerm_storage_account.data.id}/blobServices/default"
  log_analytics_workspace_id = azurerm_log_analytics_workspace.sec.id

  enabled_log {
    category = "StorageWrite"
  }
  enabled_log {
    category = "StorageDelete"
  }
  # Add StorageRead only when forensics justify the volume; prefer Basic/Auxiliary table tier.
}
```

### Bicep — Storage Blob Data-Plane Diagnostic Setting (Correct Sub-Resource)

```bicep
resource blobService 'Microsoft.Storage/storageAccounts/blobServices@2023-01-01' existing = {
  parent: dataStorage
  name: 'default'
}

resource blobDiag 'Microsoft.Insights/diagnosticSettings@2021-05-01-preview' = {
  name: 'blob-audit-to-law'
  scope: blobService
  properties: {
    workspaceId: law.id
    logs: [
      {
        category: 'StorageWrite'
        enabled: true
      }
      {
        category: 'StorageDelete'
        enabled: true
      }
    ]
  }
}
```

## 2. Log Analytics Cost Architecture & SIEM-Blinding Trap

- **CRITICAL: Do NOT put a tight hard `daily_quota_gb` cap on a security/Sentinel workspace.** Once a daily cap is hit, ingestion **hard-stops until UTC midnight**, allowing an attacker to flood noisy requests and blind detections.
  - Note: `daily_quota_gb = -1` means **unlimited** (deliberate default for security/Sentinel workspaces).
  - Control security-workspace spend using **Data Collection Rule (DCR) transformations**, **Basic / Auxiliary** table tiers for verbose logs, and **Azure Cost Management budget alerts** — reserve hard `daily_quota_gb` caps strictly for non-security/dev workspaces (paired with an 80% pre-cap alert).
- **Retention cost accuracy:** On `PerGB2018`, only the first **31 days** of interactive retention are included (90 days if Microsoft Sentinel is enabled). Setting `retention_in_days = 90` without Sentinel incurs **billable interactive retention** — do **NOT** tag it `Free / Included`.
- **Avoid blind `category_group = "allLogs"` into Analytics-tier tables** (`High-volume (scope/sample carefully)`): keep security/audit tables (`AuditEvent`, `SigninLogs`, `AzureActivity`) in **Analytics** tier; route verbose firewall/flow/diagnostic tables to **Basic / Auxiliary** tiers or immutable Storage Archive.

```hcl
# Good: security workspace with explicit retention and NO hard DoS-able daily cap
resource "azurerm_log_analytics_workspace" "sec" {
  name                = "law-security-prod"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  sku                 = "PerGB2018"
  retention_in_days   = 90 # Note: billable >31d unless Sentinel is enabled
  daily_quota_gb      = -1 # Unlimited — protect with budget alerts, DCR filters, and table tiering
}
```

## 3. Native Defenses & WORM Storage

- **Application Gateway WAF:** Uses **`firewall_policy_id`** (NOT `waf_policy_id`) and **requires `WAF_v2` SKU** (fails on `Standard_v2` — note higher base SKU hourly cost). Also check inline `waf_configuration` or listener/URL-path-map policies before flagging.
- **Azure Front Door WAF:** Check `azurerm_cdn_frontdoor_security_policy` attached to either the `azurerm_cdn_frontdoor_endpoint` **or** `azurerm_cdn_frontdoor_custom_domain`.
- **Immutable audit storage (WORM):** Use Storage container `immutability_policy` (time-based retention) as Azure's equivalent to S3 Object Lock / GCP Bucket Lock.
- **Other high-signal controls:** VNet Flow Logs (`azurerm_network_watcher_flow_log`), Activity Log Alerts on RBAC role assignments / NSG changes / Policy exemptions, Defender for Cloud plans (subscription scope → `Needs Live Verification`), and Application Insights adaptive sampling.

## 4. Read-Only Live Verification Command Templates

Present these for the human operator to run manually on `Needs Live Verification` items:

```bash
# Diagnostic Settings on Key Vault, AKS, or Storage sub-resource (/blobServices/default)
az monitor diagnostic-settings list --resource <RESOURCE_ID>
az monitor diagnostic-settings list --resource <STORAGE_ACCOUNT_ID>/blobServices/default

# Subscription Activity Log diagnostic export
az monitor diagnostic-settings subscription list

# Azure SQL Server auditing policy
az sql server audit-policy show --resource-group <RG> --name <SQL_SERVER_NAME>

# Log Analytics workspace retention, daily cap (-1 = unlimited), and table tiers
az monitor log-analytics workspace list --query "[].{name:name,retention:retentionInDays,dailyCapGB:workspaceCapping.dailyQuotaGb,sku:sku.name}" --output table
az monitor log-analytics workspace table list --resource-group <RG> --workspace-name <WORKSPACE> --query "[].{name:name,plan:plan,retention:retentionInDays}" --output table

# Application Gateway SKU and attached WAF policy
az network application-gateway show --resource-group <RG> --name <APPGW_NAME> --query "{sku:sku.name,firewallPolicy:firewallPolicy.id,wafConfig:webApplicationFirewallConfiguration}"

# Activity Log Alerts & Defender for Cloud pricing plans
az monitor activity-log alert list --output table
az security pricing list --query "[].{name:name,tier:pricingTier}" --output table
```
