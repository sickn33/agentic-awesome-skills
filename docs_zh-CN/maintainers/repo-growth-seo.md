# 仓库增长 SEO 剧本

> npm 发布已永久停用。请使用 [GitHub 安装指南](https://aaskills.tech/docs/getting-started/#install-and-update-without-npm)。以下安装器示例需先[准备源代码检出](https://aaskills.tech/docs/getting-started/#use-the-installer-from-a-github-checkout)。
>
> `--dry-run` 只预览。请选齐要保留的技能，核对目标路径、替换项和移除项，再按[安装指南](../users/getting-started.md)校验发布提交并安装。

本文档保持仓库的 GitHub 面向发现的文案与以 SEO 为中心的用户文档保持一致。

## 当前定位

首选定位:

> 适用于 Claude Code、Cursor、Codex CLI、Gemini CLI、Antigravity 和其他 AI 编码助手的 1,936+ 代理技能的可安装 GitHub 库。

关键框架:

- 可安装的技能库
- GitHub 优先发现
- 广泛的多工具兼容性
- 捆绑包、工作流和入门文档
- 对广度和策划评估都有用

## GitHub 关于设置

首选描述:

> 适用于 Claude Code、Cursor、Codex CLI、Gemini CLI、Antigravity 等的 1,936+ 代理技能的可安装 GitHub 库。包括安装程序 CLI、捆绑包、工作流以及官方/社区技能集合。

首选主页:

> `https://github.com/sickn33/agentic-awesome-skills`

首选社交预览:

- 使用清晰的预览图像，显示 `1,936+ 代理技能`
- 提及 Claude Code、Cursor、Codex CLI 和 Gemini CLI
- 避免在社交卡片中出现密集文本和微小徽标

首选主题:

- `antigravity`
- `antigravity-skills`
- `claude-code`
- `claude-code-skills`
- `cursor`
- `cursor-skills`
- `codex-cli`
- `codex-skills`
- `gemini-cli`
- `gemini-skills`
- `kiro`
- `ai-agents`
- `ai-agent-skills`
- `agent-skills`
- `agentic-skills`
- `developer-tools`
- `skill-library`
- `ai-workflows`
- `ai-coding`
- `mcp`

## 发布说明清单

发布版本时:

- 包含一个命名主要面向用户用例的标题，而不仅仅是内部代号
- 早期提及新支持的工具、新捆绑包和入门改进
- 链接回 `docs/users/` 中最相关的文档
- 保持第一段对从 Google 找到发布页面的人有用

建议的开篇结构:

1. 一句话发布摘要，包含工具/用例语言
2. 对新用户和回归用户重要的主要更改
3. 如果需要，链接到安装、捆绑包、工作流和相关比较页面

建议的发布模板:

```md
## [VERSION] - YYYY-MM-DD - "面向用户的标题"

> 适用于 Claude Code、Cursor、Codex CLI、Gemini CLI 和相关 AI 编码助手的可安装技能库更新。

从这里开始:

- 安装预览 `node "$AAS_SOURCE/tools/bin/install.js" --tag v23.10.0 --skills brainstorming --dry-run`
- 选择您的工具: `README.md#choose-your-tool`
- 按工具分类的最佳技能: `README.md#best-skills-by-tool`
- 捆绑包: `docs/users/bundles.md`
- 工作流: `docs/users/workflows.md`

## 新增内容

- 具有清晰用例语言的新技能
- 新捆绑包、工作流或入门文档
- 新工具支持或兼容性改进

## 改进

- 可靠性和安装程序更新
- 质量、验证或元数据更新
- 影响用户的安全或维护工作

## 谁应该关注

- Claude Code 用户
- Cursor 用户
- Codex CLI 用户
- Gemini CLI 用户

## 致谢

- 贡献者和已合并的 PR
```

## 讨论清单

建议的置顶讨论主题:

- `从这里开始：按工具分类的最佳技能`
- `适合新用户的最佳捆绑包`
- `如何在 Antigravity 和其他技能库之间选择`

讨论帖子应该:

- 链接到 `docs/users/` 中的特定工具文档
- 清楚地回答一个搜索意图
- 以单个明确的下一步结束，例如安装、star 或比较

## 内容维护规则

- 保持 README、GitHub 关于描述和特定工具用户文档在语义上保持一致。
- 通过为每个用户文档提供不同的主要意图来避免蚕食。
- 优先选择诚实的比较而不是绝对声明。
- 除非策略后来发生变化，否则不要在发现文档中使用 SEM 或付费语言。
