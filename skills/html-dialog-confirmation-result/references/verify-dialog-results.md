# Verify that the current dialog opening owns the result

The same native dialog asks to send a synthetic note for either station. Confirm writes only to an in-memory list. Confirm Alpha, then open and dismiss the dialog for Beta. Repeat for native and scripted dismissal. A stale `returnValue` must have no effect on Beta.

Save the Python block as `verify_dialog_results.py`. Run both commands with Python, Playwright, and installed Chrome.

```text
python verify_dialog_results.py baseline
python verify_dialog_results.py reset
```

```python
import argparse
import json
import platform
from importlib.metadata import version

from playwright.sync_api import expect, sync_playwright


FIXTURE = """<!doctype html>
<html lang="en" data-mode="__MODE__">
<meta charset="utf-8">
<title>Confirmation result fixture</title>
<button type="button" data-station="Alpha">Review Alpha</button>
<button type="button" data-station="Beta">Review Beta</button>
<dialog aria-labelledby="dialog-title">
  <h2 id="dialog-title">Confirm forecast note</h2>
  <p id="station"></p>
  <form method="dialog">
    <button value="dismiss" autofocus>Cancel</button>
    <button value="confirm">Confirm</button>
  </form>
</dialog>
<script>
const dialog = document.querySelector('dialog');
const station = document.querySelector('#station');
let pending = null;
window.proof = { closes: [], confirmed: [], cancels: 0 };

for (const button of document.querySelectorAll('[data-station]')) {
  button.addEventListener('click', () => {
    if (pending !== null) return;
    if (document.documentElement.dataset.mode === 'reset') dialog.returnValue = '';
    pending = button.dataset.station;
    station.textContent = pending;
    dialog.showModal();
  });
}

dialog.addEventListener('cancel', () => { window.proof.cancels += 1; });
dialog.addEventListener('close', () => {
  const current = pending;
  pending = null;
  if (current !== null && dialog.returnValue === 'confirm') {
    window.proof.confirmed.push(current);
  }
  window.proof.closes.push({ station: current, value: dialog.returnValue });
});
</script>
</html>"""


def observe(page):
    checks = (
        ("Alpha", "Confirm"),
        ("Beta", "Escape"),
        ("Beta", "Cancel"),
        ("Alpha", "Confirm with Enter"),
        ("Beta", "requestClose"),
        ("Alpha", "Confirm"),
        ("Beta", "close"),
    )
    dialog = page.get_by_role("dialog", name="Confirm forecast note")
    focused = []
    for expected_count, (station, action) in enumerate(checks, start=1):
        opener = page.get_by_role("button", name=f"Review {station}")
        opener.click()
        expect(dialog).to_be_visible()
        expect(dialog.get_by_role("button", name="Cancel")).to_be_focused()
        if action == "Escape":
            page.keyboard.press("Escape")
        elif action == "requestClose":
            dialog.evaluate("element => element.requestClose()")
        elif action == "close":
            dialog.evaluate("element => element.close()")
        elif action == "Confirm with Enter":
            dialog.get_by_role("button", name="Confirm").press("Enter")
        else:
            dialog.get_by_role("button", name=action).click()
        page.wait_for_function(
            "count => window.proof.closes.length === count", arg=expected_count
        )
        expect(dialog).not_to_be_visible()
        expect(opener).to_be_focused()
        focused.append(station)
    return {**page.evaluate("window.proof"), "focusReturnedTo": focused}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("baseline", "reset"))
    mode = parser.parse_args().mode
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        print(f"Python {platform.python_version()}, Playwright {version('playwright')}, Chrome {browser.version}")
        with browser.new_context(offline=True) as context:
            page = context.new_page()
            page.set_content(FIXTURE.replace("__MODE__", mode))
            observed = observe(page)
        browser.close()
    expected = {
        "closes": [
            {"station": "Alpha", "value": "confirm"},
            {"station": "Beta", "value": ""},
            {"station": "Beta", "value": "dismiss"},
            {"station": "Alpha", "value": "confirm"},
            {"station": "Beta", "value": ""},
            {"station": "Alpha", "value": "confirm"},
            {"station": "Beta", "value": ""},
        ],
        "confirmed": ["Alpha", "Alpha", "Alpha"],
        "cancels": 2,
        "focusReturnedTo": ["Alpha", "Beta", "Beta", "Alpha", "Beta", "Alpha", "Beta"],
    }
    print(json.dumps({"observed": observed, "expected": expected}))
    return int(observed != expected)


if __name__ == "__main__":
    raise SystemExit(main())
```

On the tested Chrome version, Escape cleared the result and the Cancel button recorded its explicit dismissal value. The baseline exited 1 because both value-less scripted close methods reused the previous affirmative result and recorded Beta. The reset case exited 0 with exactly three deliberate Alpha confirmations. Every open started with focus on Cancel and every close restored focus to its opener.
