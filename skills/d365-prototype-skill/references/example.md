# Representative example: a customer workspace prototype

This example is intentionally small enough to read end to end, but exercises every major renderer feature: sitemap and areas, dashboards, list views, a main form with sections, a subgrid, a timeline, a business process flow, a custom dialog, a build-time `rules` guard, a runtime `uiRules` rule, and a second entity.

Display text (field labels, options, sample rows, button labels) is written in Simplified Chinese so the prototype stays single-language with the renderer's Chinese chrome at the pinned commit. Explanations in this document are English. The config format is described in [config.md](config.md).

## 1. Project layout

```text
customer-prototype/
├── EntityFields.xlsx
└── config.json
```

The easiest way to reproduce it is to copy the workbook shipped in the pinned checkout:

```text
examples/客户关系/实体字段表.xlsx  →  customer-prototype/EntityFields.xlsx
```

That workbook already contains the `Account` and `Contacts` sheets used below. To create the workbook from scratch, add one sheet per entity with the 12-column header from [config.md](config.md#field-table-xlsx) and paste the rows in section 2.

## 2. Field table rows

`Account` sheet:

| schemaname | displayname | datatype | optionlist | lookupto | requiredlevel | precision |
| --- | --- | --- | --- | --- | --- | --- |
| `name` | 客户名称 | `string` | | | `ApplicationRequired` | |
| `new_parentaccount` | 关联母公司 | `lookup` | | `account` | `None` | |
| `new_geography` | 归属地域 | `picklist` | `1=中国;2=亚太;3=欧洲;4=北美;5=其他` | | `None` | |
| `new_customertype` | 客户类型 | `picklist` | `1=企业;2=个人;3=政府` | | `None` | |
| `statuscode` | 状态 | `picklist` | `1=活动;2=非活动` | | `None` | |
| `new_employeecount` | 员工人数 | `int` | | | `None` | `0` |
| `new_targetmargin` | 预期年毛利率 (%) | `decimal` | | | `None` | `2` |
| `new_terminalscale` | 终端规模 (元) | `money` | | | `None` | `2` |
| `new_creditlimit` | 信用额度 (元) | `money` | | | `None` | `2` |
| `new_credithold` | 信用冻结 | `bool` | | | `None` | |
| `new_vip` | VIP 客户 | `bool` | | | `None` | |
| `new_customerclass` | 客户分类 | `picklist` | `1=S级;2=A级;3=B+级;4=B级;5=C级;6=F级` | | `None` | |
| `new_notes` | 备注 | `memo` | | | `None` | |

`Contacts` sheet:

| schemaname | displayname | datatype | optionlist | lookupto | requiredlevel | precision |
| --- | --- | --- | --- | --- | --- | --- |
| `new_fullname` | 姓名 | `string` | | | `ApplicationRequired` | |
| `new_company` | 公司 | `lookup` | | `account` | `None` | |
| `new_jobtitle` | 角色 | `string` | | | `None` | |
| `new_mobilephone` | 手机 | `string` | | | `None` | |
| `new_email` | 邮件 | `string` | | | `None` | |
| `new_primarycontact` | 主联系人 | `bool` | | | `None` | |

Leave `decription`, `isglobal`, `maxlength`, `minvalue` and `maxvalue` empty for these rows. (The `decription` header spelling is the upstream template's spelling and is matched literally.) Lookup targets are resolved case-insensitively against the entity key, the sheet name or the entity's `aliases`, so the `account` values below resolve to the `Account` sheet; writing `Account` works identically.

## 3. config.json

```json
{
  "app": { "name": "客户关系管理原型", "file": "prototype.html" },
  "fields": "EntityFields.xlsx",
  "areas": [
    { "key": "sales", "label": "销售", "badge": "XS",
      "groups": [
        { "title": "总览", "items": ["view-dashboard"] },
        { "title": "客户与联系人", "items": ["view-accounts", "view-contacts"] }
      ] }
  ],
  "dashboards": [
    { "id": "view-dashboard", "label": "销售仪表板", "icon": "dashboard", "cols": 2,
      "cards": [
        { "type": "stat", "span": 1, "label": "客户总数", "count": "accounts" },
        { "type": "pie", "span": 1, "title": "客户地域分布",
          "entity": "accounts", "groupBy": "new_geography" },
        { "type": "stat", "span": 1, "label": "终端规模合计",
          "sum": { "entity": "accounts", "field": "new_terminalscale" } },
        { "type": "bar", "span": 1, "title": "客户类型分布",
          "entity": "accounts", "groupBy": "new_customertype" }
      ] }
  ],
  "entities": {
    "accounts": {
      "sheet": "Account", "label": "客户", "primary": "name",
      "activities": true, "icon": "building",
      "list": {
        "name": "我的活跃客户",
        "columns": ["name", "new_geography", "new_customertype", "new_terminalscale", "statuscode"],
        "rows": [
          { "name": "仙乐健康科技股份有限公司", "new_geography": "中国", "new_customertype": "企业", "new_terminalscale": "50000000", "statuscode": "活动", "new_employeecount": "1200", "new_targetmargin": "24", "new_creditlimit": "2000000", "new_credithold": "否", "new_vip": "是", "new_customerclass": "S级", "new_notes": "全球三大生产基地，ODM 为主，2026 年起转向自有品牌。" },
          { "name": "仙乐健康（香港）控股有限公司", "new_geography": "中国", "new_customertype": "企业", "new_terminalscale": "68000000", "statuscode": "活动", "new_employeecount": "260", "new_customerclass": "A级" },
          { "name": "亚太营养控股有限公司", "new_geography": "亚太", "new_customertype": "企业", "new_parentaccount": "仙乐健康（香港）控股有限公司", "new_terminalscale": "18000000", "statuscode": "活动", "new_customerclass": "A级" },
          { "name": "Nordic Health GmbH", "new_geography": "欧洲", "new_customertype": "企业", "new_terminalscale": "9000000", "statuscode": "非活动", "new_customerclass": "B级" },
          { "name": "悦己营养工作室", "new_geography": "中国", "new_customertype": "个人", "new_terminalscale": "2600000", "statuscode": "活动", "new_customerclass": "C级" }
        ]
      },
      "form": {
        "record": { "name": "仙乐健康科技股份有限公司", "new_geography": "中国", "new_customertype": "企业",
                    "new_parentaccount": "仙乐健康（香港）控股有限公司",
                    "new_terminalscale": "50000000", "statuscode": "活动", "new_employeecount": "1200",
                    "new_targetmargin": "24", "new_creditlimit": "2000000", "new_credithold": "否",
                    "new_vip": "是", "new_customerclass": "S级",
                    "new_notes": "全球三大生产基地，ODM 为主，2026 年起转向自有品牌。" },
        "header": ["new_geography", "statuscode"],
        "buttons": [
          { "id": "submit-approval", "label": "提交审批", "icon": "send" },
          { "id": "edit-customerclass", "label": "分类规则", "icon": "gear", "dialog": "dialog-customerclass" }
        ],
        "rules": [
          { "when": "new_targetmargin < 25 and new_creditlimit < 3000000",
            "warn": "毛利率低于 25% 且信用额度不足 300 万，需上级审批后方可提交。",
            "disable": ["submit-approval"] }
        ],
        "uiRules": [
          { "name": "个人客户隐藏信用字段",
            "when": "new_customertype == 个人",
            "hide": { "fields": ["new_creditlimit", "new_credithold"] } }
        ],
        "bpf": {
          "name": "客户生命周期管理",
          "duration": "当前阶段已开启 4 小时",
          "activeStage": 2,
          "stages": [
            { "label": "准入评估", "fields": ["new_customertype", "new_geography"] },
            { "label": "信用评估", "fields": ["new_creditlimit", "new_credithold"] },
            { "label": "合作洽谈", "fields": ["new_targetmargin", "new_terminalscale"] }
          ]
        },
        "dialog": {
          "id": "dialog-customerclass",
          "title": "客户分类规则配置",
          "fields": ["new_customerclass", "new_targetmargin"],
          "cards": [
            { "title": "按毛利率自动分级",
              "desc": "毛利率不低于 35% 记为 S 级，25%~35% 记为 A 级，低于 15% 记为 F 级。" }
          ],
          "confirm": "保存规则",
          "confirmMsg": "客户分类规则已保存！"
        },
        "tabs": [
          { "name": "摘要", "sections": [
            { "title": "客户基本信息", "cols": 2,
              "fields": ["name", "new_geography", "new_customertype", "new_parentaccount",
                         "new_terminalscale", "new_targetmargin", "new_employeecount"] },
            { "title": "信用与状态", "cols": 2,
              "fields": ["new_creditlimit", "new_credithold", "new_vip", "new_customerclass"] },
            { "type": "subgrid", "entity": "Contacts", "title": "关键联系人",
              "parentField": "new_company",
              "columns": ["new_fullname", "new_jobtitle", "new_company", "new_email"],
              "rows": [
                { "new_fullname": "陈立信", "new_jobtitle": "采购总监", "new_company": "仙乐健康科技股份有限公司", "new_email": "chen@xianle.com", "new_mobilephone": "138-0013-8001", "new_primarycontact": "是" },
                { "new_fullname": "王珊", "new_jobtitle": "质量负责人", "new_company": "仙乐健康科技股份有限公司", "new_email": "wang@xianle.com", "new_mobilephone": "139-0013-8002", "new_primarycontact": "否" }
              ],
              "actions": [ { "label": "新建联系人", "icon": "plus", "msg": "即将打开新建联系人向导..." } ] },
            { "type": "timeline", "title": "时间线", "items": [
              { "icon": "phone", "title": "电话沟通", "date": "2026-10-12 15:20",
                "desc": "与采购总监确认 Q4 订单排期，产能可覆盖。" },
              { "icon": "mail", "title": "电子邮件", "date": "2026-10-09 09:05",
                "desc": "发送新版质量协议，等待对方盖章回传。" }
            ] }
          ]},
          { "name": "详细信息", "sections": [
            { "title": "备注", "cols": 1, "fields": [ "new_notes" ] }
          ]}
        ]
      }
    },
    "contacts": {
      "sheet": "Contacts", "label": "联系人", "primary": "new_fullname", "icon": "user",
      "list": {
        "name": "全部联系人",
        "columns": ["new_fullname", "new_jobtitle", "new_company", "new_email"],
        "rows": [
          { "new_fullname": "陈立信", "new_jobtitle": "采购总监", "new_company": "仙乐健康科技股份有限公司", "new_email": "chen@xianle.com", "new_mobilephone": "138-0013-8001", "new_primarycontact": "是" },
          { "new_fullname": "王珊", "new_jobtitle": "质量负责人", "new_company": "仙乐健康科技股份有限公司", "new_email": "wang@xianle.com", "new_mobilephone": "139-0013-8002", "new_primarycontact": "否" },
          { "new_fullname": "李凯文", "new_jobtitle": "采购经理", "new_company": "Nordic Health GmbH", "new_email": "kevin.li@nordichealth.de", "new_mobilephone": "+49-151-2345-6789", "new_primarycontact": "是" },
          { "new_fullname": "赵倩", "new_jobtitle": "供应链总监", "new_company": "亚太营养控股有限公司", "new_email": "zhao.qian@apac-nutrition.com", "new_mobilephone": "137-0013-8003", "new_primarycontact": "否" },
          { "new_fullname": "佐藤健", "new_jobtitle": "商品开发部长", "new_company": "亚太营养控股有限公司", "new_email": "sato@apac-nutrition.com", "new_mobilephone": "+81-90-1234-5678", "new_primarycontact": "否" }
        ]
      },
      "form": {
        "record": { "new_fullname": "陈立信", "new_jobtitle": "采购总监",
                    "new_company": "仙乐健康科技股份有限公司", "new_email": "chen@xianle.com",
                    "new_mobilephone": "138-0013-8001", "new_primarycontact": "是" },
        "header": ["new_primarycontact"],
        "tabs": [
          { "name": "摘要", "sections": [
            { "title": "联系人信息", "cols": 2,
              "fields": ["new_fullname", "new_jobtitle", "new_company",
                         "new_email", "new_mobilephone", "new_primarycontact"] }
          ]}
        ]
      }
    }
  }
}
```

## 4. Build and verify

From the pinned upstream checkout directory (the project lives elsewhere):

```bash
python -I -X utf8 build.py /path/to/customer-prototype/config.json
python -I -X utf8 build.py /path/to/customer-prototype/config.json --check
```

Observed on Windows with the pinned commit (`2 个实体 / 5 个视图`; paths are printed relative to the config directory):

```text
  · accounts：初始记录命中规则，Warning Bar 常显
✓ out\prototype.html
  2 个实体 / 5 个视图 / 1484 行 / 134.8 KB / CSS 同级
  config-hash=996543df6721；断言全部通过
```

```text
  · accounts：初始记录命中规则，Warning Bar 常显
✓ 产物与配置一致（out\prototype.html），没有手改痕迹
```

The files written are `customer-prototype/out/prototype.html` and `customer-prototype/out/d365-fluent-ui-lite.css`. Open `prototype.html` in a browser (double-click) to review it. Line counts and byte sizes can vary slightly between environments; the entity/view counts and the passing assertions do not.

## 5. What the example demonstrates

- **Sitemap and areas**: `sales` area with `总览` (dashboard) and `客户与联系人` (two list views). The area badge is `XS`.
- **Dashboard cards**: `stat` by count, `pie` and `bar` grouped by picklist fields, and `stat` by `sum` over the `money` field `new_terminalscale`. The pie/bar category order comes from the `optionlist` values in the field table.
- **List views**: the primary column and the lookup column are blue links; money and decimal columns are right-aligned with thousands separators and precision from the field table; picklist cells show labels, not numeric values.
- **Main form tabs**: fields sections with `cols: 2`, a `subgrid` filtered by `parentField: new_company`, a `timeline` (allowed because `activities: true`), and a second tab.
- **BPF**: `activeStage: 2` makes stage 1 (`准入评估`) completed, so its fields are rendered read-only with lock icons; the active stage is `信用评估`.
- **Build-time rule**: with the record's `new_targetmargin = 24` and `new_creditlimit = 2000000`, the `rules` condition matches at build time — the Warning Bar is shown and the `submit-approval` button is disabled. This is fixed in the output and not recomputed at runtime.
- **Runtime rule**: switching `客户类型` to `个人` hides `信用额度` and `信用冻结` immediately; switching back shows them again.
- **Dialog**: the custom button `分类规则` opens `dialog-customerclass`, which contains two fields and a settings card.
- **Subgrid filtering**: drilling into `亚太营养控股有限公司` shows only its two contacts; the subgrid's status bar row count updates accordingly.

## 6. The larger bundled example

The pinned checkout ships a fuller worked example under `examples/客户关系/`: 7 entities and 15 views, including QVF, quick-create dialogs, all six dashboard card types, warnings and runtime rules, a 328-line config and a 100-assertion browser probe (`examples/客户关系/probe.js`). Build it from the checkout with:

```bash
python -I -X utf8 build.py examples/客户关系/项目配置.json
```

Observed output with the pinned commit:

```text
  · accounts：初始记录命中规则，Warning Bar 常显
✓ out\prototype.html
  7 个实体 / 15 个视图 / 1494 行 / 308.3 KB / CSS 同级
  config-hash=ab3f69253e45；断言全部通过
```

The prebuilt result is already in `examples/客户关系/out/prototype.html`; opening it in a browser shows the complete reference prototype without running anything. The upstream `tools/golden.py` and `tools/run_probe.py` provide the golden-DOM regression and the headless-Edge runtime probe when deeper verification is needed.
