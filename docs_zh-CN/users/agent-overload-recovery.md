# 针对上下文过载和截断的 Antigravity 恢复

当 Antigravity 为当前任务加载了太多技能并开始出现截断、上下文或轨迹转换错误时，请使用本指南。

典型症状：

- 代理仅当存在大型技能文件夹时崩溃
- 错误提到截断、上下文转换或无法转换的轨迹/消息
- 问题在大型仓库或长时间运行的任务中更频繁出现

## Linux 和 macOS 快速路径

默认的 `~/.agents/skills` 可能与其他客户端共用。请先核对活动目录和后备库，把个人技能备份到这两个目录之外。

1. 完全关闭 Antigravity。
2. 打开已核实的源码目录，检查脚本和要启用的技能。
3. 使用 Node.js 22 或更高版本。先确认脚本调用 `tools/scripts/activate_skills.cjs` 并支持 `--dry-run`，旧脚本可能直接修改文件。先预览目标目录、归档位置和所选技能。

示例：

```bash
./scripts/activate-skills.sh --dry-run --clear systematic-debugging
```

如果本地技能 ID 与技能包别名相同，脚本会优先选择该技能。例如，`python-pro` 只选择一个技能。要预览完整的 Python 技能包，请运行 `./scripts/activate-skills.sh --dry-run aas-python-api-builder`。

脚本的作用：

- 确认后去掉 `--dry-run` 才会写入。脚本只向 `~/.agents/skills_library` 补充所选技能中缺少的项目。
- `--clear` 会归档整个活动目录，再启用所选技能。若要保留当前集合，请省略 `--clear` 并重新预览。
- 必须指定技能 ID 或捆绑包名称。找不到技能时，脚本会在归档或复制前停止。

可选的环境覆盖：

```bash
AG_BASE_DIR=/custom/antigravity ./scripts/activate-skills.sh --dry-run --clear Essentials
AG_REPO_SKILLS_DIR=/path/to/repo/skills ./scripts/activate-skills.sh --dry-run brainstorming
```

## Windows 恢复

如果 Antigravity 在 Windows 上陷入重启循环，请使用 Windows 特定的恢复指南：

- [windows-truncation-recovery.md](windows-truncation-recovery.md)

该指南涵盖了当主机不断重新打开相同损坏会话时所需的浏览器/应用存储清理。

## 预防提示

- 从包中的 3-5 个技能开始，而不是一次暴露整个库
- 在打开非常大的仓库之前使用包激活
- 保持特定于角色的栈活动，归档其余部分
- 如果主机存储了损坏的会话状态，请在恢复较小的活动集之前清除该主机状态
