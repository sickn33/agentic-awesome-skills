# 技能分类

每项技能按照主要目标归入一个英文类别，同时可以有多个技术类别。
例如，`blender-animation` 的主要类别是 *Animation & motion*，技术类别是 *Blender*。
技术中立的技能只需要主要类别。在目录中组合两种筛选条件不会重复计算技能。

## 评审和数据来源

1. 阅读技能说明、示例、限制和相关附件。根据用户希望得到的结果，从
   [英文词表](../../data/skill-categories.json) 中选择一个主要类别。
2. 记录技能明确教授或实际支持的软件、语言、平台、框架、格式或标准。
   排除偶然提及的依赖项、备选工具和署名。
3. 在维护者分支中更新[分类记录](../../data/category-overrides.json)。
   已评审的记录优先于技能文件中的建议。新技术可以仅有一项技能支持。
   先检查已有名称和别名。增加主要类别需要明确说明新的适用范围。
4. 按[维护流程](../../docs/maintainers/maintenance-cycle.md#classify-new-skills)验证分类。
   在临时检出目录中重新生成索引并逐项检查 Core 指纹。
   源代码 PR 不提交生成的目录或插件镜像。

Core 使用 `categories` 筛选主要类别，使用 `tags` 中的 `tech-blender` 等标签筛选技术。
完整说明见[英文分类指南](../../docs/maintainers/categorization-implementation.md)。
