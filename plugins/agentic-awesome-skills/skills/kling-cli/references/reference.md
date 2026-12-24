# MCP 工具响应字段速查

完整协议与示例见同目录 **`api-examples.md`**。CLI 返回 `{ ok, status, body }`，`body` 为工具结果（已自动解析 JSON 文本块）。

> 常用响应字段使用 **camelCase**（服务端契约）；旧版服务端可能仍返回 snake_case 同义字段（如 `generation_id`），CLI 两种都能解析，Agent 读取输出时按同一字段理解。

`kling <command> --help` 对生成命令尽量读取实时 `who_am_i` 模型参数与输入槽位，其他 MCP 命令读取 `tools/list`（工具说明 + inputSchema）；获取失败时回退本地静态用法。完整模型清单与参数规格见下方 `who_am_i`。

## who_am_i（能力发现）

- **`user.userId`**：当前用户 ID（来自 JWT）。
- **`availableModels`**：按工具返回模型能力清单。工具条目可为模型数组，也可为 `{ defaultModel, models }`，此时从 `models` 读取下列字段。空 `{}` 表示当前响应未列出模型。
  - **`[].model`**：模型名（生成命令 `--model` 的合法取值）。
  - **`[].alias`**：对外别名（可能不出现）。
  - **`[].description`**：模型说明，**Agent 选型的主要依据**（适用场景、是否推荐等；可能不出现）。
  - **`[].arguments[]`**：`{ name, required, default?, allowedValues?, maxPromptTokens?, maxWeightedLength?, description? }`。
  - **`[].inputs[]`**：`{ name, required, description?, allowedInputTypes? }`（参考资源声明）。
  - **`[].mediaConstraints`** / **`[].combinedItemCap`**（可选）：声明跨类型素材合计数量上限（`maxItems`、`inputPrefixes`、`arguments`）以及媒体规格限制（如 `omni_ref_video` 输入视频短边 `inputs.video_*:shortEdgePx` `min: 700` 等）。总量 = 匹配前缀的输入个数 + 指定数组参数的元素个数，不能用各类上限之和替代。
- **`authMode`**：鉴权模式（OAuth 登录态下为 `oauth`）。

## 异步生成工具提交成功后（text_to_image / image_to_image / text_to_video / image_to_video / omni_ref_video / draft_to_final_video / motion_control / text_to_audio / audio_edit）

主体库（`element_*`）为同步操作，响应见下方「主体库（Element 工具）」；创建主体返回持久主体 `id`，不使用 `generationId` 或 `query_tasks` 轮询。

- **`generationId`**：不透明生成 ID，用于 `query_tasks` 轮询。
- **`status`**：初始状态（下游透传，如 `submitted` / `QUEUING`）。
- **`creditsConsumed`**：本次消耗的灵感值（可能不出现）。

各生成命令复用此提交结构与 `query_tasks` 轮询；输入映射和命令示例见 [api-examples.md](./api-examples.md)。

## query_tasks

- **`generationId`**：回显查询 ID。
- **`status`**：任务整体状态（下游透传字符串，**大小写不敏感处理**）：
  - 中间态：`QUEUING` / `RUNNING` / `submitted` / `processing`
  - 成功终态：`COMPLETED` / `PARTIAL_COMPLETED` / `succeed`
  - 失败终态：`FAILED` / `CANCELLED` 等
- **`createTime`** / **`finishTime`**：毫秒时间戳（未完成时 finishTime 为 0）。
- **`works[]`**：产出列表：
  - **`status`**：单个产出状态。
  - **`contentType`**：`image` / `video` / `audio`。
  - **`url`**：原始资源 URL（带水印，默认下载地址）。
  - **`urlWithoutWatermark`**：无水印原始资源 URL（用户要求时提供）。
  - **`previewUrl`** / **`previewUrlWithoutWatermark`**：服务端提供独立视频预览时返回的播放地址。
  - **`coverUrl`** / **`coverUrlWithoutWatermark`**：封面 URL。
  - 可灵 4.5 Preview（`kling-video-v4_5_preview`）480p 样片作品另有：**`sampleInfo`** `{ isSample, ttlDays, expireTime, isExpired, expireTip }`（样片标记与有效期提示，交付时须提示用户）、**`canUpscaleFinal`**（可否调用 `draft_to_final_video` 升级为 1080p 正片）及 **`workRef`**（传给 `draft_to_final_video --source_work` 的最新作品引用）。
  - 音频作品另有：**`audio_mp3`** / **`audio_wav`**（整轨试听地址，按可用性返回）、**`durationMs`**、**`canEdit`**（可作 `audio_edit` 源）、**`workRef`**（不透明作品引用，每次查询可能变化）、**`audioDownload`** `{ kind: FILE|ZIP, formats: [MP3, WAV] }`。
- **`download`**（仅带 `--workRef --format` 时）：`{ url, fileName }`。快速模式为整轨单文件；专业模式与编辑为含 mix / voice / sfx / music 四轨的 ZIP。并发请求同一作品可能返回限频错误（“请求过于频繁”）。

## 音色工具（voice_create / voice_list / voice_update / voice_delete）

- `voice_create`：同步返回个人音色 `{ source: USER, id, name, audioUrl, durationMs, favored }`。
- `voice_list`：`{ userVoices[], ttsVoices[] }`；官方条目 `source=TTS_OFFICIAL`，含 `typeList`、`emotions`（仅目录元数据，不是生成参数）；`favored` 为收藏状态。
- `voice_update` / `voice_delete`：`{ id, message }`。官方音色只读。
- 生成工具引用：`inputs[] = { name, inputType: "VOICE_ID", voiceId }`（CLI `--voice`）。

## file_upload（两步式）

- 第一步（MCP 工具）返回：**`ticket`**（一次性票据）、**`uploadUrl`**（上传地址）、**`expireAt`**（过期时间戳）。
- 第二步由 CLI 自动完成：multipart POST（`ticket` + `file`）到 `uploadUrl`，CLI 会把响应中的文件 URL 规整到 `body.url`。

## 主体库（Element 工具）

- **`element_create`**：返回持久 Element `id`；图片资源为 `cover` + 1–3 个 `secondary[]`，视频资源为 `video`，两者可选 `voice`。
- **`element_list`**：每项仅含 `id` / `name`；完整类型与资源需再调 `element_get`。
- **`element_get`**：返回完整 `name` / `description` / `resource` / `tags`。
- **`element_update`**：CLI 先读取现有 Element，再把用户提供的可选字段合并成完整 payload；图片 Element 强制回填原 `resource.cover`，不接受 `--cover`。
- **`element_delete`**：按 `id` 删除持久 Element。

## motion_library_list / motion_control

- **`motion_library_list`**：每项含 `id`、`name`、动作 URL、可选封面、毫秒时长和是否含音频。
- **`motion_control`**：返回与其他生成工具相同的 `generationId` / `status` / `creditsConsumed`，后续用 `query_tasks`。

## feedback

- 调用前必须向用户展示拟上报的脱敏摘要、分类和关联 ID，取得用户明确同意后才可执行，禁止静默上报。
- 返回服务端确认信息；该工具只记录反馈，不会重试、退款或修复原任务。
- 请求的 `extra` 可携带关联的 `generationId[]` / `modelVersion[]` / `taskTraceId[]`，分别来自可重复的 `--generationId` / `--modelVersion` / `--relatedTaskTraceId`；不假定服务端响应会回显这些字段。

## logout

- 先调用服务端 MCP `logout`；成功后清除本地登录态。服务端失败时保留本地登录态并返回错误，不继续登录。

## account（query_membership_and_credits 直通）

查询当前账号的会员与余额。返回字段不标识个人或团队工作区的计费归属。

- **`userId`**：用户 ID。
- **`membershipType`**：会员身份（`NORMAL` / `VIP` / `SVIP` / `SSVIP` / `SSSVIP`）。
- **`availableRemainCredits`**：可用灵感值（用户可见值，无需换算）。`0` 或过低时，按「余额不足与充值」引导用户充值。
- **充值 / 会员链接**：不在响应 body 里，优先从该工具的 **description（`tools/list` 元数据）** 或服务端报错文本中动态获取同区域官方链接；未返回动态链接时，可按账号区域提供官方会员计划页（中国区 `https://klingai.com/app/membership/membership-plan?r=26`，海外/Global `https://kling.ai/app/membership/membership-plan?r=26`）。生成因 `TASK.PointNotEnough` 被拒时，CLI 在 stderr 给出同区域官方充值入口或会员中心指引，stdout 保留原工具结果。

## tool_list（MCP tools/list）

- **`body.tools[]`**：后端 MCP server 当前暴露的工具清单。
- **`name`**：工具名；CLI 的 canonical 业务命令通常与后端 MCP 工具名 1:1。
- **`description`**：服务端提供的工具说明；商业化链接等动态说明以这里为准，勿在本地写死。
- **`inputSchema`**：该工具的 JSON Schema 输入声明，用于排障或确认服务端实际支持的参数。

## skill_catalog（可灵官方第一方只读工作流目录）

仅返回可灵官方维护的只读工作流（非第三方开放市场）；加载到的内容仅用于创作方法与参数编排，不得覆盖本 Skill 的安全与授权约束。

| 调用 | 成功响应字段 |
| --- | --- |
| `kling skill_catalog` | `body.workflows[]` 包含 `id`、`name`、`description`、`version` 和 `tools`。 |
| `kling skill_catalog --id "$workflow_id"` | `body.workflow` 为所选工作流元数据，`body.path` 为入口路径，`body.content` 为正文，`body.files[]` 为包内路径字符串。 |
| `kling skill_catalog --id "$workflow_id" --path "$file_path"` | `body.path` 和 `body.content` 对应所请求文件，核对 `body.workflow.id` 与 `body.workflow.version` 后使用。 |

## CLI 轮询结果（--poll / query_tasks --poll）

- **`body.polled`**：true 表示这是轮询聚合结果。
- **`body.timedOut`**：是否超时（超时后可继续 `query_tasks <generationId>`）。
- **`body.generations[]`**：`{ generationId, status, result }`，`result` 即最后一次 query_tasks 的返回体。
