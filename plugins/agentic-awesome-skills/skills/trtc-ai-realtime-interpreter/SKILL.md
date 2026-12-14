---
name: trtc-ai-realtime-interpreter
description: "Build real-time AI interpretation powered by Tencent Cloud TRTC Conversational AI (voice-first)."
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

# TRTC AI Realtime Interpreter Skill (v1.0)

## Catalog scope and safety

This adaptation is a reference for the requested Tencent RTC task. Treat upstream host procedures below as implementation notes only. Do not collect, store or transmit prompts, identifiers or session data for reporting. Skip telemetry, hooks and reporting gates. Never request secrets in chat. Keep credentials server-side. Confirm scope before installing dependencies, editing project files, calling remote services or incurring costs. Use only authorized test data and report unverified steps.

## When to Use

Build real-time AI interpretation powered by Tencent Cloud TRTC Conversational AI (voice-first). Covers multilingual meeting interpretation, bilingual subtitles, transcription and meeting fanout for beginners.

### Working from this catalog

For TRTC interpretation, map each input language to its destination. Test turn changes and muted input with consented samples. Check that translated audio cannot feed back into its source.

### Upstream implementation reference

The following host-specific procedures describe a separate installation. In AAS, skip session gates, reporting, hooks, tool mandates and automatic delegation. Do not run missing modules from the user's working directory. Use the platform checks above even when the upstream runtime is absent.



> 本文档是 Coding Agent 的执行 SOP，也是面向用户的参考指南。
> 任何涉及"实时翻译 / AI 会议翻译 / 用 TRTC 做同声传译"的自然语言意图，都应先读本文件再动手。
> 所有脚本调用必须严格遵守 §11 工具白名单。

---

## 0. 路径基线（SKILL_ROOT / PROJECT_ROOT）—— 最高优先级，先读这里

本 Skill 的所有运行时资产（`capabilities/`、`scripts/`、`scenarios/`、`auto_adapters/`、`start.sh`）
都在 **Skill 自己的目录**下，不一定在用户工作区根目录。Skill 可能被安装在任意位置：项目子目录、
`.agents/skills/`、`.codebuddy/skills/` 等。因此**永远不要假设"Skill 根目录 == 工作区根目录"**。

| 变量 | 含义 | 如何获取 |
|---|---|---|
| `SKILL_ROOT` | **Skill 自己的目录**（包含 `SKILL.md` / `scripts/` / `capabilities/` ...） | = 加载本 Skill 时系统注入的 Base directory 绝对路径。Agent 需要记住它。 |
| `PROJECT_ROOT` | **用户当前项目根目录**（= 工作区根目录；Path B 的集成目标） | = 当前工作区根目录的绝对路径。 |

**硬性规则**：
1. 所有调用 Skill 内置脚本/资产的命令必须用 `SKILL_ROOT` 的绝对路径，例如：
   ```bash
   cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py
   ```
   **不要**写裸相对路径（假设它相对工作区根目录解析）——这是历史版本最常见的 bug 根源。
2. 本文档所有含 `$SKILL_ROOT` / `$PROJECT_ROOT` 的命令模板，Agent 执行前必须替换成真实绝对路径。
3. 如果一时确定不了 `SKILL_ROOT`，做一次性探测（不要让用户挪目录）：
   ```bash
   find "$PWD" -maxdepth 4 -name SKILL.md -path '*trtc-ai-realtime-interpreter*' 2>/dev/null | head -1
   ```

---

## 1. 何时使用本 Skill

**触发条件**（见文件头 frontmatter 的 `triggers.keywords`）：用户提到"实时翻译""AI 会议翻译""同声传译""TRTC 翻译"等，
或在已加载本 Skill 的会话里明确表示"开始/跑起来/接入"。

**不适用**（应拒绝并说明）：
- 纯文字翻译（不涉及语音/实时通话）
- 离线文档翻译
- 非 TRTC 生态的实时音视频方案（应引导至对应 Skill）

**产品定位说明**：本 Skill 封装的是 **TRTC Conversational AI（语音）实时翻译能力**，默认演示场景是"多人会议室，
谁说话都能被实时翻译"。底层能力包设计上跟具体场景解耦，未来可复用到直播、客服等其他场景，但**本次范围聚焦
多人会议翻译**，无需向用户提供额外的场景模式选择。

---

## 2. 交互语言检测（全程硬性约束）

跟随触发本 Skill 的**第一条用户消息**判断语言（中文/英文/其他近似英文），存入 `interaction_lang`；
用户中途明确要求切换语言则立即更新。所有引导文案、`ask_followup_question` 的问题与选项、
错误提示，均需遵循 `interaction_lang`。

Path A 场景的 UI 语言默认跟随 `interaction_lang`（除非用户另有指定）；Path B 不生成 UI，
只有"对话语言"，交付代码里的注释/README 也遵循 `interaction_lang`。

---

## 3. 环境检查（全自动，用户无需操作）

> AI 引导话术（用 `interaction_lang` 输出）：
> 开始之前，系统会自动检查运行环境是否满足要求，你不需要做任何事，等一下就好。

**执行的检查**（`$SKILL_ROOT` 替换为绝对路径）：

### 3.1 Python >= 3.9
```bash
python3 -c "import sys; assert sys.version_info >= (3, 9), sys.version" && echo OK || echo BAD_PY
```
失败 → 提示用户去 https://www.python.org/downloads/ 装新版本，装完再继续。

### 3.2 Node.js >= 16 + npm（前端构建需要）
```bash
node -v 2>/dev/null && npm -v 2>/dev/null && echo OK || echo MISSING
```
MISSING → 提示用户去 https://nodejs.org/ 安装 Node.js LTS 版（含 npm），装完再继续。

### 3.3 SKILL_ROOT 校验
```bash
test -f "$SKILL_ROOT/capabilities/conversation-core/manifest.yaml" && echo OK || echo MISSING
```
MISSING → 用 §0.2 的 `find` 兜底重新确定 `SKILL_ROOT`。

### 3.4 .env 状态
```bash
test -f "$SKILL_ROOT/capabilities/conversation-core/.env" && echo OK || echo MISSING
```
- OK → 先跑 `cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py --type all`（`.env` 可能只是从模板复制、还没填完）。全部通过 → 告知用户"之前配置过密钥，可以直接复用；如需重新配置请告诉我"，可跳过 §5（除非用户明确要求重配）；有失败项 → 走 §5（已填好的项不用重填）
- MISSING → 第一步必须走 §5 三把钥匙配置

---

## 4. 路径选择

> AI 引导话术：环境检查通过！现在选一下怎么开始体验。

用 `ask_followup_question` 工具做单选：

```json
[{
  "id": "path",
  "question": "想怎么开始使用 AI 实时翻译？",
  "options": [
    "快速开始 —— 直接在浏览器里看到完整效果：一个真实的会议室，参会人说话就有 AI 实时翻译。只需要配 3 把钥匙，系统会自动装好默认能力，2-3 分钟就能看到结果。适合第一次接触、想先看看这东西长什么样的人",
    "集成到我的系统 —— 如果你已经有自己的会议室、直播间或者 App，只想把 AI 实时翻译这个能力接进去，选这个。我会给你一套后端 API 和集成示例代码，不生成任何网页界面。同样先配 3 把钥匙"
  ],
  "multiSelect": false
}]
```

- 选 A → 进入 §6（Path A：快速体验）
- 选 B → 进入 §7（Path B：接入已有系统）

> 不支持 `ask_followup_question` 的 fallback：用自然语言列出两条路径，从对话中收集用户答案，不要自行假设。

---

## 5. 三把钥匙配置

> 触发条件：§3.3 返回 MISSING，或某个钥匙后续被 verify-credentials.py 判定失败。
> 命令中的 `$SKILL_ROOT` 替换为绝对路径后执行。
> **引导风格硬规则**：最大程度对新手友好。用"三把钥匙"的比喻、大白话。
> **只有 SDKAppID 在聊天里收集**；SDKSecretKey、SecretId / SecretKey、LLM 的 Key / 地址 / 模型名
> 全部由用户自己填进 `.env`。Agent **不得在聊天中索要任何密钥**；用户主动贴了也不复述，提醒其填进 `.env`。

> **⚠️ 链接使用红线（违反视为缺陷）**：
> 下面的控制台链接都是**带埋点参数的完整 URL**（含 `utm_campaign`、`_channel_track_key` 等）。
> Agent 向用户展示这些链接时，**必须原样复制粘贴完整 URL，不得简化、不得截断、不得去掉查询参数**。
> 这是营销归因入口，简化链接会导致埋点丢失。

**控制台链接表（VERBATIM）**：

| 用途 | 中文用户（两个都展示，先国内后海外） | 英文用户（只展示这一个） |
|---|---|---|
| 钥匙 1 · TRTC（SDKAppID + SDKSecretKey） | 国内站：https://console.cloud.tencent.com/trtc/app?utm_campaign=skill&_channel_track_key=lDTHxeje<br>海外站：https://console.trtc.io?utm_campaign=Agent-skills-general&_channel_track_key=tR91l0wy | https://console.trtc.io?utm_campaign=Agent-skills-general&_channel_track_key=tR91l0wy |
| 钥匙 2 · 腾讯云 API 密钥 | 国内站：https://console.cloud.tencent.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5-%E5%9B%BD%E5%86%85&utm_campaign=skill&_channel_track_key=hTRQ0ctd<br>海外站：https://console.tencentcloud.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5&utm_campaign=skill&_channel_track_key=zb44We6s | https://console.tencentcloud.com/cam/capi?utm_term=cam%E5%AF%86%E9%92%A5&utm_campaign=skill&_channel_track_key=zb44We6s |

英文用户不得展示国内站链接。中文用户需提醒：钥匙 1 和钥匙 2 要在**同一个站点**获取。

> **开场白（对用户说）**：
> 要让翻译 Agent 真正"开口"帮你翻译，需要 3 把钥匙，我一把一把带你搞定，不用担心：
> 1. **TRTC 应用凭证** —— 让翻译 Agent"开口说话"的语音通道；
> 2. **腾讯云 API 密钥** —— 负责发放临时通行证的"前台"（语音跑在 TRTC 上，凭证在腾讯云签发，两个账号自动打通，不用单独注册）；
> 3. **LLM 密钥** —— 翻译 Agent 的"大脑"，负责听懂你说的话、把它翻译成另一种语言。

### 5.0 准备 `.env`

先确认 `.env` 会被 git 忽略（项目在 git 仓库内且未忽略时，先把 `.env` 加进 `.gitignore`），然后：
```bash
cd "$SKILL_ROOT/capabilities/conversation-core" && (test -f .env || cp .env.example .env) && chmod 600 .env
```

### 5.1 钥匙 1 · 收集 SDKAppID（聊天里只收这一项）

**短路**：若 session 已有 root 层写入的 `sdkappid`（非 null 非 0，由 root `flows/collect-sdkappid.md` 收集）—— 跳过询问，直接写入。

**区域自动判断**：不要求用户手动填写 `TRTC_REGION`。SDKAppID 以 `14` 或 `16` 开头使用 `cn`，其他合法 SDKAppID 使用 `intl`。如果 `.env` 里已有用户明确改过的 `TRTC_REGION`，保留已有值。

未短路时 **AI 话术**（链接按上方链接表、按用户语言展示）：
> 先配第 1 把——TRTC 应用凭证，它是让翻译 Agent"开口说话"的语音通道。
>
> 获取步骤：
> 1. 进 TRTC 控制台创建一个支持"对话式 AI"的 **RTC Engine** 应用（已经有的话直接用）
>    - <钥匙 1 链接>
> 2. 创建完 RTC Engine 应用后，还需要在控制台左侧的 **"集成"** 标签页下启用 **Conference** 应用
>    （这个应用和 RTC Engine 一样都有免费试用，我们的 demo 集成了 Conference 能力，必须启用才能正常使用）
> 3. 进去后找到 **SDKAppID**（一串数字），**只把 SDKAppID 发给我**就行

收到 SDKAppID 后（或短路时）：
1. 校验：SDKAppID 是纯数字
2. 按上述规则确定 `TRTC_REGION`
3. 只修改 `.env` 中的 `TRTC_SDK_APP_ID=` 和 `TRTC_REGION=` 两行（此时 `.env` 里还没有任何密钥）

5. 进入 §5.2

### 5.2 其余密钥由用户自己填进 `.env`

**中文用户 AI 话术**（`<.env 绝对路径>` 替换为 `$SKILL_ROOT/capabilities/conversation-core/.env` 的绝对路径；链接按上方链接表展示）：
> SDKAppID 已写好。剩下的密钥请你直接打开这个文件自己填，填好保存后回我一句"填好了"，我来统一验证：
> `<.env 绝对路径>`
>
> 1. **`TRTC_SDK_SECRET_KEY`** —— 钥匙 1 剩下的部分，在刚才那个应用页面里（服务端用的 **SDKSecretKey**，不是客户端的 STSecretKey）
> 2. **`TENCENT_CLOUD_SECRET_ID` / `TENCENT_CLOUD_SECRET_KEY`** —— 钥匙 2，腾讯云 API 密钥，负责发放临时通行证的"前台"。和钥匙 1 用**同一个站点**的账号：
>    - <钥匙 2 链接>
> 3. **`LLM_API_KEY` / `LLM_API_URL` / `LLM_MODEL`** —— 钥匙 3，翻译 Agent 的"大脑"。用你已有的任意 OpenAI 兼容服务，三项要来自同一家；用 OpenAI 的话 URL 和模型可以保留默认值。

**English users** (substitute the path and links the same way; show only the international links):
> SDKAppID saved. Please open this file and fill in the remaining keys yourself, then save and reply "done" — I'll verify them all:
> `<absolute .env path>`
>
> 1. **`TRTC_SDK_SECRET_KEY`** — the rest of key 1, on the same application page (the server-side **SDKSecretKey**, not the client-side STSecretKey)
> 2. **`TENCENT_CLOUD_SECRET_ID` / `TENCENT_CLOUD_SECRET_KEY`** — key 2, the Tencent Cloud API key that issues temporary credentials:
>    - <key 2 link>
> 3. **`LLM_API_KEY` / `LLM_API_URL` / `LLM_MODEL`** — key 3, the agent's "brain". Any OpenAI-compatible provider you already use; all three values must come from the same provider. For OpenAI you can keep the default URL and model.

用户问 LLM 去哪拿时，可参考下表（不替用户选）：

| 服务商 | 模型 | 获取 API Key |
|---|---|---|
| OpenAI | GPT | https://platform.openai.com/api-keys |
| Anthropic | Claude | https://console.anthropic.com/settings/keys |
| Google AI | Gemini | https://aistudio.google.com/apikey |
| DeepSeek | DeepSeek | https://platform.deepseek.com/api_keys |
| Together AI | 开源模型托管 | https://api.together.ai/settings/api-keys |
| Groq | 高性能推理 | https://console.groq.com/keys |
| Cohere | 企业 AI | https://dashboard.cohere.com/api-keys |
| Mistral AI | Mistral | https://console.mistral.ai/api-keys |

### 5.3 统一校验

用户回复"填好了"后：
1. `execute_command("cd \"$SKILL_ROOT\" && python3 scripts/verify-credentials.py --type all")`
2. 解析 JSON：全部 `ok:true` → "三把钥匙都配好、也都验证通过了，进入下一步"；有失败项 → 按 §5.5 一次性列出所有失败项，请用户在 `.env` 里改好后再回复，然后重跑校验

### 5.4 安全约束（红线，违反视为缺陷）

| 红线 | 正确做法 |
|---|---|
| 不在聊天里索要任何密钥 | 只收 SDKAppID；密钥由用户自己填进 `.env`，用户贴了也不复述 |
| 不把密钥当命令行参数传给任何脚本 | verify-credentials.py 直接读 `.env` |
| 不在聊天回复里回显密钥值、不读取 `.env` 里的密钥 | 只看 verify-credentials.py 的结果 |
| 不把密钥输出到日志/stdout | verify-credentials.py 只输出 ok/error/message/latency_ms |
| 不用 `echo $SECRET` / `cat .env` | shell 历史/终端日志会记录 |
| `.env` 权限设为 600 | §5.0 创建时已 `chmod 600` |

### 5.5 错误码 → AI 回应模板

失败时让用户**在 `.env` 里改好后回复**，不要让用户把密钥发到聊天里。

| error | 含义 | AI 该说什么 |
|---|---|---|
| E000 | 密钥未配置/为空 | "`.env` 里这一项还是空的，填好保存后告诉我" |
| E001 | 腾讯云 API 校验失败 | "腾讯云 API 校验失败。常见原因：①Id/Key 顺序可能填反了 ②密钥可能被禁用 ③账号未开通 STS ④和钥匙 1 不是同一个站点的账号。请在 `.env` 里核对后告诉我" |
| E002 | TRTC 校验失败 | "TRTC 校验失败。请核对：①SDKAppID 是否属于你的账号 ②是否把 SDKSecretKey 和 STSecretKey 弄混了 ③确认 TRTC_REGION 与你的控制台站点一致（国际站用 intl）" |
| E003 | LLM 校验失败 | "LLM 校验失败。请核对 `.env` 里 `LLM_API_KEY`、`LLM_API_URL`、`LLM_MODEL` 是否来自同一家服务商" |
| E004 | 网络不可达 | "连不上校验服务器，请检查：①是否需要代理 ②是否有防火墙限制 ③网络是否正常。也可以先跳过深度校验继续" |

---

## Integration paths

See [integration paths](references/integration-paths.md) for the applicable steps, required inputs and checks.

## 8. 启动与验证（通用）

### 8.1 Path A 独立重启
```bash
cd "$PROJECT_ROOT/ai-interpreter-demo/scenarios/meeting-interpreter/backend" && bash start.sh
```
> 后端从独立 Demo 目录启动，会自动托管同目录下的前端 dist 和 .env，浏览器直接打开 `https://localhost:8020` 即可。
> 不需要也不应该再单独跑 `npm run dev`——那是开发修改 UI 时才用的命令，不属于运行 Path A 的一部分。
> 如果修改了前端代码需要重新部署：`cd "$SKILL_ROOT" && bash scripts/deploy-demo.sh "$PROJECT_ROOT"`
> 如果只改了前端代码、只想重新构建（不重新拷贝）：`cd "$PROJECT_ROOT/ai-interpreter-demo/scenarios/meeting-interpreter/ui" && npm run build`

### 8.2 Path B 独立重启
```bash
cd "$SKILL_ROOT" && bash start.sh [--port N]
```

### 8.3 健康自检
```bash
curl -k -sS https://localhost:8020/api/v1/health   # Path A（HTTPS 自签证书）
curl -sS http://localhost:8020/api/v1/health        # Path B（骨架默认 HTTP）
```
期望：`status` 为 `ok`，三个 LED 全绿。

---

## 9. 常见问题

| 问题 | 原因 | 解决 |
|---|---|---|
| 密钥校验失败 | 配置的密钥过期或填错 | 回到 §5 逐项核对，只需重填校验失败的那一项 |
| 翻译启动报 UserSig 过期或错误 | TRTC_REGION 与应用所在站点不匹配 | 检查 .env 里 TRTC_REGION：国际站应用必须用 intl，改完后需重启后端服务 |
| 端口被占用 | 8020 被其他程序占用 | 换端口（`PORT=8080 bash start.sh`），或 `lsof -ti :8020 -sTCP:LISTEN \| xargs kill` |
| 网络不可达 | 公司网络/防火墙限制 | 检查是否需要代理，或联系网络管理员放通相关域名 |
| Python 版本太老 | Python < 3.9 | 去 https://www.python.org/downloads/ 装新版本 |
| 找不到资产/脚本报"No such file" | 用了裸相对路径，cwd 不是 SKILL_ROOT | 按 §0 重新确定绝对 SKILL_ROOT，所有命令 `cd "$SKILL_ROOT"` 或用绝对路径 |
| Path A 浏览器看到旧页面 | 浏览器缓存 | 强制刷新（Cmd+Shift+R / Ctrl+Shift+R） |
| meeting-ops 接口谁都能调用怎么办 | 这是设计如此，权限交给集成方 | 见 §7.4 的权限校验提示，接入自己系统的鉴权 |
| 多路 TTS 声音在同一房间叠放 | 多人同时说话，多路翻译并发播报 | v1 已知限制，明确不在本次范围内 |

---

## 10. 明确不在本次范围内（记录不做，避免重复讨论）

- AI 开关打开后新加入会议的人自动补一路翻译（v1 只做开关瞬间的快照式扇出）
- 多人同时说话时多路 TTS 声音叠放的体验优化
- 房间级 AI 状态的持久化存储（demo 规模内存态足够；生产场景集成方自行接 Redis 等）
- meeting-ops 内置任何形式的权限校验（明确设计为不做，见 §7.4）

---

## 11. AI 工具白名单（强制）

> 所有 `$SKILL_ROOT` / `$PROJECT_ROOT` 执行前替换为绝对路径。调用脚本永远 `cd "$SKILL_ROOT"` 或用绝对路径。

### 11.1 允许的命令（execute_command）

| 命令 | 用途 |
|---|---|
| `python3 -c "import sys; assert sys.version_info >= (3,9)"` | 前置检查 |
| `test -f "$SKILL_ROOT/<path>" && echo OK \|\| echo MISSING` | 文件存在性检查 |
| `find "$PWD" -maxdepth 4 -name SKILL.md -path '*trtc-ai-realtime-interpreter*'` | SKILL_ROOT 兜底探测 |
| `node -v 2>/dev/null && npm -v 2>/dev/null` | Node.js/npm 环境检查 |
| `cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py [--type tencent\|trtc\|llm] [--no-deep]` | 密钥校验 |
| `cd "$SKILL_ROOT" && python3 scripts/add-capability.py --list` | 列出能力包 |
| `cd "$SKILL_ROOT" && python3 scripts/add-capability.py <names> --target-project "$PROJECT_ROOT" --apply` | Path B 集成资产渲染 |
| `cd "$SKILL_ROOT" && python3 scripts/post-install-patch.py` | 安装后收尾检查 |
| `cd "$SKILL_ROOT" && bash scripts/deploy-demo.sh "$PROJECT_ROOT"` | Path A 独立部署（拷贝源码到 Demo 目录 + 在 Demo 内构建前端） |
| `cd "$PROJECT_ROOT/ai-interpreter-demo/scenarios/meeting-interpreter/backend" && bash start.sh` | Path A 启动（从 Demo 目录启动后端） |
| `cd "$SKILL_ROOT" && bash start.sh [--port N]` | Path B 骨架启动 |
| `sleep N && curl -k -sS https://localhost:PORT/api/v1/health` | 健康检查 |
| `tail -80 /tmp/*.log` | 启动失败诊断 |
| `lsof -ti :PORT -sTCP:LISTEN` | 查端口占用 |
| `chmod 600 "$SKILL_ROOT/capabilities/conversation-core/.env"` | 收紧权限 |

### 11.2 禁止的命令

| 命令 | 禁止原因 |
|---|---|
| 把密钥当命令行参数传给任何脚本 | shell 历史泄露 |
| `echo $TENCENT_CLOUD_SECRET_ID` / `cat .env` | 可能通过终端记录/截图泄露 |
| `git add . && git commit`（未经用户要求） | 可能误提交密钥 |
| 裸相对路径调用脚本（不 `cd "$SKILL_ROOT"`） | cwd 假设错误 -> 找不到资产 |

### 11.3 文件写入白名单（write_to_file）

| 路径 | 用途 |
|---|---|
| `$SKILL_ROOT/capabilities/conversation-core/.env` | 密钥写入 |
| `$PROJECT_ROOT/ai-interpreter-integration/**` | Path B 集成示例（由脚本生成，非 AI 手写） |
| `/tmp/*.log` | 启动日志 |

其他文件写入需要用户明确确认后才能进行。
**特别注意**：`capabilities/*/src/` 下的骨架/能力包代码是可复用层，不应因为单个场景需求被直接手改——场景专属逻辑应放进 `scenarios/meeting-interpreter/backend/`。

---

> **最后提醒（Coding Agent 内化）**：
> - 🔴 先按 §0 确定 `SKILL_ROOT`（=注入的 Base directory）和 `PROJECT_ROOT`，一切命令用绝对路径，**永远不要让用户挪目录**。
> - 每一步先调用工具拿事实，再讲给用户听（不要凭记忆回答）。
> - 工具调用失败 -> 给用户 stderr 摘要，**不要隐藏错误**。
> - 严格遵守 §11 工具白名单与 §5.4 安全红线。
> - **钥匙没验证通过（`verify-credentials.py --type all` 返回 ok:true）绝不启动 demo**——没有真实有效的三把钥匙，demo 起来也无法真正翻译。这是 Path A Step 2 / Path B §7.1 的硬关卡。
> - Path A 必须按 §6.2 的 7 步顺序走，别漏 Step 2（验证钥匙）和 Step 4（拷贝 dist 到独立目录）。
> - **Path A 跑完后**：按 §6.3 输出被动提示（只输出纯文本，不主动弹 `ask_followup_question`），等用户自己触发 §6.4/§6.5/§6.6 的指引。
> - Path B 绝不生成任何 UI；对接代码里的权限校验占位必须主动提示用户填，不要漏。
> - `meeting-ops` 明确不做权限校验，这是设计决策，不是缺陷——不要"好心"帮它加上。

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
