# Verify the Computed Token Value

Save the Python block as `verify_token_values.py` in a disposable directory. Use a Python environment with Playwright and installed Chrome. Both modes render the same local HTML. The second adds an independent initial value and an explicit inheritance policy with `@property`.

```console
python verify_token_values.py unregistered
python verify_token_values.py registered
```

The unregistered mode should exit 1. The two wrong-type tokens produce `normal` and a zero-pixel gap, even with two fallback declarations in the style. The registered mode should exit 0. A separate negative length remains outside the gap property's range in both modes.

```python
import argparse
import json
from importlib.metadata import version

from playwright.sync_api import sync_playwright


REGISTRATION = """
@property --fixture-gap {
  syntax: "<length>";
  inherits: true;
  initial-value: 24px;
}
"""

COMMON_CSS = """
#theme { --fixture-gap: 36px; }
.panel {
  display: grid;
  gap: 24px;
  gap: var(--fixture-gap, 24px);
}
.panel > span { display: block; height: 10px; }
"""

CASES = {
    "absent": ("24px", 24),
    "valid": ("28px", 28),
    "wrong-type": ("24px", 24),
    "inherited": ("36px", 36),
    "wrong-in-theme": ("36px", 36),
    "negative": ("normal", 0),
}


def panel(name, inline_style=""):
    return (
        f'<div id="{name}" class="panel" style="{inline_style}">'
        "<span></span><span></span></div>"
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("unregistered", "registered"))
    mode = parser.parse_args().mode
    css = (REGISTRATION if mode == "registered" else "") + COMMON_CSS
    markup = (
        f"<!doctype html><html lang='en'><meta charset='utf-8'><style>{css}</style>"
        + panel("absent")
        + panel("valid", "--fixture-gap:28px")
        + panel("wrong-type", "--fixture-gap:purple")
        + '<section id="theme">'
        + panel("inherited")
        + panel("wrong-in-theme", "--fixture-gap:purple")
        + "</section>"
        + panel("negative", "--fixture-gap:-2px")
    )
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        try:
            print(f"Playwright {version('playwright')}; Chrome {browser.version}")
            context = browser.new_context()
            context.route("**/*", lambda route: route.abort())
            page = context.new_page()
            page.set_content(markup)
            result = page.evaluate(
                """() => Object.fromEntries(
                  [...document.querySelectorAll(".panel")].map(panel => {
                    const style = getComputedStyle(panel);
                    const [first, second] = panel.children;
                    return [panel.id, {
                      token: style.getPropertyValue("--fixture-gap").trim(),
                      rowGap: style.rowGap,
                      usedGap: second.getBoundingClientRect().top -
                               first.getBoundingClientRect().bottom
                    }];
                  })
                )"""
            )
        finally:
            browser.close()
    print(json.dumps(result, sort_keys=True))
    mismatches = [
        name for name, expected in CASES.items()
        if (result[name]["rowGap"], result[name]["usedGap"]) != expected
    ]
    print(f"{mode}: mismatches={','.join(mismatches) or 'none'}")
    return int(bool(mismatches))


if __name__ == "__main__":
    raise SystemExit(main())
```

The missing unregistered token uses the `var()` fallback. The invalid unregistered value is present, so the fallback is never taken and the earlier gap declaration does not win a second cascade. With registration in place, the invalid value outside the theme uses the registered initial value while an invalid value inside the theme inherits from the section. The negative case demonstrates that `<length>` and the gap property's allowed range are separate constraints.
