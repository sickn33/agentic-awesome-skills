# Verify Inline SVG Clips

Save the Python block as `verify_inline_svg.py` in a disposable directory with a Python environment that has Playwright and installed Chrome.

```console
python verify_inline_svg.py shared
python verify_inline_svg.py scoped
```

Two badges draw a 32 pixel square. The blue badge should paint only its left half and the green badge only its right. The baseline uses one repeated ID, while the second mode derives a different ID for each clip. The fixture checks both fragment identity and painted pixels away from antialiased edges.

```python
import argparse
import base64
import json
from importlib.metadata import version

from playwright.sync_api import sync_playwright


WHITE = [255, 255, 255, 255]
BLUE = [32, 85, 164, 255]
GREEN = [30, 121, 70, 255]
EXPECTED = {"blue": [BLUE, WHITE], "green": [WHITE, GREEN]}


def badge(name, color, clip_x, mode):
    clip_id = "badge-clip" if mode == "shared" else f"{name}-badge-clip"
    return f"""
      <svg data-badge="{name}" width="32" height="32" viewBox="0 0 32 32">
        <defs>
          <clipPath id="{clip_id}">
            <rect x="{clip_x}" width="16" height="32"/>
          </clipPath>
        </defs>
        <rect data-painted="yes" width="32" height="32"
              fill="{color}" clip-path="url(#{clip_id})"/>
      </svg>
    """


def inspect(page, mode, reversed_order=False):
    badges = [
        badge("blue", "#2055a4", 0, mode),
        badge("green", "#1e7946", 16, mode),
    ]
    if reversed_order:
        badges.reverse()
    page.set_content(
        "<!doctype html><meta charset='utf-8'><style>"
        "body{margin:0;background:#fff}main{display:flex;gap:8px}"
        "</style><main>" + "".join(badges) + "</main>"
    )
    screenshot = base64.b64encode(page.screenshot(scale="css")).decode("ascii")
    return page.evaluate(
        """async (png) => {
          const image = new Image();
          image.src = "data:image/png;base64," + png;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0);
          const ids = [...document.querySelectorAll("clipPath[id]")].map(node => node.id);
          const pixels = {};
          const theirOwnClip = {};
          for (const badge of document.querySelectorAll("svg[data-badge]")) {
            const bounds = badge.getBoundingClientRect();
            const name = badge.dataset.badge;
            pixels[name] = [8, 24].map(x => Array.from(
              context.getImageData(bounds.left + x, bounds.top + 16, 1, 1).data
            ));
            const reference = badge.querySelector("[data-painted]").getAttribute("clip-path");
            const id = reference.slice(5, -1);
            theirOwnClip[name] = document.getElementById(id)?.closest("svg") === badge;
          }
          return { ids, pixels, theirOwnClip };
        }""",
        screenshot,
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("mode", choices=("shared", "scoped"))
    mode = parser.parse_args().mode
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="chrome", headless=True)
        try:
            print(f"Playwright {version('playwright')}; Chrome {browser.version}")
            context = browser.new_context(
                viewport={"width": 96, "height": 40},
                device_scale_factor=1,
            )
            context.route("**/*", lambda route: route.abort())
            page = context.new_page()
            orders = (False,) if mode == "shared" else (False, True)
            failures = []
            for reverse in orders:
                observed = inspect(page, mode, reverse)
                print(json.dumps({"reversed": reverse, **observed}, sort_keys=True))
                success = (
                    len(set(observed["ids"])) == 2
                    and all(observed["theirOwnClip"].values())
                    and observed["pixels"] == EXPECTED
                )
                if not success:
                    failures.append(reverse)
        finally:
            browser.close()
    print(f"{mode}: failed_orders={len(failures)}")
    return int(bool(failures))


if __name__ == "__main__":
    raise SystemExit(main())
```

The baseline should exit 1. In Chrome the green badge uses the blue badge's clip and paints the wrong half. The scoped mode should exit 0 with distinct IDs, local clip targets, and the expected colors in both orders. The browser uses its own screenshot decoder so no separate image library is needed.
