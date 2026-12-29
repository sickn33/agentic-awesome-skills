# Configuration reference (condensed)

Distilled from the upstream schema at commit [`b576adc`](https://github.com/jinhylu/d365-prototype-skill/tree/b576adc04922eb12488e1db2a5fa21b40f515d79) (`schema/config.md` and `metadata/field-table.md`). The upstream files are authoritative; if this digest disagrees, follow upstream.

## Build commands

Run from the upstream checkout directory (use `python3` on macOS):

```text
python -I -X utf8 build.py <config.json>          # build; on any failed assertion no file is written
python -I -X utf8 build.py <config.json> --check  # compare output on disk with current config (detect hand edits)
```

Options: `-o <dir>` changes the output directory; `--no-validate` skips output assertions (not recommended); `-h` prints usage.

- Default output directory: `<config dir>/out/`.
- Output is always two files: `<app.file>` (default `prototype.html`) and a sibling `d365-fluent-ui-lite.css`. The HTML opens offline via `file://`.
- Exit codes: `0` success; `1` config/field-table mismatch or failed assertion; `2` usage or config loading error.
- Never hand-edit the output. Change the config and rebuild. Requirements that standard components cannot express go through `raw` only after explaining and confirming with the user.

## Two iron rules

1. **The config names fields; it never writes labels.** Labels, alignment, precision, currency format and required asterisks come from the field table. An unknown field name fails the build and lists the sheet's available fields.
2. **Build time produces structure; runtime produces interaction.** You do not write JavaScript. List, lookup, option-set, date, timeline and multi-select behavior lives in one shared `render/runtime.js`.

## Field table (`.xlsx`)

One worksheet per entity. The first row is the header and is matched literally; each following row is one field. The 12 columns are:

| Column | Meaning | Notes |
| --- | --- | --- |
| `schemaname` | Logical field name | Used in config; e.g. `new_creditlimit`, `name` |
| `displayname` | Visible label | Exact label for list headers, form labels and QVF labels |
| `datatype` | Rendering type | `string`, `memo`, `int`, `decimal`, `money`, `picklist`, `lookup`, `datetime`, `bool` |
| `decription` | Field description | Spelled `decription` in the upstream template and read verbatim under that key |
| `optionlist` | Picklist options | `value=label;value=label` format, e.g. `1=Enterprise;2=Individual;3=Government` |
| `lookupto` | Lookup target | Target entity's sheet name (or an alias declared on the entity) |
| `isglobal` | Global option set flag | Blank or `true` |
| `requiredlevel` | Required level | `ApplicationRequired` renders the required asterisk; `None` does not |
| `maxlength` | Max length | For `string` / `memo` |
| `precision` | Decimal places | For `decimal` / `money` / `int` |
| `minvalue` | Minimum value | For numeric types |
| `maxvalue` | Maximum value | For numeric types |

Datatype rendering in lists and forms:

- `string` / `memo` — left aligned; `memo` is a multi-line text control.
- `int` — right aligned, thousands separators, no decimals.
- `decimal` — right aligned, thousands separators, fixed `precision` decimals.
- `money` — right aligned, `¥` prefix, thousands separators, fixed `precision` decimals (currency symbol is `¥` at the pinned commit).
- `picklist` — shows the option label, never the underlying value; every value must exist in `optionlist`.
- `lookup` — blue link cell showing the target record's primary value.
- `datetime` — `yyyy-MM-dd` or `yyyy-MM-dd HH:mm`.
- `bool` — shows `是` / `否` (or custom labels).

The field table is the only field authority: labels, options, lookups and precision that are not in the table cannot be drawn. Every `picklist` value used in rows, records or rules must exist in that field's `optionlist`; a non-empty value on a picklist with an empty `optionlist` fails the build. The table cannot declare a multi-select datatype — multi-select choices are declared per field in the config with `options`.

## Top-level structure

```json
{
  "app": { "name": "Application name", "file": "prototype.html" },
  "fields": "EntityFields.xlsx",
  "areas": [ /* sitemap areas */ ],
  "dashboards": [ /* dashboard views */ ],
  "entities": { "accounts": { /* ... */ } },
  "rawViews": [ /* escape-hatch views */ ]
}
```

| Key | Meaning |
| --- | --- |
| `app.name` | Application name; used for both `<title>` and the header subtitle |
| `app.file` | Output HTML filename, default `prototype.html` |
| `fields` | Field-table path relative to the config file; default `实体字段表.xlsx` (searched next to the config, then in the upstream `assets/` directory) |
| `areas` | Sidebar sitemap: areas, groups and view references |
| `dashboards` | Dashboard views rendered from card declarations; each `id` must be referenceable from `areas` |
| `entities` | Entity prototypes keyed by entity key (used in view ids and dashboard references) |
| `rawViews` | Escape-hatch full views with raw HTML; each `id` must be referenceable from `areas` |

## areas (sitemap)

```json
"areas": [
  { "key": "sales", "label": "Sales", "badge": "SL",
    "groups": [
      { "title": "Overview", "items": ["view-dashboard"] },
      { "title": "Customers", "items": ["view-accounts", "view-contacts"] }
    ] }
]
```

- `badge` is at most 2 characters.
- The first area is active on load; the area selector switches between areas.
- `items` are view ids: an entity's list view is `view-<entity key>`, its detail view is `view-<entity key>-detail` (detail views are drill-down targets and do not need to be listed). Dashboard ids and `rawViews` ids are referenced directly.
- Referencing an undeclared view is a build error listing declared views.

## entities

```json
"accounts": {
  "sheet": "Account",
  "label": "Customer",
  "primary": "name",
  "icon": "building",
  "aliases": ["account"],
  "activities": true,
  "list": { /* ... */ },
  "form": { /* ... */ }
}
```

| Key | Meaning |
| --- | --- |
| `sheet` | Field-table worksheet name; defaults to the entity key |
| `label` | Entity label used in the sitemap, entity headings and create prompts |
| `primary` | Primary field name; defaults to the first field row of the sheet |
| `icon` | Icon name from the renderer's icon table (e.g. `building`, `user`, `currency`, `clock`, `award`, `send`, `file_text`) |
| `aliases` | Fallback aliases matching `lookupto` values written as D365 logical names (e.g. `opportunity` vs sheet `Opportunities`); prefer fixing the field table |
| `activities` | Boolean. `true` means the entity is activity-enabled: it requires exactly one timeline and (on the Summary tab) uses the two-column layout. `false` or omitted means no timeline is allowed. Both directions are asserted at build time. |

Every business entity shown on the sitemap should declare a `form`; list-only entities are accepted by the renderer but fail the upstream delivery standard.

### list

```json
"list": {
  "name": "My Active Customers",
  "columns": ["name", { "field": "new_geography" }, { "field": "new_terminalscale", "width": 200 }],
  "rows": [ { "name": "Contoso", "new_geography": "China" } ],
  "buttons": [ { "id": "bulk-assign", "label": "Bulk assign", "icon": "assign" } ]
}
```

- `columns` entries are field names or `{ "field", "width" }`. Width defaults come from the datatype.
- Primary and `lookup` columns become blue links automatically; do not mark them by hand.
- Alignment, thousands separators, currency prefix and decimals derive from the field table.
- `rows` are the displayed records, the lookup candidate pool and the QVF value source. Provide realistic sample data (at least 5 rows per menu list is the upstream delivery standard).
- `buttons` are optional custom command bar buttons (`id`, `label`, `icon`).

### form

```json
"form": {
  "record": { "name": "Contoso", "new_geography": "China" },
  "header": [ "new_geography", { "label": "Rating", "value": "A" } ],
  "icon": "building",
  "buttons": [ { "id": "submit-approval", "label": "Submit for approval", "icon": "send" },
               { "id": "edit-rules", "label": "Classification rules", "icon": "gear",
                 "dialog": "dialog-customerclass" } ],
  "rules": [ /* build-time guard */ ],
  "uiRules": [ /* runtime rules */ ],
  "bpf": { /* business process flow */ },
  "dialog": { /* custom dialog */ },
  "tabs": [ { "name": "Summary", "sections": [ /* ... */ ] } ]
}
```

- `record`: initial record shown in the detail view; defaults to the first row of `list.rows`.
- `header`: header fields as field names (label and value from the field table), `{ "field", "label" }` overrides, or static `{ "label", "value" }` pairs.
- `buttons`: custom command bar buttons. `{ "id", "label", "icon" }` is decorative; adding `"dialog": "<dialog id>"` makes it open the form's dialog. The dialog must be declared on the same form.
- `form.dialog` is a single dialog object; `form.bpf` is a single BPF object.

### bpf (business process flow)

```json
"bpf": {
  "name": "Customer lifecycle",
  "duration": "Current stage open for 4 hours",
  "activeStage": 2,
  "stages": [
    { "label": "Onboarding", "fields": ["new_customertype", "new_geography"] },
    { "label": "Credit review", "fields": ["new_creditlimit", "new_credithold"] },
    { "label": "Negotiation", "fields": ["new_targetmargin", "new_terminalscale"] }
  ]
}
```

- `activeStage` is 1-based and must not exceed the number of stages.
- The renderer derives everything else: stages before `activeStage` get the `completed` state; the active stage gets `active`; fields in completed stages are rendered read-only (locked input plus lock icon, switches fall back to locked text inputs); the checkmark SVG is always present on each dot and shown by CSS. Do not write any of this by hand.
- Stage `fields` use the same field-row syntax as sections (field names or field objects).

### dialog (custom dialog and quick-create panel)

```json
"dialog": {
  "id": "dialog-customerclass",
  "title": "Customer classification rules",
  "presentation": "quickcreate",
  "entity": "service_package",
  "fields": [ { "field": "new_customerclass", "value": "S" } ],
  "qvf": { "target": "Account", "fields": ["name"], "live": true },
  "cards": [ { "title": "Automatic grading", "desc": "Gross margin above 35% is grade S." } ],
  "cancel": "Cancel",
  "confirm": "Save rules",
  "confirmMsg": "Classification rules saved!"
}
```

- `id` and `title` are required; `fields`, `cards` and `qvf` cannot all be empty.
- `presentation`: `dialog` (default, centered modal) or `quickcreate` (right-edge full-height quick-create panel). X, Cancel and the primary button close it; clicking the backdrop or pressing Esc does not.
- `entity`: optional. When set, field labels, types and lookup candidates come from that entity, and `record` defaults to empty. This is the quick-create form for another entity (e.g. a subgrid "+ New" action); such fields are marked fixed and do not back-fill the parent form.
- Field objects accept `mapFromParent: true` (quick-create mapping): on open, runtime copies the parent record's title into that field; normally combined with `"readonly": true`.
- `qvf` embeds a quick view form inside the dialog with keys `target`, `fields`, `record` (optional) and `live` (optional). It has no section wrapper and no title; the card follows the dialog fields directly.
- `cancel`, `confirm` and `confirmMsg` are optional (defaults `取消` / `保存`).

### dashboards

```json
"dashboards": [
  { "id": "view-dashboard", "label": "Sales dashboard", "icon": "dashboard", "cols": 2,
    "cards": [
      { "type": "stat", "span": 1, "label": "Customers", "count": "accounts" },
      { "type": "pie",  "span": 1, "title": "Customers by region",
        "entity": "accounts", "groupBy": "new_geography" }
    ] }
]
```

- `cols` must be `2`, `3` or `4`; each card's `span` is `1`–`4`. Geometry (bar widths, stacked heights, pie angles) is computed by the renderer; do not write pixel or percentage values.

| `type` | Required keys | Notes |
| --- | --- | --- |
| `stat` | `label` plus exactly one of `count` / `sum` / `value` | `count: "<entity key>"`; `sum: { "entity", "field" }`; or literal `value`. Optional `trend`, `dir: "up" \| "down"`, `caption` |
| `funnel` | `title`, `entity`, `groupBy`, `value` | Value funnel by picklist; stage order comes from `optionlist` (override with `stages`) |
| `pie` | `title`, `entity`, `groupBy` | Counts and percentages computed by the renderer; legend shows label and count |
| `bar` | `title`, `entity`, `groupBy` | Horizontal bar chart |
| `stacked` | `title`, `categories`, `series` | `series: [{ "label": "...", "values": [...] }]`; each `values` length must equal `categories` |
| `table` | `title`, `entity`, `columns` | Optional `sort`, `order` (`asc` / `desc`), `limit`; first column is a blue link drilling into the entity's detail view |

`groupBy` categories default to the field's `optionlist` (falling back to observed values only when no `optionlist` exists); a value that matches no option fails the build. Zero-count categories are not drawn.

## Sections (inside a tab)

Views → tabs → sections → fields. A tab is `{ "name": "...", "sections": [ ... ] }`.

| `type` (default `fields`) | Shape |
| --- | --- |
| `fields` | `{ "title", "cols": 1\|2\|3, "labelwidth"?: 150\|180\|220, "fields": [...], "readonly"?: true, "showlabel"?: false, "subgrid"?: {...} }` |
| `subgrid` | `{ "type": "subgrid", "title", "entity", "columns", "rows", "actions"?: [...], "parentField"?: "...", "hideWhenEmpty"?: true }` |
| `qvf` | `{ "type": "qvf", "target", "title", "fields", "record"?, "live"? }` |
| `timeline` | `{ "type": "timeline", "title", "items": [ { "icon", "title", "date", "desc" } ] }` |
| `raw` | `{ "type": "raw", "html": "..." }` (escape hatch; confirm with the user first) |

`fields` section details:

- `cols` supports only 1–3; `cols: 4` is a build error.
- `labelwidth` is `150` (default), `180` or `220`.
- `readonly: true` renders every field in the section read-only (locked input plus lock icon).
- `showlabel: false` hides the section title; such a section cannot be a `uiRules` visibility target.
- Field rows are field names or objects: `{ "field", "readonly"?, "value"?, "options"?, "placeholder"?, "span"?, "rowspan"?, "mapFromParent"? }`.
  - `span` (1..`cols`) spans columns (e.g. a long memo on a full row); `rowspan` (1..6) spans rows.
  - `options` declares choices not present in the field table (e.g. multi-select). For `lookup` fields `options` does not change the control; `options: []` means "target entity not declared, skip candidate resolution".
- A `fields` array may include an embedded `{ "raw": "<div>...</div>", "span": 2 }` block (raw web-resource placeholder inside the section grid) or an embedded `{ "qvf": { ... }, "span": 1 }` card. An embedded subgrid is declared with the section's `subgrid` key.
- `subgrid`: `entity` matches an entity key, field-table sheet name or alias. `actions[]` entries are `{ "label", "icon", "msg" }` (alert message) or `{ "label", "icon", "dialog" }` (opens a dialog declared on this form); `msg` and `dialog` are mutually exclusive. `parentField` names the lookup field on the child entity pointing back to this entity; on record drill-down the subgrid shows only rows whose lookup equals the current record's primary value. `hideWhenEmpty: true` hides the subgrid section when no rows match; it requires `parentField`.
- `qvf`: read-only single-column card; `target` must be a declared entity; every field must exist in the target entity's field table. `live: true` binds the target's record pool by primary attribute so changing a lookup in the same form refreshes the card immediately; without it the card follows drill-down changes only.
- `timeline`: allowed only when the owning entity has `"activities": true`, and then exactly one timeline is required. `items` take `icon`, `title`, `date`, `desc`.

## rules (build-time guard)

```json
"rules": [
  { "when": "new_targetmargin < 25 and new_creditlimit < 3000000",
    "warn": "Gross margin below 25% and credit limit below 3,000,000 requires manager approval.",
    "disable": ["submit-approval"] }
]
```

- Expression grammar is restricted: `field operator literal`, joined with `and` / `or`; no parentheses. Complex logic belongs in the real system, not here.
- `disable` lists custom button ids (`form.buttons[].id`).
- Evaluated once at **build time** against `form.record`. The output contains the initial Warning Bar visibility and disabled buttons; it is not recomputed at runtime.

## uiRules (runtime behavior rules)

```json
"uiRules": [
  { "name": "Individual customers hide credit fields",
    "when": "new_customertype == 个人",
    "show": { "fields": ["new_special_limit"], "sections": ["Special approval"], "buttons": ["btn-special"] },
    "hide": { "fields": ["new_creditlimit", "new_credithold"], "sections": ["Credit"], "tabs": ["Pricing"] },
    "required": ["new_creditlimit"],
    "optional": ["new_credithold"],
    "readonly": ["new_customertype"],
    "editable": ["new_targetmargin"],
    "set": { "new_approval_status": "待审批", "new_is_special": false } }
]
```

- Condition grammar is the same restricted `field operator literal` syntax joined by `and` / `or`. Every condition field must exist in the form's sections; it is also the trigger (the rule recomputes when that field changes).
- Visibility targets: `fields` (schema names), `sections` (section titles, including embedded subgrid titles), `tabs` (tab names), `buttons` (`form.buttons[].id`, custom buttons only). Titles and ids must be unique within the form when `uiRules` are present; duplicates fail the build.
- Field actions: `required` / `optional` control the required asterisk; `readonly` / `editable` control the read-only appearance. Defaults come from the field-table metadata; rules only override when matched.
- `set` maps field names to literals (string, number, boolean or null). It runs before visibility, uses the standard fill path, and does **not** dispatch `change`; values are not rolled back if the condition later becomes false.
- Semantics: all targets are visible by default; rules run in declaration order and later matches override earlier ones. `show` only overrides a hide from an earlier rule; it does not change a default-visible target.
- Evaluated on form load, after list drill-down fill, and when a trigger field changes. Rules only toggle existing CSS classes and `disabled` attributes; they never create DOM.
- Section targets must be renderer-produced sections (`fields`, `subgrid`, `qvf`, `timeline`); `raw` HTML cannot be targeted.

## Custom form scripts and the standard `D365` API

For calculation logic that `uiRules` cannot express, a `raw` section or `rawViews` HTML may contain a `<script>` that calls only the standard form API:

| API | Purpose |
| --- | --- |
| `D365.setValue(viewId, field, value, fire)` | Write a field value; `fire=true` dispatches `change` |
| `D365.setReadOnly(viewId, field, on)` | Set a field read-only |
| `D365.onChange(viewId, field, handler)` | Bind a change handler to one field |
| `D365.onRecordLoad(viewId, handler)` | Callback after form load and after each drill-down fill |
| `D365.applyUiRules(viewId)` | Recompute `uiRules` manually (normally automatic) |

Scripts in views run at parse time; a queue stub in the page head makes `D365.*` calls safe before the inline runtime loads. Allowed: value assignment, visibility, required, readonly, custom dialogs and `alert`. Forbidden and rejected by the `raw-script` assertion group: inline styles or colors, dynamic DOM (`createElement`, `innerHTML`), client-side export (`Blob`, `URL.createObjectURL`), full-form observers such as `MutationObserver`, and direct styling of controls.

## Escape hatch: raw

- `rawViews`: `[ { "id": "view-settings", "label": "Settings", "icon": "gear", "html": "<div>...</div>" } ]`.
- Section: `{ "type": "raw", "html": "..." }`, or `{ "raw": "...", "span": 2 }` inside a `fields` section's `fields` array.
- Raw HTML should be text the renderer would plausibly produce next; if it contains controls, keep the `data-field` / `data-action` conventions consistent.
- Confirm with the user before using raw, and explain why standard components cannot cover the requirement. BPF, dashboards and custom dialogs are already renderer features and must not be built with raw.

## Selected build-time checks

The build refuses to write output and lists the offending values when it encounters, among others:

- a field name not present in the field table, a sheet missing from the workbook, or an option value not in `optionlist`;
- `cols: 4`, a missing `labelwidth` choice, or a `span` / `rowspan` out of range;
- an `areas` reference to an undeclared view;
- an activity-enabled entity without exactly one timeline, or a non-activity entity with any timeline;
- `bpf.activeStage` outside the stage count;
- a dialog missing `id` / `title`, with empty `fields` + `cards` + `qvf`, an invalid `presentation`, or a button/subgrid `dialog` pointing to a missing dialog; a subgrid action that sets both `dialog` and `msg`;
- `uiRules` with an unknown condition field, an unknown target field/section/tab/button, duplicate titles/ids, an empty `set`, or a non-scalar `set` value;
- dashboard `span` outside 1–4, `cols` not 2/3/4, a `stacked` series with a mismatched length, a `groupBy` matching no option-list value, or a `stat` with zero or multiple data sources;
- a raw script using forbidden APIs (dynamic DOM, inline styles, client-side export, observers).

The output validator (`validate.py`) adds structural assertions: class whitelist, no inline styles, no Emoji, command bar button order, required asterisk matching `requiredlevel`, the read-only triplet, blue links in list cells, money formatting, the 42-cell empty calendar skeleton, and the existence of drill-down targets. Failed assertions mean no file is written.
