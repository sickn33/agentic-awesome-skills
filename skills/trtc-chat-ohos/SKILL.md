---
name: trtc-chat-ohos
description: "HarmonyOS NEXT / OpenHarmony ArkTS Chat UI for TUIKit AtomicX: existing app or demo integration, customization, troubleshooting, demo data and capability boundaries."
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

# 鸿蒙 Chat UI 集成助手

## Catalog scope and safety

This adaptation is a reference for the requested Tencent RTC task. Treat upstream host procedures below as implementation notes only. Do not collect, store or transmit prompts, identifiers or session data for reporting. Skip telemetry, hooks and reporting gates. Never request secrets in chat. Keep credentials server-side. Confirm scope before installing dependencies, editing project files, calling remote services or incurring costs. Use only authorized test data and report unverified steps.

## When to Use

HarmonyOS NEXT / OpenHarmony ArkTS Chat UI for TUIKit AtomicX: existing app or demo integration, customization, troubleshooting, demo data and capability boundaries. Entered via the root trtc dispatcher.

### Working from this catalog

For HarmonyOS chat, identify the ArkTS module and installed AtomicX version. Verify page lifecycle and listener removal by reopening a sample conversation.

### Upstream implementation reference

The following host-specific procedures describe a separate installation. In AAS, skip session gates, reporting, hooks, tool mandates and automatic delegation. Do not run missing modules from the user's working directory. Use the platform checks above even when the upstream runtime is absent.



## 入口与事实基线

- Use the matching platform guide after confirming the product and framework. Skip host reporting.
- 本技能只承接 `platform=ohos`；若目标是 iOS、Android、Flutter、Web 或其他平台，交回 Root 分流。适用 HarmonyOS ArkTS Stage 工程。事实基线是公开仓库 `Tencent-RTC/TUIKit_Harmony`（GitHub `https://github.com/Tencent-RTC/TUIKit_Harmony.git`，CNB `https://cnb.cool/tencent/cloud/trtc/TUIKit_Harmony`，官方文档 `https://cloud.tencent.com/document/product/269/125128`）：仓库根下 `atomic_x/`（`@tencentcloud/atomicx`，`src/main/Index.ets` 导出 AtomicX 组件）、`chat/uikit/`（`chatuikit`，导出 `ContactsPage`、`ConversationsPage`、`ChatPage`、`ChatDialog`）、`call/`（`@tencentcloud/tuicallkit`）、`chat/demo/`（示例）；`@tencentcloud/atomicxcore` 由 ohpm 中心仓库安装。下文源码路径均相对于该仓库根；客户若引用内部或改名的源码布局，以其实际 `oh-package.json5` / `build-profile.json5` 为准。不得搬运 Android View/Compose 的 `setup`、Gradle、renderer DSL 或 Insets API。
- 默认最小链路：登录 → 会话列表 → 完整 `conversationID` → 聊天页 → 双向文本收发；默认把 CallKit 源码依赖、宿主生命周期 attach/detach 和 `call.startCall` 消费一并列入方案，不另问是否需要 Call。客户完成集成后明确不要 Call，按[集成](references/integration.md#明确不需要-call-时)成套移除。
- 只管 Chat UI 主链路及默认 CallKit 接入/移除；Push、Room、生产 UserSig 签发、Call 深度定制按[能力边界](references/boundaries.md)拆分。

## 结构化提问与等待（所有业务文件共用）

1. 若本轮有待展示的隐私标记，先按上节在对话中展示，不能把业务提问当作可推迟展示的理由。再只读核查工程、已提供信息和当前会话实际可用的**宿主原生**结构化提问工具；不猜工具名。需要选择、确认、授权或补充信息时优先调用已暴露工具（例如宿主确实提供的 `AskUserQuestion`），找不到时继续检查宿主内置工具发现能力；不得为提问安装/调用 MCP 或第三方服务。
2. 一次只问一个问题；选择题列 2～4 个互斥、可执行选项，推荐项第一并标“推荐”，默认单选；userID 等自由文本使用自定义输入。
3. 只有确认没有等价内置工具或明确被模式/权限禁止、调用失败且无其他工具时，才降级为**一个明确的正文问题**，列编号选项或输入格式，结束本回合；收到回答前不执行依赖答案的操作。不能只说“等待确认”然后结束。
4. 集成、自定义、排障修复：先给文件级方案（目标链路、真实组件和源码证据、每一文件、依赖/凭据/兼容/安全区与键盘、Call、构建和客户验证、回退），**同一回合**发起审批：`按此方案执行（推荐）` / `调整方案` / `暂不执行`。只有展示方案后的明确“按此方案执行”才能写入；用户初始“直接改”、批准宽泛计划或仅选择源码版本均不能替代授权。方案改变就重新审批。拒绝/停止则结束，不反复追问。
5. 体验账号和消息属于远端真实写入：先预览并把具体影响用大白话展示，再另行确认；参见[体验数据](references/demo-data.md)。

## 先检查，再路由

- 只在当前客户工程及构建配置实际引用的本地路径中识别鸿蒙模块、`oh-package.json5`、`build-profile.json5`、`hvigorfile.ts`、锁文件、入口 UIAbility、现有登录、导航和窗口；不扫描整个 home。发现引用的 TUIKit 本地源码，先按[集成的源码版本核对](references/integration.md#本地-tuikit-harmony-源码版本核对)检查身份与上游默认分支；无法确认时明确写出未知并让客户选择保留或独立引入最新源码，不能默认最新版或原地覆盖。工程内没有源码时，出方案前可把公开上游只读克隆到**客户工程外的系统临时目录**核对真实 API，授权后再按[空白工程最小模板](references/blank-project-template.md)复制进工程。
- 缺失信息仅当改变方案时按上节补问；对版本、参数、配置是否被 UI 消费，以目标版本的源码为准。
- 意图命中多个时读取**所有**对应 reference；修改代码还须读[公共约束](references/constraints.md)，先排故，其余通常按集成 → 自定义 → 体验数据分阶段分别审批：
  1. 报错/空白/配置不生效/异常调用 → [排障](references/troubleshooting.md)
  2. 测试账号/好友/群聊/消息 → [体验数据](references/demo-data.md)
  3. 主题/开关/气泡/消息/菜单/action → [自定义](references/customization.md)
  4. 首次接入/已有 App/Demo 改造 → [集成](references/integration.md)；工程内没有任何 TUIKit 源码或依赖时同时读[空白工程最小模板](references/blank-project-template.md)
  5. 能否实现/职责划分/其他平台 → [能力边界](references/boundaries.md)
  6. 通用工程与安全约束 → [公共约束](references/constraints.md)
- 意图不明时按“结构化提问与等待”只问一次目标类别，不盲写。

## 主动推进与交付

1. 集成先给文件级方案、取得授权，复用真实 ArkTS `LoginStore.shared().login(...)`、`ConversationsPage`、`ChatDialog/ChatPage` 与 CallKit；不造假消息、不写 stub。使用客户工程现有 ohpm/hvigor/DevEco 工具构建或可行静态检查；不主动启动 App/模拟器。按[排障](references/troubleshooting.md#异常调用检查)检查本次改动的 ID、生命周期、重复请求、分页和失效对象。
2. 登录成功而聊天页面未完成时，主动**只问一次**：“要不要我帮你创建几个测试账号，再准备一些好友、群聊和消息？等聊天页面接好后就能直接体验。”最小链路完成后则改问：“要不要我帮你创建几个测试账号，再准备一些好友、群聊和消息？这样你打开 App 就能直接体验聊天。”选择 `现在准备（推荐）` / `暂不准备`；不得两种阶段都问，不说“造数/灌数据/seed/dry-run”。同意后先确定客户实际登录 userID，再按[体验数据](references/demo-data.md)预览并再次确认；拒绝不追问。
3. 调试和生产均由服务端鉴权后为当前用户签发短期 UserSig。客户端只接收同一应用的 SDKAppID、userID 和 UserSig。不得把 SecretKey 放入客户端、构建参数、源码、日志或对话。
4. 交付区分已构建/静态检查、因工具链未验证、待客户在设备验证、当前缺失的公开扩展点；不把本仓库新建文档称为已实际编译客户 App。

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
