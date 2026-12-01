# Verify a Safari MV3 Manifest and Native Messaging Contract

This zero-dependency Node.js (`node --test`) fixture checks two high-frequency Safari Web Extension failure modes before building in Xcode:

1. Rejecting Safari MV3 portability mistakes in `manifest.json` (`background.persistent: true`, empty/invalid `background` objects when present, unsupported `chrome_url_overrides` keys such as `bookmarks`/`history` or `newtab` on iOS, and overbroad `<all_urls>` / `*://*/*` host permissions) while accepting valid manifests that omit `background`, declare a non-persistent `background.page`, or use `chrome_url_overrides.newtab` on macOS.
2. Enforcing a structured request/response envelope around `browser.runtime.sendNativeMessage` so missing host apps or entitlement failures surface typed errors instead of unhandled promise rejections.

## Create the scratch files

Save `manifest.json`:

```json
{
  "manifest_version": 3,
  "name": "Example Page Clipper",
  "version": "1.0.0",
  "description": "Clip selected article metadata on explicitly allowed hosts.",
  "permissions": ["activeTab", "storage", "nativeMessaging"],
  "host_permissions": ["https://docs.example.com/*"],
  "background": {
    "service_worker": "background.js",
    "type": "module"
  }
}
```

Save `extension.mjs`:

```js
export function validateSafariManifest(manifest, { platform = "macos" } = {}) {
  const issues = [];
  if (manifest.manifest_version !== 3) {
    issues.push("manifest_version must be 3");
  }
  if (manifest.background !== undefined) {
    if (manifest.background?.persistent === true) {
      issues.push("background.persistent cannot be true in Safari MV3");
    }
    const hasEntry =
      Boolean(manifest.background?.service_worker) ||
      Boolean(manifest.background?.scripts?.length) ||
      Boolean(manifest.background?.page);
    if (!hasEntry) {
      issues.push("declared background must specify service_worker, non-persistent scripts, or page");
    }
  }
  if (manifest.chrome_url_overrides) {
    for (const key of Object.keys(manifest.chrome_url_overrides)) {
      if (key === "newtab" && platform === "macos") {
        continue;
      }
      issues.push(`chrome_url_overrides.${key} is unsupported in Safari on ${platform}`);
    }
  }
  for (const pattern of manifest.host_permissions ?? []) {
    if (pattern === "<all_urls>" || pattern === "*://*/*") {
      issues.push(`overbroad host_permission: ${pattern}`);
    }
  }
  return issues;
}

export async function forwardToNativeApp(runtime, appId, payload) {
  if (!payload || typeof payload.action !== "string" || payload.action.length === 0) {
    return { ok: false, code: "invalid_action" };
  }
  try {
    const response = await runtime.sendNativeMessage(appId, {
      action: payload.action,
      url: payload.url ?? null,
    });
    return { ok: true, data: response };
  } catch (err) {
    return {
      ok: false,
      code: "native_host_unavailable",
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}
```

Save `extension.test.mjs`:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateSafariManifest, forwardToNativeApp } from "./extension.mjs";

test("accepts scoped Safari MV3 manifest", () => {
  const manifest = JSON.parse(readFileSync(new URL("./manifest.json", import.meta.url), "utf8"));
  assert.deepEqual(validateSafariManifest(manifest), []);
});

test("allows content-script-only manifest without background and macOS newtab override", () => {
  const manifest = {
    manifest_version: 3,
    name: "New Tab Notes",
    version: "1.0.0",
    chrome_url_overrides: { newtab: "newtab.html" },
  };
  assert.deepEqual(validateSafariManifest(manifest, { platform: "macos" }), []);
  assert.deepEqual(validateSafariManifest(manifest, { platform: "ios" }), [
    "chrome_url_overrides.newtab is unsupported in Safari on ios",
  ]);
});

test("accepts non-persistent HTML background page", () => {
  const manifest = {
    manifest_version: 3,
    name: "HTML Background Extension",
    version: "1.0.0",
    background: { page: "background.html", persistent: false },
  };
  assert.deepEqual(validateSafariManifest(manifest), []);
});

test("flags persistent background, unsupported url overrides, and <all_urls>", () => {
  const issues = validateSafariManifest({
    manifest_version: 3,
    background: { scripts: ["bg.js"], persistent: true },
    chrome_url_overrides: { history: "history.html" },
    host_permissions: ["<all_urls>"],
  });
  assert.equal(issues.length, 3);
});

test("forwards valid native message and catches unavailable native host", async () => {
  const okRuntime = {
    async sendNativeMessage(appId, msg) {
      assert.equal(appId, "com.example.clipper");
      return { saved: true, action: msg.action };
    },
  };
  const okRes = await forwardToNativeApp(okRuntime, "com.example.clipper", {
    action: "clip",
    url: "https://docs.example.com/guide",
  });
  assert.deepEqual(okRes, { ok: true, data: { saved: true, action: "clip" } });

  const failRuntime = {
    async sendNativeMessage() {
      throw new Error("Native host app not running or missing App Group entitlement");
    },
  };
  const failRes = await forwardToNativeApp(failRuntime, "com.example.clipper", { action: "clip" });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.code, "native_host_unavailable");
});
```

## Run the test

Run `node --test extension.test.mjs` with Node.js 20+. Expect all 5 tests to pass. On macOS with Xcode, follow up by building the Xcode extension target and verifying `SafariWebExtensionHandler`, App Group entitlements, and Safari per-site permission prompts directly in Safari.
