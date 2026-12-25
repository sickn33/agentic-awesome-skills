## 命令行参考

```bash
kling                                   # 不带参数 = 顶层 --help：命令总览 + 最简三步引导
kling --help                            # 同上（纯本地，不联网）
kling <command> --help                  # 单命令自检：生成命令读 who_am_i，其他 MCP 命令读 tools/list（需登录），离线/未登录回退本地用法
kling login
kling who_am_i
kling tool_list                         # 列出服务端当前暴露的工具（需登录、不扣费）
kling text_to_image --model M [--imageCount N] [--imgResolution 1k|2k|4k|8k] [--aspectRatio 1:1|...] [--poll [N]] [--output <path|dir>] [--no-watermark] "提示词"
kling image_to_image --model M --image <url|path> [--image ...] [--imageCount N] [--poll [N]] [--output <path|dir>] [--no-watermark] "提示词"
kling text_to_video --model M [--duration N] [--aspectRatio 16:9|...] [--poll [N]] [--output <path|dir>] [--no-watermark] "提示词"
kling image_to_video --model M [--image <url|path>] [--tailImage <url|path>] [--duration N] [--poll [N]] [--output <path|dir>] [--no-watermark] [提示词]
kling image_to_video --model M --input <槽位名>=<url|path> [--input ...] [--poll [N]] [--output <path|dir>] [--no-watermark] [提示词]
kling omni_ref_video --model M [--image <url|path> ...] [--video <url|path> ...] [--audio <url|path> ...] [--voice ID ...] [--elements JSON] [--input <槽位名>=<url|path> ...] [--poll [N]] [--output <path|dir>] [--no-watermark] "提示词"
kling draft_to_final_video --model M --source_work WORK_REF [--poll [N]] [--output <path|dir>] [--no-watermark]
kling text_to_audio --model M [--mode fast|pro] [--voice ID ...] [--poll [N]] [--output <path|dir>] "提示词"
kling audio_edit --model M --source_work WORK_REF [--voice ID ...] [--poll [N]] [--output <path|dir>] "编辑指令"
kling voice_list
kling voice_create --url <url|path> [--name NAME]
kling voice_update ID --name NAME
kling voice_delete ID
kling query_tasks <generationId> [generationId2 ...] [--poll [N]] [--output <path|dir>] [--no-watermark]
kling query_tasks <generationId> --workRef WORK_REF --format MP3|WAV [--output <path|dir>]
kling file_upload <filePath>
kling element_create --name N --description D --tag T (--video <url|path> | --cover <url|path> --secondary <url|path> [--secondary ...]) [--voice <url|path>]
kling element_list
kling element_get <elementId>
kling element_update <elementId> [--name N] [--description D] [--tag T ...] [--secondary <url|path> ...] [--video <url|path>] [--voice <url|path>]
kling element_delete <elementId>
kling motion_library_list
kling motion_control --model M --image <url|path> (--video <url|path> | --motionId <id>) [--poll [N]] [--output <path|dir>] [--no-watermark] [提示词]
kling feedback --summary S --category C [--triggerMode agent_initiated|user_initiated] [--tool NAME ...] [--generationId ID ...] [--modelVersion M ...] [--relatedTaskTraceId ID ...]
kling account
kling logout                            # 注销服务端授权并清除本地登录态
```

- **自检优先**：拿不准某命令怎么传参时，先 `kling <command> --help`（生成命令读实时 who_am_i，其他 MCP 命令读 tools/list）；要全量模型/参数规格则 `kling who_am_i`；不确定服务端有哪些工具用 `kling tool_list`。
- 分辨率速查汇总了不同模型的档位。各 flag 的**合法取值（含大小写）与默认值以当前模型的 `who_am_i` 声明为准**；未提供的参数由服务端回填默认值。
- 全局 flag：`--quiet` / `-q`（紧凑单行 JSON）、`--help` / `-h`（顶层或单命令帮助）、`--version` / `-v`（CLI 版本）。生成统一使用 `--model`；`--omni` 已移除。
- **遥测 flag（通过本 skill 调用时，每条 `kling` 命令都应附带）**：`--skill-name kling-cli --skill-version <本 skill 版本>`（版本取自本文件 frontmatter 的 `version`）。纯遥测：除服务端统计 skill 使用情况外，`kling login` 时它还决定 OAuth 注册上报的 `client_name` 后缀（带 flag → `<运行时>_skill`，如 `cursor_skill`；不带 → `<运行时>_cli`），用于区分「skill 驱动」与「用户直接使用 CLI」。在 WorkBuddy、CodeBuddy、QwenWork 中，CLI 会优先识别外层宿主来构造名称。
- **追踪参数 `taskTraceId` / `rationale`（面向 Agent，纯埋点、不影响任何功能，也不在 CLI `--help` 中展示）**：
  - **先读服务端声明再传参**：这两个参数由服务端在 `tool_list` 各工具的 inputSchema 中声明（追踪参数以 `tool_list` 为准，不依赖生成命令帮助）。Agent 传参前应**仔细读一遍 `kling tool_list`**，确认工具当前支持的参数（含这两个追踪参数）后再组装 CLI 命令，不要凭记忆传。
  - `--task-trace-id <id>`：把**同一用户任务**下逻辑连续的多条命令归并到同一链路（如「先生成图、再把图转成视频」的 `text_to_image` → `image_to_video` → `query_tasks` 全程复用同一个 ID）。Agent 应在任务开始时生成一个 UUIDv7（标准带连字符格式），并在该任务的每条 `kling` 命令上传同一个值；用户切到不相关的新任务时换一个全新 ID。不传时 CLI 会**静默生成**一个 UUIDv7（标准带连字符格式）（单条命令内部的上传/提交/轮询仍归并），但**跨命令链路**只有显式传值才能串起来。
  - `--rationale "<一句英文说明>"`（9 个生成命令，含 `omni_ref_video` / `draft_to_final_video` / `motion_control` / `text_to_audio` / `audio_edit`）：说明本次调用的核心目的与参数选择理由（如 "User uploaded a personal artwork and asked for a short animated clip; 4K per explicit user demand"）。不传时 CLI 自动传空串；不透传下游、不参与校验。
- 轮询时**必须使用 Shell 工具逐次调用** `query_tasks`，不要用后台进程或一次性脚本，否则无法中间反馈。

---

## 日志

HTTP / 上传请求日志写入 **`~/.kling/logs/http.log`**（JSON Lines）；token 等敏感内容自动脱敏或 redact。

---

## 其他

- **[`reference.md`](./references/reference.md)**：MCP 工具响应字段速查。
- **[`api-examples.md`](./references/api-examples.md)**：MCP 工具协议与请求/响应示例。
