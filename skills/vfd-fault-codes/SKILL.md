---
name: vfd-fault-codes
description: "VFD (variable frequency drive) fault-code lookup for 15 brands - Inovance, Siemens, ABB, Schneider, Mitsubishi, Delta, Danfoss, Fuji, Hitachi, Omron, AB PowerFlex, INVT, TECO, Sanken and more - with troubleshooting directions and reset methods, plus the source manual named on each brand section. Use when a user asks what a specific VFD alarm code means, why a drive tripped, or how to reset it. Codes whose sub-codes vary by firmware version are explicitly marked as check-the-manual rather than invented."
category: debugging
risk: safe
source: https://github.com/hsinbsj/electrical-skills/blob/30c09550052eff38c23e0708f5f8ca6516dc4513
source_repo: hsinbsj/electrical-skills
source_type: community
source_commit: 30c0955
date_added: '2026-12-31'
license: MIT
license_source: https://github.com/hsinbsj/electrical-skills/blob/30c09550052eff38c23e0708f5f8ca6516dc4513/LICENSE
compatibility: Documentation-based skill; no scripts or privileged tooling required.
  Works with any Agent Skills host (Claude Code, Codex, Cursor, Copilot, Gemini CLI).
  Safety red lines (LOTO lock-before-verify, DC bus discharge per manufacturer spec below 50 V) are part of the guidance.
metadata:
  author: hsinbsj
  version: '1.2.0'
  upstream_commit: 30c09550052eff38c23e0708f5f8ca6516dc4513
---

# 变频器品牌故障码速查

## 目的

变频器故障码**因品牌型号而异**，通用代码只能给方向。本技能把主流品牌公开手册中的高频故障码整理成表：先认品牌系列，再查代码含义，给出排查方向与复位方式，全部只列厂商公开资料，不编造含义。

## 核心原则

1. **先认品牌再查码**：同一字母码在不同品牌含义可能不同（如 `OC1` 在富士是加速过流，`OC-A` 在东元是加速过流；`OC` 在台达是过流；富士 `EF` 是对地短路，不是外部故障）；必须确认品牌与系列（面板/铭牌型号）。
2. **只列公开资料**：下表内容整理自各厂商公开手册/官方 FAQ，不保证覆盖所有型号；本地查不到的代码先按「查不到时怎么办」检索官方手册，仍查不到再明说未核实，并请用户报品牌型号。
3. **先外后内**：故障优先排查 输入电源→电机/电缆→负载→参数→变频器本体，多数报警原因在外围。
4. **安全前置**：停机查线可断电操作，涉及母线/IGBT 检测必须放电（直流母线 <50V；部分机型要求 <42V DC，以随机手册为准）后再动手，严禁带电拆机。
5. **不会就查，不猜**：本地资料未覆盖的型号、故障码、参数或判据，按「查不到时怎么办」先查官方手册或国标并标注出处；查不到就明说"未核实"。

## 何时不用

- 伺服驱动器报警——本仓库只收录了 vfd-fault-codes 一个技能；伺服报警见上游仓库 hsinbsj/electrical-skills 的 servo-motion-troubleshooting
- 无品牌型号的通用排障流程——见上游仓库的 plc-vfd-troubleshooting
- 变频器选型与负荷计算——见上游仓库的 power-calculation

## 查不到时怎么办

参考资料只覆盖常见机型与高频条目。遇到里面没有的型号、故障码、参数或判据时，**不许猜**：

1. **先查本地**：在 `SKILL.md` 与 `references/` 里按品牌、系列、代码检索，命中即回答并说明出自哪个文件。
2. **本地没有再检索**：有联网能力时查官方资料——`"<品牌英文名> <系列> <代码> manual pdf"`、`"<品牌> <系列> site:<官网域名>"`，标准查 `<标准号> 条文`。官方渠道：厂商官网手册/官方 FAQ；国家标准全文公开系统 `openstd.samr.gov.cn`（不含工程建设、环保、食品安全类国标，工程建设类查住房和城乡建设部官网）；IEC 标准查 `webstore.iec.ch`。
3. **来源分级**：官网手册、官方 FAQ、标准原文可直接采用；经销商页面、论坛帖、博客只当线索，不作结论。
4. **标注出处**：写明文档名与章节或链接，没实际打开过的链接不许引用；与随机手册冲突时以随机手册为准。
5. **查不到就停**：无联网能力或查不到官方资料时，明说"该条未核实"，只给排查方向、不给代码含义的断言，并向用户要铭牌型号、手册页码或照片。

安全红线不受影响：`references/safety.md` 的 LOTO、放电、验电规则始终优先。

## 工作流程

### 定位四步

1. **认系列**：看面板/铭牌，确认品牌与系列（如 汇川 MD500 / 西门子 G120 / ABB ACS880 / 施耐德 ATV630 / 三菱 FREQROL-E700 / 台达 VFD-E）。
2. **查代码**：用下面的品牌表定位代码；表内给了"优先排查"。
3. **先查外围**：按 电源→电机电缆→负载→参数 顺序排查，机械卡阻/线缆绝缘占多数。
4. **复位**：多数故障排除后可 `STOP/RESET` 复位或断电重上电；`复位后仍反复报` 才考虑本体（驱动板/功率模块/整流/检测）。

### 抓关键判据

- **过流（OC 类）**：先看 加速/恒速/减速 哪一阶段报——加速报查加速时间/负载，恒速报查电机/机械，减速报查制动。
- **过压（OV 类）**：查母线电压，减速太快/无制动电阻/电源电压高。
- **欠压（UV/LU 类）**：查输入三相、熔断器、整流、大电机启动冲击。
- **过热（OH/FIN 类）**：风扇、风道、环境温度、载波频率。
- **接地（GF/EF 类）**：电机/电缆绝缘，用兆欧表摇测，别上来就怀疑变频器。
- **通讯（CE/CF/COM 类）**：485 A/B、终端电阻（标准 TIA/EIA-485-A：仅两端各 1 只 120Ω）、站号波特率、屏蔽接地。

## 品牌故障码总览（15 品牌）

> 详细排查表已移至 `references/vfd-fault-codes.md`（渐进披露：正文只留定位，按需读详表；各品牌小节标题已标手册名与章节）。查码顺序：认品牌系列 → 下表定码制 → 读 references 对应品牌表。

| 品牌 | 码制 | 高频码示例 |
|---|---|---|
| 汇川 MD500 | Err01~Err62 | Err02/03/04 加速/减速/恒速过流；Err05/06/07 加速/减速/恒速过压；Err14 模块过热；Err23 对地短路（Err01 为逆变单元保护，子码以手册为准） |
| 西门子 G120/MM440（G120X/XA 另码族） | F0001~F0051 / F3000x | F0001 过流 / F0002 过压 / F0020 缺相 / F0021 接地 / F0022 功率组件故障（G120X 用 F30001 过流） |
| ABB ACS580/880（数字码）/ ACS550/355（F 码） | 两套码系 | ACS880：2310 过流 / 3210 过压 / 2340 短路 / 2330 接地漏电；ACS550/355：F0001 过流 / F0004 输出短路 / F0016 接地 |
| 施耐德 ATV | 字母码 | OCF 过流 / USF 欠压 / OHF 过热 / SCF 短路 |
| 三菱 FREQROL | E.xx | E.OC1 加速过流 / E.OV3 减速过压 / E.UVT 欠压 |
| 台达 VFD-M / VFD-E | 字母码 | OC 过流 / oCA·ocd·ocn 分阶段过流 / OV 过压 / LU(Lv) 欠压 / PHL 电源欠相 / GFF 对地短路（OL=150% 60s） |
| 英威腾 GD20 | OUt/OC/OV 数字码 | OC1 加速过流 / OV2 减速过压 / OUt1 逆变单元 U 相保护（不是 Err 码） |
| 东元 N3 | 带连字符字母码 | OC-A 加速 / OC-D 减速 / OC-C 定速过流 / OV-C 过压 |
| 森兰 SB200 | Er.xx 码 | Er.ocA 加速过流 / Er.oud 减速过压 / Er.dcL 运行欠压 |
| AB PowerFlex 523/525 与 753/755 | F 数字码（两套编号，部分同号不同义） | 525：F5 过压 / F7 电机过载 / F13 接地 / F38 U 相对地；755：F9 晶体管过温 / F55 控制板过温 / F38~F40 对地 / F41~F43 相间 |
| 丹佛斯 FC51 / FC301·FC302 | Alarm 数字码（两套，FC302 码更多） | FC51：Alarm 4 缺相 / 13 过流 / 14 接地；FC302 另有 Alarm 5·6 母线高/低、34 现场总线、50~58 AMA |
| 富士 FRENIC | 字母码 | OC1 加速 / OC2 减速 / OC3 恒速过流；EF 对地短路；OH2 外部报警 |
| 日立 WJ200/SJ-P1 | E 数字码 | E01 恒速过流 / E02 减速过流 / E03 加速过流 / E07 过压 |
| 欧姆龙 3G3MX2 | E 数字码+子码 | E01 恒速过流 / E03 加速过流 / E07 过压（.□ 为阶段子码） |
| 三垦 VM06 | 带阶段字母码 | oCA 加速过流 / oCd 减速过流 / ouA 过压 / LuA 欠压 / oH 过热 |

## 通用判据 / 技巧

- **先问三件事**：什么品牌型号 / 什么时候报（上电/加速/恒速/减速）/ 有没有反复复位。有了这三样再查表，命中率高得多。
- **绝缘判据**：相间电阻是导通电阻（欧姆级），不用 MΩ 判；绝缘指对地——**先断开电机/电缆与变频器的连接**再摇测（防损坏驱动器），500V 兆欧表，验收限值以电机手册为准（如 ABB 指定条件 >100MΩ），现场经验 <5MΩ 有风险。
- **过流三态定位**：加速报 → 加速时间/转矩提升；恒速报 → 负载与电机；减速报 → 制动与减速时间。
- **电压判据（380V 系统）**：供电电压偏差按 GB/T 12325 为 ±7%（353~407V），变频器允许的输入波动常见 ±10%，以铭牌为准；母线欠压/过压跳闸阈随品牌与电压等级而异，400V 级机型常见欠压约 400V 级、过压约 800~820V 级（如施耐德 ATV630 为 820V），一律以随机手册为准。
- **复位方式**：面板 STOP/RESET 复位；断电重上电；故障自动复位参数（如施耐德 Atr 等，参数名因品牌而异）。**自动复位有自动重启风险**：运行命令仍在时故障消失即重启，启用前必须确认机器与人身安全条件（施耐德官方 FA173390 明确此风险）。**反复复位故障不消失** → 别硬复位，先查外围再考虑送修。

## 输出格式

- **品牌系列确认**一句话（例：汇川 MD500，Err02 加速过流）
- **排查步骤**（编号，标注 断电可做/需仪表/需持证）
- **优先排查项**（按概率排序）
- **复位方式** + 安全提醒（断电/放电）

## 参考资料

- `references/safety.md` — 安全红线与变频器直流母线放电要求（必读）
- `references/vfd-fault-codes.md` — 各品牌故障码表详细版与排查要点
- 公开手册链接（仅作溯源，内容已整理）：
  - 汇川：MD500 用户手册（官方 PDF）、MD500E-HP 简易手册
  - 西门子：G120 官方 FAQ / 维修页面汇总
  - ABB：ACS580/880 故障码表（官方及售后资料）
  - 施耐德：ATV320 报警代码表 / 官方 FAQ（OPF2、SOF 等）
  - 三菱：FREQROL 官方 FAQ（E.UVT/E.OC1 等）、FR-D700/FR-E700 手册
  - 台达：VFD-E 官方 FAQ、VFD-M 故障代码表
  - 英威腾：Goodrive20 系列用户手册 V2.7（6.2.3 故障代码表）
  - 东元：TECO N3 使用说明书（异常显示章节）
  - 森兰：SB200 用户手册第 7 章（Er.xx 故障表）
  - AB：PowerFlex 520 系列用户手册 Fault Code 章节；PowerFlex 750 系列编程手册 750-PM001N 故障表（Rockwell 公开资料）
  - 丹佛斯：FC51 Operating Guide 第 6 章；FC301/FC302 设计指南 Alarm List（Danfoss 公开中文版）
  - 富士：FRENIC-MEGA/VP 使用说明书（保护动作章节）
  - 日立：WJ200 Instruction Manual（E01~E83 保护动作显示）
  - 欧姆龙：3G3MX2 用户手册第 7 章 + 官网 FAQ（E 码与 .□ 子码）
  - 三垦：SAMCO vm06 使用说明书 8-4 警报状态（oCA/ouA/LuA 等）
