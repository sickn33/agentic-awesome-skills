# Agentic Awesome Skills 入门指南

> AAS Core 及其目录通过 GitHub Releases 分发，`aas_core` 的 npm 发布已永久停用。要搜索完整目录并预览项目技能计划，请先[准备发布版检出](https://aaskills.tech/docs/getting-started/#prepare-the-github-release-checkout)，再按[Codex 设置指南](https://aaskills.tech/docs/codex-cli-skills/)或 [Claude Code 设置指南](https://aaskills.tech/docs/claude-code-skills/)预览并批准本地 MCP 配置、验证连接、审查技能 ID 和安装预览。已知所需技能时，可使用下面的直接安装方式。
>
> `--dry-run` 只预览。将 `AAS_SOURCE` 指向已核实的源码目录，用逗号分隔的技能 ID 替换 `brainstorming`，包括所有要保留的托管技能。核对目标路径、替换项和移除项。从可信的发布记录核实完整提交 SHA，使用支持 `--commit` 的安装器加上 `--commit` 和该 SHA 再次预览。确认无误后只去掉 `--dry-run`，保持标签、SHA 和选择不变。

**新手入门？本指南将在 5 分钟内帮助您增强 AI 代理的能力。**

> **💡 安装后不知道该做什么？** 查看 [**完整使用指南**](usage.md) 获取详细说明和示例！

---

## 什么是"技能"(Skills)？

AI 代理（如 **Claude Code**、**Gemini**、**Cursor**）非常智能，但它们缺乏关于您工具的特定知识。
**技能** 是专门的操作手册（markdown 文件），用于教授您的 AI 如何完美地执行特定任务。

**类比：** 您的 AI 是一个聪明的实习生。**技能** 是使它们成为高级工程师的 SOP（标准操作程序）。

---

## 快速入门："入门包"(Starter Packs)

不要因为仓库的规模而感到恐慌。您不需要一次性安装所有内容。
我们策划了**入门包** 以帮助您立即开始使用。

您可以从 GitHub 安装所需的技能。入门包是按角色策划的列表，可帮助您选择技能（例如 Web Wizard、Hacker Pack）。

### 1. 预览并安装所选技能

**使用 GitHub 源码安装器预览**

```bash
node "$AAS_SOURCE/tools/bin/install.js" --tag v23.10.0 --skills brainstorming --dry-run
```

默认目标目录为 `~/.agents/skills`。使用 `--cursor`、`--claude`、`--gemini`、`--codex`、`--kiro`、`--antigravity` 或 `--agy` 为特定工具安装，或使用 `--path <dir>` 指定自定义位置。你也可以用 `--risk`、`--category` 和 `--tags` 缩小安装范围。运行 `node "$AAS_SOURCE/tools/bin/install.js" --tag v23.10.0 --help` 查看详细信息。

请将源码检出放在代理自动加载的技能目录之外，避免让代理一次性加载整个仓库。

### 2. 选择您的角色

找到与您角色匹配的捆绑包（参见 [bundles.md](bundles.md)）：

| 角色               | 捆绑包名称    | 内容                                        |
| :-------------------- | :------------- | :------------------------------------------------ |
| **Web 开发者**     | `Web Wizard`   | React 模式、Tailwind 精通、前端设计 |
| **安全工程师** | `Hacker Pack`  | OWASP、Metasploit、渗透测试方法论            |
| **经理 / 产品经理**      | `Product Pack` | 头脑风暴、规划、SEO、战略            |
| **所有功能**        | `Essentials`   | 清洁代码、规划、验证（基础）     |

---

## 捆绑包 vs 工作流

捆绑包和工作流解决不同的问题：

- **捆绑包** = 按角色策划的集合（选择什么）。
- **工作流** = 分步剧本（如何执行）。

首先从 [bundles.md](bundles.md) 中的捆绑包开始，然后在需要指导执行时从 [workflows.md](workflows.md) 运行工作流。

示例：

> "使用 **@antigravity-workflows** 并为我的项目想法运行 `ship-saas-mvp`。"

---

## 如何使用技能

安装后，只需自然地与您的 AI 对话。

### 示例 1：规划功能（**Essentials**）

> "使用 **@brainstorming** 帮助我设计新的登录流程。"

**发生什么：** AI 加载头脑风暴技能，向您提出结构化问题，并生成专业规范。

### 示例 2：检查代码（**Web Wizard**）

> "在此文件上运行 **@lint-and-validate** 并修复错误。"

**发生什么：** AI 遵循技能中定义的严格代码检查规则来清理您的代码。

### 示例 3：安全审计（**Hacker Pack**）

> "使用 **@api-security-best-practices** 审查我的 API 端点。"

**发生什么：** AI 根据 OWASP 标准审计您的代码。

---

## 🔌 支持的工具

| 工具            | 状态          | 路径                                                                  |
| :-------------- | :-------------- | :-------------------------------------------------------------------- |
| **Claude Code** | ✅ 完全支持 | `.claude/skills/` 或通过 `/plugin marketplace add sickn33/agentic-awesome-skills` 安装 |
| **Gemini CLI**  | ✅ 完全支持 | `.gemini/skills/`                                                     |
| **Codex CLI**   | ✅ 完全支持 | `.codex/skills/`                                                      |
| **Kiro CLI**    | ✅ 完全支持 | 全局：`~/.kiro/skills/` · 工作区：`.kiro/skills/`                |
| **Kiro IDE**    | ✅ 完全支持 | 全局：`~/.kiro/skills/` · 工作区：`.kiro/skills/`                |
| **Antigravity** | ✅ 原生支持       | 全局：`~/.agents/skills/` · 工作区：`.agent/skills/` |
| **Antigravity CLI (`agy`)** | ✅ 完全支持 | `~/.gemini/antigravity-cli/skills/` |
| **Cursor**      | ✅ 原生支持       | `.cursor/skills/`                                                     |
| **OpenCode**    | ✅ 完全支持 | `.agents/skills/`（建议用 `--risk`、`--category` 或 `--tags` 做缩小安装） |
| **AdaL CLI**    | ✅ 完全支持 | `.adal/skills/`                                                       |
| **Copilot**     | 🧪 `gh skill` 预览支持 | 使用 GitHub CLI 的 `gh skill`，并指定精确技能路径 |

> **GitHub Copilot（预览）**：`gh skill` 目前处于 preview 阶段。由于本仓库规模较大且同时包含 canonical 与 plugin 镜像，请使用精确路径，避免歧义；除非你确实要安装所有发现的副本，否则不要使用 `--all`：
>
> ```bash
> gh skill preview sickn33/agentic-awesome-skills skills/brainstorming/SKILL.md
> gh skill install sickn33/agentic-awesome-skills skills/brainstorming/SKILL.md --agent github-copilot --scope user --pin v23.10.0
> ```

---

## 信任与安全

我们对技能进行分类，以便您了解正在运行的内容。这些值直接映射到每个 `SKILL.md` 前置元数据中的 `risk:` 字段：

- ⚪ **`unknown`**：遗留或未分类内容，仍需要维护者分流。
- 🟢 **`none`**：纯文本/推理指导。
- 🔵 **`safe`**：只读或低风险操作指导。
- 🟠 **`critical`**：会改变状态或影响部署的指导。
- 🔴 **`offensive`**：渗透测试/红队指导，必须包含明确的 Authorized Use Only 警告。

添加新技能时，高风险指导会在发布前通过仓库范围的 `security:docs` 扫描进行额外审查。

_查看 [技能目录](../../CATALOG.md) 获取完整列表。_

---

## FAQ

如果您更喜欢使用 Claude Code 的插件市场流程而不是复制到 `.claude/skills/`，请使用：

```text
/plugin marketplace add sickn33/agentic-awesome-skills
/plugin install agentic-awesome-skills
```

**问：我需要安装每个技能吗？**
答：您只需克隆一次整个仓库；您的 AI 仅_读取_您调用（或相关）的技能，因此保持轻量级。[bundles.md](bundles.md) 中的**入门包** 是策划的列表，帮助您发现适合您角色的正确技能——它们不会改变您的安装方式。

**问：我可以制作自己的技能吗？**
答：可以！使用 **@skill-creator** 技能来构建您自己的技能。

**问：如果 Antigravity 在 Windows 上遇到截断崩溃循环卡住怎么办？**
答：按照 [windows-truncation-recovery.md](windows-truncation-recovery.md) 中的恢复步骤操作。它说明了哪些 Antigravity 存储文件夹需要备份和清除，并包含可选的批处理助手，改编自 [issue #274](https://github.com/sickn33/agentic-awesome-skills/issues/274)。

**问：如果 Antigravity 在 Linux 或 macOS 上因太多技能激活而过载怎么办？**
答：使用 [agent-overload-recovery.md](agent-overload-recovery.md) 中的激活流程。它展示如何从克隆的仓库运行 `scripts/activate-skills.sh`，以便您可以将完整的库归档，并仅激活实时 Antigravity 目录中所需的捆绑包或技能。

**问：这是免费的吗？**
答：是的。原始代码和工具采用 MIT 许可证，原始文档/非代码编写内容采用 CC BY 4.0。参见 [../../LICENSE](../../LICENSE) 和 [../../LICENSE-CONTENT](../../LICENSE-CONTENT)。

---

## 下一步

首先需要特定工具的起点？

- [Claude Code 技能](claude-code-skills.md)
- [Cursor 技能](cursor-skills.md)
- [Codex CLI 技能](codex-cli-skills.md)
- [Gemini CLI 技能](gemini-cli-skills.md)

1. [浏览捆绑包](bundles.md)
2. [查看真实示例](../contributors/examples.md)
3. [贡献技能](../../CONTRIBUTING.md)
