# Verify Biome v2 Configuration, Overrides, and Safe vs Unsafe Fixes

This scratch TypeScript fixture exercises `@biomejs/biome` 2.6.9 to verify:

- `"preset": "recommended"` (Biome 2.6+ schema without the deprecated `recommended: true` warning).
- Directory-scoped `overrides` banning `noExplicitAny` in `src/**` while allowing it in `tests/**`.
- `biome check --write .` applying safe fixes (`let prefix` → `const prefix`) while skipping unsafe fixes (`noUnusedVariables`, `useTemplate`).
- `biome ci .` exiting 0 once the source error and warnings are cleaned up.

## Create the scratch project

Save `biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/2.6.9/schema.json",
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2
  },
  "linter": {
    "enabled": true,
    "rules": {
      "preset": "recommended",
      "suspicious": {
        "noExplicitAny": "error"
      }
    }
  },
  "overrides": [
    {
      "includes": ["tests/**"],
      "linter": {
        "rules": {
          "suspicious": {
            "noExplicitAny": "off"
          }
        }
      }
    }
  ]
}
```

Save `src/app.ts`:

```ts
export function formatTotal(amount: any) {
  let prefix = "USD";
  const unused = 123;
  return prefix + ":" + amount;
}
```

Save `tests/helper.test.ts`:

```ts
export function mockPayload(x: any) {
  return x;
}
```

## Run checks and inspect safe vs unsafe fixes

1. Read-only check:
   ```bash
   ./node_modules/.bin/biome check .
   ```
   Expect nonzero exit: `noExplicitAny` fails in `src/app.ts` (and does **not** fail in `tests/helper.test.ts`), alongside `useConst` (safe), `noUnusedVariables` (unsafe), and `useTemplate` (unsafe).

2. Safe autofix only:
   ```bash
   ./node_modules/.bin/biome check --write .
   ```
   Expect `let prefix = "USD";` in `src/app.ts` to become `const prefix = "USD";`, while `unused` and `prefix + ":" + amount` remain untouched (reported as skipped unsafe fixes) and exit code remains nonzero due to `noExplicitAny`.

3. Fix `src/app.ts` to use an explicit type (`amount: number`), remove `unused`, and format cleanly, then verify read-only CI mode:
   ```bash
   ./node_modules/.bin/biome ci .
   ```
   Expect exit code 0 across all 3 files. Run `tsc --noEmit` separately to verify TypeScript type checking.
