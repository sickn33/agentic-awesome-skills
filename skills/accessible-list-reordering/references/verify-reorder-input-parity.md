# Move the same item three ways

Use Python 3.11, `playwright==1.65.2` and installed Chrome. Save as `verify_list_reordering.py`. Each input method starts on a fresh copy of the same synthetic list.

```python
import argparse
import json

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("mode", choices=("drag-only", "alternative"))
mode = parser.parse_args().mode
html = """
<meta charset="utf-8">
<style>
  body { font: 16px system-ui; max-width: 42rem; margin: 2rem auto; color: #15243b; }
  li { padding: .65rem; margin-block: .45rem; border: 1px solid #a8b7ca; }
  button { margin-inline-start: .65rem; padding: .35rem .5rem; font: inherit; }
  button:focus-visible { outline: 2px solid #2446ac; outline-offset: 2px; }
</style>
<h1>Task order</h1>
<ol id="tasks" aria-label="Tasks">
  <li draggable="true" id="plan" data-title="Plan">Plan</li>
  <li draggable="true" id="build" data-title="Build">Build</li>
  <li draggable="true" id="review" data-title="Review">Review</li>
</ol>
<p role="status" id="feedback"></p>
<script>
const controlsEnabled = WITH_CONTROLS;
const list = document.querySelector("#tasks");
const status = document.querySelector("#feedback");

function move(row, before, trigger = null) {
  list.insertBefore(row, before);
  const rows = [...list.children];
  if (controlsEnabled) updateControls();
  if (trigger) {
    const next = trigger.disabled ? row.querySelector("button:not(:disabled)") : trigger;
    next?.focus();
  }
  status.textContent = "Moved " + row.dataset.title + " to position "
    + (rows.indexOf(row) + 1) + " of " + rows.length + ".";
}

function updateControls() {
  const rows = [...list.children];
  for (const [index, row] of rows.entries()) {
    row.querySelector('[data-way="up"]').disabled = index === 0;
    row.querySelector('[data-way="down"]').disabled = index === rows.length - 1;
  }
}

if (controlsEnabled) {
  for (const row of list.children) {
    for (const way of ["up", "down"]) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.way = way;
      button.textContent = "Move " + way;
      button.setAttribute("aria-label", "Move " + way + " " + row.dataset.title);
      button.addEventListener("click", () => {
        const neighbor = way === "up" ? row.previousElementSibling : row.nextElementSibling;
        if (neighbor) move(row, way === "up" ? neighbor : neighbor.nextElementSibling, button);
      });
      row.append(button);
    }
  }
  updateControls();
}

list.addEventListener("dragstart", event => {
  const row = event.target.closest("li");
  if (row) event.dataTransfer.setData("text/plain", row.id);
});
list.addEventListener("dragover", event => event.preventDefault());
list.addEventListener("drop", event => {
  event.preventDefault();
  const row = document.getElementById(event.dataTransfer.getData("text/plain"));
  const destination = event.target.closest("li");
  if (row?.parentElement === list && destination !== row && destination?.parentElement === list) {
    move(row, destination);
  }
});
</script>
""".replace("WITH_CONTROLS", "true" if mode == "alternative" else "false")

results = {}
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", headless=True)
    for method in ("drag", "click", "keyboard"):
        page = browser.new_page(viewport={"width": 760, "height": 580})
        page.set_content(html)
        up = page.get_by_role("button", name="Move up Build")
        if method == "drag":
            page.locator("#build").drag_to(
                page.locator("#plan"),
                source_position={"x": 8, "y": 12},
                target_position={"x": 8, "y": 12},
            )
        elif method == "click" and up.count():
            up.click()
        elif method == "keyboard" and up.count():
            page.keyboard.press("Tab")
            page.keyboard.press("Tab")
            assert up.evaluate("el => el === document.activeElement")
            page.keyboard.press("Enter")
        results[method] = {
            "order": page.locator("#tasks > li").evaluate_all("rows => rows.map(row => row.id)"),
            "focus": page.evaluate("document.activeElement.getAttribute('aria-label')"),
            "up_disabled": up.is_disabled() if up.count() else None,
            "status": page.get_by_role("status").inner_text(),
        }
        page.close()
    browser_version = browser.version
    browser.close()

expected = ["build", "plan", "review"]
print(json.dumps({"mode": mode, "browser": browser_version, "results": results}))
assert results["drag"]["order"] == expected
for method in ("click", "keyboard"):
    assert results[method]["order"] == expected, f"{method} could not reorder the list"
    assert results[method]["up_disabled"] is True
    assert results[method]["focus"] == "Move down Build"
    assert results[method]["status"] == "Moved Build to position 1 of 3."
```

```powershell
python verify_list_reordering.py drag-only
python verify_list_reordering.py alternative
```

- `drag-only` exits 1. Dragging moves Build to the first position, while click and keyboard have no move control.
- `alternative` exits 0. All three inputs produce the same order. Click and keyboard disable the unavailable upward move, focus the downward move and update the status text.
