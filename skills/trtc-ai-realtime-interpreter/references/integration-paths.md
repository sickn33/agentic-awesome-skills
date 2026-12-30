# trtc-ai-realtime-interpreter — integration paths

Upstream implementation notes for a separately configured Tencent RTC environment. The catalog does not include runtime helpers. Review any proposed commands and obtain authorization before making changes.

## 6. Path A：快速体验

> 用户在 §4 选了 A。默认产物：**Vue3 会议室 + AI 实时翻译 demo**（真实 TRTC 建房进房 + 房主开关AI + 扇出翻译 + 转写面板）。
> 命令中的 `$SKILL_ROOT` 替换为绝对路径。

> AI 引导话术：好，走快速体验路径！我来把整套会议翻译系统搭起来，你不需要做任何事，等一下就好。
>
> 这条路径会装好这些能力：
> - **conversation-core**：拉起真实的语音通话能力
> - **realtime-translation**：语言对驱动的实时翻译（因为配了真实钥匙，翻译是真的）
> - **meeting-ops**：按当前真实参会人扇出翻译（谁说话都能被翻译）
>
> 装好后你会打开浏览器，看到一个完整的会议室（可以叫朋友一起进房测试）+ AI 翻译工具栏按钮。

### 6.1 部署参数

| 参数 | 默认值 | 说明 |
|---|---|---|
| 后端端口 | 8020 | FastAPI 统一托管 API + 构建的前端 dist（不再需要单独的前端 dev server） |
| HTTPS | 自动 | `start.sh` 检测到 `cert.pem`/`key.pem` 就启用 HTTPS（TRTC Web SDK 采集麦克风要求安全上下文），否则 HTTP |

### 6.2 步骤序列（严格按顺序，钥匙没验证通过绝不启动）

**Step 1：配置三把钥匙**
```bash
test -f "$SKILL_ROOT/capabilities/conversation-core/.env" && echo OK || echo MISSING
```
MISSING → 走 §5 配置，再回到 Step 2。

**Step 2：验证三把钥匙全部有效（关键关卡，不通过不往下走）**
```bash
cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py --type all
```
- 期望：`{"ok": true, "type": "all", "items": [...]}`
- **任一钥匙 `ok:false` → 不启动 demo**，回到 §5 对应那把重新收集（按 §5.5 错误码表提示用户），验证通过了才继续。
- 没有真实且有效的三把钥匙，demo 起来也无法真正翻译——所以这一步必须真的通过，不能跳过。

**Step 3：安装后收尾检查**
```bash
cd "$SKILL_ROOT" && python3 scripts/post-install-patch.py
```
预期返回 `{"ok": true, ...}`（确保 .env 存在且权限 600，能力包声明的模块文件齐全）。

**Step 4：部署到独立目录并构建前端（拷贝源码到 Demo 目录，在 Demo 内 npm install + build）**
```bash
cd "$SKILL_ROOT" && bash scripts/deploy-demo.sh "$PROJECT_ROOT"
```
预期输出 `DEPLOY_OK: <demo_dir>`。脚本会自动检查 Node.js/npm 环境，拷贝后端源码 + 前端源码 + .env 到 Demo 目录，然后在 Demo 目录内执行 `npm install && npm run build`。Skill 目录不产生任何构建产物。
部署后 `$PROJECT_ROOT/ai-interpreter-demo/` 目录结构：
```
ai-interpreter-demo/
├── capabilities/          # 含 .env（三把钥匙）
├── scenarios/meeting-interpreter/
│   ├── backend/           # 后端代码 + start.sh
│   └── ui/                # 前端源码 + dist（构建产物）+ node_modules
```
所有运行时依赖都在这个独立目录里，不依赖 Skill 文件夹。

**Step 5：启动后端（从 Demo 目录启动，后端会自动托管同目录下的前端 dist）**
```bash
cd "$PROJECT_ROOT/ai-interpreter-demo/scenarios/meeting-interpreter/backend" && nohup bash start.sh > /tmp/meeting-interpreter-backend.log 2>&1 &
sleep 8 && curl -k -sS https://localhost:8020/api/v1/health
```
首次启动要建 venv + 装后端 Python 依赖（含 `tencentcloud-sdk-python`），通常 30-60 秒；若健康检查失败，`sleep 25` 后重试；仍失败查看 `tail -80 /tmp/meeting-interpreter-backend.log`。
预期 health 返回 `{"status": "ok", ...}`（三把钥匙都绿）——如果这里显示 `missing_credentials`，说明 .env 没配好，回到 Step 1。

**Step 6：验证前端能正常打开（避免浏览器白屏）**
```bash
curl -k -sS https://localhost:8020/ | head -5
curl -k -sS -o /dev/null -w "JS HTTP %{http_code}, size=%{size_download}\n" https://localhost:8020/assets/$(ls "$PROJECT_ROOT/ai-interpreter-demo/scenarios/meeting-interpreter/ui/dist/assets/"*.js | head -1 | xargs basename)
curl -k -sS -o /dev/null -w "CSS HTTP %{http_code}, size=%{size_download}\n" https://localhost:8020/assets/$(ls "$PROJECT_ROOT/ai-interpreter-demo/scenarios/meeting-interpreter/ui/dist/assets/"*.css | head -1 | xargs basename)
```
预期：HTML 200 + JS 200（10MB左右）+ CSS 200（500KB左右）。如果任何一项返回 503/HTML "前端资源缺失" 页面，说明部署目录被损坏——重新执行 Step 4 即可。

**Step 7：输出访问入口**

> 全部搭好了！打开浏览器访问：

| 页面 | 地址 | 说明 |
|---|---|---|
| 会议室 + AI 翻译 | https://localhost:8020 | **主入口**（后端会一起托管构建的前端，浏览器打开这里就行） |
| 后端 API 自检 | https://localhost:8020/api/v1/health | 三把钥匙连通状态 |
| API 文档 | https://localhost:8020/docs | FastAPI Swagger |

```
体验建议：
  · 建房进房后，点工具栏里的 AI 翻译按钮（仅主持人可点）→ 选语言对 → 开启
  · 参会人说话，会看到实时字幕 + 译文播报
  · 打开转写面板看双语对照记录
```

> 说明：AI 翻译按钮"仅主持人可操作"是本 demo 的产品设计（控制云服务调用开销）。如果你是要把这套能力接进自己已有的系统，请回到开头选"接入我已有的系统"路径。

---

### 6.3 启动后：输出进阶自定义提示（被动模式）

> **核心规则**：Demo 跑起来后，**只输出下面的纯文本提示——绝不主动触发 `ask_followup_question`**。等用户自己表达了对应意图，再按 §6.4 / §6.5 / §6.6 的指引去响应。这样不会打断刚搭完的用户的体验，也不强迫他们进入不需要的配置。

Path A 成功后，在 Step 7 的输出之后追加这段固定文案（按 `interaction_lang` 选用对应版本）：

**中文版**：
```
Demo 已经跑起来了！现在用的是默认的语音模型和 3 组语言对，你可以直接在会议室里开始体验实时翻译。

如果后续想做进阶自定义，随时告诉我就行——现在不用决定：

  1. 更换 STT / LLM / TTS 模型
     把翻译引擎换成其他模型组合，比如换 DeepSeek 做翻译、换第三方 TTS 音色。
     → 跟我说"我想更换模型配置"

  2. 支持更多语言对
     除了默认的中英/中粤/英粤之外，想加入法语、日语、韩语等其他语种的翻译方向。
     → 跟我说"我想添加更多语言对"

  3. 定制会议室 UI
     调整颜色、布局、Logo，或改掉工具栏/转写面板的交互细节，让它更贴合你的品牌。
     → 跟我说"我想自定义前端界面"
```

**English version**:
```
Demo is up and running! It uses the default voice models and 3 language pairs — you can start experiencing real-time interpretation in the meeting room right away.

If you want advanced customization later, just tell me — no need to decide now:

  1. Switch STT / LLM / TTS models
     Replace the translation engines with other model combos — e.g. use DeepSeek for translation or switch to a third-party TTS voice.
     → Tell me "I want to switch model config"

  2. Support more language pairs
     Beyond the default zh-en / zh-yue / en-yue, add French, Japanese, Korean and other translation directions.
     → Tell me "I want to add more language pairs"

  3. Customize the meeting room UI
     Adjust colors, layout, logo, or modify the toolbar / transcription panel interactions to match your brand.
     → Tell me "I want to customize the frontend UI"
```

---

### 6.4 更换模型配置（仅在用户触发后执行）

**触发意图**：用户说"更换模型配置" / "换模型" / "切换 STT" / "换 TTS 音色" / "switch model config" 等。

**触发后**，告知用户配置入口并给出指引：

> 好，当前 Demo 使用的模型配置都在 `.env` 里，我帮你说明怎么改：
>
> **更换 LLM（翻译大脑）**：
> 编辑 `ai-interpreter-demo/capabilities/conversation-core/.env`：
> - `LLM_MODEL`：从当前账号可用的模型列表中选择支持 OpenAI 兼容聊天接口及流式输出的模型，填写准确的模型 ID。
> - `LLM_API_KEY`：在本地填写同一服务商的密钥，不要将密钥发到聊天中。
> - `LLM_API_URL`：核对服务商的完整聊天接口地址。例如，Google 的 [OpenAI 兼容接口](https://ai.google.dev/gemini-api/docs/openai) 为 `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`。
> - 改完重启后端生效：`cd ai-interpreter-demo/scenarios/meeting-interpreter/backend && bash start.sh`
>
> **更换 TTS 音色**：
> 编辑 `ai-interpreter-demo/capabilities/realtime-translation/src/modes.py`，把目标 TTS `voice_id` 换成你想要的音色。
> 支持的内置音色列表和第三方 TTS 配置参数见 [TTS 文档](https://trtc.io/document/68340?product=conversationalai)。
> 改完后重新部署一次：`cd "$SKILL_ROOT" && bash scripts/deploy-demo.sh "$PROJECT_ROOT"`（保留 .env 不变）
>
> **更换 STT 语种引擎**：
> 同样在 `modes.py` 里改 `stt_lang` 字段。当 `engine_model_type=bigmodel` 时，支持 30 种语种（见 [STT 文档](https://trtc.io/document/69592?product=conversationalai)）。
> 改完同样重新部署生效。

**如果用户说"不知道怎么选"**：读取 `.env` 当前值，将 README 中"进阶：自定义 TRTC Conversational AI"章节的文档链接给用户参考。

---

### 6.5 添加更多语言对（仅在用户触发后执行）

**触发意图**：用户说"添加更多语言对" / "支持法语翻译" / "加日语" / "add more language pairs" 等。

**触发后**，告知用户语言对配置方式：

> 好，添加新语言对需要两步：
>
> **Step 1：在 `modes.py` 里新增一个条目**
> 编辑 `ai-interpreter-demo/capabilities/realtime-translation/src/modes.py`，在 `MODE_CONFIG` 字典里追加新区块：
> ```python
> "zh-ja": {
>     "from_lang": "Chinese",
>     "to_lang": "Japanese",
>     "stt_lang": "zh",
>     "tts_voice_id": "v-female-p9Xy7Q1L",  # 参考 TTS 文档选合适的音色
>     "system_prompt": "You are a real-time interpreter. Detect whether input is Chinese or Japanese and translate to the other language. Output only the translation, no greetings or explanations.",
> }
> ```
>
> **Step 2：重新部署让改动生效**
> ```bash
> cd "$SKILL_ROOT" && bash scripts/deploy-demo.sh "$PROJECT_ROOT"
> ```
> 这会保留现有的 `.env` 密钥配置，只更新代码。部署完重启后端即可。

> **注意**：
> - TTS 音色 ID 需从 [TTS 文档](https://trtc.io/document/68340?product=conversationalai) 查询；不支持的语言（没有对应 TTS 音色）可切换第三方 TTS 模型
> - STT 支持的语种见 [STT 文档](https://trtc.io/document/69592?product=conversationalai)（`bigmodel` 模式支持 30 种语种）
> - 如果需要我们帮忙推荐模型组合，可填写 [联系表单](https://trtc.io/contact) 留资，技术团队会主动联系

---

### 6.6 自定义前端 UI（仅在用户触发后执行）

**触发意图**：用户说"自定义前端界面" / "改会议室 UI" / "改颜色/布局/Logo" / "customize frontend" 等。

**触发后**，指引用户修改方向：

> 好，前端代码在 `ai-interpreter-demo/scenarios/meeting-interpreter/ui/` 下，是标准的 Vue3 + Vite + Tailwind CSS 项目。你可以这样上手：
>
> **快速改外观（不改逻辑）**：
> - **颜色/主题**：编辑 `ui/tailwind.config.js` 或 `ui/src/style.css`，替换颜色变量
> - **Logo/品牌**：在 `ui/src/components/conference/TopBar.vue` 中替换 Logo 图片或文字
> - **文案**：所有界面文字直接在各 `.vue` 组件中修改
>
> **改交互逻辑**：
> - **工具栏**：编辑 `ui/src/components/conference/Toolbar.vue`（AI 翻译按钮、语言对选择器）
> - **转写面板**：编辑 `ui/src/components/conference/TranscriptPanel.vue`（双语对照视图）
> - **字幕样式**：编辑 `ui/src/components/conference/ChatPanel.vue`（实时气泡）
>
> **本地开发 & 预览**：
> ```bash
> cd ai-interpreter-demo/scenarios/meeting-interpreter/ui
> npm run dev
> ```
> 这会启动 Vite dev server（默认 http://localhost:5173），改代码实时热更新。
>
> **确认没问题后构建**：
> ```bash
> cd ai-interpreter-demo/scenarios/meeting-interpreter/ui
> npm run build
> ```
> 构建产物会更新到 `ui/dist/`，后端会自动托管最新版本。

> **注意**：`silent-listener.ts` 和 `subtitle-parser.ts` 是框架无关的能力片段，不建议手改——它们对接 TRTC 底层消息协议，改动可能导致字幕/转写失效。

---

### 6.7 禁止事项

- ❌ 用裸相对路径调用脚本（必须 `cd "$SKILL_ROOT"` 或用绝对路径）
- ❌ 跳过 Step 1 的 .env 检查
- ❌ 把任何密钥当命令行参数传给脚本
- ❌ 修改 `capabilities/*/src/` 下骨架层代码去"抢时间"，应该通过场景层 `scenarios/meeting-interpreter` 做 glue
- ❌ 执行 `git commit` / `git push`（除非用户明确要求）
- ❌ 在聊天回复里回显完整密钥内容

---

## 7. Path B：集成到我的系统（只给后端能力，不生成 UI）

> 用户在 §4 选了 B。**关键定位**：把 AI 实时翻译的**后端能力**接进用户的**现有项目**（`PROJECT_ROOT`），
> **不生成任何前端 UI，但生成完整的 API 集成代码**。

> AI 引导话术（大白话，小白友好）：
> 好，那我把 AI 实时翻译的能力接进你现在的系统里。这条路我不会生成任何网页界面——界面还是用你自己的，
> 我只把"翻译大脑"这部分能力给你，再配一份现成的对接代码，你的开发同学照着接就行。
>
> 接下来分几步走，很简单：
> 1. 先跟你一起配好 3 把钥匙（跟快速开始那条路一样）；
> 2. 我验证这 3 把钥匙都能用；
> 3. 把翻译后端跑起来，确认它真的能翻译；
> 4. 按你的项目技术栈，生成一份对接示例代码交给你。
>
> 先从配钥匙开始。

### 7.1 三把钥匙配置 + 验证（和 Path A 完全一样，先配再验）

```bash
test -f "$SKILL_ROOT/capabilities/conversation-core/.env" && echo OK || echo MISSING
```
MISSING → 走 §5 配置（翻译能力硬依赖三把钥匙，全部必填）。

配完后**必须验证全部通过再往下走**：
```bash
cd "$SKILL_ROOT" && python3 scripts/verify-credentials.py --type all
```
期望 `{"ok": true, ...}`；任一 `ok:false` → 回 §5 重配那把，验证通过才继续。

### 7.2 确认集成目标（PROJECT_ROOT + 技术栈）

1. 确认 `PROJECT_ROOT`（默认当前工作区根目录；如果用户项目在子目录，让其指定）
2. 自动检测技术栈：
   ```bash
   cd "$SKILL_ROOT" && python3 scripts/add-capability.py --list
   ```

### 7.3 把翻译后端跑起来并验证（无 UI，接口层验证）

```bash
cd "$SKILL_ROOT" && nohup bash start.sh > /tmp/trtc-interpreter-start.log 2>&1 &
sleep 8 && curl -sS http://localhost:8020/api/v1/health
```
期望：health 返回 `status: ok`，三把钥匙（tencent_cloud / trtc / llm）全绿。
再确认翻译能力路由挂载正常：
```bash
curl -sS "http://localhost:8020/api/v1/meeting/session/state?room_id=smoke_test"
```
返回 `{"active": false, ...}` 即说明能力路由已就绪。

### 7.4 生成对接示例代码交付给用户

```bash
cd "$SKILL_ROOT" && python3 scripts/add-capability.py realtime-translation meeting-ops \
    --target-project "$PROJECT_ROOT" --apply
```

产出落在 `$PROJECT_ROOT/ai-interpreter-integration/`：
- `frontend/silent-listener.ts` + `frontend/subtitle-parser.ts`（框架无关的前端片段：进房收字幕 + 解析双语转写）
- `backend/fastapi_reverse_proxy.py`（若检测到 Python 后端；含一个必须由用户实现的权限校验占位函数）
- 若识别不出技术栈，输出 `auto_adapters/integration_templates/generic-rest-api.md` 路径，引导用户按 REST API 手动接入

**必须主动向用户说明的一件事**（大白话）：
> 有个地方需要你自己接一下：触发翻译这个动作，涉及真实的云服务调用（要花钱的），所以"谁有权限开翻译"
> 这件事应该由你自己系统来判断——比如是不是房间的管理员。我给的示例代码里留了一个位置，你把你系统里
> 判断权限的逻辑填进去就行。具体在 `auto_adapters/integration_templates/room-owner-authz-note.md` 里有说明和示例。

### 7.5 最终交付清单

> AI 话术：搞定！这是交给你的东西：
>
> - 一份后端 API 文档（浏览器打开 `http://localhost:8020/docs` 就能看）
> - 一套对接示例代码，放在你项目的 `ai-interpreter-integration/` 目录里
> - 一份权限校验的接入说明（那个需要你自己填的地方）
>
> 接下来交给你的开发同学：照着示例代码把翻译能力接进你的系统，把留空的权限判断补上，
> 再把前端片段接到你自己会议室/直播间的 SDK 上收字幕就行。有问题随时回来找我。

### 7.6 禁止事项（Path B）

- ❌ 生成任何前端 UI（那是 Path A 专属）
- ❌ 用裸相对路径调用脚本
- ❌ 帮用户实现真实的权限校验逻辑（只给占位函数 + 说明，用户自己接自己的鉴权体系）
- ❌ 修改 `capabilities/*/src/` 骨架/能力包代码
- ❌ 三把钥匙没验证通过就启动服务

---
