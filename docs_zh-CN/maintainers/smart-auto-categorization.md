# 新技能的分类建议

维护流程会在接收 PR 时，根据变更范围和受信任的分类词表提出建议。
检查[分类说明](categorization-implementation.md)和技能实际支持的技术。
现有条目及个人分支中的技能原文保持不变。

在维护者的源代码分支上运行以下命令。

- `npm run maintenance:categories` 预览新增和删除的技能以及需要确认的建议。
- `npm run maintenance:categories -- --write` 写入明确的分类。
- 遇到歧义时，用 `npm run --silent maintenance:categories -- --template` 生成草稿，
  在仓库外确认分类、新技术、别名和删除项，然后运行
  `npm run maintenance:categories -- --write --decisions PATH`。
- `npm run maintenance:categories -- --check` 检查完整性。发布前必须解决所有待定项。

维护命令仅修改两份分类数据文件。请遵循
[当前维护流程](../../docs/maintainers/maintenance-cycle.md#classify-new-skills)进行预览和发布检查。
