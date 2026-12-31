# 可灵 MCP 工具协议与示例

CLI 是可灵后端 MCP server 的薄客户端：业务调用由 CLI 统一封装并发往后端 MCP 工具（传输与鉴权细节由 CLI 处理，无需关心）。本文档是工具协议速查；字段速查见 [`reference.md`](./reference.md)。

## 工具清单

| # | 工具名 | 分组 | 同步性 | 触达下游 | 一句话说明 |
|---|--------|------|--------|----------|------------|
| 1 | `who_am_i` | 能力发现 | 同步 | 否 | 身份 + 各生成工具可用模型与参数规格；**生成前核对** |
| 2 | `text_to_image` | 生成 | **异步** | 是 | 文生图，返回 `generationId`，需轮询 `query_tasks` |
| 3 | `image_to_image` | 生成 | **异步** | 是 | 参考图 + prompt 生图（需 inputs），返回 `generationId` |
| 4 | `text_to_video` | 生成 | **异步** | 是 | 文生视频，返回 `generationId`，需轮询 `query_tasks` |
| 5 | `image_to_video` | 生成 | **异步** | 是 | 图生视频 / 关键帧；输入必填性依模型声明，返回 `generationId` |
| 6 | `omni_ref_video` | 生成 | **异步** | 是 | 混合图片、视频、音频、音色或主体参考，以及视频修改（无单独 `video_edit` 工具）；类型与必填性依模型声明，返回 `generationId` |
| 7 | `draft_to_final_video` | 生成 | **异步** | 是 | 将可灵 4.5 Preview 未过期 480p 样片（`canUpscaleFinal=true`）升级为 1080p 正片（需有效会员），返回新 `generationId` |
| 8 | `query_tasks` | 任务查询 | 同步 | 是 | 按 `generationId` 查询生成状态与最终资源 URL |
| 9 | `file_upload` | 文件上传 | 同步 | 是 | 申请一次性上传票据；文件字节由调用方自行上传（两步式，见下） |
| 10 | `element_create` / `element_list` / `element_get` / `element_update` / `element_delete` | 主体素材 | 同步 | 是 | 可复用 Element 的完整生命周期 |
| 11 | `motion_library_list` | 动作素材 | 同步 | 是 | 列出当前用户保存的动作素材 |
| 12 | `motion_control` | 生成 | **异步** | 是 | 主体图 + 动作视频或 motionId 生成视频 |
| 13 | `feedback` | 反馈 | 同步 | 是 | 经用户明确同意后上报卡住、计费异常或意外结果 |
| 14 | `query_membership_and_credits` | 商业化 | 同步 | 是 | 查询会员身份与可用灵感值（身份取自 JWT，无参数） |
| 15 | `skill_catalog` | 官方工作流 | 同步 | 是 | 列目录、读取可灵官方第一方只读工作流入口和引用文件 |
| 16 | `text_to_audio` | 生成 | **异步** | 是 | 文生音频（快速 / 专业），可引用音色，返回 `generationId` |
| 17 | `audio_edit` | 生成 | **异步** | 是 | 编辑一条 `canEdit=true` 的专业音频作品，返回新 `generationId` |
| 18 | `voice_create` / `voice_list` / `voice_update` / `voice_delete` | 音色素材 | 同步 | 是 | 个人音色的创建、列表（含官方音色）、改名与删除 |

> `kling <command> --help` 对生成命令尽量读取实时 `who_am_i` 模型参数与输入槽位，其他 MCP 命令读取 `tools/list`（工具说明 + inputSchema）；完整模型清单与参数规格仍以 `who_am_i` 为准。示例：`kling image_to_image --help`。

客户端入口另有 `login`、`tool_list` 和 `account`（映射 `query_membership_and_credits`）；`logout` 调用同名 MCP 工具，成功后清除本地凭据。CLI 命令见 [SKILL.md](../SKILL.md)。以下 JSON 是协议说明，不应绕过 CLI 直接发送请求。

## who_am_i

`kling who_am_i` 无需参数（身份取自 JWT），返回完整能力清单。CLI 在生成前查询模型时会按当前工具发送可选的 `tools` 数组过滤能力清单，无需 Agent 手工构造请求。返回示例：

```json
{
  "user": { "userId": 10000001 },
  "availableModels": {
    "text_to_image": [
      {
        "model": "kling-image-v3_0",
        "arguments": [
          { "name": "prompt", "required": true, "description": "Text prompt describing the image to generate" },
          { "name": "kolors_version", "required": false, "default": "3.0" },
          { "name": "img_resolution", "required": false, "default": "2k" },
          { "name": "aspect_ratio", "required": false, "default": "3:4" },
          { "name": "imageCount", "required": false, "default": "1", "description": "Number of images, max 9" }
        ],
        "inputs": []
      }
    ]
  },
  "authMode": "oauth"
}
```

- 模型名、参数、默认值均以**运行时返回**为准（服务端配置）。
- `arguments[]`：`required` 必填恒无默认值；`allowedValues` 不出现表示不限制；选填缺省时服务端回填 `default`。
- 可选 `combinedItemCap` 为 `{ "maxItems": 15, "inputPrefixes": ["image_", "video_"], "arguments": ["elements"] }` 这类合计约束：此示例将图片槽位、视频槽位与 `elements` 数组长度相加，最多 15 个。实际前缀、参数和上限均取自模型声明。

## 生成类工具通用协议

9 个生成工具（含 `omni_ref_video` / `draft_to_final_video` / `motion_control`）共用同一套入参信封与返回结构：

```json
{
  "model": "kling-image-v3_0",
  "arguments": [
    { "name": "prompt", "value": "two kids singing while running" },
    { "name": "imageCount", "value": "1" }
  ],
  "inputs": [
    { "name": "input", "inputType": "URL", "url": "https://cdn.example.com/ref.png" }
  ]
}
```

- `model` 必填，必须来自 who_am_i 该工具的清单。
- CLI 统一传 `--model <名称>`；自 `0.2.1` 起已移除 `--omni`，指定系列也必须使用完整模型名。
- `arguments[].value` **一律为字符串**；省略选填项由服务端回填默认值。
- `inputs[].inputType` 按模型槽位选择。音色输入用 `{name, inputType: "VOICE_ID", voiceId}`，URL 输入用 `{name, inputType: "URL", url}`；`url` 须公网可访问：外部公网 URL（CDN / 外链、此前任务返回的 `works[].url`）直接使用，本地文件先 `file_upload` 换取 URL。`text_to_*` 通常无 inputs。
- 可选追踪参数（纯埋点、不参与校验、不透传下游；以 `tool_list` 的 inputSchema 声明为准）：`taskTraceId`（全部工具；CLI 全局 flag `--task-trace-id`，同一任务链复用同一 ID，不传时 CLI 静默生成 UUIDv7（标准带连字符格式））、`rationale`（9 个生成工具；CLI flag `--rationale`，说明创作意图与参数理由，不传时 CLI 自动传空串）。

CLI 在提交前按模型声明检查必填项、参数名和枚举值，遇到本地错误即停止。通过后，服务端在转发下游前继续校验：model 在清单内、argument 名非空/不重复/已声明、必填不缺、值域命中、inputs 同理。

返回（GenerationSubmitResult）：

```json
{
  "generationId": "Qk1Zb3VyT3BhcXVlR2VuZXJhdGlvbklkRXhhbXBsZQ",
  "status": "submitted",
  "creditsConsumed": 10,
  "message": "Generation submitted. Poll query_tasks with this generationId to get the result."
}
```

### CLI 输入映射

CLI 写法以 `<command> --help` 为准，模型支持的输入、参数、必填性及组合限制以 `who_am_i` 和工具说明为准；不要将示例中的槽位或参数视为所有模型均支持。

| 命令 | 素材映射与调用约束 |
|------|--------------------|
| `text_to_image` / `text_to_video` | prompt 必填，通常无素材输入。 |
| `image_to_image` | 提供位置 prompt 或 `--prompt`；显式空值 `--prompt ""` 是否允许依模型声明。重复 `--image` 按声明顺序填槽位，或用 `--input <槽位名>=<url\|path>` 精确指定，两者不能混用；必填槽位必须填齐。 |
| `image_to_video` | `--image` 依次填非尾帧槽位，`--tailImage` 填声明的尾帧槽位；或用重复的 `--input <槽位名>=<url\|path>` 精确指定，不能与前两者混用。同一槽位只能指定一次，名称接受声明的 snake_case / camelCase 写法。仅模型声明可选时才能省略 prompt 或输入；prompt 字段必填但允许空文本时显式传 `--prompt ""`，省略与空值不同。 |
| `omni_ref_video` | prompt 必填；重复的 `--image` / `--video` / `--audio` / `--voice` 分别映射到 `image_1..` / `video_1..` / `audio_1..`，只使用模型声明支持的类型。视频修改也通过此命令传 `--video <works[].url\|本地文件>`（不传 `workRef`）。`--input` 可补充其他声明的槽位，不能重复占用。无必填输入时可以只传提示词。 |
| `draft_to_final_video` | 仅传 `--model kling-video-v4_5_preview` 与 `--source_work <最新 workRef>`（取自 `query_tasks` 中 `canUpscaleFinal=true` 的未过期 480p 样片）；服务端自动从样片恢复原提示词与输入素材，**不接受提示词或任何参考素材选项**。 |
| `motion_control` | 主体 `--image` 必填；动作来源为 `--video` 或 `--motionId` 二选一，具体映射见下方「动作库与动作控制」。 |

`--elements` 传模型声明的 JSON 数组字符串，进入 `arguments` 而非 `inputs`；绑定前按 [SKILL.md](../SKILL.md) 的主体兼容约束检查类型。单类数量和 `combinedItemCap` 合计上限须同时满足。`image_to_video` / `omni_ref_video` 在上传前检查相关槽位、必填输入及合计数量。宽高比、音频互斥、主体兼容性和输入素材计费等模型规则，执行前仍须读取实时说明。

### CLI 调用示例

以下 `<model>` 须替换为对应工具的实时模型名，槽位与参数须先确认已声明；本地素材自动上传，公网 URL 直接使用。

```bash
kling text_to_image --model <model> "海边日落" --poll 120

kling text_to_video --model <model> "海边日落，镜头缓慢推进"

# 标准版可灵 4.0 在该入口声明支持 1080p HDR 时
kling text_to_video --model kling-video-v4_0 --resolution 1080p --hdr hdr \
  "海边日落，镜头缓慢推进"

# 模型支持首帧输入时
kling image_to_video --model <model> --image ./first.jpg "海浪轻轻涌动"

# 模型支持这些槽位且 prompt 可选时，可按名称组合首、中、尾帧
kling image_to_video --model <model> \
  --input first_image=./first.jpg --input keyframe_1=./middle.jpg \
  --input tail_image=./last.jpg --poll 300

# 模型支持图片与视频参考、保留原声参数时
kling omni_ref_video --model <model> --image ./ref.jpg --video ./clip.mp4 \
  --keepOriginalSound true --enableAudio false \
  "参考视频1的运镜，保持图片1的角色外观" --poll 300

# 模型支持图片与独立音频参考时，音频可传本地路径或公网 URL
kling omni_ref_video --model <model> --image ./ref.jpg --audio ./voice.mp3 \
  "让图片1中的角色按音频1说话" --poll 300
```

上例的 `--resolution 1080p --hdr hdr` 对应 MCP `arguments` 中的 `{"name":"resolution","value":"1080p"}` 和 `{"name":"hdr","value":"hdr"}`。`image_to_video` 和 `omni_ref_video` 在所选模型声明支持时也使用相同参数，并按声明传入素材。

标准版可灵 4.0 的 HDR 档位为 `1080p` 和 `4k`，`hdr` 默认 `none`，仅选 4K 时仍使用默认值。720p 和 4.0 Flash 不支持 HDR 输出。已有 HDR 视频转为 SDR 后可用作参考、编辑或视频主体素材。

所有生成命令复用上方提交响应，随后按 `generationId` 调用 `query_tasks`，按 `contentType` 读取图片、视频或音频结果。CLI 版本和区域包见 [安装说明](../SKILL.md)，模型能力以当前账号返回值为准。

## 可灵 4.5 Preview 与样片转正片（Kling 4.5 Preview）

`kling-video-v4_5_preview` 支持 `text_to_video`、`image_to_video`（仅首帧 `first_image`，或首帧+尾帧 `first_image`+`tail_image`；`first_image` 必填，**不支持仅尾帧**）与 `draft_to_final_video`：

- **可见性与默认规格（严格以实时 `who_am_i` 为准）**：只要实时 `who_am_i` 返回了 `kling-video-v4_5_preview`，会员与非会员均可直接使用（会员默认 `1080p` + `30s`；非会员默认 `480p` + `10s`），不得按非会员身份提前本地拦截。未指定模型且 `who_am_i` 未返回 4.5 Preview 时自动选用当前账号可用兼容模型（如 `kling-video-v4_0`）。当明确请求的模型或高阶规格未出现在 `who_am_i` 或被服务端返回 `"This feature is not available for the current account tier."` / `AUTH.MembershipNeed`（如非会员请求 `1080p`、`30s`/`31–45` 秒或 `draft_to_final_video`）时，提供两种方案：① 升级会员（优先动态链接，或中国区 `https://klingai.com/app/membership/membership-plan?r=26`、海外 `https://kling.ai/app/membership/membership-plan?r=26`）；② 使用当前账号实时支持的 `kling-video-v4_5_preview` 规格（如 `480p`/`10s`）或改用可灵 4.0 / 4.0 Flash，经用户确认后执行。
- `duration`：3–45 秒（步长 1 秒；会员默认 `30` 秒，非会员默认 `10` 秒；用户未指定时长时沿用 `who_am_i` 实时默认值）。
- `resolution`：会员默认 **`1080p`**，非会员默认 **`480p`**（样片 / draft）；用户未指定分辨率时沿用 `who_am_i` 实时默认值。
- `aspect_ratio`：`auto`（智能，默认）、`21:9`、`16:9`、`4:3`、`1:1`、`3:4`、`9:16`；`imageCount`：`1`–`4`（默认 `1`，多条需会员）。
- 不支持仅尾帧、参考音频、参考视频、Element 主体或多帧中间关键帧（`keyframe_*`）。

```bash
# 能力发现
kling who_am_i --tools text_to_video --tools image_to_video --tools draft_to_final_video

# 文生视频（国内/海外有效会员默认 1080p、30 秒；如需 480p 样片显式加 --resolution 480p）
kling text_to_video --model kling-video-v4_5_preview "暮色海边跟拍冲浪者，海浪拍岸" --poll 300
kling text_to_video --model kling-video-v4_5_preview --resolution 480p "暮色海边跟拍冲浪者，海浪拍岸" --poll 300

# 首帧 / 首尾帧图生视频（first_image 必填，不支持仅尾帧；提供首帧时允许 --prompt ""）
kling image_to_video --model kling-video-v4_5_preview --image ./first.jpg --prompt "" --poll 300
kling image_to_video --model kling-video-v4_5_preview --image ./first.jpg --tailImage ./last.jpg "镜头平稳推进" --poll 300

# 样片转正片：使用 query_tasks 返回的 canUpscaleFinal=true 的最新 workRef（不传提示词或素材；需有效会员）
kling draft_to_final_video --model kling-video-v4_5_preview --source_work WORK_REF --poll 300
```

MCP `draft_to_final_video` 入参示例：

```json
{"model":"kling-video-v4_5_preview","arguments":[{"name":"source_work","value":"WORK_REF_FROM_QUERY_TASKS"}]}
```

- 480p 样片在 `query_tasks` 的 `works[]` 中返回 `sampleInfo`（`isSample: true`、`expireTip`）与 `canUpscaleFinal`，交付时须提示样片有效期。
- 视频修改边界：可灵无单独 `video_edit` 工具，视频修改统一走 `omni_ref_video`（`--model kling-video-v4_0 --video <works[].url|本地文件>`，不传 `workRef`）；`omni_ref_video` 要求输入视频短边 `shortEdgePx >= 700` 且时长 3–30 秒，故 480p 样片不支持直接修改（需先转 1080p 正片），1080p 且时长 ≤30 秒可用 `omni_ref_video` 修改，>30 秒的 1080p 视频不支持修改。

## 音频与音色（Kling Audio 1.0）

```bash
# 能力与音色
kling who_am_i --tools text_to_audio --tools audio_edit
kling voice_list                                   # userVoices[] 个人 / ttsVoices[] 官方
kling voice_create --url ./narrator.wav --name "旁白"  # 本地文件自动上传，返回 id

# 快速模式纯文本（默认 mode=fast，count=1）
kling text_to_audio --model kling-audio-v1_0 "成年女性用普通话说：欢迎收听今日节目。" --poll 180

# 专业模式 + 个人/官方音色；<<<audio_1>>> 对应第一个 --voice
kling text_to_audio --model kling-audio-v1_0 --mode pro --voice VOICE_ID \
  "<<<audio_1>>>说：欢迎收听今日节目。背景播放轻柔钢琴声。" --poll 300

# 编辑专业作品：源作品占 audio_1，追加音色从 voice_2 起
kling audio_edit --model kling-audio-v1_0 --source_work WORK_REF --voice OFFICIAL_ID \
  "请用<<<voice_2>>>平静地说：欢迎收听今日节目。保留轻柔的钢琴背景。" --poll 300

# 按格式下载（快速=整轨单文件，专业/编辑=四轨 ZIP）
kling query_tasks GENERATION_ID --workRef WORK_REF --format MP3

# Omni 视频引用音色（槽位须声明 VOICE_ID；可与 --audio 混用）
kling omni_ref_video --model kling-video-v4_0 --image ./ref.jpg --voice VOICE_ID "图片1的角色用音频1的音色说：你好" --poll 300
```

MCP 入参示例：

```json
{"model":"kling-audio-v1_0","arguments":[{"name":"prompt","value":"<<<audio_1>>>说：欢迎收听今日节目。"},{"name":"mode","value":"pro"},{"name":"count","value":"1"}],"inputs":[{"name":"audio_1","inputType":"VOICE_ID","voiceId":"ID_FROM_VOICE_CREATE"}]}
```

```json
{"generationId":"GENERATION_ID","download":{"workRef":"WORK_REF_FROM_QUERY_TASKS","format":"WAV"}}
```

- 快速模式最多 3 个参考音色，专业模式最多 10 个；`count` 取值以 `who_am_i` 与账号权益为准。提示词加权长度上限见 `who_am_i` 的 `maxWeightedLength`。
- `voice_create` 素材须为清晰单人人声，时长、大小与名称长度限制见 `tool_list` 中的工具说明（服务端前置校验）。
- 查询结果中的音频作品含 `audio_mp3` / `audio_wav` / `durationMs` / `canEdit` / `workRef` / `audioDownload`；`workRef` 每次查询可能变化，下载与编辑用最近一次查询的值。

下载前检查 `audioDownload.formats`；需要两种格式时等待前一次准备完成，再使用最新引用请求下一种。返回 `download.url` 和 `download.fileName`。

## query_tasks

请求：`{ "generationId": "<generationId 原值>" }`。返回（已完成，实测状态为大写）：

```json
{
  "generationId": "AIUbOyYx...",
  "status": "COMPLETED",
  "createTime": 1781164986117,
  "finishTime": 1781165014373,
  "works": [
    {
      "status": "COMPLETED",
      "contentType": "image",
      "url": "https://cdn.example.com/.../out.png",
      "urlWithoutWatermark": "https://.../out_clean.png",
      "coverUrl": "https://.../cover.jpg",
      "coverUrlWithoutWatermark": "https://.../cover_clean.jpg"
    }
  ]
}
```

- `status` 为下游透传字符串，**按大小写不敏感处理**；中间态 `QUEUING`/`RUNNING`/`submitted`/`processing`，成功 `COMPLETED`/`PARTIAL_COMPLETED`/`succeed`。
- `generationId` 非法或非本人 → `Generation not found. Please verify the generationId.`

## file_upload（两步式）

第一步（MCP 工具，参数均选填但建议提供）：

```json
{ "filename": "photo.png", "contentType": "image/png", "size": 102400 }
```

返回 `{ "ticket": "...", "uploadUrl": "...", "expireAt": 1733900000 }`。

第二步（调用方自行执行，CLI 已封装）：向 `uploadUrl` 发 `multipart/form-data` POST，字段 `ticket`（票据）+ `file`（文件字节）。上传响应含文件 URL，可作为 `inputs[].url`。票据单次有效、过期作废。

## Element 主体

图片 Element 创建示例（本地路径由 CLI 先自动上传）：标签从当前区域 `element_create` 的实时工具 description 中选择并原样传入，不按对话语言翻译。以下示例假设目录包含 `Characters`；执行时将 CLI 与 payload 中的标签替换为实际目录中的角色标签。

```bash
kling element_create --name "Alice" --description "红发侦探" --tag Characters \
  --cover ./front.png --secondary ./side.png
```

对应 MCP payload：

```json
{
  "name": "Alice",
  "description": "红发侦探",
  "resource": {
    "cover": "https://cdn.example/front.png",
    "secondary": [
      { "inputType": "URL", "name": "secondary_1", "url": "https://cdn.example/side.png" }
    ]
  },
  "tags": ["Characters"]
}
```

视频 Element 将 `resource` 换为 `{ "video": "https://..." }`，可选 `voice`。`element_list` 无参数；`element_get` / `element_delete` 传 `{ "id": "..." }`。CLI 的 `element_update` 接受可选变更字段，内部先调用 `element_get` 并合成完整 payload；图片 Element 始终使用 `element_get` 返回的原 `cover`，用户不传 `--cover`。

## 动作库与动作控制

```bash
kling motion_library_list
kling motion_control --model <who_am_i 返回的模型> --image ./subject.png --motionId <动作库返回的ID> \
  --motionDirection image_direction --poll 300
```

`motion_control` 信封和其他生成工具相同。`inputs` 第一项为主体图片；使用动作视频时第二项为动作视频，具体 input 名称由 `who_am_i` 的模型声明决定；使用动作库时在 `arguments` 中传 `motionId`。两种动作来源必须二选一。

## feedback

```bash
kling feedback --summary "Generation completed with an empty works list" \
  --category EMPTY_OR_PARTIAL_RESULT --triggerMode user_initiated \
  --tool image_to_video --tool query_tasks --generationId <id>
```

调用前必须先向用户展示拟上报的脱敏摘要、分类和关联任务 ID，取得用户明确同意后才可执行，禁止静默上报。上述 `user_initiated` 用于用户主动提出发送反馈的情形；由 Agent 建议并经用户明确同意后发送时使用 `agent_initiated`。`--category` 以实时工具声明为准。只发送脱敏摘要；可重复传 `--modelVersion` 和 `--relatedTaskTraceId` 关联模型与历史任务。该工具只上报反馈，不重试、不退款、不修复原任务；同一问题不要循环上报。

## query_membership_and_credits

请求参数：无（身份取自 JWT）。返回示例：

```json
{ "userId": 10000001, "membershipType": "NORMAL", "availableRemainCredits": 0 }
```

`membershipType`：`NORMAL` / `VIP` / `SVIP` / `SSVIP` / `SSSVIP`；`availableRemainCredits` 为用户可见的灵感值，无需换算。

> 使用 `kling account` 查询当前账号余额。此版本 CLI 会拒绝工作区选项，余额响应不标识工作区或计费归属。

## 工具发现（CLI `tool_list`）

用于查看后端 MCP server 当前实际暴露的工具元数据（`tools/list`），便于排障、确认灰度能力或读取工具 description 中的动态说明。

```bash
kling tool_list
```

返回结构示意（inputSchema 已简化；实际字段、必填项与值域以实时结果为准）：

```json
{
  "ok": true,
  "status": 200,
  "body": {
    "tools": [
      {
        "name": "text_to_image",
        "description": "Submit text-to-image generation.",
        "inputSchema": { "type": "object", "properties": { "model": { "type": "string" }, "arguments": { "type": "array", "items": { "type": "object" } }, "inputs": { "type": "array", "items": { "type": "object" } } } }
      }
    ]
  }
}
```

## 鉴权

鉴权全程由 `kling login`（浏览器 OAuth）封装，token 由 CLI 自动管理与续期。获取凭据**只有 `kling login` 这一种合法方式**，Agent 无需也不应手工构造任何鉴权请求或读取凭据内容。
