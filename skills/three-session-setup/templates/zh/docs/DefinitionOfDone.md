# 完成定义（Definition of Done，DoD）

> **状态：提议（未生效）。** 负责人批准后才生效（AGENTS.md 第 3 节第 1 条）。
> 起草日期：<日期>。

## 0. 规则

- 每一条都必须能用**命令或测试**检查（AGENTS.md 第 3 节第 3 条）。命令退出码（exit code）为 0 = 通过，非 0 = 不通过。
- 一个 increment 完成 = **第 1 节通用条款全部通过** + **增量清单里该 increment 列出的验收条款全部通过**。
- 开发会话按本文件自查；验收会话按本文件 + 增量清单检查，不额外加检查项。
- 某条在当前 increment 还不适用时，增量清单会写明"不适用"；没写就是适用。
- 命令都在仓库根目录、PR 分支上运行；`origin/main` 指 PR 的目标分支。

## 1. 通用条款（每个 increment 都要满足）

| # | 条款 | 检查命令 |
| --- | --- | --- |
| D1 | 依赖能按锁文件（lockfile）干净安装 | `<npm ci / pip install -r … / …>` |
| D2 | 全部自动测试通过 | `<npm test / pytest / …>` |
| D3 | 类型检查、代码检查（lint）和构建全部通过 | `<npm run check / …>` |
| D4 | PR 上的 CI 检查全部为绿（包括 `rule-files`：开发 PR 不得改规则文件） | `gh api repos/<owner>/<repo>/commits/<PR 头提交>/check-runs` 中每个 `conclusion` 都是 `success` |
| D5 | 没有提交本应被忽略的文件（密钥、`.env`、构建产物） | `test -z "$(git ls-files -ci --exclude-standard)"` |
| D6 | <项目特有，例如某个受保护目录没被改动> | `git diff --quiet origin/main...HEAD -- <路径>` |

## 2. 本文件不检查的事（靠 AGENTS.md 规则）

以下事项无法机械检查，所以不写进 DoD，但仍然必须遵守：

- 产品决策要问负责人（AGENTS.md 第 5 节）。
- 对外说法的改动要问负责人。
