# 集合内的会话与上报

本页只说明 HarmonyOS Chat 如何使用集合公共能力。业务 API 与构建步骤仍按对应 reference 执行，不新增发送器、Hook 或隐私文案。

## 身份与入口

- owner：`trtc-chat-ohos`（与 frontmatter 的 name 一致）。
- product：`chat`；platform / framework：`ohos`。HarmonyOS NEXT、OpenHarmony、鸿蒙 ArkTS 均使用该值，不写 `harmonyos` 或套用 `android`。
- 集合由相邻 Root `trtc/SKILL.md` 路由；首次集成按 Root §B 确认意图、完成 §B.2 SDKAppID 收集后进入。已有工程维护按 Root 的代码任务分支进入，保留可信会话上下文。
- SDKAppID 等待回复优先于 active / paused 恢复；已收集过时直接复用。纯 IM 概念、REST、计费、API 查询由 `trtc-chat/docs/SKILL.md` 回答，最终归因采用实际 owner，不创建集成会话。

## 共享会话

仅集合内的代码任务维护 `.trtc-session.yaml`。从当前 IDE 安装的 `trtc` 技能根目录运行工具，明确传客户工程路径：

```bash
python3 -m tools.session read --project-root "<projectRoot>" --field state_version
# 仅确认 MissingError 后创建；损坏或未知 schema 不覆盖
python3 -m tools.session create --project-root "<projectRoot>" --product chat --platform ohos
# 重新 read 得到 state_version N 后 CAS 写入；下面的 N 须替换为实际整数
python3 -m tools.session write-batch --project-root "<projectRoot>" --expected-version N \
  --updates '{"product":"chat","platform":"ohos","active_domain_skill":"trtc-chat-ohos","status":"active"}'
```

CAS 冲突重读并重试一次；仍失败保留原状态，不声称保存成功。不清空 `sdkappid`、`sdkappid_state`、凭据来源或其他任务状态，不把 session 写进技能安装目录。明确暂停时仅更新 `status=paused`；完成确认的业务范围并说明实际验证结果后更新为 `completed`。恢复代码任务时再设 `active`。

## 隐私与验证边界

仅在用户授权范围内处理必要的业务数据。不要暂存、上传或回传用户提示词、会话或应用标识用于分析。

维护者在集合根运行 `npm run test:chat-ohos`、相关上报回归及同一 tarball 的四 IDE 安装协议测试。内部测试位于顶层 `tests/trtc-chat-ohos/`，不随 Skill 安装。真实 IDE 展示、模型路由和 DevEco / hvigor 构建分别记录，不能用协议测试代替。
