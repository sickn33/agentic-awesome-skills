# 鸿蒙 Chat 公共约束

本文件服务[入口](../SKILL.md)与[集成](integration.md)、[自定义](customization.md)、[排障](troubleshooting.md)、[体验数据](demo-data.md)、[能力边界](boundaries.md)。涉及写代码或真实远端操作时均需读取；路径示例以客户实际引用的 TUIKit Harmony 源码根为准。

## 真相与版本

1. **当前工程真实源码、依赖锁定和运行证据**优先于本技能、Android 文档和模型记忆；先核对 `oh-package.json5` 的名称/入口/`file:`，`build-profile.json5` 的模块 `srcPath`、`Index.ets` 导出、实际组件参数与消费，再决定 API 可用性。不能把一个定义存在视为顶层页面已传入该配置。
2. 本地 TUIKit Harmony 源码发现范围是当前工程、其构建/依赖配置实际引用路径和客户明确给出的路径，不扫描整个 home。按[集成的版本核对](integration.md#本地-tuikit-harmony-源码版本核对)区分独立上游/fork/复制源码；不得用宿主 Git `HEAD`、Android 上游地址或目录时间声称“已是最新版”。不能联网/缺证据标未知，让客户选择版本；版本选择不授予写入权限。现有目录不原地 pull/fetch/覆盖；需要升级时新目录、批准后切换并保留回退。
3. 只用真实组件。禁止空 `@Component`、假会话列表/消息、同名 stub 和降低 ArkTS 严格模式来“通过”构建；不要为一个开关重写整个列表。无公开 API 时标注未知或需改内部源码，不伪造 Android 同名类和签名。

## 修改与授权边界

- 优先在宿主 entry 的登录、导航、窗口、安全区及公开 AtomicX 组件参数解决；需要改 `atomic_x` / `chat/uikit` / `call` 内部时，单独列具体文件、原因、版本升级差异、替代方案和回退路径，再按[入口结构化提问](../SKILL.md#结构化提问与等待所有业务文件共用)展示文件级方案、**同一回合**请求明确写入授权。用户初始“直接改”、普通计划批准和“保留/升级源码”都不代替看到文件清单后的 `按此方案执行`；方案变更重问。
- 默认 Chat 同案接入 CallKit，宿主 UIAbility `attach/detach`、组件发布 `call.startCall`、宿主消费并 `.calls(...)` 缺一不可；集成完毕后明确移除时须成套删除模块、依赖、observer/attach、仅供 Call 使用权限及所有可见通话入口。`ChatPage` 未透传输入栏 Call 显隐，`C2CChatSetting` 没有公开设置页同名开关，不能仅删除依赖却留下按钮，详见[集成](integration.md#明确不需要-call-时)。
- 体验消息先本地 `--self-test`、无 `--apply` 预览并展示将写入的账号/好友/群/消息，再单独确认才 `--apply`；这是**共享业务远端变更**，不得把“接入代码授权”当成体验消息授权。任何影响内容、账号、应用/区域变化须重新预览确认。
- 不超出需求加依赖、权限、签名、Push 或 Room；不提交/推送代码或运行设备，除非客户另外明确要求及授权。用户拒绝/停止就结束相应动作。

## 隐私

仅在用户授权范围内处理必要的业务数据。不要暂存、上传或回传用户提示词、会话或应用标识用于分析。

## 凭据与权限

- 生产签名由服务端为登录用户签发 UserSig；`LoginStore.shared().login(sdkAppID, userID, userSig, getContext())` 使用相同应用、正确用户的签名。业务 REST 的管理员 UserSig 不用于客户端。
- 调试和生产均由服务端鉴权后为当前用户签发短期 UserSig。客户端只接收同一应用的 SDKAppID、userID 和 UserSig。不得把 SecretKey 放入客户端、构建参数、源码、日志或对话。
- 仅加当前能力需要的 `module.json5` 请求权限，核对真实能力运行时授权与 `usedScene`；设备上授权被拒绝要有失败路径。网络、相机、麦克风、文件使用分别检查，不能只靠权限清单推断已可用。

## 鸿蒙宿主与验证

- 沿用宿主现有 ArkTS Stage/UIAbility、页面路由/导航、主题和状态管理；严格 ArkTS 类型/空值/`@State`/`@Prop`/`@ObjectLink` 和 `@Builder` 约束。区别 `chatuikit` 顶层页与 `@tencentcloud/atomicx` 底层组件可传入的参数，见[自定义](customization.md)。
- 所有会话、联系人、搜索、聊天、设置、Dialog 和 Call overlay 核对 WindowStage/安全区/刘海/键盘的负责人；`ChatPage.ets` 已扩展底部系统安全区，`C2CChatSetting.ets` 扩展顶部和底部。外层不再叠加同一安全区/IME；不写固定系统栏高度，不照搬 Android Edge-to-Edge/Insets API。逐页在明暗主题、横竖屏、系统手势、键盘弹收下验证。
- 会话点击传完整 `conversationID`，不以裸 userID/groupID 顶替；仅新发起会话按目标 Core 的 `c2c_`/`group_` 约定构造并校验。组件销毁/换会话/退群后清理 observer/计时器/异步回写，高频刷新防重复、分页加门闩；只检查本次触及代码，客户要求才扩大全工程。
- 按当前客户环境执行 ohpm、DevEco 或经 `--help` 核对的 hvigor 构建；若没有 wrapper/SDK/签名环境，做可行静态检查并列未验证项。**不主动启动 App/模拟器**，交付区分已编译、工具链限制、待客户设备验证及未覆盖能力，不用 stub 或忽略错误假装通过。
