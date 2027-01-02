# longbridge-hkipo-analysis

Use public disclosures for qualitative research about conventional Hong Kong equity IPOs. Do not rank offerings, suggest subscriptions, set lot sizes, refer margin products or access orders. This reference is self-contained.

## 适用范围

仅用于港股主板或 GEM 公开募股的资料核对。可分析单只新股、未来四周日历，或上市后 30 天内的已知事实。其他市场、介绍上市、SPAC、债券和已上市超过 30 天的公司超出本流程范围。公司名称不明确时先核对代码和市场。

## 核验步骤

1. 在 [披露易](https://www.hkexnews.hk/) 查阅发行人的招股书、补充公告及配发结果，记录文件日期、页码和链接。区分预计日期和已确认日期，标明香港时间。
2. 若已获授权，可用 `longbridge ipo --help` 查看本地版本可用的公开日历和详情查询，再核对金额、币种、发售价区间、实际定价、募资用途、基石投资和回拨条款。不得调用申购、持仓、订单或融资接口。
3. 单只新股分析应说明业务模式、历史报告期、营收和利润变动、募资用途、管理层以及有证据的业务与监管风险。将发行人引用的市场预测与实际业绩分开列示。
4. 新股日历按时间列出公司、代码、招股截止日、预计上市日和已披露规模。上市后分析可列明发行价和实际收盘价。若发行价大于零且口径一致，列出相对变动百分比。暗盘报价须标明平台和时间，与交易所成交价分开。
5. 对于缺失数据，标注未披露或无法核实。遇到来源冲突时核对正式修订公告，列出差异。不得用同行均值填补，不作首日价格预测、评分、申购手数建议或杠杆产品推荐。

## 输出示例

| 事项 | 状态 | 来源 | 时间 |
| --- | --- | --- | --- |
| 上市日期 | 预计或已确认 | 招股书或最新公告及页码 | 香港时间 |
| 发售价 | 区间、最终定价或未披露 | 发行人公告及链接 | 公告日期 |
| 超购倍数 | 已公布或等待公告 | 配发结果 | 抓取时间 |

结尾列出数据来源、报告期、抓取时间、未核实字段和风险说明。仅作资料核对，不构成投资建议。

## Access limits

If a command is missing, use authorized public disclosures and report the gap. If authentication or payment is required, stop that lookup. Redact error details. Never request credentials or trading permissions.

无法登录时仅使用已授权的公开资料，不申请交易权限。错误信息须先脱敏。
無法登入時僅使用已授權的公開資料，不申請交易權限。錯誤訊息須先去識別化。
