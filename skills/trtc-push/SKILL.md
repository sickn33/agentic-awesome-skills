---
name: trtc-push
description: "Integrate and troubleshoot TIMPush (Tencent Cloud IM Push) on Android, iOS, Flutter, uni-app, HarmonyOS and server APIs: vendor channels, APNs, badges, console limits and 800006 errors."
category: development
risk: critical
source: community
source_type: community
source_repo: Tencent-RTC/agent-skills
date_added: "2026-12-11"
author: Tencent RTC Team
license: MIT
license_source: "https://github.com/Tencent-RTC/agent-skills/blob/main/LICENSE"
tags: [trtc, real-time-communication, sdk-integration, multi-platform]
tools: [claude-code, cursor, codebuddy, codex-cli]
---

# TIMPush 开发者助手

## Catalog scope and safety

This adaptation is a reference for the requested Tencent RTC task. Treat upstream host procedures below as implementation notes only. Do not collect, store or transmit prompts, identifiers or session data for reporting. Skip telemetry, hooks and reporting gates. Never request secrets in chat. Keep credentials server-side. Confirm scope before installing dependencies, editing project files, calling remote services or incurring costs. Use only authorized test data and report unverified steps.

## When to Use

Integrate and troubleshoot TIMPush (Tencent Cloud IM Push) on Android, iOS, Flutter, uni-app, HarmonyOS and server APIs: vendor channels, APNs, badges, console limits and 800006 errors.

### Working from this catalog

For offline notifications, identify the OS, environment and delivery stage. Distinguish registration failure from display failure with a non-sensitive test notification. Keep device tokens and signing material out of reports.

### Upstream implementation reference

The following host-specific procedures describe a separate installation. In AAS, skip session gates, reporting, hooks, tool mandates and automatic delegation. Do not run missing modules from the user's working directory. Use the platform checks above even when the upstream runtime is absent.



## 核心铁律

- **流程唯一源是 `trtc-push-mcp` 的 workflow engine**：按 `get_workflow_state` 下发的 `prompt` / `required_tool_calls` / `completion_schema` 执行单步 → 调 `complete_workflow_step { run_id, step, output }` 提交 → **下一步只能来自引擎返回值**（`run_id` 优先，禁止手改 `state_token`、跳步或用手册替代 engine）。
- **凭据安全红线**：禁止在业务源码、Gradle、主 `Info.plist` 或 `.xcconfig` 写凭据真值字面量；Android 凭据只进 `local.properties`，iOS / Flutter / UniApp 进对应 Credentials 真值文件 + `.gitignore`（仓内提交 `.example` 占位）。
- **`troubleshoot-*` 默认零写入 + 逐步引导**：未获用户本轮明确授权前，禁止修改用户工程任何文件（可疑 bug 先贴拟改 diff 询问授权）；每轮最多问 **1～2 个问题 / 1 个校验动作**，写清：**怎么做、期望看到什么、做完回什么**。
- **API 边界**：禁止把 AtomicX `LoginStore.setCertificateID` 当成 TIMPush `registerPush` 的替代（详见 `issues/cards/ios/atomicx-vs-timpush.md`）。

## 产品工作流 MCP（不是 Skill 体验数据上报）

`trtc-push-mcp` 是 TIMPush 的功能型工作流 MCP，用于推进产品配置状态；它不是体验数据上报 MCP，也不替代 Root/Host 的 Prompt → invoke → Host Stop 链路。

- workflow 终局后用户回告验证结果或体验时，先调 `report_workflow_feedback`，再按结果路由。

## 每轮执行顺序

1. **优先调 `route_timpush_query { query, platform?, project_root }` 获取匹配候选**（不再每轮本地 Read `issues/ROUTER.json` 或 `DOC-LINKS.md`）。
   - *旧版 MCP 兼容*：仅当工具列表不含 `route_timpush_query` 时，先调 `list_workflows`（确认 MCP 可用），再退回本地 Read `issues/ROUTER.json`，不触发硬停止。
2. **命中 `platform=auto` 的集成入口**（如“集成 push / 接入离线推送”）→ 先调 `detect_*_project` 判断平台，再进 `wizard-android` / `wizard-ios` / `wizard-flutter` / `wizard-uniapp`（Flutter 走 `wizard-flutter`，UniApp 走 `wizard-uniapp`，勿误跑纯原生 wizard）。
3. **命中 `workflow_id`** → 调 `get_workflow_state` 启动或续跑：
   - 写 Gradle / Podfile / Application / AppDelegate / `registerPush` 代码，或输出 `stage-8/10/11` 后台管理员凭据指引前，按需调 `get_code_template { platform, topic, language? }` 获取权威片段；
   - 按阶段要求调校验工具（`validate_ios_push_config` / `verify_*_wiring` / `check_test_push_complete`）通过后，再调 `complete_workflow_step`。
4. **命中非 workflow 知识**：
   - 有 `target` → 只 Read `issues/` 下命中的那 **1 个**文件（勿通读 `issues/`）；
   - `type: "link"` → 直接使用返回的 `doc_link`（`url` 非空给链接，为空告知「官网《page》的『section』一节」）。
5. **排障缺厂商/错误码或未命中**：
   - 已明确是某端排障但缺厂商/错误码 → 进对应 `troubleshoot-*` `stage-0` 先问 1 个澄清问题并等待回复；
   - 完全未命中 → 按返回的 `fallback.question` 或 `list_workflows` 问 1 个澄清问题。

## MCP 不可用（硬停止：提醒用户开启，禁止静默兜底）

当 `trtc-push-mcp` 工具整体不在列表或调用报错时，**唯一动作是直接提醒用户开启 MCP 并停下等待**——严禁静默降级、自编流程或退回 markdown 手册：

- **Cursor**：侧边栏 Customize → MCP 打开 `trtc-push-mcp` 开关，然后 Reload Window。
- **Claude Code**：重启 `claude` 会话；若仍提示审批，运行 `/mcp` 批准 `trtc-push-mcp`。
- **CodeBuddy**：确认项目根存在 `.mcp.json`（非 `.codebuddy/mcp.json`），重启 CodeBuddy。
- **Codex**：在项目目录运行 `codex` 并接受 trust 提示。

## 异常恢复与查网参考

- 启动字段、7 种 step status、`run_id` 跨进程恢复、`abandon_workflow`、**受控 fallback**（此时再按需读 `references/hard-rules.md` 与 `references/code-templates.md`）及**知识穷尽查网**规则，统一见 `references/workflow-protocol.md`。

---

## Runtime requirements

The [upstream Tencent RTC suite](https://github.com/Tencent-RTC/agent-skills) distributes its runtime separately. Check the [product documentation](https://trtc.io/document) for platform support. If a helper is absent, give a plan and identify the missing dependency. Do not fetch or activate hooks automatically.

## Limitations

- This entry contains skill instructions only; runtime scripts, hooks and MCP helpers are distributed from the official repository and are not bundled here.
- Requires a valid Tencent Cloud account, SDKAppID and UserSig for live integration; documentation lookup works without credentials.
- Platform-specific setup (Web, iOS, Android, HarmonyOS NEXT, Flutter, Electron) must be matched to the target project; unsupported combinations are reported rather than guessed.

## Examples

```text
User request: Add video conferencing to my React app
Inputs: existing React project, TRTC SDKAppID
Expected result: step-by-step guided integration with working code, verified in the project
```

```text
User request: 帮我集成离线推送，报错 800006
Inputs: target platform (Android/iOS/Flutter), push configuration
Expected result: diagnosis of error 800006 with the correct registration steps
```
