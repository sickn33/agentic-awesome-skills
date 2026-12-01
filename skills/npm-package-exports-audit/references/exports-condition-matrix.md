# Exports Condition Matrix and Static Audit Checklist

Inspect the **actual packed `package/package.json` and member list inside the `.tgz` archive** against these concrete rules before testing downstream consumers. Never substitute source `package.json` or a fresh `npm pack --dry-run` against source when reviewing an existing artifact.

## 1. Condition Precedence & Ordering (Recursive)

Node.js and TypeScript evaluate `exports` condition keys **top-to-bottom** at every nesting level and select the **first** matching condition:

| Rule | Broken pattern | Corrected pattern | Failure mode when broken |
| --- | --- | --- | --- |
| `types` precedes runtime conditions at each level | `{ "import": "./dist/index.mjs", "types": "./dist/index.d.mts" }` or nested `{ "node": { "import": { "default": "./x.mjs", "types": "./x.d.mts" } } }` | `{ "types": "./dist/index.d.mts", "import": "./dist/index.mjs" }` | TypeScript hits the runtime condition first and drops or mis-resolves declarations under `nodenext`. |
| `default` appears **last** at each level | `{ "default": "./dist/index.cjs", "import": "./dist/index.mjs" }` | `{ "import": "./dist/index.mjs", "default": "./dist/index.cjs" }` | `"default"` matches ESM too; `"import"` branch is dead code. |
| Separate nested `types` per module kind | `{ "types": "./dist/index.d.ts", "import": "./dist/index.mjs", "require": "./dist/index.cjs" }` | `{ "import": { "types": "./dist/esm/index.d.mts", "default": "./dist/esm/index.mjs" }, "require": { "types": "./dist/cjs/index.d.cts", "default": "./dist/cjs/index.cjs" } }` | `"nodenext"` flags ESM/CJS declaration format conflicts when a single `.d.ts` tries to type both `.mjs` and `.cjs`. |

## 2. Subpaths, Wildcards, Fallback Arrays, and `null` Exclusions

- **Root + Subpath parity:** Once `"exports"` is defined, **all** unmentioned subpaths (including `./package.json` unless explicitly listed) reject with `ERR_PACKAGE_PATH_NOT_EXPORTED`.
- **Wildcard alignment (`*`):** Pattern targets like `"./plugins/*": "./dist/esm/plugins/*.mjs"` map `*` linearly (`./plugins/upper` -> `./dist/esm/plugins/upper.mjs`). Verify the packed `.tgz` contains at least one concrete member matching every wildcard target prefix/suffix.
- **Node `require(esm)` nuance:** Modern Node.js releases (20.19+, 22.12+, 24+) support `require()` on eligible synchronous ES modules that do not use top-level `await`, whereas top-level `await` throws `ERR_REQUIRE_ASYNC_MODULE` and older Node.js releases throw `ERR_REQUIRE_ESM` unless paired with a `"require"` condition pointing to `.cjs`.
- **Fallback arrays (`["./missing.cjs", "./present.cjs"]`):** Node.js iterates target arrays in order and selects the **first** entry that is a valid export target pattern or matching conditions object. Node does **not** fall back past a syntactically valid string target simply because that file is absent from disk: `["./missing.cjs", "./present.cjs"]` selects `./missing.cjs` and fails with `MODULE_NOT_FOUND` even when `./present.cjs` exists.
- **`null` exclusions:** Internal subpaths beneath a wildcard export must be explicitly blocked with `null`:
  ```json
  {
    "exports": {
      ".": {
        "import": "./dist/esm/index.mjs",
        "require": "./dist/cjs/index.cjs"
      },
      "./plugins/*": {
        "import": "./dist/esm/plugins/*.mjs",
        "require": "./dist/cjs/plugins/*.cjs"
      },
      "./plugins/internal/*": null
    }
  }
  ```
  Verify that importing or requiring `./plugins/internal/secret` throws `ERR_PACKAGE_PATH_NOT_EXPORTED` at runtime and fails TypeScript resolution (`TS2307`).

## 3. Automated `exports` Checks vs. Manual Manifest Checklist

- **Automated in fixture harness:** packed `.tgz` `exports` leaf resolution, recursive `"types"` / `"default"` condition precedence, fallback-array first-valid-target selection, wildcard pattern matches, and `null` exclusions.
- **Manual checklist (outside `exports` fixture):**
  1. Verify legacy fields (`main`, `module`, top-level `types`, `bin`) resolve to files inside the packed `.tgz` when supporting tools that ignore `"exports"`.
  2. Flag `workspace:*` or `catalog:` dependency ranges inside `package/package.json`.
  3. Untrusted `npm pack` risk: `npm pack` triggers `prepack`, `prepare`, and `postpack` lifecycle scripts unless `--ignore-scripts` is passed (`prepublishOnly` runs only on `npm publish`). Use a maintained, bounded non-extracting archive reader for untrusted `.tgz` inputs.
  4. Clear `NODE_PATH` / `NODE_OPTIONS` and test outside the monorepo so root `tsconfig.json` `paths` never hide broken `exports`.
