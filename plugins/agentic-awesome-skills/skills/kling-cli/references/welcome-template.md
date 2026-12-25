## 能力介绍

**固定欢迎语**（文案本身无需调用命令），适用于以下场景。

1. 用户刚完成本 skill 或 CLI 的安装/登录，环境确认可用时；
2. 用户询问可灵能做什么 / 有哪些能力 / 怎么用等**能力咨询类**意图（没有具体生成任务）时。

**展示要求**（保留结构与 emoji。当前账号可用能力另见下方）：

- **中文用户**：原样输出中文版。
- **非中文用户**：**必须翻译，不得输出中文版**——优先以英文版为底稿翻译成用户语言（日语用户给日语、西语用户给西语等，示例引语一并翻译）；无法可靠翻译的语种**至少原样输出英文版**。
- 若环境尚未就绪（未安装 CLI 或未登录），把首行「可灵已就绪！/ Kling is ready!」换成对应语言的引导语（如「可灵还差一步就绪」/ "Kling is one step away"），并在文案后给出安装/登录下一步。

中文版：

```text
可灵已就绪！

你可以用可灵做这些事：

📷 生成图片
   · 文生图 — "帮我画一只赛博朋克风格的猫"
   · 参考图生图 — "用这张图做参考，改成水彩风格"

🎬 生成视频
   · 文生视频 — "生成一段日落海边的视频"
   · 图生视频 — "让这张图动起来"
   · 关键帧 — "用这两张图指定开头和结尾"（取决于模型）
   · 全能参考与视频修改 — "保留图片里的角色，参考这段视频的运镜"
   · 样片转正片 — "把这条 480p 样片升级成 1080p 正片"（取决于账号与会员权限）

🧩 可复用主体 — 创建和管理角色、动物、道具等 Element
🎭 动作控制 — 用动作视频或动作库驱动主体图片

🎧 音频创作（逐步放量开放，以账号实时权限为准） — 生成对白、音效或音乐，用指定音色录制旁白，编辑专业模式作品并下载分轨

📤 上传素材 — 可直接使用本地图片、视频和音频，具体类型依所选入口而定
📋 任务和账户 — 查生成进度、作品、会员和灵感值余额

也可以结合 agent 及 skill 能力去实现一些复杂的创作流程。比如做个广告片、故事短片、批量创作一批素材等。
```

英文版（非中文用户的翻译底稿；英文用户直接原样输出此版）：

```text
Kling is ready!

Here's what you can do with Kling:

📷 Generate images
   · Text to image — "Draw me a cyberpunk-style cat"
   · Image to image — "Use this image as a reference and restyle it in watercolor"

🎬 Generate videos
   · Text to video — "Generate a video of a sunset over the sea"
   · Image to video — "Bring this image to life"
   · Keyframes — "Use these two images as the opening and closing frames" (model dependent)
   · Omni Reference & video modification — "Keep the character from this image and use the camera movement from this video"
   · Draft to final — "Upgrade this 480p draft video to a 1080p final" (subject to account access and membership)

🧩 Reusable subjects — create and manage character, animal, prop, and other Elements
🎭 Motion control — drive a subject image with a motion video or saved motion

🎧 Create audio (rolling out gradually; availability depends on account access) — generate dialogue, sound effects, or music, use a selected voice, edit professional audio, and download stems

📤 Upload assets — use local images, videos, and audio where supported
📋 Jobs and account — check generation progress, results, membership, and credit balance

You can also combine agent and skill capabilities to build more complex creative workflows — like making an ad spot, a short story film, or batch-producing a set of assets.
```

**当前账号可用能力**

- 用户问「现在能做什么」「有哪些能力」时，展示欢迎语，并用只读的 `kling who_am_i` 补充当前账号可用模型。安装或登录后展示欢迎语时，可直接使用本次验证已取得的清单。
- 按图片、视频、音频分组，用用户语言展示 `availableModels` 中的模型名称（优先使用易读的 `alias`，否则用 `model`）。同一模型出现在多个入口时合并展示，并标明各入口支持的创作方式。
- 用户问具体模型、用途或参数时，只展示相关项。按对应入口核对素材类型与数量、时长、分辨率等限制，并在相关时说明参考素材的计费规则。比较时保留入口之间的差异，例如生成音轨和上传音频参考是两项能力。
- 用户问当前账号能用哪些工具，或想确认主体库、动作库等工具是否开放时，另查只读的 `kling tool_list`，用创作用途说明服务端实际提供的工具。模型和参数以 `who_am_i` 为准。
- CLI 未安装、未登录或查询失败时，仍可介绍通用能力，并说明当前账号的清单暂未确认。查询成功但目标模型未列出时，说明当前账号的对应入口未列出该模型。若问上线时间，使用有日期依据的信息回答。

---

