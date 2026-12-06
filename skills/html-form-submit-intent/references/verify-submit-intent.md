# Verify submit intent in a two-action form

The first submit button publishes a record after the browser checks its required title. Save draft belongs to the same form and accepts an empty title. Both buttons include their intent under the same field name. The fixture uses a `submit` listener, an offline browser context for each case, and two hidden fields with a repeated name.

Save the Python block as `verify_submit_intent.py` in a scratch directory. Use Python with Playwright and installed Chrome. Run the two commands from that directory.

```text
python verify_submit_intent.py baseline
python verify_submit_intent.py submitter
```

```python
import argparse
import json
import platform
from importlib.metadata import version

from playwright.sync_api import sync_playwright


FORM = """<!doctype html>
<html lang="en" data-mode="__MODE__">
<meta charset="utf-8">
<title>Draft form validation fixture</title>
<form id="editor">
  <label>Title <input name="title" required></label>
  <input type="hidden" name="tag" value="city">
  <input type="hidden" name="tag" value="weather">
  <button type="submit" name="intent" value="publish">Publish</button>
</form>
<button type="submit" form="editor" name="intent" value="draft" formnovalidate>
  Save draft
</button>
<script>
const form = document.querySelector('#editor');
window.proof = { invalid: 0, submits: [] };

form.addEventListener('invalid', () => { window.proof.invalid += 1; }, true);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = document.documentElement.dataset.mode === 'baseline'
    ? new FormData(form)
    : new FormData(form, event.submitter);
  const intent = data.get('intent');
  window.proof.submits.push({
    button: event.submitter?.value ?? null,
    intent,
    title: data.get('title'),
    tags: data.getAll('tag'),
    allowed: intent === 'draft' || intent === 'publish',
  });
});
</script>
</html>"""


def expected_submission(intent, title):
    return {
        "invalid": 0,
        "submits": [{
            "button": intent,
            "intent": intent,
            "title": title,
            "tags": ["city", "weather"],
            "allowed": intent in ("draft", "publish"),
        }],
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("baseline", "submitter"))
    mode = parser.parse_args().mode
    title = "Weather briefing"
    cases = [
        ("click-invalid-publish", "",
         lambda page: page.get_by_role("button", name="Publish").click(),
         {"invalid": 1, "submits": []}),
        ("click-draft", "",
         lambda page: page.get_by_role("button", name="Save draft").click(),
         expected_submission("draft", "")),
        ("click-publish", title,
         lambda page: page.get_by_role("button", name="Publish").click(),
         expected_submission("publish", title)),
        ("enter-with-title", title,
         lambda page: page.get_by_role("textbox", name="Title").press("Enter"),
         expected_submission("publish", title)),
        ("request-draft", "",
         lambda page: page.locator("#editor").evaluate(
             "form => form.requestSubmit(document.querySelector('[value=draft]'))"
         ),
         expected_submission("draft", "")),
        ("request-invalid-publish", "",
         lambda page: page.locator("#editor").evaluate(
             "form => form.requestSubmit(form.querySelector('[value=publish]'))"
         ),
         {"invalid": 1, "submits": []}),
        ("request-without-button", title,
         lambda page: page.locator("#editor").evaluate("form => form.requestSubmit()"),
         expected_submission(None, title)),
    ]
    failures = 0
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        print(f"Python {platform.python_version()}, Playwright {version('playwright')}, Chrome {browser.version}")
        for name, value, act, expected in cases:
            with browser.new_context(offline=True) as context:
                page = context.new_page()
                page.set_content(FORM.replace("__MODE__", mode))
                page.get_by_role("textbox", name="Title").fill(value)
                act(page)
                observed = page.evaluate("window.proof")
            passed = observed == expected
            failures += not passed
            print(json.dumps({"case": name, "pass": passed, "observed": observed}))
            if not passed:
                print(json.dumps({"case": name, "expected": expected}))
        browser.close()
    print(f"{len(cases) - failures}/{len(cases)} cases passed in {mode} mode")
    return int(failures != 0)


if __name__ == "__main__":
    raise SystemExit(main())
```

Expect the baseline to exit 1. Chrome still reports the correct submitter when a button is activated, but the intercepted payload lacks `intent` and the form declines the action. The corrected mode exits 0. Click, Enter, and `requestSubmit(button)` preserve the chosen button's payload. Both invalid Publish paths fire validation without a submit event. A request without a button reaches the handler without an intent and is declined. Every submitted case preserves both `tag` values.

The fixture observes the event and payload in memory. It uses no network or storage service and does not verify navigation, request encoding, backend validation, or authorization.
