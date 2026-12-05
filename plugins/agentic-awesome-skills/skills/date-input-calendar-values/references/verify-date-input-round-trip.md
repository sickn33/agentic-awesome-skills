# Keep the selected date across time zones

Use Python 3.11, `playwright==1.65.2` and installed Chrome. Save as `verify_calendar_date.py`. A local form submits the selection, clears the control and reopens the stored date.

```python
import argparse
import json

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("local-getters", "calendar-value"))
mode = parser.parse_args().mode
html = """
<meta charset="utf-8">
<form id="task">
  <label for="due">Due date</label>
  <input type="date" id="due" name="due">
  <button>Save due date</button>
</form>
<button id="reopen">Edit saved date</button>
<script>
const form = document.querySelector("#task");
const field = document.querySelector("#due");
const pad = value => String(value).padStart(2, "0");
let stored = null;

form.addEventListener("submit", event => {
  event.preventDefault();
  const selected = new FormData(form).get("due");
  if (USE_LOCAL && selected) {
    const date = field.valueAsDate;
    stored = date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  } else {
    stored = selected || null;
  }
  form.dataset.payload = JSON.stringify({ due: stored });
  field.value = "";
});
document.querySelector("#reopen").addEventListener("click", () => {
  field.value = stored ?? "";
});
</script>
""".replace("USE_LOCAL", "true" if mode == "local-getters" else "false")

zones = ("UTC", "America/Los_Angeles", "Asia/Manila")
selected_dates = ("2026-03-08", "2028-02-29", "")
results = {}
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", headless=True)
    for zone in zones:
        context = browser.new_context(timezone_id=zone)
        page = context.new_page()
        page.set_content(html)
        field = page.get_by_label("Due date", exact=True)
        cases = []
        for value in selected_dates:
            field.fill(value)
            page.get_by_role("button", name="Save due date").click()
            payload = json.loads(page.locator("#task").get_attribute("data-payload"))
            page.get_by_role("button", name="Edit saved date").click()
            cases.append({"chosen": value, "submitted": payload["due"], "reopened": field.input_value()})
        results[zone] = cases
        context.close()
    browser_version = browser.version
    browser.close()

print(json.dumps({"mode": mode, "browser": browser_version, "zones": results}))
for cases in results.values():
    for case in cases:
        assert case["submitted"] == (case["chosen"] or None), "Submission changed the selected day"
        assert case["reopened"] == case["chosen"], "Reopening changed the selected day"
```

```powershell
python verify_calendar_date.py local-getters
python verify_calendar_date.py calendar-value
```

- `local-getters` exits 1. The Los Angeles browser converts the UTC date to the previous local day before saving.
- `calendar-value` exits 0. All three zones submit and reopen the selected calendar day. Clearing the input submits null and reopens an empty field.
